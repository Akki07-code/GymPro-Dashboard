'use client';

import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { getSupabaseService } from '@/lib/supabase-service';
import DashboardLayout from '@/components/DashboardLayout';
import { Users, TrendingUp, DollarSign, RefreshCw, UserPlus, AlertTriangle, Clock, X } from 'lucide-react';
import { Database } from '@/lib/supabase';
import { useGymId } from '@/hooks/useGymId';

type Tables = Database['public']['Tables'];
type Member = Tables['members']['Row'];
type MemberWithPlan = Member & { plan_name?: string; plan_price?: number };

// Memoized stat card component
const StatCard = memo(({ 
  icon: Icon, 
  title, 
  value, 
  color = 'indigo' 
}: { 
  icon: any; 
  title: string; 
  value: string | number; 
  color?: string; 
}) => (
  <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
    <div className="p-4 sm:p-5">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <Icon className={`h-6 w-6 text-${color}-600 dark:text-${color}-400`} />
        </div>
        <div className="ml-4 w-0 flex-1">
          <dl>
            <dt className="text-sm font-medium text-gray-900 dark:text-white truncate">{title}</dt>
            <dd className="text-lg font-semibold text-gray-900 dark:text-white">{value}</dd>
          </dl>
        </div>
      </div>
    </div>
  </div>
));

StatCard.displayName = 'StatCard';

// Memoized alert card component
const AlertCard = memo(({ 
  icon: Icon, 
  title, 
  count, 
  color, 
  onClick 
}: { 
  icon: any; 
  title: string; 
  count: number; 
  color: string; 
  onClick: () => void; 
}) => (
  <button
    onClick={onClick}
    className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow duration-200"
  >
    <div className="p-4 sm:p-5">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <Icon className={`h-6 w-6 text-${color}-600 dark:text-${color}-400`} />
        </div>
        <div className="ml-4 w-0 flex-1">
          <dl>
            <dt className="text-sm font-medium text-gray-900 dark:text-white truncate">{title}</dt>
            <dd className={`text-lg font-semibold text-${color}-600 dark:text-${color}-400`}>{count}</dd>
          </dl>
        </div>
      </div>
    </div>
  </button>
));

AlertCard.displayName = 'AlertCard';

// Memoized modal component
const MemberModal = memo(({ 
  isOpen, 
  onClose, 
  title, 
  members, 
  loading, 
  renderMember 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  title: string; 
  members: MemberWithPlan[]; 
  loading: boolean; 
  renderMember: (member: MemberWithPlan) => React.ReactNode; 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white dark:bg-gray-800">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        {loading ? (
          <div className="text-center py-8">
            <RefreshCw className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading members...</p>
          </div>
        ) : members.length > 0 ? (
          <div className="max-h-96 overflow-y-auto">
            <div className="space-y-3">
              {members.map(renderMember)}
            </div>
          </div>
        ) : (
          <p className="text-center py-8 text-gray-500 dark:text-gray-400">No members found.</p>
        )}
      </div>
    </div>
  );
});

MemberModal.displayName = 'MemberModal';

