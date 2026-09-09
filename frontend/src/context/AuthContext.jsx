import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const PRESET_USERS = [
  {
    role: 'ROLE_CUSTOMER',
    label: 'Cliente',
    email: 'cliente@gmail.com',
    password: 'cliente123',
    badge: 'Comprador',
    color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  },
  {
    role: 'ROLE_ORGANIZER',
    label: 'Organizador',
    email: 'organizador@vivaeventos.com',
    password: 'org123',
    badge: 'Producción',
    color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
  },
  {
    role: 'ROLE_LOGISTICS',
    label: 'Logística',
    email: 'logistica@vivaeventos.com',
    password: 'log123',
    badge: 'Control Puerta',
    color: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  },
  {
    role: 'ROLE_ADMIN',
    label: 'Administrador',
    email: 'admin@vivaeventos.com',
    password: 'admin123',
    badge: 'Super Admin',
    color: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
  },
];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('viva_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('viva_token'));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      api.setToken(token);
    }
  }, [token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.auth.login(email, password);
      // Expected: { token, type, id, email, fullName, role }
      setToken(res.token);
      setUser(res);
      api.setToken(res.token);
      localStorage.setItem('viva_user', JSON.stringify(res));
      return res;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await api.auth.register(userData);
      setToken(res.token);
      setUser(res);
      api.setToken(res.token);
      localStorage.setItem('viva_user', JSON.stringify(res));
      return res;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    api.setToken(null);
    localStorage.removeItem('viva_user');
  };

  const isOrganizer = user?.role === 'ROLE_ORGANIZER' || user?.role === 'ROLE_ADMIN';
  const isLogistics = user?.role === 'ROLE_LOGISTICS' || user?.role === 'ROLE_ADMIN';
  const isAdmin = user?.role === 'ROLE_ADMIN';
  const isCustomer = user?.role === 'ROLE_CUSTOMER';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isOrganizer,
        isLogistics,
        isAdmin,
        isCustomer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
