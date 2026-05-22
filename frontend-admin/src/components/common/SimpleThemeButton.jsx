import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { SunIcon, MoonIcon, ComputerDesktopIcon } from '@heroicons/react/24/outline';

const SimpleThemeButton = ({ className = "" }) => {
  const { theme, isDark, changeTheme } = useTheme();

  const cycleTheme = () => {
    const nextTheme = theme === 'auto' ? 'light' : theme === 'light' ? 'dark' : 'auto';
    changeTheme(nextTheme);
  };

  const getIcon = () => {
    switch (theme) {
      case 'light':
        return <SunIcon className="w-4 h-4" />;
      case 'dark':
        return <MoonIcon className="w-4 h-4" />;
      default:
        return <ComputerDesktopIcon className="w-4 h-4" />;
    }
  };

  const getLabel = () => {
    switch (theme) {
      case 'light':
        return 'Clair';
      case 'dark':
        return 'Sombre';
      default:
        return 'Auto';
    }
  };

  return (
    <button
      onClick={cycleTheme}
      className={`
        flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200
        ${isDark 
          ? 'bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600' 
          : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm'
        }
        ${className}
      `}
      title={`Thème actuel: ${getLabel()} - Cliquer pour changer`}
    >
      {getIcon()}
      <span className="text-sm font-medium">
        {getLabel()}
      </span>
    </button>
  );
};

export default SimpleThemeButton;