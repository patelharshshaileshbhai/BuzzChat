import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ThemeState, ThemeType } from '../../types';

// Get initial theme from localStorage or default to dark
const getInitialTheme = (): ThemeType => {
    const saved = localStorage.getItem('theme') as ThemeType;
    if (saved && ['light', 'dark', 'neon-blue', 'neon-best'].includes(saved)) {
        return saved;
    }
    // Check system preference
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
        return 'neon-best';
    }
    return 'neon-best'; // Default to neon-best
};

const initialState: ThemeState = {
    current: getInitialTheme(),
};

// Apply theme to document
const applyTheme = (theme: ThemeType) => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
};

// Apply initial theme
applyTheme(initialState.current);

const themeSlice = createSlice({
    name: 'theme',
    initialState,
    reducers: {
        setTheme(state, action: PayloadAction<ThemeType>) {
            state.current = action.payload;
            applyTheme(action.payload);
        },
        toggleTheme(state) {
            const themes: ThemeType[] = ['light', 'dark', 'neon-blue', 'neon-best'];
            const currentIndex = themes.indexOf(state.current);
            const nextIndex = (currentIndex + 1) % themes.length;
            state.current = themes[nextIndex];
            applyTheme(themes[nextIndex]);
        },
    },
});

export const { setTheme, toggleTheme } = themeSlice.actions;
export default themeSlice.reducer;
