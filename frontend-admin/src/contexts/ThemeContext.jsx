import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('auto');
  const [isDark, setIsDark] = useState(false);

  // Fonction pour déterminer si c'est l'heure du mode sombre (18h-6h)
  const isNightTime = () => {
    const hour = new Date().getHours();
    return hour >= 18 || hour < 6;
  };

  // Fonction pour appliquer le thème
  const applyTheme = (newTheme) => {
    let shouldBeDark = false;

    if (newTheme === 'dark') {
      shouldBeDark = true;
    } else if (newTheme === 'light') {
      shouldBeDark = false;
    } else if (newTheme === 'auto') {
      shouldBeDark = isNightTime();
    }

    setIsDark(shouldBeDark);
    
    // Appliquer la classe au document
    if (shouldBeDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Sauvegarder la préférence
    localStorage.setItem('theme-preference', newTheme);
  };

  // Changer le thème
  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    applyTheme(newTheme);
  };

  // Initialisation et gestion automatique
  useEffect(() => {
    // Récupérer la préférence sauvegardée ou utiliser 'auto' par défaut
    const savedTheme = localStorage.getItem('theme-preference') || 'auto';
    setTheme(savedTheme);
    applyTheme(savedTheme);

    // Vérifier toutes les minutes si on est en mode auto
    const interval = setInterval(() => {
      if (theme === 'auto') {
        const shouldBeDark = isNightTime();
        if (shouldBeDark !== isDark) {
          setIsDark(shouldBeDark);
          if (shouldBeDark) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      }
    }, 60000); // Vérifier toutes les minutes

    return () => clearInterval(interval);
  }, [theme, isDark]);

  const value = {
    theme,
    isDark,
    changeTheme,
    isNightTime: isNightTime(),
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};