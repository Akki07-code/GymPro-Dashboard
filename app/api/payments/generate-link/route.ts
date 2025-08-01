import { NextRequest, NextResponse } from 'next/server';
import { razorpayService } from '@/lib/razorpay-service';
import { whatsappService } from '@/lib/whatsapp-service';
import { getSupabaseService } from '@/lib/supabase-service';

export async function POST(request: NextRequest) {
  try {
    const { memberId, planId } = await request.json();

    if (!memberId || !planId) {
      return NextResponse.json(
        { error: 'Member ID and Plan ID are required' },
        { status: 400 }
      );
    }

    const supabaseService = getSupabaseService('temp-gym-id');

    // Get member and plan details
    const [membersResponse, plansResponse] = await Promise.all([
      supabaseService.getMembers(),
      supabaseService.getPlans()
    ]);

    const member = membersResponse.data.find(m => m.id === memberId);
    const plan = plansResponse.data.find(p => p.id === planId);

    if (!member) {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 }
      );
    }

    if (!plan) {
      return NextResponse.json(
        { error: 'Plan not found' },
        { status: 404 }
      );
    }

    // Generate payment link
    const paymentLink = await razorpayService.createPaymentLink(
      member,
      plan.name,
      plan.price
    );

    // Send payment link via WhatsApp
    const whatsappSent = await whatsappService.sendPaymentLink(
      member.phone || '',
      member.first_name,
      plan.name,
      plan.price,
      paymentLink.short_url
    );

    return NextResponse.json({
      success: true,
      paymentLink: paymentLink.short_url,
      whatsappSent,
      data: {
        member: {
          id: member.id,
          name: `${member.first_name} ${member.last_name}`,
          phone: member.phone,
          email: member.email
        },
        plan: {
          id: plan.id,
          name: plan.name,
          price: plan.price,
          duration: plan.duration,
          duration_unit: plan.duration_unit
        },
        paymentLink: paymentLink
      }
    });

  } catch (error) {
    console.error('Error generating payment link:', error);
    return NextResponse.json(
      { error: 'Failed to generate payment link' },
      { status: 500 }
    );
  }
}