import { NextRequest, NextResponse } from 'next/server';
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
    const [membersResponse, plans] = await Promise.all([
      supabaseService.getMembers(),
      supabaseService.getPlans()
    ]);

    const member = membersResponse.data.find(m => m.id === memberId);
    const plan = plans.find(p => p.id === planId);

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

    return NextResponse.json({
      success: true,
      message: 'Payment link generation is not available',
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
        }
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