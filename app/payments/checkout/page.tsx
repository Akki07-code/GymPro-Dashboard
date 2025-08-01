'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  CreditCardIcon, 
  CheckIcon, 
  XMarkIcon,
  ArrowLeftIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

interface CheckoutData {
  memberId: string;
  memberName: string;
  planName: string;
  amount: number;
  currency: string;
  description: string;
  planId: string;
}

function PaymentCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checkoutData, setCheckoutData] = useState<CheckoutData | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>('cash');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string>('');

  const paymentMethods = [
    { id: 'cash', name: 'Cash', icon: '💵', description: 'Pay with cash at the gym' },
    { id: 'card', name: 'Card', icon: '💳', description: 'Credit or debit card' },
    { id: 'upi', name: 'UPI', icon: '📱', description: 'UPI payment' },
    { id: 'bank_transfer', name: 'Bank Transfer', icon: '🏦', description: 'Direct bank transfer' }
  ];

  useEffect(() => {
    loadCheckoutData();
  }, []);

  const loadCheckoutData = () => {
    try {
      // Get checkout data from URL params or localStorage
      const memberId = searchParams.get('memberId') || '';
      const memberName = searchParams.get('memberName') || '';
      const planName = searchParams.get('planName') || '';
      const planId = searchParams.get('planId') || '';
      const amount = parseFloat(searchParams.get('amount') || '0');
      const currency = searchParams.get('currency') || 'INR';
      const description = searchParams.get('description') || '';

      if (!memberId || !amount || !planId) {
        setError('Invalid checkout data. Please try again.');
        return;
      }

      setCheckoutData({
        memberId,
        memberName,
        planName,
        planId,
        amount,
        currency,
        description
      });
    } catch (error) {
      console.error('Error loading checkout data:', error);
      setError('Failed to load checkout data.');
    }
  };

  const handlePayment = async () => {
    if (!checkoutData || !selectedMethod) {
      setError('Please select a payment method.');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          memberId: checkoutData.memberId,
          planId: checkoutData.planId,
          amount: checkoutData.amount,
          method: selectedMethod,
          description: checkoutData.description
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Redirect to success page
        router.push(`/payments/success?paymentId=${result.paymentId}`);
      } else {
        setError(result.error || 'Payment processing failed. Please try again.');
      }
    } catch (error) {
      console.error('Payment error:', error);
      setError('Payment processing failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!checkoutData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-center mb-4">
            <ExclamationTriangleIcon className="h-12 w-12 text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-black text-center mb-2">Checkout Error</h2>
          <p className="text-gray-600 text-center mb-4">{error || 'Invalid checkout data'}</p>
          <button
            onClick={() => router.push('/members')}
            className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors"
          >
            Back to Members
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back
          </button>
          <h1 className="text-3xl font-bold text-black">Payment Checkout</h1>
          <p className="text-gray-600 mt-2">Complete your payment to activate membership</p>
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-black mb-4">Order Summary</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Member:</span>
              <span className="font-medium text-black">{checkoutData.memberName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Plan:</span>
              <span className="font-medium text-black">{checkoutData.planName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Description:</span>
              <span className="font-medium text-black">{checkoutData.description}</span>
            </div>
            <hr className="my-4" />
            <div className="flex justify-between text-lg font-semibold">
              <span className="text-black">Total Amount:</span>
              <span className="text-black">₹{checkoutData.amount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold text-black mb-4">Select Payment Method</h2>
          
          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <label
                key={method.id}
                className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                  selectedMethod === method.id
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method.id}
                  checked={selectedMethod === method.id}
                  onChange={(e) => setSelectedMethod(e.target.value)}
                  className="sr-only"
                />
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">{method.icon}</div>
                  <div>
                    <div className="font-medium text-black">{method.name}</div>
                    <div className="text-sm text-gray-500">
                      {method.description}
                    </div>
                  </div>
                </div>
                {selectedMethod === method.id && (
                  <CheckIcon className="h-5 w-5 text-green-500 ml-auto" />
                )}
              </label>
            ))}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <XMarkIcon className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        {/* Payment Button */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <button
            onClick={handlePayment}
            disabled={!selectedMethod || isProcessing}
            className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              `Complete Payment - ₹${checkoutData.amount.toLocaleString()}`
            )}
          </button>
          
          <p className="text-xs text-gray-500 text-center mt-3">
            Your payment will be processed securely
          </p>
        </div>

        {/* Security Notice */}
        <div className="mt-6 text-center">
          <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
            <CheckIcon className="h-4 w-4 text-green-500" />
            <span>Secure Payment</span>
            <span>•</span>
            <span>Instant Activation</span>
            <span>•</span>
            <span>24/7 Support</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PaymentCheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading checkout...</p>
        </div>
      </div>
    }>
      <PaymentCheckoutContent />
    </Suspense>
  );
}