import * as THREE from 'three';
import { assetGenerator } from './assetGenerator';
import { useGameStore } from '../store';

export class GameEngine {
  private container: HTMLDivElement;
  private socket: WebSocket | null = null;
  private selfId: string = '';

  // ThreeJS core objects
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private clock = new THREE.Clock();

  // Dynamic mesh caches
  private remotePlayers: Map<string, THREE.Group> = new Map();
  private silvers: Map<string, THREE.Mesh> = new Map();
  private ammoPickups: Map<string, THREE.Mesh> = new Map();
  private trainMesh!: THREE.Group;

  // Local movement mechanics
  private moveForward = false;
  private moveBackward = false;
  private moveLeft = false;
  private moveRight = false;
  private isSprinting = false;
  
  private playerVelocity = new THREE.Vector3();
  private playerPosition = new THREE.Vector3(-55, 0, -25);
  private cameraPitch = 0;
  private cameraYaw = -Math.PI / 2; // Face east
  private isGrounded = true;

  // FPS View Weapon mesh
  private weaponContainer!: THREE.Group;
  private currentWeaponMesh: THREE.Group | null = null;
  private recoilOffset = new THREE.Vector3();
  private recoilTarget = new THREE.Vector3();

  // Sound effects mock
  private audioCtx: AudioContext | null = null;
  private footstepTimer = 0;
  private windmillWheel: THREE.Group | null = null;

  constructor(container: HTMLDivElement, socket: WebSocket | null, selfId: string) {
    this.container = container;
    this.socket = socket;
    this.selfId = selfId;

    this.initThree();
    this.initScene();
    this.initInputs();
    this.initWeapon();
    this.animate();
  }

