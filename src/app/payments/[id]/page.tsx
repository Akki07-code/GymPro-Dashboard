'use client';

import { useState, useEffect } from 'react';
import { getSupabaseService } from '@/lib/supabase-service';
import DashboardLayout from '@/components/DashboardLayout';
import { ArrowLeft, Download, Printer, CreditCard, Calendar, User, DollarSign, CheckCircle, Clock, XCircle } from 'lucide-react';
import Link from 'next/link';
import { Database } from '@/lib/supabase';

const TEMP_GYM_ID = 'temp-gym-id';

type Tables = Database['public']['Tables'];
type Payment = Tables['payments']['Row'];
type Member = Tables['members']['Row'];
type Plan = Tables['plans']['Row'];

const supabaseService = getSupabaseService(TEMP_GYM_ID);

interface PaymentDetailProps {
  params: Promise<{ id: string }>;
}

export default function PaymentDetailPage({ params }: PaymentDetailProps) {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPaymentDetail = async () => {
      try {
        const { id } = await params;
        
        // Get all payments and find the specific one
        const payments = await supabaseService.getPayments();
        const foundPayment = payments.find(p => p.id === id);
        
        if (!foundPayment) {
          setError('Payment not found');
          setLoading(false);
          return;
        }

        setPayment(foundPayment);

        // Get member details
        const membersResult = await supabaseService.getMembers();
        const members = membersResult.data || [];
        const foundMember = members.find(m => m.id === foundPayment.member_id);
        setMember(foundMember || null);

        // Get plan details if member exists
        if (foundMember) {
          const plans = await supabaseService.getPlans();
          const foundPlan = plans.find(p => p.id === foundMember.membership_plan);
          setPlan(foundPlan || null);
        }

      } catch (err) {
        console.error('Error loading payment detail:', err);
        setError('Failed to load payment details');
      } finally {
        setLoading(false);
      }
    };

    loadPaymentDetail();
  }, [params]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200';
      case 'pending':
        return 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200';
      case 'failed':
        return 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
    }
  };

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
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Create a PDF receipt using jsPDF
    const generatePDF = async () => {
      try {
        // Dynamic import to avoid SSR issues
        const jsPDF = (await import('jspdf')).default;
        
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        // Set font
        doc.setFont('helvetica');
        
        // Header
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('GYM PRO FITNESS', pageWidth / 2, 30, { align: 'center' });
        
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.text('Payment Receipt', pageWidth / 2, 45, { align: 'center' });
        
        // Gym Info
        doc.setFontSize(10);
        doc.text('Gym ID: GYM-2024-001', 20, 60);
        doc.text('Address: 123 Fitness Street, City, State', 20, 70);
        doc.text('Phone: +91 98765 43210', 20, 80);
        doc.text('Email: info@gympro.com', 20, 90);
        
        // Receipt Details
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Receipt Details', 20, 110);
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Receipt No: ${payment?.id}`, 20, 125);
        doc.text(`Date: ${payment ? formatDate(payment.payment_date) : ''}`, 20, 135);
        doc.text(`Status: ${payment?.status.toUpperCase()}`, 20, 145);
        
        // Member Details
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Member Details', 20, 165);
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Name: ${member ? `${member.first_name} ${member.last_name}` : 'N/A'}`, 20, 180);
        doc.text(`Member ID: ${member?.member_id || 'N/A'}`, 20, 190);
        doc.text(`Email: ${member?.email || 'N/A'}`, 20, 200);
        doc.text(`Phone: ${member?.phone || 'N/A'}`, 20, 210);
        
        // Payment Details
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Payment Details', 20, 230);
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Plan: ${plan?.name || 'N/A'}`, 20, 245);
        doc.text(`Payment Method: ${payment?.method.toUpperCase()}`, 20, 255);
        
        // Amount
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(`Amount: ${payment ? formatCurrency(payment.amount) : ''}`, 20, 275);
        
        // Description if available
        if (payment?.description) {
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          doc.text(`Description: ${payment.description}`, 20, 290);
        }
        
        // Footer
        doc.setFontSize(8);
        doc.text('Thank you for choosing GYM PRO FITNESS!', pageWidth / 2, pageHeight - 20, { align: 'center' });
        doc.text('This is a computer generated receipt.', pageWidth / 2, pageHeight - 15, { align: 'center' });
        
        // Save the PDF
        doc.save(`GYM-PRO-Receipt-${payment?.id}.pdf`);
        
      } catch (error) {
        console.error('Error generating PDF:', error);
        // Fallback to text download if PDF generation fails
        const receiptContent = `
GYM PRO FITNESS - Payment Receipt
================================

Gym ID: GYM-2024-001
Receipt No: ${payment?.id}
Date: ${payment ? formatDate(payment.payment_date) : ''}
Amount: ${payment ? formatCurrency(payment.amount) : ''}
Status: ${payment?.status}
Method: ${payment?.method}

Member: ${member ? `${member.first_name} ${member.last_name}` : 'N/A'}
Member ID: ${member?.member_id || 'N/A'}
Plan: ${plan?.name || 'N/A'}

Description: ${payment?.description || 'N/A'}

Thank you for choosing GYM PRO FITNESS!
        `;

        const blob = new Blob([receiptContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `GYM-PRO-Receipt-${payment?.id}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    };
    
    generatePDF();
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading payment details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !payment) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Payment Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error || 'The requested payment could not be found.'}</p>
            <Link
              href="/payments"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Payments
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
              href="/payments"
              className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Payments
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payment Details</h1>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Payment ID: {payment.id}
              </p>
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleDownload}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
            >
              <Printer className="h-4 w-4 mr-2" />
              Print
            </button>
          </div>
        </div>

        {/* Payment Information */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Payment Details Card */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Payment Information</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <DollarSign className="h-5 w-5 text-green-500" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Amount</span>
                </div>
                <span className="text-lg font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(payment.amount)}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-blue-500" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Payment Date</span>
                </div>
                <span className="text-sm text-gray-900 dark:text-white">
                  {formatDate(payment.payment_date)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <CreditCard className="h-5 w-5 text-purple-500" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Payment Method</span>
                </div>
                <span className="text-sm text-gray-900 dark:text-white capitalize">
                  {payment.method}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(payment.status)}
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Status</span>
                </div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(payment.status)}`}>
                  {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                </span>
              </div>

              {payment.description && (
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</span>
                  <p className="mt-1 text-sm text-gray-900 dark:text-white">{payment.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Member Information Card */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Member Information</h2>
            {member ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <User className="h-5 w-5 text-indigo-500" />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Member Name</span>
                  </div>
                  <span className="text-sm text-gray-900 dark:text-white">
                    {member.first_name} {member.last_name}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Member ID</span>
                  <span className="text-sm font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-gray-900 dark:text-white">
                    {member.member_id || 'N/A'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Email</span>
                  <span className="text-sm text-gray-900 dark:text-white">{member.email}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Phone</span>
                  <span className="text-sm text-gray-900 dark:text-white">{member.phone || 'N/A'}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Membership Plan</span>
                  <span className="text-sm text-gray-900 dark:text-white">{plan?.name || 'N/A'}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Plan Price</span>
                  <span className="text-sm text-gray-900 dark:text-white">
                    {plan ? formatCurrency(plan.price) : 'N/A'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">Member information not available</p>
              </div>
            )}
          </div>
        </div>

        {/* Payment Timeline */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Payment Timeline</h2>
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">Payment Created</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {formatDate(payment.created_at)}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  payment.status === 'completed' 
                    ? 'bg-green-100 dark:bg-green-900' 
                    : payment.status === 'pending'
                    ? 'bg-yellow-100 dark:bg-yellow-900'
                    : 'bg-red-100 dark:bg-red-900'
                }`}>
                  {getStatusIcon(payment.status)}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Payment {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {formatDate(payment.payment_date)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
} 