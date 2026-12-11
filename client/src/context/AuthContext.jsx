import { createContext, useContext, useState } from 'react';
import { authAPI } from '../api/client';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('eb_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('eb_token'));

  const persistSession = (data) => {
    const nextUser = {
      _id: data._id,
      name: data.name,
      email: data.email,
      role: data.role,
    };
    localStorage.setItem('eb_token', data.token);
    localStorage.setItem('eb_user', JSON.stringify(nextUser));
    setToken(data.token);
    setUser(nextUser);
  };

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    persistSession(data);
    return data;
  };

  const register = async (payload) => {
    const { data } = await authAPI.register(payload);
    return data;
  };

  const verifyOtp = async (payload) => {
    const { data } = await authAPI.verifyOtp(payload);
    persistSession(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('eb_token');
    localStorage.removeItem('eb_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        verifyOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