  private initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe8c79c); // Warm sunset golden sky color
    this.scene.fog = new THREE.FogExp2(0xe8c79c, 0.004); // Slightly lower density for 240m clear sightlines

    this.camera = new THREE.PerspectiveCamera(75, this.container.clientWidth / this.container.clientHeight, 0.1, 500);
    this.camera.position.set(-55, 1.8, -25); // Eye height at western gate

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Clear out container first
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', this.onWindowResize);
  }

  private initScene() {
    // 1. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    this.scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfffaed, 0.95);
    sunLight.position.set(30, 60, 20);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 150;
    const d = 80;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    this.scene.add(sunLight);

    // 2. Terrain (Outpost floor) - Expanded size to 500
    const floorGeom = new THREE.PlaneGeometry(500, 500, 24, 24);
    floorGeom.rotateX(-Math.PI / 2);
    
    // Stylized flat ground colors with vibrant reddish clay patches
    const colors: number[] = [];
    const position = floorGeom.attributes.position;
    for (let i = 0; i < position.count; i++) {
      position.setY(i, 0); // Flat terrain
      
      const mix = Math.random();
      if (mix < 0.15) {
        colors.push(0.78, 0.70, 0.58); // Sand
      } else if (mix < 0.28) {
        colors.push(0.82, 0.46, 0.32); // Vibrant reddish clay patches
      } else {
        colors.push(0.87, 0.82, 0.74); // Light sand
      }
    }
    floorGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    floorGeom.computeVertexNormals();

    const floorMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.05,
      flatShading: true
    });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // 2.5 Paths & Roads (Constructing pathways connecting town)
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.95, flatShading: true });
    
    // Main Town Street
    const mainStreet = new THREE.Mesh(new THREE.PlaneGeometry(120, 12), roadMat);
    mainStreet.rotateX(-Math.PI / 2);
    mainStreet.position.set(0, 0.01, -25);
    mainStreet.receiveShadow = true;
    this.scene.add(mainStreet);

    // Station Path
    const stationPath = new THREE.Mesh(new THREE.PlaneGeometry(6, 40), roadMat);
    stationPath.rotateX(-Math.PI / 2);
    stationPath.position.set(0, 0.005, -5);
    stationPath.receiveShadow = true;
    this.scene.add(stationPath);

    // 2.6 Tactical Fences & Crates (Obstacles for cover)
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.85, flatShading: true });
    const createFence = (x: number, z: number, length: number, rotY: number) => {
      const fence = new THREE.Group();
      const beam1 = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.08), fenceMat);
      beam1.position.y = 0.8;
      beam1.castShadow = true;
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.08), fenceMat);
      beam2.position.y = 0.4;
      beam2.castShadow = true;
      fence.add(beam1, beam2);

      for (let i = -length / 2; i <= length / 2; i += 2.0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), fenceMat);
        post.position.set(i, 0.55, 0);
        post.castShadow = true;
        fence.add(post);
      }
      fence.position.set(x, 0, z);
      fence.rotation.y = rotY;
      this.scene.add(fence);
    };

    createFence(-12, -18, 8, 0);
    createFence(12, -18, 8, 0);
    createFence(-25, -12, 8, Math.PI / 2);
    createFence(25, -12, 8, Math.PI / 2);

    // Stacks of crates
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7, flatShading: true });
    const createCrate = (x: number, y: number, z: number, size: number, rotY = 0) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), crateMat);
      crate.position.set(x, y + size/2, z);
      crate.rotation.y = rotY;
      crate.castShadow = true;
      crate.receiveShadow = true;
      this.scene.add(crate);
    };

    createCrate(7, 0, -18, 1.2, 0.2);
    createCrate(7.4, 1.2, -18, 1.0, -0.15); // Stacked
    createCrate(-7, 0, -19, 1.4, -0.3);
    createCrate(-5, 0, 9, 1.3, 0.1);
    createCrate(8, 0, 7, 1.4, -0.25);

    // Stacks near new shops
    createCrate(-35, 0, -16, 1.1, 0.15);
    createCrate(-35.3, 1.1, -16, 0.9, -0.1);
    createCrate(-48, 0, -17, 1.3, -0.2);

    createCrate(20, 0, -18, 1.2, -0.3);
    createCrate(20.4, 1.2, -18, 1.0, 0.2);
    createCrate(31, 0, -19, 1.3, 0.1);

    // Cover Barricade Builder (low-poly wood cover with rear support posts)
    const barricadeMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9, flatShading: true });
    const createBarricade = (x: number, z: number, length: number, rotY = 0) => {
      const barricade = new THREE.Group();
      
      const wall = new THREE.Mesh(new THREE.BoxGeometry(length, 1.3, 0.25), barricadeMat);
      wall.position.y = 0.65;
      wall.castShadow = true;
      wall.receiveShadow = true;
      barricade.add(wall);

      const supportGeom = new THREE.BoxGeometry(0.15, 1.5, 0.15);
      const postL = new THREE.Mesh(supportGeom, barricadeMat);
      postL.position.set(-length / 3, 0.6, -0.25);
      postL.rotation.x = -0.3;
      
      const postR = new THREE.Mesh(supportGeom, barricadeMat);
      postR.position.set(length / 3, 0.6, -0.25);
      postR.rotation.x = -0.3;
      barricade.add(postL, postR);

      barricade.position.set(x, 0, z);
      barricade.rotation.y = rotY;
      this.scene.add(barricade);
    };

    // Position cover barricades at strategic choke points across the town
    createBarricade(0, -10, 5, 0); // Middle divider
    createBarricade(-15, -14, 4.5, Math.PI / 12); // Sheriff street cover
    createBarricade(15, -14, 4.5, -Math.PI / 12); // Store street cover
    createBarricade(45, -12, 5, -Math.PI / 8);  // Far East street cover
    createBarricade(-52, -11, 5, Math.PI / 10);  // Far West street cover
    createBarricade(0, 5, 6, 0); // Between tracks and town
    createBarricade(-30, 30, 4.5, Math.PI / 4); // Near water tower outpost
    createBarricade(30, 30, 4.5, -Math.PI / 4); // Near east side outpost

    // 2.7 Windmill decoration
    const windmill = new THREE.Group();
    const towerGeom = new THREE.CylinderGeometry(0.5, 1.2, 8, 4);
    const tower = new THREE.Mesh(towerGeom, fenceMat);
    tower.position.y = 4;
    tower.castShadow = true;
    tower.receiveShadow = true;
    windmill.add(tower);

    const headGeom = new THREE.BoxGeometry(0.8, 0.6, 1.2);
    const head = new THREE.Mesh(headGeom, roadMat);
    head.position.set(0, 8, 0.4);
    head.castShadow = true;
    windmill.add(head);

    this.windmillWheel = new THREE.Group();
    this.windmillWheel.position.set(0, 8, 1.1);
    const bladeGeom = new THREE.BoxGeometry(0.15, 2.5, 0.05);
    for (let i = 0; i < 8; i++) {
      const blade = new THREE.Mesh(bladeGeom, roadMat);
      blade.rotation.z = (i / 8) * Math.PI * 2;
      blade.position.set(0, 0, 0);
      blade.castShadow = true;
      this.windmillWheel.add(blade);
    }
    windmill.add(this.windmillWheel);
    windmill.position.set(25, 0, -32); // Beside Sheriff Office
    this.scene.add(windmill);

    // 2.8 Water Tower decoration
    const waterTower = new THREE.Group();
    const legGeom = new THREE.CylinderGeometry(0.1, 0.1, 5, 4);
    const legPositions = [[-1.2, 1.2], [1.2, 1.2], [-1.2, -1.2], [1.2, -1.2]];
    legPositions.forEach(pos => {
      const leg = new THREE.Mesh(legGeom, fenceMat);
      leg.position.set(pos[0], 2.5, pos[1]);
      leg.rotation.z = pos[0] > 0 ? -0.1 : 0.1;
      leg.castShadow = true;
      waterTower.add(leg);
    });

    const tankGeom = new THREE.CylinderGeometry(1.6, 1.6, 2.6, 8);
    const tank = new THREE.Mesh(tankGeom, roadMat);
    tank.position.y = 6.3;
    tank.castShadow = true;
    waterTower.add(tank);

    const roofCone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.0, 8), fenceMat);
    roofCone.position.y = 8.1;
    roofCone.castShadow = true;
    waterTower.add(roofCone);

    waterTower.position.set(-28, 0, 8); // Beside Station
    this.scene.add(waterTower);

    // 2.9 Railroad Tracks sleepers & rails
    const sleeperGeom = new THREE.BoxGeometry(0.25, 0.1, 2.8);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
    const railGeom = new THREE.BoxGeometry(150, 0.08, 0.08);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xb5b8ba, metalness: 0.8, roughness: 0.2 });

    for (let rx = -75; rx <= 75; rx += 2.0) {
      const sleeper = new THREE.Mesh(sleeperGeom, sleeperMat);
      sleeper.position.set(rx, 0.05, 10);
      sleeper.receiveShadow = true;
      this.scene.add(sleeper);
    }

    const railL = new THREE.Mesh(railGeom, railMat);
    railL.position.set(0, 0.14, 9.2);
    railL.castShadow = true;
    const railR = new THREE.Mesh(railGeom, railMat);
    railR.position.set(0, 0.14, 10.8);
    railR.castShadow = true;
    this.scene.add(railL, railR);

    // 3. Populate Map POIs
    // Place Saloon in center
    const saloon = assetGenerator.createSaloon();
    saloon.position.set(0, 0, -25);
    this.scene.add(saloon);

    // Sheriff Office
    const sheriff = assetGenerator.createSheriffOffice();
    sheriff.position.set(-20, 0, -25);
    sheriff.rotation.y = Math.PI / 6;
    this.scene.add(sheriff);

    // Train Station
    const station = assetGenerator.createTrainStation();
    station.position.set(0, 0, 15);
    station.rotation.y = Math.PI;
    this.scene.add(station);

    // New buildings: General Store & Bank
    const generalStore = assetGenerator.createGeneralStore();
    generalStore.position.set(25, 0, -25);
    generalStore.rotation.y = -Math.PI / 8;
    this.scene.add(generalStore);

    const bank = assetGenerator.createBank();
    bank.position.set(-42, 0, -23);
    bank.rotation.y = Math.PI / 10;
    this.scene.add(bank);

    // Hitched Horses (Western details parked outside buildings)
    const createHitchedHorse = (x: number, z: number, rotY: number) => {
      const horse = assetGenerator.createHorse();
      horse.position.set(x, 0, z);
      horse.rotation.y = rotY;
      this.scene.add(horse);
    };

    createHitchedHorse(-8, -17, Math.PI / 2); // Outside Saloon left
    createHitchedHorse(8, -17, -Math.PI / 2); // Outside Saloon right
    createHitchedHorse(23, -18, -Math.PI / 2); // Outside General Store
    createHitchedHorse(-37, -16, Math.PI / 3); // Outside Bank

    // Train Engine
    this.trainMesh = assetGenerator.createTrainEngine();
    this.trainMesh.position.set(-120, 0, 10);
    this.scene.add(this.trainMesh);

    // Cacti and Barrels Scattered (Scaled up for 240m map)
    for (let i = 0; i < 90; i++) {
      const x = (Math.random() - 0.5) * 210;
      const z = (Math.random() - 0.5) * 210;
      // Keep POI clearance across extended shops
      if (Math.abs(z - 15) < 8 || (Math.abs(z + 25) < 12 && Math.abs(x) < 55)) continue;

      if (Math.random() < 0.6) {
        const cactus = assetGenerator.createCactus();
        cactus.position.set(x, 0.3, z);
        this.scene.add(cactus);
      } else {
        const barrel = assetGenerator.createBarrel();
        barrel.position.set(x, 0, z);
        this.scene.add(barrel);
      }
    }
  }

  private initInputs() {
    this.container.addEventListener('click', () => {
      this.container.requestPointerLock();
      this.initAudio();
    });

    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.container) return;

      // Use relative movements for FPS PointerLock controls
      this.cameraYaw -= e.movementX * 0.002;
      this.cameraPitch -= e.movementY * 0.002;
      this.cameraPitch = Math.max(-Math.PI / 2.05, Math.min(Math.PI / 2.05, this.cameraPitch));

      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.x = this.cameraPitch;
      this.camera.rotation.y = this.cameraYaw;
    });

    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': this.moveForward = true; break;
        case 'KeyS': this.moveBackward = true; break;
        case 'KeyA': this.moveLeft = true; break;
        case 'KeyD': this.moveRight = true; break;
        case 'ShiftLeft': this.isSprinting = true; break;
        case 'Space':
          if (this.isGrounded) {
            this.playerVelocity.y = 8.5; // Jump strength
            this.isGrounded = false;
          }
          break;
        case 'Digit1': useGameStore.getState().selectWeapon('revolver'); break;
        case 'Digit2': useGameStore.getState().selectWeapon('rifle'); break;
        case 'Digit3': useGameStore.getState().selectWeapon('shotgun'); break;
        case 'Digit4': useGameStore.getState().selectWeapon('knife'); break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': this.moveForward = false; break;
        case 'KeyS': this.moveBackward = false; break;
        case 'KeyA': this.moveLeft = false; break;
        case 'KeyD': this.moveRight = false; break;
        case 'ShiftLeft': this.isSprinting = false; break;
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    // Shooting
    document.addEventListener('mousedown', (e) => {
      if (document.pointerLockElement !== this.container || e.button !== 0) return;
      this.shootWeapon();
    });
  }

  private initWeapon() {
    this.weaponContainer = new THREE.Group();
    this.camera.add(this.weaponContainer);
    this.scene.add(this.camera); // Mount camera to scene so attachments render

    // Subscribe to state selected weapon
    let prevWeapon = useGameStore.getState().selectedWeapon;
    this.equipWeapon(prevWeapon);

    useGameStore.subscribe((state) => {
      if (state.selectedWeapon !== prevWeapon) {
        prevWeapon = state.selectedWeapon;
        this.equipWeapon(prevWeapon);
      }
    });
  }

  private equipWeapon(type: 'revolver' | 'rifle' | 'shotgun' | 'knife') {
    if (this.currentWeaponMesh) {
      this.weaponContainer.remove(this.currentWeaponMesh);
    }
    
    this.currentWeaponMesh = assetGenerator.createWeaponMesh(type);
    
    // Position weapon nicely in bottom-right viewport
    if (type === 'revolver') {
      this.currentWeaponMesh.position.set(0.24, -0.22, -0.45);
      this.currentWeaponMesh.rotation.set(0, Math.PI, 0);
    } else if (type === 'rifle') {
      this.currentWeaponMesh.position.set(0.24, -0.26, -0.65);
      this.currentWeaponMesh.rotation.set(0.04, Math.PI - 0.05, 0.05);
    } else if (type === 'shotgun') {
      this.currentWeaponMesh.position.set(0.25, -0.26, -0.55);
      this.currentWeaponMesh.rotation.set(0, Math.PI, 0);
    } else {
      // Knife
      this.currentWeaponMesh.position.set(0.18, -0.20, -0.32);
      this.currentWeaponMesh.rotation.set(0.3, Math.PI / 1.5, -0.4);
    }
    
    this.weaponContainer.add(this.currentWeaponMesh);
  }

  private shootWeapon() {
    const store = useGameStore.getState();
    
    // Revolver (and knife) has unlimited ammo
    const isUnlimited = store.selectedWeapon === 'revolver' || store.selectedWeapon === 'knife';
    
    if (!isUnlimited && store.ammo <= 0) {
      this.playAudio(300, 'triangle', 0.06, 0.08); // click sound
      return;
    }

    // Decrement ammo only if not unlimited
    if (!isUnlimited) {
      useGameStore.setState(s => ({ ammo: s.ammo - 1 }));
    }

    // Apply visual kick
    this.recoilTarget.set(
      (Math.random() - 0.5) * 0.08, 
      0.15, 
      0.22
    );

    // Audio sound
    const audioFreq = store.selectedWeapon === 'rifle' ? 120 : store.selectedWeapon === 'shotgun' ? 90 : 180;
    this.playAudio(audioFreq, 'sawtooth', 0.28, 0.15);

    // Render local tracer bullet
    const origin = new THREE.Vector3();
    this.camera.getWorldPosition(origin);
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    
    this.createTracer(origin, dir);

    // Send weapon input payload to WebSocket server
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        event: 'shoot',
        payload: {
          timestamp: Date.now(),
          weapon: store.selectedWeapon,
          origin: { x: origin.x, y: origin.y, z: origin.z },
          dir: { x: dir.x, y: dir.y, z: dir.z }
        }
      }));
    }
  }

  public createTracer(origin: THREE.Vector3, dir: THREE.Vector3) {
    const points = [
      origin.clone().add(dir.clone().multiplyScalar(1.2)), // start just ahead of camera
      origin.clone().add(dir.clone().multiplyScalar(45))
    ];
    
    const geom = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geom, mat);
    this.scene.add(line);

    // Fade tracer away
    let t = 0;
    const fade = () => {
      t += 0.08;
      line.material.opacity = 1 - t;
      if (t < 1) {
        requestAnimationFrame(fade);
      } else {
        this.scene.remove(line);
        geom.dispose();
        mat.dispose();
      }
    };
    fade();
  }

  // Audio utility running oscillator synthesizer
  private initAudio() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private playAudio(freq: number, type: OscillatorType, duration: number, volume: number) {
    if (!this.audioCtx) return;
    try {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + duration);
    } catch (err) {
      console.warn('Audio failed', err);
    }
  }

  private updateLocalPlayerMovement(deltaTime: number) {
    // Basic local client prediction physics
    const speed = this.isSprinting ? 6.5 : 4.0;
    const direction = new THREE.Vector3();

    if (this.moveForward) direction.z -= 1;
    if (this.moveBackward) direction.z += 1;
    if (this.moveLeft) direction.x -= 1;
    if (this.moveRight) direction.x += 1;
    direction.normalize();

    // Map velocity relative to camera yaw rotation (using proper CCW rotation matrix)
    const rotYaw = this.cameraYaw;
    const localX = direction.x * Math.cos(rotYaw) + direction.z * Math.sin(rotYaw);
    const localZ = -direction.x * Math.sin(rotYaw) + direction.z * Math.cos(rotYaw);

    this.playerVelocity.x = localX * speed;
    this.playerVelocity.z = localZ * speed;

    // Gravity
    if (!this.isGrounded) {
      this.playerVelocity.y -= 25.0 * deltaTime; // gravity pull
    }

    this.playerPosition.x += this.playerVelocity.x * deltaTime;
    this.playerPosition.y += this.playerVelocity.y * deltaTime;
    this.playerPosition.z += this.playerVelocity.z * deltaTime;

    // Floor height collision
    if (this.playerPosition.y <= 0) {
      this.playerPosition.y = 0;
      this.playerVelocity.y = 0;
      this.isGrounded = true;
    }

    // Border clamps (Expanded to 240m map bounds)
    const bound = 240 / 2 - 2;
    this.playerPosition.x = Math.max(-bound, Math.min(bound, this.playerPosition.x));
    this.playerPosition.z = Math.max(-bound, Math.min(bound, this.playerPosition.z));

    // Bind camera position
    this.camera.position.set(this.playerPosition.x, this.playerPosition.y + 1.8, this.playerPosition.z);

    // Send state payload on every physics tick (no random frame drops)
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        event: 'move',
        payload: {
          x: this.playerPosition.x,
          y: this.playerPosition.y,
          z: this.playerPosition.z,
          ry: this.cameraYaw,
          rx: this.cameraPitch,
          isSprinting: this.isSprinting
        }
      }));
    }

    // Play boots thumping footstep sound ( rhtyhmic audio feedback )
    if ((this.moveForward || this.moveBackward || this.moveLeft || this.moveRight) && this.isGrounded) {
      this.footstepTimer += deltaTime;
      const stepRate = this.isSprinting ? 0.28 : 0.42;
      if (this.footstepTimer >= stepRate) {
        this.footstepTimer = 0;
        this.playAudio(75 + Math.random() * 20, 'triangle', 0.08, this.isSprinting ? 0.04 : 0.02);
      }
    } else {
      this.footstepTimer = 0;
    }
  }

  // Called from outside when the WebSocket receives state updates
  syncNetworkState(state: any) {
    // 1. Sync Train
    if (state.train.active) {
      this.trainMesh.position.set(state.train.x, 0.4, state.train.z);
      this.trainMesh.visible = true;
    } else {
      this.trainMesh.visible = false;
    }

    // 2. Sync Players
    const activeIds = new Set<string>();

    state.players.forEach((p: any) => {
      if (p.id === this.selfId) {
        // Correct position slightly if drift is extreme (>4.5 units)
        const dist = this.playerPosition.distanceTo(new THREE.Vector3(p.x, p.y, p.z));
        if (dist > 12.0) { // Relax threshold to 12.0 to prevent movement rubberbanding, but allow respawn teleports
          this.playerPosition.set(p.x, p.y, p.z);
        }
        return;
      }

      activeIds.add(p.id);

      let pGroup = this.remotePlayers.get(p.id);
      if (!pGroup) {
        // Create new player mesh (Low-poly cowboy capsule)
        pGroup = new THREE.Group();
        
        // Torso (Bright Red cowboy flannel)
        const torso = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 1.0, 6),
          new THREE.MeshStandardMaterial({ color: 0xc41e3a, roughness: 0.7, flatShading: true })
        );
        torso.position.y = 0.85;
        torso.castShadow = true;
        pGroup.add(torso);

        // Legs (Blue Jeans)
        const legs = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.7, 6),
          new THREE.MeshStandardMaterial({ color: 0x1d2951, roughness: 0.8, flatShading: true })
        );
        legs.position.y = 0.35;
        legs.castShadow = true;
        pGroup.add(legs);

        // Head (Flesh tone)
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 6, 6),
          new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.6, flatShading: true })
        );
        head.position.y = 1.45;
        pGroup.add(head);

        // Cowboy Hat Rim (Black hat)
        const hatRim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 0.05, 6),
          new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.8, flatShading: true })
        );
        hatRim.position.y = 1.62;
        pGroup.add(hatRim);

        // Cowboy Hat Crown
        const hatCrown = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.34, 0.28, 6),
          new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.8, flatShading: true })
        );
        hatCrown.position.y = 1.76;
        pGroup.add(hatCrown);

        this.scene.add(pGroup);
        this.remotePlayers.set(p.id, pGroup);
      }

      // Smooth position interpolation (lerp)
      pGroup.position.lerp(new THREE.Vector3(p.x, p.y, p.z), 0.32);
      pGroup.rotation.y = p.ry;
      pGroup.visible = p.health > 0;

      // Handle spawn immunity visual (glowing translucent blue)
      pGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mat = child.material as THREE.MeshStandardMaterial;
          if (p.immunityTimer && p.immunityTimer > 0) {
            if (mat.userData.originalColor === undefined) {
              mat.userData.originalColor = mat.color.getHex();
            }
            mat.color.setHex(0x00aaff); // glowing blue
            mat.transparent = true;
            mat.opacity = 0.55;
          } else {
            if (mat.userData.originalColor !== undefined) {
              mat.color.setHex(mat.userData.originalColor);
            }
            mat.transparent = false;
            mat.opacity = 1.0;
          }
        }
      });
    });

    // Remove deleted/disconnected players
    this.remotePlayers.forEach((group, id) => {
      if (!activeIds.has(id)) {
        this.scene.remove(group);
        this.remotePlayers.delete(id);
      }
    });

    // 3. Sync Silver Coins
    const activeSilverIds = new Set<string>();
    
    state.silvers.forEach((s: any) => {
      activeSilverIds.add(s.id);
      
      let sMesh = this.silvers.get(s.id);
      if (!sMesh) {
        // Create silver geometry
        const geom = new THREE.CylinderGeometry(0.25, 0.25, 0.08, 6);
        const mat = new THREE.MeshStandardMaterial({
          color: s.value > 200 ? 0xd4af37 : 0xb5b8ba,
          metalness: 0.9,
          roughness: 0.1,
          flatShading: true
        });
        sMesh = new THREE.Mesh(geom, mat);
        sMesh.position.set(s.x, s.y, s.z);
        sMesh.rotation.x = Math.PI / 2;
        this.scene.add(sMesh);
        this.silvers.set(s.id, sMesh);
      }
      activeSilverIds.add(s.id);
    });

    this.silvers.forEach((mesh, id) => {
      if (!activeSilverIds.has(id)) {
        this.scene.remove(mesh);
        this.silvers.delete(id);
      }
    });

    // 3.5 Sync Ammo Pickups
    const activeAmmoIds = new Set<string>();
    const ammoList = state.ammoPickups || [];
    
    ammoList.forEach((a: any) => {
      activeAmmoIds.add(a.id);
      
      let aMesh = this.ammoPickups.get(a.id);
      if (!aMesh) {
        // Create a forest green ammo box
        const size = 0.65;
        const geom = new THREE.BoxGeometry(size, size * 0.8, size * 1.1);
        const mat = new THREE.MeshStandardMaterial({
          color: 0x2e8b57, // Sea green
          roughness: 0.6,
          metalness: 0.1,
          flatShading: true
        });
        aMesh = new THREE.Mesh(geom, mat);
        aMesh.position.set(a.x, size * 0.4, a.z); // set above ground
        aMesh.castShadow = true;
        aMesh.receiveShadow = true;
        
        // Add a gold stripe
        const stripeGeom = new THREE.BoxGeometry(size * 1.05, 0.06, size * 0.3);
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.5 });
        const stripe = new THREE.Mesh(stripeGeom, stripeMat);
        stripe.position.set(0, 0, 0);
        aMesh.add(stripe);

        this.scene.add(aMesh);
        this.ammoPickups.set(a.id, aMesh);
      }
    });

    this.ammoPickups.forEach((mesh, id) => {
      if (!activeAmmoIds.has(id)) {
        this.scene.remove(mesh);
        this.ammoPickups.delete(id);
      }
    });
  }

  // Bullet hit callback triggered from websocket response
  playHitEffect(headshot: boolean) {
    this.playAudio(headshot ? 900 : 600, 'triangle', 0.12, 0.15); // ding audio sound
    useGameStore.getState().triggerHitMarker(headshot);
  }

  // Play spatial gunshot sounds (volume is attenuated relative to player camera distance!)
  public playSpatialShotSound(origin: THREE.Vector3, weapon: string) {
    const distance = this.playerPosition.distanceTo(origin);
    const volume = Math.max(0.01, 0.25 * (1.0 - distance / 110)); // fades out completely at 110m
    const freq = weapon === 'rifle' ? 120 : weapon === 'shotgun' ? 90 : 180;
    this.playAudio(freq, 'sawtooth', 0.25, volume);
  }

  // Grunt sound when getting hit
  public playDamageSound() {
    this.playAudio(110 + Math.random() * 15, 'triangle', 0.18, 0.28);
  }

  // Play ammo pickup sound
  public playAmmoCollectedSound() {
    this.playAudio(880, 'triangle', 0.1, 0.2);
    setTimeout(() => {
      this.playAudio(660, 'triangle', 0.15, 0.15);
    }, 80);
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    const deltaTime = Math.min(0.05, this.clock.getDelta());

    // 1. Update local FPS movement
    if (document.pointerLockElement === this.container) {
      this.updateLocalPlayerMovement(deltaTime);
    }

    // 2. Rotate silver coins for animation effect
    this.silvers.forEach(mesh => {
      mesh.rotation.z += 1.8 * deltaTime;
    });

    // Rotate ammo pickups
    this.ammoPickups.forEach(mesh => {
      mesh.rotation.y += 0.8 * deltaTime;
    });

    // 2.5 Spin Windmill wheel
    if (this.windmillWheel) {
      this.windmillWheel.rotation.z += 0.8 * deltaTime;
    }

    // 3. Handle weapon recoil animations
    this.recoilTarget.lerp(new THREE.Vector3(0, 0, 0), 10 * deltaTime);
    this.recoilOffset.lerp(this.recoilTarget, 15 * deltaTime);
    
    if (this.currentWeaponMesh) {
      // Offset mesh slightly based on recoil
      if (useGameStore.getState().selectedWeapon === 'revolver') {
        this.currentWeaponMesh.position.set(0.24 + this.recoilOffset.x, -0.22 + this.recoilOffset.y, -0.45 + this.recoilOffset.z);
      } else if (useGameStore.getState().selectedWeapon === 'rifle') {
        this.currentWeaponMesh.position.set(0.24 + this.recoilOffset.x, -0.26 + this.recoilOffset.y, -0.65 + this.recoilOffset.z);
      } else if (useGameStore.getState().selectedWeapon === 'shotgun') {
        this.currentWeaponMesh.position.set(0.25 + this.recoilOffset.x, -0.26 + this.recoilOffset.y, -0.55 + this.recoilOffset.z);
      }
    }

    // 4. Render
    this.renderer.render(this.scene, this.camera);
  };

  private onWindowResize = () => {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  };

  destroy() {
    window.removeEventListener('resize', this.onWindowResize);
    this.renderer.dispose();
    this.remotePlayers.forEach(p => this.scene.remove(p));
    this.silvers.forEach(s => this.scene.remove(s));
    this.ammoPickups.forEach(a => this.scene.remove(a));
  }
}
