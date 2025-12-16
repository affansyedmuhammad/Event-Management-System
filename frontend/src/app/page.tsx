/**
 * Public Landing Page (Homepage)
 * TEMS - Terrapin Events Management System
 * Path: /
 * 
 * This is a public-facing landing page that doesn't require authentication.
 * Features:
 * - Hero section with tagline "MADE FOR THOSE WHO DO"
 * - Sign In / Sign Up buttons in header
 * - Call-to-action to browse events after signing in
 */

'use client';

import Link from 'next/link';
import { Calendar, Users, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b-2 border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              TEMS
            </div>
            <div className="flex items-center gap-3">
              <Link href="/signin">
                <button className="text-gray-700 hover:text-gray-900 font-medium px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors duration-200 text-sm border border-gray-200">
                  Login
                </button>
              </Link>
              <Link href="/signup">
                <button className="bg-[#A20B23] hover:bg-[#8A0A1E] text-white font-medium px-4 py-2 rounded-lg transition-colors duration-200 text-sm shadow-sm">
                  Signup
                </button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white overflow-hidden">
        {/* Background Image Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200')",
          }}
        />
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        
        {/* Content */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 sm:py-40 lg:py-48">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight mb-6">
              MADE FOR THOSE
              <br />
              WHO DO
            </h1>
            <p className="text-xl sm:text-2xl text-gray-300 max-w-3xl mx-auto mt-6">
              Discover and register for amazing campus events
            </p>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
            Discover Amazing <span className="text-[#A20B23]">Events</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Sign in to explore upcoming events, register for activities, and manage your schedule all in one place.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {/* Feature 1 */}
          <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-[#A20B23]" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Browse Events
            </h3>
            <p className="text-gray-600">
              Discover a wide variety of events happening on campus. Filter by category, date, and location.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Easy Registration
            </h3>
            <p className="text-gray-600">
              Register for events with just a few clicks. Get instant confirmations and updates.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MapPin className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Track Your Schedule
            </h3>
            <p className="text-gray-600">
              Keep track of all your registered events in one place. Never miss an event again!
            </p>
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-br from-[#A20B23] to-[#8A0A1E] rounded-2xl p-8 sm:p-12 text-center text-white shadow-xl">
          <h3 className="text-2xl sm:text-3xl font-bold mb-4">
            Ready to Get Started?
          </h3>
          <p className="text-lg mb-8 opacity-90">
            Join TEMS today and never miss out on exciting campus events!
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup">
              <button className="bg-white text-[#A20B23] hover:bg-gray-100 font-medium px-6 py-3 rounded-lg transition-colors duration-200 text-base min-w-[200px] shadow-md">
                Sign Up Now
              </button>
            </Link>
            <Link href="/signin">
              <button className="border-2 border-white text-white hover:bg-white/10 font-medium px-6 py-3 rounded-lg transition-colors duration-200 text-base min-w-[200px]">
                Sign In
              </button>
            </Link>
          </div>
        </div>

        {/* Preview Section */}
        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">
            What You'll Find Inside
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition-shadow border border-gray-100">
              <div className="text-3xl font-bold text-[#A20B23] mb-2">100+</div>
              <div className="text-sm text-gray-600">Active Events</div>
            </div>
            <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition-shadow border border-gray-100">
              <div className="text-3xl font-bold text-[#A20B23] mb-2">50+</div>
              <div className="text-sm text-gray-600">Event Categories</div>
            </div>
            <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition-shadow border border-gray-100">
              <div className="text-3xl font-bold text-[#A20B23] mb-2">24/7</div>
              <div className="text-sm text-gray-600">Access Anytime</div>
            </div>
            <div className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition-shadow border border-gray-100">
              <div className="text-3xl font-bold text-[#A20B23] mb-2">Free</div>
              <div className="text-sm text-gray-600">No Cost to Join</div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t-2 border-gray-100 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-sm text-gray-600">
            <p>&copy; {new Date().getFullYear()} TEMS - Terrapin Events Management System</p>
            <p className="mt-2">Made for those who do</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
