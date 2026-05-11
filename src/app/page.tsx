'use client';

import React, { useCallback, useEffect, useMemo, useSyncExternalStore, useRef, useState } from 'react';
import {
  Plane, Moon, Sun, History, LayoutGrid, List, RefreshCw,
  PlusCircle, Timer, Zap, Database, X, PlaneTakeoff, GitCompareArrows,
  MapPin
} from 'lucide-react';
import { useTheme } from 'next-themes';
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FlightSearchWidget } from '@/components/flight/FlightSearchWidget';
import { FlightCard } from '@/components/flight/FlightCard';
import { FlightWidget } from '@/components/flight/FlightWidget';
import { FlightTrackerPanel } from '@/components/flight/FlightTrackerPanel';
import { FlightDetailDialog } from '@/components/flight/FlightDetailDialog';
import { BatchSearchDialog } from '@/components/flight/BatchSearchDialog';
import { FlightNotificationCenter, checkFlightStatusChange, getNotificationPermission, requestNotificationPermission } from '@/components/flight/FlightNotificationCenter';
import { FlightTimeline, useFlightTimeline } from '@/components/flight/FlightTimeline';
import { FlightStatistics } from '@/components/flight/FlightStatistics';
import { FlightSkeleton, FlightWidgetSkeleton } from '@/components/flight/FlightSkeleton';
import { useKeyboardShortcuts, KeyboardShortcutsHelp } from '@/components/flight/KeyboardShortcuts';
import { FlightDataExport } from '@/components/flight/FlightDataExport';
import { SearchCommandPalette } from '@/components/flight/SearchCommandPalette';
import { FlightComparisonDialog } from '@/components/flight/FlightComparisonDialog';
import { MobileFlightDrawer } from '@/components/flight/MobileFlightDrawer';
import { FlightFilterBar } from '@/components/flight/FlightFilterBar';
import { OnboardingOverlay } from '@/components/flight/OnboardingOverlay';
import { ThemeAccentPicker } from '@/components/flight/ThemeAccentPicker';
import { ScrollingFlightTicker } from '@/components/flight/ScrollingFlightTicker';
import FlightRouteMap from '@/components/flight/FlightRouteMap';
import { useFlightStore } from '@/store/flight-store';
import { type FlightInfo, type FlightStatus } from '@/types/flight';
import { toast } from 'sonner';

type ViewMode = 'widget' | 'list';
type AutoRefreshInterval = 'off' | '30s' | '1m' | '5m';

const NOOP_UNSUBSCRIBE = () => {};
const SUBSCRIBE_NOOP = () => NOOP_UNSUBSCRIBE;
const GET_TRUE = () => true;
const GET_FALSE = () => false;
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
const SERVER_TIME_SNAPSHOT = '';
const AUTO_REFRESH_MS: Record<AutoRefreshInterval, number | null> = { 'off': null, '30s': 30000, '1m': 60000, '5m': 300000 };

