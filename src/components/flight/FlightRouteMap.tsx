'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { useTheme } from 'next-themes';
import { type FlightInfo, getAirlineBrand } from '@/types/flight';

// ── Airport Coordinate Registry ────────────────────────────────────────────
const AIRPORT_COORDS: Record<string, [number, number]> = {
  // Chinese mainland
  PEK: [116.6, 40.1],
  SHA: [121.5, 31.3],
  PVG: [121.8, 31.1],
  CAN: [113.3, 23.4],
  SZX: [113.8, 22.6],
  CTU: [104.1, 30.6],
  XIY: [108.9, 34.4],
  HGH: [120.4, 30.3],
  XMN: [118.1, 24.5],
  TNA: [117.2, 36.7],
  WUH: [114.3, 30.6],
  CSX: [113.0, 28.2],
  NKG: [118.8, 32.1],
  CGO: [113.7, 34.8],
  DLC: [121.7, 38.9],
  SHE: [123.4, 41.8],
  TAO: [120.4, 36.1],
  KMG: [102.7, 25.0],
  URC: [87.6, 43.8],
  LHW: [103.8, 36.1],
  FOC: [119.6, 26.1],
  KWE: [106.7, 26.6],
  HRB: [126.6, 45.8],
  CHG: [125.3, 43.9],
  // Hong Kong
  HKG: [113.9, 22.3],
  // East Asia
  NRT: [139.7, 35.8],
  ICN: [126.5, 37.5],
  // Southeast Asia
  SIN: [103.9, 1.4],
  BKK: [100.7, 13.7],
  // Americas
  SFO: [-122.4, 37.6],
  LAX: [-118.4, 34.1],
  // Europe
  LHR: [-0.5, 51.5],
};

// ── Tailwind bg-* class → hex color ───────────────────────────────────────
const AIRLINE_HEX: Record<string, string> = {
  'bg-red-500': '#ef4444', 'bg-red-600': '#dc2626', 'bg-red-700': '#b91c1c', 'bg-red-800': '#991b1b',
  'bg-blue-500': '#3b82f6', 'bg-blue-600': '#2563eb', 'bg-blue-700': '#1d4ed8', 'bg-blue-800': '#1e40af', 'bg-blue-900': '#1e3a8a',
  'bg-teal-500': '#14b8a6', 'bg-teal-600': '#0d9488', 'bg-teal-700': '#0f766e', 'bg-teal-800': '#115e59',
  'bg-green-500': '#22c55e', 'bg-green-600': '#16a34a', 'bg-green-700': '#15803d', 'bg-green-800': '#166534', 'bg-green-900': '#14532d',
  'bg-orange-400': '#fb923c', 'bg-orange-500': '#f97316', 'bg-orange-600': '#ea580c',
  'bg-amber-600': '#d97706',
  'bg-yellow-400': '#facc15', 'bg-yellow-500': '#eab308', 'bg-yellow-600': '#ca8a04',
  'bg-purple-500': '#a855f7', 'bg-purple-600': '#9333ea', 'bg-purple-700': '#7e22ce', 'bg-purple-800': '#6b21a8',
  'bg-fuchsia-500': '#d946ef', 'bg-fuchsia-600': '#c026d3', 'bg-fuchsia-700': '#a21caf',
  'bg-violet-600': '#7c3aed', 'bg-violet-700': '#6d28d9',
  'bg-sky-600': '#0284c7', 'bg-sky-700': '#0369a1',
  'bg-cyan-400': '#22d3ee', 'bg-cyan-500': '#06b6d4', 'bg-cyan-600': '#0891b2',
};

function airlineColor(code: string): string {
  const brand = getAirlineBrand(code);
  if (!brand) return '#94a3b8';
  return AIRLINE_HEX[brand.color] ?? '#94a3b8';
}

