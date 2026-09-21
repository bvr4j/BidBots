import { create } from 'zustand';

interface AppState {
    role: 'manager' | 'regional' | 'worker' | null;
    view: string;
    darkMode: boolean;
    setRole: (role: 'manager' | 'regional' | 'worker') => void;
    setView: (view: string) => void;
    toggleDarkMode: () => void;
}

export const useStore = create<AppState>((set) => ({
    role: null,
    view: 'login',
    darkMode: true,
    setRole: (role) => set({ role }),
    setView: (view) => set({ view }),
    toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
}));