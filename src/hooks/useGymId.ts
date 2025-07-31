import { useAuth } from '@/contexts/AuthContext';

export function useGymId(): string {
  const { user } = useAuth();
  
  // For multi-tenant database, use user-specific gym ID
  // Each user gets their own isolated data
  return user?.id || 'temp-gym-id';
} 