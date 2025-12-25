import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from './useStore';
import { login, register, logout, getMe, clearError, setAccessToken } from '../store/slices/authSlice';
import { LoginCredentials, RegisterCredentials } from '../types';

export const useAuth = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const { user, isAuthenticated, isLoading, error } = useAppSelector((state) => state.auth);

    // Check auth on mount
    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        if (token && !user) {
            dispatch(getMe());
        }
    }, [dispatch, user]);

    const handleLogin = useCallback(
        async (credentials: LoginCredentials) => {
            const result = await dispatch(login(credentials));
            if (login.fulfilled.match(result)) {
                navigate('/chat');
            }
        },
        [dispatch, navigate]
    );

    const handleRegister = useCallback(
        async (credentials: RegisterCredentials) => {
            const result = await dispatch(register(credentials));
            if (register.fulfilled.match(result)) {
                navigate('/chat');
            }
        },
        [dispatch, navigate]
    );

    const handleLogout = useCallback(async () => {
        await dispatch(logout());
        navigate('/login');
    }, [dispatch, navigate]);

    const handleGoogleCallback = useCallback(
        (token: string) => {
            dispatch(setAccessToken(token));
            dispatch(getMe());
            navigate('/chat');
        },
        [dispatch, navigate]
    );

    const handleClearError = useCallback(() => {
        dispatch(clearError());
    }, [dispatch]);

    return {
        user,
        isAuthenticated,
        isLoading,
        error,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
        handleGoogleCallback,
        clearError: handleClearError,
    };
};

export default useAuth;
