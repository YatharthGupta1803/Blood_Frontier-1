import React, { useEffect } from 'react';
import { useGameStore } from '../store';

export const MainMenu: React.FC = () => {
  const { user, selectedWeapon, selectWeapon, setScreen, leaderboard, setLeaderboard, setUser } = useGameStore();

  useEffect(() => {
    // Fetch global leaderboard from backend
    fetch('http://localhost:8080/api/leaderboard')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setLeaderboard(data);
        }
      })
      .catch(console.error);
  }, [setLeaderboard]);

  const handleLogout = () => {
    localStorage.removeItem('frontier_token');
    localStorage.removeItem('frontier_email');
    setUser(null);
    setScreen('login');
  };

  const kdRatio = user ? (user.deaths === 0 ? user.kills : (user.kills / user.deaths).toFixed(2)) : 0;

  return (
    <div className="overlay-screen" style={{ flexDirection: 'row', gap: '3rem', padding: '3rem', flexWrap: 'wrap' }}>
      
      {/* LEFT PANEL: PROFILE & WEAPONS */}
      <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: '320px' }}>
        
        {/* Profile Card */}
        <div style={{ border: '3px solid var(--color-gold)', background: 'var(--color-panel)', padding: '1.5rem', borderRadius: '4px' }}>
          <h2 style={{ fontSize: '1.8rem', borderBottom: '2px solid var(--color-gold)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            ALIAS: {user?.username}
          </h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem', fontSize: '1.1rem' }}>
            <div>Level: <strong style={{ color: 'var(--color-gold)' }}>{user?.level}</strong></div>
            <div>Silver: <strong style={{ color: '#fff' }}>${user?.silver}</strong></div>
            <div>Reputation: <strong style={{ color: 'var(--color-gold)' }}>{user?.reputation} REP</strong></div>
            <div>Wins: <strong>{user?.wins}</strong></div>
            <div>Kills: <strong>{user?.kills}</strong></div>
            <div>K/D Ratio: <strong>{kdRatio}</strong></div>
          </div>
        </div>

        {/* Armory Weapon Select */}
        <div style={{ border: '3px solid var(--color-gold)', background: 'var(--color-panel)', padding: '1.5rem', borderRadius: '4px' }}>
          <h3 style={{ fontSize: '1.3rem', marginBottom: '1rem', borderBottom: '1px solid rgba(212,175,55,0.4)', paddingBottom: '0.5rem' }}>
            SELECT SIDEARM
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {[
              { id: 'revolver', name: 'Colt Peacemaker (Revolver)', desc: 'Balanced fire rate, 6 capacity.' },
              { id: 'rifle', name: 'Buffalo Rifle', desc: 'Slow reload, massive scope damage, 5 capacity.' },
              { id: 'shotgun', name: 'Double Barrel Shotgun', desc: 'High spread, lethal close-range, 2 capacity.' },
              { id: 'knife', name: 'Bowie Hunting Knife', desc: 'High melee slash damage, unlimited throws.' }
            ].map(w => (
              <div
                key={w.id}
                onClick={() => selectWeapon(w.id as any)}
                style={{
                  padding: '0.8rem',
                  border: `2px solid ${selectedWeapon === w.id ? 'var(--color-gold)' : 'rgba(223, 211, 190, 0.2)'}`,
                  background: selectedWeapon === w.id ? 'rgba(212, 175, 55, 0.15)' : 'transparent',
                  cursor: 'pointer',
                  borderRadius: '4px',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ fontWeight: 'bold', color: selectedWeapon === w.id ? 'var(--color-gold)' : '#fff' }}>{w.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'rgba(223,211,190,0.6)' }}>{w.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: LEADERBOARD & LAUNCH */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: '300px' }}>
        
        {/* Match Launch Control */}
        <div style={{ border: '3px solid var(--color-gold)', background: 'var(--color-panel)', padding: '2rem', borderRadius: '4px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '1.5rem', lineHeight: '1.1' }}>
            BLOOD<br/><span style={{ color: '#fff' }}>FRONTIER</span>
          </h1>

          <button onClick={() => setScreen('matchmaking')} className="btn-frontier" style={{ fontSize: '1.4rem', width: '100%', padding: '1rem 2rem', marginBottom: '1rem' }}>
            MOUNT UP / PLAY MVP
          </button>
          
          <button onClick={handleLogout} className="btn-frontier btn-frontier-danger" style={{ width: '100%' }}>
            RETIRE ALIAS (LOGOUT)
          </button>
        </div>

        {/* Global Leaderboards */}
        <div style={{ border: '3px solid var(--color-gold)', background: 'var(--color-panel)', padding: '1.5rem', borderRadius: '4px', flex: 1 }}>
          <h3 style={{ fontSize: '1.3rem', borderBottom: '1px solid rgba(212,175,55,0.4)', paddingBottom: '0.5rem', marginBottom: '0.8rem' }}>
            MOST WANTED LEADERS
          </h3>

          <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
            <table className="scoreboard-table">
              <thead>
                <tr>
                  <th>Cowboy</th>
                  <th>Level</th>
                  <th>Reputation</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((item, idx) => (
                  <tr key={idx} style={{ backgroundColor: item.username === user?.username ? 'rgba(212,175,55,0.1)' : 'transparent' }}>
                    <td>{idx + 1}. {item.username}</td>
                    <td>Lv. {item.level}</td>
                    <td style={{ color: 'var(--color-gold)', fontWeight: 'bold' }}>{item.reputation} REP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
};
export default MainMenu;
