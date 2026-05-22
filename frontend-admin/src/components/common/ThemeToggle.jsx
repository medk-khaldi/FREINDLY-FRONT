import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { SunIcon, MoonIcon, ComputerDesktopIcon } from '@heroicons/react/24/outline';

const ThemeToggle = ({ className = "", compact = false }) => {
  const { theme, isDark, changeTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const themes = [
    { 
      key: 'light', 
      label: 'Clair', 
      icon: SunIcon,
      description: 'Mode clair permanent'
    },
    { 
      key: 'dark', 
      label: 'Sombre', 
      icon: MoonIcon,
      description: 'Mode sombre permanent'
    },
    { 
      key: 'auto', 
      label: 'Auto', 
      icon: ComputerDesktopIcon,
      description: 'Automatique selon l\'heure (6h-18h: clair, 18h-6h: sombre)'
    }
  ];

  const currentTheme = themes.find(t => t.key === theme);
  const CurrentIcon = currentTheme?.icon || ComputerDesktopIcon;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleThemeChange = (newTheme) => {
    changeTheme(newTheme);
    setIsOpen(false);
  };

  if (compact) {
    const cycleTheme = () => {
      const nextTheme = theme === 'auto' ? 'light' : theme === 'light' ? 'dark' : 'auto';
      changeTheme(nextTheme);
    };

    return (
      <div className={className}>
        <button
          onClick={cycleTheme}
          className={`
            flex items-center justify-center p-2 rounded-lg transition-all duration-200
            ${isDark 
              ? 'bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600' 
              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm'
            }
          `}
          title={`Thème: ${currentTheme?.label} - Cliquer pour changer`}
        >
          <CurrentIcon className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200
          ${isDark 
            ? 'bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600' 
            : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm'
          }
        `}
        title={`Thème: ${currentTheme?.label}`}
      >
        <CurrentIcon className="w-4 h-4" />
        <span className="text-sm font-medium">
          {currentTheme?.label}
        </span>
      </button>

      {/* Menu déroulant */}
      {isOpen && (
        <div className={`
          absolute right-0 top-full mt-2 w-64 rounded-xl shadow-lg border z-[9999]
          ${isDark 
            ? 'bg-slate-800 border-slate-700' 
            : 'bg-white border-slate-200'
          }
        `}>
          <div className="p-2">
            {themes.map((themeOption) => {
              const Icon = themeOption.icon;
              const isActive = theme === themeOption.key;
              
              return (
                <button
                  key={themeOption.key}
                  onClick={() => handleThemeChange(themeOption.key)}
                  className={`
                    w-full flex items-start gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 text-left
                    ${isActive
                      ? (isDark 
                          ? 'bg-slate-700 text-slate-100' 
                          : 'bg-slate-100 text-slate-900'
                        )
                      : (isDark 
                          ? 'hover:bg-slate-700 text-slate-300' 
                          : 'hover:bg-slate-50 text-slate-700'
                        )
                    }
                  `}
                >
                  <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                    isActive 
                      ? (isDark ? 'text-emerald-400' : 'text-emerald-600')
                      : (isDark ? 'text-slate-400' : 'text-slate-500')
                  }`} />
                  <div>
                    <div className={`font-medium text-sm ${
                      isActive 
                        ? (isDark ? 'text-slate-100' : 'text-slate-900')
                        : (isDark ? 'text-slate-200' : 'text-slate-800')
                    }`}>
                      {themeOption.label}
                      {isActive && (
                        <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                          isDark ? 'bg-emerald-900 text-emerald-300' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          Actif
                        </span>
                      )}
                    </div>
                    <div className={`text-xs mt-0.5 ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}>
                      {themeOption.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          
          {/* Indicateur d'état actuel */}
          <div className={`px-3 py-2 border-t text-xs ${
            isDark 
              ? 'border-slate-700 text-slate-400 bg-slate-900/50' 
              : 'border-slate-200 text-slate-500 bg-slate-50'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                isDark ? 'bg-orange-400' : 'bg-yellow-400'
              }`}></div>
              Actuellement: {isDark ? 'Mode sombre' : 'Mode clair'}
              {theme === 'auto' && (
                <span className="ml-1">(automatique)</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeToggle;