'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClient, User, Session, AuthError } from '@supabase/supabase-js';
import { initializeSupabaseService } from '@/lib/supabase-service';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  clearError: () => void;
  retryConnection: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create a single Supabase client instance
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key',
    {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      },
      global: {
        headers: {
          'X-Client-Info': 'gympro-dashboard'
        }
      }
    }
  );

  // Test Supabase connection
  const testConnection = async (): Promise<boolean> => {
    try {
      const { data, error } = await supabase.from('plans').select('count').limit(1);
      return !error;
    } catch (err) {
      console.error('Connection test failed:', err);
      return false;
    }
  };

  // Retry connection function
  const retryConnection = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const isConnected = await testConnection();
      if (isConnected) {
        // Re-initialize session
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (!error && initialSession) {
          setSession(initialSession);
          setUser(initialSession.user);
          initializeSupabaseService(initialSession.user.id);
        }
      } else {
        setError('Unable to connect to the server. Please check your internet connection and try again.');
      }
    } catch (err) {
      console.error('Retry connection failed:', err);
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        // First test the connection
        const isConnected = await testConnection();
        if (!isConnected) {
          setError('Unable to connect to the server. Please check your internet connection.');
          setLoading(false);
          return;
        }

        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting initial session:', error);
          setError('Authentication error. Please sign in again.');
          // Clear any invalid session data
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
        } else if (initialSession) {
          setSession(initialSession);
          setUser(initialSession.user);
          // Initialize SupabaseService with user's ID
          initializeSupabaseService(initialSession.user.id);
        }
      } catch (err) {
        console.error('Error in getInitialSession:', err);
        if (err instanceof Error && err.message.includes('Failed to fetch')) {
          setError('Network connection failed. Please check your internet connection and try again.');
        } else {
          setError('Failed to initialize authentication. Please refresh the page.');
        }
      } finally {
        setLoading(false);
      }
    };

    getInitialSession();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.id);
        
        try {
          setSession(session);
          setUser(session?.user ?? null);
          
          // Initialize SupabaseService with user's ID when they sign in
          if (session?.user) {
            initializeSupabaseService(session.user.id);
          }
          
          // Clear any previous errors on successful auth
          if (session) {
            setError(null);
          }
          
          setLoading(false);
        } catch (err) {
          console.error('Error in auth state change:', err);
          setError('Authentication error occurred. Please sign in again.');
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const signIn = async (email: string, password: string) => {
    try {
      setError(null);
      
      // Test connection before attempting sign in
      const isConnected = await testConnection();
      if (!isConnected) {
        setError('Unable to connect to the server. Please check your internet connection.');
        return { error: new Error('Network connection failed') };
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        console.error('Sign in error:', error);
        setError(error.message);
        return { error };
      }
      
      return { error: null };
    } catch (err) {
      console.error('Unexpected sign in error:', err);
      if (err instanceof Error && err.message.includes('Failed to fetch')) {
        setError('Network connection failed. Please check your internet connection and try again.');
      } else {
        const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
        setError(errorMessage);
      }
      return { error: err as Error };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      setError(null);
      
      // Test connection before attempting sign up
      const isConnected = await testConnection();
      if (!isConnected) {
        setError('Unable to connect to the server. Please check your internet connection.');
        return { error: new Error('Network connection failed') };
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });
      
      if (error) {
        console.error('Sign up error:', error);
        setError(error.message);
        return { error };
      }
      
      return { error: null };
    } catch (err) {
      console.error('Unexpected sign up error:', err);
      if (err instanceof Error && err.message.includes('Failed to fetch')) {
        setError('Network connection failed. Please check your internet connection and try again.');
      } else {
        const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
        setError(errorMessage);
      }
      return { error: err as Error };
    }
  };

  const signOut = async () => {
    try {
      setError(null);
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
    } catch (err) {
      console.error('Sign out error:', err);
      setError('Error signing out. Please try again.');
    }
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      loading, 
      error, 
      signIn, 
      signUp, 
      signOut, 
      clearError,
      retryConnection
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 