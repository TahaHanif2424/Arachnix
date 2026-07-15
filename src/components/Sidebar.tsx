'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, BarChart2, Layers, Inbox } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Appointments', href: '/', icon: Calendar },
    { name: 'Action Queue', href: '/followups', icon: Inbox },
    { name: 'Analytics', href: '/analytics', icon: BarChart2 },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-screen flex flex-col sticky top-0">
      <div className="p-6 border-b border-gray-100 flex items-center space-x-3">
        <div className="p-2 bg-indigo-600 rounded-xl shadow-md shadow-indigo-200">
          <Layers className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">n8n FlowSync</h1>
          <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Monitor</p>
        </div>
      </div>

      <nav className="p-4 space-y-1.5 flex-grow">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-indigo-50 text-indigo-700 shadow-sm shadow-indigo-100/50' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-indigo-600' : 'text-gray-400'}`} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-6 border-t border-gray-100 bg-gray-50/50">
        <p className="text-[11px] text-gray-500 text-center">
          &copy; {new Date().getFullYear()} n8n FlowSync
        </p>
      </div>
    </aside>
  );
}
