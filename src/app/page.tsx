'use client';

import React, { useCallback, useEffect, useSyncExternalStore, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane, Moon, Sun, History, LayoutGrid, List, RefreshCw,
  PlusCircle, Timer, Zap, Database, X
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FlightSearchWidget } from '@/components/flight/FlightSearchWidget';
import { FlightCard } from '@/components/flight/FlightCard';
import { FlightWidget } from '@/components/flight/FlightWidget';
import { FlightTrackerPanel } from '@/components/flight/FlightTrackerPanel';
import { FlightDetailDialog } from '@/components/flight/FlightDetailDialog';
import { useFlightStore } from '@/store/flight-store';
import { type FlightInfo, statusLabels } from '@/types/flight';
import { toast } from 'sonner';

type ViewMode = 'widget' | 'list';
type AutoRefreshInterval = 'off' | '30s' | '1m' | '5m';

const AUTO_REFRESH_MS: Record<AutoRefreshInterval, number | null> = {
  'off': null,
  '30s': 30000,
  '1m': 60000,
  '5m': 300000,
};

export default function Home() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [viewMode, setViewMode] = useState<ViewMode>('widget');
  const [expandedFlight, setExpandedFlight] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [detailFlight, setDetailFlight] = useState<FlightInfo | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState<AutoRefreshInterval>('off');
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);
  const autoRefreshRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const {
    searchedFlights,
    trackedFlights,
    isSearching,
    searchError,
    setSearching,
    addSearchedFlight,
    setSearchError,
    setTrackedFlights,
  } = useFlightStore();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch tracked flights on mount
  useEffect(() => {
    const fetchTracked = async () => {
      try {
        const res = await fetch('/api/flights/track');
        const data = await res.json();
        if (data.success) setTrackedFlights(data.flights);
      } catch (e) {
        console.error(e);
      }
    };
    fetchTracked();
  }, [setTrackedFlights]);

  const addFlightToTracking = useCallback(async (flight: FlightInfo) => {
    try {
      const res = await fetch('/api/flights/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flightNumber: flight.flightNumber,
          airline: flight.airline,
          departure: flight.departure.code,
          arrival: flight.arrival.code,
          departureTime: flight.scheduledDeparture,
          arrivalTime: flight.scheduledArrival,
          status: flight.status,
          date: flight.date,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const trackRes = await fetch('/api/flights/track');
        const trackData = await trackRes.json();
        if (trackData.success) setTrackedFlights(trackData.flights);
        toast.success(`${flight.flightNumber} 已添加到追踪`, {
          description: `${flight.departure.code} → ${flight.arrival.code}`,
          duration: 2500,
        });
      }
    } catch {
      toast.error('添加追踪失败');
    }
  }, [setTrackedFlights]);

  const handleRefreshFlight = useCallback(async (flightNumber: string) => {
    try {
      const res = await fetch('/api/flights/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flightNumber }),
      });
      const data = await res.json();
      if (data.success && data.flight) {
        addSearchedFlight(data.flight.flightNumber, data.flight);
        if (detailFlight?.flightNumber === flightNumber) {
          setDetailFlight(data.flight);
        }
      }
    } catch {
      // silent
    }
  }, [addSearchedFlight, detailFlight]);

  const refreshAllFlights = useCallback(async () => {
    setSearching(true);
    const promises = Object.keys(searchedFlights).map(fn => handleRefreshFlight(fn));
    await Promise.allSettled(promises);
    setSearching(false);
    setLastRefresh(Date.now());
  }, [searchedFlights, handleRefreshFlight, setSearching]);

  // Auto-refresh effect
  useEffect(() => {
    if (autoRefreshRef.current) {
      clearInterval(autoRefreshRef.current);
      autoRefreshRef.current = null;
    }
    const ms = AUTO_REFRESH_MS[autoRefresh];
    if (ms) {
      autoRefreshRef.current = setInterval(() => {
        refreshAllFlights();
      }, ms);
    }
    return () => {
      if (autoRefreshRef.current) clearInterval(autoRefreshRef.current);
    };
  }, [autoRefresh, refreshAllFlights]);

  const handleWidgetClick = (flight: FlightInfo) => {
    setDetailFlight(flight);
    setDetailOpen(true);
  };

  const searchedFlightList = Object.values(searchedFlights) as FlightInfo[];

  const formatClock = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDate = (date: Date) => {
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${date.getMonth() + 1}月${date.getDate()}日 ${days[date.getDay()]}`;
  };

  const nextRefreshCountdown = () => {
    if (autoRefresh === 'off') return null;
    const ms = AUTO_REFRESH_MS[autoRefresh];
    if (!ms || !lastRefresh) return null;
    const remaining = Math.max(0, ms - (Date.now() - lastRefresh));
    if (remaining <= 0) return '刷新中...';
    const secs = Math.ceil(remaining / 1000);
    return `${secs}s`;
  };

  const countdown = nextRefreshCountdown();

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-muted/30">
      {/* Ambient background decoration */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/[0.02] rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-teal-500/[0.02] rounded-full blur-3xl" />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/20">
              <Plane className="h-4 w-4 text-primary-foreground rotate-45" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight leading-none">SkyPulse</h1>
              <p className="text-[10px] text-muted-foreground leading-none mt-0.5">航班追踪</p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Auto-refresh indicator */}
            {autoRefresh !== 'off' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/20"
              >
                <div className="h-1.5 w-1.5 rounded-full bg-teal-500 animate-pulse" />
                <span className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">
                  {countdown || '自动刷新'}
                </span>
                <button
                  onClick={() => setAutoRefresh('off')}
                  className="ml-0.5 text-teal-400 hover:text-teal-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.div>
            )}

            {/* Auto-refresh dropdown */}
            <div className="hidden sm:flex items-center gap-1">
              {(['30s', '1m'] as AutoRefreshInterval[]).map((interval) => (
                <Button
                  key={interval}
                  variant={autoRefresh === interval ? 'secondary' : 'ghost'}
                  size="sm"
                  className={`h-7 px-2 text-[10px] ${autoRefresh === interval ? 'shadow-sm' : 'text-muted-foreground'}`}
                  onClick={() => {
                    setAutoRefresh(autoRefresh === interval ? 'off' : interval);
                    if (autoRefresh !== interval) {
                      toast.success(`已开启每 ${interval} 自动刷新`);
                    }
                  }}
                >
                  <Timer className="h-3 w-3 mr-0.5" />
                  {interval}
                </Button>
              ))}
            </div>

            {/* Clock */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 border border-border/30">
              <span className="text-[10px] text-muted-foreground">{formatDate(currentTime)}</span>
              <span className="text-xs font-mono font-medium">{formatClock(currentTime)}</span>
            </div>

            {/* View Toggle */}
            <div className="flex items-center rounded-lg bg-muted/50 border border-border/30 p-0.5">
              <Button
                variant="ghost"
                size="icon"
                className={`h-7 w-7 ${viewMode === 'widget' ? 'bg-background shadow-sm' : ''}`}
                onClick={() => setViewMode('widget')}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={`h-7 w-7 ${viewMode === 'list' ? 'bg-background shadow-sm' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <List className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Theme Toggle */}
            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={theme}
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: 90 }}
                    transition={{ duration: 0.2 }}
                  >
                    {theme === 'dark' ? (
                      <Moon className="h-4 w-4" />
                    ) : (
                      <Sun className="h-4 w-4" />
                    )}
                  </motion.div>
                </AnimatePresence>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Search + Results (2/3) */}
          <div className="lg:col-span-2 space-y-5">
            {/* Search Widget */}
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03]">
              <CardContent className="pt-5 pb-5">
                <FlightSearchWidget />
                {searchError && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg"
                  >
                    {searchError}
                  </motion.div>
                )}
              </CardContent>
            </Card>

            {/* Flight Results */}
            {searchedFlightList.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">查询结果</span>
                    <Badge variant="secondary" className="text-xs">{searchedFlightList.length}</Badge>
                    {lastRefresh && (
                      <span className="text-[10px] text-muted-foreground/50">
                        上次刷新 {new Date(lastRefresh).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground"
                    onClick={refreshAllFlights}
                    disabled={isSearching}
                  >
                    <RefreshCw className={`h-3 w-3 mr-1 ${isSearching ? 'animate-spin' : ''}`} />
                    全部刷新
                  </Button>
                </div>

                {viewMode === 'list' ? (
                  <div className="space-y-3">
                    <AnimatePresence>
                      {searchedFlightList.map((flight) => (
                        <div key={flight.flightNumber} className="cursor-pointer" onClick={() => handleWidgetClick(flight)}>
                          <FlightCard
                            flight={flight}
                            isDetailView={expandedFlight === flight.flightNumber}
                            onRefresh={() => handleRefreshFlight(flight.flightNumber)}
                          />
                        </div>
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <AnimatePresence>
                      {searchedFlightList.map((flight) => (
                        <div key={flight.flightNumber} className="relative group">
                          <div className="cursor-pointer" onClick={() => handleWidgetClick(flight)}>
                            <FlightWidget flight={flight} />
                          </div>
                          {/* Overlay actions */}
                          <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {/* Data source badge */}
                            {flight.source && (
                              <div className="h-7 px-2 rounded-md text-[10px] font-medium flex items-center gap-1 bg-background/90 backdrop-blur-sm border border-border/50 shadow-sm">
                                {flight.source === 'realtime' ? (
                                  <>
                                    <Zap className="h-3 w-3 text-teal-500" />
                                    <span className="text-teal-600 dark:text-teal-400">实时</span>
                                  </>
                                ) : (
                                  <>
                                    <Database className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-muted-foreground">模拟</span>
                                  </>
                                )}
                              </div>
                            )}
                            <Button
                              variant="secondary"
                              size="icon"
                              className="h-7 w-7 rounded-lg shadow-lg"
                              onClick={(e) => {
                                e.stopPropagation();
                                addFlightToTracking(flight);
                              }}
                            >
                              <PlusCircle className="h-4 w-4" />
                            </Button>
                          </div>
                          {/* Status alarm border for delayed/cancelled */}
                          {(flight.status === 'delayed' || flight.status === 'cancelled') && (
                            <motion.div
                              className={`absolute inset-0 rounded-2xl border-2 pointer-events-none ${
                                flight.status === 'cancelled'
                                  ? 'border-red-500/50'
                                  : 'border-orange-500/50'
                              }`}
                              animate={{ opacity: [0.5, 1, 0.5] }}
                              transition={{ duration: 2, repeat: Infinity }}
                            />
                          )}
                        </div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}

            {/* Empty State */}
            {searchedFlightList.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-center py-16"
              >
                <div className="relative inline-block">
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Plane className="h-16 w-16 text-muted-foreground/20 rotate-45" />
                  </motion.div>
                  <div className="absolute inset-0 bg-primary/5 blur-3xl rounded-full scale-150" />
                </div>
                <h3 className="mt-6 text-lg font-medium text-muted-foreground/60">输入航班号开始查询</h3>
                <p className="mt-2 text-sm text-muted-foreground/40">支持国内外主要航空公司航班</p>
                <div className="mt-4 flex items-center justify-center gap-3 text-xs text-muted-foreground/30">
                  <span>CA 中国国航</span>
                  <span>·</span>
                  <span>MU 东方航空</span>
                  <span>·</span>
                  <span>CZ 南方航空</span>
                  <span>·</span>
                  <span>更多...</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Right: Tracker Panel (1/3) */}
          <div className="space-y-5">
            {/* Tracked Flights */}
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03]">
              <CardContent className="pt-5 pb-5">
                <FlightTrackerPanel />
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03]">
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-sm font-medium">实时概况</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20">
                    <div className="text-2xl font-bold text-primary">{searchedFlightList.length}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">已查询</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20">
                    <div className="text-2xl font-bold text-teal-500">
                      {searchedFlightList.filter(f => f.status === 'in_flight' || f.status === 'departed').length}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">飞行中</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20">
                    <div className="text-2xl font-bold text-green-500">
                      {searchedFlightList.filter(f => f.status === 'arrived' || f.status === 'landed').length}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">已到达</div>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-muted/40 border border-border/20">
                    <div className="text-2xl font-bold text-orange-500">
                      {searchedFlightList.filter(f => f.status === 'delayed' || f.status === 'cancelled').length}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">异常</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Airport Quick Info - hidden on mobile/tablet */}
            <Card className="border-border/40 bg-card/60 backdrop-blur-xl shadow-lg shadow-black/[0.03] hidden lg:block">
              <CardContent className="pt-5 pb-5">
                <div className="text-sm font-medium mb-3">常用机场</div>
                <div className="space-y-1.5">
                  {[
                    { code: 'PEK', name: '北京首都', desc: '中国最大' },
                    { code: 'PVG', name: '上海浦东', desc: '国际枢纽' },
                    { code: 'CAN', name: '广州白云', desc: '南方枢纽' },
                    { code: 'SZX', name: '深圳宝安', desc: '科技之城' },
                    { code: 'CTU', name: '成都天府', desc: '西南枢纽' },
                    { code: 'HKG', name: '香港国际', desc: '亚洲枢纽' },
                  ].map((airport) => (
                    <div
                      key={airport.code}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/40 transition-colors cursor-default"
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                          {airport.code}
                        </div>
                        <div>
                          <div className="text-xs font-medium">{airport.name}</div>
                          <div className="text-[10px] text-muted-foreground">{airport.desc}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 bg-background/50 backdrop-blur-sm mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground/50">SkyPulse · 航班实时追踪</span>
          <span className="text-[10px] text-muted-foreground/50">数据仅供参考，请以航司官方信息为准</span>
        </div>
      </footer>

      {/* Flight Detail Dialog */}
      <FlightDetailDialog
        flight={detailFlight}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onTrack={addFlightToTracking}
        onRefresh={handleRefreshFlight}
        isTracked={trackedFlights.some(f => f.flightNumber === detailFlight?.flightNumber)}
      />
    </div>
  );
}
