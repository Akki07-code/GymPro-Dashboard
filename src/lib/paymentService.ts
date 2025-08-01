// Simplified payment service without external gateways
import { getSupabaseService } from './supabase-service';

export interface PaymentRequest {
  memberId: string;
  planId: string;
  amount: number;
  method: 'cash' | 'card' | 'upi' | 'bank_transfer';
  description?: string;
}

export interface PaymentResponse {
  success: boolean;
  paymentId?: string;
  error?: string;
  message?: string;
}

export class PaymentService {
  private supabaseService: any;

  constructor(gymId: string) {
    this.supabaseService = getSupabaseService(gymId);
  }

  // Process payment without external gateway
  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      console.log('Processing payment:', request);

      // Validate request
      if (!request.memberId || !request.planId || !request.amount) {
        return {
          success: false,
          error: 'Missing required payment information'
        };
      }

      // Create payment record
      const paymentData = {
        member_id: request.memberId,
        amount: request.amount,
        payment_date: new Date().toISOString().split('T')[0],
        method: request.method,
        status: 'completed' as const,
        description: request.description || 'Membership payment'
      };

      const payment = await this.supabaseService.addPayment(paymentData);

      if (!payment) {
        return {
          success: false,
          error: 'Failed to save payment to database'
        };
      }

      // Update member status to active
      try {
        await this.supabaseService.updateMember(request.memberId, {
          status: 'active'
        });
      } catch (memberUpdateError) {
        console.error('Member update error:', memberUpdateError);
        // Don't fail the payment if member update fails
      }

      return {
        success: true,
        paymentId: payment.id,
        message: 'Payment processed successfully'
      };

    } catch (error) {
      console.error('Payment processing error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Payment processing failed'
      };
    }
  }

  // Get payment by ID
  async getPayment(paymentId: string): Promise<any> {
    try {
      return await this.supabaseService.getPaymentById(paymentId);
    } catch (error) {
      console.error('Error fetching payment:', error);
      return null;
    }
  }

  // Get all payments
  async getPayments(): Promise<any[]> {
    try {
      return await this.supabaseService.getPayments();
    } catch (error) {
      console.error('Error fetching payments:', error);
      return [];
    }
  }

  // Update payment
  async updatePayment(paymentId: string, updates: any): Promise<any> {
    try {
      return await this.supabaseService.updatePayment(paymentId, updates);
    } catch (error) {
      console.error('Error updating payment:', error);
      return null;
    }
  }

  // Delete payment
  async deletePayment(paymentId: string): Promise<boolean> {
    try {
      return await this.supabaseService.deletePayment(paymentId);
    } catch (error) {
      console.error('Error deleting payment:', error);
      return false;
    }
  }
}

// Export a factory function
export const createPaymentService = (gymId: string): PaymentService => {
  return new PaymentService(gymId);
}; 