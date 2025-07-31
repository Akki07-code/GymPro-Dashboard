// Payment Service - Multi-Gateway Support
// Supports Razorpay, Stripe, and PayPal with enterprise features

export interface PaymentGateway {
  name: string;
  isEnabled: boolean;
  config: {
    keyId?: string;
    keySecret?: string;
    webhookSecret?: string;
    environment: 'test' | 'live';
  };
}

export interface PaymentRequest {
  id: string;
  tenantId: string;
  memberId: string;
  amount: number;
  currency: string;
  description: string;
  gateway: 'razorpay' | 'stripe' | 'paypal';
  metadata?: Record<string, any>;
  callbackUrl?: string;
  returnUrl?: string;
}

export interface PaymentResponse {
  success: boolean;
  paymentId?: string;
  orderId?: string;
  gatewayOrderId?: string;
  paymentUrl?: string;
  error?: string;
  gatewayResponse?: any;
}

export interface PaymentStatus {
  id: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled';
  amount: number;
  currency: string;
  gateway: string;
  gatewayPaymentId?: string;
  gatewayOrderId?: string;
  capturedAt?: string;
  refundedAt?: string;
  failureReason?: string;
  metadata?: Record<string, any>;
}

export interface RefundRequest {
  paymentId: string;
  amount?: number; // Partial refund if not specified
  reason: string;
  metadata?: Record<string, any>;
}

export interface RefundResponse {
  success: boolean;
  refundId?: string;
  gatewayRefundId?: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  error?: string;
}

// Payment Gateway Configurations
class PaymentGatewayManager {
  private gateways: Map<string, PaymentGateway> = new Map();

  constructor() {
    // Initialize default gateways
    this.gateways.set('razorpay', {
      name: 'Razorpay',
      isEnabled: false,
      config: {
        keyId: '',
        keySecret: '',
        webhookSecret: '',
        environment: 'test'
      }
    });

    this.gateways.set('stripe', {
      name: 'Stripe',
      isEnabled: false,
      config: {
        keyId: '',
        keySecret: '',
        webhookSecret: '',
        environment: 'test'
      }
    });

    this.gateways.set('paypal', {
      name: 'PayPal',
      isEnabled: false,
      config: {
        keyId: '',
        keySecret: '',
        webhookSecret: '',
        environment: 'test'
      }
    });

    this.loadConfigurations();
  }

  private loadConfigurations() {
    if (typeof window === 'undefined') return;
    
    try {
      const stored = localStorage.getItem('gympro_payment_gateways');
      if (stored) {
        const configs = JSON.parse(stored);
        Object.entries(configs).forEach(([key, config]) => {
          if (this.gateways.has(key)) {
            const existingGateway = this.gateways.get(key)!;
            this.gateways.set(key, { ...existingGateway, ...(config as Partial<PaymentGateway>) });
          }
        });
      }
    } catch (error) {
      console.error('Error loading payment gateway configurations:', error);
    }
  }

  private saveConfigurations() {
    if (typeof window === 'undefined') return;
    
    try {
      const configs: Record<string, PaymentGateway> = {};
      this.gateways.forEach((gateway, key) => {
        configs[key] = gateway;
      });
      localStorage.setItem('gympro_payment_gateways', JSON.stringify(configs));
    } catch (error) {
      console.error('Error saving payment gateway configurations:', error);
    }
  }

  getGateway(name: string): PaymentGateway | undefined {
    return this.gateways.get(name);
  }

  getAllGateways(): PaymentGateway[] {
    return Array.from(this.gateways.values());
  }

  updateGateway(name: string, config: Partial<PaymentGateway>): boolean {
    const gateway = this.gateways.get(name);
    if (!gateway) return false;

    this.gateways.set(name, { ...gateway, ...config });
    this.saveConfigurations();
    return true;
  }

  isGatewayEnabled(name: string): boolean {
    const gateway = this.gateways.get(name);
    return gateway?.isEnabled || false;
  }
}

// Payment Service Class
class PaymentService {
  private gatewayManager: PaymentGatewayManager;
  private paymentHistory: Map<string, PaymentStatus> = new Map();

  constructor() {
    this.gatewayManager = new PaymentGatewayManager();
    this.loadPaymentHistory();
  }

  private loadPaymentHistory() {
    if (typeof window === 'undefined') return;
    
    try {
      const stored = localStorage.getItem('gympro_payment_history');
      if (stored) {
        const history = JSON.parse(stored);
        Object.entries(history).forEach(([key, payment]) => {
          this.paymentHistory.set(key, payment as PaymentStatus);
        });
      }
    } catch (error) {
      console.error('Error loading payment history:', error);
    }
  }

  private savePaymentHistory() {
    if (typeof window === 'undefined') return;
    
    try {
      const history: Record<string, PaymentStatus> = {};
      this.paymentHistory.forEach((payment, key) => {
        history[key] = payment;
      });
      localStorage.setItem('gympro_payment_history', JSON.stringify(history));
    } catch (error) {
      console.error('Error saving payment history:', error);
    }
  }

  // Create a new payment request
  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      // Validate gateway
      if (!this.gatewayManager.isGatewayEnabled(request.gateway)) {
        throw new Error(`Payment gateway ${request.gateway} is not enabled`);
      }

      // Generate unique payment ID
      const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create payment status
      const paymentStatus: PaymentStatus = {
        id: paymentId,
        status: 'pending',
        amount: request.amount,
        currency: request.currency,
        gateway: request.gateway,
        metadata: request.metadata
      };

      // Store payment status
      this.paymentHistory.set(paymentId, paymentStatus);
      this.savePaymentHistory();

      // Process payment based on gateway
      let response: PaymentResponse;
      
      switch (request.gateway) {
        case 'razorpay':
          response = await this.processRazorpayPayment(request, paymentId);
          break;
        case 'stripe':
          response = await this.processStripePayment(request, paymentId);
          break;
        case 'paypal':
          response = await this.processPayPalPayment(request, paymentId);
          break;
        default:
          throw new Error(`Unsupported payment gateway: ${request.gateway}`);
      }

      // Update payment status with gateway response
      if (response.success && response.gatewayOrderId) {
        paymentStatus.gatewayOrderId = response.gatewayOrderId;
        paymentStatus.gatewayPaymentId = response.paymentId;
        this.paymentHistory.set(paymentId, paymentStatus);
        this.savePaymentHistory();
      }

