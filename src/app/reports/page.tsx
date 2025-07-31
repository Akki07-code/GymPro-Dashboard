'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { ArrowTrendingUpIcon, DocumentArrowDownIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { Database } from '@/lib/supabase';
import { getSupabaseService } from '@/lib/supabase-service';
import { useGymId } from '@/hooks/useGymId';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type Tables = Database['public']['Tables'];
type Member = Tables['members']['Row'];
type Payment = Tables['payments']['Row'];
type Plan = Tables['plans']['Row'];


interface ChartData {
  revenueTrend: {
    labels: string[];
    datasets: Array<{
      label: string;
      data: number[];
      borderColor: string;
      backgroundColor: string;
      fill?: boolean;
      tension?: number;
    }>;
  } | null;
  memberGrowth: {
    labels: string[];
    datasets: Array<{
      label: string;
      data: number[];
      backgroundColor: string;
      borderColor: string;
      borderWidth: number;
    }>;
  } | null;
  planDistribution: {
    labels: string[];
    datasets: Array<{
      data: number[];
      backgroundColor: string[];
      borderWidth: number;
      borderColor: string;
    }>;
  } | null;
  dailyActivity: {
    labels: string[];
    datasets: Array<{
      label: string;
      data: number[];
      backgroundColor: string;
      borderColor: string;
      borderWidth: number;
    }>;
  } | null;
}

interface PlanDistribution {
  plan: string;
  count: number;
  color: string;
  percentage: number;
}

interface RecentActivity {
  id: string;
  type: 'member' | 'payment';
  name: string;
  description: string;
  date: string;
}

