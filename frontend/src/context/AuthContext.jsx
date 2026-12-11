import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { clearStoredToken, getStoredToken, storeToken } from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await authService.getMe();
      setUser(data.user);
    } catch (err) {
      if (err?.status === 401) {
        clearStoredToken();
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();

    const handleUnauthorized = () => {
      setUser(null);
    };

    window.addEventListener('taskflow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('taskflow:unauthorized', handleUnauthorized);
  }, [loadUser]);

  const login = async ({ email, password, rememberMe = true }) => {
    const data = await authService.login({ email, password, rememberMe });
    storeToken(data.token, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const register = async ({ name, email, password, autoLogin = false }) => {
    const data = await authService.register({ name, email, password });
    if (autoLogin) {
      storeToken(data.token, true);
      setUser(data.user);
    }
    return data.user;
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
  };

  const updateUserState = (nextUser) => {
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshUser: loadUser,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
