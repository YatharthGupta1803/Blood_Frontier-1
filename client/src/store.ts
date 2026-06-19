import { create } from 'zustand';

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  level: number;
  silver: number;
  reputation: number;
  kills: number;
  deaths: number;
  wins: number;
}

export interface MatchPlayer {
  id: string;
  username: string;
  x: number;
  y: number;
  z: number;
  health: number;
  score: number;
  kills: number;
  deaths: number;
  bounty: number;
  isBot: boolean;
  selectedWeapon: string;
  immunityTimer?: number;
}

export type ScreenType = 'login' | 'main-menu' | 'matchmaking' | 'playing' | 'end-match';

interface GameState {
  user: UserProfile | null;
  screen: ScreenType;
  selectedWeapon: 'revolver' | 'rifle' | 'shotgun' | 'knife';
  matchTimer: number;
  isMatchActive: boolean;
  players: MatchPlayer[];
  silvers: { id: string; x: number; y: number; z: number; value: number }[];
  ammoPickups: { id: string; x: number; y: number; z: number }[];
  train: { active: boolean; x: number; z: number; phase: string; timer: number };
  
  // Local HUD tracking
  health: number;
  ammo: number;
  maxAmmo: number;
  score: number;
  bounty: number;
  kills: number;
  deaths: number;
  silverCollected: number;
  immunityTimer: number;
  
  // Feedback triggers
  hitMarker: { active: boolean; headshot: boolean } | null;
  damageFlash: boolean;
  killFeed: { id: string; message: string }[];
  
  // Leaderboard cache
  leaderboard: { username: string; reputation: number; level: number; kills: number }[];

  // Actions
  setUser: (user: UserProfile | null) => void;
  setScreen: (screen: ScreenType) => void;
  selectWeapon: (weapon: 'revolver' | 'rifle' | 'shotgun' | 'knife') => void;
  updateGameState: (state: any, selfId: string) => void;
  triggerHitMarker: (headshot: boolean) => void;
  triggerDamageFlash: () => void;
  addKillFeed: (message: string) => void;
  setLeaderboard: (records: any[]) => void;
  resetLocalStats: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  user: null,
  screen: 'login',
  selectedWeapon: 'revolver',
  matchTimer: 600,
  isMatchActive: false,
  players: [],
  silvers: [],
  ammoPickups: [],
  train: { active: false, x: 0, z: 0, phase: 'inactive', timer: 0 },
  
  health: 100,
  ammo: 6,
  maxAmmo: 6,
  score: 0,
  bounty: 0,
  kills: 0,
  deaths: 0,
  silverCollected: 0,
  immunityTimer: 0,
  
  hitMarker: null,
  damageFlash: false,
  killFeed: [],
  leaderboard: [],

  setUser: (user) => set({ user }),
  setScreen: (screen) => set({ screen }),
  selectWeapon: (weapon) => {
    let maxAmmo = 6;
    if (weapon === 'rifle') maxAmmo = 5;
    else if (weapon === 'shotgun') maxAmmo = 2;
    else if (weapon === 'knife') maxAmmo = 1;
    set({ selectedWeapon: weapon, ammo: maxAmmo, maxAmmo });
  },
  
  updateGameState: (state, selfId) => {
    const prevHealth = get().health;
    const selfPlayer = state.players.find((p: any) => p.id === selfId);
    const newHealth = selfPlayer ? selfPlayer.health : 100;

    // Trigger visual flash if player was hit and lost health
    if (newHealth < prevHealth && newHealth > 0) {
      get().triggerDamageFlash();
    }
    
    // Add kill feed updates if deaths occur
    state.players.forEach((p: any) => {
      if (p.hasDiedThisTick) {
        const feedId = Math.random().toString(36).substring(2, 9);
        const msg = `${p.username} was gunned down!`;
        set(s => ({
          killFeed: [...s.killFeed.slice(-3), { id: feedId, message: msg }]
        }));
      }
    });

    set({
      isMatchActive: state.matchActive,
      matchTimer: state.matchTimer,
      players: state.players,
      silvers: state.silvers,
      ammoPickups: state.ammoPickups || [],
      train: state.train,
      health: newHealth,
      score: selfPlayer ? selfPlayer.score : 0,
      bounty: selfPlayer ? selfPlayer.bounty : 0,
      kills: selfPlayer ? selfPlayer.kills : 0,
      deaths: selfPlayer ? selfPlayer.deaths : 0,
      silverCollected: selfPlayer ? selfPlayer.silverCollected : 0,
      immunityTimer: selfPlayer ? (selfPlayer.immunityTimer || 0) : 0,
    });

    // Handle end-match navigation automatically when server match signals inactive
    if (!state.matchActive && get().screen === 'playing') {
      set({ screen: 'end-match' });
    }
  },

  triggerHitMarker: (headshot) => {
    set({ hitMarker: { active: true, headshot } });
    setTimeout(() => {
      set({ hitMarker: null });
    }, 150);
  },

  triggerDamageFlash: () => {
    set({ damageFlash: true });
    setTimeout(() => {
      set({ damageFlash: false });
    }, 250);
  },

  addKillFeed: (message) => {
    const id = Math.random().toString(36).substring(2, 9);
    set(s => ({
      killFeed: [...s.killFeed.slice(-3), { id, message }]
    }));
  },

  setLeaderboard: (leaderboard) => set({ leaderboard }),

  resetLocalStats: () => set({
    health: 100,
    score: 0,
    bounty: 0,
    kills: 0,
    deaths: 0,
    silverCollected: 0,
    killFeed: []
  })
}));
