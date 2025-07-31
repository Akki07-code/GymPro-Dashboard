'use client';

import { useTheme } from '@/contexts/ThemeContext';
import { Dumbbell, Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative w-14 h-7 sm:w-16 sm:h-8 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 dark:from-blue-600 dark:to-purple-600 transition-all duration-500 ease-in-out shadow-lg hover:shadow-xl transform hover:scale-105 flex-shrink-0"
      aria-label={`Switch to ${theme === 'light' ? 'night' : 'day'} training mode`}
    >
      {/* Toggle Track */}
      <div className="absolute inset-1 bg-white/20 rounded-full backdrop-blur-sm"></div>
      
      {/* Toggle Handle */}
      <div className={`absolute top-0.5 sm:top-1 w-5 h-5 sm:w-6 sm:h-6 bg-white rounded-full shadow-md transition-all duration-500 ease-in-out flex items-center justify-center ${
        theme === 'dark' ? 'translate-x-7 sm:translate-x-8' : 'translate-x-0'
      }`}>
        {theme === 'light' ? (
          <Sun className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-yellow-500" />
        ) : (
          <Moon className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-blue-600" />
        )}
      </div>
      
      {/* Gym Icons */}
      <div className="absolute inset-0 flex items-center justify-between px-1.5 sm:px-2 pointer-events-none">
        <div className={`transition-all duration-500 ${theme === 'light' ? 'opacity-100 scale-100' : 'opacity-50 scale-75'}`}>
          <Dumbbell className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
        </div>
        <div className={`transition-all duration-500 ${theme === 'dark' ? 'opacity-100 scale-100' : 'opacity-50 scale-75'}`}>
          <Dumbbell className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
        </div>
      </div>
      
      {/* Glow Effect */}
      <div className={`absolute inset-0 rounded-full transition-all duration-500 ${
        theme === 'light' 
          ? 'bg-gradient-to-r from-yellow-400/20 to-orange-500/20' 
          : 'bg-gradient-to-r from-blue-600/20 to-purple-600/20'
      }`}></div>
    </button>
  );
}