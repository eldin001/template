import { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_STORAGE_KEY = '@mbe_auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [justLoggedIn, setJustLoggedIn] = useState(false);

  // Controlla se l'utente è già loggato
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const savedUser = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
        if (savedUser) {
          setUser(JSON.parse(savedUser));
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.log('Errore controllo auth:', error);
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  // Login (accetta qualsiasi email/password)
  const login = async (email, password) => {
    const userData = {
      email,
      name: email.split('@')[0],
      loginTime: new Date().toISOString(),
    };

    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData));
      setUser(userData);
      setIsAuthenticated(true);
      setJustLoggedIn(true);
      return { success: true };
    } catch (error) {
      console.log('Errore login:', error);
      return { success: false, error: 'Errore durante il login' };
    }
  };

  // Logout
  const logout = async () => {
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.log('Errore logout:', error);
    }
  };

  // Resetta il flag di login appena effettuato
  const clearJustLoggedIn = () => {
    setJustLoggedIn(false);
  };

  const value = {
    isAuthenticated,
    isLoading,
    user,
    justLoggedIn,
    login,
    logout,
    clearJustLoggedIn,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve essere usato dentro AuthProvider');
  }
  return context;
}
