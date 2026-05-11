'use client';

import React, { useState, useCallback } from 'react';
import { Search, Plane, Calendar, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFlightStore } from '@/store/flight-store';
import { popularFlights } from '@/types/flight';

export function FlightSearchWidget() {
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const { isSearching, setSearching, addSearchedFlight, setSearchError } = useFlightStore();

  const handleSearch = useCallback(async () => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setSearching(true);
    setSearchError(null);

    try {
      const res = await fetch('/api/flights/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flightNumber: trimmed, date: date || undefined }),
      });
      const data = await res.json();

      if (data.success && data.flight) {
        addSearchedFlight(data.flight.flightNumber, data.flight);
      } else {
        setSearchError(data.error || '未找到航班信息');
        setSearching(false);
      }
    } catch {
      setSearchError('网络错误，请重试');
      setSearching(false);
    }
  }, [query, date, setSearching, addSearchedFlight, setSearchError]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleQuickSearch = (flight: typeof popularFlights[0]) => {
    setQuery(flight.flight);
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Plane className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="输入航班号，如 CA1234、MU5101"
            value={query}
            onChange={(e) => setQuery(e.target.value.toUpperCase())}
            onKeyDown={handleKeyDown}
            className="pl-9 h-11 bg-background/80 backdrop-blur-sm border-border/50 focus:border-primary/50 transition-all"
          />
        </div>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="pl-9 h-11 w-[160px] bg-background/80 backdrop-blur-sm border-border/50 focus:border-primary/50 transition-all"
          />
        </div>
        <Button
          onClick={handleSearch}
          disabled={isSearching || !query.trim()}
          className="h-11 px-6 bg-primary hover:bg-primary/90 transition-all"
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
    </div>
  );
}
