'use client';

import { RefreshCw } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  text?: string;
  className?: string;
  variant?: 'default' | 'primary' | 'secondary';
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12'
};

const variantClasses = {
  default: 'text-gray-600 dark:text-gray-400',
  primary: 'text-indigo-600 dark:text-indigo-400',
  secondary: 'text-gray-500 dark:text-gray-500'
};

export default function LoadingSpinner({ 
  size = 'md', 
  text, 
  className = '',
  variant = 'default' 
}: LoadingSpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <RefreshCw 
        className={`animate-spin ${sizeClasses[size]} ${variantClasses[variant]}`} 
      />
      {text && (
        <p className={`mt-2 text-sm ${variantClasses[variant]}`}>
          {text}
        </p>
      )}
    </div>
  );
}

// Convenience components for common use cases
export function LoadingSpinnerCentered({ text, size = 'lg' }: { text?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  return (
    <div className="flex items-center justify-center min-h-64">
      <LoadingSpinner size={size} text={text} variant="primary" />
    </div>
  );
}

export function LoadingSpinnerInline({ text, size = 'sm' }: { text?: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  return (
    <div className="flex items-center justify-center py-4">
      <LoadingSpinner size={size} text={text} variant="default" />
    </div>
  );
} 