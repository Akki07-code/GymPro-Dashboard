import { AuthError } from '@supabase/supabase-js';

export const isAuthError = (error: any): error is AuthError => {
  return error && typeof error === 'object' && 'message' in error && 'status' in error;
};

export const isRefreshTokenError = (error: any): boolean => {
  if (!isAuthError(error)) return false;
  
  const message = error.message.toLowerCase();
  return message.includes('refresh token') || 
         message.includes('invalid refresh token') ||
         message.includes('refresh token not found') ||
         error.status === 401;
};

export const handleAuthError = (error: any, onAuthError?: () => void): void => {
  console.error('Authentication error:', error);
  
  if (isRefreshTokenError(error)) {
    console.log('Refresh token error detected, redirecting to login...');
    // Clear any stored session data
    if (typeof window !== 'undefined') {
      localStorage.removeItem('supabase.auth.token');
      sessionStorage.removeItem('supabase.auth.token');
    }
    
    if (onAuthError) {
      onAuthError();
    } else {
      // Default behavior: redirect to login
      window.location.href = '/login';
    }
  }
};

export const clearAuthData = (): void => {
  if (typeof window !== 'undefined') {
    // Clear all Supabase-related storage
    localStorage.removeItem('supabase.auth.token');
    sessionStorage.removeItem('supabase.auth.token');
    
    // Clear any other auth-related data
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.includes('supabase')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
  }
};

export const getAuthErrorMessage = (error: any): string => {
  if (!error) return 'An unknown error occurred';
  
  if (isAuthError(error)) {
    if (isRefreshTokenError(error)) {
      return 'Your session has expired. Please sign in again.';
    }
    return error.message;
  }
  
  if (typeof error === 'string') {
    return error;
  }
  
  if (error.message) {
    return error.message;
  }
  
  return 'An unexpected error occurred';
}; 