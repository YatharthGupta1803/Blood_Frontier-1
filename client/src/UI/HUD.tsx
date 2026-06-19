import React from 'react';
import { useGameStore } from '../store';

export const HUD: React.FC = () => {
  const {
    health,
    ammo,
    maxAmmo,
    selectedWeapon,
    bounty,
    silverCollected,
    matchTimer,
    players,
    silvers,
    ammoPickups,
    train,
    hitMarker,
    damageFlash,
    killFeed,
    user,
    immunityTimer
  } = useGameStore();

  // Find local player ID
  const selfPlayer = players.find(p => p.username === user?.username);
  const selfId = selfPlayer?.id || '';

  // Format Timer
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Determine Wanted Stars
  const getStarsCount = () => {
    if (bounty >= 1500) return 5;
    if (bounty >= 1000) return 4;
    if (bounty >= 600) return 3;
    if (bounty >= 300) return 2;
    if (bounty >= 100) return 1;
    return 0;
  };

  // Radar/Compass calculations
  const renderCompassEntities = () => {
    if (!selfPlayer) return null;

    const scale = 55; // max radar distance
    const localX = selfPlayer.x;
    const localZ = selfPlayer.z;
    const yaw = selfPlayer.id ? (selfPlayer as any).ry || 0 : 0; // fallback

    const dots: React.ReactNode[] = [];

    // Render enemies
    players.forEach(p => {
      if (p.id === selfId || p.health <= 0) return;
      const dx = p.x - localX;
      const dz = p.z - localZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < scale) {
        // Rotate points opposite to player yaw so the compass behaves like a minimap
        const rx = dx * Math.cos(-yaw) - dz * Math.sin(-yaw);
        const rz = dx * Math.sin(-yaw) + dz * Math.cos(-yaw);

        // Convert to percentage (-1 to 1 => 0% to 100%)
        const left = 50 + (rx / scale) * 50;
        const top = 50 + (rz / scale) * 50;

        dots.push(
          <div
            key={p.id}
            className={`compass-dot ${p.bounty >= 500 ? 'bounty' : 'enemy'}`}
            style={{ left: `${left}%`, top: `${top}%` }}
            title={p.username}
          />
        );
      }
    });

    // Render silver pickups
    silvers.forEach(s => {
      const dx = s.x - localX;
      const dz = s.z - localZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < scale) {
        const rx = dx * Math.cos(-yaw) - dz * Math.sin(-yaw);
        const rz = dx * Math.sin(-yaw) + dz * Math.cos(-yaw);
        const left = 50 + (rx / scale) * 50;
        const top = 50 + (rz / scale) * 50;

        dots.push(
          <div
            key={s.id}
            className="compass-dot silver"
            style={{ left: `${left}%`, top: `${top}%` }}
          />
        );
      }
    });

    // Render train if active
    if (train.active) {
      const dx = train.x - localX;
      const dz = train.z - localZ;
      const dist = Math.sqrt(dx * dx + dz * dz);
      
      if (dist < scale) {
        const rx = dx * Math.cos(-yaw) - dz * Math.sin(-yaw);
        const rz = dx * Math.sin(-yaw) + dz * Math.cos(-yaw);
        const left = 50 + (rx / scale) * 50;
        const top = 50 + (rz / scale) * 50;

        dots.push(
          <div
            key="train-dot"
            className="compass-dot bounty"
            style={{ left: `${left}%`, top: `${top}%`, borderRadius: '0', width: '10px', height: '6px' }}
            title="Train"
          />
        );
      }
    }

    // Render ammo pickups
    const safeAmmoPickups = ammoPickups || [];
    safeAmmoPickups.forEach(a => {
      const dx = a.x - localX;
      const dz = a.z - localZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < scale) {
        const rx = dx * Math.cos(-yaw) - dz * Math.sin(-yaw);
        const rz = dx * Math.sin(-yaw) + dz * Math.cos(-yaw);
        const left = 50 + (rx / scale) * 50;
        const top = 50 + (rz / scale) * 50;

        dots.push(
          <div
            key={a.id}
            className="compass-dot ammo"
            style={{ left: `${left}%`, top: `${top}%` }}
            title="Ammo Crate"
          />
        );
      }
    });

    return dots;
  };

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      
      {/* DAMAGE SCREEN FLASH */}
      {damageFlash && <div className="damage-overlay" />}
      {/* RETICLE CROSSHAIR */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: '4px',
        height: '4px',
        background: '#fff',
        borderRadius: '50%',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none'
      }} />

      {/* HITMARKER INDICATOR */}
      {hitMarker && (
        <div className={`hitmarker ${hitMarker.headshot ? 'headshot' : ''}`} />
      )}

      {/* SPAWN IMMUNITY WARNING */}
      {immunityTimer > 0 && (
        <div style={{
          position: 'absolute',
          top: '25%',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'rgba(0, 170, 255, 0.85)',
          color: '#fff',
          padding: '0.6rem 1.5rem',
          fontSize: '1.2rem',
          fontWeight: 'bold',
          letterSpacing: '0.1em',
          borderRadius: '4px',
          boxShadow: '0 0 10px rgba(0, 170, 255, 0.5)',
          border: '2px solid #00aaff',
          animation: 'pulse 1.2s infinite',
          zIndex: 10
        }}>
          ★ SPAWN IMMUNITY ACTIVE ({Math.ceil(immunityTimer)}s) ★
        </div>
      )}

      {/* TOP-CENTER: GAME STATUS */}
      <div className="hud-panel hud-top-center">
        <div style={{ fontSize: '0.8rem', color: 'rgba(223, 211, 190, 0.6)', letterSpacing: '0.15em' }}>
          TIME REMAINING
        </div>
        <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.8rem', color: '#fff' }}>
          {formatTime(matchTimer)}
        </div>
        
        {train.active && (
          <div style={{
            marginTop: '0.3rem',
            backgroundColor: 'var(--color-blood-red)',
            color: '#fff',
            fontSize: '0.8rem',
            padding: '0.2rem 0.6rem',
            animation: 'pulse 1s infinite'
          }}>
            LOCOMOTIVE IN STATION: LOOT VAULT!
          </div>
        )}
      </div>

      {/* TOP-LEFT: KILL FEED */}
      <div style={{ position: 'absolute', top: '1.5rem', left: '2rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', pointerEvents: 'none' }}>
        {killFeed.map(feed => (
          <div
            key={feed.id}
            style={{
              background: 'rgba(18,18,18,0.7)',
              color: 'var(--color-sand)',
              padding: '0.4rem 0.8rem',
              borderRadius: '2px',
              fontSize: '0.9rem',
              borderLeft: '3px solid var(--color-blood-red)'
            }}
          >
            {feed.message}
          </div>
        ))}
      </div>

      {/* TOP-RIGHT: RADAR COMPASS */}
      <div className="hud-panel hud-top-right" style={{ textAlign: 'center', width: '160px' }}>
        <div style={{ fontSize: '0.85rem', color: 'var(--color-gold)', fontFamily: 'var(--font-heading)', marginBottom: '0.3rem' }}>
          RADAR SENSORS
        </div>
        <div className="hud-compass">
          <div className="compass-center" />
          
          {/* Compass headings */}
          <div className="compass-marker" style={{ top: '2px', left: '50%', transform: 'translateX(-50%)' }}>N</div>
          <div className="compass-marker" style={{ bottom: '2px', left: '50%', transform: 'translateX(-50%)' }}>S</div>
          <div className="compass-marker" style={{ left: '4px', top: '50%', transform: 'translateY(-50%)' }}>W</div>
          <div className="compass-marker" style={{ right: '4px', top: '50%', transform: 'translateY(-50%)' }}>E</div>

          {renderCompassEntities()}
        </div>
      </div>

      {/* BOTTOM-LEFT: STATS & WANTED LEVEL */}
      <div className="hud-panel hud-bottom-left">
        {/* HP Bar */}
        <div style={{ marginBottom: '0.8rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.2rem' }}>
            <span>VITALITY (HP)</span>
            <strong>{health} / 100</strong>
          </div>
          <div style={{ width: '100%', height: '10px', backgroundColor: 'rgba(255,255,255,0.1)' }}>
            <div style={{
              width: `${health}%`,
              height: '100%',
              backgroundColor: health > 30 ? 'var(--color-gold)' : 'var(--color-blood-red)',
              transition: 'width 0.15s ease-out'
            }} />
          </div>
        </div>

        {/* Bounty Wanted Stars */}
        <div className="wanted-stars">
          {[1, 2, 3, 4, 5].map(starNum => (
            <span
              key={starNum}
              className={`star ${starNum <= getStarsCount() ? 'active' : ''}`}
            >
              ★
            </span>
          ))}
        </div>

        {/* Silver & Score stats */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', marginTop: '0.5rem' }}>
          <span>Silver: <strong style={{ color: '#fff' }}>${silverCollected}</strong></span>
          <span>Bounty: <strong style={{ color: 'var(--color-blood-red)' }}>{bounty}</strong></span>
        </div>
      </div>

      {/* BOTTOM-RIGHT: AMMO & ACTIVE WEAPON */}
      <div className="hud-panel hud-bottom-right">
        <div style={{ fontSize: '0.85rem', color: 'rgba(223, 211, 190, 0.6)' }}>
          EQUIPPED FIREARM
        </div>
        <div style={{
          fontFamily: 'var(--font-heading)',
          fontSize: '1.4rem',
          color: 'var(--color-gold)',
          textTransform: 'uppercase',
          marginBottom: '0.4rem'
        }}>
          {selectedWeapon}
        </div>
        <div style={{ fontSize: '1.8rem', color: '#fff' }}>
          {selectedWeapon === 'knife' || selectedWeapon === 'revolver' ? '∞' : `${ammo} / ${maxAmmo}`}
        </div>
      </div>

      {/* Control hints */}
      <div style={{
        position: 'absolute',
        bottom: '0.5rem',
        left: '50%',
        transform: 'translateX(-50%)',
        fontSize: '0.8rem',
        color: 'rgba(223,211,190,0.4)',
        textAlign: 'center'
      }}>
        WASD to Move | Shift to Sprint | Space to Jump | Left-click to Fire | Esc to unlock cursor
      </div>

      <style>{`
        @keyframes pulse {
          0% { opacity: 0.6; }
          50% { opacity: 1; }
          100% { opacity: 0.6; }
        }
      `}</style>
    </div>
  );
};
export default HUD;
