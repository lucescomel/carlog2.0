import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'theme';
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

const readChoice = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
};

// choice : 'light', 'dark' ou 'system' ; theme : thème réellement affiché
export const ThemeProvider = ({ children }) => {
  const [choice, setChoiceState]    = useState(readChoice);
  const [systemDark, setSystemDark] = useState(darkQuery.matches);

  useEffect(() => {
    const onSystemChange = (e) => setSystemDark(e.matches);
    // Garder les autres onglets synchronisés
    const onStorage = (e) => { if (e.key === STORAGE_KEY) setChoiceState(readChoice()); };
    darkQuery.addEventListener('change', onSystemChange);
    window.addEventListener('storage', onStorage);
    return () => {
      darkQuery.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const theme = choice === 'system' ? (systemDark ? 'dark' : 'light') : choice;

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  const setChoice = useCallback((next) => {
    setChoiceState(next);
    try {
      if (next === 'system') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // stockage bloqué : le choix vaut pour la session
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ choice, theme, setChoice }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
