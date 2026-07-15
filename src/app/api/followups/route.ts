import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Define the interface based on the table schema
export interface FollowupData {
  id: number;
  customer_name: string;
  summary: string;
  followup_reason: string;
  intent: string;
  call_outcome: string;
  urgency: string;
  customer_rating: number;
  created_at: string;
  status: string;
}

const MOCK_FOLLOWUPS: FollowupData[] = [
  {
    id: 1,
    customer_name: "Shannon Sand",
    summary: "Caller Shannon Sand (DOB June 12, 1960) called to reschedule an emergency appointment she had canceled after hours and believes the original 8:00 AM Monday slot with Dr. Acosta remained open. The virtual assistant could not find the original appointment and reported the earliest available slot on Monday was 11:00 AM.",
    followup_reason: "Confirm front desk received note and can accommodate 8:00 AM walk-in with Dr. Acosta; address customer's complaint/escalation.",
    intent: "appointment_reschedule",
    call_outcome: "appointment_booked",
    urgency: "HIGH",
    customer_rating: 1,
    created_at: "2026-07-12T19:20:01.306604",
    status: "PENDING"
  },
  {
    id: 2,
    customer_name: "John Doe",
    summary: "Patient asked regarding the side effects of their newly prescribed medication and could not be answered safely by the AI assistant.",
    followup_reason: "Have a nurse or doctor call the patient to discuss medication side effects.",
    intent: "medical_inquiry",
    call_outcome: "inquiry_unresolved",
    urgency: "MEDIUM",
    customer_rating: 3,
    created_at: "2026-07-13T10:15:22.000000",
    status: "PENDING"
  }
];

export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || supabaseUrl === 'your_supabase_url_here') {
    return NextResponse.json({
      success: true,
      source: 'mock',
      data: MOCK_FOLLOWUPS
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data, error } = await supabase
      .from('human_followup_queue')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      return NextResponse.json({
        success: true,
        source: 'supabase_empty',
        data: []
      });
    }

    return NextResponse.json({
      success: true,
      source: 'supabase',
      data: data
    });

  } catch (error: any) {
    console.error("Failed fetching human_followup_queue from Supabase. Falling back to mock.", error.message);
    return NextResponse.json({
      success: true,
      source: 'mock_fallback',
      error: error.message || String(error),
      data: MOCK_FOLLOWUPS
    });
  }
}
