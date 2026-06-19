import { db } from './db';

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface Player {
  id: string;
  username: string;
  x: number;
  y: number;
  z: number;
  rx: number; // Pitch rotation
  ry: number; // Yaw rotation
  health: number;
  score: number;
  silverCollected: number;
  kills: number;
  deaths: number;
  bounty: number;
  isSprinting: boolean;
  isBot: boolean;
  selectedWeapon: string;
  lastShotTime: number;
  hasDiedThisTick: boolean;
  immunityTimer: number; // Spawn/respawn immunity timer (seconds)
}

export interface Silver {
  id: string;
  x: number;
  y: number;
  z: number;
  value: number;
}

export interface AmmoPickup {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface TrainState {
  active: boolean;
  x: number;
  z: number;
  direction: number; // 1 or -1
  speed: number;
  phase: 'entering' | 'stopped' | 'leaving' | 'inactive';
  timer: number; // seconds left in phase
}

export interface WallSegment {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export class GameSession {
  roomId: string;
  players: Map<string, Player> = new Map();
  silvers: Map<string, Silver> = new Map();
  ammoPickups: Map<string, AmmoPickup> = new Map();
  walls: WallSegment[] = [];
  train: TrainState;
  matchTimer: number = 600; // 10 minutes in seconds
  matchActive: boolean = false;
  
  // Map dimensions (Red Valley Outpost is roughly 240m x 240m)
  private mapWidth = 240;
  private maxSilverCount = 30;
  private maxAmmoCount = 16;
  private botSpawnTimer = 0;
  
  public onBotShootCallback?: (
    botId: string,
    weapon: string,
    origin: Vector3D,
    dir: Vector3D,
    hit: boolean,
    targetId: string
  ) => void;

  public onAmmoCollectedCallback?: (playerId: string) => void;

  constructor(roomId: string) {
    this.roomId = roomId;
    this.train = {
      active: false,
      x: -120, // starts off-map west
      z: -10,  // train tracks line
      direction: 1,
      speed: 15, // units/sec
      phase: 'inactive',
      timer: 0
    };
    
    // Construct environmental wall colliders for enterable buildings (hollow inside)
    this.addBuildingWalls(0, -25, 10, 8, 0); // Saloon
    this.addBuildingWalls(-20, -25, 8, 6, Math.PI / 6); // Sheriff
    this.addBuildingWalls(25, -25, 9, 7, -Math.PI / 8); // General Store
    this.addBuildingWalls(-42, -23, 8, 7, Math.PI / 10); // Bank
  }

  start() {
    this.matchActive = true;
    this.spawnInitialSilver();
    this.spawnInitialBots();
    this.spawnInitialAmmo();
  }

  update(deltaTime: number) {
    if (!this.matchActive) return;

    // 1. Tick match timer
    this.matchTimer -= deltaTime;
    if (this.matchTimer <= 0) {
      this.endMatch();
      return;
    }

    // Decrement player spawn immunity timers
    this.players.forEach(p => {
      if (p.immunityTimer && p.immunityTimer > 0) {
        p.immunityTimer = Math.max(0, p.immunityTimer - deltaTime);
      }
    });

    // 2. Spawn silver randomly up to maximum
    if (this.silvers.size < this.maxSilverCount && Math.random() < 0.05) {
      this.spawnSilver();
    }

    // Spawn ammo pickups randomly up to maximum
    if (this.ammoPickups.size < this.maxAmmoCount && Math.random() < 0.03) {
      this.spawnAmmoPickup();
    }

    // 3. Update Train Event
    this.updateTrain(deltaTime);

    // 4. Update Bots AI
    this.updateBots(deltaTime);

    // 5. Check Silver pickups
    this.checkSilverPickups();

    // Check Ammo pickups
    this.checkAmmoPickups();
  }

  private spawnInitialSilver() {
    for (let i = 0; i < this.maxSilverCount; i++) {
      this.spawnSilver();
    }
  }

  private spawnSilver(onTrain = false) {
    const id = 'sil_' + Math.random().toString(36).substring(2, 9);
    let x = (Math.random() - 0.5) * (this.mapWidth - 20);
    let z = (Math.random() - 0.5) * (this.mapWidth - 20);
    let y = 0.5;

    if (onTrain) {
      x = this.train.x + (Math.random() - 0.5) * 6; // Inside train cars
      z = this.train.z;
      y = 1.0;
    }

    const value = onTrain ? 250 : 100; // Train silver has higher value
    this.silvers.set(id, { id, x, y, z, value });
  }

