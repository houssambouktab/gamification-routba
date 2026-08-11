import { create } from 'zustand';
import type { Badge } from '../types/badge';

interface GamificationState {
  xp: number;
  level: number;
  badges: Badge[];
  addXp: (amount: number) => void;
  awardBadge: (badge: Badge) => void;
}

export const useGamificationStore = create<GamificationState>((set) => ({
  xp: 0,
  level: 1,
  badges: [],
  addXp: (amount) => set((state) => {
    const newXp = state.xp + amount;
    const newLevel = Math.floor(newXp / 1000) + 1; // simple level formula
    return { xp: newXp, level: newLevel };
  }),
  awardBadge: (badge) => set((state) => ({ badges: [...state.badges, badge] })),
}));
