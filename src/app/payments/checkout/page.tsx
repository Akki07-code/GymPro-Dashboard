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
import { paymentService } from '@/lib/paymentService';

interface CheckoutData {
  memberId: string;
  memberName: string;
  planName: string;
  amount: number;
  currency: string;
  description: string;
  tenantId: string;
}

function PaymentCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checkoutData, setCheckoutData] = useState<CheckoutData | null>(null);
  const [selectedGateway, setSelectedGateway] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string>('');
  const [availableGateways, setAvailableGateways] = useState<string[]>([]);

  useEffect(() => {
    loadCheckoutData();
    loadAvailableGateways();
  }, []);

  const loadCheckoutData = () => {
    try {
      // Get checkout data from URL params or localStorage
      const memberId = searchParams.get('memberId') || '';
      const memberName = searchParams.get('memberName') || '';
      const planName = searchParams.get('planName') || '';
      const amount = parseFloat(searchParams.get('amount') || '0');
      const currency = searchParams.get('currency') || 'INR';
      const description = searchParams.get('description') || '';
      const tenantId = searchParams.get('tenantId') || 'demo-tenant';

      if (!memberId || !amount) {
        setError('Invalid checkout data. Please try again.');
        return;
      }

      setCheckoutData({
        memberId,
        memberName,
        planName,
        amount,
        currency,
        description,
        tenantId
      });
    } catch (error) {
      console.error('Error loading checkout data:', error);
      setError('Failed to load checkout data.');
    }
  };

  const loadAvailableGateways = () => {
    try {
      const gatewayManager = paymentService.getGatewayManager();
      const gateways = gatewayManager.getAllGateways();
      const enabledGateways = gateways
        .filter(gateway => gateway.isEnabled)
        .map(gateway => gateway.name.toLowerCase());
      setAvailableGateways(enabledGateways);
    } catch (error) {
      console.error('Error loading gateways:', error);
    }
  };

  const handlePayment = async () => {
    if (!checkoutData || !selectedGateway) {
      setError('Please select a payment method.');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const paymentRequest = {
        id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        tenantId: checkoutData.tenantId,
        memberId: checkoutData.memberId,
        amount: checkoutData.amount,
        currency: checkoutData.currency,
        description: checkoutData.description,
        gateway: selectedGateway as 'razorpay' | 'stripe' | 'paypal',
        metadata: {
          memberName: checkoutData.memberName,
          planName: checkoutData.planName,
          checkoutSource: 'web'
        }
      };

      const response = await paymentService.createPayment(paymentRequest);

      if (response.success && response.paymentUrl) {
        // Redirect to payment gateway
        window.location.href = response.paymentUrl;
      } else {
        setError(response.error || 'Payment initiation failed. Please try again.');
      }
    } catch (error) {
      console.error('Payment error:', error);
      setError('Payment processing failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const getGatewayIcon = (gatewayName: string) => {
    switch (gatewayName.toLowerCase()) {
      case 'razorpay':
        return '💳';
      case 'stripe':
        return '💳';
      case 'paypal':
        return '💳';
      default:
        return '💳';
    }
  };

  const getGatewayColor = (gatewayName: string) => {
    switch (gatewayName.toLowerCase()) {
      case 'razorpay':
        return 'border-blue-500 bg-blue-50';
      case 'stripe':
        return 'border-purple-500 bg-purple-50';
      case 'paypal':
        return 'border-blue-600 bg-blue-50';
      default:
        return 'border-gray-300 bg-gray-50';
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
          
          {availableGateways.length === 0 ? (
            <div className="text-center py-8">
              <CreditCardIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No payment gateways are configured.</p>
              <p className="text-sm text-gray-500">
                Please configure payment gateways in Settings → Payment Settings
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {availableGateways.map((gateway) => (
                <label
                  key={gateway}
                  className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                    selectedGateway === gateway
                      ? getGatewayColor(gateway)
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentGateway"
                    value={gateway}
                    checked={selectedGateway === gateway}
                    onChange={(e) => setSelectedGateway(e.target.value)}
                    className="sr-only"
                  />
                  <div className="flex items-center space-x-3">
                    <div className="text-2xl">{getGatewayIcon(gateway)}</div>
                    <div>
                      <div className="font-medium text-black capitalize">{gateway}</div>
                      <div className="text-sm text-gray-500">
                        Pay securely with {gateway}
                      </div>
                    </div>
                  </div>
                  {selectedGateway === gateway && (
                    <CheckIcon className="h-5 w-5 text-green-500 ml-auto" />
                  )}
                </label>
              ))}
            </div>
          )}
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
            disabled={!selectedGateway || isProcessing || availableGateways.length === 0}
            className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              `Pay ₹${checkoutData.amount.toLocaleString()}`
            )}
          </button>
          
          <p className="text-xs text-gray-500 text-center mt-3">
            Your payment is secured with bank-level encryption
          </p>
        </div>

        {/* Security Notice */}
        <div className="mt-6 text-center">
          <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
            <CheckIcon className="h-4 w-4 text-green-500" />
            <span>SSL Secured</span>
            <span>•</span>
            <span>PCI Compliant</span>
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