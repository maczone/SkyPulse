'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Plane, Clock, AlertTriangle, MapPin, Bookmark, BookmarkCheck, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { type FlightInfo, statusLabels, statusColors, statusDotColors } from '@/types/flight';
import { useFlightStore } from '@/store/flight-store';
import { FlightProgress } from './FlightProgress';
import { FlightShareButton } from './FlightShareButton';

interface FlightCardProps {
  flight: FlightInfo;
  isDetailView?: boolean;
  onRefresh?: () => void;
}

export function FlightCard({ flight, isDetailView = false, onRefresh }: FlightCardProps) {
  const { toggleFavorite } = useFlightStore();

  const statusLabel = statusLabels[flight.status] || '未知';
  const statusColorClass = statusColors[flight.status] || statusColors.unknown;
  const dotColorClass = statusDotColors[flight.status] || statusDotColors.unknown;

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '--:--';
    try {
      const date = new Date(dateStr);
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`group relative rounded-2xl border border-border/50 bg-card/80 backdrop-blur-xl shadow-lg shadow-black/5 overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-black/10 hover:border-border/80`}
    >
      {/* Top gradient line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            {/* Airline Logo placeholder */}
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-sm font-bold text-primary border border-primary/10">
              {flight.airlineCode}
            </div>
            <div>
              <h3 className="text-base font-semibold tracking-tight">{flight.flightNumber}</h3>
              <p className="text-xs text-muted-foreground">{flight.airline}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={`${statusColorClass} text-xs font-medium border-0 px-2.5 py-0.5 flex items-center gap-1.5`}>
              <span className={`h-1.5 w-1.5 rounded-full ${dotColorClass} ${flight.status === 'in_flight' ? 'animate-pulse' : ''}`} />
              {statusLabel}
            </Badge>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => toggleFavorite(flight.flightNumber)}
                >
                  {flight.isFavorite ? (
                    <BookmarkCheck className="h-4 w-4 text-primary" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{flight.isFavorite ? '取消收藏' : '收藏航班'}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <FlightShareButton flight={flight} />
                </div>
              </TooltipTrigger>
              <TooltipContent>分享航班</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Route Display */}
        <div className="relative flex items-center justify-between py-3">
          {/* Departure */}
          <div className="text-center min-w-[90px]">
            <div className="text-2xl font-bold tracking-tight">{flight.departure.code}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{flight.departure.city}</div>
            <div className="text-sm font-medium mt-1">{formatTime(flight.scheduledDeparture)}</div>
            {flight.estimatedDeparture && flight.status === 'delayed' && (
              <div className="flex items-center gap-0.5 text-xs text-orange-500 mt-0.5">
                <AlertTriangle className="h-3 w-3" />
                {formatTime(flight.estimatedDeparture)}
              </div>
            )}
          </div>

          {/* Flight Path Visualization */}
          <div className="flex-1 mx-4">
            <FlightProgress
              status={flight.status}
              progress={flight.progress}
            />
            <div className="text-center mt-1">
              <span className="text-xs text-muted-foreground">
                {flight.duration || '--'}
              </span>
            </div>
          </div>

          {/* Arrival */}
          <div className="text-center min-w-[90px]">
            <div className="text-2xl font-bold tracking-tight">{flight.arrival.code}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{flight.arrival.city}</div>
            <div className="text-sm font-medium mt-1">{formatTime(flight.scheduledArrival)}</div>
            {flight.estimatedArrival && (
              <div className="flex items-center gap-0.5 text-xs text-teal-500 mt-0.5">
                <Clock className="h-3 w-3" />
                预计 {formatTime(flight.estimatedArrival)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detail Section (expandable in detail view) */}
      {isDetailView && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="border-t border-border/30"
        >
          <div className="p-4 pt-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              {flight.gate && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <div className="text-muted-foreground">登机口</div>
                    <div className="font-medium">{flight.gate}</div>
                  </div>
                </div>
              )}
              {flight.terminal && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <div className="text-muted-foreground">航站楼</div>
                    <div className="font-medium">{flight.terminal}</div>
                  </div>
                </div>
              )}
              {flight.aircraft && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <Plane className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <div className="text-muted-foreground">机型</div>
                    <div className="font-medium">{flight.aircraft}</div>
                  </div>
                </div>
              )}
              {flight.date && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <div>
                    <div className="text-muted-foreground">日期</div>
                    <div className="font-medium">{flight.date}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Refresh button */}
            {onRefresh && (
              <div className="mt-3 flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground hover:text-foreground"
                  onClick={onRefresh}
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  刷新状态
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