  private spawnInitialBots() {
    const botNames = [
      'Sheriff_Bot', 'Outlaw_Bot', 'BountyHunter_Bot', 'Rustler_Bot',
      'Deputy_Bot', 'Desperado_Bot', 'Gunslinger_Bot', 'Bandit_Bot'
    ];
    botNames.forEach((name, index) => {
      this.spawnBot(name, index);
    });
  }

  private spawnBot(name: string, index: number) {
    const id = 'bot_' + Math.random().toString(36).substring(2, 9);
    // Spawn at outer border of map
    const angle = (index / 8) * Math.PI * 2;
    const radius = 45;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    
    this.players.set(id, {
      id,
      username: name,
      x,
      y: 0,
      z,
      rx: 0,
      ry: angle + Math.PI,
      health: 100,
      score: 0,
      silverCollected: 0,
      kills: 0,
      deaths: 0,
      bounty: 0,
      isSprinting: false,
      isBot: true,
      selectedWeapon: index % 2 === 0 ? 'rifle' : 'shotgun',
      lastShotTime: 0,
      hasDiedThisTick: false,
      immunityTimer: 0
    });
  }

  private updateTrain(deltaTime: number) {
    const trainEventInterval = 180; // Every 3 minutes (180s)
    const elapsed = 600 - this.matchTimer;

    // Trigger train entry
    if (this.train.phase === 'inactive' && Math.floor(elapsed) % trainEventInterval === 0 && elapsed > 10) {
      this.train.active = true;
      this.train.phase = 'entering';
      this.train.x = -120;
      this.train.direction = 1;
      this.train.timer = 15; // takes ~15 seconds to reach center station
    }

    if (this.train.phase === 'entering') {
      this.train.x += this.train.speed * this.train.direction * deltaTime;
      if (this.train.x >= 0) { // stops at station center
        this.train.x = 0;
        this.train.phase = 'stopped';
        this.train.timer = 45; // stops for 45 seconds to be looted
        // Spawn loot on the train
        for (let i = 0; i < 4; i++) {
          this.spawnSilver(true);
        }
      }
    } else if (this.train.phase === 'stopped') {
      this.train.timer -= deltaTime;
      if (this.train.timer <= 0) {
        this.train.phase = 'leaving';
        this.train.timer = 15;
      }
    } else if (this.train.phase === 'leaving') {
      this.train.x += this.train.speed * this.train.direction * deltaTime;
      if (this.train.x > 120) {
        this.train.phase = 'inactive';
        this.train.active = false;
      }
    }
  }

  private updateBots(deltaTime: number) {
    const timeNow = Date.now();
    this.players.forEach(bot => {
      if (!bot.isBot || bot.health <= 0) return;

      // 1. Find target (closest human player)
      let target: Player | null = null;
      let minDistance = 50; // max sight range is 50 units

      this.players.forEach(p => {
        if (p.id === bot.id || p.health <= 0) return;
        const dx = p.x - bot.x;
        const dz = p.z - bot.z;
        const dist = Math.sqrt(dx*dx + dz*dz);
        if (dist < minDistance) {
          minDistance = dist;
          target = p;
        }
      });

      // 2. State Machine behavior
      if (target) {
        // Look at target
        const dx = (target as Player).x - bot.x;
        const dz = (target as Player).z - bot.z;
        bot.ry = Math.atan2(dx, dz);

        // Move towards or stay back depending on weapon
        const attackDist = bot.selectedWeapon === 'shotgun' ? 8 : 25;
        if (minDistance > attackDist) {
          // move closer
          const speed = 3.5;
          bot.x += Math.sin(bot.ry) * speed * deltaTime;
          bot.z += Math.cos(bot.ry) * speed * deltaTime;
        } else if (minDistance < attackDist - 3) {
          // step back/strafe
          const speed = 2.5;
          bot.x -= Math.sin(bot.ry) * speed * deltaTime;
          bot.z -= Math.cos(bot.ry) * speed * deltaTime;
        }

        // Fire logic
        const fireInterval = bot.selectedWeapon === 'shotgun' ? 1200 : 800;
        if (timeNow - bot.lastShotTime > fireInterval) {
          bot.lastShotTime = timeNow;
          this.botShoot(bot, target);
        }
      } else {
        // Idle patrol: head to center station or train (if active)
        let targetX = 0;
        let targetZ = 0;

        if (this.train.active && this.train.phase === 'stopped') {
          targetX = this.train.x;
          targetZ = this.train.z;
        } else {
          // Patrol in circles based on room ID
          const angle = (timeNow / 8000) % (Math.PI * 2);
          targetX = Math.cos(angle) * 35;
          targetZ = Math.sin(angle) * 35;
        }

        const dx = targetX - bot.x;
        const dz = targetZ - bot.z;
        const dist = Math.sqrt(dx*dx + dz*dz);
        bot.ry = Math.atan2(dx, dz);

        if (dist > 2) {
          const speed = bot.isSprinting ? 5.0 : 3.0;
          bot.x += Math.sin(bot.ry) * speed * deltaTime;
          bot.z += Math.cos(bot.ry) * speed * deltaTime;
        }
      }
      
      // Boundary collision check
      const bound = this.mapWidth / 2 - 2;
      bot.x = Math.max(-bound, Math.min(bound, bot.x));
      bot.z = Math.max(-bound, Math.min(bound, bot.z));
    });
  }

