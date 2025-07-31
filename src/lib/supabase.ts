import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Create Supabase client for client-side usage
// Use fallback values for development if environment variables are missing
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  }
);

// Database types
export interface Database {
  public: {
    Tables: {
      plans: {
        Row: {
          id: string;
          gym_id: string;
          name: string;
          price: number;
          duration: number;
          duration_unit: 'days' | 'months' | 'years';
          description: string | null;
          features: string[] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          gym_id: string;
          name: string;
          price: number;
          duration: number;
          duration_unit: 'days' | 'months' | 'years';
          description?: string | null;
          features?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          gym_id?: string;
          name?: string;
          price?: number;
          duration?: number;
          duration_unit?: 'days' | 'months' | 'years';
          description?: string | null;
          features?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      members: {
        Row: {
          id: string;
          gym_id: string;
          member_id: string | null;
          first_name: string;
          last_name: string;
          email: string;
          phone: string | null;
          date_of_birth: string | null;
          gender: 'male' | 'female' | 'other' | null;
          address: string | null;
          city: string | null;
          state: string | null;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          emergency_contact_relationship: string | null;
          membership_plan: string;
          start_date: string;
          expiry_date: string;
          status: 'active' | 'expired' | 'demo' | 'inactive';
          payment_method: 'cash' | 'card' | 'upi' | 'bank_transfer';
          notes: string | null;
          last_visit: string | null;
          total_visits: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          gym_id: string;
          member_id?: string | null;
          first_name: string;
          last_name: string;
          email: string;
          phone?: string | null;
          date_of_birth?: string | null;
          gender?: 'male' | 'female' | 'other' | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          emergency_contact_relationship?: string | null;
          membership_plan: string;
          start_date: string;
          expiry_date: string;
          status?: 'active' | 'expired' | 'demo' | 'inactive';
          payment_method?: 'cash' | 'card' | 'upi' | 'bank_transfer';
          notes?: string | null;
          last_visit?: string | null;
          total_visits?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          gym_id?: string;
          member_id?: string | null;
          first_name?: string;
          last_name?: string;
          email?: string;
          phone?: string | null;
          date_of_birth?: string | null;
          gender?: 'male' | 'female' | 'other' | null;
          address?: string | null;
          city?: string | null;
          state?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          emergency_contact_relationship?: string | null;
          membership_plan?: string;
          start_date?: string;
          expiry_date?: string;
          status?: 'active' | 'expired' | 'demo' | 'inactive';
          payment_method?: 'cash' | 'card' | 'upi' | 'bank_transfer';
          notes?: string | null;
          last_visit?: string | null;
          total_visits?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          gym_id: string;
          member_id: string;
          amount: number;
          payment_date: string;
          method: 'cash' | 'card' | 'upi' | 'bank_transfer';
          status: 'pending' | 'completed' | 'failed' | 'refunded';
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          gym_id: string;
          member_id: string;
          amount: number;
          payment_date: string;
          method: 'cash' | 'card' | 'upi' | 'bank_transfer';
          status?: 'pending' | 'completed' | 'failed' | 'refunded';
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          gym_id?: string;
          member_id?: string;
          amount?: number;
          payment_date?: string;
          method?: 'cash' | 'card' | 'upi' | 'bank_transfer';
          status?: 'pending' | 'completed' | 'failed' | 'refunded';
          description?: string | null;
                    created_at?: string;
        };
      };
      equipment: {
        Row: {
          id: string;
          gym_id: string;
          name: string;
          category: string;
          brand: string | null;
          model: string | null;
          serial_number: string | null;
          purchase_date: string | null;
          purchase_price: number | null;
          condition: string;
          location: string | null;
          maintenance_notes: string | null;
          last_maintenance_date: string | null;
          next_maintenance_date: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          gym_id: string;
          name: string;
          category: string;
          brand?: string | null;
          model?: string | null;
          serial_number?: string | null;
          purchase_date?: string | null;
          purchase_price?: number | null;
          condition: string;
          location?: string | null;
          maintenance_notes?: string | null;
          last_maintenance_date?: string | null;
          next_maintenance_date?: string | null;
          status: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          gym_id?: string;
          name?: string;
          category?: string;
          brand?: string | null;
          model?: string | null;
          serial_number?: string | null;
          purchase_date?: string | null;
          purchase_price?: number | null;
          condition?: string;
          location?: string | null;
          maintenance_notes?: string | null;
          last_maintenance_date?: string | null;
          next_maintenance_date?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
} 