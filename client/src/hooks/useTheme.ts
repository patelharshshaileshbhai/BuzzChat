import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from './useStore';
import { setTheme, toggleTheme } from '../store/slices/themeSlice';
import { ThemeType } from '../types';

export const useTheme = () => {
    const dispatch = useAppDispatch();
    const { current: theme } = useAppSelector((state) => state.theme);

    const changeTheme = useCallback(
        (newTheme: ThemeType) => {
            dispatch(setTheme(newTheme));
        },
        [dispatch]
    );

    const cycleTheme = useCallback(() => {
        dispatch(toggleTheme());
    }, [dispatch]);

    return {
        theme,
        setTheme: changeTheme,
        toggleTheme: cycleTheme,
        isDark: theme === 'dark',
        isLight: theme === 'light',
        isNeon: theme === 'neon-blue',
    };
};

export default useTheme;
