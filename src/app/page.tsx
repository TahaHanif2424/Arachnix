'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { 
  Calendar, 
  Search, 
  User, 
  Phone, 
  Clock, 
  RefreshCw, 
  Layers, 
  Activity, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  FileText, 
  ChevronRight, 
  ExternalLink,
  SlidersHorizontal,
  Plus,
  HelpCircle,
  Database,
  ArrowUpDown,
  CalendarDays,
  Sparkles
} from 'lucide-react';
import { Appointment } from './api/appointments/route';

export default function AppointmentDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'n8n' | 'mock' | 'mock_fallback' | 'supabase'>('mock');
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Filters State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  
  // Interaction State
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [testWebhookUrl, setTestWebhookUrl] = useState<string>('');
  const [customWebhookApplied, setCustomWebhookApplied] = useState<boolean>(false);
  
  // Sort State
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Fetch appointments from API
  const fetchAppointments = async (customUrl?: string) => {
    setLoading(true);
    setError(null);
    setConnectionError(null);
    try {
      let url = '/api/appointments';
      if (customUrl) {
        url += `?mock=false`;
      }
      
      const headers: HeadersInit = {};
      if (customUrl) {
        headers['x-custom-webhook-url'] = customUrl;
      }

      const res = await fetch(url, { headers });
      const responseData = await res.json();

      if (responseData.success) {
        setAppointments(responseData.data);
        setSource(responseData.source);
        if (responseData.error) {
          setConnectionError(responseData.error);
        }
      } else {
        throw new Error(responseData.error || 'Failed to fetch data');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching appointments');
      setSource('mock');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  // Reset Filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setStatusFilter('all');
    setProviderFilter('all');
  };

  // Extract unique providers for filter dropdown
  const uniqueProviders = useMemo(() => {
    const providers = new Set(appointments.map(a => a.provider).filter(Boolean));
    return Array.from(providers);
  }, [appointments]);

  // Handle status count calculator
  const statusStats = useMemo(() => {
    const stats = {
      all: appointments.length,
      booked: 0,
      pending: 0,
      completed: 0,
      cancelled: 0,
    };
    appointments.forEach(appt => {
      const status = appt.appointment_status?.toLowerCase();
      if (status === 'booked') stats.booked++;
      else if (status === 'pending') stats.pending++;
      else if (status === 'completed') stats.completed++;
      else if (status === 'cancelled') stats.cancelled++;
    });
    return stats;
  }, [appointments]);

  // Filter and Sort Data
  const filteredAppointments = useMemo(() => {
    return appointments
      .filter(appt => {
        const query = searchQuery.toLowerCase();
        const matchesSearch = 
          appt.customer_name?.toLowerCase().includes(query) ||
          appt.phone?.includes(query) ||
          appt.provider?.toLowerCase().includes(query);

        const matchesStatus = 
          statusFilter === 'all' || 
          appt.appointment_status?.toLowerCase() === statusFilter.toLowerCase();

        const matchesProvider = 
          providerFilter === 'all' || 
          appt.provider === providerFilter;

        let matchesDate = true;
        if (appt.created_at) {
          const apptDate = new Date(appt.created_at);
          const apptTime = apptDate.getTime();
          
          if (startDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            if (apptTime < start.getTime()) matchesDate = false;
          }
          if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            if (apptTime > end.getTime()) matchesDate = false;
          }
        } else {
          if (startDate || endDate) matchesDate = false;
        }

        return matchesSearch && matchesStatus && matchesProvider && matchesDate;
      })
      .sort((a, b) => {
        const dateA = new Date(a.created_at || 0).getTime();
        const dateB = new Date(b.created_at || 0).getTime();
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
  }, [appointments, searchQuery, statusFilter, providerFilter, startDate, endDate, sortOrder]);

  // Statistics cards logic
  const stats = useMemo(() => {
    const total = appointments.length;
    const booked = appointments.filter(a => a.appointment_status === 'booked').length;
    const bookingRate = total > 0 ? Math.round((booked / total) * 100) : 0;
    const todayStr = '2026-07-14';
    const newToday = appointments.filter(a => a.created_at && a.created_at.startsWith(todayStr)).length;

    return { total, bookingRate, newToday, uniqueProvidersCount: uniqueProviders.length };
  }, [appointments, uniqueProviders]);

  const toggleSortOrder = () => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');

  const handleApplyCustomWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (testWebhookUrl.trim()) {
      localStorage.setItem('n8n_custom_webhook_url', testWebhookUrl.trim());
      setCustomWebhookApplied(true);
      fetchAppointments(testWebhookUrl.trim());
      setShowConfigModal(false);
    }
  };

  const handleRemoveCustomWebhook = () => {
    localStorage.removeItem('n8n_custom_webhook_url');
    setTestWebhookUrl('');
    setCustomWebhookApplied(false);
    fetchAppointments();
  };

  useEffect(() => {
    const savedUrl = localStorage.getItem('n8n_custom_webhook_url');
    if (savedUrl) {
      setTestWebhookUrl(savedUrl);
      setCustomWebhookApplied(true);
      fetchAppointments(savedUrl);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50/30 text-gray-900 font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-900">
      
      {/* TOP HEADER */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Appointments
            </h1>
            <p className="text-xs text-gray-500 font-medium">Manage your synchronized bookings</p>
          </div>
        </div>

        {/* Sync / Source Banner */}
        <div className="flex items-center space-x-3">
          {/* Badge */}
          <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 ${
            source === 'n8n' || source === 'supabase'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
              : source === 'mock_fallback'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
          }`}>
            <span className={`h-2 w-2 rounded-full relative flex`}>
              {(source === 'n8n' || source === 'supabase') && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                (source === 'n8n' || source === 'supabase') ? 'bg-emerald-500' : source === 'mock_fallback' ? 'bg-amber-500' : 'bg-indigo-500'
              }`}></span>
            </span>
            <span>
              {source === 'n8n' 
                ? 'n8n Webhook Live' 
                : source === 'supabase'
                ? 'Supabase Live'
                : source === 'mock_fallback' 
                ? 'Demo Data (Offline)' 
                : 'Demo Playground'}
            </span>
          </div>

          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-gray-200 text-xs font-medium text-gray-700 transition-all cursor-pointer shadow-sm"
          >
            <Database className="h-3.5 w-3.5 text-indigo-500" />
            <span className="hidden sm:inline">Configure</span>
          </button>

          <button
            onClick={() => fetchAppointments(testWebhookUrl)}
            disabled={loading}
            className="p-1.5 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-gray-600 transition-all cursor-pointer disabled:opacity-50 shadow-sm"
            title="Refresh Data"
          >
            <RefreshCw className={`h-4.5 w-4.5 ${loading ? 'animate-spin text-indigo-500' : ''}`} />
          </button>
        </div>
      </header>

      {/* CORE LAYOUT */}
      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8 flex-grow">
        
        {/* Banner for Mock Fallbacks */}
        {(source === 'mock_fallback' || source === 'mock') && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-indigo-800 font-semibold text-sm">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <span>Interactive Live Mock Mode</span>
                </div>
                <p className="text-xs text-indigo-600/80 max-w-2xl">
                  {connectionError 
                    ? `Unable to reach database (${connectionError}). Displaying high-fidelity mock data.`
                    : "Displaying interactive demo data. Connect your Supabase database by setting the environment variables."}
                </p>
              </div>
              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <button
                  onClick={() => setShowConfigModal(true)}
                  className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  Connect Webhook
                </button>
                {customWebhookApplied && (
                  <button
                    onClick={handleRemoveCustomWebhook}
                    className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* KPI CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Total Bookings</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-gray-900">
                  {loading ? '...' : stats.total}
                </span>
                <span className="text-xs text-gray-400">records</span>
              </div>
            </div>
            <div className="p-3 bg-indigo-50 rounded-xl">
              <Calendar className="h-6 w-6 text-indigo-600" />
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Booked Rate</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-gray-900">
                  {loading ? '...' : `${stats.bookingRate}%`}
                </span>
                <span className="text-xs text-emerald-600 font-medium">
                  {statusStats.booked} confirmed
                </span>
              </div>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl">
              <CheckCircle className="h-6 w-6 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Active Providers</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-gray-900">
                  {loading ? '...' : stats.uniqueProvidersCount}
                </span>
                <span className="text-xs text-gray-400">specialists</span>
              </div>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl">
              <User className="h-6 w-6 text-blue-600" />
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Synced Today</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-gray-900">
                  {loading ? '...' : stats.newToday}
                </span>
                <span className="text-xs text-purple-600 font-medium">Created Today</span>
              </div>
            </div>
            <div className="p-3 bg-purple-50 rounded-xl">
              <Clock className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </section>

        {/* FILTERS PANEL */}
        <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div className="flex items-center space-x-2">
              <SlidersHorizontal className="h-4.5 w-4.5 text-indigo-500" />
              <h2 className="font-bold text-sm text-gray-900">Search & Filters</h2>
            </div>
            <button
              onClick={handleResetFilters}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold transition cursor-pointer"
            >
              Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Customer, phone, doctor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm text-gray-900 placeholder-gray-400 outline-none transition duration-200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Provider / Doctor</label>
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm text-gray-900 outline-none transition duration-200"
              >
                <option value="all">All Providers</option>
                {uniqueProviders.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Created From</label>
              <div className="relative">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-50 border border-gray-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm text-gray-900 outline-none transition duration-200"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Created To</label>
              <div className="relative">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-50 border border-gray-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-sm text-gray-900 outline-none transition duration-200"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mr-2">Status:</span>
            
            {[
              { id: 'all', label: 'All', count: statusStats.all, style: 'text-gray-700 bg-gray-100 border-gray-200' },
              { id: 'booked', label: 'Booked', count: statusStats.booked, style: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
              { id: 'pending', label: 'Pending', count: statusStats.pending, style: 'text-amber-700 bg-amber-50 border-amber-200' },
              { id: 'completed', label: 'Completed', count: statusStats.completed, style: 'text-blue-700 bg-blue-50 border-blue-200' },
              { id: 'cancelled', label: 'Cancelled', count: statusStats.cancelled, style: 'text-rose-700 bg-rose-50 border-rose-200' },
            ].map(tab => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                      : tab.style + ' hover:opacity-80'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    isActive ? 'bg-indigo-500 text-white' : 'bg-white/50'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* LIST & MAIN RESULTS CONTAINER */}
        <section className="space-y-4">
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-gray-500 text-xs">
              <span>Showing</span>
              <span className="font-bold text-gray-900">{filteredAppointments.length}</span>
              <span>of</span>
              <span>{appointments.length} appointments</span>
            </div>

            <button
              onClick={toggleSortOrder}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg hover:bg-gray-100 border border-transparent hover:border-gray-200 text-xs font-medium text-gray-600 transition duration-200 cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Created {sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white border border-gray-200 rounded-2xl p-5 animate-pulse flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-11 h-11 bg-gray-200 rounded-full" />
                    <div className="space-y-2">
                      <div className="h-4 w-32 bg-gray-200 rounded" />
                      <div className="h-3 w-20 bg-gray-200 rounded" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 w-full md:w-auto">
                    <div className="h-4 w-28 bg-gray-200 rounded" />
                    <div className="h-4 w-24 bg-gray-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-700 space-y-4">
              <AlertCircle className="h-10 w-10 mx-auto text-rose-500" />
              <div>
                <h3 className="font-bold text-base">Fetch Failure</h3>
                <p className="text-sm mt-1">{error}</p>
              </div>
              <button
                onClick={() => fetchAppointments(testWebhookUrl)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold transition cursor-pointer"
              >
                Retry Request
              </button>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="bg-gray-50 border border-gray-200 border-dashed rounded-2xl py-14 text-center text-gray-500 space-y-3">
              <CalendarDays className="h-10 w-10 mx-auto text-gray-400" />
              <div>
                <h3 className="font-bold text-gray-900 text-sm">No Appointments Found</h3>
                <p className="text-xs mt-1 max-w-sm mx-auto">
                  No records match your active search terms, status filters, or selected date range.
                </p>
              </div>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 transition cursor-pointer shadow-sm"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map(appt => {
                const isBooked = appt.appointment_status?.toLowerCase() === 'booked';
                const isCancelled = appt.appointment_status?.toLowerCase() === 'cancelled';
                const isCompleted = appt.appointment_status?.toLowerCase() === 'completed';

                const initial = appt.customer_name ? appt.customer_name.charAt(0) : '?';
                
                const providerColor = appt.provider === 'Dr. Acosta' 
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : appt.provider === 'Dr. Patel'
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : appt.provider === 'Dr. Jenkins'
                  ? 'bg-teal-50 text-teal-700 border-teal-200'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200';

                const formattedDateStr = appt.created_at 
                  ? new Date(appt.created_at).toLocaleString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })
                  : 'No Timestamp';

                return (
                  <div
                    key={appt.id}
                    onClick={() => setSelectedAppt(appt)}
                    className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 hover:border-indigo-300 hover:shadow-md transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer group"
                  >
                    
                    <div className="flex items-center space-x-4 w-full md:w-auto">
                      <div className="h-11 w-11 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-sm font-bold shrink-0">
                        {initial}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-sm text-gray-900 group-hover:text-indigo-600 transition duration-200 truncate">
                            {appt.customer_name}
                          </h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold shrink-0 ${
                            isBooked ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            isCancelled ? 'bg-rose-50 text-rose-700 border-rose-200' :
                            isCompleted ? 'bg-blue-50 text-blue-700 border-blue-200' :
                            'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {appt.appointment_status || 'unknown'}
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-gray-500 text-xs">
                          <a 
                            href={`tel:${appt.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center space-x-1 hover:text-indigo-600 transition"
                          >
                            <Phone className="h-3.5 w-3.5 text-gray-400" />
                            <span>{appt.phone}</span>
                          </a>
                          <div className="hidden sm:inline text-gray-300">•</div>
                          <div className="flex items-center space-x-1">
                            <Clock className="h-3.5 w-3.5 text-gray-400" />
                            <span className="font-medium">Scheduled: {appt.scheduled_time}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 w-full md:w-auto md:justify-end shrink-0 border-t border-gray-100 md:border-t-0 pt-3 md:pt-0">
                      
                      <span className={`px-2.5 py-1 text-xs font-semibold rounded-lg border ${providerColor}`}>
                        {appt.provider}
                      </span>

                      {appt.calendar_action && (
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${
                          appt.calendar_action === 'created' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                          appt.calendar_action === 'removed' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          Sync: {appt.calendar_action}
                        </span>
                      )}

                      <div className="flex items-center space-x-1 text-gray-500 text-xs md:text-right md:flex-col md:items-end">
                        <span className="text-[10px] text-gray-400">Created:</span>
                        <span className="font-medium text-gray-600">{formattedDateStr}</span>
                      </div>

                      <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-indigo-500 transition duration-200 hidden md:block" />
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-gray-200 bg-white py-6 text-center text-gray-500 text-xs mt-12">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p>© {new Date().getFullYear()} n8n FlowSync Board. Designed for automation and web excellence.</p>
        </div>
      </footer>

      {/* DRAWER */}
      {selectedAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div onClick={() => setSelectedAppt(null)} className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity duration-300" />
          
          <div className="relative w-full max-w-lg h-full bg-white border-l border-gray-200 shadow-2xl p-6 overflow-y-auto flex flex-col justify-between animate-in slide-in-from-right duration-300">
            
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-indigo-500 uppercase">Appointment Sync Logs</span>
                  <h3 className="text-lg font-bold text-gray-900 mt-0.5">Booking Details</h3>
                </div>
                <button
                  onClick={() => setSelectedAppt(null)}
                  className="p-1 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex items-center space-x-4">
                <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                  <Activity className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">Status: {selectedAppt.appointment_status}</h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Sync Action: {selectedAppt.calendar_action ? `Calendar action: ${selectedAppt.calendar_action}` : 'None'}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-xs text-gray-500 uppercase tracking-wider">Sync Mapping Keys</h4>
                
                <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100">
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-gray-500">Record ID</span>
                    <span className="font-mono text-gray-900 bg-gray-100 px-1.5 py-0.5 rounded">{selectedAppt.id}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-gray-500">Customer Name</span>
                    <span className="font-semibold text-gray-900">{selectedAppt.customer_name}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-gray-500">Phone Number</span>
                    <a href={`tel:${selectedAppt.phone}`} className="font-semibold text-indigo-600 hover:underline">{selectedAppt.phone}</a>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-gray-500">Assigned Provider</span>
                    <span className="font-semibold text-gray-900">{selectedAppt.provider}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-gray-500">Scheduled Time</span>
                    <span className="font-semibold text-gray-900">{selectedAppt.scheduled_time}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-gray-500">Calendar Action</span>
                    <span className="font-mono text-gray-700">{selectedAppt.calendar_action || 'null'}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-gray-500">Created Timestamp</span>
                    <span className="font-mono text-gray-700">{selectedAppt.created_at}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center space-x-1.5">
                  <FileText className="h-4 w-4 text-indigo-500" />
                  <h4 className="font-bold text-xs text-gray-500 uppercase tracking-wider">Raw JSON Payload</h4>
                </div>
                <pre className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-[10.5px] font-mono text-gray-800 overflow-x-auto shadow-inner">
                  {JSON.stringify(selectedAppt, null, 2)}
                </pre>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-gray-100 flex items-center gap-3">
              <button
                onClick={() => alert(`Testing calendar sync for ID ${selectedAppt.id}...`)}
                className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                Trigger Calendar Sync
              </button>
              <button
                onClick={() => setSelectedAppt(null)}
                className="flex-1 px-4 py-2.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WEBHOOK MODAL */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setShowConfigModal(false)} className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" />
          
          <div className="relative w-full max-w-md bg-white border border-gray-200 shadow-2xl rounded-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2">
                <Database className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-gray-900">Configure n8n Webhook</h3>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1 text-gray-400 hover:text-gray-900 rounded-lg cursor-pointer hover:bg-gray-100"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Paste your n8n workflow's production or test webhook trigger URL.
            </p>

            <form onSubmit={handleApplyCustomWebhook} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Webhook Endpoint URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={testWebhookUrl}
                  onChange={(e) => setTestWebhookUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs text-gray-900 placeholder-gray-400 outline-none transition"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  Apply & Connect
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="flex-1 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