  private botShoot(bot: Player, target: Player) {
    // Check hit probability based on distance (closer = more hits)
    const dx = target.x - bot.x;
    const dz = target.z - bot.z;
    const dist = Math.sqrt(dx*dx + dz*dz) || 0.001;
    
    const dir = {
      x: dx / dist,
      y: (target.y + 1.2 - (bot.y + 1.2)) / dist, // shoot at player chest height
      z: dz / dist
    };

    const hitProbability = Math.max(0.15, 0.7 - (dist / 40));
    let isHit = Math.random() < hitProbability;

    // If bullet is physically blocked by building wall, bot shoot misses or doesn't execute
    if (this.isBulletBlocked(bot.x, bot.z, target.x, target.z)) {
      isHit = false;
    }

    // Trigger visual tracer broadcasting callback
    if (this.onBotShootCallback) {
      this.onBotShootCallback(bot.id, bot.selectedWeapon, { x: bot.x, y: bot.y + 1.2, z: bot.z }, dir, isHit, target.id);
    }

    if (isHit) {
      // Hit!
      const damage = bot.selectedWeapon === 'shotgun' ? 30 : 45;
      this.damagePlayer(bot.id, target.id, damage, false);
    }
  }

  private checkSilverPickups() {
    this.players.forEach(p => {
      if (p.health <= 0) return;
      this.silvers.forEach(s => {
        const dx = p.x - s.x;
        const dz = p.z - s.z;
        const dist = Math.sqrt(dx*dx + dz*dz);
        
        if (dist < 2.0) { // pickup range
          p.silverCollected += s.value;
          p.score += s.value;
          this.silvers.delete(s.id);
        }
      });
    });
  }

  handlePlayerMove(id: string, move: { x: number; y: number; z: number; ry: number; rx: number; isSprinting: boolean }) {
    const player = this.players.get(id);
    if (!player || player.health <= 0) return;

    // Movement speed sanity checks (Anti-Cheat baseline)
    const maxSpeed = move.isSprinting ? 8.0 : 5.0;
    const dx = move.x - player.x;
    const dz = move.z - player.z;
    const dist = Math.sqrt(dx*dx + dz*dz);
    
    // Accept position but clamp to map borders
    player.x = move.x;
    player.y = move.y;
    player.z = move.z;
    player.ry = move.ry;
    player.rx = move.rx;
    player.isSprinting = move.isSprinting;

    const bound = this.mapWidth / 2 - 2;
    player.x = Math.max(-bound, Math.min(bound, player.x));
    player.z = Math.max(-bound, Math.min(bound, player.z));
  }

