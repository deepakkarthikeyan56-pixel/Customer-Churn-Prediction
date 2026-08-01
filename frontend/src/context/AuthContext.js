import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api/api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

const readStoredAuth = () => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  const storedUser = localStorage.getItem('user') || sessionStorage.getItem('user');

  if (!token || !storedUser) {
    return { token: null, user: null };
  }

  try {
    return { token, user: JSON.parse(storedUser) };
  } catch {
    return { token: null, user: null };
  }
};

const persistAuth = (token, user, remember) => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');

  if (remember) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('rememberMe', 'true');
  } else {
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('user', JSON.stringify(user));
    localStorage.removeItem('rememberMe');
  }
};

export const AuthProvider = ({ children }) => {
  const initialAuth = readStoredAuth();
  const [user, setUser] = useState(initialAuth.user);
  const [token, setToken] = useState(initialAuth.token);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedAuth = readStoredAuth();
    if (storedAuth.token && storedAuth.user) {
      setToken(storedAuth.token);
      setUser(storedAuth.user);
    } else {
      setToken(null);
      setUser(null);
    }
    setLoading(false);
  }, []);

  const login = async (email, password, remember = false) => {
    const res = await authAPI.login({ email, password });
    const { token: newToken, user: userData } = res.data;
    persistAuth(newToken, userData, remember);
    setToken(newToken);
    setUser(userData);
    return res.data;
  };

  const register = async (username, email, password, remember = true) => {
    const res = await authAPI.register({ username, email, password });
    const { token: newToken, user: userData } = res.data;
    persistAuth(newToken, userData, remember);
    setToken(newToken);
    setUser(userData);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('rememberMe');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    setToken(null);
    setUser(null);
    try { authAPI.logout(); } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};
