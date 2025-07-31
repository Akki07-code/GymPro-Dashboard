'use client';

import React, { useState, useEffect } from 'react';
import { getSupabaseService } from '@/lib/supabase-service';
import DashboardLayout from '@/components/DashboardLayout';
import { Plus, Edit, Trash2, Eye, Search, Settings, AlertTriangle, MapPin, Calendar } from 'lucide-react';
import { Database } from '@/lib/supabase';
import { useGymId } from '@/hooks/useGymId';

type Tables = Database['public']['Tables'];
type Equipment = Tables['equipment']['Row'];

const TEMP_GYM_ID = 'temp-gym-id';

export default function EquipmentPage() {
  const gymId = useGymId();
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');

  const supabaseService = getSupabaseService(gymId);

  // Calculate stats from equipment data
  const totalEquipment = equipment.length;
  const operationalEquipment = equipment.filter(e => e.status === 'operational').length;
  const maintenanceRequired = equipment.filter(e => e.status === 'maintenance_required').length;
  const outOfService = equipment.filter(e => e.status === 'out_of_service').length;

  // Filter and search equipment
  const filteredEquipment = equipment.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (item.serial_number && item.serial_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (item.brand && item.brand.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchesType = filterType === 'all' || item.category === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  // Helper functions for status and condition colors
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'operational':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'maintenance_required':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'out_of_service':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'repairing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'excellent':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'good':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'fair':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'poor':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  useEffect(() => {
    loadEquipment();
  }, [gymId]);

  const loadEquipment = async () => {
    try {
      setLoading(true);
      const equipmentData = await supabaseService.getEquipment();
      setEquipment(equipmentData);
      setError(null);
    } catch (err) {
      setError('Error loading equipment');
      console.error('Error loading equipment:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this equipment?')) {
      try {
        await supabaseService.deleteEquipment(id);
        await loadEquipment();
      } catch (err) {
        setError('Error deleting equipment');
        console.error('Error deleting equipment:', err);
      }
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Equipment</h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 font-medium">Loading equipment...</p>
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
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">Equipment</h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-400 font-medium truncate">
              Manage and track all gym equipment
            </p>
          </div>
          <button
            onClick={() => alert('Add equipment functionality coming soon!')}
            className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-transparent text-xs sm:text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 min-h-[44px] transition-colors w-full sm:w-auto"
          >
            <Plus className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0" />
            <span className="truncate">Add Equipment</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Settings className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Equipment</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalEquipment}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <Settings className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Operational</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{operationalEquipment}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Maintenance Required</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{maintenanceRequired}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Out of Service</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{outOfService}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search equipment by name, serial number, or manufacturer..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white bg-white dark:bg-gray-700"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white bg-white dark:bg-gray-700"
              >
                <option value="all" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">All Status</option>
                <option value="operational" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Operational</option>
                <option value="maintenance_required" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Maintenance Required</option>
                <option value="out_of_service" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Out of Service</option>
                <option value="repairing" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Repairing</option>
              </select>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-white bg-white dark:bg-gray-700"
              >
                <option value="all" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">All Types</option>
                <option value="cardio" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Cardio</option>
                <option value="strength" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Strength</option>
                <option value="flexibility" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Flexibility</option>
                <option value="functional" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Functional</option>
                <option value="other" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Equipment Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredEquipment.map((item) => (
            <div key={item.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                      {item.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {item.category.charAt(0).toUpperCase() + item.category.slice(1)} • {item.serial_number || 'N/A'}
                    </p>
                  </div>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(item.status)}`}>
                    {item.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <MapPin className="h-4 w-4 mr-2" />
                    <span>{item.location || 'Not specified'}</span>
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getConditionColor(item.condition)}`}>
                      {item.condition.charAt(0).toUpperCase() + item.condition.slice(1)}
                    </span>
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <Calendar className="h-4 w-4 mr-2" />
                    <span>Next Maintenance: {item.next_maintenance_date ? new Date(item.next_maintenance_date).toLocaleDateString() : 'Not specified'}</span>
                  </div>
                  
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <p>Brand: {item.brand || 'N/A'}</p>
                    <p>Model: {item.model || 'N/A'}</p>
                  </div>
                </div>

                <div className="mt-6 flex justify-between items-center">
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => alert('View details functionality coming soon!')}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={() => alert('Edit functionality coming soon!')}
                      className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900 rounded-lg transition-colors"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(item.id)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900 rounded-lg transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredEquipment.length === 0 && (
          <div className="text-center py-12">
            <Settings className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No equipment found</h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Try adjusting your search or filter criteria.</p>
            <button
              onClick={() => alert('Add equipment functionality coming soon!')}
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Equipment
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
} 