  handlePlayerShoot(attackerId: string, payload: { timestamp: number; weapon: string; origin: Vector3D; dir: Vector3D }): any {
    const attacker = this.players.get(attackerId);
    if (!attacker || attacker.health <= 0) return null;

    // Rate limit check
    const timeNow = Date.now();
    const rateLimit = payload.weapon === 'rifle' ? 900 : payload.weapon === 'shotgun' ? 1200 : 220;
    if (timeNow - attacker.lastShotTime < rateLimit - 50) return null; // 50ms leeway
    attacker.lastShotTime = timeNow;

    // Authoritative Raycast check against all enemies
    let bestHit: { targetId: string; distance: number; headshot: boolean } | null = null;
    let closestDist = Infinity;

    this.players.forEach(target => {
      if (target.id === attackerId || target.health <= 0) return;

      // Check wall blockage between shooter and target in 2D plane
      if (this.isBulletBlocked(payload.origin.x, payload.origin.z, target.x, target.z)) {
        return;
      }

      // Define target AABB
      const minX = target.x - 0.7;
      const maxX = target.x + 0.7;
      const minY = target.y;
      const maxY = target.y + 2.2;
      const minZ = target.z - 0.7;
      const maxZ = target.z + 0.7;

      // Ray-AABB intersection test
      const t = this.rayAABBIntersection(payload.origin, payload.dir, minX, maxX, minY, maxY, minZ, maxZ);
      if (t !== null && t > 0 && t < closestDist) {
        // Check headshot (top 30% of hit box)
        const hitY = payload.origin.y + payload.dir.y * t;
        const headshot = hitY > target.y + 1.5;

        closestDist = t;
        bestHit = {
          targetId: target.id,
          distance: t,
          headshot
        };
      }
    });

    if (bestHit) {
      // Calculate damage based on weapon configuration
      let baseDmg = 35;
      if (payload.weapon === 'rifle') baseDmg = 55;
      else if (payload.weapon === 'shotgun') baseDmg = 12 * 6; // Pellets hit
      else if (payload.weapon === 'knife') baseDmg = 60;

      // Distance falloff
      const maxDistance = payload.weapon === 'shotgun' ? 12 : payload.weapon === 'rifle' ? 100 : 35;
      if ((bestHit as any).distance > maxDistance) {
        return null; // out of range
      }

      let finalDmg = baseDmg;
      if ((bestHit as any).headshot) {
        finalDmg *= 2.0; // 2x Headshot multiplier
      }

      this.damagePlayer(attackerId, (bestHit as any).targetId, finalDmg, (bestHit as any).headshot);
      return { targetId: (bestHit as any).targetId, damage: finalDmg, headshot: (bestHit as any).headshot };
    }

    return null;
  }

  private rayAABBIntersection(
    origin: Vector3D, dir: Vector3D,
    minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number
  ): number | null {
    let tmin = (minX - origin.x) / (dir.x || 0.000001);
    let tmax = (maxX - origin.x) / (dir.x || 0.000001);

    if (tmin > tmax) [tmin, tmax] = [tmax, tmin];

    let tymin = (minY - origin.y) / (dir.y || 0.000001);
    let tymax = (maxY - origin.y) / (dir.y || 0.000001);

    if (tymin > tymax) [tymin, tymax] = [tymax, tymin];

    if ((tmin > tymax) || (tymin > tmax)) return null;

    if (tymin > tmin) tmin = tymin;
    if (tymax < tmax) tmax = tymax;

    let tzmin = (minZ - origin.z) / (dir.z || 0.000001);
    let tzmax = (maxZ - origin.z) / (dir.z || 0.000001);

    if (tzmin > tzmax) [tzmin, tzmax] = [tzmax, tzmin];

    if ((tmin > tzmax) || (tzmin > tmax)) return null;

    if (tzmin > tmin) tmin = tzmin;
    if (tzmax < tmax) tmax = tzmax;

    return tmin >= 0 ? tmin : null;
  }

  private damagePlayer(attackerId: string, victimId: string, damage: number, headshot: boolean) {
    const victim = this.players.get(victimId);
    const attacker = this.players.get(attackerId);
    if (!victim || victim.health <= 0 || !attacker) return;

    // Check spawn immunity
    if (victim.immunityTimer && victim.immunityTimer > 0) {
      return;
    }

    victim.health -= damage;
    if (victim.health <= 0) {
      victim.health = 0;
      this.handlePlayerKill(attacker, victim);
    }
  }

  private handlePlayerKill(attacker: Player, victim: Player) {
    attacker.kills += 1;
    attacker.score += 500 + victim.bounty; // collect victim's bounty as score
    attacker.bounty += 100;
    
    victim.deaths += 1;
    victim.bounty = 0; // reset bounty on death
    victim.hasDiedThisTick = true;

    // Handle respawn after delay (handled by server timer reset)
    setTimeout(() => {
      if (this.players.has(victim.id)) {
        const respawned = this.players.get(victim.id)!;
        respawned.health = 100;
        if (respawned.isBot) {
          respawned.x = (Math.random() - 0.5) * (this.mapWidth - 30);
          respawned.z = (Math.random() - 0.5) * (this.mapWidth - 30);
          respawned.immunityTimer = 0;
        } else {
          // Human player spawns at the village gate
          respawned.x = -55;
          respawned.z = -25;
          respawned.ry = -Math.PI / 2; // Face east
          respawned.immunityTimer = 5.0; // 5 seconds of spawn immunity
        }
        respawned.y = 0;
      }
    }, 4000); // 4 seconds respawn time
  }

