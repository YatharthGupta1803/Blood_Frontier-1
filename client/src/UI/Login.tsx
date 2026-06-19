import React, { useState, useEffect } from 'react';
import { useGameStore } from '../store';

export const Login: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const setUser = useGameStore(s => s.setUser);
  const setScreen = useGameStore(s => s.setScreen);

  // Check persistent session on load
  useEffect(() => {
    const savedToken = localStorage.getItem('frontier_token');
    const savedEmail = localStorage.getItem('frontier_email');
    if (savedToken && savedEmail) {
      setLoading(true);
      fetch(`http://localhost:8080/api/profile/${encodeURIComponent(savedEmail)}`, {
        headers: { 'Authorization': `Bearer ${savedToken}` }
      })
      .then(res => {
        if (!res.ok) throw new Error('Session expired');
        return res.json();
      })
      .then(userProfile => {
        // Recover session
        setUser({
          id: userProfile.id || userProfile.user_id,
          email: userProfile.email,
          username: userProfile.username,
          level: userProfile.level,
          silver: userProfile.silver,
          reputation: userProfile.reputation,
          kills: userProfile.kills,
          deaths: userProfile.deaths,
          wins: userProfile.wins
        });
        setScreen('main-menu');
      })
      .catch(() => {
        // Clear expired session
        localStorage.removeItem('frontier_token');
        localStorage.removeItem('frontier_email');
      })
      .finally(() => setLoading(false));
    }
  }, [setUser, setScreen]);

  // Google OAuth Client Initialization
  useEffect(() => {
    const initGoogle = () => {
      const g = (window as any).google;
      if (g && g.accounts) {
        g.accounts.id.initialize({
          client_id: ((import.meta as any).env.VITE_GOOGLE_CLIENT_ID || '1017361250269-dummy.apps.googleusercontent.com'),
          callback: handleGoogleCredentialResponse
        });
        g.accounts.id.renderButton(
          document.getElementById('google-signin-div'),
          { theme: 'outline', size: 'large', width: 330 }
        );
      }
    };

    // Retry in case script loads slowly
    const timer = setInterval(() => {
      if ((window as any).google) {
        initGoogle();
        clearInterval(timer);
      }
    }, 500);

    return () => clearInterval(timer);
  }, []);

  const handleGoogleCredentialResponse = async (response: any) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8080/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential })
      });
      const data = await res.json();
      if (data.status === 'success') {
        localStorage.setItem('frontier_token', data.token);
        localStorage.setItem('frontier_email', data.user.email);
        setUser(data.user);
        setScreen('main-menu');
      } else {
        setError(data.message || 'Google authentication failed.');
      }
    } catch (err) {
      setError('Cannot connect to auth server.');
    } finally {
      setLoading(false);
    }
  };

  const handleCredentialAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password || (isSignUp && !username)) {
      setError('Please fill in all requested fields.');
      return;
    }

    setLoading(true);
    const endpoint = isSignUp ? 'register' : 'login';
    try {
      const response = await fetch(`http://localhost:8080/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, password })
      });
      const data = await response.json();
      if (data.status === 'success') {
        localStorage.setItem('frontier_token', data.token);
        localStorage.setItem('frontier_email', data.user.email);
        setUser(data.user);
        setScreen('main-menu');
      } else {
        setError(data.message || 'Credentials authentication failed.');
      }
    } catch (err) {
      setError('Cannot connect to registration server.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="overlay-screen">
        <div className="wanted-card" style={{ maxWidth: '350px' }}>
          <h2 style={{ fontSize: '2rem' }}>LOADING...</h2>
          <p style={{ marginTop: '1rem', color: '#3b2f2f' }}>Authenticating telegraph credentials...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overlay-screen">
      <div className="wanted-card">
        <h2>WANTED</h2>
        <h3 style={{ color: '#3b2f2f', textShadow: 'none', marginBottom: '1rem', fontSize: '1.1rem' }}>
          {isSignUp ? 'REGISTER NEW COWBOY ALIAS' : 'ENTER THE RED VALLEY OUTPOST'}
        </h3>

        {error && <p style={{ color: 'red', marginBottom: '0.8rem', fontWeight: 'bold', fontSize: '0.9rem' }}>{error}</p>}

        <form onSubmit={handleCredentialAuth}>
          <input
            type="email"
            className="input-frontier"
            placeholder="TELEGRAPH EMAIL"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ color: '#3b2f2f', borderColor: '#3b2f2f' }}
            required
          />
          
          {isSignUp && (
            <input
              type="text"
              className="input-frontier"
              placeholder="COWBOY ALIAS (NAME)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{ color: '#3b2f2f', borderColor: '#3b2f2f' }}
              required
            />
          )}

          <input
            type="password"
            className="input-frontier"
            placeholder="SECURE PASSWORD"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ color: '#3b2f2f', borderColor: '#3b2f2f' }}
            required
          />

          <button type="submit" className="btn-frontier" style={{ width: '100%', marginBottom: '0.8rem' }}>
            {isSignUp ? 'SIGN UP / CREATE' : 'SIGN IN / ENTER'}
          </button>
        </form>

        <div style={{ margin: '0.8rem 0', fontSize: '0.9rem', color: '#3b2f2f' }}>
          {isSignUp ? (
            <span>Already have an alias? <strong style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setIsSignUp(false)}>Sign In here</strong></span>
          ) : (
            <span>New outlaw? <strong style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setIsSignUp(true)}>Sign Up here</strong></span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', margin: '0.8rem 0' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(59,47,47,0.3)' }} />
          <span style={{ margin: '0 0.5rem', fontSize: '0.8rem', color: '#3b2f2f' }}>OR SIGN IN WITH</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(59,47,47,0.3)' }} />
        </div>

        {/* Google Identity render container */}
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '0.5rem' }}>
          <div id="google-signin-div" style={{ maxWidth: '330px' }} />
        </div>
      </div>
    </div>
  );
};
export default Login;
