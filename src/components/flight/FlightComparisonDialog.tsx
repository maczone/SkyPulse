'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane, ArrowRightLeft, X, GitCompareArrows,
  PlaneTakeoff, PlaneLanding, Clock, AlertTriangle,
  Gauge, Info, Database
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { type FlightInfo, statusLabels, statusColors } from '@/types/flight';

interface FlightComparisonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flights: FlightInfo[];
  selectedIds: string[];
  onRemoveId: (id: string) => void;
}

const fadeInUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

export function FlightComparisonDialog({
  open,
  onOpenChange,
  flights,
  selectedIds,
  onRemoveId,
}: FlightComparisonDialogProps) {
  const selectedFlights = flights.filter((f) => selectedIds.includes(f.flightNumber));

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '--:--';
    try {
      return new Date(dateStr).toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
      });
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

  const handleClearAll = () => {
    [...selectedIds].forEach((id) => onRemoveId(id));
  };

  const sourceLabel = (source?: string) => {
    if (!source) return '实时数据';
    return source === 'realtime' ? '实时数据' : '估算数据';
  };

  const comparisonRows = [
    {
      label: '航班号',
      icon: <GitCompareArrows className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <span className="font-bold text-sm">{f.flightNumber}</span>
      ),
    },
    {
      label: '航空公司',
      icon: <Info className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <span className="text-sm">{f.airline}</span>
      ),
    },
    {
      label: '出发城市/机场',
      icon: <PlaneTakeoff className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <div className="text-sm">
          <span className="font-medium">{f.departure.city}</span>
          <span className="text-muted-foreground ml-1.5 text-xs">({f.departure.code})</span>
          <div className="text-[10px] text-muted-foreground mt-0.5">{f.departure.name}</div>
        </div>
      ),
    },
    {
      label: '到达城市/机场',
      icon: <PlaneLanding className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <div className="text-sm">
          <span className="font-medium">{f.arrival.city}</span>
          <span className="text-muted-foreground ml-1.5 text-xs">({f.arrival.code})</span>
          <div className="text-[10px] text-muted-foreground mt-0.5">{f.arrival.name}</div>
        </div>
      ),
    },
    {
      label: '计划起飞',
      icon: <Clock className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <div className="text-sm">
          <div className="font-semibold">{formatTime(f.scheduledDeparture)}</div>
          <div className="text-[10px] text-muted-foreground">{formatDateTime(f.scheduledDeparture)}</div>
        </div>
      ),
    },
    {
      label: '计划到达',
      icon: <Clock className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <div className="text-sm">
          <div className="font-semibold">{formatTime(f.scheduledArrival)}</div>
          <div className="text-[10px] text-muted-foreground">{formatDateTime(f.scheduledArrival)}</div>
        </div>
      ),
    },
    {
      label: '状态',
      icon: <Plane className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => {
        const colorClass = statusColors[f.status] || statusColors.unknown;
        const label = statusLabels[f.status] || '未知';
        return (
          <Badge className={`${colorClass} text-xs font-medium border-0 px-2.5 py-0.5`}>
            {label}
          </Badge>
        );
      },
    },
    {
      label: '飞行进度',
      icon: <Gauge className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <div className="w-full max-w-[140px]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium">{f.progress}%</span>
          </div>
          <Progress value={f.progress} className="h-2" />
        </div>
      ),
    },
    {
      label: '机型',
      icon: <Plane className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <span className="text-sm">{f.aircraft || '--'}</span>
      ),
    },
    {
      label: '延误',
      icon: <AlertTriangle className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => {
        const delay = f.delayMinutes ?? 0;
        if (delay > 0) {
          return (
            <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
              +{delay} 分钟
            </span>
          );
        }
        return (
          <span className="text-sm text-muted-foreground">无延误</span>
        );
      },
    },
    {
      label: '数据来源',
      icon: <Database className="h-3.5 w-3.5 text-primary" />,
      render: (f: FlightInfo) => (
        <Badge variant="secondary" className="text-xs border-0">
          {sourceLabel(f.source)}
        </Badge>
      ),
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[680px] p-0 overflow-hidden gap-0 border-border/40 bg-card/95 backdrop-blur-xl">
        {/* Gradient top bar */}
        <div className="h-1.5 bg-gradient-to-r from-primary/60 to-primary/20" />

        <div className="p-5 pb-4">
          <DialogHeader className="sr-only">
            <DialogTitle>航班对比</DialogTitle>
          </DialogHeader>

          {/* Header */}
          <motion.div
            {...fadeInUp}
            className="flex items-center justify-between mb-5"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/10">
                <ArrowRightLeft className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">航班对比</h2>
                <p className="text-xs text-muted-foreground">
                  已选择 {selectedFlights.length}/2 个航班
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={handleClearAll}
              disabled={selectedFlights.length === 0}
            >
              <X className="h-3.5 w-3.5 mr-1" />
              清除选择
            </Button>
          </motion.div>

          <AnimatePresence mode="wait">
            {selectedFlights.length < 2 ? (
              /* Prompt to select 2 flights */
              <motion.div
                key="prompt"
                {...fadeInUp}
                transition={{ duration: 0.3 }}
              >
                <div className="rounded-2xl bg-muted/30 border border-dashed border-border/40 p-8 text-center">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <GitCompareArrows className="h-7 w-7 text-primary/60" />
                  </div>
                  <h3 className="text-sm font-semibold mb-1">
                    {selectedFlights.length === 0
                      ? '请选择 2 个航班进行对比'
                      : '还需选择 1 个航班'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedFlights.length === 0
                      ? '在航班列表中点击航班卡片的选择按钮'
                      : '继续在航班列表中选择第二个航班'}
                  </p>

                  {selectedFlights.length === 1 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mt-4 inline-flex items-center gap-2 bg-muted/50 rounded-xl px-4 py-2"
                    >
                      <span className="text-sm font-bold">{selectedFlights[0].flightNumber}</span>
                      <Badge
                        className={`${statusColors[selectedFlights[0].status] || statusColors.unknown} text-xs font-medium border-0 px-2 py-0.5`}
                      >
                        {statusLabels[selectedFlights[0].status]}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                        onClick={() => onRemoveId(selectedFlights[0].flightNumber)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ) : (
              /* Comparison table */
              <motion.div
                key="comparison"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                {/* Flight headers */}
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="text-xs text-muted-foreground font-medium" />
                  {[selectedFlights[0], selectedFlights[1]].map((f) => (
                    <motion.div
                      key={f.flightNumber}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className="rounded-xl bg-muted/30 p-2.5 text-center"
                    >
                      <div className="text-sm font-bold">{f.flightNumber}</div>
                      <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1 mt-0.5">
                        <Badge
                          className={`${statusColors[f.status] || statusColors.unknown} text-[10px] font-medium border-0 px-1.5 py-0`}
                        >
                          {statusLabels[f.status]}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1.5 h-6 px-2 text-[10px] text-muted-foreground hover:text-destructive"
                        onClick={() => onRemoveId(f.flightNumber)}
                      >
                        <X className="h-3 w-3 mr-0.5" />
                        移除
                      </Button>
                    </motion.div>
                  ))}
                </div>

                <Separator className="my-2 bg-border/30" />

                {/* Comparison rows */}
                <div className="max-h-[420px] overflow-y-auto space-y-0">
                  {comparisonRows.map((row, index) => (
                    <motion.div
                      key={row.label}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.04 }}
                      className="grid grid-cols-3 gap-2 py-2.5 group"
                    >
                      {/* Label column */}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium min-h-[40px]">
                        <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                          {row.icon}
                        </div>
                        <span className="leading-tight">{row.label}</span>
                      </div>

                      {/* Flight data columns */}
                      {[selectedFlights[0], selectedFlights[1]].map((f) => (
                        <div
                          key={f.flightNumber}
                          className={`flex items-center justify-center rounded-lg px-3 py-1.5 transition-colors ${
                            index % 2 === 0 ? 'bg-muted/20' : 'bg-transparent'
                          } group-hover:bg-muted/30`}
                        >
                          {row.render(f)}
                        </div>
                      ))}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