// ── Simplified land outlines (lon, lat) ───────────────────────────────────
const CHINA: [number, number][] = [
  [121.5,31.2],[121.8,31.0],[121.0,29.5],[120.5,28.5],[119.5,26.5],[118.5,24.5],
  [117.0,23.5],[115.5,22.8],[114.0,22.5],[113.0,22.2],[111.0,21.5],[110.0,20.0],
  [109.0,18.5],[108.5,19.0],[108.0,21.5],[107.0,22.0],[106.5,22.7],[105.5,23.0],
  [104.0,22.5],[103.0,22.0],[101.5,21.5],[100.0,21.5],[99.0,22.0],[98.5,24.0],
  [97.5,25.0],[98.0,26.5],[98.5,28.0],[97.5,28.5],[96.5,28.5],[92.0,27.5],
  [88.0,28.0],[85.0,28.5],[82.0,30.5],[80.0,32.0],[79.0,34.0],[78.5,35.5],
  [76.5,36.5],[75.5,37.0],[74.0,37.5],[73.5,39.5],[74.5,40.5],[76.0,41.0],
  [80.0,42.5],[83.0,45.0],[87.5,49.0],[91.0,46.0],[96.0,43.0],[100.0,42.5],
  [105.0,42.0],[108.0,42.0],[111.5,43.5],[115.0,45.0],[117.5,47.5],[119.5,49.5],
  [121.0,53.0],[123.5,53.5],[126.0,52.0],[128.0,49.5],[131.0,47.0],[133.0,48.5],
  [135.0,48.5],[134.5,47.0],[131.0,43.5],[130.5,42.5],[129.5,42.0],[128.0,41.5],
  [126.5,41.0],[125.0,40.5],[124.0,40.0],[122.5,39.5],[121.5,39.0],[121.0,37.5],
  [122.0,37.0],[122.5,37.5],[120.0,36.0],[119.5,35.0],[120.0,34.0],[120.5,33.0],
  [121.0,32.0],[121.5,31.2],
];

const JAPAN: [number, number][] = [
  [130.0,31.5],[131.0,32.5],[132.5,34.0],[134.0,35.0],[135.5,35.5],[136.5,35.0],
  [137.5,35.0],[139.0,35.5],[140.0,36.0],[140.5,37.0],[140.0,38.5],[140.5,40.0],
  [141.5,41.0],[142.0,42.5],[141.0,43.5],[140.5,44.5],[145.0,44.5],[145.5,43.5],
  [145.0,42.5],[144.5,42.0],[143.0,42.0],[142.0,41.5],[141.5,40.0],[140.5,39.5],
  [140.0,38.0],[139.5,37.0],[139.5,35.5],[138.0,34.5],[137.0,34.5],[136.0,34.5],
  [135.0,35.0],[134.0,34.0],[132.5,33.0],[131.5,32.0],[130.0,31.5],
];

const KOREA: [number, number][] = [
  [126.0,34.0],[126.5,34.5],[127.0,35.0],[127.5,35.5],[129.0,36.0],[129.5,37.0],
  [129.0,38.0],[128.5,38.5],[128.0,38.5],[127.5,38.0],[127.0,37.5],[126.5,37.5],
  [126.0,37.0],[125.5,37.5],[125.0,38.0],[125.5,39.5],[126.0,40.5],[127.0,41.5],
  [128.5,42.0],[129.5,42.5],[130.0,42.5],[130.5,41.0],[129.5,40.0],[129.0,39.5],
  [128.5,39.0],[128.0,38.5],[127.0,37.5],[126.0,37.0],[126.0,34.0],
];

const SE_ASIA: [number, number][] = [
  [100.0,14.0],[100.5,13.5],[101.0,12.5],[102.0,11.5],[103.0,10.5],[104.0,10.0],
  [104.5,10.5],[105.0,11.0],[105.5,12.0],[106.0,12.5],[107.0,12.0],[107.5,11.0],
  [108.0,10.5],[108.5,11.5],[109.0,12.0],[109.5,14.0],[109.0,16.0],[108.5,18.5],
  [107.5,20.0],[106.5,22.0],[106.0,22.5],[105.0,22.5],[104.5,22.0],[104.0,22.5],
  [103.0,22.0],[102.0,22.0],[101.5,21.0],[101.0,18.0],[100.5,16.0],[100.0,14.0],
];

// ── Per-flight computed data ───────────────────────────────────────────────
interface FlightPath {
  color: string;
  airlineName: string;
  x1: number; y1: number;   // departure canvas px
  x2: number; y2: number;   // arrival canvas px
  cpX: number; cpY: number; // bezier control point
  progress: number;         // 0-1
  isInFlight: boolean;
}

interface MapBounds {
  minLon: number; maxLon: number;
  minLat: number; maxLat: number;
}