export default function Home() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(SUBSCRIBE_NOOP, GET_TRUE, GET_FALSE);
  const [viewMode, setViewMode] = useState<ViewMode>('widget');
  const [expandedFlight, setExpandedFlight] = useState<string | null>(null);
  const timeISO = useSyncExternalStore(subscribeToTime, getTimeSnapshot, () => SERVER_TIME_SNAPSHOT);
  const currentTime = timeISO ? new Date(timeISO) : null;
  const [detailFlight, setDetailFlight] = useState<FlightInfo | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState<AutoRefreshInterval>('off');
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [filterCriteria, setFilterCriteria] = useState<{
    text: string; statuses: Set<FlightStatus>; airlines: Set<string>;
  } | null>(null);
  const [activeFilterCount, setActiveFilterCount] = useState(0);
  const autoRefreshRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const {
    searchedFlights, trackedFlights, isSearching, searchError,
    setSearching, addSearchedFlight, setSearchError, setTrackedFlights,
  } = useFlightStore();
  const timeline = useFlightTimeline();

  useEffect(() => {
    const fetchTracked = async () => {
      try { const res = await fetch('/api/flights/track'); const data = await res.json(); if (data.success) setTrackedFlights(data.flights); } catch {}
    };
    fetchTracked();
  }, [setTrackedFlights]);

  const addFlightToTracking = useCallback(async (flight: FlightInfo) => {
    try {
      const res = await fetch('/api/flights/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ flightNumber: flight.flightNumber, airline: flight.airline, departure: flight.departure.code, arrival: flight.arrival.code, departureTime: flight.scheduledDeparture, arrivalTime: flight.scheduledArrival, status: flight.status, date: flight.date }) });
      const data = await res.json();
      if (data.success) {
        const trackRes = await fetch('/api/flights/track'); const trackData = await trackRes.json();
        if (trackData.success) setTrackedFlights(trackData.flights);
        toast.success(`${flight.flightNumber} 已添加到追踪`, { description: `${flight.departure.code} → ${flight.arrival.code}`, duration: 2500 });
      }
    } catch { toast.error('添加追踪失败'); }
  }, [setTrackedFlights]);

  const handleRefreshFlight = useCallback(async (flightNumber: string) => {
    try {
      const oldFlight = searchedFlights[flightNumber] as FlightInfo | undefined;
      const res = await fetch('/api/flights/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ flightNumber }) });
      const data = await res.json();
      if (data.success && data.flight) {
        addSearchedFlight(data.flight.flightNumber, data.flight);
        if (detailFlight?.flightNumber === flightNumber) setDetailFlight(data.flight);
        if (oldFlight) {
          const oldStatus = oldFlight.status as FlightStatus; const newStatus = data.flight.status as FlightStatus;
          if (oldStatus !== newStatus) { timeline.addStatusChange(flightNumber, oldStatus, newStatus); if (newStatus === 'cancelled') timeline.addCancelled(flightNumber); else if (newStatus === 'arrived' || newStatus === 'landed') timeline.addArrived(flightNumber); else if (newStatus === 'delayed') timeline.addDelayed(flightNumber, data.flight.delayMinutes); }
          else if (newStatus === 'delayed') { const oldDelay = oldFlight.delayMinutes ?? 0; const newDelay = data.flight.delayMinutes ?? 0; if (newDelay > oldDelay && newDelay > 0) timeline.addDelayed(flightNumber, newDelay); }
          checkFlightStatusChange(oldFlight, data.flight);
        }
        timeline.addRefreshed(flightNumber);
      }
    } catch {}
  }, [addSearchedFlight, detailFlight, searchedFlights, timeline]);

  const refreshAllFlights = useCallback(async () => {
    setSearching(true);
    await Promise.allSettled(Object.keys(searchedFlights).map(fn => handleRefreshFlight(fn)));
    setSearching(false);
    setLastRefresh(Date.now());
  }, [searchedFlights, handleRefreshFlight, setSearching]);

  useEffect(() => {
    if (autoRefreshRef.current) { clearInterval(autoRefreshRef.current); autoRefreshRef.current = null; }
    const ms = AUTO_REFRESH_MS[autoRefresh];
    if (ms) autoRefreshRef.current = setInterval(() => { refreshAllFlights(); }, ms);
    return () => { if (autoRefreshRef.current) clearInterval(autoRefreshRef.current); };
  }, [autoRefresh, refreshAllFlights]);

  const handlePaletteSelect = useCallback((flightNumber: string) => {
    window.dispatchEvent(new CustomEvent('skypulse-palette-search', { detail: flightNumber }));
  }, []);

  useKeyboardShortcuts({
    onFocusSearch: () => { setCommandPaletteOpen(true); },
    onClose: () => { if (commandPaletteOpen) setCommandPaletteOpen(false); else setDetailOpen(false); },
    onRefreshAll: refreshAllFlights,
    onSwitchWidget: () => setViewMode('widget'),
    onSwitchList: () => setViewMode('list'),
  });

  const handleBatchSearch = useCallback(async (flightNumbers: string[]) => {
    setSearching(true); setSearchError(null); let successCount = 0;
    await Promise.allSettled(flightNumbers.map(async (fn) => {
      try { const res = await fetch('/api/flights/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ flightNumber: fn }) }); const data = await res.json(); if (data.success && data.flight) { addSearchedFlight(data.flight.flightNumber, data.flight); timeline.addSearched(data.flight.flightNumber); successCount++; } } catch {}
    }));
    setSearching(false);
    toast.success(`成功查询 ${successCount} 个航班`, { description: successCount < flightNumbers.length ? `${flightNumbers.length - successCount} 个航班未找到` : undefined, duration: 3000 });
  }, [setSearching, setSearchError, addSearchedFlight, timeline]);

  const searchedFlightList = useMemo(() => Object.values(searchedFlights) as FlightInfo[], [searchedFlights]);
  const filteredFlights = useMemo(() => {
    if (!filterCriteria) return searchedFlightList;
    const { text, statuses, airlines } = filterCriteria;
    return searchedFlightList.filter(flight => {
      if (text.trim()) { const q = text.toLowerCase(); if (!(flight.flightNumber.toLowerCase().includes(q) || flight.airline.toLowerCase().includes(q) || flight.departure.code.toLowerCase().includes(q) || flight.arrival.code.toLowerCase().includes(q))) return false; }
      if (statuses.size > 0 && !statuses.has(flight.status)) return false;
      if (airlines.size > 0 && !airlines.has(flight.airlineCode)) return false;
      return true;
    });
  }, [searchedFlightList, filterCriteria]);
  const handleFilterChange = useCallback((criteria: { text: string; statuses: Set<FlightStatus>; airlines: Set<string> } | null, count: number) => { setFilterCriteria(criteria); setActiveFilterCount(count); }, []);

  const notifPromptedRef = useRef(false);
  useEffect(() => { if (searchedFlightList.length > 0 && !notifPromptedRef.current) { notifPromptedRef.current = true; if (getNotificationPermission() === 'default') { toast('💡 开启航班通知', { description: '点击顶栏铃铛图标开启实时航班状态推送', duration: 4000, action: { label: '开启通知', onClick: () => requestNotificationPermission() } }); } } }, [searchedFlightList.length]);

  // DIAGNOSTIC: ALL hooks + minimal JSX
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="p-8 text-center">
        <h1 className="text-xl font-bold">DIAGNOSTIC v2: All hooks active</h1>
        <p>mounted={String(mounted)}, time={currentTime?.toLocaleTimeString() || '--'}</p>
        <p>searched={searchedFlightList.length}, tracked={trackedFlights?.length ?? 'N/A'}, filtered={filteredFlights.length}</p>
      </div>
    </div>
  );
}