export default function DashboardPage() {
  const gymId = useGymId();
  const [stats, setStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    totalRevenue: 0,
    expiredMembersCount: 0,
    expiringMembersCount: 0,
    membershipDistribution: {
      monthly: 0,
      quarterly: 0,
      yearly: 0,
    },
    recentActivity: [] as Array<{
      id: string;
      type: 'member' | 'payment';
      name: string;
      description: string;
      date: string;
    }>
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expiredMembers, setExpiredMembers] = useState<MemberWithPlan[]>([]);
  const [expiringMembers, setExpiringMembers] = useState<MemberWithPlan[]>([]);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [showExpiringModal, setShowExpiringModal] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Memoized load dashboard data function
  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const supabaseService = getSupabaseService(gymId);
      
      // Test connection first
      const connectionTest = await supabaseService.testConnection();
      if (!connectionTest.success) {
        setError(`Database connection failed: ${connectionTest.error}`);
        return;
      }
      
      const dashboardStats = await supabaseService.getDashboardStats();
      setStats(dashboardStats);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [gymId]);

  // Memoized load expired members function
  const loadExpiredMembers = useCallback(async () => {
    try {
      setLoadingMembers(true);
      const supabaseService = getSupabaseService(gymId);
      const members = await supabaseService.getExpiredMembers();
      setExpiredMembers(members);
    } catch (err) {
      console.error('Error loading expired members:', err);
    } finally {
      setLoadingMembers(false);
    }
  }, [gymId]);

  // Memoized load expiring members function
  const loadExpiringMembers = useCallback(async () => {
    try {
      setLoadingMembers(true);
      const supabaseService = getSupabaseService(gymId);
      const members = await supabaseService.getExpiringMembers();
      setExpiringMembers(members);
    } catch (err) {
      console.error('Error loading expiring members:', err);
    } finally {
      setLoadingMembers(false);
    }
  }, [gymId]);

  // Memoized event handlers
  const handleExpiredClick = useCallback(async () => {
    setShowExpiredModal(true);
    await loadExpiredMembers();
  }, [loadExpiredMembers]);

  const handleExpiringClick = useCallback(async () => {
    setShowExpiringModal(true);
    await loadExpiringMembers();
  }, [loadExpiringMembers]);

  // Memoized utility functions
  const formatDate = useCallback((dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }, []);

  const getDaysUntilExpiry = useCallback((expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }, []);

  // Memoized stat cards data
  const statCards = useMemo(() => [
    {
      icon: Users,
      title: 'Total Members',
      value: stats.totalMembers,
      color: 'indigo'
    },
    {
      icon: TrendingUp,
      title: 'Active Members',
      value: stats.activeMembers,
      color: 'green'
    },
    {
      icon: DollarSign,
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`,
      color: 'green'
    },
    {
      icon: UserPlus,
      title: 'New Members',
      value: stats.recentActivity.filter(a => a.type === 'member').length,
      color: 'blue'
    }
  ], [stats.totalMembers, stats.activeMembers, stats.totalRevenue, stats.recentActivity]);

  // Memoized alert cards data
  const alertCards = useMemo(() => [
    {
      icon: AlertTriangle,
      title: 'Expired Memberships',
      count: stats.expiredMembersCount,
      color: 'red',
      onClick: handleExpiredClick
    },
    {
      icon: Clock,
      title: 'Expiring',
      count: stats.expiringMembersCount,
      color: 'orange',
      onClick: handleExpiringClick
    }
  ], [stats.expiredMembersCount, stats.expiringMembersCount, handleExpiredClick, handleExpiringClick]);

  // Memoized expired member renderer
  const renderExpiredMember = useCallback((member: MemberWithPlan) => (
    <div key={member.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-lg">
      <div>
        <div className="flex items-center space-x-2">
          <span className="text-red-600 dark:text-red-400">🔴</span>
          <p className="font-medium text-gray-900 dark:text-white">
            {member.first_name} {member.last_name}
          </p>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400">{member.email}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          ID: <span className="font-mono bg-gray-200 dark:bg-gray-600 px-1 rounded">{member.member_id || 'N/A'}</span>
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Plan: {member.plan_name || member.membership_plan}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm text-red-700 dark:text-red-400 font-medium">Expired</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {formatDate(member.expiry_date)}
        </p>
      </div>
    </div>
  ), [formatDate]);

  // Memoized expiring member renderer
  const renderExpiringMember = useCallback((member: MemberWithPlan) => {
    const daysLeft = getDaysUntilExpiry(member.expiry_date);
    const isUrgent = daysLeft <= 7;
    const bgColor = isUrgent ? 'bg-orange-50 dark:bg-orange-900/20 border-l-4 border-orange-500' : 'bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500';
    const icon = isUrgent ? '🟠' : '🟡';
    const iconColor = isUrgent ? 'text-orange-600 dark:text-orange-400' : 'text-yellow-600 dark:text-yellow-400';
    
    return (
      <div key={member.id} className={`flex items-center justify-between p-3 ${bgColor} rounded-lg`}>
        <div>
          <div className="flex items-center space-x-2">
            <span className={iconColor}>{icon}</span>
            <p className="font-medium text-gray-900 dark:text-white">
              {member.first_name} {member.last_name}
            </p>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">{member.email}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            ID: <span className="font-mono bg-gray-200 dark:bg-gray-600 px-1 rounded">{member.member_id || 'N/A'}</span>
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Plan: {member.plan_name || member.membership_plan}
          </p>
        </div>
        <div className="text-right">
          <p className={`text-sm font-medium ${isUrgent ? 'text-orange-700 dark:text-orange-400' : 'text-yellow-700 dark:text-yellow-400'}`}>
            {daysLeft} days left
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {formatDate(member.expiry_date)}
          </p>
        </div>
      </div>
    );
  }, [getDaysUntilExpiry, formatDate]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <RefreshCw className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-2 text-gray-600 dark:text-gray-400">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <p className="text-red-500">{error}</p>
            <button
              onClick={loadDashboardData}
              className="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            >
              Retry
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">Dashboard</h1>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 truncate">Welcome to your gym management dashboard</p>
          </div>
          <button
            onClick={loadDashboardData}
            className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-150 ease-out min-h-[44px] w-full sm:w-auto"
          >
            <RefreshCw className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0" />
            <span className="truncate">Refresh</span>
          </button>
        </div>

        {/* Main Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card, index) => (
            <StatCard key={index} {...card} />
          ))}
        </div>

        {/* Membership Alerts */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {alertCards.map((card, index) => (
            <AlertCard key={index} {...card} />
          ))}
        </div>

        {/* Membership Distribution */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white mb-4">Membership Distribution</h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{stats.membershipDistribution.monthly}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Monthly</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.membershipDistribution.quarterly}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Quarterly</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.membershipDistribution.yearly}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Yearly</div>
              </div>
              <div className="text-center">
                {/* Placeholder for future stats */}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white mb-4">Recent Activity</h3>
            {stats.recentActivity.length > 0 ? (
              <div className="space-y-3">
                {stats.recentActivity.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <div className="h-2 w-2 bg-indigo-600 rounded-full"></div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {activity.name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {activity.description}
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-sm text-gray-500 dark:text-gray-400">
                      {new Date(activity.date).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">No recent activity</p>
            )}
          </div>
        </div>

        {/* Modals */}
        <MemberModal
          isOpen={showExpiredModal}
          onClose={() => setShowExpiredModal(false)}
          title="Expired Memberships"
          members={expiredMembers}
          loading={loadingMembers}
          renderMember={renderExpiredMember}
        />

        <MemberModal
          isOpen={showExpiringModal}
          onClose={() => setShowExpiringModal(false)}
          title="Members Expiring (Next 30 Days)"
          members={expiringMembers}
          loading={loadingMembers}
          renderMember={renderExpiringMember}
        />
      </div>
    </DashboardLayout>
  );
} 