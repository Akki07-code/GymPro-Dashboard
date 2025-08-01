import { NextRequest, NextResponse } from 'next/server';
import { razorpayService } from '@/lib/razorpay-service';
import { whatsappService } from '@/lib/whatsapp-service';
import { getSupabaseService } from '@/lib/supabase-service';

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('x-razorpay-signature');

    console.log('Webhook received:', { body, signature: signature ? 'present' : 'missing' });

    if (!signature) {
      console.error('Missing Razorpay signature');
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 400 }
      );
    }

    // Verify webhook signature
    const isValid = razorpayService.verifyWebhookSignature(body, signature);
    if (!isValid) {
      console.error('Invalid Razorpay signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    const payload: RazorpayWebhookPayload = JSON.parse(body);
    console.log('Webhook payload:', payload);

    // Only process payment.captured events
    if (payload.entity !== 'payment' || payload.status !== 'captured') {
      console.log('Skipping non-captured payment event');
      return NextResponse.json({ success: true, message: 'Event ignored' });
    }

    // For webhook processing, we need to determine the gym ID from the member
    // Since we don't have the gym ID in the webhook payload, we'll use a fallback
    // In a production environment, you should include the gym_id in the payment notes
    const supabaseService = getSupabaseService('temp-gym-id');

    // Extract member ID from notes (format: { member_id: "uuid" })
    let memberId: string | null = null;
    
    if (payload.notes && typeof payload.notes === 'object' && !Array.isArray(payload.notes)) {
      // Handle notes as object
      memberId = (payload.notes as Record<string, any>).member_id;
    } else if (Array.isArray(payload.notes)) {
      // Handle notes as array (fallback)
      const memberNote = (payload.notes as string[]).find((note: string) => note.startsWith('member_'));
      if (memberNote) {
        memberId = memberNote.replace('member_', '');
      }
    }
    
    if (!memberId) {
      console.error('No member ID found in payment notes:', payload.notes);
      return NextResponse.json(
        { error: 'No member ID found in payment notes' },
        { status: 400 }
      );
    }

    // Create payment data
    const paymentData = {
      member_id: memberId,
      amount: payload.amount / 100, // Convert from paise to rupees
      payment_date: new Date().toISOString().split('T')[0],
      method: payload.method as 'cash' | 'card' | 'upi' | 'bank_transfer',
      status: 'completed' as const,
      description: payload.description || 'Membership payment'
    };

    console.log('Payment data:', paymentData);

    // Add payment to database
    const newPayment = await supabaseService.addPayment(paymentData);

    if (!newPayment) {
      throw new Error('Failed to save payment to database');
    }

    console.log('Payment saved to database:', newPayment.id);

    // Get member and plan details
    const [membersResponse, plansResponse] = await Promise.all([
      supabaseService.getMembers(),
      supabaseService.getPlans()
    ]);

    const member = membersResponse.data.find(m => m.id === memberId);
    const plan = plansResponse.data.find(p => p.id === member?.membership_plan);

    if (!member) {
      console.error('Member not found:', memberId);
      throw new Error('Member not found');
    }

    if (!plan) {
      console.error('Plan not found for member:', memberId);
      throw new Error('Plan not found');
    }

    // Generate receipt URL
    const receiptUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payments/receipt/${newPayment.id}`;

    console.log('Receipt URL generated:', receiptUrl);

    // Send receipt via WhatsApp (if phone number exists and WhatsApp is configured)
    let whatsappSent = false;
    if (member.phone && process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
      try {
        whatsappSent = await whatsappService.sendPaymentReceipt(
          member.phone,
          member.first_name,
          plan.name,
          newPayment.amount,
          newPayment.id,
          receiptUrl
        );
        console.log('WhatsApp receipt sent:', whatsappSent);
      } catch (whatsappError) {
        console.error('WhatsApp error:', whatsappError);
        // Don't fail the webhook if WhatsApp fails
      }
    } else {
      console.log('WhatsApp not configured or no phone number, skipping WhatsApp');
    }

    // Update member status
    try {
      await supabaseService.updateMember(member.id, {
        status: 'active'
      });
      console.log('Member status updated to active');
    } catch (memberUpdateError) {
      console.error('Member update error:', memberUpdateError);
      // Don't fail the webhook if member update fails
    }

    return NextResponse.json({
      success: true,
      paymentId: newPayment.id,
      receiptUrl,
      whatsappSent,
      message: 'Payment processed successfully'
    });

  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json(
      { 
        error: 'Webhook processing failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Handle GET requests for webhook verification
export async function GET(request: NextRequest) {
  return NextResponse.json({ 
    message: 'Razorpay webhook endpoint is active',
    timestamp: new Date().toISOString()
  });
} 