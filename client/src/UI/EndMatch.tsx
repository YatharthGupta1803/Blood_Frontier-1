import React from 'react';
import { useGameStore } from '../store';

export const EndMatch: React.FC = () => {
  const { players, user, score, kills, deaths, silverCollected, setScreen, resetLocalStats } = useGameStore();

  // Sort players by final score
  const sortedScoreboard = [...players].sort((a, b) => b.score - a.score);
  const winner = sortedScoreboard[0];

  const handleReturn = () => {
    resetLocalStats();
    setScreen('main-menu');
  };

  const kdRatio = deaths === 0 ? kills : (kills / deaths).toFixed(2);

  return (
    <div className="overlay-screen">
      <div className="wanted-card" style={{ maxWidth: '550px', padding: '2.5rem' }}>
        <h2 style={{ fontSize: '2.8rem', color: '#8b0000', marginBottom: '0.2rem' }}>OUTPOST OVER</h2>
        <h3 style={{ color: '#5c4033', textShadow: 'none', marginBottom: '1.5rem', fontSize: '1rem' }}>
          FINAL SCOREBOARD AND EXTRACTION SUMMARY
        </h3>

        {/* Winner Highlight */}
        {winner && (
          <div style={{
            backgroundColor: 'rgba(212, 175, 55, 0.15)',
            border: '2px solid var(--color-gold)',
            padding: '0.6rem',
            color: '#3b2f2f',
            fontWeight: 'bold',
            fontSize: '1.1rem',
            marginBottom: '1rem'
          }}>
            🏆 CHAMPION OUTLAW: {winner.username} (${winner.score})
          </div>
        )}

        {/* Scoreboard Table */}
        <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '1.5rem', backgroundColor: 'rgba(255,255,255,0.4)', borderRadius: '2px' }}>
          <table className="scoreboard-table" style={{ color: '#3b2f2f' }}>
            <thead>
              <tr style={{ color: '#3b2f2f' }}>
                <th style={{ color: '#8b0000' }}>Outlaw</th>
                <th style={{ color: '#8b0000' }}>Kills</th>
                <th style={{ color: '#8b0000' }}>Deaths</th>
                <th style={{ color: '#8b0000' }}>Score</th>
              </tr>
            </thead>
            <tbody>
              {sortedScoreboard.map((p, idx) => (
                <tr key={p.id} style={{ fontWeight: p.username === user?.username ? 'bold' : 'normal' }}>
                  <td>{idx + 1}. {p.username} {p.isBot ? '(BOT)' : ''}</td>
                  <td>{p.kills}</td>
                  <td>{p.deaths}</td>
                  <td style={{ fontWeight: 'bold' }}>{p.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Personal Details */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.6rem',
          borderTop: '2px dashed rgba(59,47,47,0.3)',
          paddingTop: '1rem',
          marginBottom: '2rem',
          textAlign: 'left',
          fontSize: '1.05rem',
          color: '#3b2f2f'
        }}>
          <div>Kills: <strong>{kills}</strong></div>
          <div>Deaths: <strong>{deaths}</strong></div>
          <div>K/D Ratio: <strong>{kdRatio}</strong></div>
          <div>Silver Extracted: <strong style={{ color: '#8b0000' }}>${silverCollected}</strong></div>
          <div>Reputation Gained: <strong style={{ color: '#8b0000' }}>+{score} REP</strong></div>
        </div>

        <button onClick={handleReturn} className="btn-frontier" style={{ width: '100%' }}>
          RETURN TO TOWN
        </button>
      </div>
    </div>
  );
};
export default EndMatch;
