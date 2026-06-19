import React, { useEffect, useState } from 'react';
import { useGameStore } from '../store';

export const Matchmaking: React.FC = () => {
  const setScreen = useGameStore(s => s.setScreen);
  const [statusText, setStatusText] = useState('RIDING TO RED VALLEY...');

  const tips = [
    "High-bounty players are marked on the compass. Hunt them down!",
    "The Train arrives every 3 minutes, containing premium gold/silver nuggets.",
    "Bowie Knife throws have arc physics. Target slightly above enemy heads.",
    "Sprinting drains stamina. Jumping or sliding consumes it instantly."
  ];
  
  const [tipIndex] = useState(() => Math.floor(Math.random() * tips.length));

  useEffect(() => {
    const statuses = [
      'SADDLING HORSES...',
      'CONNECTING TO TELEGRAPH...',
      'CORRALLING OUTLAWS...',
      'SPAWNING SHERIFF BOT SQUAD...',
      'ENTER FRONTIER OUTPOST...'
    ];
    
    let index = 0;
    const interval = setInterval(() => {
      if (index < statuses.length - 1) {
        setStatusText(statuses[index]);
        index++;
      }
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="overlay-screen" style={{ background: '#121212' }}>
      
      <div className="wanted-card" style={{ maxWidth: '400px' }}>
        <h2 style={{ fontSize: '2.5rem', color: '#8b0000', marginBottom: '1rem' }}>SEARCHING</h2>
        
        <div style={{
          width: '60px',
          height: '60px',
          border: '6px solid rgba(139,0,0,0.2)',
          borderTopColor: '#8b0000',
          borderRadius: '50%',
          margin: '2rem auto',
          animation: 'spin 1.2s linear infinite'
        }} />

        <div style={{ fontSize: '1.2rem', fontWeight: 'bold', letterSpacing: '0.05em', color: '#3b2f2f', marginBottom: '1.5rem' }}>
          {statusText}
        </div>

        {/* Tip Box */}
        <div style={{
          backgroundColor: 'rgba(59, 47, 47, 0.08)',
          borderLeft: '4px solid #8b0000',
          padding: '0.8rem',
          textAlign: 'left',
          fontSize: '0.9rem',
          color: '#5c4033',
          marginBottom: '2rem'
        }}>
          <strong>TIP:</strong> {tips[tipIndex]}
        </div>

        <button onClick={() => setScreen('main-menu')} className="btn-frontier btn-frontier-danger" style={{ width: '100%' }}>
          ABANDON SEARCH
        </button>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
export default Matchmaking;
