'use client';

import React, { useCallback, useEffect, useMemo, useSyncExternalStore, useRef, useState } from 'react';
import { useFlightStore } from '@/store/flight-store';
import { useTheme } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from '@/components/theme-provider';

// Time External Store
let _cachedTimeISO = '';
function subscribeToTime(cb: () => void) {
  const id = setInterval(cb, 1000);
  const raf = requestAnimationFrame(() => { requestAnimationFrame(cb); });
  return () => { clearInterval(id); cancelAnimationFrame(raf); };
}
function getTimeSnapshot(): string {
  const iso = new Date().toISOString();
  if (iso !== _cachedTimeISO) _cachedTimeISO = iso;
  return _cachedTimeISO;
}
const NOOP_UNSUBSCRIBE = () => {};
const SUBSCRIBE_NOOP = () => NOOP_UNSUBSCRIBE;
const GET_TRUE = () => true;
const GET_FALSE = () => false;

// Step 2: Test with time subscription + mounted
export default function Home() {
  const { searchedFlights, isSearching, setSearching, addSearchedFlight, setSearchError, setTrackedFlights } = useFlightStore();
  const mounted = useSyncExternalStore(SUBSCRIBE_NOOP, GET_TRUE, GET_FALSE);
  const timeISO = useSyncExternalStore(subscribeToTime, getTimeSnapshot, () => '');
  const currentTime = timeISO ? new Date(timeISO) : null;
  const searchedFlightList = useMemo(() => Object.values(searchedFlights), [searchedFlights]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <h1 className="text-2xl font-bold">
        Step 2: mounted={String(mounted)}, time={currentTime?.toLocaleTimeString() || '--'}, flights={searchedFlightList.length}
      </h1>
    </div>
  );
}