export default function ReportsPage() {
  const gymId = useGymId();
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isGeneratingExcel, setIsGeneratingExcel] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Real data states
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);

  
  // Calculated stats
  const [memberStats, setMemberStats] = useState({
    total: 0,
    active: 0,
    expired: 0,
    newThisMonth: 0
  });
  const [revenueData, setRevenueData] = useState({
    total: 0,
    monthly: 0,
    change: 0
  });
  const [planDistribution, setPlanDistribution] = useState<PlanDistribution[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);

  const [chartData, setChartData] = useState<ChartData>({
    revenueTrend: null,
    memberGrowth: null,
    planDistribution: null,
    dailyActivity: null
  });

  // Format time ago
  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  // Get plan name by ID
  const getPlanName = (planId: string, plansData?: Plan[]) => {
    // Use passed plans data or fall back to state
    const plansToUse = plansData || plans;
    
    // If plans data is loaded, try to find the plan
    if (plansToUse && plansToUse.length > 0) {
      const plan = plansToUse.find(p => p.id === planId);
      if (plan) {
        return plan.name;
      }
    }
    
    // Fallback plan names for common scenarios
    const fallbackPlans: Record<string, string> = {
      'demo': 'Demo Plan',
      'monthly': 'Monthly Plan',
      'quarterly': 'Quarterly Plan',
      'yearly': 'Yearly Plan',
      'annual': 'Yearly Plan'
    };
    
    // Check if planId matches any fallback keys
    const fallbackKey = Object.keys(fallbackPlans).find(key => 
      planId.toLowerCase().includes(key.toLowerCase())
    );
    
    if (fallbackKey) {
      return fallbackPlans[fallbackKey];
    }
    
    // If no match found, return a formatted version of the planId
    if (planId.length > 20) {
      return `Plan ${planId.substring(0, 8)}...`;
    }
    
    return planId;
  };

  // Calculate member statistics
  const calculateMemberStats = (members: Member[]) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const total = members.length;
    const active = members.filter(m => m.status === 'active').length;
    const expired = members.filter(m => {
      const expiryDate = new Date(m.expiry_date);
      return expiryDate < now;
    }).length;
    const newThisMonth = members.filter(m => {
      const startDate = new Date(m.start_date);
      return startDate.getMonth() === currentMonth && startDate.getFullYear() === currentYear;
    }).length;

    return { total, active, expired, newThisMonth };
  };

  // Calculate revenue statistics
  const calculateRevenueStats = (payments: Payment[]) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const lastMonth = new Date(currentYear, currentMonth - 1, 1);

    const total = payments.reduce((sum, p) => sum + p.amount, 0);
    const monthly = payments.filter(p => {
      const paymentDate = new Date(p.payment_date);
      return paymentDate.getMonth() === currentMonth && paymentDate.getFullYear() === currentYear;
    }).reduce((sum, p) => sum + p.amount, 0);
    
    const lastMonthRevenue = payments.filter(p => {
      const paymentDate = new Date(p.payment_date);
      return paymentDate.getMonth() === lastMonth.getMonth() && paymentDate.getFullYear() === lastMonth.getFullYear();
    }).reduce((sum, p) => sum + p.amount, 0);

    const change = lastMonthRevenue > 0 ? ((monthly - lastMonthRevenue) / lastMonthRevenue) * 100 : 0;

    return { total, monthly, change };
  };

  // Calculate plan distribution
  const calculatePlanDistribution = (members: Member[], plans: Plan[]) => {
    const planCounts = new Map<string, number>();
    
    members.forEach(member => {
      const planName = getPlanName(member.membership_plan, plans);
      planCounts.set(planName, (planCounts.get(planName) || 0) + 1);
    });

    const total = members.length;
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];
    
    const distribution: PlanDistribution[] = Array.from(planCounts.entries()).map(([plan, count], index) => ({
      plan,
      count,
      color: colors[index % colors.length],
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    }));

    return distribution.sort((a, b) => b.count - a.count);
  };



  // Generate chart data
  const generateChartData = (members: Member[], payments: Payment[], plans: Plan[]) => {
    // Revenue Trend (Last 6 months)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const revenueTrendData: number[] = [];
    
    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const monthPayments = payments.filter((p: Payment) => {
        const paymentDate = new Date(p.payment_date);
        return paymentDate.getMonth() === monthIndex && paymentDate.getFullYear() === new Date().getFullYear();
      });
      const monthRevenue = monthPayments.reduce((sum: number, p: Payment) => sum + p.amount, 0);
      revenueTrendData.push(monthRevenue);
    }

    // Member Growth (Last 6 months)
    const memberGrowthData: number[] = [];
    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const monthMembers = members.filter((m: Member) => {
        const memberDate = new Date(m.start_date);
        return memberDate.getMonth() === monthIndex && memberDate.getFullYear() === new Date().getFullYear();
      });
      memberGrowthData.push(monthMembers.length);
    }

    // Membership Plan Distribution
    const planDistribution = calculatePlanDistribution(members, plans);
    const planData = {
      labels: planDistribution.map(p => p.plan),
      datasets: [{
        data: planDistribution.map(p => p.count),
        backgroundColor: planDistribution.map(p => p.color),
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    };

    // Daily Activity (Last 7 days)
    const dailyActivityData: number[] = [];
    const dailyLabels: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      dailyLabels.push(dayName);
      
      const dayMembers = members.filter((m: Member) => {
        const memberDate = new Date(m.start_date);
        return memberDate.toDateString() === date.toDateString();
      }).length;
      
      const dayPayments = payments.filter((p: Payment) => {
        const paymentDate = new Date(p.payment_date);
        return paymentDate.toDateString() === date.toDateString();
      }).length;
      
      dailyActivityData.push(dayMembers + dayPayments);
    }

    return {
      revenueTrend: {
        labels: months.slice(currentMonth - 5, currentMonth + 1),
        datasets: [{
          label: 'Revenue',
          data: revenueTrendData,
          borderColor: '#3B82F6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      memberGrowth: {
        labels: months.slice(currentMonth - 5, currentMonth + 1),
        datasets: [{
          label: 'New Members',
          data: memberGrowthData,
          backgroundColor: '#10B981',
          borderColor: '#10B981',
          borderWidth: 1
        }]
      },
      planDistribution: planData,
      dailyActivity: {
        labels: dailyLabels,
        datasets: [{
          label: 'Daily Activity',
          data: dailyActivityData,
          backgroundColor: '#F59E0B',
          borderColor: '#F59E0B',
          borderWidth: 1
        }]
      }
    };
  };

  // Load recent activity
  const loadRecentActivity = (members: Member[], payments: Payment[], plansData?: Plan[]) => {
    const activities: RecentActivity[] = [
      ...members.slice(-5).map((member: Member, index: number) => {
        const planName = getPlanName(member.membership_plan, plansData);
        console.log(`Recent Activity - ${member.first_name} ${member.last_name}: ${member.membership_plan} → ${planName}`);
        return {
          id: `member-${member.id}-${index}`,
          type: 'member' as const,
          name: `${member.first_name} ${member.last_name}`,
          description: `Joined ${planName} plan (ID: ${member.member_id || 'N/A'})`,
          date: member.start_date
        };
      }),
      ...payments.slice(-5).map((payment: Payment, index: number) => {
        const member = members.find((m: Member) => m.id === payment.member_id);
        return {
          id: `payment-${payment.id}-${index}`,
          type: 'payment' as const,
          name: member ? `${member.first_name} ${member.last_name}` : 'Unknown Member',
          description: `Payment of ₹${payment.amount} via ${payment.method}`,
          date: payment.payment_date
        };
      })
    ];

    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setRecentActivity(activities.slice(0, 10));
  };

  // Load all data
  const loadData = async () => {
    try {
      setLoading(true);
      const supabaseService = getSupabaseService(gymId);
      const [membersResult, paymentsData, plansData] = await Promise.all([
        supabaseService.getMembers(),
        supabaseService.getPayments(),
        supabaseService.getPlans()
      ]);

      // Extract the data array from the members result
      const membersData = membersResult.data || [];

      setMembers(membersData);
      setPayments(paymentsData);
      setPlans(plansData);

      // Calculate statistics after all data is loaded
      setMemberStats(calculateMemberStats(membersData));
      setRevenueData(calculateRevenueStats(paymentsData));
      setPlanDistribution(calculatePlanDistribution(membersData, plansData));

      // Generate charts
      setChartData(generateChartData(membersData, paymentsData, plansData));

      // Load recent activity after plans data is set in state
      loadRecentActivity(membersData, paymentsData, plansData);

    } catch (error) {
      console.error('Error loading reports data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Refresh data
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, [gymId]);

  const downloadExcel = () => {
    setIsGeneratingExcel(true);
    try {
      // Use actual data from state instead of empty arrays
      const workbook = XLSX.utils.book_new();

      // Financial Summary sheet with enhanced formatting
      const summaryData = [
        ['Gym Financial Reports Summary', '', '', ''],
        ['Generated on', new Date().toLocaleString(), '', ''],
        ['', '', '', ''],
        ['Revenue Summary', '', '', ''],
        ['Metric', 'Value', 'Change', 'Notes'],
        ['Total Revenue', revenueData.total.toString(), `${revenueData.change}%`, 'All-time total'],
        ['Monthly Revenue', revenueData.monthly.toString(), 'Current Month', 'This month only'],
        ['Average Payment', payments.length > 0 ? (revenueData.total / payments.length).toFixed(2) : '0', 'Per Transaction', 'Total divided by payments'],
        ['Total Payments', payments.length.toString(), 'Count', 'Number of transactions'],
        ['', '', '', ''],
        ['Revenue by Membership Plan', '', '', ''],
        ['Plan', 'Revenue', 'Percentage', 'Member Count'],
        ...planDistribution.map(plan => {
          const planRevenue = payments
            .filter(p => {
              const member = members.find(m => m.id === p.member_id);
              return member && getPlanName(member.membership_plan, plans) === plan.plan;
            })
            .reduce((sum, p) => sum + p.amount, 0);
          const percentage = revenueData.total > 0 ? ((planRevenue / revenueData.total) * 100).toFixed(1) : '0';
          const memberCount = members.filter(m => getPlanName(m.membership_plan, plans) === plan.plan).length;
          return [plan.plan, planRevenue.toString(), `${percentage}%`, memberCount.toString()];
        }),
        ['', '', '', ''],
        ['Revenue by Payment Method', '', '', ''],
        ['Method', 'Revenue', 'Percentage', 'Transaction Count'],
        ...Object.entries({
          cash: 'Cash',
          card: 'Card',
          upi: 'UPI',
          bank_transfer: 'Bank Transfer'
        }).map(([method, methodName]) => {
          const methodPayments = payments.filter(p => p.method === method);
          const methodRevenue = methodPayments.reduce((sum, p) => sum + p.amount, 0);
          const percentage = revenueData.total > 0 ? ((methodRevenue / revenueData.total) * 100).toFixed(1) : '0';
          return [methodName, methodRevenue.toString(), `${percentage}%`, methodPayments.length.toString()];
        })
      ];

      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
      
      // Add styling to summary sheet
      summarySheet['!cols'] = [
        { width: 25 },
        { width: 20 },
        { width: 15 },
        { width: 30 }
      ];
      
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Financial Summary');

      // Monthly Revenue Trend sheet with chart data
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const currentMonth = new Date().getMonth();
      const monthlyData = [
        ['Month', 'Revenue', 'Payment Count', 'Average Payment', 'Growth Rate', 'Cumulative Revenue']
      ];
      
      let cumulativeRevenue = 0;
      for (let i = 5; i >= 0; i--) {
        const monthIndex = (currentMonth - i + 12) % 12;
        const monthPayments = payments.filter(p => {
          const paymentDate = new Date(p.payment_date);
          return paymentDate.getMonth() === monthIndex && paymentDate.getFullYear() === new Date().getFullYear();
        });
        const monthRevenue = monthPayments.reduce((sum, p) => sum + p.amount, 0);
        const paymentCount = monthPayments.length;
        const averagePayment = paymentCount > 0 ? (monthRevenue / paymentCount).toFixed(2) : '0';
        cumulativeRevenue += monthRevenue;
        
        // Calculate growth rate (simple month-over-month)
        const growthRate = i === 5 ? 'N/A' : '0%'; // Placeholder for growth calculation
        
        monthlyData.push([
          months[monthIndex],
          monthRevenue.toString(),
          paymentCount.toString(),
          averagePayment,
          growthRate,
          cumulativeRevenue.toString()
        ]);
      }

      const monthlySheet = XLSX.utils.aoa_to_sheet(monthlyData);
      monthlySheet['!cols'] = [
        { width: 15 },
        { width: 15 },
        { width: 15 },
        { width: 15 },
        { width: 15 },
        { width: 20 }
      ];

      // Add chart to monthly revenue sheet
      const revenueChart = {
        type: 'line',
        title: 'Monthly Revenue Trend',
        series: [
          {
            name: 'Revenue',
            categories: 'Monthly Revenue!$A$2:$A$7',
            values: 'Monthly Revenue!$B$2:$B$7'
          }
        ],
        plotarea: {
          valAx: {
            title: { text: 'Revenue (₹)' },
            formatCode: '₹#,##0'
          },
          catAx: {
            title: { text: 'Month' }
          }
        }
      };

      monthlySheet['!charts'] = [revenueChart];
      XLSX.utils.book_append_sheet(workbook, monthlySheet, 'Monthly Revenue');

      // Plan Distribution sheet with pie chart
      const planData = [
        ['Plan', 'Member Count', 'Revenue', 'Percentage'],
        ...planDistribution.map(plan => {
          const planRevenue = payments
            .filter(p => {
              const member = members.find(m => m.id === p.member_id);
              return member && getPlanName(member.membership_plan, plans) === plan.plan;
            })
            .reduce((sum, p) => sum + p.amount, 0);
          const percentage = ((planRevenue / revenueData.total) * 100).toFixed(1);
          return [plan.plan, plan.count.toString(), planRevenue.toString(), `${percentage}%`];
        })
      ];

      const planSheet = XLSX.utils.aoa_to_sheet(planData);
      planSheet['!cols'] = [
        { width: 20 },
        { width: 15 },
        { width: 15 },
        { width: 15 }
      ];

      // Add pie chart to plan distribution sheet
      const planChart = {
        type: 'pie',
        title: 'Membership Plan Distribution',
        series: [
          {
            name: 'Members',
            categories: 'Plan Distribution!$A$2:$A$5',
            values: 'Plan Distribution!$B$2:$B$5'
          }
        ]
      };

      planSheet['!charts'] = [planChart];
      XLSX.utils.book_append_sheet(workbook, planSheet, 'Plan Distribution');

      // Payment Methods sheet with bar chart
      const paymentMethodData = [
        ['Method', 'Revenue', 'Transaction Count', 'Percentage'],
        ...Object.entries({
          cash: 'Cash',
          card: 'Card',
          upi: 'UPI',
          bank_transfer: 'Bank Transfer'
        }).map(([method, methodName]) => {
          const methodPayments = payments.filter(p => p.method === method);
          const methodRevenue = methodPayments.reduce((sum, p) => sum + p.amount, 0);
          const percentage = ((methodRevenue / revenueData.total) * 100).toFixed(1);
          return [methodName, methodRevenue.toString(), methodPayments.length.toString(), `${percentage}%`];
        })
      ];

      const paymentMethodSheet = XLSX.utils.aoa_to_sheet(paymentMethodData);
      paymentMethodSheet['!cols'] = [
        { width: 20 },
        { width: 15 },
        { width: 20 },
        { width: 15 }
      ];

      // Add bar chart to payment methods sheet
      const paymentChart = {
        type: 'bar',
        title: 'Revenue by Payment Method',
        series: [
          {
            name: 'Revenue',
            categories: 'Payment Methods!$A$2:$A$5',
            values: 'Payment Methods!$B$2:$B$5'
          }
        ],
        plotarea: {
          valAx: {
            title: { text: 'Revenue (₹)' },
            formatCode: '₹#,##0'
          },
          catAx: {
            title: { text: 'Payment Method' }
          }
        }
      };

      paymentMethodSheet['!charts'] = [paymentChart];
      XLSX.utils.book_append_sheet(workbook, paymentMethodSheet, 'Payment Methods');

      // Recent Payments sheet with enhanced data
      const paymentsData = [
        ['Date', 'Member Name', 'Amount', 'Payment Method', 'Description', 'Status', 'Plan Type', 'Transaction ID']
      ];
      
      const recentPayments = payments
        .sort((a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime())
        .slice(0, 100); // Last 100 payments
      
      recentPayments.forEach(payment => {
        const member = members.find(m => m.id === payment.member_id);
        if (member) {
          paymentsData.push([
            payment.payment_date,
            `${member.first_name} ${member.last_name}`,
            payment.amount.toString(),
            payment.method.replace('_', ' ').charAt(0).toUpperCase() + payment.method.replace('_', ' ').slice(1),
            payment.description || '',
            payment.status,
            getPlanName(member.membership_plan, plans) || 'N/A',
            payment.id
          ]);
        }
      });

      const paymentsSheet = XLSX.utils.aoa_to_sheet(paymentsData);
      paymentsSheet['!cols'] = [
        { width: 15 },
        { width: 25 },
        { width: 15 },
        { width: 20 },
        { width: 30 },
        { width: 15 },
        { width: 15 },
        { width: 25 }
      ];
      XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'Recent Payments');

      // Save the file
      const fileName = `gym-financial-reports-${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(workbook, fileName);
    } catch (error) {
      console.error('Error generating Excel file:', error);
      alert('Error generating Excel file. Please try again.');
    } finally {
      setIsGeneratingExcel(false);
    }
  };

  return (
    <DashboardLayout>
      <div id="reports-content" className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white truncate">Reports & Analytics</h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-400 truncate">
              View detailed insights about your gym performance
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full lg:w-auto">
            <select
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-xs sm:text-sm min-h-[44px]"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
            >
              <option value="week" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Last Week</option>
              <option value="month" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Last Month</option>
              <option value="quarter" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Last Quarter</option>
              <option value="year" className="bg-white dark:bg-gray-700 text-gray-900 dark:text-white">Last Year</option>
            </select>
            <div className="flex gap-2">
              <Link
                href="/members"
                className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors flex-1 sm:flex-none"
              >
                <span className="truncate">View Members</span>
              </Link>
              <Link
                href="/payments"
                className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors flex-1 sm:flex-none"
              >
                <span className="truncate">View Payments</span>
              </Link>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing || loading}
                className="inline-flex items-center justify-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors"
              >
                {isRefreshing ? (
                  <ArrowTrendingUpIcon className="h-5 w-5 animate-spin" />
                ) : (
                  <ArrowTrendingUpIcon className="h-5 w-5" />
                )}
              </button>
              <button
                onClick={downloadExcel}
                disabled={isGeneratingExcel || loading}
                className="inline-flex items-center justify-center px-3 py-2 border border-green-300 dark:border-green-600 rounded-md shadow-sm text-xs sm:text-sm font-medium text-green-700 dark:text-green-300 bg-white dark:bg-gray-700 hover:bg-green-50 dark:hover:bg-green-900/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 min-h-[44px] transition-colors"
              >
                <DocumentArrowDownIcon className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0" />
                <span className="truncate">{isGeneratingExcel ? 'Generating...' : 'Download Excel'}</span>
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Loading reports data...</p>
          </div>
        ) : (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                        <span className="text-white text-sm font-medium">₹</span>
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-900 dark:text-white truncate">Total Revenue</dt>
                        <dd className="text-lg font-medium text-gray-900 dark:text-white">₹{revenueData.total.toLocaleString()}</dd>
                        <dd className="text-sm text-green-600 dark:text-green-400">+{revenueData.change.toFixed(1)}% from last month</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                        <span className="text-white text-sm font-medium">👥</span>
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-900 dark:text-white truncate">Total Members</dt>
                        <dd className="text-lg font-medium text-gray-900 dark:text-white">{memberStats.total}</dd>
                        <dd className="text-sm text-green-600 dark:text-green-400">+{memberStats.newThisMonth} new this month</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                        <span className="text-white text-sm font-medium">📊</span>
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-900 dark:text-white truncate">Active Members</dt>
                        <dd className="text-lg font-medium text-gray-900 dark:text-white">{memberStats.active}</dd>
                        <dd className="text-sm text-green-600 dark:text-green-400">{memberStats.total > 0 ? Math.round((memberStats.active / memberStats.total) * 100) : 0}% of total</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                        <span className="text-white text-sm font-medium">💰</span>
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-900 dark:text-white truncate">Monthly Revenue</dt>
                        <dd className="text-lg font-medium text-gray-900 dark:text-white">₹{revenueData.monthly.toLocaleString()}</dd>
                        <dd className="text-sm text-green-600 dark:text-green-400">This month's total</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Membership Plan Distribution */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Membership Plan Distribution</h3>
                <div className="space-y-4">
                  {planDistribution.length > 0 ? (
                    planDistribution.map((plan) => (
                      <div key={plan.plan} className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="w-3 h-3 rounded-full mr-3" style={{ backgroundColor: plan.color }}></div>
                          <span className="text-sm font-medium text-gray-900 dark:text-white">{plan.plan}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-24 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                            <div
                              className="h-2 rounded-full"
                              style={{ width: `${plan.percentage}%`, backgroundColor: plan.color }}
                            ></div>
                          </div>
                          <span className="text-sm text-gray-900 dark:text-white w-12 text-right">
                            {plan.count} ({plan.percentage}%)
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-sm text-gray-600 dark:text-gray-400">No plan distribution data available</p>
                    </div>
                  )}
                </div>
              </div>


            </div>

            {/* Recent Activity */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Recent Activity</h3>
              <div className="space-y-4">
                {recentActivity.length > 0 ? (
                  recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className={`w-2 h-2 rounded-full ${
                      activity.type === 'member' ? 'bg-green-500' :
                      activity.type === 'payment' ? 'bg-blue-500' :
                      activity.type === 'renewal' ? 'bg-purple-500' :
                        activity.type === 'expiry' ? 'bg-red-500' : 'bg-gray-500'
                    }`}></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{activity.description}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-sm text-gray-600 dark:text-gray-400">{activity.name}</p>
                        </div>
                      </div>
                      <span className="text-sm text-gray-500 dark:text-gray-400">{formatTimeAgo(activity.date)}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="text-gray-400 dark:text-gray-500 mb-2">📊</div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">No recent activity</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Start adding members and payments to see activity here</p>
                  </div>
                )}
              </div>
              {recentActivity.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <Link
                    href="/members"
                    className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300"
                  >
                    View all members →
                  </Link>
                </div>
              )}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue Trend Chart */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Revenue Trend (Last 6 Months)</h3>
                <div className="h-64">
                  {chartData.revenueTrend ? (
                    <Line
                      data={chartData.revenueTrend}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            display: false,
                          },
                        },
                        scales: {
                          y: {
                            beginAtZero: true,
                            ticks: {
                              callback: function(value) {
                                return '₹' + value;
                              }
                            }
                          }
                        }
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="text-gray-400 mb-2">📊</div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">No revenue data available</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Member Growth Chart */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Member Growth (Last 6 Months)</h3>
                <div className="h-64">
                  {chartData.memberGrowth ? (
                    <Bar
                      data={chartData.memberGrowth}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            display: false,
                          },
                        },
                        scales: {
                          y: {
                            beginAtZero: true,
                            ticks: {
                              stepSize: 1
                            }
                          }
                        }
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="text-gray-400 mb-2">📊</div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">No member data available</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Plan Distribution Chart */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Membership Plan Distribution</h3>
                <div className="h-64">
                  {chartData.planDistribution ? (
                    <Doughnut
                      data={chartData.planDistribution}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            position: 'bottom',
                          },
                        },
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="text-gray-400 mb-2">📊</div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">No plan data available</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Activity Chart */}
              <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Daily Activity (Last 7 Days)</h3>
                <div className="h-64">
                  {chartData.dailyActivity ? (
                    <Bar
                      data={chartData.dailyActivity}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: {
                            display: false,
                          },
                        },
                        scales: {
                          y: {
                            beginAtZero: true,
                            ticks: {
                              stepSize: 1
                            }
                          }
                        }
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="text-gray-400 mb-2">📊</div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">No activity data available</p>
                      </div>
                    </div>
                  )}
                  </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
} 