'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Dumbbell, ArrowRight } from 'lucide-react';
import Link from 'next/link';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [showOptions, setShowOptions] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.push('/dashboard');
      } else {
        // Show options after a brief delay for better UX
        const timer = setTimeout(() => setShowOptions(true), 500);
        return () => clearTimeout(timer);
      }
    }
  }, [user, loading, router]);

  // Show loading spinner while checking authentication
  if (loading || !showOptions) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-600 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white dark:border-gray-300 mx-auto mb-4"></div>
          <p className="text-white dark:text-gray-300 text-lg font-bold">Loading GymPro...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-600 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        {/* Header */}
        <div className="mb-12">
          <div className="flex justify-center mb-6">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-full shadow-lg">
              <Dumbbell className="h-12 w-12 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white dark:text-gray-100 mb-4">
            Welcome to GymPro
          </h1>
          <p className="text-white dark:text-gray-300 text-lg font-medium">
            Your complete gym management solution
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4">
          <Link 
            href="/login"
            className="block w-full bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 py-4 px-6 rounded-xl font-bold hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-gray-800 focus:ring-offset-2 focus:ring-offset-blue-600 dark:focus:ring-offset-gray-900 transition-colors shadow-lg"
          >
            <div className="flex items-center justify-center">
              <span>I already have an account</span>
              <ArrowRight className="ml-2 h-5 w-5" />
            </div>
          </Link>

          <Link 
            href="/signup"
            className="block w-full bg-transparent text-white dark:text-gray-300 py-4 px-6 rounded-xl font-bold border-2 border-white dark:border-gray-300 hover:bg-white dark:hover:bg-gray-800 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none focus:ring-2 focus:ring-white dark:focus:ring-gray-300 focus:ring-offset-2 focus:ring-offset-blue-600 dark:focus:ring-offset-gray-900 transition-colors"
          >
            <div className="flex items-center justify-center">
              <span>Create a new account</span>
              <ArrowRight className="ml-2 h-5 w-5" />
            </div>
          </Link>
        </div>

        {/* Footer */}
        <div className="mt-12">
          <p className="text-white dark:text-gray-300 text-sm font-medium">
            © 2024 GymPro Dashboard. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
