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

// Modern color palette
const COLORS = {
  primary: '#8b5cf6', // purple-500
  success: '#10b981', // emerald-500
  warning: '#f59e0b', // amber-500
  danger: '#ef4444', // red-500
  info: '#3b82f6', // blue-500
  neutral: '#64748b', // slate-500
  bg: '#1e293b' // slate-800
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
        <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg shadow-xl">
          <p className="text-slate-300 text-sm font-semibold mb-1">{label}</p>
          <p className="text-white font-bold">
            {payload[0].value} <span className="text-slate-500 text-xs font-normal">calls</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 mb-8">
      
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-4">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-purple-500/10 rounded-lg">
            <TrendingUp className="h-5 w-5 text-purple-400" />
          </div>
          <h2 className="text-lg font-bold text-white">Call Analytics Overview</h2>
        </div>
        
        {/* Date Filter */}
        <div className="flex items-center space-x-3 bg-slate-900/40 p-1.5 rounded-xl border border-slate-800/80">
          <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider pl-2 hidden sm:block">Date:</label>
          <div className="relative flex items-center">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-3 pr-8 py-1.5 bg-slate-950 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-lg text-xs text-white outline-none transition duration-200 [color-scheme:dark]"
            />
            {selectedDate && (
              <button 
                onClick={() => setSelectedDate('')} 
                className="absolute right-2 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                title="Clear Date"
              >
                <XCircle className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="w-full h-64 flex items-center justify-center bg-[#13161c]/80 border border-slate-800/80 rounded-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
        </div>
      ) : !data ? (
        <div className="bg-[#13161c]/40 border border-slate-800/50 border-dashed rounded-2xl py-14 text-center text-slate-400 space-y-3">
          <CalendarDays className="h-10 w-10 mx-auto text-slate-600" />
          <div>
            <h3 className="font-bold text-slate-300 text-sm">No Analytics Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              There is no call summary data available for {selectedDate ? `the selected date (${selectedDate})` : 'your database'}.
            </p>
          </div>
          {selectedDate && (
            <button
              onClick={() => setSelectedDate('')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700/80 border border-slate-700 rounded-xl text-xs font-semibold text-slate-300 transition cursor-pointer"
            >
              Clear Date Filter
            </button>
          )}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-gradient-to-br from-slate-900 to-[#13161c] border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden group">
              <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl transition-all group-hover:bg-blue-500/20" />
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Calls Analyzed</p>
                  <h3 className="text-3xl font-bold text-white mt-1">{data.totalCalls}</h3>
                </div>
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <PhoneCall className="h-5 w-5 text-blue-400" />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-[#13161c] border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden group">
              <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl transition-all group-hover:bg-amber-500/20" />
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Avg Customer Rating</p>
                  <div className="flex items-end space-x-2 mt-1">
                    <h3 className="text-3xl font-bold text-white">{data.averageCustomerRating}</h3>
                    <span className="text-slate-500 text-sm mb-1">/ 5.0</span>
                  </div>
                </div>
                <div className="p-2 bg-amber-500/20 rounded-lg">
                  <Star className="h-5 w-5 text-amber-400" />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-[#13161c] border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden group">
              <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl transition-all group-hover:bg-purple-500/20" />
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Follow-ups Required</p>
                  <h3 className="text-3xl font-bold text-white mt-1">{data.followupsRequired}</h3>
                </div>
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-purple-400" />
                </div>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-bottom-6 duration-700">
            
            {/* Bar Chart: Call Outcomes */}
            <div className="bg-[#13161c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg">
              <h3 className="text-sm font-semibold text-slate-300 mb-6 flex items-center">
                <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2" />
                Call Outcomes
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={outcomeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{fill: '#1e293b', opacity: 0.4}} />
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
            <div className="bg-[#13161c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg grid grid-cols-2 gap-4">
              
              <div className="flex flex-col items-center">
                <h3 className="text-sm font-semibold text-slate-300 mb-2 w-full text-left flex items-center">
                  <Clock className="h-3.5 w-3.5 mr-1.5 text-slate-400" /> Urgency Breakdown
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
                <div className="flex justify-center flex-wrap gap-2 text-[10px] text-slate-400 w-full mt-2">
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-red-500 mr-1"/>High ({data.highUrgency})</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-amber-500 mr-1"/>Med ({data.mediumUrgency})</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-emerald-500 mr-1"/>Low ({data.lowUrgency})</div>
                </div>
              </div>

              <div className="flex flex-col items-center border-l border-slate-800/80 pl-4">
                <h3 className="text-sm font-semibold text-slate-300 mb-2 w-full text-left flex items-center">
                  <Star className="h-3.5 w-3.5 mr-1.5 text-slate-400" /> Sentiment Analysis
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
                <div className="flex justify-center flex-wrap gap-2 text-[10px] text-slate-400 w-full mt-2">
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-emerald-500 mr-1"/>Pos ({data.positiveSentiment})</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-slate-500 mr-1"/>Neu ({data.neutralSentiment})</div>
                  <div className="flex items-center"><div className="w-2 h-2 rounded-full bg-red-500 mr-1"/>Neg ({data.negativeSentiment})</div>
                </div>
              </div>

            </div>

          </div>
        </>
      )}
    </div>
  );
}