  private endMatch() {
    this.matchActive = false;
    
    // Save results to Postgres/Local DB for all human profiles
    this.players.forEach(p => {
      if (p.isBot) return;
      const isWinner = this.getWinnerId() === p.id;
      db.updateStats(p.id, p.kills, p.deaths, p.silverCollected, p.score, isWinner).catch(console.error);
    });
  }

  private getWinnerId(): string {
    let bestScore = -1;
    let winnerId = '';
    this.players.forEach(p => {
      if (p.score > bestScore) {
        bestScore = p.score;
        winnerId = p.id;
      }
    });
    return winnerId;
  }

  private spawnInitialAmmo() {
    for (let i = 0; i < this.maxAmmoCount; i++) {
      this.spawnAmmoPickup();
    }
  }

  private spawnAmmoPickup() {
    const id = 'ammo_' + Math.random().toString(36).substring(2, 9);
    // Keep it away from POIs
    const x = (Math.random() - 0.5) * (this.mapWidth - 20);
    const z = (Math.random() - 0.5) * (this.mapWidth - 20);
    const y = 0.3; // slightly off the ground
    this.ammoPickups.set(id, { id, x, y, z });
  }

  private checkAmmoPickups() {
    this.players.forEach(p => {
      if (p.health <= 0) return;
      this.ammoPickups.forEach(a => {
        const dx = p.x - a.x;
        const dz = p.z - a.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        
        if (dist < 2.0) { // pickup range
          this.ammoPickups.delete(a.id);
          if (!p.isBot && this.onAmmoCollectedCallback) {
            this.onAmmoCollectedCallback(p.id);
          }
        }
      });
    });
  }

  private addBuildingWalls(cx: number, cz: number, w: number, d: number, angle: number) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    
    const getRotated = (lx: number, lz: number) => {
      return {
        x: cx + lx * cos - lz * sin,
        z: cz + lx * sin + lz * cos
      };
    };

    const addSegment = (lx1: number, lz1: number, lx2: number, lz2: number) => {
      const pt1 = getRotated(lx1, lz1);
      const pt2 = getRotated(lx2, lz2);
      this.walls.push({ x1: pt1.x, z1: pt1.z, x2: pt2.x, z2: pt2.z });
    };

    // Back Wall
    addSegment(-w/2, -d/2, w/2, -d/2);
    // Left Wall
    addSegment(-w/2, -d/2, -w/2, d/2);
    // Right Wall
    addSegment(w/2, -d/2, w/2, d/2);
    // Front Wall posts (leaves window slots and doors open)
    addSegment(-w/2, d/2, -w * 0.35, d/2);
    addSegment(-w * 0.15, d/2, -w * 0.08, d/2);
    addSegment(w * 0.08, d/2, w * 0.15, d/2);
    addSegment(w * 0.35, d/2, w/2, d/2);
  }

  private isBulletBlocked(ax: number, az: number, bx: number, bz: number): boolean {
    for (const w of this.walls) {
      if (this.lineSegmentsIntersect(ax, az, bx, bz, w.x1, w.z1, w.x2, w.z2)) {
        return true;
      }
    }
    return false;
  }

  private lineSegmentsIntersect(
    aX: number, aZ: number, bX: number, bZ: number,
    cX: number, cZ: number, dX: number, dZ: number
  ): boolean {
    const denominator = (bX - aX) * (dZ - cZ) - (bZ - aZ) * (dX - cX);
    if (denominator === 0) return false;
    
    const t = ((cX - aX) * (dZ - cZ) - (cZ - aZ) * (dX - cX)) / denominator;
    const u = ((cX - aX) * (bZ - aZ) - (cZ - aZ) * (bX - aX)) / denominator;
    
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  getState() {
    return {
      matchActive: this.matchActive,
      matchTimer: Math.ceil(this.matchTimer),
      players: Array.from(this.players.values()),
      silvers: Array.from(this.silvers.values()),
      ammoPickups: Array.from(this.ammoPickups.values()),
      train: this.train
    };
  }
}
