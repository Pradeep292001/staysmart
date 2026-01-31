'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useGeolocation } from '@/hooks/useGeolocation';

export default function HeroSection() {
  const router = useRouter();
  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [addFlights, setAddFlights] = useState(false);
  const [showGuestsDropdown, setShowGuestsDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    status: geoStatus,
    cityName,
    requestLocation,
  } = useGeolocation();

  useEffect(() => {
    if (geoStatus === 'success' && cityName) {
      setDestination(cityName);
    }
  }, [geoStatus, cityName]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowGuestsDropdown(false);
      }
    };

    if (showGuestsDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showGuestsDropdown]);

  // Generate dynamic guest label
  const getGuestLabel = () => {
    const parts: string[] = [];
    parts.push(`${adults} ${adults === 1 ? 'adult' : 'adults'}`);
    if (children > 0) {
      parts.push(`${children} ${children === 1 ? 'child' : 'children'}`);
    }
    parts.push(`${rooms} ${rooms === 1 ? 'room' : 'rooms'}`);
    return parts.join(' · ');
  };

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (destination) params.set('destination', destination);
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    params.set('adults', adults.toString());
    params.set('children', children.toString());
    params.set('rooms', rooms.toString());
    router.push(`/search?${params.toString()}`);
  };

  const inputBaseClass = "w-full h-14 px-4 bg-white dark:bg-slate-800 border-0 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset";

  return (
    <section className="relative bg-blue-700 dark:bg-slate-900 text-white overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        {/* Hero Text */}
        <div className="max-w-3xl mb-8 sm:mb-10">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 leading-tight">
            Find your next stay
          </h1>
          <p className="text-lg sm:text-xl text-blue-100 dark:text-gray-300">
            Search deals on hotels, homes, and much more...
          </p>
        </div>

        {/* Search Box */}
        <div className="section-elevated rounded-xl">
          <div className="flex flex-col lg:flex-row">
            {/* Destination */}
            <div className="flex-1 relative border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-slate-700 rounded-t-xl lg:rounded-t-none lg:rounded-l-xl overflow-hidden">
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Where are you going?"
                className={inputBaseClass}
              />
              <button
                type="button"
                onClick={() => requestLocation()}
                disabled={geoStatus === 'loading'}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-50"
                title="Use my location"
              >
                {geoStatus === 'loading' ? (
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>

            {/* Check-in */}
            <div className="flex-1 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-slate-700 overflow-hidden">
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className={inputBaseClass}
                placeholder="Check-in"
              />
            </div>

            {/* Check-out */}
            <div className="flex-1 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-slate-700 overflow-hidden">
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className={inputBaseClass}
                placeholder="Check-out"
              />
            </div>

            {/* Guests Selector */}
            <div className="flex-1 relative border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-slate-700" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setShowGuestsDropdown(!showGuestsDropdown)}
                className={`${inputBaseClass} text-left flex items-center justify-between`}
              >
                <span className="truncate pr-2">{getGuestLabel()}</span>
                <svg className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${showGuestsDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showGuestsDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 p-4 z-20 min-w-[280px]">
                  {/* Adults */}
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <span className="text-gray-900 dark:text-white font-medium">Adults</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setAdults(Math.max(1, adults - 1))}
                        disabled={adults <= 1}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-slate-600 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-blue-500 hover:text-blue-500 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-gray-300 disabled:hover:text-gray-600"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-gray-900 dark:text-white font-medium">{adults}</span>
                      <button
                        type="button"
                        onClick={() => setAdults(Math.min(30, adults + 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-slate-600 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-blue-500 hover:text-blue-500"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Children */}
                  <div className="flex items-center justify-between py-3 border-t border-gray-100 dark:border-slate-700">
                    <div>
                      <span className="text-gray-900 dark:text-white font-medium">Children</span>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Ages 0-17</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setChildren(Math.max(0, children - 1))}
                        disabled={children <= 0}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-slate-600 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-blue-500 hover:text-blue-500 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-gray-300 disabled:hover:text-gray-600"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-gray-900 dark:text-white font-medium">{children}</span>
                      <button
                        type="button"
                        onClick={() => setChildren(Math.min(10, children + 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-slate-600 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-blue-500 hover:text-blue-500"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Rooms */}
                  <div className="flex items-center justify-between py-3 border-t border-gray-100 dark:border-slate-700">
                    <div>
                      <span className="text-gray-900 dark:text-white font-medium">Rooms</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setRooms(Math.max(1, rooms - 1))}
                        disabled={rooms <= 1}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-slate-600 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-blue-500 hover:text-blue-500 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-gray-300 disabled:hover:text-gray-600"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-gray-900 dark:text-white font-medium">{rooms}</span>
                      <button
                        type="button"
                        onClick={() => setRooms(Math.min(30, rooms + 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 dark:border-slate-600 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-blue-500 hover:text-blue-500"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Done Button */}
                  <button
                    type="button"
                    onClick={() => setShowGuestsDropdown(false)}
                    className="w-full mt-3 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>

            {/* Search Button */}
            <button
              type="button"
              onClick={handleSearch}
              className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-b-xl lg:rounded-bl-none lg:rounded-r-xl transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>Search</span>
            </button>
          </div>
        </div>

        {/* Add Flights Checkbox */}
        <div className="mt-4">
          <label className="inline-flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={addFlights}
              onChange={(e) => setAddFlights(e.target.checked)}
              className="w-5 h-5 rounded border-white/30 bg-white/10 text-blue-500 focus:ring-blue-500 focus:ring-offset-0"
            />
            <span className="text-sm text-white">Add a flight to my stay</span>
          </label>
        </div>
      </div>
    </section>
  );
}
