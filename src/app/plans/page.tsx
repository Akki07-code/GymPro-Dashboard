'use client';

import { useState, useEffect } from 'react';
import { getSupabaseService } from '@/lib/supabase-service';
import DashboardLayout from '@/components/DashboardLayout';
import { Plus, Eye, Pencil, Trash2, RotateCcw, Search, Filter } from 'lucide-react';
import { Database } from '@/lib/supabase';
import { useGymId } from '@/hooks/useGymId';
import Link from 'next/link';

type Tables = Database['public']['Tables'];
type Plan = Tables['plans']['Row'];

export default function PlansPage() {
  const gymId = useGymId();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadPlans();
  }, [gymId]);

    const loadPlans = async () => {
      try {
        setLoading(true);
        setError(null);
        
      console.log('Loading plans with gym ID:', gymId);
      
      const supabaseService = getSupabaseService(gymId);
      const connectionTest = await supabaseService.testConnection();
      console.log('Connection test result:', connectionTest);
      
      if (!connectionTest.success) {
        throw new Error(connectionTest.error || 'Failed to connect to database');
      }
      
      // Use getPlansWithDemo to automatically create demo plans if none exist
      const storedPlans = await supabaseService.getPlansWithDemo();
      console.log('Fetched plans:', storedPlans);
      
      setPlans(storedPlans);
    } catch (err) {
      console.error('Error loading plans:', err);
      setError(err instanceof Error ? err.message : 'Failed to load plans');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;
    
    try {
      const supabaseService = getSupabaseService(gymId);
      await supabaseService.deletePlan(id);
      setPlans(plans.filter(plan => plan.id !== id));
    } catch (err) {
      console.error('Error deleting plan:', err);
      alert('Failed to delete plan');
    }
  };



  const filteredPlans = plans.filter(plan => {
    const matchesSearch = 
      plan.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (plan.description && plan.description.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-lg p-6 max-w-md mx-auto">
            <h3 className="text-lg font-semibold text-red-800 dark:text-red-200 mb-2">Error Loading Plans</h3>
            <p className="text-red-600 dark:text-red-300 mb-4">{error}</p>
            <button
              onClick={loadPlans}
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
            >
              Try Again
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
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">Membership Plans</h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-400 font-medium truncate">
              Manage your gym membership plans ({plans.length} total)
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-2 w-full sm:w-auto">
            <button
              onClick={loadPlans}
              disabled={loading}
              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] transition-colors"
            >
              <RotateCcw className={`h-4 w-4 mr-1 sm:mr-2 flex-shrink-0 ${loading ? 'animate-spin' : ''}`} />
              <span className="truncate">Refresh</span>
            </button>
            <Link
              href="/plans/add"
              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-transparent rounded-md shadow-sm text-xs sm:text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors"
            >
              <Plus className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0" />
              <span className="truncate">Add Plan</span>
            </Link>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-500" />
                <input
                  type="text"
                  placeholder="Search plans by name or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Plans Grid */}
        {filteredPlans.length === 0 ? (
            <div className="text-center py-12">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-8 max-w-md mx-auto">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
                {searchTerm ? 'No plans found' : 'No Plans Found'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {searchTerm 
                  ? 'No plans match your search criteria.'
                  : 'You haven\'t created any membership plans yet. Create your first plan to get started.'
                }
              </p>
              {!searchTerm && (
                <Link
                  href="/plans/add"
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Plan
                </Link>
              )}
            </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredPlans.map((plan) => (
              <div key={plan.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{plan.name}</h3>
                    <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(plan.price)}
                    </span>
                  </div>
                  
                  <div className="mb-4">
                    <span className="inline-block bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 text-xs font-medium px-3 py-1 rounded-full">
                      {plan.duration} {plan.duration_unit}
                    </span>
                    </div>
                    
                    {plan.description && (
                    <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm">{plan.description}</p>
                    )}
                    
                    {plan.features && plan.features.length > 0 && (
                    <ul className="space-y-2 mb-6">
                        {plan.features.map((feature: string, index: number) => (
                        <li key={index} className="flex items-center text-gray-700 dark:text-gray-300 text-sm">
                          <svg className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          <span className="truncate">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                  <div className="flex space-x-2">
                    <Link
                      href={`/plans/${plan.id}/edit`}
                      className="flex-1 inline-flex items-center justify-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                      <Pencil className="h-4 w-4 mr-1" />
                      Edit
                    </Link>
                <button
                      onClick={() => handleDelete(plan.id)}
                      className="flex-1 inline-flex items-center justify-center px-3 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete
                      </button>
                  </div>
                </div>
                        </div>
                      ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
} 