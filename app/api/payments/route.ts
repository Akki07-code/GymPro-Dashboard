import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseService } from '@/lib/supabase-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { memberId, planId, amount, method, description } = body;

    console.log('Payment request received:', { memberId, planId, amount, method });

    // Validate required fields
    if (!memberId || !planId || !amount || !method) {
      return NextResponse.json(
        { error: 'Missing required fields: memberId, planId, amount, method' },
        { status: 400 }
      );
    }

    // Validate payment method
    const validMethods = ['cash', 'card', 'upi', 'bank_transfer'];
    if (!validMethods.includes(method)) {
      return NextResponse.json(
        { error: 'Invalid payment method. Must be one of: cash, card, upi, bank_transfer' },
        { status: 400 }
      );
    }

    const supabaseService = getSupabaseService('temp-gym-id');

    // Create payment data
    const paymentData = {
      member_id: memberId,
      amount: parseFloat(amount),
      payment_date: new Date().toISOString().split('T')[0],
      method: method as 'cash' | 'card' | 'upi' | 'bank_transfer',
      status: 'completed' as const,
      description: description || 'Membership payment'
    };

    console.log('Creating payment:', paymentData);

    // Add payment to database
    const newPayment = await supabaseService.addPayment(paymentData);

    if (!newPayment) {
      console.error('Failed to create payment');
      return NextResponse.json(
        { error: 'Failed to create payment' },
        { status: 500 }
      );
    }

    console.log('Payment created successfully:', newPayment.id);

    // Update member status to active
    try {
      await supabaseService.updateMember(memberId, {
        status: 'active'
      });
      console.log('Member status updated to active');
    } catch (memberUpdateError) {
      console.error('Member update error:', memberUpdateError);
      // Don't fail the payment if member update fails
    }

    return NextResponse.json({
      success: true,
      paymentId: newPayment.id,
      message: 'Payment processed successfully',
      data: {
        id: newPayment.id,
        member_id: newPayment.member_id,
        amount: newPayment.amount,
        method: newPayment.method,
        status: newPayment.status,
        payment_date: newPayment.payment_date,
        created_at: newPayment.created_at
      }
    });

  } catch (error) {
    console.error('Error processing payment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabaseService = getSupabaseService('temp-gym-id');
    const payments = await supabaseService.getPayments();

    return NextResponse.json({
      success: true,
      data: payments
    });

  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payments' },
      { status: 500 }
    );
  }
}

 