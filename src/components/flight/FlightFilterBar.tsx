'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Filter, X, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { FlightInfo, FlightStatus } from '@/types/flight';
import { statusLabels, statusDotColors } from '@/types/flight';

interface FlightFilterBarProps {
  flights: FlightInfo[];
  onFilterChange: (criteria: {
    text: string;
    statuses: Set<FlightStatus>;
    airlines: Set<string>;
  } | null, count: number) => void;
  activeFilterCount?: number;
  className?: string;
}

const ALL_STATUSES: FlightStatus[] = [
  'scheduled', 'boarding', 'departed', 'in_flight',
  'arrived', 'landed', 'delayed', 'cancelled', 'diverted', 'unknown',
];

export function FlightFilterBar({ flights, onFilterChange, activeFilterCount = 0, className }: FlightFilterBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState<Set<FlightStatus>>(new Set());
  const [selectedAirlines, setSelectedAirlines] = useState<Set<string>>(new Set());

  // Get unique airlines from flights
  const airlines = useMemo(() => {
    const map = new Map<string, string>();
    flights.forEach(f => map.set(f.airlineCode, f.airline));
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [flights]);

  // Apply filters
  const filtered = useMemo(() => {
    return flights.filter(flight => {
      // Text search
      if (searchText.trim()) {
        const q = searchText.toLowerCase();
        const match =
          flight.flightNumber.toLowerCase().includes(q) ||
          flight.airline.toLowerCase().includes(q) ||
          flight.airlineCode.toLowerCase().includes(q) ||
          flight.departure.code.toLowerCase().includes(q) ||
          flight.departure.city.toLowerCase().includes(q) ||
          flight.departure.name.toLowerCase().includes(q) ||
          flight.arrival.code.toLowerCase().includes(q) ||
          flight.arrival.city.toLowerCase().includes(q) ||
          flight.arrival.name.toLowerCase().includes(q);
        if (!match) return false;
      }
      // Status filter
      if (selectedStatuses.size > 0 && !selectedStatuses.has(flight.status)) return false;
      // Airline filter
      if (selectedAirlines.size > 0 && !selectedAirlines.has(flight.airlineCode)) return false;
      return true;
    });
  }, [flights, searchText, selectedStatuses, selectedAirlines]);

  const toggleStatus = (status: FlightStatus) => {
    setSelectedStatuses(prev => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  };

  const toggleAirline = (code: string) => {
    setSelectedAirlines(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const clearAll = () => {
    setSearchText('');
    setSelectedStatuses(new Set());
    setSelectedAirlines(new Set());
  };

  const activeCount = selectedStatuses.size + selectedAirlines.size + (searchText.trim() ? 1 : 0);
  const hasFilters = activeCount > 0;

  // Notify parent of filter criteria changes (after hasFilters/activeCount declarations)
  React.useEffect(() => {
    if (hasFilters) {
      onFilterChange({ text: searchText, statuses: selectedStatuses, airlines: selectedAirlines }, activeCount);
    } else {
      onFilterChange(null, 0);
    }
  }, [hasFilters, searchText, selectedStatuses, selectedAirlines, activeCount, onFilterChange]);

  return (
    <div className={className}>
      {/* Filter toggle */}
      <div className="flex items-center gap-2">
        <Button
          variant={hasFilters ? 'secondary' : 'ghost'}
          size="sm"
          className={`text-xs gap-1.5 ${hasFilters ? 'bg-primary/10 border-primary/20' : 'text-muted-foreground'}`}
          onClick={() => setIsOpen(!isOpen)}
        >
          <Filter className="h-3 w-3" />
          筛选
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-0.5 text-[9px] h-4 min-w-[16px] px-1 bg-primary/15 text-primary border-0">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
        {activeFilterCount > 0 && (
          <span className="text-[10px] text-muted-foreground">
            {filtered.length} / {flights.length} 个航班
          </span>
        )}
      </div>

      {/* Filter panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="p-3 rounded-xl bg-muted/30 border border-border/30 space-y-3">
              {/* Text search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="搜索航班号、城市、航司..."
                  className="h-8 text-xs pl-8 bg-background/80"
                  value={searchText}
                  onChange={e => setSearchText(e.target.value)}
                />
              </div>

              {/* Status filter */}
              <div>
                <div className="text-[10px] text-muted-foreground mb-1.5 font-medium">航班状态</div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_STATUSES.map(status => {
                    const isActive = selectedStatuses.has(status);
                    const dotColor = statusDotColors[status];
                    return (
                      <button
                        key={status}
                        onClick={() => toggleStatus(status)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium transition-all cursor-pointer ${
                          isActive
                            ? 'bg-primary/15 text-primary border border-primary/30 shadow-sm'
                            : 'bg-background/60 text-muted-foreground border border-border/30 hover:border-border/60'
                        }`}
                      >
                        <div className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                        {statusLabels[status]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Airline filter */}
              {airlines.length > 1 && (
                <div>
                  <div className="text-[10px] text-muted-foreground mb-1.5 font-medium">航空公司</div>
                  <div className="flex flex-wrap gap-1.5">
                    {airlines.map(([code, name]) => {
                      const isActive = selectedAirlines.has(code);
                      return (
                        <button
                          key={code}
                          onClick={() => toggleAirline(code)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium transition-all cursor-pointer ${
                            isActive
                              ? 'bg-primary/15 text-primary border border-primary/30 shadow-sm'
                              : 'bg-background/60 text-muted-foreground border border-border/30 hover:border-border/60'
                          }`}
                        >
                          <span className="font-bold">{code}</span>
                          <span className="hidden sm:inline">{name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Clear button */}
              {hasFilters && (
                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[10px] text-muted-foreground hover:text-foreground h-6 px-2"
                    onClick={clearAll}
                  >
                    <X className="h-3 w-3 mr-0.5" />
                    清除筛选
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
