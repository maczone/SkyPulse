'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Clock, Plane, TrendingUp } from 'lucide-react';
import { popularFlights } from '@/types/flight';
import { type FlightInfo } from '@/types/flight';

interface AutocompleteItem {
  type: 'history' | 'popular' | 'airline';
  text: string;
  subtext?: string;
  icon: React.ReactNode;
  flightNumber?: string;
}

interface FlightSearchAutocompleteProps {
  query: string;
  onSelect: (flightNumber: string) => void;
  recentSearches: string[];
  searchedFlights: Record<string, FlightInfo>;
  visible?: boolean;
  className?: string;
}

export function FlightSearchAutocomplete({
  query,
  onSelect,
  recentSearches,
  searchedFlights,
  visible = true,
  className,
}: FlightSearchAutocompleteProps) {
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const listRef = useRef<HTMLDivElement>(null);

  const items = useMemo<AutocompleteItem[]>(() => {
    const result: AutocompleteItem[] = [];
    const q = query.trim().toUpperCase();

    // If there's a query, match against everything
    if (q.length > 0) {
      // Match recent searches
      recentSearches.forEach((rs) => {
        if (rs.toUpperCase().includes(q)) {
          result.push({
            type: 'history',
            text: rs,
            subtext: '搜索历史',
            icon: <Clock className="h-3.5 w-3.5 text-muted-foreground" />,
            flightNumber: rs,
          });
        }
      });

      // Match currently searched flights
      Object.values(searchedFlights).forEach((f: FlightInfo) => {
        const fn = f.flightNumber;
        if (fn.toUpperCase().includes(q) && !result.find(r => r.flightNumber === fn)) {
          result.push({
            type: 'airline',
            text: fn,
            subtext: `${f.airline} · ${f.departure.code} → ${f.arrival.code}`,
            icon: <Plane className="h-3.5 w-3.5 text-primary" />,
            flightNumber: fn,
          });
        }
      });

      // Match popular flights
      popularFlights.forEach((pf) => {
        if (
          (pf.flight.toUpperCase().includes(q) || pf.airline.includes(query.trim())) &&
          !result.find(r => r.flightNumber === pf.flight)
        ) {
          result.push({
            type: 'popular',
            text: pf.flight,
            subtext: `${pf.airline} · ${pf.from} → ${pf.to}`,
            icon: <TrendingUp className="h-3.5 w-3.5 text-teal-500" />,
            flightNumber: pf.flight,
          });
        }
      });

      // If query looks like a flight number (2+ chars + digits), show "search" hint
      if (/^[A-Za-z]{2}\d*$/.test(q) && result.length === 0) {
        result.push({
          type: 'popular',
          text: q,
          subtext: '按 Enter 搜索此航班',
          icon: <Search className="h-3.5 w-3.5 text-muted-foreground" />,
          flightNumber: q,
        });
      }
    } else {
      // No query - show recent + popular
      recentSearches.slice(0, 3).forEach((rs) => {
        result.push({
          type: 'history',
          text: rs,
          subtext: '搜索历史',
          icon: <Clock className="h-3.5 w-3.5 text-muted-foreground" />,
          flightNumber: rs,
        });
      });

      // Show a separator between history and popular
      if (result.length > 0 && popularFlights.length > 0) {
        result.push({
          type: 'popular',
          text: '__divider__',
          icon: null,
        });
      }

      popularFlights.slice(0, 4).forEach((pf) => {
        result.push({
          type: 'popular',
          text: pf.flight,
          subtext: `${pf.airline} · ${pf.from} → ${pf.to}`,
          icon: <TrendingUp className="h-3.5 w-3.5 text-teal-500" />,
          flightNumber: pf.flight,
        });
      });
    }

    return result;
  }, [query, recentSearches, searchedFlights]);

  // Reset selected index when items change length
  const flatItemCount = items.length;
  const prevItemsRef = useRef(flatItemCount);
  useEffect(() => {
    if (flatItemCount !== prevItemsRef.current) {
      prevItemsRef.current = flatItemCount;
    }
  }, [flatItemCount]);

  // Don't show if no items or no visibility
  const showDropdown = visible && items.length > 0 && items.some(i => i.text !== '__divider__');

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const selectableItems = items.filter(i => i.text !== '__divider__');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, selectableItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      const item = selectableItems[selectedIndex];
      if (item?.flightNumber) {
        onSelect(item.flightNumber);
      }
    }
  };

  // Get visible index (skipping dividers)
  const getVisibleIndex = (flatIndex: number) => {
    let visibleIdx = -1;
    for (let i = 0; i <= flatIndex; i++) {
      if (items[i].text !== '__divider__') visibleIdx++;
    }
    return visibleIdx;
  };

  if (!showDropdown) return null;

  return (
    <AnimatePresence>
      <motion.div
        ref={listRef}
        initial={{ opacity: 0, y: -4, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -4, scale: 0.98 }}
        transition={{ duration: 0.15 }}
        className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-xl border border-border/50 bg-card/95 backdrop-blur-xl shadow-xl overflow-hidden ${className || ''}`}
        onKeyDown={handleKeyDown}
      >
        <div className="py-1 max-h-64 overflow-y-auto custom-scrollbar">
          {items.map((item, idx) => {
            if (item.text === '__divider__') {
              return (
                <div key="divider" className="my-1 mx-3 fade-divider" />
              );
            }

            const visIdx = getVisibleIndex(idx);
            const isSelected = visIdx === selectedIndex;

            return (
              <button
                key={`${item.type}-${item.text}`}
                onClick={() => item.flightNumber && onSelect(item.flightNumber)}
                onMouseEnter={() => setSelectedIndex(visIdx)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-primary/10 text-foreground'
                    : 'text-foreground hover:bg-muted/50'
                }`}
              >
                <div className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 ${
                  isSelected ? 'bg-primary/15' : 'bg-muted/40'
                }`}>
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{item.text}</div>
                  {item.subtext && (
                    <div className="text-[10px] text-muted-foreground truncate">{item.subtext}</div>
                  )}
                </div>
                {item.type === 'history' && (
                  <span className="text-[9px] text-muted-foreground/50 shrink-0">历史</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom hint */}
        <div className="px-3 py-1.5 border-t border-border/20 flex items-center gap-3 text-[9px] text-muted-foreground/40">
          <span>↑↓ 选择</span>
          <span>·</span>
          <span>Enter 确认</span>
          <span>·</span>
          <span>Esc 关闭</span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
