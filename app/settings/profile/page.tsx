'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { useState, useEffect } from 'react';
import { CameraIcon } from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@supabase/supabase-js';
import { useGymId } from '@/hooks/useGymId';

export default function ProfileSettingsPage() {
  const { user } = useAuth();
  const gymId = useGymId();
  const [formData, setFormData] = useState({
    // Owner Information
    ownerName: '',
    email: '',
    phone: '',
    
    // Gym Information
    gymName: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    website: '',
    
    // Business Details
    businessType: 'Sole Proprietorship',
    gstNumber: '',
    panNumber: '',
    
    // Operating Hours
    openingTime: '06:00',
    closingTime: '22:00',
    workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  });

  const [isEditing, setIsEditing] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize Supabase client
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
  );

  // Load user data when component mounts
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        ownerName: user.user_metadata?.full_name || user.email || '',
        email: user.email || '',
        gymName: user.user_metadata?.gym_name || 'My Gym',
        phone: user.user_metadata?.phone || '',
        address: user.user_metadata?.address || '',
        city: user.user_metadata?.city || '',
        state: user.user_metadata?.state || '',
        pincode: user.user_metadata?.pincode || '',
        website: user.user_metadata?.website || '',
        businessType: user.user_metadata?.business_type || 'Sole Proprietorship',
        gstNumber: user.user_metadata?.gst_number || '',
        panNumber: user.user_metadata?.pan_number || '',
        openingTime: user.user_metadata?.opening_time || '06:00',
        closingTime: user.user_metadata?.closing_time || '22:00',
        workingDays: user.user_metadata?.working_days || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      }));
      
      // Load existing logo if available
      if (user.user_metadata?.logo_url) {
        setLogoUrl(user.user_metadata.logo_url);
      }
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      setError(null);
      
      console.log('Starting profile update...');
      console.log('Gym ID:', gymId);
      console.log('Logo file:', logoFile);
      console.log('Current logo URL:', logoUrl);
      
      let finalLogoUrl = logoUrl;
      
      // Upload logo if a new file is selected
      if (logoFile) {
        console.log('Uploading logo file...');
        const fileExt = logoFile.name.split('.').pop();
        const fileName = `${gymId}/logo.${fileExt}`;
        
        console.log('File name:', fileName);
        console.log('File size:', logoFile.size);
        console.log('File type:', logoFile.type);
        
        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('gym-logos')
          .upload(fileName, logoFile, {
            cacheControl: '3600',
            upsert: true
          });
        
        console.log('Upload result:', { uploadData, uploadError });
        
        if (uploadError) {
          console.error('Upload error details:', uploadError);
          throw new Error(`Failed to upload logo: ${uploadError.message}`);
        }
        
        // Get public URL
        const { data: urlData } = supabase.storage
          .from('gym-logos')
          .getPublicUrl(fileName);
        
        console.log('Public URL data:', urlData);
        finalLogoUrl = urlData.publicUrl;
      }
      
      console.log('Updating user metadata...');
      console.log('Final logo URL:', finalLogoUrl);
      
      // Update user metadata with all form data and logo URL
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          full_name: formData.ownerName,
          gym_name: formData.gymName,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
          website: formData.website,
          business_type: formData.businessType,
          gst_number: formData.gstNumber,
          pan_number: formData.panNumber,
          opening_time: formData.openingTime,
          closing_time: formData.closingTime,
          working_days: formData.workingDays,
          logo_url: finalLogoUrl
        }
      });
      
      console.log('Update result:', { updateError });
      
      if (updateError) {
        console.error('Update error details:', updateError);
        throw new Error(`Failed to update profile: ${updateError.message}`);
      }
      
      // Update local state
      setLogoUrl(finalLogoUrl);
      setLogoFile(null);
      setIsEditing(false);
      
      alert('Profile updated successfully!');
      
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Validate file size (2MB limit)
      if (file.size > 2 * 1024 * 1024) {
        alert('File size must be less than 2MB');
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      
      setLogoFile(file);
    }
  };

  const daysOfWeek = [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' }
  ];

  const handleDayToggle = (day: string) => {
    const updatedDays = formData.workingDays.includes(day)
      ? formData.workingDays.filter(d => d !== day)
      : [...formData.workingDays, day];
    setFormData({ ...formData, workingDays: updatedDays });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Profile Settings</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Update your gym information and business details
          </p>
        </div>

                    {/* Form */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
              <form onSubmit={handleSubmit} className="space-y-8 p-6">
                {error && (
                  <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-lg p-4">
                    <p className="text-red-600 dark:text-red-300">{error}</p>
                  </div>
                )}
            {/* Logo Upload */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Gym Logo</h3>
              <div className="flex items-center space-x-6">
                <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                  {logoFile ? (
                    <img
                      src={URL.createObjectURL(logoFile)}
                      alt="Gym Logo"
                      className="w-24 h-24 rounded-lg object-cover"
                    />
                  ) : logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Gym Logo"
                      className="w-24 h-24 rounded-lg object-cover"
                    />
                  ) : (
                    <CameraIcon className="h-8 w-8 text-gray-400 dark:text-gray-500" />
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Upload Logo
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="block w-full text-sm text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-indigo-50 dark:file:bg-indigo-900 file:text-indigo-700 dark:file:text-indigo-300 hover:file:bg-indigo-100 dark:hover:file:bg-indigo-800"
                  />
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Recommended size: 200x200 pixels, Max size: 2MB
                  </p>
                </div>
              </div>
            </div>

            {/* Owner Information */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Owner Information</h3>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Owner Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      value={formData.ownerName}
                      onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{formData.ownerName || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email Address</label>
                  {isEditing ? (
                    <input
                      type="email"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{formData.email || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone Number</label>
                  {isEditing ? (
                    <input
                      type="tel"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{formData.phone || 'Not set'}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Gym Information */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Gym Information</h3>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Gym Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.gymName}
                      onChange={(e) => setFormData({ ...formData, gymName: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.gymName || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Website</label>
                  {isEditing ? (
                    <input
                      type="url"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.website || 'Not set'}</p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.address || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">City</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.city || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">State</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.state || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Pincode</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.pincode || 'Not set'}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Business Details */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Business Details</h3>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Business Type</label>
                  {isEditing ? (
                    <select
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.businessType}
                      onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                    >
                      <option value="Sole Proprietorship">Sole Proprietorship</option>
                      <option value="Partnership">Partnership</option>
                      <option value="Private Limited">Private Limited</option>
                      <option value="LLP">LLP</option>
                    </select>
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.businessType}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">GST Number</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.gstNumber}
                      onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.gstNumber || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">PAN Number</label>
                  {isEditing ? (
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-black"
                      value={formData.panNumber}
                      onChange={(e) => setFormData({ ...formData, panNumber: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900">{formData.panNumber || 'Not set'}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Operating Hours */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Operating Hours</h3>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Opening Time</label>
                  {isEditing ? (
                    <input
                      type="time"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      value={formData.openingTime}
                      onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{formData.openingTime}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Closing Time</label>
                  {isEditing ? (
                    <input
                      type="time"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      value={formData.closingTime}
                      onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                    />
                  ) : (
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{formData.closingTime}</p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Working Days</label>
                  {isEditing ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-7">
                      {daysOfWeek.map((day) => (
                        <label key={day.value} className="flex items-center">
                          <input
                            type="checkbox"
                            className="rounded border-gray-300 dark:border-gray-600 text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500 dark:focus:ring-indigo-400"
                            checked={formData.workingDays.includes(day.value)}
                            onChange={() => handleDayToggle(day.value)}
                          />
                          <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">{day.label}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">
                      {formData.workingDays.length > 0 
                        ? formData.workingDays.map(day => 
                            daysOfWeek.find(d => d.value === day)?.label
                          ).join(', ')
                        : 'Not set'
                      }
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3">
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Edit Profile
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
} 