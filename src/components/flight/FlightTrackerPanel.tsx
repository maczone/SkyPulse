'use client';

import React, { useEffect, useCallback } from 'react';
import { Bell, Trash2, Plane, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFlightStore } from '@/store/flight-store';
import { statusLabels, statusDotColors } from '@/types/flight';
import type { TrackedFlightData } from '@/types/flight';
import { FlightNoteEditor } from './FlightNoteEditor';

export function FlightTrackerPanel() {
  const { trackedFlights, setTrackedFlights, removeTrackedFlight } = useFlightStore();

  const fetchTrackedFlights = useCallback(async () => {
    try {
      const res = await fetch('/api/flights/track');
      const data = await res.json();
      if (data.success) {
        setTrackedFlights(data.flights);
      }
    } catch (e) {
      console.error('Failed to fetch tracked flights:', e);
    }
  }, [setTrackedFlights]);

  useEffect(() => {
    fetchTrackedFlights();
  }, [fetchTrackedFlights]);

  const handleRemove = async (id: string) => {
    try {
      await fetch(`/api/flights/track?id=${id}`, { method: 'DELETE' });
      removeTrackedFlight(id);
    } catch (e) {
      console.error('Failed to remove tracked flight:', e);
    }
  };

  const handleRefreshAll = async () => {
    for (const flight of trackedFlights) {
      try {
        await fetch('/api/flights/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ flightNumber: flight.flightNumber, date: flight.date }),
        });
      } catch (e) {
        console.error('Failed to refresh flight:', e);
      }
    }
    // Re-fetch after a short delay
    setTimeout(fetchTrackedFlights, 1000);
  };

  const handleSaveNote = async (id: string, note: string) => {
    try {
      await fetch(`/api/flights/track?id=${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note }),
      });
      // Update local store
      setTrackedFlights(
        trackedFlights.map((f: TrackedFlightData) =>
          f.id === id ? { ...f, note } : f
        )
      );
    } catch (e) {
      console.error('Failed to save note:', e);
    }
  };

  if (trackedFlights.length === 0) {
    return (
      <div className="text-center py-8">
        <Plane className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">暂无追踪航班</p>
        <p className="text-xs text-muted-foreground/60 mt-1">搜索航班后可以添加到追踪列表</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Tracker Header */}
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">追踪航班</span>
          <Badge variant="secondary" className="text-xs">{trackedFlights.length}</Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground hover:text-foreground"
          onClick={handleRefreshAll}
        >
          <RefreshCw className="h-3 w-3 mr-1" />
          全部刷新
        </Button>
      </div>

      {/* Tracked Flight List */}
      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
        {trackedFlights.map((flight: TrackedFlightData) => {
          const dotColor = statusDotColors[(flight.status as keyof typeof statusDotColors)] || statusDotColors.unknown;
          const label = statusLabels[(flight.status as keyof typeof statusLabels)] || '未知';

          return (
            <div
              key={flight.id}
              className="group flex flex-col gap-1 p-3 rounded-xl bg-card/60 backdrop-blur-sm border border-border/40 hover:bg-card/80 hover:border-border/60 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`h-2 w-2 rounded-full ${dotColor} ${flight.status === 'in_flight' ? 'animate-pulse' : ''} flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{flight.flightNumber}</span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">{label}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      <span>{flight.departure}</span>
                      <span className="text-muted-foreground/50">→</span>
                      <span>{flight.arrival}</span>
                      <span className="text-muted-foreground/50">|</span>
                      <span>{flight.date}</span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive flex-shrink-0"
                  onClick={() => handleRemove(flight.id!)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              {/* Note Editor */}
              <div className="pl-5">
                <FlightNoteEditor
                  flightId={flight.id!}
                  initialNote={flight.note || ''}
                  onSave={handleSaveNote}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
