'use client';

import { useState, useEffect } from 'react';
import { getSupabaseService } from '@/lib/supabase-service';
import DashboardLayout from '@/components/DashboardLayout';
import { ArrowLeft, Edit, Save, X, Phone, Mail, MapPin } from 'lucide-react';
import Link from 'next/link';
import { Database } from '@/lib/supabase';

const TEMP_GYM_ID = 'temp-gym-id';

type Tables = Database['public']['Tables'];
type Member = Tables['members']['Row'];
type Plan = Tables['plans']['Row'];

const supabaseService = getSupabaseService(TEMP_GYM_ID);

export default function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [currentMember, setCurrentMember] = useState<Member | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Get plan name by ID
  const getPlanName = (planId: string) => {
    const plan = plans.find(p => p.id === planId);
    return plan ? plan.name : planId;
  };

  const loadMember = async () => {
    try {
      const { id } = await params;
      const [membersResult, plansData] = await Promise.all([
        supabaseService.getMembers(),
        supabaseService.getPlans()
      ]);
      
      const membersData = membersResult.data || [];
      const member = membersData.find(m => m.id === id);
      if (member) {
        setCurrentMember(member);
      }
      setPlans(plansData);
    } catch (error) {
      console.error('Error loading member:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!currentMember) return;
    
    setIsSaving(true);
    try {
      await supabaseService.updateMember(currentMember.id, currentMember);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving member:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    loadMember(); // Reload original data
  };

  const handleInputChange = (field: string, value: string) => {
    if (!currentMember) return;
    setCurrentMember({ ...currentMember, [field]: value });
  };

  const handleEmergencyContactChange = (field: string, value: string) => {
    if (!currentMember) return;
    setCurrentMember({
      ...currentMember,
      [`emergency_contact_${field}`]: value
    });
  };

  useEffect(() => {
    loadMember();
  }, []);

  // Don't render until mounted on client side
  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-sm text-gray-600">Loading member details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!currentMember) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="text-center py-12">
            <p className="text-lg font-medium text-gray-900">Member not found</p>
            <p className="mt-2 text-sm text-gray-600">The member you're looking for doesn't exist.</p>
            <Link
              href="/members"
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Back to Members
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              href="/members"
              className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-700"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Members
            </Link>
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                {currentMember.first_name} {currentMember.last_name}
              </h1>
              <p className="mt-1 text-sm text-gray-500">Member ID: {currentMember.id}</p>
            </div>
          </div>
          <div className="flex space-x-3">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </button>
            ) : (
              <>
                <button
                  onClick={handleCancel}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center space-x-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            currentMember.status === 'active' ? 'bg-green-100 text-green-800' :
            currentMember.status === 'expired' ? 'bg-red-100 text-red-800' :
            'bg-yellow-100 text-yellow-800'
          }`}>
            {currentMember.status.charAt(0).toUpperCase() + currentMember.status.slice(1)}
          </span>
          <span className="text-sm text-gray-500">
            Member since {new Date(currentMember.start_date).toLocaleDateString()}
          </span>
        </div>

        {/* Member Information */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Personal Information</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">First Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      value={currentMember.first_name}
                      onChange={(e) => handleInputChange('first_name', e.target.value)}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{currentMember.first_name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Last Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      value={currentMember.last_name}
                      onChange={(e) => handleInputChange('last_name', e.target.value)}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{currentMember.last_name}</p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                {isEditing ? (
                  <input
                    type="email"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    value={currentMember.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{currentMember.email}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                {isEditing ? (
                  <input
                    type="tel"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    value={currentMember.phone || ''}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{currentMember.phone || 'Not set'}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                  {isEditing ? (
                    <input
                      type="date"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      value={currentMember.date_of_birth || ''}
                      onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">
                      {currentMember.date_of_birth ? new Date(currentMember.date_of_birth).toLocaleDateString() : 'Not set'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Gender</label>
                  {isEditing ? (
                    <select
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      value={currentMember.gender || ''}
                      onChange={(e) => handleInputChange('gender', e.target.value)}
                    >
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  ) : (
                    <p className="mt-1 text-sm text-gray-900 capitalize">
                      {currentMember.gender || 'Not set'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Membership Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Membership Information</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Member ID</label>
                <p className="mt-1 text-sm font-mono bg-gray-100 px-2 py-1 rounded text-gray-900">
                  {currentMember.member_id || 'N/A'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Plan</label>
                <p className="mt-1 text-sm text-gray-900 capitalize">{getPlanName(currentMember.membership_plan)}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Start Date</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {currentMember.start_date ? new Date(currentMember.start_date).toLocaleDateString() : 'Not set'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {currentMember.expiry_date ? new Date(currentMember.expiry_date).toLocaleDateString() : 'Not set'}
                  </p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Payment Method</label>
                <p className="mt-1 text-sm text-gray-900 capitalize">
                  {currentMember.payment_method ? currentMember.payment_method.replace('_', ' ') : 'Not set'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Last Visit</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {currentMember.last_visit ? new Date(currentMember.last_visit).toLocaleDateString() : 'Not set'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Total Visits</label>
                  <p className="mt-1 text-sm text-gray-900">{currentMember.total_visits}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Address</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Address</label>
                {isEditing ? (
                  <textarea
                    rows={3}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    value={currentMember.address || ''}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{currentMember.address || 'Not set'}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">City</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      value={currentMember.city || ''}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{currentMember.city || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">State</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      value={currentMember.state || ''}
                      onChange={(e) => handleInputChange('state', e.target.value)}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{currentMember.state || 'Not set'}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Emergency Contact</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Contact Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    value={currentMember.emergency_contact_name || ''}
                    onChange={(e) => handleEmergencyContactChange('name', e.target.value)}
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{currentMember.emergency_contact_name || 'Not set'}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Contact Phone</label>
                {isEditing ? (
                  <input
                    type="tel"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    value={currentMember.emergency_contact_phone || ''}
                    onChange={(e) => handleEmergencyContactChange('phone', e.target.value)}
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{currentMember.emergency_contact_phone || 'Not set'}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Relationship</label>
                {isEditing ? (
                  <input
                    type="text"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    value={currentMember.emergency_contact_relationship || ''}
                    onChange={(e) => handleEmergencyContactChange('relationship', e.target.value)}
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-900">{currentMember.emergency_contact_relationship || 'Not set'}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Notes</h3>
          {isEditing ? (
            <textarea
              rows={3}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              value={currentMember.notes || ''}
              onChange={(e) => handleInputChange('notes', e.target.value)}
            />
          ) : (
            <p className="text-sm text-gray-900">{currentMember.notes || 'No notes available'}</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
} 