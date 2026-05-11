'use client';

import React, { useCallback, useEffect, useMemo, useSyncExternalStore, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plane, Clock, Trash2, ArrowRight, Hash } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { type FlightInfo, type FlightStatus, statusLabels, statusColors } from '@/types/flight';
// Import getHistory and cache utilities from SearchHistoryPanel (shared cache)
import { getHistory, invalidateHistoryCache, type SearchHistoryItem } from '@/components/flight/SearchHistoryPanel';
import { toast } from 'sonner';

/* ------------------------------------------------------------------ */
/*  Cached constants for useSyncExternalStore                          */
/* ------------------------------------------------------------------ */

const EMPTY_HISTORY_ITEMS: SearchHistoryItem[] = [];
const NOOP_UNSUBSCRIBE = () => {};
const SUBSCRIBE_NOOP = () => NOOP_UNSUBSCRIBE;
const GET_TRUE = () => true;
const GET_FALSE = () => false;

/* ------------------------------------------------------------------ */
/*  localStorage subscription for cross-tab sync                       */
/* ------------------------------------------------------------------ */

function subscribeToHistory(callback: () => void) {
  if (typeof window === 'undefined') return NOOP_UNSUBSCRIBE;
  window.addEventListener('skypulse-history-update', callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener('skypulse-history-update', callback);
    window.removeEventListener('storage', callback);
  };
}

/* ------------------------------------------------------------------ */
/*  Relative time formatter                                           */
/* ------------------------------------------------------------------ */

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 30) return `${days}天前`;

  const date = new Date(timestamp);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface SearchCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  searchedFlights: Record<string, FlightInfo>;
  onSelectFlight: (flightNumber: string) => void;
}

