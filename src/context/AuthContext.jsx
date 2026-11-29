import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isSetupRequired, setIsSetupRequired] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      try {
        if (!window.api) {
          console.warn('Electron window.api not available (running in browser mode)');
          setLoading(false);
          return;
        }

        const setupRes = await window.api.auth.checkInitialSetup();
        if (setupRes.success && setupRes.data.isSetupRequired) {
          setIsSetupRequired(true);
        }
        // System always opens on login form first
        setUser(null);
      } catch (err) {
        console.error('Auth verification error:', err);
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
  }, []);

  const login = async (username, password) => {
    if (!window.api) throw new Error('API not available');
    const res = await window.api.auth.login({ username, password });
    if (!res.success) {
      throw new Error(res.error || 'Invalid username or password');
    }
    sessionStorage.setItem('cheque_auth_token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const setupInitialAdmin = async ({ username, password, fullName }) => {
    if (!window.api) throw new Error('API not available');
    const res = await window.api.auth.setupInitialAdmin({ username, password, fullName });
    if (!res.success) {
      throw new Error(res.error || 'Setup failed');
    }
    sessionStorage.setItem('cheque_auth_token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    setIsSetupRequired(false);
    return res.data;
  };

  const logout = async () => {
    if (window.api && token) {
      try {
        await window.api.auth.logout(token);
      } catch (e) {
        console.warn('Logout error:', e);
      }
    }
    sessionStorage.removeItem('cheque_auth_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isSetupRequired,
        loading,
        login,
        setupInitialAdmin,
        logout,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
