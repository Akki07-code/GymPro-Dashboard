'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  MagnifyingGlassIcon,
  PlusIcon,
  EyeIcon,
  PencilIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ArrowPathIcon,
  CreditCardIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { getSupabaseService } from '@/lib/supabase-service';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Database } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { useGymId } from '@/hooks/useGymId';

const statusColors = {
  active: 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200',
  expired: 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200',
  
  inactive: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
};

const ITEMS_PER_PAGE = 20;

type Tables = Database['public']['Tables'];
type Member = Tables['members']['Row'];
type Plan = Tables['plans']['Row'];

type MemberWithPlan = Member & { plan_name?: string; plan_price?: number; member_id?: string | null };

export default function MembersPage() {
  const router = useRouter();
  const gymId = useGymId();
  const [allMembers, setAllMembers] = useState<MemberWithPlan[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [sendingPaymentLink, setSendingPaymentLink] = useState<string | null>(null);
  const [paymentLinkStatus, setPaymentLinkStatus] = useState<{
    success?: boolean;
    message?: string;
  }>({});

  // Load all members and plans
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      console.log('Loading members and plans from Supabase...');
      const supabaseService = getSupabaseService(gymId);
      const [membersWithPlans, plansData] = await Promise.all([
        supabaseService.getMembersWithPlans(),
        supabaseService.getPlans()
      ]);
      console.log('Members with plans loaded:', membersWithPlans);
      console.log('Plans loaded:', plansData);
      setAllMembers(membersWithPlans);
      setPlans(plansData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [gymId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh data when page becomes visible (e.g., after adding a member)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadData]);

  // Also refresh when router events occur (navigation)
  useEffect(() => {
    const handleRouteChange = () => {
      loadData();
    };

    // Listen for route changes
    window.addEventListener('focus', handleRouteChange);
    return () => {
      window.removeEventListener('focus', handleRouteChange);
    };
  }, [loadData]);

  // Send payment link
  const handleSendPaymentLink = async (member: MemberWithPlan) => {
    try {
      setSendingPaymentLink(member.id);
      setPaymentLinkStatus({});

      // Get the member's current plan
      const memberPlan = plans.find(p => p.id === member.membership_plan);
      if (!memberPlan) {
        setPaymentLinkStatus({
          success: false,
          message: 'No plan found for this member'
        });
        return;
      }

      const response = await fetch('/api/payments/generate-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          memberId: member.id,
          planId: memberPlan.id
        })
      });

      const result = await response.json();

      if (result.success) {
        setPaymentLinkStatus({
          success: true,
          message: `Payment link sent to ${member.first_name} via WhatsApp!`
        });
      } else {
        setPaymentLinkStatus({
          success: false,
          message: result.error || 'Failed to send payment link'
        });
      }
    } catch (error) {
      console.error('Error sending payment link:', error);
      setPaymentLinkStatus({
        success: false,
        message: 'Failed to send payment link'
      });
    } finally {
      setSendingPaymentLink(null);
      // Clear status after 3 seconds
      setTimeout(() => {
        setPaymentLinkStatus({});
      }, 3000);
    }
  };

  // Filter and sort members
  const filteredAndSortedMembers = useMemo(() => {
    let filtered = allMembers.filter(member => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        member.first_name.toLowerCase().includes(searchLower) ||
        member.last_name.toLowerCase().includes(searchLower) ||
        member.email.toLowerCase().includes(searchLower) ||
        (member.phone && member.phone.toLowerCase().includes(searchLower)) ||
        (member.member_id && member.member_id.toLowerCase().includes(searchLower));
      
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'going_to_expire' ? 
          (() => {
            const today = new Date();
            const thirtyDaysFromNow = new Date();
            thirtyDaysFromNow.setDate(today.getDate() + 30);
            const expiryDate = new Date(member.expiry_date);
            return expiryDate >= today && expiryDate <= thirtyDaysFromNow;
          })() : 
          member.status === statusFilter);
      
      return matchesSearch && matchesStatus;
    });

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy as keyof MemberWithPlan];
      let bValue: any = b[sortBy as keyof MemberWithPlan];

      // Handle nested sorting for name
      if (sortBy === 'first_name') {
        aValue = `${a.first_name} ${a.last_name}`;
        bValue = `${b.first_name} ${b.last_name}`;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [allMembers, searchTerm, statusFilter, sortBy, sortOrder]);

  // Pagination
  const totalMembers = filteredAndSortedMembers.length;
  const totalPages = Math.ceil(totalMembers / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const members = filteredAndSortedMembers.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // Calculate counts for different statuses
  const statusCounts = useMemo(() => {
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);
    
    const goingToExpireCount = allMembers.filter(member => {
      const expiryDate = new Date(member.expiry_date);
      return expiryDate >= today && expiryDate <= thirtyDaysFromNow;
    }).length;

    return {
      active: allMembers.filter(m => m.status === 'active').length,
      expired: allMembers.filter(m => m.status === 'expired').length,
  
      inactive: allMembers.filter(m => m.status === 'inactive').length,
      goingToExpire: goingToExpireCount
    };
  }, [allMembers]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortBy !== field) {
      return <ArrowUpIcon className="h-4 w-4 opacity-0 group-hover:opacity-50" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUpIcon className="h-4 w-4" />
    ) : (
      <ArrowDownIcon className="h-4 w-4" />
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDaysUntilExpiry = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getExpiryStatus = (expiryDate: string) => {
    const daysLeft = getDaysUntilExpiry(expiryDate);
    if (daysLeft < 0) {
      return { text: 'Expired', color: 'text-red-700 dark:text-red-400' };
    } else if (daysLeft <= 7) {
      return { text: `${daysLeft} days left`, color: 'text-orange-700 dark:text-orange-400' };
    } else if (daysLeft <= 30) {
      return { text: `${daysLeft} days left`, color: 'text-yellow-700 dark:text-yellow-400' };
    } else {
      return { text: `${daysLeft} days left`, color: 'text-green-700 dark:text-green-400' };
    }
  };

  const getExpiryRowClass = (expiryDate: string) => {
    const daysLeft = getDaysUntilExpiry(expiryDate);
    if (daysLeft < 0) {
      // Expired - Red background
      return 'bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500';
    } else if (daysLeft <= 7) {
      // Expiring within 7 days - Orange background
      return 'bg-orange-50 dark:bg-orange-900/30 border-l-4 border-orange-500';
    } else if (daysLeft <= 30) {
      // Expiring within 30 days - Yellow background
      return 'bg-yellow-50 dark:bg-yellow-900/30 border-l-4 border-yellow-500';
    }
    return '';
  };

  const getExpiryIndicator = (expiryDate: string) => {
    const daysLeft = getDaysUntilExpiry(expiryDate);
    if (daysLeft < 0) {
      return {
        icon: '🔴',
        text: 'Expired',
        color: 'text-red-700 dark:text-red-400'
      };
    } else if (daysLeft <= 7) {
      return {
        icon: '🟠',
        text: `${daysLeft} days left`,
        color: 'text-orange-700 dark:text-orange-400'
      };
    } else if (daysLeft <= 30) {
      return {
        icon: '🟡',
        text: `${daysLeft} days left`,
        color: 'text-yellow-700 dark:text-yellow-400'
      };
    }
    return null;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">Members</h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-400 font-medium truncate">
              Manage your gym members ({totalMembers} total)
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-2 w-full sm:w-auto">
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] transition-colors"
            >
              <ArrowPathIcon className={`h-4 w-4 mr-1 sm:mr-2 flex-shrink-0 ${loading ? 'animate-spin' : ''}`} />
              <span className="truncate">Refresh</span>
            </button>
            <Link
              href="/members/add"
              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-transparent rounded-md shadow-sm text-xs sm:text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors"
            >
              <PlusIcon className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0" />
              <span className="truncate">Add Member</span>
            </Link>
          </div>
        </div>

        {/* Payment Link Status */}
        {paymentLinkStatus.message && (
          <div className={`p-4 rounded-md ${
            paymentLinkStatus.success 
              ? 'bg-green-50 dark:bg-green-900 border border-green-200 dark:border-green-700' 
              : 'bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700'
          }`}>
            <p className={`text-sm ${
              paymentLinkStatus.success 
                ? 'text-green-800 dark:text-green-200' 
                : 'text-red-800 dark:text-red-200'
            }`}>
              {paymentLinkStatus.message}
            </p>
          </div>
        )}

        {/* Search and Filter Bar */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-500" />
                <input
                  type="text"
                  placeholder="Search by name, email, phone, or member ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
              </div>
            </div>
            <div className="flex gap-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  All Status
                </option>
                <option value="active" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  Active
                </option>
                <option value="expired" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  Expired
                </option>

                <option value="inactive" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  Inactive
                </option>
                <option value="going_to_expire" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  Expiring
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Members Table */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
          {/* Color Legend */}
          <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
              <span className="font-medium">Expiry Status:</span>
              <div className="flex items-center space-x-1">
                <span className="w-3 h-3 bg-red-600 dark:bg-red-500 rounded-full"></span>
                <span>Expired</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="w-3 h-3 bg-orange-600 dark:bg-orange-500 rounded-full"></span>
                <span>Expiring within 7 days</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="w-3 h-3 bg-yellow-600 dark:bg-yellow-500 rounded-full"></span>
                <span>Expiring within 30 days</span>
              </div>
            </div>
          </div>
          
          {loading ? (
            <div className="p-8 text-center">
              <LoadingSpinner size="lg" text="Loading members..." />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('member_id')}>
                        <div className="flex items-center space-x-1">
                          <span>Member ID</span>
                          <SortIcon field="member_id" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('first_name')}>
                        <div className="flex items-center space-x-1">
                          <span>Name</span>
                          <SortIcon field="first_name" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('email')}>
                        <div className="flex items-center space-x-1">
                          <span>Email</span>
                          <SortIcon field="email" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('membership_plan')}>
                        <div className="flex items-center space-x-1">
                          <span>Plan</span>
                          <SortIcon field="membership_plan" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('expiry_date')}>
                        <div className="flex items-center space-x-1">
                          <span>Expires</span>
                          <SortIcon field="expiry_date" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('status')}>
                        <div className="flex items-center space-x-1">
                          <span>Status</span>
                          <SortIcon field="status" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600" onClick={() => handleSort('created_at')}>
                        <div className="flex items-center space-x-1">
                          <span>Joined</span>
                          <SortIcon field="created_at" />
                        </div>
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {members.map((member, index) => (
                      <tr 
                        key={`${member.id}_${index}`} 
                        className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-smooth animate-fadeIn hover-treadmill ${getExpiryRowClass(member.expiry_date)}`}
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                              {member.member_id || 'N/A'}
                            </span>
                            {getExpiryIndicator(member.expiry_date) && (
                              <span className={`text-xs font-medium ${getExpiryIndicator(member.expiry_date)?.color}`}>
                                {getExpiryIndicator(member.expiry_date)?.icon}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="flex items-center space-x-2">
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {member.first_name} {member.last_name}
                              </div>
                              {getExpiryIndicator(member.expiry_date) && (
                                <span className={`text-xs font-medium ${getExpiryIndicator(member.expiry_date)?.color}`}>
                                  {getExpiryIndicator(member.expiry_date)?.text}
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">{member.phone}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {member.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          <span className="capitalize">{member.plan_name || member.membership_plan}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {formatDate(member.expiry_date)}
                          </div>
                          <div className={`text-xs ${getExpiryStatus(member.expiry_date).color}`}>
                            {getExpiryStatus(member.expiry_date).text}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[member.status as keyof typeof statusColors]}`}>
                            {member.status.charAt(0).toUpperCase() + member.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(member.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            <button
                              onClick={() => handleSendPaymentLink(member)}
                              disabled={sendingPaymentLink === member.id}
                              className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Send Payment Link"
                            >
                              <CreditCardIcon className="h-4 w-4" />
                            </button>
                            <Link
                              href={`/members/${member.id}`}
                              className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 transition-colors"
                            >
                              <EyeIcon className="h-4 w-4" />
                            </Link>
                            <Link
                              href={`/members/${member.id}`}
                              className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300 transition-colors"
                            >
                              <PencilIcon className="h-4 w-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="bg-white dark:bg-gray-800 px-4 py-3 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 sm:px-6">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        Showing{' '}
                        <span className="font-medium">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span>
                        {' '}to{' '}
                        <span className="font-medium">
                          {Math.min(currentPage * ITEMS_PER_PAGE, totalMembers)}
                        </span>
                        {' '}of{' '}
                        <span className="font-medium">{totalMembers}</span>
                        {' '}results
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="sr-only">Previous</span>
                          <ChevronLeftIcon className="h-5 w-5" />
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              currentPage === page
                                ? 'z-10 bg-indigo-50 dark:bg-indigo-900 border-indigo-500 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                                : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                        <button
                          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                          disabled={currentPage === totalPages}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="sr-only">Next</span>
                          <ChevronRightIcon className="h-5 w-5" />
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
} 