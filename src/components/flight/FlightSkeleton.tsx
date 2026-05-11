'use client';

import React from 'react';

/**
 * Skeleton placeholder that mimics the FlightCard layout.
 * Shows shimmer-pulsing blocks matching the card's structure:
 * top gradient line, header (logo + flight info + badge),
 * route section (departure code, progress bar, arrival code),
 * and bottom time info.
 */
export function FlightSkeleton() {
  return (
    <div className="relative rounded-2xl border border-border/50 bg-card/80 backdrop-blur-xl shadow-lg shadow-black/5 overflow-hidden">
      {/* Top gradient line */}
      <div className="h-[2px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            {/* Airline logo placeholder */}
            <div className="h-10 w-10 rounded-xl bg-muted/40 animate-shimmer" />
            <div className="flex flex-col gap-1.5">
              {/* Flight number */}
              <div className="h-4 w-24 rounded bg-muted/40 animate-shimmer" />
              {/* Airline name */}
              <div className="h-3 w-16 rounded bg-muted/40 animate-shimmer" />
            </div>
          </div>
          {/* Status badge */}
          <div className="h-5 w-16 rounded-full bg-muted/40 animate-shimmer" />
        </div>

        {/* Route Display */}
        <div className="flex items-center justify-between py-3">
          {/* Departure */}
          <div className="flex flex-col items-center gap-1 min-w-[90px]">
            {/* Airport code */}
            <div className="h-7 w-12 rounded bg-muted/40 animate-shimmer" />
            {/* City name */}
            <div className="h-3 w-14 rounded bg-muted/40 animate-shimmer" />
            {/* Departure time */}
            <div className="h-4 w-12 rounded bg-muted/40 animate-shimmer mt-1" />
          </div>

          {/* Progress bar area */}
          <div className="flex-1 mx-4 flex flex-col items-center gap-1">
            {/* Progress bar */}
            <div className="h-1 w-full rounded-full bg-muted/40 animate-shimmer" />
            {/* Duration text */}
            <div className="h-3 w-10 rounded bg-muted/40 animate-shimmer mt-1" />
          </div>

          {/* Arrival */}
          <div className="flex flex-col items-center gap-1 min-w-[90px]">
            {/* Airport code */}
            <div className="h-7 w-12 rounded bg-muted/40 animate-shimmer" />
            {/* City name */}
            <div className="h-3 w-14 rounded bg-muted/40 animate-shimmer" />
            {/* Arrival time */}
            <div className="h-4 w-12 rounded bg-muted/40 animate-shimmer mt-1" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton placeholder that mimics the FlightWidget layout.
 * Shows shimmer-pulsing blocks matching the widget's structure:
 * header (airline code, flight number, status dot),
 * main route (departure/arrival codes with progress bar),
 * time info bar, and current time display.
 */
export function FlightWidgetSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/40 bg-card/80 backdrop-blur-xl shadow-lg">
      <div className="p-4">
        {/* Widget Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {/* Airline code box */}
            <div className="h-8 w-8 rounded-lg bg-muted/40 animate-shimmer" />
            <div className="flex flex-col gap-1">
              {/* Flight number */}
              <div className="h-3.5 w-20 rounded bg-muted/40 animate-shimmer" />
              {/* Airline name */}
              <div className="h-2.5 w-14 rounded bg-muted/40 animate-shimmer" />
            </div>
          </div>
          {/* Status dot + label */}
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-muted/40 animate-shimmer" />
            <div className="h-3 w-12 rounded bg-muted/40 animate-shimmer" />
          </div>
        </div>

        {/* Main Route */}
        <div className="flex items-center justify-between mb-2">
          {/* Departure code + city */}
          <div className="flex flex-col items-center gap-1">
            <div className="h-5 w-10 rounded bg-muted/40 animate-shimmer" />
            <div className="h-2.5 w-12 rounded bg-muted/40 animate-shimmer" />
          </div>

          {/* Progress bar */}
          <div className="flex-1 mx-3">
            <div className="h-1 w-full rounded-full bg-muted/40 animate-shimmer" />
          </div>

          {/* Arrival code + city */}
          <div className="flex flex-col items-center gap-1">
            <div className="h-5 w-10 rounded bg-muted/40 animate-shimmer" />
            <div className="h-2.5 w-12 rounded bg-muted/40 animate-shimmer" />
          </div>
        </div>

        {/* Time Info Bar */}
        <div className="flex items-center justify-between text-[11px] mt-2 pt-2 border-t border-border/20">
          {/* Departure time */}
          <div className="h-3 w-16 rounded bg-muted/40 animate-shimmer" />
          {/* Arrival time */}
          <div className="h-3 w-16 rounded bg-muted/40 animate-shimmer" />
          {/* Remaining time */}
          <div className="h-3 w-14 rounded bg-muted/40 animate-shimmer" />
        </div>

        {/* Current Time */}
        <div className="text-center mt-2">
          <div className="h-2.5 w-16 mx-auto rounded bg-muted/40 animate-shimmer" />
        </div>
      </div>
    </div>
  );
}
