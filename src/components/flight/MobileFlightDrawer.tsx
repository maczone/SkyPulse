'use client';

import React from 'react';
import { Plane } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { statusLabels, statusColors, statusDotColors } from '@/types/flight';
import type { TrackedFlightData } from '@/types/flight';

interface MobileFlightDrawerProps {
  trackedFlights?: TrackedFlightData[];
  flights?: TrackedFlightData[];
  onSelectFlight?: (flightNumber: string) => void;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
};

export function MobileFlightDrawer({
  trackedFlights,
  flights,
  onSelectFlight,
}: MobileFlightDrawerProps) {
  const flightList = trackedFlights ?? flights ?? [];
  return (
    <>
      {/* Floating trigger button — mobile only */}
      {flightList.length > 0 && (
        <div className="fixed bottom-6 right-6 z-40 md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <button
                type="button"
                className="relative flex items-center justify-center h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 active:scale-95 transition-transform"
                aria-label={`查看 ${flightList.length} 个追踪航班`}
              >
                <Plane className="h-6 w-6" />
                <span className="absolute -top-1 -right-1 flex items-center justify-center h-5 min-w-[20px] px-1 rounded-full bg-destructive text-destructive-foreground text-[11px] font-bold leading-none">
                  {flightList.length}
                </span>
              </button>
            </SheetTrigger>

            <SheetContent
              side="bottom"
              className="rounded-t-2xl bg-background/80 backdrop-blur-xl border-border/40"
            >
              {/* Drag handle indicator */}
              <div className="flex justify-center pt-2 pb-1">
                <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
              </div>

              <SheetHeader className="px-4 pb-0">
                <div className="flex items-center gap-2">
                  <Plane className="h-4 w-4 text-primary" />
                  <SheetTitle className="text-base">
                    追踪的航班
                  </SheetTitle>
                  <Badge variant="secondary" className="text-xs">
                    {flightList.length}
                  </Badge>
                </div>
                <SheetDescription className="text-xs text-muted-foreground">
                  点击航班查看详情
                </SheetDescription>
              </SheetHeader>

              {/* Flight list */}
              <div className="max-h-[60vh] overflow-y-auto px-4 pb-6 pt-2 custom-scrollbar">
                {flightList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                    <Plane className="h-10 w-10 mb-3 opacity-30" />
                    <p className="text-sm">暂无追踪航班</p>
                    <p className="text-xs opacity-60 mt-1">
                      搜索航班后可以添加到追踪列表
                    </p>
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={flightList.map((f) => f.id).join(',')}
                      variants={listVariants}
                      initial="hidden"
                      animate="visible"
                      className="space-y-2"
                    >
                      {flightList.map((flight) => {
                        const statusKey =
                          flight.status as keyof typeof statusLabels;
                        const label =
                          statusLabels[statusKey] || '未知';
                        const color =
                          statusColors[statusKey] ||
                          statusColors.unknown;
                        const dotColor =
                          statusDotColors[statusKey] ||
                          statusDotColors.unknown;

                        return (
                          <motion.button
                            key={flight.id ?? flight.flightNumber}
                            variants={itemVariants}
                            type="button"
                            onClick={() =>
                              onSelectFlight?.(flight.flightNumber)
                            }
                            className="w-full text-left rounded-xl bg-card/60 backdrop-blur-sm border border-border/40 p-3 active:scale-[0.98] transition-all hover:bg-card/80 hover:border-border/60"
                          >
                            {/* Row 1: flight number + status */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div
                                  className={`h-2 w-2 rounded-full flex-shrink-0 ${dotColor} ${
                                    flight.status === 'in_flight'
                                      ? 'animate-pulse'
                                      : ''
                                  }`}
                                />
                                <span className="text-sm font-semibold truncate">
                                  {flight.flightNumber}
                                </span>
                                <span className="text-xs text-muted-foreground truncate">
                                  {flight.airline}
                                </span>
                              </div>
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium flex-shrink-0 ${color}`}
                              >
                                {label}
                              </span>
                            </div>

                            {/* Row 2: route */}
                            <div className="text-xs text-muted-foreground mt-1.5 pl-4 flex items-center gap-1.5">
                              <span>{flight.departure}</span>
                              <span className="text-muted-foreground/50">
                                →
                              </span>
                              <span>{flight.arrival}</span>
                              {flight.date && (
                                <>
                                  <span className="text-muted-foreground/50">
                                    |
                                  </span>
                                  <span>{flight.date}</span>
                                </>
                              )}
                            </div>
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      )}
    </>
  );
}
