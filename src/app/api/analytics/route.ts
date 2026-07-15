import { NextResponse } from 'next/server';

export interface AnalyticsData {
  totalCalls: number;
  appointmentBooked: number;
  appointmentRescheduled: number;
  appointmentCancelled: number;
  callbackRequested: number;
  complaints: number;
  callerDisconnected: number;
  inquiryResolved: number;
  inquiryUnresolved: number;
  invalidOrJunk: number;
  errors: number;
  others: number;
  highUrgency: number;
  mediumUrgency: number;
  lowUrgency: number;
  positiveSentiment: number;
  neutralSentiment: number;
  negativeSentiment: number;
  averageCustomerRating: string;
  followupsRequired: number;
}

const MOCK_ANALYTICS: AnalyticsData[] = [
  {
    "totalCalls": 17,
    "appointmentBooked": 14,
    "appointmentRescheduled": 2,
    "appointmentCancelled": 0,
    "callbackRequested": 0,
    "complaints": 0,
    "callerDisconnected": 0,
    "inquiryResolved": 0,
    "inquiryUnresolved": 0,
    "invalidOrJunk": 0,
    "errors": 0,
    "others": 1,
    "highUrgency": 1,
    "mediumUrgency": 10,
    "lowUrgency": 6,
    "positiveSentiment": 0,
    "neutralSentiment": 6,
    "negativeSentiment": 11,
    "averageCustomerRating": "2.24",
    "followupsRequired": 12
  }
];

import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dateParam = searchParams.get('date');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || supabaseUrl === 'your_supabase_url_here') {
    return NextResponse.json({
      success: true,
      source: 'mock',
      data: MOCK_ANALYTICS
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    let query = supabase.from('call_analytics_summary').select('*');

    // Filter by date if provided
    if (dateParam) {
      const startOfDay = new Date(dateParam + 'T00:00:00.000Z');
      const endOfDay = new Date(dateParam + 'T23:59:59.999Z');
      
      query = query
        .gte('created_at', startOfDay.toISOString())
        .lte('created_at', endOfDay.toISOString());
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      if (dateParam) {
        // If they filtered for a specific date and no data was found, return empty
        return NextResponse.json({
          success: true,
          source: 'supabase_empty',
          data: []
        });
      }
      return NextResponse.json({
        success: true,
        source: 'supabase_empty_fallback',
        data: MOCK_ANALYTICS // Fallback to mock if entirely empty and no date selected
      });
    }

    // Map the Supabase snake_case columns to the camelCase format expected by the frontend
    const mappedData = data.map(item => ({
      totalCalls: item.total_calls,
      appointmentBooked: item.appointment_booked,
      appointmentRescheduled: item.appointment_rescheduled,
      appointmentCancelled: item.appointment_cancelled,
      callbackRequested: item.callback_requested,
      complaints: item.complaints,
      callerDisconnected: item.caller_disconnected,
      inquiryResolved: item.inquiry_resolved,
      inquiryUnresolved: item.inquiry_unresolved,
      invalidOrJunk: item.invalid_or_junk,
      errors: item.errors,
      others: item.others,
      highUrgency: item.high_urgency,
      mediumUrgency: item.medium_urgency,
      lowUrgency: item.low_urgency,
      positiveSentiment: item.positive_sentiment,
      neutralSentiment: item.neutral_sentiment,
      negativeSentiment: item.negative_sentiment,
      averageCustomerRating: item.average_customer_rating?.toString() || "0",
      followupsRequired: item.followups_required
    }));

    return NextResponse.json({
      success: true,
      source: 'supabase',
      data: mappedData
    });

  } catch (error: any) {
    console.error("Failed fetching call_analytics_summary from Supabase. Falling back to mock.", error.message);
    return NextResponse.json({
      success: true,
      source: 'mock_fallback',
      error: error.message || String(error),
      data: MOCK_ANALYTICS
    });
  }
}
