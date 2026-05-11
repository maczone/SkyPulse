'use client';

import React, { useState, useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { Search, Plane, Calendar, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFlightStore } from '@/store/flight-store';
import { popularFlights } from '@/types/flight';
import { SearchHistoryPanel, addHistoryItem } from '@/components/flight/SearchHistoryPanel';
import { FlightSearchAutocomplete } from '@/components/flight/FlightSearchAutocomplete';

// Module-level stable references for useSyncExternalStore
const EMPTY_RECENT: string[] = [];
Object.freeze(EMPTY_RECENT);
const NOOP_UNSUB = () => {};
function subscribeToStorageChange(cb: () => void) {
  if (typeof window === 'undefined') return NOOP_UNSUB;
  window.addEventListener('skypulse-history-update', cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener('skypulse-history-update', cb);
    window.removeEventListener('storage', cb);
  };
}

// Cached snapshot to avoid infinite loop in useSyncExternalStore
let _cachedRecentRaw: string | null = null;
let _cachedRecentResult: string[] = EMPTY_RECENT;

function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return EMPTY_RECENT;
  try {
    const raw = localStorage.getItem('skypulse-search-history');
    if (raw === _cachedRecentRaw) return _cachedRecentResult;
    _cachedRecentRaw = raw;
    _cachedRecentResult = raw
      ? (JSON.parse(raw) as { flightNumber: string }[]).map((item) => item.flightNumber)
      : EMPTY_RECENT;
    return _cachedRecentResult;
  } catch {
    _cachedRecentRaw = null;
    _cachedRecentResult = EMPTY_RECENT;
    return EMPTY_RECENT;
  }
}

export function FlightSearchWidget() {
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  // Initialize as empty array on both server and client to avoid hydration mismatch.
  // Populate from localStorage using useSyncExternalStore (React 19 lint-safe)
  const recentInitRef = useRef(false);

  const recentSearches = useSyncExternalStore(
    subscribeToStorageChange,
    getRecentSearches,
    () => EMPTY_RECENT,
  );

  const { isSearching, setSearching, addSearchedFlight, setSearchError, searchedFlights } = useFlightStore();

  const performSearch = useCallback(async (flightNumber: string, dateVal?: string) => {
    const trimmed = flightNumber.trim();
    if (!trimmed) return;

    setSearching(true);
    setSearchError(null);

    try {
      const res = await fetch('/api/flights/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flightNumber: trimmed, date: dateVal || undefined }),
      });
      const data = await res.json();

      if (data.success && data.flight) {
        addSearchedFlight(data.flight.flightNumber, data.flight);
        // Save to search history
        addHistoryItem(
          data.flight.flightNumber,
          data.flight.departure?.code,
          data.flight.arrival?.code,
        );
      } else {
        setSearchError(data.error || '未找到航班信息');
        setSearching(false);
      }
    } catch {
      setSearchError('网络错误，请重试');
      setSearching(false);
    }
  }, [setSearching, addSearchedFlight, setSearchError]);

  const performSearchRef = useRef(performSearch);

  // Keep ref in sync with latest performSearch
  useEffect(() => {
    performSearchRef.current = performSearch;
  }, [performSearch]);

  // Listen for palette-triggered search events
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<string>;
      const flightNumber = ce.detail;
      if (flightNumber) {
        setQuery(flightNumber);
        performSearchRef.current(flightNumber, date);
      }
    };
    window.addEventListener('skypulse-palette-search', handler);
    return () => window.removeEventListener('skypulse-palette-search', handler);
  }, [date]);

  const handleSearch = useCallback(async () => {
    await performSearch(query, date);
  }, [query, date, performSearch]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleQuickSearch = (flight: typeof popularFlights[0]) => {
    setQuery(flight.flight);
    performSearch(flight.flight, date);
  };

  const handleHistorySelect = (flightNumber: string) => {
    setQuery(flightNumber);
    performSearch(flightNumber, date);
  };

  const handleAutocompleteSelect = (flightNumber: string) => {
    setQuery(flightNumber);
    setShowAutocomplete(false);
    performSearch(flightNumber, date);
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Plane className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="输入航班号，如 CA1234、MU5101"
            value={query}
            onChange={(e) => setQuery(e.target.value.toUpperCase())}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowAutocomplete(true)}
            onBlur={() => setTimeout(() => setShowAutocomplete(false), 200)}
            className="pl-9 h-11 bg-background/80 backdrop-blur-sm border-border/50 focus:border-primary/50 transition-all"
          />
          <FlightSearchAutocomplete
            query={query}
            onSelect={handleAutocompleteSelect}
            recentSearches={recentSearches}
            searchedFlights={searchedFlights}
            visible={showAutocomplete}
          />
        </div>
        {/* Date picker: hidden on very small screens, togglable */}
        <div className={`relative ${showDatePicker ? 'flex' : 'hidden sm:flex'} items-center gap-2`}
        >
          <div className="relative flex-1 sm:flex-none">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="pl-9 h-11 w-full sm:w-[160px] bg-background/80 backdrop-blur-sm border-border/50 focus:border-primary/50 transition-all"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Calendar toggle button for small screens */}
          <Button
            variant="outline"
            size="icon"
            className="h-11 w-11 sm:hidden shrink-0 border-border/50"
            onClick={() => setShowDatePicker(!showDatePicker)}
          >
            <Calendar className="h-4 w-4" />
          </Button>
          <Button
            onClick={handleSearch}
            disabled={isSearching || !query.trim()}
            className="h-11 w-full sm:w-auto px-6 bg-primary hover:bg-primary/90 transition-all"
          >
            {isSearching ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                <span>搜索中</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                <span>查询</span>
              </div>
            )}
          </Button>
        </div>
      </div>

      {/* Quick Search Tags */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Sparkles className="h-3 w-3" />
          快速查询:
        </span>
        {popularFlights.map((flight) => (
          <Badge
            key={flight.flight}
            variant="outline"
            className="cursor-pointer hover:bg-accent hover:text-accent-foreground transition-all text-xs py-0.5 px-2.5"
            onClick={() => handleQuickSearch(flight)}
          >
            {flight.flight}
          </Badge>
        ))}
      </div>

      {/* Search History Panel */}
      <SearchHistoryPanel onSelect={handleHistorySelect} />
    </div>
  );
}
