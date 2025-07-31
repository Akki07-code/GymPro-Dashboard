import { Database } from './supabase';

type Tables = Database['public']['Tables'];
type Member = Tables['members']['Row'];

interface RazorpayPaymentLink {
  id: string;
  short_url: string;
  amount: number;
  currency: string;
  description: string;
  reference_id: string;
  callback_url: string;
  callback_method: string;
  notes: Record<string, any>;
}

interface RazorpayWebhookPayload {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  status: string;
  order_id: string;
  invoice_id: string;
  international: boolean;
  method: string;
  amount_refunded: number;
  refund_status: string;
  captured: boolean;
  description: string;
  card_id: string;
  bank: string;
  wallet: string;
  vpa: string;
  email: string;
  contact: string;
  notes: string[] | Record<string, any>;
  fee: number;
  tax: number;
  error_code: string;
  error_description: string;
  error_source: string;
  error_step: string;
  error_reason: string;
  acquirer_data: any;
  created_at: number;
}

export class RazorpayService {
  private apiKey: string;
  private apiSecret: string;
  private webhookSecret: string;

  constructor() {
    this.apiKey = process.env.RAZORPAY_KEY_ID || '';
    this.apiSecret = process.env.RAZORPAY_KEY_SECRET || '';
    this.webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

    if (!this.apiKey || !this.apiSecret) {
      console.warn('Razorpay API credentials not configured');
    }
  }

  // Generate payment link for member
  async createPaymentLink(member: Member, planName: string, amount: number): Promise<RazorpayPaymentLink> {
    try {
      if (!this.apiKey || !this.apiSecret) {
        throw new Error('Razorpay API credentials not configured');
      }

      const paymentData = {
        amount: amount * 100, // Convert to paise
        currency: 'INR',
        description: `Payment for ${planName} - ${member.first_name} ${member.last_name}`,
        reference_id: `member_${member.id}`,
        callback_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payments/webhook`,
        callback_method: 'post',
        notes: {
          member_id: member.id,
          member_name: `${member.first_name} ${member.last_name}`,
          plan_name: planName
        }
      };

      console.log('Creating Razorpay payment link:', {
        memberId: member.id,
        memberName: `${member.first_name} ${member.last_name}`,
        planName,
        amount: paymentData.amount
      });

      const response = await fetch('https://api.razorpay.com/v1/payment_links', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64')}`
        },
        body: JSON.stringify(paymentData)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Razorpay API error:', {
          status: response.status,
          statusText: response.statusText,
          error: errorText
        });
        throw new Error(`Razorpay API error: ${response.status} - ${errorText}`);
      }

      const paymentLink = await response.json();
      console.log('Payment link created successfully:', paymentLink.id);
      
      return paymentLink;
    } catch (error) {
      console.error('Error creating payment link:', error);
      throw error;
    }
  }

  // Verify webhook signature
  verifyWebhookSignature(payload: string, signature: string): boolean {
    try {
      if (!this.webhookSecret) {
        console.error('Webhook secret not configured');
        return false;
      }

      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', this.webhookSecret)
        .update(payload)
        .digest('hex');
      
      const isValid = crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
      );

      console.log('Webhook signature verification:', {
        expected: expectedSignature,
        received: signature,
        isValid
      });

      return isValid;
    } catch (error) {
      console.error('Error verifying webhook signature:', error);
      return false;
    }
  }

  // Get payment details from Razorpay
  async getPaymentDetails(paymentId: string): Promise<RazorpayWebhookPayload | null> {
    try {
      if (!this.apiKey || !this.apiSecret) {
        throw new Error('Razorpay API credentials not configured');
      }

      const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64')}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch payment details:', response.statusText);
        return null;
      }

      const payment = await response.json();
      return payment;
    } catch (error) {
      console.error('Error fetching payment details:', error);
      return null;
    }
  }

  // Validate payment link
  validatePaymentLink(paymentLink: RazorpayPaymentLink): boolean {
    return !!(
      paymentLink.id &&
      paymentLink.short_url &&
      paymentLink.amount &&
      paymentLink.currency === 'INR'
    );
  }
}

export const razorpayService = new RazorpayService();