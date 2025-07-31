import { NextRequest, NextResponse } from 'next/server';
import { paymentService } from '@/lib/paymentService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tenantId, memberId, amount, currency, description, gateway, metadata } = body;

    // Validate required fields
    if (!tenantId || !memberId || !amount || !currency || !description || !gateway) {
      return NextResponse.json(
        { error: 'Missing required fields: tenantId, memberId, amount, currency, description, gateway' },
        { status: 400 }
      );
    }

    // Validate amount
    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be greater than 0' },
        { status: 400 }
      );
    }

    // Validate gateway
    const supportedGateways = ['razorpay', 'stripe', 'paypal'];
    if (!supportedGateways.includes(gateway)) {
      return NextResponse.json(
        { error: `Unsupported payment gateway. Supported gateways: ${supportedGateways.join(', ')}` },
        { status: 400 }
      );
    }

    // Create payment request
    const paymentRequest = {
      id: `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      tenantId,
      memberId,
      amount: parseFloat(amount),
      currency: currency.toLowerCase(),
      description,
      gateway: gateway as 'razorpay' | 'stripe' | 'paypal',
      metadata,
      callbackUrl: `${request.nextUrl.origin}/api/payments/webhook`,
      returnUrl: `${request.nextUrl.origin}/payments/success`
    };

    // Process payment
    const response = await paymentService.createPayment(paymentRequest);

    if (response.success) {
      return NextResponse.json({
        success: true,
        paymentId: response.paymentId,
        orderId: response.orderId,
        paymentUrl: response.paymentUrl,
        gatewayResponse: response.gatewayResponse
      });
    } else {
      return NextResponse.json(
        { error: response.error || 'Payment creation failed' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Payment API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const paymentId = searchParams.get('paymentId');

    if (!tenantId) {
      return NextResponse.json(
        { error: 'tenantId is required' },
        { status: 400 }
      );
    }

    if (paymentId) {
      // Get specific payment status
      const payment = paymentService.getPaymentStatus(paymentId);
      if (!payment) {
        return NextResponse.json(
          { error: 'Payment not found' },
          { status: 404 }
        );
      }

      // Verify tenant access
      if (payment.metadata?.tenantId !== tenantId) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }

      return NextResponse.json({
        success: true,
        payment
      });
    } else {
      // Get payment history for tenant
      const payments = paymentService.getPaymentHistory(tenantId);
      const stats = paymentService.getPaymentStats(tenantId);

      return NextResponse.json({
        success: true,
        payments,
        stats
      });
    }

  } catch (error) {
    console.error('Payment API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { paymentId, action, ...actionData } = body;

    if (!paymentId || !action) {
      return NextResponse.json(
        { error: 'paymentId and action are required' },
        { status: 400 }
      );
    }

    switch (action) {
      case 'refund':
        const { amount, reason } = actionData;
        if (!reason) {
          return NextResponse.json(
            { error: 'Refund reason is required' },
            { status: 400 }
          );
        }

        const refundResponse = await paymentService.processRefund({
          paymentId,
          amount: amount ? parseFloat(amount) : undefined,
          reason,
          metadata: actionData.metadata
        });

        if (refundResponse.success) {
          return NextResponse.json({
            success: true,
            refundId: refundResponse.refundId,
            amount: refundResponse.amount,
            status: refundResponse.status
          });
        } else {
          return NextResponse.json(
            { error: refundResponse.error || 'Refund failed' },
            { status: 400 }
          );
        }

      case 'update_status':
        const { status, ...statusData } = actionData;
        if (!status) {
          return NextResponse.json(
            { error: 'Status is required' },
            { status: 400 }
          );
        }

        const updated = await paymentService.updatePaymentStatus(paymentId, {
          status: status as 'pending' | 'completed' | 'failed' | 'refunded',
          ...statusData
        });

        if (updated) {
          return NextResponse.json({
            success: true,
            message: 'Payment status updated'
          });
        } else {
          return NextResponse.json(
            { error: 'Payment not found' },
            { status: 404 }
          );
        }

      default:
        return NextResponse.json(
          { error: `Unsupported action: ${action}` },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Payment API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 