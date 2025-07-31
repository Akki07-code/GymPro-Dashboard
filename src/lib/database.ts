// Handles all database operations with Supabase

import { supabase } from './supabase';

// Client-side database client
export const supabaseClient = supabase;

// Create database service instance
export function createDatabaseService(tenantId: string): DatabaseService {
  return new DatabaseService(tenantId);
}

// Multi-tenant database schema types
export interface Member {
  id: string;
  tenant_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  membership_plan_id?: string;
  start_date: string;
  expiry_date: string;
  status: 'active' | 'expired' | 'inactive';
  payment_method?: 'cash' | 'card' | 'upi' | 'bank_transfer';
  notes?: string;
  last_visit?: string;
  total_visits: number;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  tenant_id: string;
  member_id: string;
  amount: number;
  payment_date: string;
  method: 'cash' | 'card' | 'upi' | 'bank_transfer';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: string;
  tenant_id: string;
  name: string;
  price: number;
  duration: number;
  duration_unit: 'days' | 'months' | 'years';
  description?: string;
  features?: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  owner_email: string;
  subscription_tier: 'free' | 'basic' | 'premium' | 'enterprise';
  max_members: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  totalMembers: number;
  activeMembers: number;
  expiringThisMonth: number;
  monthlyRevenue: number;
  newMembersThisMonth: number;
  averageMonthlyRevenue: number;
  membershipDistribution: {
    monthly: number;
    quarterly: number;
    yearly: number;
  };
}

export class DatabaseService {
  private tenantId: string;

  constructor(tenantId: string) {
    this.tenantId = tenantId;
  }

  // Members
  async getMembers(): Promise<Member[]> {
    const { data, error } = await supabaseClient
      .from('members')
      .select('*')
      .eq('tenant_id', this.tenantId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async createMember(memberData: Omit<Member, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>): Promise<Member> {
    const { data, error } = await supabaseClient
      .from('members')
      .insert([{ ...memberData, tenant_id: this.tenantId }])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateMember(id: string, updates: Partial<Member>): Promise<Member> {
    const { data, error } = await supabaseClient
      .from('members')
      .update(updates)
      .eq('id', id)
      .eq('tenant_id', this.tenantId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteMember(id: string): Promise<void> {
    const { error } = await supabaseClient
      .from('members')
      .delete()
      .eq('id', id)
      .eq('tenant_id', this.tenantId);

    if (error) throw error;
  }

  // Payments
  async getPayments(): Promise<Payment[]> {
    const { data, error } = await supabaseClient
      .from('payments')
      .select('*')
      .eq('tenant_id', this.tenantId)
      .order('payment_date', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async createPayment(paymentData: Omit<Payment, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>): Promise<Payment> {
    const { data, error } = await supabaseClient
      .from('payments')
      .insert([{ ...paymentData, tenant_id: this.tenantId }])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Plans
  async getPlans(): Promise<Plan[]> {
    const { data, error } = await supabaseClient
      .from('plans')
      .select('*')
      .eq('tenant_id', this.tenantId)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async createPlan(planData: Omit<Plan, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>): Promise<Plan> {
    const { data, error } = await supabaseClient
      .from('plans')
      .insert([{ ...planData, tenant_id: this.tenantId }])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updatePlan(id: string, updates: Partial<Plan>): Promise<Plan> {
    const { data, error } = await supabaseClient
      .from('plans')
      .update(updates)
      .eq('id', id)
      .eq('tenant_id', this.tenantId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deletePlan(id: string): Promise<void> {
    const { error } = await supabaseClient
      .from('plans')
      .delete()
      .eq('id', id)
      .eq('tenant_id', this.tenantId);

    if (error) throw error;
  }

  // Dashboard Stats
  async getDashboardStats(): Promise<DashboardStats> {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Get members count
    const { count: totalMembers } = await supabaseClient
      .from('members')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', this.tenantId);

    // Get active members count
    const { count: activeMembers } = await supabaseClient
      .from('members')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', this.tenantId)
      .eq('status', 'active');

    // Get expiring members this month
    const { count: expiringThisMonth } = await supabaseClient
      .from('members')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', this.tenantId)
      .gte('expiry_date', thisMonth.toISOString().split('T')[0])
      .lte('expiry_date', nextMonth.toISOString().split('T')[0]);

    // Get new members this month
    const { count: newMembersThisMonth } = await supabaseClient
      .from('members')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', this.tenantId)
      .gte('created_at', thisMonth.toISOString());

    // Get monthly revenue
    const { data: monthlyPayments } = await supabaseClient
      .from('payments')
      .select('amount')
      .eq('tenant_id', this.tenantId)
      .eq('status', 'completed')
      .gte('payment_date', thisMonth.toISOString().split('T')[0])
      .lte('payment_date', nextMonth.toISOString().split('T')[0]);

    const monthlyRevenue = monthlyPayments?.reduce((sum, p) => sum + p.amount, 0) || 0;

    // Calculate average monthly revenue (last 6 months)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    const { data: recentPayments } = await supabaseClient
      .from('payments')
      .select('amount')
      .eq('tenant_id', this.tenantId)
      .eq('status', 'completed')
      .gte('payment_date', sixMonthsAgo.toISOString().split('T')[0]);

    const totalRevenue = recentPayments?.reduce((sum, p) => sum + p.amount, 0) || 0;
    const averageMonthlyRevenue = totalRevenue / 6;

    // Get membership distribution
    const { data: members } = await supabaseClient
      .from('members')
      .select('membership_plan_id')
      .eq('tenant_id', this.tenantId);

    const membershipDistribution = {
      monthly: members?.filter(m => m.membership_plan_id?.includes('monthly')).length || 0,
      quarterly: members?.filter(m => m.membership_plan_id?.includes('quarterly')).length || 0,
      yearly: members?.filter(m => m.membership_plan_id?.includes('yearly')).length || 0
    };

    return {
      totalMembers: totalMembers || 0,
      activeMembers: activeMembers || 0,
      expiringThisMonth: expiringThisMonth || 0,
      monthlyRevenue,
      newMembersThisMonth: newMembersThisMonth || 0,
      averageMonthlyRevenue,
      membershipDistribution
    };
  }
} 