      return response;

    } catch (error) {
      console.error('Payment creation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment creation failed'
      };
    }
  }

  // Process Razorpay payment
  private async processRazorpayPayment(request: PaymentRequest, paymentId: string): Promise<PaymentResponse> {
    try {
      const gateway = this.gatewayManager.getGateway('razorpay');
      if (!gateway?.config.keyId) {
        throw new Error('Razorpay configuration is incomplete');
      }

      // Simulate Razorpay order creation
      const orderData = {
        amount: request.amount * 100, // Razorpay expects amount in paise
        currency: request.currency,
        receipt: paymentId,
        notes: {
          tenantId: request.tenantId,
          memberId: request.memberId,
          description: request.description
        }
      };

      // In a real implementation, this would call Razorpay API
      const mockOrderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return {
        success: true,
        paymentId: paymentId,
        orderId: mockOrderId,
        gatewayOrderId: mockOrderId,
        paymentUrl: `/api/payments/razorpay/checkout?order_id=${mockOrderId}`,
        gatewayResponse: {
          order_id: mockOrderId,
          amount: orderData.amount,
          currency: orderData.currency
        }
      };

    } catch (error) {
      console.error('Razorpay payment error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Razorpay payment failed'
      };
    }
  }

  // Process Stripe payment
  private async processStripePayment(request: PaymentRequest, paymentId: string): Promise<PaymentResponse> {
    try {
      const gateway = this.gatewayManager.getGateway('stripe');
      if (!gateway?.config.keyId) {
        throw new Error('Stripe configuration is incomplete');
      }

      // Simulate Stripe payment intent creation
      const mockPaymentIntentId = `pi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return {
        success: true,
        paymentId: paymentId,
        orderId: mockPaymentIntentId,
        gatewayOrderId: mockPaymentIntentId,
        paymentUrl: `/api/payments/stripe/checkout?payment_intent=${mockPaymentIntentId}`,
        gatewayResponse: {
          payment_intent: mockPaymentIntentId,
          amount: request.amount,
          currency: request.currency
        }
      };

    } catch (error) {
      console.error('Stripe payment error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Stripe payment failed'
      };
    }
  }

  // Process PayPal payment
  private async processPayPalPayment(request: PaymentRequest, paymentId: string): Promise<PaymentResponse> {
    try {
      const gateway = this.gatewayManager.getGateway('paypal');
      if (!gateway?.config.keyId) {
        throw new Error('PayPal configuration is incomplete');
      }

      // Simulate PayPal order creation
      const mockOrderId = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      return {
        success: true,
        paymentId: paymentId,
        orderId: mockOrderId,
        gatewayOrderId: mockOrderId,
        paymentUrl: `/api/payments/paypal/checkout?order_id=${mockOrderId}`,
        gatewayResponse: {
          order_id: mockOrderId,
          amount: request.amount,
          currency: request.currency
        }
      };

    } catch (error) {
      console.error('PayPal payment error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'PayPal payment failed'
      };
    }
  }

  // Get payment status
  getPaymentStatus(paymentId: string): PaymentStatus | undefined {
    return this.paymentHistory.get(paymentId);
  }





  // Process refund
  async processRefund(refundRequest: RefundRequest): Promise<RefundResponse> {
    try {
      const payment = this.paymentHistory.get(refundRequest.paymentId);
      if (!payment) {
        throw new Error('Payment not found');
      }

      if (payment.status !== 'completed') {
        throw new Error('Payment must be completed to process refund');
      }

      const refundAmount = refundRequest.amount || payment.amount;
      const refundId = `ref_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Simulate refund processing
      const refundResponse: RefundResponse = {
        success: true,
        refundId: refundId,
        gatewayRefundId: `gateway_ref_${refundId}`,
        amount: refundAmount,
        status: 'completed'
      };

      // Update payment status
      this.updatePaymentStatus(refundRequest.paymentId, {
        status: 'refunded'
      });

      return refundResponse;

    } catch (error) {
      console.error('Refund processing error:', error);
      return {
        success: false,
        amount: 0,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Refund processing failed'
      };
    }
  }

  // Gateway management methods
  getGatewayManager(): PaymentGatewayManager {
    return this.gatewayManager;
  }

  // Test gateway connection
  async testGatewayConnection(gatewayName: string): Promise<boolean> {
    try {
      const gateway = this.gatewayManager.getGateway(gatewayName);
      if (!gateway?.isEnabled) {
        throw new Error(`${gatewayName} gateway is not enabled`);
      }

      // Simulate connection test
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // In a real implementation, this would make an API call to test credentials
      return true;

    } catch (error) {
      console.error(`Gateway connection test failed for ${gatewayName}:`, error);
      return false;
    }
  }

  // Get payment statistics
  async getPaymentStats(tenantId: string): Promise<{
    totalPayments: number;
    totalRevenue: number;
    successfulPayments: number;
    failedPayments: number;
    pendingPayments: number;
    refundedPayments: number;
    averagePayment: number;
  }> {
    // For now, return default stats since the payment history method is not compatible
    return {
      totalPayments: 0,
      totalRevenue: 0,
      successfulPayments: 0,
      failedPayments: 0,
      pendingPayments: 0,
      refundedPayments: 0,
      averagePayment: 0
    };
  }

  async processPayment(paymentData: {
    memberId: string;
    amount: number;
    method: 'cash' | 'card' | 'upi' | 'bank_transfer';
    description?: string;
    metadata?: Record<string, unknown>;
  }): Promise<{ success: boolean; paymentId?: string; error?: string }> {
    try {
      // Process payment logic here
      const paymentId = `payment_${Date.now()}`;
      return { success: true, paymentId };
    } catch (error) {
      return { success: false, error: 'Payment processing failed' };
    }
  }



  async updatePaymentStatus(paymentId: string, updateData: {
    status: 'pending' | 'completed' | 'failed' | 'refunded';
    metadata?: Record<string, unknown>;
  }): Promise<boolean> {
    try {
      // Update payment status logic here
      return true;
    } catch (error) {
      return false;
    }
  }

  async getPaymentHistory(memberId: string): Promise<Array<{
    id: string;
    amount: number;
    method: 'cash' | 'card' | 'upi' | 'bank_transfer';
    status: 'pending' | 'completed' | 'failed' | 'refunded';
    date: string;
    description?: string;
  }>> {
    try {
      // Get payment history logic here
      return [];
    } catch (error) {
      return [];
    }
  }
}

// Export singleton instance
export const paymentService = new PaymentService(); 