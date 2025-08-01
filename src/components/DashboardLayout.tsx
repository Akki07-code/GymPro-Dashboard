'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import PageTransition from './PageTransition';
import ThemeToggle from './ThemeToggle';
import {
  Bars3Icon,
  XMarkIcon,
  HomeIcon,
  UsersIcon,
  CreditCardIcon,
  CalendarIcon,
  Cog6ToothIcon,
  ChartBarIcon,
  WrenchScrewdriverIcon,
  UserIcon,
  ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Members', href: '/members', icon: UsersIcon },
  { name: 'Plans', href: '/plans', icon: CreditCardIcon },
  { name: 'Payments', href: '/payments', icon: CreditCardIcon },
  { name: 'Equipment', href: '/equipment', icon: WrenchScrewdriverIcon },
  { name: 'Reports', href: '/reports', icon: ChartBarIcon },
  { name: 'Gym Profile', href: '/settings/profile', icon: Cog6ToothIcon },
];

// Function to get page title based on pathname
const getPageTitle = (pathname: string): string => {
  // Handle root path
  if (pathname === '/') return 'Welcome';
  
  // Handle dashboard
  if (pathname === '/dashboard') return 'Dashboard';
  
  // Handle members pages
  if (pathname.startsWith('/members')) {
    if (pathname === '/members') return 'Members';
    if (pathname === '/members/add') return 'Add Member';
    if (pathname.match(/^\/members\/[^\/]+$/)) return 'Member Details';
    return 'Members';
  }
  
  // Handle plans pages
  if (pathname.startsWith('/plans')) {
    if (pathname === '/plans') return 'Plans';
    if (pathname === '/plans/add') return 'Add Plan';
    if (pathname.match(/^\/plans\/[^\/]+\/edit$/)) return 'Edit Plan';
    if (pathname.match(/^\/plans\/[^\/]+$/)) return 'Plan Details';
    return 'Plans';
  }
  
  // Handle payments pages
  if (pathname.startsWith('/payments')) {
    if (pathname === '/payments') return 'Payments';
    if (pathname === '/payments/add') return 'Add Payment';
    if (pathname === '/payments/checkout') return 'Checkout';
    if (pathname === '/payments/success') return 'Payment Success';
    if (pathname.match(/^\/payments\/[^\/]+$/)) return 'Payment Details';
    if (pathname.match(/^\/payments\/receipt\/[^\/]+$/)) return 'Payment Receipt';
    return 'Payments';
  }
  
  // Handle equipment
  if (pathname === '/equipment') return 'Equipment';
  
  // Handle reports
  if (pathname === '/reports') return 'Reports';
  
  // Handle classes
  if (pathname === '/classes') return 'Classes';
  
  // Handle settings pages
  if (pathname.startsWith('/settings')) {
    if (pathname === '/settings/profile') return 'Gym Profile';
    if (pathname === '/settings/data') return 'Data Management';
    return 'Settings';
  }
  
  // Default fallback
  return 'GymPro';
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      window.location.href = '/login';
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const pageTitle = getPageTitle(pathname);

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 flex z-40 lg:hidden ${sidebarOpen ? '' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white dark:bg-gray-800">
          <div className="absolute top-0 right-0 -mr-12 pt-2">
            <button
              type="button"
              className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sr-only">Close sidebar</span>
              <XMarkIcon className="h-6 w-6 text-white" />
            </button>
          </div>
          <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
            <div className="flex-shrink-0 flex items-center px-4">
              <h1 className="text-lg sm:text-xl font-semibold text-black dark:text-white">GymPro</h1>
            </div>
            <nav className="mt-5 px-2 space-y-1">
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    prefetch={true}
                    className={`group flex items-center px-3 py-3 sm:px-2 sm:py-2 text-base font-medium rounded-md transition-all duration-150 ease-out min-h-[44px] ${
                      isActive
                        ? 'bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300'
                        : 'text-black dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    <item.icon
                      className={`mr-4 h-6 w-6 flex-shrink-0 ${
                        isActive ? 'text-indigo-500 dark:text-indigo-400' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </nav>
            
            {/* Theme toggle and logout buttons */}
            <div className="px-2 py-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
              <div className="flex justify-start pl-4">
                <ThemeToggle />
              </div>
              <button
                onClick={handleSignOut}
                className="group flex items-center w-full px-2 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md transition-all duration-150 ease-out"
              >
                <ArrowRightOnRectangleIcon className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Static sidebar for desktop */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0">
        <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
          <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
            <div className="flex items-center flex-shrink-0 px-4">
              <h1 className="text-lg sm:text-xl font-semibold text-black dark:text-white">GymPro</h1>
            </div>
            <nav className="mt-5 flex-1 px-2 space-y-1">
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    prefetch={true}
                    className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-all duration-150 ease-out ${
                      isActive
                        ? 'bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300'
                        : 'text-black dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    <item.icon
                      className={`mr-3 h-5 w-5 flex-shrink-0 ${
                        isActive ? 'text-indigo-500 dark:text-indigo-400' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'
                      }`}
                    />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
            
            {/* Theme toggle and logout buttons */}
            <div className="px-2 py-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
              <div className="flex justify-start pl-4">
                <ThemeToggle />
              </div>
              <button
                onClick={handleSignOut}
                className="group flex items-center w-full px-2 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md transition-all duration-150 ease-out"
              >
                <ArrowRightOnRectangleIcon className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64 flex flex-col flex-1">
        <div className="sticky top-0 z-10 flex-shrink-0 flex h-16 bg-white dark:bg-gray-800 shadow">
          <button
            type="button"
            className="px-3 sm:px-4 border-r border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 lg:hidden min-h-[44px] flex items-center"
            onClick={() => setSidebarOpen(true)}
          >
            <span className="sr-only">Open sidebar</span>
            <Bars3Icon className="h-6 w-6" />
          </button>
          <div className="flex-1 px-3 sm:px-4 flex justify-between items-center">
            <div className="flex-1 flex">
              <div className="w-full flex md:ml-0">
                <div className="flex items-center">
                  <h1 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">
                    {pageTitle}
                  </h1>
                </div>
              </div>
            </div>
            
            {/* User profile section */}
            <div className="flex items-center space-x-2 sm:space-x-4">
              <Link
                href="/settings/profile"
                className="flex items-center space-x-2 sm:space-x-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg p-1.5 sm:p-2 transition-all duration-150 ease-out cursor-pointer min-h-[44px]"
              >
                <div className="h-7 w-7 sm:h-8 sm:w-8 bg-indigo-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <UserIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
                </div>
                <div className="text-xs sm:text-sm hidden sm:block">
                  <p className="text-gray-900 dark:text-white font-medium truncate max-w-[120px] lg:max-w-[150px]">
                    {user?.user_metadata?.full_name || user?.email || 'Gym Owner'}
                  </p>
                  <p className="text-gray-500 dark:text-gray-400">
                    {user?.user_metadata?.full_name ? 'Gym Owner' : 'Gym Owner'}
                  </p>
                </div>
                <div className="text-xs sm:text-sm sm:hidden">
                  <p className="text-gray-900 dark:text-white font-medium">
                    {user?.user_metadata?.full_name || 'Gym Owner'}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        <main className="flex-1">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <PageTransition>
                {children}
              </PageTransition>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
} 