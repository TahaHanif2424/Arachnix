import { NextResponse } from 'next/server';

export interface Appointment {
  id: number;
  customer_name: string;
  phone: string;
  provider: string;
  scheduled_time: string;
  appointment_status: string;
  calendar_action: string | null;
  created_at: string;
}

// Generate high-quality mock data including the user's sample
const MOCK_APPOINTMENTS: Appointment[] = [
  {
    id: 4,
    customer_name: "Shannon Sand",
    phone: "2067399644",
    provider: "Dr. Acosta",
    scheduled_time: "Monday 11:00 AM",
    appointment_status: "booked",
    calendar_action: null,
    created_at: "2026-07-14T18:11:47.851Z"
  },
  {
    id: 1,
    customer_name: "Alex Rivera",
    phone: "5550192834",
    provider: "Dr. Patel",
    scheduled_time: "Tuesday 09:30 AM",
    appointment_status: "booked",
    calendar_action: "created",
    created_at: "2026-07-14T09:15:22.000Z"
  },
  {
    id: 2,
    customer_name: "Jordan Smith",
    phone: "2065550198",
    provider: "Dr. Acosta",
    scheduled_time: "Monday 02:00 PM",
    appointment_status: "cancelled",
    calendar_action: "removed",
    created_at: "2026-07-13T14:30:10.123Z"
  },
  {
    id: 3,
    customer_name: "Taylor Wong",
    phone: "4158882312",
    provider: "Dr. Jenkins",
    scheduled_time: "Wednesday 10:00 AM",
    appointment_status: "booked",
    calendar_action: null,
    created_at: "2026-07-14T10:45:00.000Z"
  },
  {
    id: 5,
    customer_name: "Morgan Freeman",
    phone: "3104548976",
    provider: "Dr. Smith",
    scheduled_time: "Thursday 03:30 PM",
    appointment_status: "booked",
    calendar_action: "updated",
    created_at: "2026-07-15T11:20:15.551Z"
  },
  {
    id: 6,
    customer_name: "Casey Miller",
    phone: "2069918872",
    provider: "Dr. Patel",
    scheduled_time: "Friday 08:00 AM",
    appointment_status: "pending",
    calendar_action: null,
    created_at: "2026-07-15T16:40:12.890Z"
  },
  {
    id: 7,
    customer_name: "Riley Davis",
    phone: "2061234567",
    provider: "Dr. Acosta",
    scheduled_time: "Tuesday 11:30 AM",
    appointment_status: "booked",
    calendar_action: null,
    created_at: "2026-07-14T11:00:00.000Z"
  },
  {
    id: 8,
    customer_name: "Skyler Green",
    phone: "5037728819",
    provider: "Dr. Jenkins",
    scheduled_time: "Monday 04:00 PM",
    appointment_status: "completed",
    calendar_action: "archived",
    created_at: "2026-07-13T09:00:00.000Z"
  },
  {
    id: 9,
    customer_name: "Dakota Harrison",
    phone: "3052219904",
    provider: "Dr. Smith",
    scheduled_time: "Wednesday 01:15 PM",
    appointment_status: "booked",
    calendar_action: null,
    created_at: "2026-07-16T10:15:30.000Z"
  }
];

import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  console.log('--- API /appointments GET request triggered ---');
  const { searchParams } = new URL(request.url);
  const forceMock = searchParams.get('mock') === 'true';

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseTable = process.env.NEXT_PUBLIC_SUPABASE_TABLE_NAME || 'appointments';
  
  console.log(`Config check -> forceMock: ${forceMock}, URL set: ${!!supabaseUrl}, Key set: ${!!supabaseKey}`);

  // If force mock is true or Supabase credentials are not defined, use fallback mock data
  if (forceMock || !supabaseUrl || !supabaseKey || supabaseUrl === 'your_supabase_url_here') {
    console.log('Returning mock data (credentials missing or forceMock enabled).');
    return NextResponse.json({
      success: true,
      source: 'mock',
      data: MOCK_APPOINTMENTS
    });
  }

  try {
    console.log(`Connecting to Supabase URL: ${supabaseUrl}, Table: ${supabaseTable}`);
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch data from Supabase
    const { data, error } = await supabase
      .from(supabaseTable)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase query error:', error.message, error.details);
      throw error;
    }
    
    if (data) {
      console.log(`Supabase returned ${data.length} records.`);
      if (data.length > 0) {
         console.log('Sample record from Supabase:', data[0]);
      }
    }
    
    if (!data) {
      console.error("Supabase returned null/undefined data");
      throw new Error("Supabase returned no data");
    }

    console.log('Successfully returning Supabase data to client.');
    return NextResponse.json({
      success: true,
      source: 'supabase',
      data: data
    });

  } catch (error: any) {
    console.error("Failed fetching from Supabase. Falling back to mock data.", error.message);
    return NextResponse.json({
      success: true,
      source: 'mock_fallback',
      error: error.message || String(error),
      data: MOCK_APPOINTMENTS
    });
  }
}
