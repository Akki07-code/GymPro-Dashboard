'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';
import { getSupabaseService } from '@/lib/supabase-service';
import { TrashIcon, EyeIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

const TEMP_GYM_ID = 'temp-gym-id';

const supabaseService = getSupabaseService(TEMP_GYM_ID);

export default function DataManagementPage() {
  const [dataStats, setDataStats] = useState({
    members: 0,
    payments: 0,
    plans: 0
  });

  useEffect(() => {
    loadDataStats();
  }, []);

  const loadDataStats = async () => {
    const membersResult = await supabaseService.getMembers();
    const payments = await supabaseService.getPayments();
    const plans = await supabaseService.getPlans();

    const members = membersResult.data || [];

    setDataStats({
      members: members.length,
      payments: payments.length,
      plans: plans.length
    });
  };

  const clearAllData = () => {
    if (confirm('Are you sure you want to delete ALL data? This action cannot be undone.')) {
      // TODO: Implement clearAllData method in SupabaseService
      alert('Clear all data functionality is not yet implemented.');
    }
  };

  const exportData = async () => {
    const membersResult = await supabaseService.getMembers();
    const payments = await supabaseService.getPayments();
    const plans = await supabaseService.getPlans();
    
    const members = membersResult.data || [];
    
    const data = {
      members,
      payments,
      plans,
      exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gympro-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Data Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your gym data, export backups, and clear data when needed
          </p>
        </div>

        {/* Data Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-medium">👥</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Members</dt>
                    <dd className="text-lg font-medium text-gray-900">{dataStats.members}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-medium">💰</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Payments</dt>
                    <dd className="text-lg font-medium text-gray-900">{dataStats.payments}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-medium">📋</span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Membership Plans</dt>
                    <dd className="text-lg font-medium text-gray-900">{dataStats.plans}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>


        </div>

        {/* Actions */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Data Actions</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Export Data</h4>
                  <p className="text-sm text-gray-500">Download a backup of all your gym data as JSON</p>
                </div>
                <button
                  onClick={exportData}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <EyeIcon className="h-4 w-4 mr-2" />
                  Export
                </button>
              </div>

              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Refresh Stats</h4>
                  <p className="text-sm text-gray-500">Update the data statistics shown above</p>
                </div>
                <button
                  onClick={loadDataStats}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <ArrowPathIcon className="h-4 w-4 mr-2" />
                  Refresh
                </button>
              </div>

              <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg bg-red-50">
                <div>
                  <h4 className="text-sm font-medium text-red-900">Clear All Data</h4>
                  <p className="text-sm text-red-600">Permanently delete all gym data. This action cannot be undone.</p>
                </div>
                <button
                  onClick={clearAllData}
                  className="inline-flex items-center px-3 py-2 border border-red-300 shadow-sm text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  <TrashIcon className="h-4 w-4 mr-2" />
                  Clear All
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Information */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Data Storage Information</h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>Your gym data is stored locally in your browser using localStorage. This means:</p>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>Data persists between browser sessions</li>
                  <li>Data is only available on this device</li>
                  <li>Clearing browser data will remove all gym information</li>
                  <li>Use the export feature to create backups</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
} 