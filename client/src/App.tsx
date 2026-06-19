import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useGameStore } from './store';
import { Login } from './UI/Login';
import { MainMenu } from './UI/MainMenu';
import { Matchmaking } from './UI/Matchmaking';
import { HUD } from './UI/HUD';
import { EndMatch } from './UI/EndMatch';
import { GameEngine } from './game/engine';

export const App: React.FC = () => {
  const { screen, user, setScreen, updateGameState } = useGameStore();
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [selfId, setSelfId] = useState<string>('');
  const engineRef = useRef<GameEngine | null>(null);

  // Manage WebSockets Lifecycle
  useEffect(() => {
    if (screen === 'matchmaking' && user && !socket) {
      console.log('Establishing connection to game server...');
      const token = localStorage.getItem('frontier_token') || '';
      const ws = new WebSocket(`ws://localhost:8080?token=${encodeURIComponent(token)}`);

      ws.onopen = () => {
        ws.send(JSON.stringify({
          event: 'join',
          payload: { id: user.id, username: user.username }
        }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const { event: wsEvent, payload } = data;

          switch (wsEvent) {
            case 'joined':
              setSelfId(payload.selfId);
              setScreen('playing');
              break;

            case 'state_update':
              // Sync Zustand global store
              updateGameState(payload, user.id);
              // Sync ThreeJS Render scene
              if (engineRef.current) {
                engineRef.current.syncNetworkState(payload);
              }
              break;

            case 'hit_confirmed':
              if (payload.attackerId === user.id && engineRef.current) {
                engineRef.current.playHitEffect(payload.headshot);
              }
              // If the local player is hit, play a damage sound
              if (payload.victimId === user.id && engineRef.current) {
                engineRef.current.playDamageSound();
              }
              // Add death announcements or details to kill feed
              if (payload.victimHealth <= 0) {
                useGameStore.getState().addKillFeed(
                  `💀 ${payload.attackerId === user.id ? 'You' : payload.attackerId} gunned down ${payload.victimName}!`
                );
              }
              break;

            case 'shot_fired':
              // Render remote tracers and play spatial audio (bullets "coming towards you"!)
              if (payload.attackerId !== user.id && engineRef.current) {
                const origin = new THREE.Vector3(payload.origin.x, payload.origin.y, payload.origin.z);
                const dir = new THREE.Vector3(payload.dir.x, payload.dir.y, payload.dir.z);
                engineRef.current.createTracer(origin, dir);
                engineRef.current.playSpatialShotSound(origin, payload.weapon);
              }
              break;

            case 'ammo_collected':
              if (engineRef.current) {
                engineRef.current.playAmmoCollectedSound();
              }
              const currentWeapon = useGameStore.getState().selectedWeapon;
              let maxAmmo = 6;
              if (currentWeapon === 'rifle') maxAmmo = 5;
              else if (currentWeapon === 'shotgun') maxAmmo = 2;
              else if (currentWeapon === 'knife') maxAmmo = 1;
              useGameStore.setState({ ammo: maxAmmo });
              break;
          }
        } catch (err) {
          console.error('Socket message parse error', err);
        }
      };

      ws.onclose = () => {
        console.log('Connection closed.');
        setSocket(null);
        if (useGameStore.getState().screen === 'playing') {
          setScreen('main-menu');
        }
      };

      ws.onerror = (err) => {
        console.error('Socket encounter error', err);
      };

      setSocket(ws);
    }

    // Clean up socket when retreating back to main menu
    if (screen === 'main-menu' && socket) {
      socket.close();
      setSocket(null);
    }
  }, [screen, user, socket, setScreen, updateGameState]);

  // Mount / Destroy ThreeJS Engine
  useEffect(() => {
    if (screen === 'playing' && canvasContainerRef.current && socket && selfId) {
      // Expose THREE on window for tracer construction helper
      (window as any).THREE = THREE;
      
      const engine = new GameEngine(canvasContainerRef.current, socket, selfId);
      engineRef.current = engine;

      return () => {
        console.log('Destroying ThreeJS engine context...');
        if (engineRef.current) {
          engineRef.current.destroy();
          engineRef.current = null;
        }
      };
    }
  }, [screen, socket, selfId]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      
      {/* ThreeJS viewport rendering element */}
      {screen === 'playing' && (
        <div
          ref={canvasContainerRef}
          style={{ width: '100%', height: '100%', cursor: 'pointer' }}
        />
      )}

      {/* Screen Router components overlay */}
      {screen === 'login' && <Login />}
      {screen === 'main-menu' && <MainMenu />}
      {screen === 'matchmaking' && <Matchmaking />}
      {screen === 'playing' && <HUD />}
      {screen === 'end-match' && <EndMatch />}

    </div>
  );
};
export default App;