interface FilteredItem {
  flightNumber: string;
  group: 'session' | 'history';
  route?: string;            // e.g. "PEK → SHA"
  status?: FlightStatus;
  relativeTime: string;      // e.g. "3分钟前"
  searchedAt: number;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function SearchCommandPalette({
  open,
  onOpenChange,
  searchedFlights,
  onSelectFlight,
}: SearchCommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Read search history from localStorage reactively
  const mounted = useSyncExternalStore(
    SUBSCRIBE_NOOP,
    GET_TRUE,
    GET_FALSE,
  );
  const historyItems = useSyncExternalStore(
    subscribeToHistory,
    getHistory,
    () => EMPTY_HISTORY_ITEMS,
  );

  // Reset state when palette opens/closes
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      // Auto-focus after dialog animation
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
      });
    }
  }, [open]);

  // Build a lookup map of session flights for enriching history results
  const sessionFlightMap = useMemo(() => {
    const map = new Map<string, FlightInfo>();
    for (const flight of Object.values(searchedFlights)) {
      if (flight?.flightNumber) {
        map.set(flight.flightNumber, flight as FlightInfo);
      }
    }
    return map;
  }, [searchedFlights]);

  // Filter and merge results from both sources
  const filteredItems = useMemo((): FilteredItem[] => {
    const q = query.trim().toUpperCase();
    const sessionItems: FilteredItem[] = [];
    const historyItemsFiltered: FilteredItem[] = [];

    // Session flights
    const seen = new Set<string>();
    for (const flight of Object.values(searchedFlights)) {
      const f = flight as FlightInfo | undefined;
      if (!f?.flightNumber) continue;
      if (q && !f.flightNumber.toUpperCase().includes(q)) continue;
      seen.add(f.flightNumber);
      sessionItems.push({
        flightNumber: f.flightNumber,
        group: 'session',
        route: f.departure?.code && f.arrival?.code
          ? `${f.departure.code} → ${f.arrival.code}`
          : undefined,
        status: f.status as FlightStatus | undefined,
        relativeTime: f.searchedAt
          ? formatRelativeTime(f.searchedAt)
          : '',
        searchedAt: f.searchedAt ?? Date.now(),
      });
    }

    // History items (dedup against session)
    for (const item of historyItems) {
      if (q && !item.flightNumber.toUpperCase().includes(q)) continue;
      if (seen.has(item.flightNumber)) continue;
      seen.add(item.flightNumber);
      const sessionFlight = sessionFlightMap.get(item.flightNumber);
      historyItemsFiltered.push({
        flightNumber: item.flightNumber,
        group: 'history',
        route: item.from && item.to
          ? `${item.from} → ${item.to}`
          : sessionFlight?.departure?.code && sessionFlight?.arrival?.code
            ? `${sessionFlight.departure.code} → ${sessionFlight.arrival.code}`
            : undefined,
        status: (sessionFlight?.status as FlightStatus) ?? undefined,
        relativeTime: formatRelativeTime(item.searchedAt),
        searchedAt: item.searchedAt,
      });
    }

    return [...sessionItems, ...historyItemsFiltered];
  }, [query, searchedFlights, historyItems, sessionFlightMap]);

  // Keep active index in bounds
  useEffect(() => {
    if (activeIndex >= filteredItems.length) {
      setActiveIndex(Math.max(0, filteredItems.length - 1));
    }
  }, [filteredItems.length, activeIndex]);

  // Scroll active item into view
  useEffect(() => {
    if (!listRef.current) return;
    const activeEl = listRef.current.querySelector('[data-active="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  // Keyboard navigation within the palette
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev < filteredItems.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev > 0 ? prev - 1 : filteredItems.length - 1
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[activeIndex]) {
          onSelectFlight(filteredItems[activeIndex].flightNumber);
          onOpenChange(false);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onOpenChange(false);
      }
    },
    [filteredItems, activeIndex, onSelectFlight, onOpenChange],
  );

  const handleItemClick = useCallback(
    (flightNumber: string) => {
      onSelectFlight(flightNumber);
      onOpenChange(false);
    },
    [onSelectFlight, onOpenChange],
  );

  // Group the filtered items for display
  const sessionResults = filteredItems.filter((i) => i.group === 'session');
  const historyResults = filteredItems.filter((i) => i.group === 'history');

  // Clear search history
  const handleClearHistory = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('skypulse_search_history');
      invalidateHistoryCache();
      window.dispatchEvent(new CustomEvent('skypulse-history-update'));
      toast.success('搜索历史已清除');
    }
  }, []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[15%] translate-y-0 sm:top-[20%] p-0 gap-0 max-w-lg overflow-hidden rounded-2xl border-border/50 shadow-2xl shadow-black/10"
      >
        {/* Visually hidden titles for accessibility */}
        <DialogTitle className="sr-only">搜索航班</DialogTitle>
        <DialogDescription className="sr-only">
          输入航班号快速搜索，浏览当前会话和历史记录
        </DialogDescription>

        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/30">
          <Search className="h-5 w-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value.toUpperCase());
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="搜索航班号，如 CA1234、MU5101..."
            className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground/50 focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center h-5 px-1.5 rounded border border-border/30 bg-muted/40 font-mono text-[10px] text-muted-foreground shrink-0">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-[360px] overflow-y-auto"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'transparent transparent',
          }}
        >
          {filteredItems.length === 0 && (
            <AnimatePresence>
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col items-center justify-center py-12 px-4"
              >
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Plane className="h-10 w-10 text-muted-foreground/20 rotate-45" />
                </motion.div>
                <p className="mt-4 text-sm text-muted-foreground/50 font-medium">
                  未找到航班
                </p>
                <p className="mt-1 text-xs text-muted-foreground/30">
                  {query.trim()
                    ? `没有匹配 "${query.trim()}" 的结果`
                    : '搜索或浏览当前会话与历史记录'}
                </p>
              </motion.div>
            </AnimatePresence>
          )}

          {/* Session Group */}
          {sessionResults.length > 0 && (
            <div>
              <div className="flex items-center gap-2 px-4 pt-3 pb-1.5">
                <Hash className="h-3 w-3 text-primary/60" />
                <span className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-wider">
                  当前会话
                </span>
                <Badge variant="secondary" className="text-[10px] h-4 min-w-[18px] px-1.5 font-mono">
                  {sessionResults.length}
                </Badge>
              </div>
              <AnimatePresence initial={false}>
                {sessionResults.map((item, idx) => (
                  <ResultItem
                    key={`session-${item.flightNumber}`}
                    item={item}
                    isActive={activeIndex === idx}
                    onClick={() => handleItemClick(item.flightNumber)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* History Group */}
          {historyResults.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
                <div className="flex items-center gap-2">
                  <Clock className="h-3 w-3 text-muted-foreground/50" />
                  <span className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-wider">
                    搜索历史
                  </span>
                  <Badge variant="secondary" className="text-[10px] h-4 min-w-[18px] px-1.5 font-mono">
                    {historyResults.length}
                  </Badge>
                </div>
                <button
                  onClick={handleClearHistory}
                  className="flex items-center gap-1 text-[10px] text-muted-foreground/40 hover:text-destructive transition-colors px-1.5 py-0.5 rounded hover:bg-destructive/10"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>清除</span>
                </button>
              </div>
              <AnimatePresence initial={false}>
                {historyResults.map((item, idx) => {
                  const globalIdx = sessionResults.length + idx;
                  return (
                    <ResultItem
                      key={`history-${item.flightNumber}-${item.searchedAt}`}
                      item={item}
                      isActive={activeIndex === globalIdx}
                      onClick={() => handleItemClick(item.flightNumber)}
                    />
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          {/* Bottom padding */}
          {filteredItems.length > 0 && <div className="h-2" />}
        </div>

        {/* Footer hint */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border/20 bg-muted/20">
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground/40">
            <span className="flex items-center gap-1">
              <kbd className="inline-flex items-center h-4 px-1 rounded border border-border/30 bg-muted/30 font-mono text-[9px]">↑</kbd>
              <kbd className="inline-flex items-center h-4 px-1 rounded border border-border/30 bg-muted/30 font-mono text-[9px]">↓</kbd>
              导航
            </span>
            <span className="flex items-center gap-1">
              <kbd className="inline-flex items-center h-4 px-1 rounded border border-border/30 bg-muted/30 font-mono text-[9px]">↵</kbd>
              选择
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground/30">
            SkyPulse 搜索
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/*  Result Item (internal)                                             */
/* ------------------------------------------------------------------ */

function ResultItem({
  item,
  isActive,
  onClick,
}: {
  item: FilteredItem;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      data-active={isActive}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      onClick={onClick}
      className={`
        w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors cursor-pointer
        ${isActive
          ? 'bg-accent/70 text-accent-foreground'
          : 'hover:bg-muted/50 text-foreground/80'}
      `}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Flight icon */}
        <div
          className={`
            h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition-colors
            ${isActive
              ? 'bg-primary/15'
              : 'bg-muted/40'}
          `}
        >
          <Plane className={`h-3.5 w-3.5 rotate-45 ${isActive ? 'text-primary' : 'text-muted-foreground/50'}`} />
        </div>

        {/* Flight info */}
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight truncate">
            {item.flightNumber}
          </div>
          {item.route && (
            <div className="flex items-center gap-1 mt-0.5">
              <span className="text-[11px] text-muted-foreground truncate">
                {item.route}
              </span>
              <ArrowRight className="h-2.5 w-2.5 text-muted-foreground/40 shrink-0" />
            </div>
          )}
        </div>
      </div>

      {/* Right: status + time */}
      <div className="flex items-center gap-2 shrink-0 ml-3">
        {item.status && (
          <span
            className={`
              text-[10px] font-medium px-2 py-0.5 rounded-full
              ${statusColors[item.status as FlightStatus] ?? statusColors.unknown}
            `}
          >
            {statusLabels[item.status as FlightStatus] ?? '未知'}
          </span>
        )}
        <span className="text-[10px] text-muted-foreground/40 min-w-[48px] text-right">
          {item.relativeTime}
        </span>
      </div>
    </motion.button>
  );
}
