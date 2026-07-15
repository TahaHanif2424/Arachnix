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
import AnalyticsDashboard from '../components/AnalyticsDashboard';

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
        // Encode URL to pass to API if testing a temporary custom webhook
        url += `?mock=false`; // We want to force live API fetch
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
        // Search filter (name, phone, provider)
        const query = searchQuery.toLowerCase();
        const matchesSearch = 
          appt.customer_name?.toLowerCase().includes(query) ||
          appt.phone?.includes(query) ||
          appt.provider?.toLowerCase().includes(query);

        // Status filter
        const matchesStatus = 
          statusFilter === 'all' || 
          appt.appointment_status?.toLowerCase() === statusFilter.toLowerCase();

        // Provider filter
        const matchesProvider = 
          providerFilter === 'all' || 
          appt.provider === providerFilter;

        // Date filter logic (created_at range)
        let matchesDate = true;
        if (appt.created_at) {
          const apptDate = new Date(appt.created_at);
          // Set hours to 0 to compare only dates
          const apptTime = apptDate.getTime();
          
          if (startDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            if (apptTime < start.getTime()) {
              matchesDate = false;
            }
          }
          if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            if (apptTime > end.getTime()) {
              matchesDate = false;
            }
          }
        } else {
          // If no created_at field is present and dates are set, it doesn't match
          if (startDate || endDate) {
            matchesDate = false;
          }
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
    
    // Appointments created today (July 14, 2026 is the base context time)
    const todayStr = '2026-07-14';
    const newToday = appointments.filter(a => a.created_at && a.created_at.startsWith(todayStr)).length;

    return {
      total,
      bookingRate,
      newToday,
      uniqueProvidersCount: uniqueProviders.length
    };
  }, [appointments, uniqueProviders]);

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
  };

  const handleApplyCustomWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (testWebhookUrl.trim()) {
      // For frontend mock simulation if user provides a workflow url
      // Since they are doing it client side, we store webhook url in localStorage
      // and call the API Route using custom headers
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

  // Load custom webhook from localStorage on mount
  useEffect(() => {
    const savedUrl = localStorage.getItem('n8n_custom_webhook_url');
    if (savedUrl) {
      setTestWebhookUrl(savedUrl);
      setCustomWebhookApplied(true);
      fetchAppointments(savedUrl);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0d0f14] text-[#e2e8f0] font-sans antialiased selection:bg-purple-500/30 selection:text-purple-200">
      
      {/* Background Decorative Gradients */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl -z-10 animate-pulse duration-10000" />
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-3xl -z-10 animate-pulse duration-7000" />
      <div className="absolute bottom-10 left-1/3 w-80 h-80 bg-teal-600/5 rounded-full blur-3xl -z-10" />

      {/* TOP HEADER & SOURCE INDICATOR */}
      <header className="sticky top-0 z-40 bg-[#0d0f14]/85 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-xl shadow-lg shadow-purple-500/20">
            <Layers className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              n8n FlowSync
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">Appointment Integration Monitor</p>
          </div>
        </div>

        {/* Sync / Source Banner */}
        <div className="flex items-center space-x-3">
          {/* Badge */}
          <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 ${
            source === 'n8n' || source === 'supabase'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.05)]' 
              : source === 'mock_fallback'
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
          }`}>
            <span className={`h-2.5 w-2.5 rounded-full relative flex`}>
              {(source === 'n8n' || source === 'supabase') && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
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

          {/* Quick Config Button */}
          <button
            onClick={() => setShowConfigModal(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 hover:border-slate-600 text-xs font-medium text-slate-200 transition-all cursor-pointer"
          >
            <Database className="h-3.5 w-3.5 text-purple-400" />
            <span>Configure Endpoint</span>
          </button>

          {/* Reload Button */}
          <button
            onClick={() => fetchAppointments(testWebhookUrl)}
            disabled={loading}
            className="p-1.5 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 rounded-lg text-slate-300 hover:text-white transition-all cursor-pointer disabled:opacity-40"
            title="Refresh Webhook Data"
          >
            <RefreshCw className={`h-4.5 w-4.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* CORE LAYOUT */}
      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8 flex-grow">
        
        {/* Banner for Mock Fallbacks */}
        {(source === 'mock_fallback' || source === 'mock') && (
          <div className="bg-gradient-to-r from-indigo-950/60 to-purple-950/60 border border-indigo-500/20 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl -z-10" />
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-indigo-300 font-semibold text-sm">
                  <Sparkles className="h-4 w-4 text-purple-400" />
                  <span>Interactive Live Mock Mode</span>
                </div>
                <p className="text-xs text-slate-300 max-w-2xl">
                  {connectionError 
                    ? `Unable to reach database (${connectionError}). Displaying high-fidelity mock data.`
                    : "Displaying interactive demo data. Connect your Supabase database by setting the environment variables in your local environment."}
                </p>
              </div>
              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <button
                  onClick={() => setShowConfigModal(true)}
                  className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/20 cursor-pointer"
                >
                  Connect Webhook
                </button>
                {customWebhookApplied && (
                  <button
                    onClick={handleRemoveCustomWebhook}
                    className="w-full sm:w-auto px-4 py-2 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Reset to Default
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ANALYTICS DASHBOARD SECTION */}
        <AnalyticsDashboard />

        {/* KPI CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Total Appointments */}
          <div className="bg-[#13161c]/80 border border-slate-800/70 rounded-2xl p-5 flex items-center justify-between shadow-lg relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Bookings</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-white">
                  {loading ? '...' : stats.total}
                </span>
                <span className="text-xs text-slate-400">records</span>
              </div>
            </div>
            <div className="p-3 bg-purple-500/10 rounded-xl group-hover:scale-105 transition-transform duration-300">
              <Calendar className="h-6 w-6 text-purple-400" />
            </div>
          </div>

          {/* Card 2: Booked Rate */}
          <div className="bg-[#13161c]/80 border border-slate-800/70 rounded-2xl p-5 flex items-center justify-between shadow-lg relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Booked Status Rate</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-white">
                  {loading ? '...' : `${stats.bookingRate}%`}
                </span>
                <span className="text-xs text-emerald-400 font-medium">
                  {statusStats.booked} confirmed
                </span>
              </div>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl group-hover:scale-105 transition-transform duration-300">
              <CheckCircle className="h-6 w-6 text-emerald-400" />
            </div>
          </div>

          {/* Card 3: Providers Active */}
          <div className="bg-[#13161c]/80 border border-slate-800/70 rounded-2xl p-5 flex items-center justify-between shadow-lg relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Providers</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-white">
                  {loading ? '...' : stats.uniqueProvidersCount}
                </span>
                <span className="text-xs text-slate-400">specialists</span>
              </div>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-xl group-hover:scale-105 transition-transform duration-300">
              <User className="h-6 w-6 text-blue-400" />
            </div>
          </div>

          {/* Card 4: New Today */}
          <div className="bg-[#13161c]/80 border border-slate-800/70 rounded-2xl p-5 flex items-center justify-between shadow-lg relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Synced July 14, 2026</span>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl font-bold tracking-tight text-white">
                  {loading ? '...' : stats.newToday}
                </span>
                <span className="text-xs text-purple-400 font-medium">Created Today</span>
              </div>
            </div>
            <div className="p-3 bg-indigo-500/10 rounded-xl group-hover:scale-105 transition-transform duration-300">
              <Clock className="h-6 w-6 text-indigo-400" />
            </div>
          </div>
        </section>

        {/* FILTERS PANEL */}
        <section className="bg-[#13161c]/80 border border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-2">
              <SlidersHorizontal className="h-4.5 w-4.5 text-purple-400" />
              <h2 className="font-bold text-sm text-slate-200">Search & Filters</h2>
            </div>
            <button
              onClick={handleResetFilters}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold transition cursor-pointer"
            >
              Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4.5">
            {/* Search Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Customer, phone, doctor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-900/60 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-xs text-white placeholder-slate-500 outline-none transition duration-200"
                />
              </div>
            </div>

            {/* Provider Filter */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Provider / Doctor</label>
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-xs text-white outline-none transition duration-200"
              >
                <option value="all">All Providers</option>
                {uniqueProviders.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Start Date */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Created From</label>
              <div className="relative">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-xs text-white outline-none transition duration-200 [color-scheme:dark]"
                />
              </div>
            </div>

            {/* End Date */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Created To</label>
              <div className="relative">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900/60 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-xs text-white outline-none transition duration-200 [color-scheme:dark]"
                />
              </div>
            </div>
          </div>

          {/* Status Quick Filters Tab Row */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-2">Status:</span>
            
            {[
              { id: 'all', label: 'All Bookings', count: statusStats.all, color: 'text-purple-400' },
              { id: 'booked', label: 'Booked', count: statusStats.booked, color: 'text-emerald-400 bg-emerald-500/10' },
              { id: 'pending', label: 'Pending', count: statusStats.pending, color: 'text-amber-400 bg-amber-500/10' },
              { id: 'completed', label: 'Completed', count: statusStats.completed, color: 'text-blue-400 bg-blue-500/10' },
              { id: 'cancelled', label: 'Cancelled', count: statusStats.cancelled, color: 'text-rose-400 bg-rose-500/10' },
            ].map(tab => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/15'
                      : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                    isActive ? 'bg-purple-500 text-purple-100' : 'bg-slate-800 text-slate-400'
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
            <div className="flex items-center space-x-2 text-slate-400 text-xs">
              <span>Showing</span>
              <span className="font-semibold text-white">{filteredAppointments.length}</span>
              <span>of</span>
              <span>{appointments.length} appointments</span>
            </div>

            {/* Sort Toggle */}
            <button
              onClick={toggleSortOrder}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-400 hover:text-white transition duration-200 cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Created {sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
            </button>
          </div>

          {loading ? (
            /* SKELETON LOADER */
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-[#13161c]/50 border border-slate-800/50 rounded-2xl p-5 animate-pulse flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-11 h-11 bg-slate-800 rounded-full" />
                    <div className="space-y-2">
                      <div className="h-4 w-32 bg-slate-800 rounded" />
                      <div className="h-3 w-20 bg-slate-800 rounded" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 w-full md:w-auto">
                    <div className="h-4 w-28 bg-slate-800 rounded" />
                    <div className="h-4 w-24 bg-slate-800 rounded" />
                    <div className="h-6 w-16 bg-slate-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            /* ERROR MESSAGE */
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-8 text-center text-rose-300 space-y-4">
              <AlertCircle className="h-10 w-10 mx-auto text-rose-400 animate-bounce" />
              <div>
                <h3 className="font-bold text-base">Fetch Failure</h3>
                <p className="text-xs text-rose-400/90 mt-1">{error}</p>
              </div>
              <button
                onClick={() => fetchAppointments(testWebhookUrl)}
                className="px-4 py-2 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Retry Request
              </button>
            </div>
          ) : filteredAppointments.length === 0 ? (
            /* EMPTY STATE */
            <div className="bg-[#13161c]/40 border border-slate-800/50 border-dashed rounded-2xl py-14 text-center text-slate-400 space-y-3">
              <CalendarDays className="h-10 w-10 mx-auto text-slate-600" />
              <div>
                <h3 className="font-bold text-slate-300 text-sm">No Appointments Found</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  No records match your active search terms, status filters, or selected date range.
                </p>
              </div>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700/80 border border-slate-700 rounded-xl text-xs font-semibold text-slate-300 transition cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            /* LIST CONTENT */
            <div className="space-y-3">
              {filteredAppointments.map(appt => {
                const isBooked = appt.appointment_status?.toLowerCase() === 'booked';
                const isCancelled = appt.appointment_status?.toLowerCase() === 'cancelled';
                const isCompleted = appt.appointment_status?.toLowerCase() === 'completed';
                const isPending = appt.appointment_status?.toLowerCase() === 'pending';

                // Initial for profile badge
                const initial = appt.customer_name ? appt.customer_name.charAt(0) : '?';
                
                // Color palette lookup for provider badge
                const providerColor = appt.provider === 'Dr. Acosta' 
                  ? 'bg-purple-500/10 text-purple-400 border-purple-500/25'
                  : appt.provider === 'Dr. Patel'
                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/25'
                  : appt.provider === 'Dr. Jenkins'
                  ? 'bg-teal-500/10 text-teal-400 border-teal-500/25'
                  : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25';

                // Format created_at date
                const formattedDateStr = appt.created_at 
                  ? new Date(appt.created_at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'No Timestamp';

                return (
                  <div
                    key={appt.id}
                    onClick={() => setSelectedAppt(appt)}
                    className="bg-[#13161c]/80 border border-slate-800/80 rounded-2xl p-4 sm:p-5 hover:bg-[#181c25]/85 hover:border-purple-500/40 hover:shadow-lg hover:shadow-purple-500/5 transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer group"
                  >
                    
                    {/* User profile and details */}
                    <div className="flex items-center space-x-3.5 w-full md:w-auto">
                      <div className="h-11 w-11 rounded-full bg-gradient-to-tr from-indigo-600/70 to-purple-600/70 flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-600/10 shrink-0">
                        {initial}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-sm text-slate-100 group-hover:text-purple-300 transition duration-200 truncate">
                            {appt.customer_name}
                          </h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold shrink-0 ${
                            isBooked ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            isCancelled ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                            isCompleted ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                            'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}>
                            {appt.appointment_status || 'unknown'}
                          </span>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400 text-xs mt-0.5">
                          <a 
                            href={`tel:${appt.phone}`}
                            onClick={(e) => e.stopPropagation()} // Prevent modal trigger
                            className="flex items-center space-x-1 hover:text-slate-200 transition"
                          >
                            <Phone className="h-3 w-3 text-slate-500" />
                            <span>{appt.phone}</span>
                          </a>
                          <div className="hidden sm:inline text-slate-600">•</div>
                          <div className="flex items-center space-x-1">
                            <Clock className="h-3 w-3 text-slate-500" />
                            <span className="text-slate-300 font-medium">Scheduled: {appt.scheduled_time}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Metadata, provider and action */}
                    <div className="flex flex-wrap items-center gap-3.5 w-full md:w-auto md:justify-end shrink-0 border-t border-slate-800/60 md:border-t-0 pt-3 md:pt-0">
                      
                      {/* Provider badge */}
                      <span className={`px-2.5 py-1 text-xs font-semibold rounded-lg border ${providerColor}`}>
                        {appt.provider}
                      </span>

                      {/* Sync actions if present */}
                      {appt.calendar_action && (
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${
                          appt.calendar_action === 'created' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                          appt.calendar_action === 'removed' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                          'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}>
                          Sync: {appt.calendar_action}
                        </span>
                      )}

                      {/* Created timestamp */}
                      <div className="flex items-center space-x-1 text-slate-500 text-xs md:text-right md:flex-col md:items-end">
                        <span className="text-[10px] text-slate-400">Created:</span>
                        <span className="font-medium text-slate-300">{formattedDateStr}</span>
                      </div>

                      {/* Detail arrow icon */}
                      <ChevronRight className="h-5 w-5 text-slate-600 group-hover:text-purple-400 group-hover:translate-x-0.5 transition duration-200 hidden md:block" />
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-900 bg-slate-950/60 py-6 text-center text-slate-500 text-xs mt-12">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p>© 2026 n8n FlowSync Board. Designed for automation and web excellence.</p>
          <p className="text-[10px] text-slate-600">Active context timestamp: July 14, 2026</p>
        </div>
      </footer>

      {/* INTERACTIVE APPOINTMENT DETAIL DRAWER / MODAL */}
      {selectedAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          {/* Overlay background */}
          <div 
            onClick={() => setSelectedAppt(null)}
            className="absolute inset-0 bg-[#06080b]/80 backdrop-blur-sm transition-opacity duration-300" 
          />
          
          {/* Drawer content panel */}
          <div className="relative w-full max-w-lg h-full bg-[#0d0f14] border-l border-slate-800 shadow-2xl p-6 overflow-y-auto flex flex-col justify-between animate-in slide-in-from-right duration-300">
            
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-850 pb-4">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-purple-400 uppercase">Appointment Sync Logs</span>
                  <h3 className="text-lg font-bold text-white mt-0.5">Booking Details</h3>
                </div>
                <button
                  onClick={() => setSelectedAppt(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              {/* Status Header Block */}
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 flex items-center space-x-4">
                <div className="h-12 w-12 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
                  <Activity className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">Status: {selectedAppt.appointment_status}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sync Action: {selectedAppt.calendar_action ? `Calendar synchronization action executed: ${selectedAppt.calendar_action}` : 'None'}
                  </p>
                </div>
              </div>

              {/* Data Table */}
              <div className="space-y-4">
                <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Sync Mapping Keys</h4>
                
                <div className="bg-slate-900/40 border border-slate-800/50 rounded-2xl divide-y divide-slate-800/60">
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-slate-400">Record ID</span>
                    <span className="font-mono text-white bg-slate-800 px-1.5 py-0.5 rounded">{selectedAppt.id}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-slate-400">Customer Name</span>
                    <span className="font-semibold text-slate-100">{selectedAppt.customer_name}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-slate-400">Phone Number</span>
                    <a href={`tel:${selectedAppt.phone}`} className="font-semibold text-purple-400 hover:underline">{selectedAppt.phone}</a>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-slate-400">Assigned Provider</span>
                    <span className="font-semibold text-slate-100">{selectedAppt.provider}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-slate-400">Scheduled Time</span>
                    <span className="font-semibold text-slate-100">{selectedAppt.scheduled_time}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-slate-400">Calendar Action</span>
                    <span className="font-mono text-amber-400">{selectedAppt.calendar_action || 'null'}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 text-xs">
                    <span className="text-slate-400">Created Timestamp</span>
                    <span className="font-mono text-slate-300">{selectedAppt.created_at}</span>
                  </div>
                </div>
              </div>

              {/* JSON representation */}
              <div className="space-y-2">
                <div className="flex items-center space-x-1.5">
                  <FileText className="h-4 w-4 text-purple-400" />
                  <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Raw JSON Payload (n8n Output)</h4>
                </div>
                <pre className="bg-slate-950 border border-slate-850 rounded-2xl p-4 text-[10.5px] font-mono text-emerald-400 overflow-x-auto shadow-inner leading-relaxed">
                  {JSON.stringify(selectedAppt, null, 2)}
                </pre>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="pt-6 mt-6 border-t border-slate-850 flex items-center gap-3">
              <button
                onClick={() => {
                  alert(`Testing workflow calendar sync callback for ID ${selectedAppt.id}...`);
                }}
                className="flex-1 px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/10 cursor-pointer text-center"
              >
                Trigger Calendar Sync
              </button>
              <button
                onClick={() => setSelectedAppt(null)}
                className="flex-1 px-4 py-2.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer text-center"
              >
                Close Drawer
              </button>
            </div>

          </div>
        </div>
      )}

      {/* WEBHOOK CONFIGURATION MODAL */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setShowConfigModal(false)} className="absolute inset-0 bg-[#06080b]/90 backdrop-blur-sm" />
          
          <div className="relative w-full max-w-md bg-[#0d0f14] border border-slate-800 shadow-2xl rounded-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-850 pb-3">
              <div className="flex items-center space-x-2">
                <Database className="h-5 w-5 text-purple-400" />
                <h3 className="font-bold text-sm text-white">Configure n8n Webhook</h3>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Paste your n8n workflow's production or test webhook trigger URL. The server will call this URL to retrieve the appointments payload.
            </p>

            <form onSubmit={handleApplyCustomWebhook} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Webhook Endpoint URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://primary-production.n8n.cloud/webhook/.../appointments"
                  value={testWebhookUrl}
                  onChange={(e) => setTestWebhookUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl text-xs text-white placeholder-slate-600 outline-none transition"
                />
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3.5 text-[11px] text-slate-400 leading-relaxed space-y-1.5">
                <span className="font-bold text-slate-300 block">Expected Response Schema:</span>
                <p>An array of objects matching the layout:</p>
                <pre className="font-mono text-purple-300 bg-slate-950 p-1.5 rounded text-[10px] overflow-x-auto">
{`[{
  "id": 4,
  "customer_name": "Shannon Sand",
  "phone": "2067399644",
  "provider": "Dr. Acosta",
  "scheduled_time": "Monday 11:00 AM",
  "appointment_status": "booked",
  "calendar_action": null,
  "created_at": "2026-07-14T18:11:47"
}]`}
                </pre>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/15 cursor-pointer text-center"
                >
                  Apply & Connect
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="flex-1 px-4 py-2.5 bg-slate-850 border border-slate-800 text-slate-300 hover:bg-slate-800 rounded-xl text-xs font-bold transition cursor-pointer text-center"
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
