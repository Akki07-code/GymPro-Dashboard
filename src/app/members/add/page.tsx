'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, X } from 'lucide-react';
import { getSupabaseService } from '@/lib/supabase-service';
import DashboardLayout from '@/components/DashboardLayout';
import { Database } from '@/lib/supabase';
import { useGymId } from '@/hooks/useGymId';

type Tables = Database['public']['Tables'];
type Member = Tables['members']['Row'];
type Plan = Tables['plans']['Row'];

export default function AddMemberPage() {
  const router = useRouter();
  const gymId = useGymId();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    gender: '' as 'male' | 'female' | 'other' | null,
    address: '',
    city: '',
    state: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: '',
    membership_plan: '',
    start_date: new Date().toISOString().split('T')[0],
    expiry_date: '',
    status: 'active' as 'active' | 'inactive' | 'expired',
    payment_method: 'cash' as 'cash' | 'card' | 'upi' | 'bank_transfer',
    notes: ''
  });

  useEffect(() => {
    loadPlans();
  }, [gymId]);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const supabaseService = getSupabaseService(gymId);
      const plansData = await supabaseService.getPlans();
      setPlans(plansData);
    } catch (err) {
      console.error('Error loading plans:', err);
      setError('Failed to load plans');
    } finally {
      setLoading(false);
    }
  };

  // Function to calculate expiry date based on plan and start date
  const calculateExpiryDate = (planName: string, startDate: string) => {
    if (!planName || !startDate) return '';
    
    const selectedPlan = plans.find(plan => plan.name === planName);
    if (!selectedPlan) return '';
    
    const start = new Date(startDate);
    const duration = selectedPlan.duration;
    const durationUnit = selectedPlan.duration_unit;
    
    let expiryDate = new Date(start);
    
    switch (durationUnit) {
      case 'days':
        expiryDate.setDate(start.getDate() + duration);
        break;
      case 'months':
        expiryDate.setMonth(start.getMonth() + duration);
        break;
      case 'years':
        expiryDate.setFullYear(start.getFullYear() + duration);
        break;
      default:
        return '';
    }
    
    return expiryDate.toISOString().split('T')[0];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    // Validate required fields
    if (!formData.first_name || !formData.last_name || !formData.email || !formData.membership_plan) {
      setError('Please fill in all required fields (First Name, Last Name, Email, and Membership Plan).');
      setSubmitting(false);
      return;
    }

    // Validate dates
    if (!formData.start_date || !formData.expiry_date) {
      setError('Please select both Start Date and Expiry Date.');
      setSubmitting(false);
      return;
    }

    // Validate that expiry date is after start date
    const startDate = new Date(formData.start_date);
    const expiryDate = new Date(formData.expiry_date);
    if (expiryDate <= startDate) {
      setError('Expiry Date must be after Start Date.');
      setSubmitting(false);
      return;
    }

    try {
      const supabaseService = getSupabaseService(gymId);
      const newMember: Omit<Member, 'id' | 'created_at' | 'member_id'> = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        date_of_birth: formData.date_of_birth || null,
        gender: formData.gender,
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        emergency_contact_name: formData.emergency_contact_name.trim(),
        emergency_contact_phone: formData.emergency_contact_phone.trim(),
        emergency_contact_relationship: formData.emergency_contact_relationship.trim(),
        membership_plan: formData.membership_plan,
        start_date: formData.start_date,
        expiry_date: formData.expiry_date,
        status: formData.status,
        payment_method: formData.payment_method,
        notes: formData.notes.trim(),
        last_visit: null,
        total_visits: 0,
        updated_at: new Date().toISOString(),
        gym_id: gymId,
      };

      console.log('Submitting member data:', newMember);
      await supabaseService.addMember(newMember);
      setSuccess('Member added successfully!');
      setTimeout(() => {
        router.push('/members');
      }, 1500);
    } catch (err) {
      console.error('Error adding member:', err);
      setError('Failed to add member. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center gap-4">
          <Link
            href="/members"
            className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 self-start"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Members
          </Link>
                     <div className="text-center">
             <h1 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">Add New Member</h1>
             <p className="mt-1 text-sm text-indigo-600 dark:text-indigo-400 font-medium">
               Register a new member to your gym&apos;s membership program
             </p>
           </div>
        </div>

        {/* Form */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
          <form onSubmit={handleSubmit} className="space-y-8 p-4 sm:p-6">
            {/* Required Fields Note */}
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="text-red-500">*</span> indicates required fields
            </div>
            {/* Error Display */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error</h3>
                    <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Success Display */}
            {success && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-green-800 dark:text-green-200">Success!</h3>
                    <div className="mt-2 text-sm text-green-700 dark:text-green-300">
                      <p>{success}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Personal Information */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Personal Information</h3>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone Number</label>
                  <input
                    type="tel"
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date of Birth</label>
                  <input
                    type="date"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Gender</label>
                  <select
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    value={formData.gender || ''}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'male' | 'female' | 'other' | null })}
                  >
                    <option value="" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Select Gender</option>
                    <option value="male" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Male</option>
                    <option value="female" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Female</option>
                    <option value="other" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Address */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Address</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                  <textarea
                    rows={3}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">City</label>
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">State</label>
                    <input
                      type="text"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Emergency Contact</h3>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={formData.emergency_contact_name}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={formData.emergency_contact_phone}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Relationship</label>
                  <input
                    type="text"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., Spouse, Parent, Friend"
                    value={formData.emergency_contact_relationship}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_relationship: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Membership */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Membership</h3>
                             <div className="grid grid-cols-1 gap-6 sm:grid-cols-4">
                 <div>
                   <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                     Membership Plan <span className="text-red-500">*</span>
                   </label>
                   <select
                     required
                     className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                     value={formData.membership_plan}
                     onChange={(e) => {
                       const newPlan = e.target.value;
                       const newExpiryDate = calculateExpiryDate(newPlan, formData.start_date);
                       setFormData({ 
                         ...formData, 
                         membership_plan: newPlan,
                         expiry_date: newExpiryDate
                       });
                     }}
                   >
                    <option value="" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Select Plan</option>
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.name} className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                        {plan.name} (₹{plan.price} - {plan.duration} {plan.duration_unit})
                      </option>
                    ))}
  
                  </select>
                </div>
                                 <div>
                   <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                     Start Date <span className="text-red-500">*</span>
                   </label>
                   <input
                     type="date"
                     required
                     className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                     value={formData.start_date}
                     onChange={(e) => {
                       const newStartDate = e.target.value;
                       const newExpiryDate = calculateExpiryDate(formData.membership_plan, newStartDate);
                       setFormData({ 
                         ...formData, 
                         start_date: newStartDate,
                         expiry_date: newExpiryDate
                       });
                     }}
                   />
                 </div>
                 <div>
                   <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                     Expiry Date <span className="text-red-500">*</span>
                   </label>
                   <input
                     type="date"
                     required
                     readOnly
                     className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-white cursor-not-allowed"
                     value={formData.expiry_date}
                     placeholder="Auto-calculated based on plan and start date"
                   />
                   {formData.membership_plan && formData.start_date && !formData.expiry_date && (
                     <p className="mt-1 text-sm text-orange-600 dark:text-orange-400">
                       Please select a valid plan and start date to calculate expiry date
                     </p>
                   )}
                 </div>
                   <div>
                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payment Method</label>
                     <select
                       required
                       className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                       value={formData.payment_method}
                       onChange={(e) => setFormData({ ...formData, payment_method: e.target.value as 'cash' | 'card' | 'upi' | 'bank_transfer' })}
                     >
                      <option value="cash" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Cash</option>
                      <option value="card" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Card</option>
                      <option value="upi" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">UPI</option>
                      <option value="bank_transfer" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Bank Transfer</option>
                    </select>
                  </div>
              </div>

               {(() => {
                 const selectedPlan = plans.find(plan => plan.name === formData.membership_plan);
                 return selectedPlan && (
                <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-green-800 dark:text-green-200">{selectedPlan.name}</p>
                      <p className="text-sm text-green-700 dark:text-green-300">{selectedPlan.description}</p>
                      {selectedPlan.features && selectedPlan.features.length > 0 && (
                        <div className="mt-1">
                          <p className="text-xs font-medium text-green-700 dark:text-green-300">Features:</p>
                          <ul className="text-xs text-green-600 dark:text-green-400 mt-1">
                            {selectedPlan.features.slice(0, 3).map((feature, index) => (
                              <li key={index}>• {feature}</li>
                            ))}
                                                         {selectedPlan.features.length > 3 && (
                               <li className="text-green-500 dark:text-green-400">... and {selectedPlan.features.length - 3} more</li>
                             )}
                           </ul>
                         </div>
                       )}
                     </div>
                     <div className="text-right">
                       <p className="text-lg font-bold text-green-800 dark:text-green-200">₹{selectedPlan.price}</p>
                       <p className="text-xs text-green-600 dark:text-green-400">{selectedPlan.duration} {selectedPlan.duration_unit}</p>
                     </div>
                   </div>
                 </div>
               );
               })()}
            </div>

            {/* Additional Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Additional Notes</label>
              <textarea
                rows={3}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                placeholder="Any additional information about the member..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-3">
              <Link
                href="/members"
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Adding Member...' : 'Add Member'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
} 