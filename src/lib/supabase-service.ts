import { supabase, Database } from './supabase';
import { handleAuthError, isRefreshTokenError } from './auth-utils';

type Tables = Database['public']['Tables'];
type Member = Tables['members']['Row'];
type MemberInsert = Tables['members']['Insert'];
type MemberUpdate = Tables['members']['Update'];
type Payment = Tables['payments']['Row'];
type PaymentInsert = Tables['payments']['Insert'];
type PaymentUpdate = Tables['payments']['Update'];
type Plan = Tables['plans']['Row'];
type PlanInsert = Tables['plans']['Insert'];
type PlanUpdate = Tables['plans']['Update'];

type Equipment = Tables['equipment']['Row'];
type EquipmentInsert = Tables['equipment']['Insert'];
type EquipmentUpdate = Tables['equipment']['Update'];

// Cache for dashboard stats
interface DashboardStatsCache {
  data: any;
  timestamp: number;
  gymId: string;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
let dashboardStatsCache: DashboardStatsCache | null = null;

export class SupabaseService {
  private gymId: string;

  constructor(gymId: string) {
    this.gymId = gymId;
  }

  // Test connection
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if environment variables are set
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        return { 
          success: false, 
          error: 'Supabase environment variables not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local' 
        };
      }

      const { data, error } = await supabase
        .from('plans')
        .select('count')
        .limit(1);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      return { success: false, error: 'Connection failed' };
    }
  }

  // Plans - Optimized for multi-tenant database
  async getPlans(): Promise<Plan[]> {
    try {
      const { data, error } = await supabase
        .from('plans')
        .select('*')
        .eq('gym_id', this.gymId)
        .order('created_at', { ascending: false });

      if (error && (error.message.includes('does not exist') || error.message.includes('relation'))) {
        return [];
      }

      if (error) {
        // Check if it's an auth error
        if (isRefreshTokenError(error)) {
          handleAuthError(error);
          return [];
        }
        throw new Error(`Database error: ${error.message}`);
      }

      return data || [];
    } catch (err) {
      console.error('Error fetching plans:', err);
      // Check if it's an auth error in the catch block
      if (isRefreshTokenError(err)) {
        handleAuthError(err);
      }
      return [];
    }
  }

  // Optimized demo plans creation
  async createDemoPlans(): Promise<Plan[]> {
    try {
      const requiredDemoPlans = [
        {
          name: 'Demo Plan',
          description: 'A free trial plan for new visitors.',
          price: 0,
          duration: 7,
          duration_unit: 'days',
          features: ['Access to all gym equipment', 'Free fitness consultation']
        },
        {
          name: 'Monthly Plan',
          description: 'Standard monthly membership with full access.',
          price: 1500,
          duration: 1,
          duration_unit: 'months',
          features: ['Access to all gym equipment', 'Unlimited group classes', 'Personal trainer session (1/month)']
        },
        {
          name: 'Quarterly Plan',
          description: 'Discounted quarterly membership.',
          price: 4000,
          duration: 3,
          duration_unit: 'months',
          features: ['Access to all gym equipment', 'Unlimited group classes', 'Personal trainer session (3/quarter)', 'Nutritional guidance']
        },
        {
          name: 'Yearly Plan',
          description: 'Best value annual membership with premium benefits.',
          price: 12000,
          duration: 1,
          duration_unit: 'years',
          features: ['Access to all gym equipment', 'Unlimited group classes', 'Personal trainer session (1/month)', 'Nutritional guidance', 'Access to spa & sauna']
        }
      ];

      const demoPlansWithGymId = requiredDemoPlans.map((plan: any) => ({
        ...plan,
        gym_id: this.gymId
      }));

      const { data, error } = await supabase
        .from('plans')
        .upsert(demoPlansWithGymId, { 
          onConflict: 'gym_id,name',
          ignoreDuplicates: true 
        })
        .select();
      
      if (error) {
        throw new Error(`Failed to create demo plans: ${error.message}`);
      }
      
      return data || [];
    } catch (err) {
      console.error('Error creating demo plans:', err);
      throw err;
    }
  }

  // Optimized getPlansWithDemo
  async getPlansWithDemo(): Promise<Plan[]> {
    try {
      const plans = await this.getPlans();
      if (plans.length === 0) {
        try {
          return await this.createDemoPlans();
        } catch (demoError) {
          return [];
        }
      }
      
      // Ensure we have exactly 4 demo plans
      const requiredPlanNames = ['Demo Plan', 'Monthly Plan', 'Quarterly Plan', 'Yearly Plan'];
      const existingPlanNames = plans.map(plan => plan.name);
      const missingPlans = requiredPlanNames.filter(name => !existingPlanNames.includes(name));
      
      if (missingPlans.length > 0) {
        try {
          await this.createDemoPlans();
          return await this.getPlans();
        } catch (error) {
          return plans;
        }
      }
      
      return plans;
    } catch (err) {
      console.error('Error in getPlansWithDemo:', err);
      return [];
    }
  }

  async addPlan(plan: Omit<PlanInsert, 'gym_id'>): Promise<Plan | null> {
    try {
      const { data, error } = await supabase
        .from('plans')
        .insert([{ ...plan, gym_id: this.gymId }])
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      // Clear cache when data changes
      this.clearDashboardCache();
      return data;
    } catch (err) {
      console.error('Error adding plan:', err);
      return null;
    }
  }

  async updatePlan(id: string, updates: PlanUpdate): Promise<Plan | null> {
    try {
      const { data, error } = await supabase
        .from('plans')
        .update(updates)
        .eq('id', id)
        .eq('gym_id', this.gymId)
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return data;
    } catch (err) {
      console.error('Error updating plan:', err);
      return null;
    }
  }

  async deletePlan(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('plans')
        .delete()
        .eq('id', id)
        .eq('gym_id', this.gymId);

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return true;
    } catch (err) {
      console.error('Error deleting plan:', err);
      return false;
    }
  }

  // Optimized members query with pagination support
  async getMembers(pagination?: { page: number; limit: number }): Promise<{ data: Member[]; count: number; hasMore: boolean }> {
    try {
      if (pagination) {
        const offset = (pagination.page - 1) * pagination.limit;
        
        const { data, error, count } = await supabase
          .from('members')
          .select('*', { count: 'exact' })
          .eq('gym_id', this.gymId)
          .range(offset, offset + pagination.limit - 1)
          .order('created_at', { ascending: false });

        if (error) {
          throw new Error(`Database error: ${error.message}`);
        }

        return {
          data: data || [],
          count: count || 0,
          hasMore: (offset + pagination.limit) < (count || 0)
        };
      } else {
        // Backward compatibility - return all members
        const { data, error } = await supabase
          .from('members')
          .select('*')
          .eq('gym_id', this.gymId)
          .order('created_at', { ascending: false });

        if (error) {
          throw new Error(`Database error: ${error.message}`);
        }

        return {
          data: data || [],
          count: data?.length || 0,
          hasMore: false
        };
      }
    } catch (err) {
      console.error('Error fetching members:', err);
      return { data: [], count: 0, hasMore: false };
    }
  }

  async getMembersWithPlans(): Promise<(Member & { plan_name?: string; plan_price?: number })[]> {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('gym_id', this.gymId)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      // Get plans separately to avoid join issues
      const { data: plans } = await supabase
        .from('plans')
        .select('id, name, price')
        .eq('gym_id', this.gymId);

      const planMap = new Map(plans?.map(plan => [plan.id, plan]) || []);

      return (data || []).map(member => {
        const plan = planMap.get(member.membership_plan);
        return {
          ...member,
          plan_name: plan?.name || member.membership_plan,
          plan_price: plan?.price
        };
      });
    } catch (err) {
      console.error('Error fetching members with plans:', err);
      return [];
    }
  }

  async addMember(member: Omit<MemberInsert, 'gym_id'>): Promise<Member | null> {
    try {
      // Clean up date fields
      const cleanedMember = {
        ...member,
        gym_id: this.gymId,
        date_of_birth: member.date_of_birth || null,
        start_date: member.start_date || null,
        expiry_date: member.expiry_date || null,
        last_visit: member.last_visit || null,
        member_id: null
      };

      const { data, error } = await supabase
        .from('members')
        .insert([cleanedMember])
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return data;
    } catch (err) {
      console.error('Error adding member:', err);
      return null;
    }
  }

  async updateMember(id: string, updates: MemberUpdate): Promise<Member | null> {
    try {
      const { data, error } = await supabase
        .from('members')
        .update(updates)
        .eq('id', id)
        .eq('gym_id', this.gymId)
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return data;
    } catch (err) {
      console.error('Error updating member:', err);
      return null;
    }
  }

  async deleteMember(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('members')
        .delete()
        .eq('id', id)
        .eq('gym_id', this.gymId);

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return true;
    } catch (err) {
      console.error('Error deleting member:', err);
      return false;
    }
  }

  // Optimized payments query
  async getPayments(): Promise<Payment[]> {
    try {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('gym_id', this.gymId)
        .order('payment_date', { ascending: false });

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      return data || [];
    } catch (err) {
      console.error('Error fetching payments:', err);
      return [];
    }
  }

  async addPayment(payment: Omit<PaymentInsert, 'gym_id'>): Promise<Payment | null> {
    try {
      const { data, error } = await supabase
        .from('payments')
        .insert([{ ...payment, gym_id: this.gymId }])
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return data;
    } catch (err) {
      console.error('Error adding payment:', err);
      return null;
    }
  }

  async updatePayment(id: string, updates: PaymentUpdate): Promise<Payment | null> {
    try {
      const { data, error } = await supabase
        .from('payments')
        .update(updates)
        .eq('id', id)
        .eq('gym_id', this.gymId)
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return data;
    } catch (err) {
      console.error('Error updating payment:', err);
      return null;
    }
  }

  async deletePayment(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', id)
        .eq('gym_id', this.gymId);

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      this.clearDashboardCache();
      return true;
    } catch (err) {
      console.error('Error deleting payment:', err);
      return false;
    }
  }

  // Equipment methods
  async getEquipment(): Promise<Equipment[]> {
    try {
      const { data, error } = await supabase
        .from('equipment')
        .select('*')
        .eq('gym_id', this.gymId)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      return data || [];
    } catch (err) {
      console.error('Error fetching equipment:', err);
      return [];
    }
  }

  // Optimized methods for single record fetching
  async getPaymentById(id: string): Promise<Payment | null> {
    try {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('id', id)
        .eq('gym_id', this.gymId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // No rows returned
        }
        // Check if it's an auth error
        if (isRefreshTokenError(error)) {
          handleAuthError(error);
          return null;
        }
        throw new Error(`Database error: ${error.message}`);
      }

      return data;
    } catch (err) {
      console.error('Error fetching payment by ID:', err);
      // Check if it's an auth error in the catch block
      if (isRefreshTokenError(err)) {
        handleAuthError(err);
      }
      return null;
    }
  }

  async getMemberById(id: string): Promise<Member | null> {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('id', id)
        .eq('gym_id', this.gymId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // No rows returned
        }
        // Check if it's an auth error
        if (isRefreshTokenError(error)) {
          handleAuthError(error);
          return null;
        }
        throw new Error(`Database error: ${error.message}`);
      }

      return data;
    } catch (err) {
      console.error('Error fetching member by ID:', err);
      // Check if it's an auth error in the catch block
      if (isRefreshTokenError(err)) {
        handleAuthError(err);
      }
      return null;
    }
  }

  // Equipment methods
  async addEquipment(equipment: EquipmentInsert): Promise<Equipment | null> {
    try {
      const { data, error } = await supabase
        .from('equipment')
        .insert([{ ...equipment, gym_id: this.gymId }])
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      return data;
    } catch (err) {
      console.error('Error adding equipment:', err);
      return null;
    }
  }

  async updateEquipment(id: string, updates: EquipmentUpdate): Promise<Equipment | null> {
    try {
      const { data, error } = await supabase
        .from('equipment')
        .update(updates)
        .eq('id', id)
        .eq('gym_id', this.gymId)
        .select()
        .single();

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      return data;
    } catch (err) {
      console.error('Error updating equipment:', err);
      return null;
    }
  }

  async deleteEquipment(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('equipment')
        .delete()
        .eq('id', id)
        .eq('gym_id', this.gymId);

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      return true;
    } catch (err) {
      console.error('Error deleting equipment:', err);
      return false;
    }
  }

  // Optimized dashboard stats with caching
  async getDashboardStats() {
    try {
      // Check cache first
      if (dashboardStatsCache && 
          dashboardStatsCache.gymId === this.gymId && 
          Date.now() - dashboardStatsCache.timestamp < CACHE_DURATION) {
        return dashboardStatsCache.data;
      }

      // Single optimized query for all data
      const { data: members, error: membersError } = await supabase
        .from('members')
        .select('*')
        .eq('gym_id', this.gymId);

      const { data: payments, error: paymentsError } = await supabase
        .from('payments')
        .select('*')
        .eq('gym_id', this.gymId)
        .eq('status', 'completed');

      const { data: plans, error: plansError } = await supabase
        .from('plans')
        .select('*')
        .eq('gym_id', this.gymId);

      if (membersError || paymentsError || plansError) {
        throw new Error('Failed to fetch dashboard data');
      }

      const totalMembers = members?.length || 0;
      const activeMembers = members?.filter(m => m.status === 'active').length || 0;
      const totalRevenue = payments?.reduce((sum, p) => sum + p.amount, 0) || 0;

      // Get expired and expiring members
      const today = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(today.getDate() + 30);

      const expiredMembers = members?.filter(member => {
        const expiryDate = new Date(member.expiry_date);
        return expiryDate < today;
      }) || [];

      const expiringMembers = members?.filter(member => {
        const expiryDate = new Date(member.expiry_date);
        return expiryDate >= today && expiryDate <= thirtyDaysFromNow;
      }) || [];

      // Optimized membership distribution
      const membershipDistribution = {
        monthly: members?.filter(m => {
          const plan = plans?.find(p => p.id === m.membership_plan);
          if (!plan) return false;
          const planName = plan.name.toLowerCase();
          return planName.includes('monthly') || planName.includes('month');
        }).length || 0,
        
        quarterly: members?.filter(m => {
          const plan = plans?.find(p => p.id === m.membership_plan);
          if (!plan) return false;
          const planName = plan.name.toLowerCase();
          return planName.includes('quarterly') || planName.includes('quarter');
        }).length || 0,
        
        yearly: members?.filter(m => {
          const plan = plans?.find(p => p.id === m.membership_plan);
          if (!plan) return false;
          const planName = plan.name.toLowerCase();
          return planName.includes('yearly') || planName.includes('year') || planName.includes('annual');
        }).length || 0,
      };

      // Optimized recent activity
      const recentActivity = [
        ...(members?.slice(0, 5).map(member => {
          const plan = plans?.find(p => p.id === member.membership_plan);
          const planName = plan?.name || member.membership_plan;
          return {
            id: `member-${member.id}`,
            type: 'member' as const,
            name: `${member.first_name} ${member.last_name}`,
            description: `Joined ${planName}`,
            date: member.created_at
          };
        }) || []),
        ...(payments?.slice(0, 5).map(payment => ({
          id: `payment-${payment.id}`,
          type: 'payment' as const,
          name: `Payment of ₹${payment.amount}`,
          description: payment.description || 'Membership payment',
          date: payment.payment_date || payment.created_at
        })) || [])
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

      const stats = {
        totalMembers,
        activeMembers,
        totalRevenue,
        expiredMembersCount: expiredMembers.length,
        expiringMembersCount: expiringMembers.length,
        membershipDistribution,
        recentActivity
      };

      // Cache the result
      dashboardStatsCache = {
        data: stats,
        timestamp: Date.now(),
        gymId: this.gymId
      };

      return stats;
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      return {
        totalMembers: 0,
        activeMembers: 0,
        totalRevenue: 0,
        expiredMembersCount: 0,
        expiringMembersCount: 0,
        membershipDistribution: { monthly: 0, quarterly: 0, yearly: 0 },
        recentActivity: []
      };
    }
  }

  // Clear cache when data changes
  private clearDashboardCache() {
    dashboardStatsCache = null;
  }

  async getExpiredMembers(): Promise<(Member & { plan_name?: string })[]> {
    try {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('gym_id', this.gymId)
        .lt('expiry_date', new Date().toISOString());

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      // Get plans separately to avoid join issues
      const { data: plans } = await supabase
        .from('plans')
        .select('id, name')
        .eq('gym_id', this.gymId);

      const planMap = new Map(plans?.map(plan => [plan.id, plan.name]) || []);

      return (data || []).map(member => ({
        ...member,
        plan_name: planMap.get(member.membership_plan) || member.membership_plan
      }));
    } catch (err) {
      console.error('Error fetching expired members:', err);
      return [];
    }
  }

  async getExpiringMembers(): Promise<(Member & { plan_name?: string })[]> {
    try {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('gym_id', this.gymId)
        .gte('expiry_date', new Date().toISOString())
        .lte('expiry_date', thirtyDaysFromNow.toISOString());

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      // Get plans separately to avoid join issues
      const { data: plans } = await supabase
        .from('plans')
        .select('id, name')
        .eq('gym_id', this.gymId);

      const planMap = new Map(plans?.map(plan => [plan.id, plan.name]) || []);

      return (data || []).map(member => ({
        ...member,
        plan_name: planMap.get(member.membership_plan) || member.membership_plan
      }));
    } catch (err) {
      console.error('Error fetching expiring members:', err);
      return [];
    }
  }

  // Real-time subscriptions with gym_id filtering
  subscribeToMembers(callback: (payload: { event: string; new: Member; old: Member }) => void) {
    return supabase
      .channel('members')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'members',
        filter: `gym_id=eq.${this.gymId}`
      }, callback as (payload: unknown) => void)
      .subscribe();
  }

  subscribeToPayments(callback: (payload: { event: string; new: Payment; old: Payment }) => void) {
    return supabase
      .channel('payments')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'payments',
        filter: `gym_id=eq.${this.gymId}`
      }, callback as (payload: unknown) => void)
      .subscribe();
  }

  subscribeToPlans(callback: (payload: { event: string; new: Plan; old: Plan }) => void) {
    return supabase
      .channel('plans')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'plans',
        filter: `gym_id=eq.${this.gymId}`
      }, callback as (payload: unknown) => void)
      .subscribe();
  }
}

export const getSupabaseService = (gymId?: string): SupabaseService => {
  if (!gymId) {
    throw new Error('Gym ID is required');
  }
  return new SupabaseService(gymId);
};

export const initializeSupabaseService = (gymId: string) => {
  return new SupabaseService(gymId);
};