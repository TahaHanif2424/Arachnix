import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "n8n Appointment Workflow Dashboard",
  description: "Monitor and filter real-time appointment bookings synced from n8n automation workflows.",
};

import Sidebar from '@/components/Sidebar';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-row bg-gray-50/30 text-gray-900">
        <Sidebar />
        <div className="flex-1 min-w-0 overflow-x-hidden">
          {children}
        </div>
      </body>
    </html>
  );
}