// ── Utility: draw a filled + stroked polygon from lon/lat points ───────────
function drawLandmass(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  bounds: MapBounds,
  w: number, h: number,
  isDark: boolean,
) {
  const pad = 40;
  const uw = w - pad * 2;
  const uh = h - pad * 2;

  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const x = pad + ((points[i][0] - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * uw;
    const y = pad + ((bounds.maxLat - points[i][1]) / (bounds.maxLat - bounds.minLat)) * uh;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = isDark ? 'rgba(71,85,105,0.18)' : 'rgba(148,163,184,0.15)';
  ctx.fill();
  ctx.strokeStyle = isDark ? 'rgba(71,85,105,0.25)' : 'rgba(148,163,184,0.25)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

// ── Utility: rounded rectangle ─────────────────────────────────────────────
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// ── Props ──────────────────────────────────────────────────────────────────
interface FlightRouteMapProps {
  flights: FlightInfo[];
  className?: string;
}

// ── Component ──────────────────────────────────────────────────────────────
export default function FlightRouteMap({ flights, className = '' }: FlightRouteMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const { resolvedTheme } = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Reactive theme ref
  const themeRef = useRef(false);
  useEffect(() => { themeRef.current = resolvedTheme === 'dark'; }, [resolvedTheme]);

  // Resize observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        setSize({ w: Math.floor(e.contentRect.width), h: Math.floor(e.contentRect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Core draw effect ────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.w === 0 || size.h === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const W = size.w;
    const H = size.h;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.scale(dpr, dpr);

    const isDark = themeRef.current;
    const PAD = 40;

    // ── Compute bounds ──────────────────────────────────────────────────
    let minLon = 70, maxLon = 150, minLat = 0, maxLat = 55;
    for (const f of flights) {
      for (const code of [f.departure.code, f.arrival.code]) {
        const c = AIRPORT_COORDS[code];
        if (c) {
          minLon = Math.min(minLon, c[0]);
          maxLon = Math.max(maxLon, c[0]);
          minLat = Math.min(minLat, c[1]);
          maxLat = Math.max(maxLat, c[1]);
        }
      }
    }
    const lonPad = (maxLon - minLon) * 0.1 || 5;
    const latPad = (maxLat - minLat) * 0.1 || 3;
    const bounds: MapBounds = {
      minLon: minLon - lonPad, maxLon: maxLon + lonPad,
      minLat: minLat - latPad, maxLat: maxLat + latPad,
    };
    const uw = W - PAD * 2;
    const uh = H - PAD * 2;

    // ── Coordinate transform ───────────────────────────────────────────
    const toXY = (lon: number, lat: number): [number, number] => [
      PAD + ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * uw,
      PAD + ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * uh,
    ];

    // ── Build flight paths ─────────────────────────────────────────────
    const paths: FlightPath[] = [];
    const airlinesMap = new Map<string, { name: string; color: string }>();

    for (const f of flights) {
      const dep = AIRPORT_COORDS[f.departure.code];
      const arr = AIRPORT_COORDS[f.arrival.code];
      if (!dep || !arr) continue;

      const [x1, y1] = toXY(dep[0], dep[1]);
      const [x2, y2] = toXY(arr[0], arr[1]);
      const dx = x2 - x1, dy = y2 - y1;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const arcH = Math.min(dist * 0.3, 80);
      const cpX = (x1 + x2) / 2 - (dy / dist) * arcH * 0.3;
      const cpY = (y1 + y2) / 2 - arcH;

      const color = airlineColor(f.airlineCode);
      const brand = getAirlineBrand(f.airlineCode);
      if (brand && !airlinesMap.has(brand.code)) {
        airlinesMap.set(brand.code, { name: brand.name, color });
      }

      paths.push({
        color,
        airlineName: brand?.name ?? f.airline ?? f.airlineCode,
        x1, y1, x2, y2, cpX, cpY,
        progress: f.progress / 100,
        isInFlight: f.status === 'in_flight' || f.status === 'departed',
      });
    }

    // ── Draw scene function (used for both static and animated frames) ─
    const drawScene = (planeTime: number) => {
      // Background
      ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(0, 0, W, H);

      // Grid lines
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.07)' : 'rgba(100,116,139,0.08)';
      ctx.lineWidth = 0.5;
      const lonStep = 10;
      for (let lon = Math.ceil(bounds.minLon / lonStep) * lonStep; lon <= bounds.maxLon; lon += lonStep) {
        const [x] = toXY(lon, 0);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      const latStep = 10;
      for (let lat = Math.ceil(bounds.minLat / latStep) * latStep; lat <= bounds.maxLat; lat += latStep) {
        const [, y] = toXY(0, lat);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      // Landmasses
      drawLandmass(ctx, CHINA, bounds, W, H, isDark);
      drawLandmass(ctx, JAPAN, bounds, W, H, isDark);
      drawLandmass(ctx, KOREA, bounds, W, H, isDark);
      drawLandmass(ctx, SE_ASIA, bounds, W, H, isDark);

      // Flight routes
      for (const p of paths) {
        // Arc line
        ctx.beginPath();
        ctx.moveTo(p.x1, p.y1);
        ctx.quadraticCurveTo(p.cpX, p.cpY, p.x2, p.y2);
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = isDark ? 0.65 : 0.5;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Departure & arrival dots
        for (const [px, py] of [[p.x1, p.y1], [p.x2, p.y2]]) {
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
          // Glow
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = isDark ? 0.15 : 0.12;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Animated plane
        if (p.isInFlight) {
          const t = (planeTime * 0.0003 + p.progress) % 1;
          const mt = 1 - t;
          const bx = mt * mt * p.x1 + 2 * mt * t * p.cpX + t * t * p.x2;
          const by = mt * mt * p.y1 + 2 * mt * t * p.cpY + t * t * p.y2;

          // Tangent angle
          const t2 = Math.min(t + 0.01, 1);
          const mt2 = 1 - t2;
          const bx2 = mt2 * mt2 * p.x1 + 2 * mt2 * t2 * p.cpX + t2 * t2 * p.x2;
          const by2 = mt2 * mt2 * p.y1 + 2 * mt2 * t2 * p.cpY + t2 * t2 * p.y2;
          const angle = Math.atan2(by2 - by, bx2 - bx);

          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(angle);

          // Plane shape (arrow/triangle)
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-5, -5);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fillStyle = p.color;
          ctx.fill();

          // Pulsing glow
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = 0.12 + 0.06 * Math.sin(planeTime * 0.005);
          ctx.fill();
          ctx.globalAlpha = 1;

          ctx.restore();
        }
      }

      // Legend
      if (airlinesMap.size > 0) {
        const entries = Array.from(airlinesMap.values());
        const lineH = 18;
        const lPad = 12;
        const legW = 130;
        const legH = entries.length * lineH + lPad * 2;
        const legX = 12;
        const legY = H - legH - 12;

        ctx.fillStyle = isDark ? 'rgba(15,23,42,0.88)' : 'rgba(248,250,252,0.92)';
        ctx.strokeStyle = isDark ? 'rgba(71,85,105,0.3)' : 'rgba(203,213,225,0.5)';
        ctx.lineWidth = 1;
        roundRect(ctx, legX, legY, legW, legH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.font = '11px system-ui, -apple-system, sans-serif';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          const cy = legY + lPad + i * lineH + lineH / 2;
          ctx.beginPath();
          ctx.arc(legX + lPad, cy, 4, 0, Math.PI * 2);
          ctx.fillStyle = e.color;
          ctx.fill();
          ctx.fillStyle = isDark ? '#cbd5e1' : '#475569';
          ctx.fillText(e.name, legX + lPad + 12, cy);
        }
      }
    };

    // ── Static or animated ─────────────────────────────────────────────
    const hasInFlight = paths.some((p) => p.isInFlight);

    if (hasInFlight) {
      let t0: number | null = null;
      const loop = (ts: number) => {
        if (t0 === null) t0 = ts;
        drawScene(ts - t0);
        frameRef.current = requestAnimationFrame(loop);
      };
      frameRef.current = requestAnimationFrame(loop);
    } else {
      drawScene(0);
    }

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
  }, [flights, size, resolvedTheme]);

  return (
    <div ref={containerRef} className={`relative w-full h-full min-h-[300px] ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      {flights.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="text-sm text-slate-400 dark:text-slate-500 select-none">
            查询航班后将在此显示航线图
          </p>
        </div>
      )}
    </div>
  );
}
