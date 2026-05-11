'use client';

import React, { useCallback, useEffect, useMemo, useSyncExternalStore, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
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
import { useFlightStore } from '@/store/flight-store';
import { type FlightInfo, type FlightStatus } from '@/types/flight';
import { toast } from 'sonner';
import { FlightTimeline, useFlightTimeline } from '@/components/flight/FlightTimeline';
import { FlightSkeleton, FlightWidgetSkeleton } from '@/components/flight/FlightSkeleton';
import { useKeyboardShortcuts, KeyboardShortcutsHelp } from '@/components/flight/KeyboardShortcuts';
import { ScrollingFlightTicker } from '@/components/flight/ScrollingFlightTicker';
import { OnboardingOverlay } from '@/components/flight/OnboardingOverlay';
import { ThemeAccentPicker } from '@/components/flight/ThemeAccentPicker';

// Dynamic imports with ssr: false — prevents all hydration issues from sub-components
const FlightSearchWidget = dynamic(() => import('@/components/flight/FlightSearchWidget').then(m => ({ default: m.FlightSearchWidget })), { ssr: false });
const FlightCard = dynamic(() => import('@/components/flight/FlightCard').then(m => ({ default: m.FlightCard })), { ssr: false });
const FlightWidget = dynamic(() => import('@/components/flight/FlightWidget').then(m => ({ default: m.FlightWidget })), { ssr: false });
const FlightTrackerPanel = dynamic(() => import('@/components/flight/FlightTrackerPanel').then(m => ({ default: m.FlightTrackerPanel })), { ssr: false });
const FlightDetailDialog = dynamic(() => import('@/components/flight/FlightDetailDialog').then(m => ({ default: m.FlightDetailDialog })), { ssr: false });
const BatchSearchDialog = dynamic(() => import('@/components/flight/BatchSearchDialog').then(m => ({ default: m.BatchSearchDialog })), { ssr: false });
const FlightNotificationCenter = dynamic(() => import('@/components/flight/FlightNotificationCenter').then(m => ({ default: m.FlightNotificationCenter, checkFlightStatusChange: m.checkFlightStatusChange, getNotificationPermission: m.getNotificationPermission, requestNotificationPermission: m.requestNotificationPermission })), { ssr: false });
const FlightStatistics = dynamic(() => import('@/components/flight/FlightStatistics').then(m => ({ default: m.FlightStatistics })), { ssr: false });
const FlightDataExport = dynamic(() => import('@/components/flight/FlightDataExport').then(m => ({ default: m.FlightDataExport })), { ssr: false });
const SearchCommandPalette = dynamic(() => import('@/components/flight/SearchCommandPalette').then(m => ({ default: m.SearchCommandPalette })), { ssr: false });
const FlightComparisonDialog = dynamic(() => import('@/components/flight/FlightComparisonDialog').then(m => ({ default: m.FlightComparisonDialog })), { ssr: false });
const MobileFlightDrawer = dynamic(() => import('@/components/flight/MobileFlightDrawer').then(m => ({ default: m.MobileFlightDrawer })), { ssr: false });
const FlightFilterBar = dynamic(() => import('@/components/flight/FlightFilterBar').then(m => ({ default: m.FlightFilterBar })), { ssr: false });
const FlightRouteMap = dynamic(() => import('@/components/flight/FlightRouteMap').then(m => ({ default: m.default })), { ssr: false });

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

  const handleWidgetClick = (flight: FlightInfo) => { setDetailFlight(flight); setDetailOpen(true); };
  const handleQuickSearch = (flight: typeof import('@/types/flight').popularFlights[0]) => { /* handled in widget */ };
  const handleHistorySelect = (fn: string) => { /* handled in widget */ };

  const formatClock = (date: Date) => date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formatDate = (date: Date) => { const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']; return `${date.getMonth() + 1}月${date.getDate()}日 ${days[date.getDay()]}`; };
  const nextRefreshCountdown = () => { if (autoRefresh === 'off') return null; const ms = AUTO_REFRESH_MS[autoRefresh]; if (!ms || !lastRefresh) return null; const remaining = Math.max(0, ms - (Date.now() - lastRefresh)); if (remaining <= 0) return '刷新中...'; return `${Math.ceil(remaining / 1000)}s`; };
  const countdown = nextRefreshCountdown();

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-muted/30">
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10 gradient-mesh">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/[0.03] rounded-full blur-3xl animate-float" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-teal-500/[0.03] rounded-full blur-3xl animate-float" style={{ animationDuration: '10s', animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/[0.01] rounded-full blur-3xl animate-float" style={{ animationDuration: '12s', animationDelay: '4s' }} />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/40 animated-border-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/20">
              <Plane className="h-4 w-4 text-primary-foreground rotate-45" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-none">SkyPulse</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">航班追踪</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {autoRefresh !== 'off' && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/20">
                <div className="h-1.5 w-1.5 rounded-full bg-teal-500 animate-pulse" />
                <span className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">{countdown || '自动刷新'}</span>
                <button onClick={() => setAutoRefresh('off')} className="ml-0.5 text-teal-400 hover:text-teal-600"><X className="h-3 w-3" /></button>
              </div>
            )}
            <div className="hidden sm:flex items-center gap-1">
              {(['30s', '1m'] as AutoRefreshInterval[]).map((interval) => (
                <Button key={interval} variant={autoRefresh === interval ? 'secondary' : 'ghost'} size="sm" className={`h-7 px-2 text-[10px] ${autoRefresh === interval ? 'shadow-sm' : 'text-muted-foreground'}`} onClick={() => { setAutoRefresh(autoRefresh === interval ? 'off' : interval); if (autoRefresh !== interval) toast.success(`已开启每 ${interval} 自动刷新`); }}>
                  <Timer className="h-3 w-3 mr-0.5" />{interval}
                </Button>
              ))}
            </div>
            <ThemeAccentPicker />
            <KeyboardShortcutsHelp />
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 border border-border/30">
              <span className={currentTime ? "text-[10px] text-muted-foreground" : "text-[10px] text-muted-foreground invisible"}>{currentTime ? formatDate(currentTime) : '\u00A0'}</span>
              <span className={currentTime ? "text-xs font-mono font-medium" : "text-xs font-mono text-muted-foreground"}>{currentTime ? formatClock(currentTime) : "--:--:--"}</span>
            </div>
            <div className="flex items-center rounded-lg bg-muted/50 border border-border/30 p-0.5">
              <Button variant="ghost" size="icon" className={`h-7 w-7 ${viewMode === 'widget' ? 'bg-background shadow-sm' : ''}`} onClick={() => setViewMode('widget')}><LayoutGrid className="h-3.5 w-3.5" /></Button>
              <Button variant="ghost" size="icon" className={`h-7 w-7 ${viewMode === 'list' ? 'bg-background shadow-sm' : ''}`} onClick={() => setViewMode('list')}><List className="h-3.5 w-3.5" /></Button>
            </div>
            <FlightNotificationCenter />
            {mounted && (
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03] card-glow animated-border-top">
              <CardContent className="pt-5 pb-5">
                <div className="flex items-start gap-2">
                  <div className="flex-1"><FlightSearchWidget /></div>
                  <BatchSearchDialog onBatchSearch={handleBatchSearch} disabled={isSearching} />
                </div>
                {searchError && <div className="mt-3 text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{searchError}</div>}
              </CardContent>
            </Card>
            {searchedFlightList.length > 0 && (
              <FlightFilterBar flights={searchedFlightList} onFilterChange={handleFilterChange} activeFilterCount={activeFilterCount} />
            )}
            {isSearching && searchedFlightList.length === 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2"><div className="h-4 w-4 rounded bg-muted/40 animate-shimmer" /><div className="h-4 w-20 rounded bg-muted/40 animate-shimmer" /></div>
                {viewMode === 'list' ? (<div className="space-y-3"><FlightSkeleton /><FlightSkeleton /></div>) : (<div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><FlightWidgetSkeleton /><FlightWidgetSkeleton /></div>)}
              </div>
            )}
            {filteredFlights.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">查询结果</span>
                    <Badge variant="secondary" className="text-xs">{filteredFlights.length}{filteredFlights.length !== searchedFlightList.length ? ` / ${searchedFlightList.length}` : ''}</Badge>
                    {lastRefresh && <span className="text-[10px] text-muted-foreground/50">上次刷新 {new Date(lastRefresh).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <FlightDataExport flights={searchedFlightList} trackedFlights={trackedFlights} />
                    {filteredFlights.length >= 2 && <Button variant={selectedForCompare.length >= 2 ? 'secondary' : 'ghost'} size="sm" className="text-xs text-muted-foreground" onClick={() => setComparisonOpen(true)}><GitCompareArrows className="h-3 w-3 mr-1" />对比{selectedForCompare.length > 0 && <Badge variant="secondary" className="ml-1 text-[9px] h-4 min-w-[16px] px-1">{selectedForCompare.length}</Badge>}</Button>}
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={refreshAllFlights} disabled={isSearching}><RefreshCw className={`h-3 w-3 mr-1 ${isSearching ? 'animate-spin' : ''}`} />全部刷新</Button>
                  </div>
                </div>
                {viewMode === 'list' ? (
                  <div className="space-y-3">
                    {filteredFlights.map((flight) => (
                      <div key={flight.flightNumber} className="cursor-pointer" onClick={() => handleWidgetClick(flight)}><FlightCard flight={flight} isDetailView={expandedFlight === flight.flightNumber} onRefresh={() => handleRefreshFlight(flight.flightNumber)} /></div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filteredFlights.map((flight) => (
                      <div key={flight.flightNumber} className="relative group">
                        <div className="cursor-pointer" onClick={() => handleWidgetClick(flight)}><FlightWidget flight={flight} /></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {filteredFlights.length > 0 && (
              <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03] overflow-hidden">
                <CardContent className="pt-5 pb-5">
                  <div className="flex items-center gap-2 mb-3"><MapPin className="h-4 w-4 text-primary" /><span className="text-sm font-medium">航线地图</span><Badge variant="secondary" className="text-[10px]">{filteredFlights.length} 条航线</Badge></div>
                  <div className="h-[280px] rounded-xl overflow-hidden border border-border/20"><FlightRouteMap flights={filteredFlights} /></div>
                </CardContent>
              </Card>
            )}
            {searchedFlightList.length === 0 && (
              <div className="text-center py-16 relative">
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  <div className="absolute top-8 left-[10%] w-16 h-6 rounded-full bg-muted-foreground/[0.04] animate-float" style={{ animationDelay: '0s', animationDuration: '5s' }} />
                  <div className="absolute top-16 right-[15%] w-20 h-7 rounded-full bg-muted-foreground/[0.03] animate-float" style={{ animationDelay: '1.2s', animationDuration: '6s' }} />
                </div>
                <div className="relative inline-block">
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none"><div className="h-20 w-20 rounded-full border-2 border-primary/10 animate-ping" style={{ animationDuration: '3s' }} /></div>
                  <div className="relative"><Plane className="h-16 w-16 text-muted-foreground/20 rotate-45" /></div>
                </div>
                <h3 className="mt-6 text-lg font-medium text-gradient">输入航班号开始查询</h3>
                <p className="mt-2 text-sm text-muted-foreground/40">支持国内外主要航空公司航班</p>
              </div>
            )}
          </div>
          <div className="space-y-5">
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03] card-glow"><CardContent className="pt-5 pb-5"><FlightTrackerPanel /></CardContent></Card>
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03]">
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-2 mb-3"><div className="h-2 w-2 rounded-full bg-primary animate-pulse" /><span className="text-sm font-medium">实时概况</span></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20 border-t-2 border-t-primary/50"><div className="text-2xl font-bold text-primary">{searchedFlightList.length}</div><div className="text-[10px] text-muted-foreground mt-0.5">已查询</div></div>
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20 border-t-2 border-t-teal-500/50"><div className="text-2xl font-bold text-teal-500">{searchedFlightList.filter(f => f.status === 'in_flight' || f.status === 'departed').length}</div><div className="text-[10px] text-muted-foreground mt-0.5">飞行中</div></div>
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20 border-t-2 border-t-green-500/50"><div className="text-2xl font-bold text-green-500">{searchedFlightList.filter(f => f.status === 'arrived' || f.status === 'landed').length}</div><div className="text-[10px] text-muted-foreground mt-0.5">已到达</div></div>
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20 border-t-2 border-t-orange-500/50"><div className="text-2xl font-bold text-orange-500">{searchedFlightList.filter(f => f.status === 'delayed' || f.status === 'cancelled').length}</div><div className="text-[10px] text-muted-foreground mt-0.5">异常</div></div>
                </div>
              </CardContent>
            </Card>
            {searchedFlightList.length >= 2 && <FlightStatistics flights={searchedFlightList} />}
            <FlightTimeline />
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03] hidden lg:block"><CardContent className="pt-5 pb-5"><div><div className="text-sm font-medium">常用机场</div><div className="text-[10px] text-muted-foreground mt-0.5">点击搜索相关航班</div></div><div className="space-y-1.5 mt-3">
              {[{ code: 'PEK', name: '北京首都', flight: 'CA1234' }, { code: 'PVG', name: '上海浦东', flight: 'MU5101' }, { code: 'CAN', name: '广州白云', flight: 'CZ3101' }].map((airport) => {
                const flightCount = searchedFlightList.filter(f => f.departure.code === airport.code || f.arrival.code === airport.code).length;
                return (<TooltipProvider key={airport.code} delayDuration={300}><Tooltip><TooltipTrigger asChild><div className="flex items-center justify-between p-2 rounded-lg border-l-[3px] border-l-teal-500/50 hover:bg-muted/40 hover-lift cursor-pointer transition-all duration-200 group" onClick={() => { const input = document.querySelector('input[placeholder*="航班号"]') as HTMLInputElement | null; if (input) { input.value = airport.flight; input.focus(); } }}><div className="flex items-center gap-2.5"><div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center"><PlaneTakeoff className="h-3.5 w-3.5 text-primary/70 group-hover:text-primary transition-colors" /></div><div className="min-w-0"><div className="text-xs font-medium truncate">{airport.code}</div></div></div></div></TooltipTrigger><TooltipContent><span>{airport.name} - {airport.code}</span></TooltipContent></Tooltip></TooltipProvider>);
              })}
            </div></CardContent></Card>
          </div>
        </div>
      </main>

      {searchedFlightList.length > 0 && <ScrollingFlightTicker flights={searchedFlightList} className="py-1.5" />}

      {/* Dialogs */}
      <FlightDetailDialog flight={detailFlight} open={detailOpen} onOpenChange={setDetailOpen} />
      <SearchCommandPalette open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen} searchedFlights={searchedFlights} onSelectFlight={handlePaletteSelect} />
      <FlightComparisonDialog open={comparisonOpen} onOpenChange={setComparisonOpen} flights={searchedFlightList} selectedFlightNumbers={selectedForCompare} onClearSelection={() => setSelectedForCompare([])} />
      <MobileFlightDrawer flights={searchedFlightList} />
      <OnboardingOverlay />
    </div>
  );
}
