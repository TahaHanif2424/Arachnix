'use client';

import React, { useEffect, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  PhoneCall, Star, AlertTriangle, Clock, TrendingUp, CalendarDays, XCircle
} from 'lucide-react';
import { AnalyticsData } from '../app/api/analytics/route';

// Modern light theme color palette
const COLORS = {
  primary: '#6366f1', // indigo-500
  success: '#10b981', // emerald-500
  warning: '#f59e0b', // amber-500
  danger: '#ef4444', // red-500
  info: '#3b82f6', // blue-500
  neutral: '#9ca3af', // gray-400
  bg: '#ffffff' 
};

export default function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>('');

  useEffect(() => {
    async function fetchAnalytics() {
      setLoading(true);
      try {
        const url = selectedDate ? `/api/analytics?date=${selectedDate}` : '/api/analytics';
        const res = await fetch(url);
        const json = await res.json();
        if (json.success && json.data && json.data.length > 0) {
          setData(json.data[0]);
        } else {
          setData(null);
        }
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, [selectedDate]);

  // Transform data for charts
  const outcomeData = data ? [
    { name: 'Booked', value: data.appointmentBooked, fill: COLORS.success },
    { name: 'Rescheduled', value: data.appointmentRescheduled, fill: COLORS.warning },
    { name: 'Cancelled', value: data.appointmentCancelled, fill: COLORS.danger },
    { name: 'Other', value: data.others, fill: COLORS.neutral },
  ] : [];

  const urgencyData = data ? [
    { name: 'High', value: data.highUrgency, fill: COLORS.danger },
    { name: 'Medium', value: data.mediumUrgency, fill: COLORS.warning },
    { name: 'Low', value: data.lowUrgency, fill: COLORS.success },
  ] : [];

  const sentimentData = data ? [
    { name: 'Positive', value: data.positiveSentiment, fill: COLORS.success },
    { name: 'Neutral', value: data.neutralSentiment, fill: COLORS.neutral },
    { name: 'Negative', value: data.negativeSentiment, fill: COLORS.danger },
  ] : [];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 p-3 rounded-lg shadow-xl">
          <p className="text-gray-600 text-sm font-semibold mb-1">{label}</p>
          <p className="text-gray-900 font-bold">
            {payload[0].value} <span className="text-gray-500 text-xs font-normal">calls</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 mb-8">
      
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-200 pb-4 gap-4">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <TrendingUp className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Analytics Overview</h2>
            <p className="text-xs text-gray-500">Summary metrics for your workflow</p>
          </div>
        </div>
        
        {/* Date Filter */}
        <div className="flex items-center space-x-3 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm">
          <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider pl-2 hidden sm:block">Date:</label>
          <div className="relative flex items-center">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-3 pr-8 py-1.5 bg-gray-50 border border-gray-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm text-gray-900 outline-none transition duration-200"
            />
            {selectedDate && (
              <button 
                onClick={() => setSelectedDate('')} 
                className="absolute right-2 text-gray-400 hover:text-red-500 transition cursor-pointer"
                title="Clear Date"
              >
                <XCircle className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="w-full h-64 flex items-center justify-center bg-white border border-gray-200 rounded-2xl shadow-sm">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : !data ? (
        <div className="bg-gray-50 border border-gray-200 border-dashed rounded-2xl py-16 text-center text-gray-500 space-y-3">
          <CalendarDays className="h-10 w-10 mx-auto text-gray-400" />
          <div>
            <h3 className="font-bold text-gray-900 text-sm">No Analytics Found</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              There is no call summary data available for {selectedDate ? `the selected date (${selectedDate})` : 'your database'}.
            </p>
          </div>
          {selectedDate && (
            <button
              onClick={() => setSelectedDate('')}
              className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 transition cursor-pointer shadow-sm mt-4"
            >
              Clear Date Filter
            </button>
          )}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Total Calls Analyzed</p>
                  <h3 className="text-3xl font-bold text-gray-900 mt-2">{data.totalCalls}</h3>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <PhoneCall className="h-6 w-6" />
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Avg Customer Rating</p>
                  <div className="flex items-end space-x-2 mt-2">
                    <h3 className="text-3xl font-bold text-gray-900">{data.averageCustomerRating}</h3>
                    <span className="text-gray-400 text-sm mb-1 font-medium">/ 5.0</span>
                  </div>
                </div>
                <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
                  <Star className="h-6 w-6" />
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Follow-ups Required</p>
                  <h3 className="text-3xl font-bold text-gray-900 mt-2">{data.followupsRequired}</h3>
                </div>
                <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                  <AlertTriangle className="h-6 w-6" />
                </div>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-bottom-6 duration-700">
            
            {/* Bar Chart: Call Outcomes */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 mb-6 flex items-center">
                <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
                Call Outcomes
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={outcomeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{fill: '#f9fafb', opacity: 0.6}} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {outcomeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie Charts: Urgency & Sentiment */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm grid grid-cols-2 gap-4">
              
              <div className="flex flex-col items-center">
                <h3 className="text-sm font-bold text-gray-900 mb-2 w-full text-center flex items-center justify-center">
                  <Clock className="h-4 w-4 mr-1.5 text-gray-400" /> Urgency
                </h3>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip content={<CustomTooltip />} />
                      <Pie
                        data={urgencyData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {urgencyData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Custom Legend */}
                <div className="flex justify-center flex-wrap gap-2 text-xs text-gray-600 w-full mt-2 font-medium">
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-red-500 mr-1"/>High</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-amber-500 mr-1"/>Med</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-emerald-500 mr-1"/>Low</div>
                </div>
              </div>

              <div className="flex flex-col items-center border-l border-gray-100 pl-4">
                <h3 className="text-sm font-bold text-gray-900 mb-2 w-full text-center flex items-center justify-center">
                  <Star className="h-4 w-4 mr-1.5 text-gray-400" /> Sentiment
                </h3>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip content={<CustomTooltip />} />
                      <Pie
                        data={sentimentData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {sentimentData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Custom Legend */}
                <div className="flex justify-center flex-wrap gap-2 text-xs text-gray-600 w-full mt-2 font-medium">
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-emerald-500 mr-1"/>Pos</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-gray-400 mr-1"/>Neu</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-red-500 mr-1"/>Neg</div>
                </div>
              </div>

            </div>

          </div>
        </>
      )}
    </div>
  );
}
