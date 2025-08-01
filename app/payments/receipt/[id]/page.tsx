'use client';

import { useState, useEffect, memo } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import { ArrowLeftIcon, PrinterIcon, ArrowDownTrayIcon, DocumentArrowDownIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { getSupabaseService } from '@/lib/supabase-service';
import { Database } from '@/lib/supabase';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

type Payment = Database['public']['Tables']['payments']['Row'];
type Member = Database['public']['Tables']['members']['Row'];

const TEMP_GYM_ID = 'temp-gym-id';

const supabaseService = getSupabaseService(TEMP_GYM_ID);

const PaymentReceiptPage = memo(({ params }: { params: Promise<{ id: string }> }) => {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  PaymentReceiptPage.displayName = 'PaymentReceiptPage';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const loadPaymentData = async () => {
      try {
        setError(null);
        const { id } = await params;
        
        // Use optimized methods to fetch single records
        const paymentData = await supabaseService.getPaymentById(id);
        
        if (paymentData) {
          setPayment(paymentData);
          const memberData = await supabaseService.getMemberById(paymentData.member_id);
          if (memberData) {
            setMember(memberData);
          } else {
            setError('Member not found');
          }
        } else {
          setError('Payment not found');
        }
      } catch (error) {
        console.error('Error loading payment:', error);
        setError('Failed to load payment data');
      } finally {
        setLoading(false);
      }
    };

    if (mounted) {
      loadPaymentData();
    }
  }, [mounted, params]);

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
      day: 'numeric'
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Create a PDF receipt for download
    if (payment && member) {
      // Create HTML content for PDF
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Payment Receipt - ${payment.id}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #000; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 30px; }
            .gym-name { font-size: 28px; font-weight: bold; color: #000; margin: 0; }
            .gym-subtitle { font-size: 16px; color: #000; margin: 5px 0; }
            .receipt-title { font-size: 24px; font-weight: bold; color: #000; margin: 20px 0; }
            .receipt-info { font-size: 14px; color: #000; margin: 5px 0; }
            .section { margin: 30px 0; }
            .section-title { font-size: 18px; font-weight: bold; color: #000; margin-bottom: 15px; border-bottom: 1px solid #000; padding-bottom: 5px; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #000; display: inline-block; width: 150px; }
            .value { color: #000; }
            .total-section { border-top: 2px solid #000; padding-top: 20px; margin-top: 30px; }
            .total-amount { font-size: 20px; font-weight: bold; color: #000; }
            .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #000; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="gym-name">GYM PRO</h1>
            <p class="gym-subtitle">Fitness & Wellness Center</p>
            <p class="gym-subtitle">123 Fitness Street, City, State - 123456</p>
            <p class="gym-subtitle">Phone: +91 98765 43210</p>
          </div>
          
          <div style="text-align: right;">
            <h2 class="receipt-title">PAYMENT RECEIPT</h2>
            <p class="receipt-info"><strong>Receipt #:</strong> ${payment.id}</p>
            <p class="receipt-info"><strong>Date:</strong> ${formatDate(payment.payment_date)}</p>
            <p class="receipt-info"><strong>Time:</strong> ${new Date().toLocaleTimeString()}</p>
          </div>
          
          <div class="section">
            <h3 class="section-title">Member Details</h3>
            <div class="detail-row">
              <span class="label">Name:</span>
              <span class="value">${member.first_name} ${member.last_name}</span>
            </div>
            <div class="detail-row">
              <span class="label">Email:</span>
              <span class="value">${member.email}</span>
            </div>
            <div class="detail-row">
              <span class="label">Phone:</span>
              <span class="value">${member.phone}</span>
            </div>
            <div class="detail-row">
              <span class="label">Membership Plan:</span>
              <span class="value">${member.membership_plan}</span>
            </div>
          </div>
          
          <div class="section">
            <h3 class="section-title">Payment Details</h3>
            <div class="detail-row">
              <span class="label">Amount:</span>
              <span class="value">${formatCurrency(payment.amount)}</span>
            </div>
            <div class="detail-row">
              <span class="label">Payment Method:</span>
              <span class="value">${payment.method.toUpperCase()}</span>
            </div>
            <div class="detail-row">
              <span class="label">Status:</span>
              <span class="value">${payment.status.toUpperCase()}</span>
            </div>
            <div class="detail-row">
              <span class="label">Description:</span>
              <span class="value">${payment.description}</span>
            </div>
          </div>
          
          <div class="total-section">
            <div style="text-align: right;">
              <p class="total-amount">Total Amount: ${formatCurrency(payment.amount)}</p>
            </div>
          </div>
          
          <div class="footer">
            <p>Thank you for your payment!</p>
            <p>For any queries, please contact us.</p>
            <p>This is a computer generated receipt.</p>
          </div>
        </body>
        </html>
      `;

      // Create blob and download
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${payment.id}.html`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const handleDownloadPDF = async () => {
    if (payment && member) {
      let button: HTMLButtonElement | null = null;
      let originalText: string | null = null;
      
      try {
        // Show loading state for PDF generation
        button = document.activeElement as HTMLButtonElement;
        originalText = button?.innerHTML;
        if (button) {
          button.disabled = true;
          button.innerHTML = '<div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mx-auto"></div>';
        }

        // Create a temporary div for the receipt content
        const receiptDiv = document.createElement('div');
        receiptDiv.style.position = 'absolute';
        receiptDiv.style.left = '-9999px';
        receiptDiv.style.top = '0';
        receiptDiv.style.width = '800px';
        receiptDiv.style.padding = '40px';
        receiptDiv.style.backgroundColor = 'white';
        receiptDiv.style.fontFamily = 'Arial, sans-serif';
        receiptDiv.style.color = '#000';
        receiptDiv.innerHTML = `
          <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 30px;">
            <h1 style="font-size: 28px; font-weight: bold; color: #000; margin: 0;">GYM PRO</h1>
            <p style="font-size: 16px; color: #000; margin: 5px 0;">Fitness & Wellness Center</p>
            <p style="font-size: 16px; color: #000; margin: 5px 0;">123 Fitness Street, City, State - 123456</p>
            <p style="font-size: 16px; color: #000; margin: 5px 0;">Phone: +91 98765 43210</p>
          </div>
          
          <div style="text-align: right; margin-bottom: 30px;">
            <h2 style="font-size: 24px; font-weight: bold; color: #000; margin: 20px 0;">PAYMENT RECEIPT</h2>
            <p style="font-size: 14px; color: #000; margin: 5px 0;"><strong>Receipt #:</strong> ${payment.id}</p>
            <p style="font-size: 14px; color: #000; margin: 5px 0;"><strong>Date:</strong> ${formatDate(payment.payment_date)}</p>
            <p style="font-size: 14px; color: #000; margin: 5px 0;"><strong>Time:</strong> ${new Date().toLocaleTimeString()}</p>
          </div>
          
          <div style="margin: 30px 0;">
            <h3 style="font-size: 18px; font-weight: bold; color: #000; margin-bottom: 15px; border-bottom: 1px solid #000; padding-bottom: 5px;">Member Details</h3>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Name:</span>
              <span style="color: #000;">${member.first_name} ${member.last_name}</span>
            </div>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Email:</span>
              <span style="color: #000;">${member.email}</span>
            </div>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Phone:</span>
              <span style="color: #000;">${member.phone}</span>
            </div>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Membership Plan:</span>
              <span style="color: #000;">${member.membership_plan}</span>
            </div>
          </div>
          
          <div style="margin: 30px 0;">
            <h3 style="font-size: 18px; font-weight: bold; color: #000; margin-bottom: 15px; border-bottom: 1px solid #000; padding-bottom: 5px;">Payment Details</h3>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Amount:</span>
              <span style="color: #000;">${formatCurrency(payment.amount)}</span>
            </div>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Payment Method:</span>
              <span style="color: #000;">${payment.method.toUpperCase()}</span>
            </div>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Status:</span>
              <span style="color: #000;">${payment.status.toUpperCase()}</span>
            </div>
            <div style="margin: 10px 0;">
              <span style="font-weight: bold; color: #000; display: inline-block; width: 150px;">Description:</span>
              <span style="color: #000;">${payment.description}</span>
            </div>
          </div>
          
          <div style="border-top: 2px solid #000; padding-top: 20px; margin-top: 30px;">
            <div style="text-align: right;">
              <p style="font-size: 20px; font-weight: bold; color: #000;">Total Amount: ${formatCurrency(payment.amount)}</p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 40px; font-size: 12px; color: #000;">
            <p>Thank you for your payment!</p>
            <p>For any queries, please contact us.</p>
            <p>This is a computer generated receipt.</p>
          </div>
        `;

        document.body.appendChild(receiptDiv);

        // Convert to canvas
        const canvas = await html2canvas(receiptDiv, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff'
        });

        // Remove the temporary div
        document.body.removeChild(receiptDiv);

        // Convert canvas to PDF
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgWidth = 210;
        const pageHeight = 295;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;

        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }

        // Download the PDF
        pdf.save(`receipt-${payment.id}.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Error generating PDF. Please try again.');
      } finally {
        // Restore button state
        if (button && originalText) {
          button.disabled = false;
          button.innerHTML = originalText;
        }
      }
    }
  };

  if (!mounted) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <span className="ml-2 text-gray-600">Loading...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <span className="ml-2 text-gray-600">Loading receipt...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="text-center py-10">
          <h2 className="text-xl font-semibold text-gray-900">Error Loading Receipt</h2>
          <p className="mt-2 text-sm text-gray-500">
            {error}
          </p>
          <Link
            href="/payments"
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Back to Payments
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  if (!payment || !member) {
    return (
      <DashboardLayout>
        <div className="text-center py-10">
          <h2 className="text-xl font-semibold text-gray-900">Receipt Not Found</h2>
          <p className="mt-2 text-sm text-gray-500">
            The payment receipt could not be found.
          </p>
          <Link
            href="/payments"
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Back to Payments
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex items-center space-x-3 sm:space-x-4">
            <Link
              href="/payments"
              className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-700 min-h-[44px] px-2 py-1 rounded-md hover:bg-gray-100 transition-colors"
            >
              <ArrowLeftIcon className="h-5 w-5 sm:h-4 sm:w-4 mr-1" />
              <span className="hidden sm:inline">Back to Payments</span>
              <span className="sm:hidden">Back</span>
            </Link>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 truncate">Payment Receipt</h1>
              <p className="mt-1 text-xs sm:text-sm text-gray-500 truncate">Receipt #{payment.id}</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
            <button
              onClick={handlePrint}
              className="flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-3 sm:px-3 sm:py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors"
            >
              <PrinterIcon className="h-5 w-5 sm:h-4 sm:w-4 sm:mr-2" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-3 sm:px-3 sm:py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors"
            >
              <DocumentArrowDownIcon className="h-5 w-5 sm:h-4 sm:w-4 sm:mr-2" />
              <span className="hidden sm:inline">PDF</span>
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 sm:flex-none inline-flex items-center justify-center px-4 py-3 sm:px-3 sm:py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 min-h-[44px] transition-colors"
            >
              <ArrowDownTrayIcon className="h-5 w-5 sm:h-4 sm:w-4 sm:mr-2" />
              <span className="hidden sm:inline">HTML</span>
            </button>
          </div>
        </div>

        {/* Receipt */}
        <div className="bg-white shadow rounded-lg p-4 sm:p-6 print:shadow-none">
          <div className="border-b border-gray-200 pb-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start space-y-4 sm:space-y-0">
              <div className="space-y-1 sm:space-y-2">
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-black leading-tight">GYM PRO</h2>
                <p className="text-xs sm:text-sm lg:text-base text-black leading-relaxed">Fitness & Wellness Center</p>
                <p className="text-xs sm:text-sm lg:text-base text-black leading-relaxed">123 Fitness Street, City, State - 123456</p>
                <p className="text-xs sm:text-sm lg:text-base text-black leading-relaxed">Phone: +91 98765 43210</p>
              </div>
              <div className="text-left sm:text-right space-y-1 sm:space-y-2">
                <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-black leading-tight">PAYMENT RECEIPT</h3>
                <p className="text-xs sm:text-sm lg:text-base text-black leading-relaxed">Receipt #: {payment.id}</p>
                <p className="text-xs sm:text-sm lg:text-base text-black leading-relaxed">Date: {formatDate(payment.payment_date)}</p>
                <p className="text-xs sm:text-sm lg:text-base text-black leading-relaxed">Time: {new Date().toLocaleTimeString()}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="space-y-4">
              <h4 className="text-sm sm:text-base lg:text-lg font-semibold text-black pb-2 border-b border-gray-200">Member Details</h4>
              <div className="space-y-3 sm:space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Name:</span>
                  <span className="text-black text-xs sm:text-sm lg:text-base font-medium">{member.first_name} {member.last_name}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Email:</span>
                  <span className="text-black text-xs sm:text-sm lg:text-base break-all">{member.email}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Phone:</span>
                  <span className="text-black text-xs sm:text-sm lg:text-base">{member.phone}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Membership Plan:</span>
                  <span className="text-black text-xs sm:text-sm lg:text-base">{member.membership_plan}</span>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="text-sm sm:text-base lg:text-lg font-semibold text-black pb-2 border-b border-gray-200">Payment Details</h4>
              <div className="space-y-3 sm:space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Amount:</span>
                  <span className="text-black text-xs sm:text-sm lg:text-base font-semibold">{formatCurrency(payment.amount)}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Payment Method:</span>
                  <span className="text-black text-xs sm:text-sm lg:text-base">{payment.method.toUpperCase()}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Status:</span>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    payment.status === 'completed' ? 'bg-green-100 text-green-800' :
                    payment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    payment.status === 'failed' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {payment.status.toUpperCase()}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-start space-y-1 sm:space-y-0">
                  <span className="font-medium text-black text-xs sm:text-sm lg:text-base min-w-[100px] sm:min-w-[120px]">Description:</span>
                  <span className="text-black text-xs sm:text-sm lg:text-base break-words">{payment.description}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-4">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
              <div className="space-y-1 text-center sm:text-left">
                <p className="text-xs sm:text-sm text-black">Thank you for your payment!</p>
                <p className="text-xs sm:text-sm text-black">For any queries, please contact us.</p>
              </div>
              <div className="text-center sm:text-right space-y-1">
                <p className="text-sm sm:text-base lg:text-lg font-semibold text-black">Total Amount</p>
                <p className="text-lg sm:text-xl lg:text-2xl font-bold text-indigo-600">{formatCurrency(payment.amount)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
});

export default PaymentReceiptPage; 