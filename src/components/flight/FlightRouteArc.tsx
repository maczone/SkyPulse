'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { FlightStatus } from '@/types/flight';

interface FlightRouteArcProps {
  from: string;
  to: string;
  status: FlightStatus;
  progress: number;
}

// Quadratic bezier control points
const P0 = { x: 10, y: 60 }; // departure
const P1 = { x: 100, y: 8 }; // control point (apex of arc)
const P2 = { x: 190, y: 60 }; // arrival

/** Evaluate quadratic bezier at parameter t ∈ [0,1] */
function bezierPoint(t: number) {
  const mt = 1 - t;
  return {
    x: mt * mt * P0.x + 2 * mt * t * P1.x + t * t * P2.x,
    y: mt * mt * P0.y + 2 * mt * t * P1.y + t * t * P2.y,
  };
}

/** Evaluate tangent on quadratic bezier at parameter t (not normalised) */
function bezierTangent(t: number) {
  const mt = 1 - t;
  return {
    x: 2 * mt * (P1.x - P0.x) + 2 * t * (P2.x - P1.x),
    y: 2 * mt * (P1.y - P0.y) + 2 * t * (P2.y - P1.y),
  };
}

/** Angle (degrees) of the tangent at parameter t — used to rotate the plane icon */
function bezierAngle(t: number): number {
  const { x, y } = bezierTangent(t);
  return Math.atan2(y, x) * (180 / Math.PI);
}

/** Build an SVG quadratic bezier path string */
function quadPath(sx: number, sy: number, cx: number, cy: number, ex: number, ey: number) {
  return `M ${sx},${sy} Q ${cx},${cy} ${ex},${ey}`;
}

/** Split the full bezier at parameter t, returning the left sub-curve path */
function completedPath(t: number): string {
  const mid = bezierPoint(t);
  const cx = (1 - t) * P0.x + t * P1.x;
  const cy = (1 - t) * P0.y + t * P1.y;
  return quadPath(P0.x, P0.y, cx, cy, mid.x, mid.y);
}

/** Split the full bezier at parameter t, returning the right sub-curve path */
function remainingPath(t: number): string {
  const mid = bezierPoint(t);
  const cx = (1 - t) * P1.x + t * P2.x;
  const cy = (1 - t) * P1.y + t * P2.y;
  return quadPath(mid.x, mid.y, cx, cy, P2.x, P2.y);
}

export function FlightRouteArc({ from, to, status, progress }: FlightRouteArcProps) {
  const t = Math.max(0, Math.min(1, progress / 100));

  const isCancelled = status === 'cancelled';
  const isComplete = status === 'arrived' || status === 'landed';
  const isInFlight = status === 'in_flight' || status === 'departed';

  const planePos = useMemo(() => bezierPoint(t), [t]);
  const planeAngle = useMemo(() => bezierAngle(t), [t]);

  const donePath = useMemo(() => completedPath(t), [t]);
  const restPath = useMemo(() => remainingPath(t), [t]);

  return (
    <div className="relative w-full select-none" aria-label={`Route from ${from} to ${to}`}>
      <svg
        viewBox="0 0 200 80"
        className="w-full h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Gradient for completed arc */}
          <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.5" />
            <stop offset="50%" stopColor="hsl(var(--primary))" stopOpacity="1" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.7" />
          </linearGradient>

          {/* Glow filter for the plane */}
          <filter id="planeGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ---- Remaining route (dashed, behind) ---- */}
        {!isCancelled && !isComplete && t < 1 && (
          <path
            d={restPath}
            stroke="hsl(var(--muted-foreground) / 0.25)"
            strokeWidth={1.5}
            strokeDasharray="3 3"
            strokeLinecap="round"
          />
        )}

        {/* Full path muted when cancelled */}
        {isCancelled && (
          <path
            d={quadPath(P0.x, P0.y, P1.x, P1.y, P2.x, P2.y)}
            stroke="hsl(var(--destructive) / 0.35)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
        )}

        {/* ---- Completed route (gradient) ---- */}
        {!isCancelled && t > 0 && (
          <motion.path
            d={donePath}
            stroke="url(#arcGrad)"
            strokeWidth={2}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: 'easeInOut' }}
          />
        )}

        {/* Completed full arc when arrived/landed */}
        {isComplete && (
          <motion.path
            d={quadPath(P0.x, P0.y, P1.x, P1.y, P2.x, P2.y)}
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: 'easeInOut' }}
          />
        )}

        {/* ---- Departure dot ---- */}
        <circle
          cx={P0.x}
          cy={P0.y}
          r={3}
          fill={isComplete ? 'hsl(142 71% 45%)' : isCancelled ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
          stroke="hsl(var(--background))"
          strokeWidth={1.5}
        />

        {/* ---- Arrival dot ---- */}
        <circle
          cx={P2.x}
          cy={P2.y}
          r={3}
          fill={isComplete ? 'hsl(142 71% 45%)' : isCancelled ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground) / 0.4)'}
          stroke="hsl(var(--background))"
          strokeWidth={1.5}
        />

        {/* ---- Animated airplane ---- */}
        {(isInFlight || (t > 0 && t < 1)) && !isCancelled && (
          <motion.g
            filter="url(#planeGlow)"
            initial={false}
            animate={{
              attrX: planePos.x,
              attrY: planePos.y,
              rotate: planeAngle,
            }}
            transition={{ type: 'spring', stiffness: 60, damping: 20, mass: 0.8 }}
            style={{ originX: `${planePos.x}px`, originY: `${planePos.y}px` }}
          >
            <g transform={`translate(${planePos.x}, ${planePos.y}) rotate(${planeAngle})`}>
              {/* Simple airplane silhouette */}
              <path
                d="M 0,-2.8 L 1.2,-0.6 L 4.5,0.4 L 1.2,0.2 L 0.6,2 L 0.6,3 L 0,2.2 L -0.6,3 L -0.6,2 L -1.2,0.2 L -4.5,0.4 L -1.2,-0.6 Z"
                fill="hsl(var(--primary))"
              />
            </g>
          </motion.g>
        )}

        {/* Plane at arrival when complete */}
        {isComplete && (
          <motion.g
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.6 }}
            transform={`translate(${P2.x}, ${P2.y})`}
          >
            <g transform={`translate(${P2.x}, ${P2.y})`}>
              <circle r="5" fill="hsl(142 71% 45%)" opacity="0.2" />
              <path
                d="M 0,-2.8 L 1.2,-0.6 L 4.5,0.4 L 1.2,0.2 L 0.6,2 L 0.6,3 L 0,2.2 L -0.6,3 L -0.6,2 L -1.2,0.2 L -4.5,0.4 L -1.2,-0.6 Z"
                fill="hsl(142 71% 45%)"
                transform="rotate(75)"
              />
            </g>
          </motion.g>
        )}
      </svg>

      {/* ---- Airport labels ---- */}
      <div className="flex justify-between mt-0.5 px-0.5">
        <span className="text-[11px] font-semibold tracking-wide text-foreground/80">
          {from}
        </span>
        <span className="text-[11px] font-semibold tracking-wide text-foreground/80">
          {to}
        </span>
      </div>
    </div>
  );
}
