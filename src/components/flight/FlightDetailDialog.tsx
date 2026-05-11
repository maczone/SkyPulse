'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plane, Clock, AlertTriangle, MapPin, CalendarDays,
  ArrowRightLeft, Info, Bell, BellOff,
  Copy, CheckCheck
} from 'lucide-react';
import { FlightShareButton } from './FlightShareButton';
import { AirportWeatherBadge } from './AirportWeatherBadge';
import { FlightStatusBadge } from './FlightStatusBadge';
import { FlightCalendarExport } from './FlightCalendarExport';
import { FlightProgressRing } from './ProgressRing';
import { FlightDelayAlert } from './FlightDelayAlert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { type FlightInfo, statusLabels, statusColors, statusDotColors } from '@/types/flight';
import { FlightRouteArc } from './FlightRouteArc';

interface FlightDetailDialogProps {
  flight: FlightInfo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTrack?: (flight: FlightInfo) => void;
  onRefresh?: (flightNumber: string) => void;
  isTracked?: boolean;
}

export function FlightDetailDialog({ flight, open, onOpenChange, onTrack, onRefresh, isTracked }: FlightDetailDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!flight) return null;

  const statusLabel = statusLabels[flight.status] || '未知';
  const statusColorClass = statusColors[flight.status] || statusColors.unknown;
  const dotColorClass = statusDotColors[flight.status] || statusDotColors.unknown;

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '--:--';
    try {
      return new Date(dateStr).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return '--';
    try {
      const d = new Date(dateStr);
      return `${d.getMonth() + 1}/${d.getDate()} ${formatTime(dateStr)}`;
    } catch {
      return '--';
    }
  };

  const handleCopy = () => {
    const text = `${flight.flightNumber} ${flight.departure.code}→${flight.arrival.code} ${formatDateTime(flight.scheduledDeparture)} - ${formatDateTime(flight.scheduledArrival)} ${statusLabel}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden gap-0 border-border/40 bg-card/95 backdrop-blur-xl">
        {/* Status bar top */}
        <div className={`h-1.5 bg-gradient-to-r ${flight.status === 'delayed' ? 'from-orange-500 to-red-500' : flight.status === 'cancelled' ? 'from-red-600 to-red-800' : 'from-primary/60 to-primary/20'}`} />

        <div className="p-5 pb-4">
          <DialogHeader className="sr-only">
            <DialogTitle>航班详情 - {flight.flightNumber}</DialogTitle>
          </DialogHeader>

          {/* Header row */}
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-base font-bold text-primary border border-primary/10">
                  {flight.airlineCode}
                </div>
                {/* Progress ring overlay */}
                <div className="absolute -bottom-1 -right-1">
                  <FlightProgressRing status={flight.status} progress={flight.progress} size={28} />
                </div>
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">{flight.flightNumber}</h2>
                <p className="text-xs text-muted-foreground">{flight.airline}</p>
              </div>
            </div>
            <FlightStatusBadge status={flight.status} size="md" animated />
          </div>

          {/* Route Arc Visualization */}
          <div className="bg-muted/30 rounded-2xl p-4 pb-3 mb-4">
            <FlightRouteArc
              from={flight.departure.code}
              to={flight.arrival.code}
              status={flight.status}
              progress={flight.progress}
            />
            <div className="flex items-center justify-between mt-2 px-1">
              <div className="text-left">
                <div className="text-sm font-semibold">{flight.departure.city}</div>
                <div className="text-[10px] text-muted-foreground">{flight.departure.name}</div>
                <AirportWeatherBadge airportCode={flight.departure.code} airportCity={flight.departure.city} compact />
              </div>
              <div className="text-center">
                {flight.duration && (
                  <span className="text-[10px] text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-md">
                    {flight.duration}
                  </span>
                )}
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{flight.arrival.city}</div>
                <div className="text-[10px] text-muted-foreground">{flight.arrival.name}</div>
                <AirportWeatherBadge airportCode={flight.arrival.code} airportCity={flight.arrival.city} compact />
              </div>
            </div>
          </div>

          {/* Time Details */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl bg-muted/30 p-3">
              <div className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1">
                <Plane className="h-3 w-3 rotate-45" />
                起飞
              </div>
              <div className="text-lg font-bold">{formatTime(flight.scheduledDeparture)}</div>
              <div className="text-[10px] text-muted-foreground">{formatDateTime(flight.scheduledDeparture)}</div>
              {flight.estimatedDeparture && (
                <div className="flex items-center gap-1 text-xs text-orange-500 mt-1">
                  <AlertTriangle className="h-3 w-3" />
                  预计 {formatTime(flight.estimatedDeparture)}
                </div>
              )}
            </div>
            <div className="rounded-xl bg-muted/30 p-3">
              <div className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1">
                <Plane className="h-3 w-3" style={{ transform: 'rotate(-45deg)' }} />
                到达
              </div>
              <div className="text-lg font-bold">{formatTime(flight.scheduledArrival)}</div>
              <div className="text-[10px] text-muted-foreground">{formatDateTime(flight.scheduledArrival)}</div>
              {flight.estimatedArrival && (
                <div className="flex items-center gap-1 text-xs text-teal-500 mt-1">
                  <Clock className="h-3 w-3" />
                  预计 {formatTime(flight.estimatedArrival)}
                </div>
              )}
            </div>
          </div>

          {/* Delay Risk Alert */}
          <div className="mb-4">
            <FlightDelayAlert flight={flight} />
          </div>

          <Separator className="my-4 bg-border/30" />

          {/* Detail Info Grid */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {flight.gate && (
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground">登机口</div>
                  <div className="font-semibold text-sm">{flight.gate}</div>
                </div>
              </div>
            )}
            {flight.terminal && (
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                  <Info className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground">航站楼</div>
                  <div className="font-semibold text-sm">{flight.terminal}</div>
                </div>
              </div>
            )}
            {flight.aircraft && (
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                  <Plane className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground">机型</div>
                  <div className="font-semibold text-sm">{flight.aircraft}</div>
                </div>
              </div>
            )}
            {flight.date && (
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                  <CalendarDays className="h-3.5 w-3.5 text-primary" />
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground">日期</div>
                  <div className="font-semibold text-sm">{flight.date}</div>
                </div>
              </div>
            )}
            {flight.delayMinutes && flight.delayMinutes > 0 && (
              <div className="col-span-2 flex items-center gap-2.5 p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/20">
                <AlertTriangle className="h-4 w-4 text-orange-500 flex-shrink-0" />
                <div>
                  <div className="text-[10px] text-orange-500/80">延误信息</div>
                  <div className="font-semibold text-sm text-orange-600 dark:text-orange-400">
                    预计延误 {flight.delayMinutes} 分钟
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between px-5 py-3 bg-muted/30 border-t border-border/20">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={handleCopy}
            >
              {copied ? <CheckCheck className="h-3.5 w-3.5 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
              {copied ? '已复制' : '复制信息'}
            </Button>
            <FlightShareButton flight={flight} showLabel />
            <FlightCalendarExport flight={flight} variant="icon" size="sm" />
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => onRefresh(flight.flightNumber)}
              >
                <ArrowRightLeft className="h-3.5 w-3.5 mr-1" />
                刷新
              </Button>
            )}
            {onTrack && (
              <Button
                size="sm"
                className="text-xs"
                onClick={() => onTrack(flight)}
              >
                {isTracked ? <BellOff className="h-3.5 w-3.5 mr-1" /> : <Bell className="h-3.5 w-3.5 mr-1" />}
                {isTracked ? '取消追踪' : '追踪航班'}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
