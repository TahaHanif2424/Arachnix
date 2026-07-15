'use client';

import React, { useEffect, useState } from 'react';
import { FollowupData } from '../api/followups/route';
import { 
  Inbox, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  MessageSquareWarning, 
  PhoneCall, 
  User, 
  Star 
} from 'lucide-react';

export default function FollowupsPage() {
  const [followups, setFollowups] = useState<FollowupData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [urgencyFilter, setUrgencyFilter] = useState<string>('all');

  useEffect(() => {
    async function fetchFollowups() {
      try {
        setLoading(true);
        const res = await fetch('/api/followups');
        const json = await res.json();
        if (json.success) {
          setFollowups(json.data);
        } else {
          setError(json.error || 'Failed to fetch follow-ups');
        }
      } catch (err: any) {
        setError(err.message || 'An error occurred');
      } finally {
        setLoading(false);
      }
    }
    fetchFollowups();
  }, []);

  const filteredFollowups = followups.filter(item => {
    if (urgencyFilter === 'all') return true;
    return item.urgency?.toUpperCase() === urgencyFilter.toUpperCase();
  });

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 border-b border-gray-200 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <Inbox className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Action Queue</h1>
            <p className="text-sm text-gray-500">Human follow-ups required from the AI Assistant</p>
          </div>
        </div>

        {/* Urgency Filter */}
        <div className="flex items-center space-x-1 bg-gray-50 p-1 rounded-xl border border-gray-200 shadow-sm">
          {[
            { id: 'all', label: 'All' },
            { id: 'high', label: 'High' },
            { id: 'medium', label: 'Medium' },
            { id: 'low', label: 'Low' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setUrgencyFilter(tab.id)}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                urgencyFilter === tab.id 
                  ? 'bg-white text-indigo-600 shadow-sm border border-gray-200' 
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="w-full h-32 bg-white border border-gray-200 rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-700">
          <AlertCircle className="h-10 w-10 mx-auto text-rose-500 mb-2" />
          <h3 className="font-bold text-base">Fetch Failure</h3>
          <p className="text-sm">{error}</p>
        </div>
      ) : followups.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 border-dashed rounded-2xl py-16 text-center text-gray-500">
          <CheckCircle className="h-12 w-12 mx-auto text-emerald-400 mb-3" />
          <h3 className="font-bold text-gray-900 text-lg">Inbox Zero!</h3>
          <p className="text-sm mt-1 max-w-md mx-auto">
            There are no pending follow-ups required at this time.
          </p>
        </div>
      ) : filteredFollowups.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 border-dashed rounded-2xl py-16 text-center text-gray-500">
          <AlertCircle className="h-12 w-12 mx-auto text-gray-400 mb-3" />
          <h3 className="font-bold text-gray-900 text-lg">No matches</h3>
          <p className="text-sm mt-1 max-w-md mx-auto">
            No follow-ups match the selected urgency filter.
          </p>
          <button 
            onClick={() => setUrgencyFilter('all')} 
            className="mt-4 px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl text-sm font-semibold text-gray-700 transition cursor-pointer shadow-sm"
          >
            Clear Filter
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredFollowups.map(item => {
            const isHighUrgency = item.urgency?.toUpperCase() === 'HIGH';
            const isMediumUrgency = item.urgency?.toUpperCase() === 'MEDIUM';
            
            const urgencyStyles = isHighUrgency 
              ? 'bg-rose-50 text-rose-700 border-rose-200' 
              : isMediumUrgency 
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            const statusStyles = item.status === 'PENDING'
              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            return (
              <div key={item.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{item.customer_name}</h3>
                      <div className="flex items-center text-xs text-gray-500 space-x-2 mt-0.5">
                        <span className="flex items-center"><Clock className="h-3 w-3 mr-1" /> {new Date(item.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${urgencyStyles}`}>
                      {item.urgency} URGENCY
                    </span>
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border uppercase ${statusStyles}`}>
                      {item.status}
                    </span>
                  </div>
                </div>

                {/* Content Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Summary & Details */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="space-y-1.5">
                      <h4 className="flex items-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                        <MessageSquareWarning className="h-4 w-4 mr-1.5 text-amber-500" /> Action Required
                      </h4>
                      <p className="text-gray-900 font-medium text-sm leading-relaxed bg-amber-50/50 p-3 rounded-lg border border-amber-100">
                        {item.followup_reason}
                      </p>
                    </div>
                    
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider pl-1">Call Summary</h4>
                      <p className="text-gray-600 text-sm leading-relaxed pl-1">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  {/* Metadata Sidebar */}
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-3 h-fit">
                    <div className="flex justify-between items-center text-sm pb-2 border-b border-gray-200">
                      <span className="text-gray-500">Intent</span>
                      <span className="font-semibold text-gray-900">{item.intent}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm pb-2 border-b border-gray-200">
                      <span className="text-gray-500">Outcome</span>
                      <span className="font-semibold text-gray-900">{item.call_outcome}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-500">Rating</span>
                      <span className="flex items-center font-semibold text-gray-900">
                        {item.customer_rating} <Star className="h-3.5 w-3.5 ml-1 text-amber-400 fill-amber-400" />
                      </span>
                    </div>
                    
                    <button className="w-full mt-4 flex items-center justify-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors">
                      <PhoneCall className="h-4 w-4" />
                      <span>Contact Customer</span>
                    </button>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
