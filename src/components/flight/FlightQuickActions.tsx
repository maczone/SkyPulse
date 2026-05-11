'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Bell, BellOff, RefreshCw, Copy, CheckCheck,
  CalendarDays, Share2, Volume2, VolumeX,
  Bookmark, BookmarkCheck, ExternalLink,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { type FlightInfo, statusLabels } from '@/types/flight';
import { toast } from 'sonner';

interface FlightQuickActionsProps {
  flight: FlightInfo;
  isTracked?: boolean;
  onTrack?: () => void;
  onRefresh?: () => void;
  onOpenDetail?: () => void;
  className?: string;
}

interface QuickAction {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'danger' | 'success';
  active?: boolean;
}

export function FlightQuickActions({
  flight,
  isTracked = false,
  onTrack,
  onRefresh,
  onOpenDetail,
  className,
}: FlightQuickActionsProps) {
  const [copied, setCopied] = React.useState(false);
  const [speaking, setSpeaking] = React.useState(false);

  const statusLabel = statusLabels[flight.status] || '未知';

  const handleCopy = () => {
    const text = `${flight.flightNumber} ${flight.airline} ${flight.departure.code}→${flight.arrival.code} ${statusLabel}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast.success('航班信息已复制');
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      toast.error('复制失败');
    });
  };

  const handleVoice = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const text = `${flight.flightNumber} ${flight.airline}，从${flight.departure.city}飞往${flight.arrival.city}，当前状态${statusLabel}。`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9;
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(v => v.lang.startsWith('zh'));
    if (zhVoice) utterance.voice = zhVoice;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  const handleShare = async () => {
    const text = `${flight.flightNumber} ${flight.departure.code}→${flight.arrival.code} [${statusLabel}]`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `航班 ${flight.flightNumber}`, text });
      } catch { /* user cancelled */ }
    } else {
      navigator.clipboard.writeText(text).then(() => {
        toast.success('分享信息已复制到剪贴板');
      });
    }
  };

  const actions: QuickAction[] = [
    {
      icon: isTracked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />,
      label: isTracked ? '取消追踪' : '追踪航班',
      onClick: onTrack || (() => {}),
      variant: isTracked ? 'success' : 'default',
      active: isTracked,
    },
    {
      icon: <RefreshCw className="h-3.5 w-3.5" />,
      label: '刷新状态',
      onClick: onRefresh || (() => {}),
    },
    {
      icon: copied ? <CheckCheck className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />,
      label: copied ? '已复制' : '复制信息',
      onClick: handleCopy,
      active: copied,
    },
    {
      icon: <CalendarDays className="h-3.5 w-3.5" />,
      label: '添加到日历',
      onClick: () => {
        // Generate ICS content
        const icsContent = [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//SkyPulse//Flight Tracker//CN',
          'BEGIN:VEVENT',
          `DTSTART:${flight.scheduledDeparture ? new Date(flight.scheduledDeparture).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z' : ''}`,
          `DTEND:${flight.scheduledArrival ? new Date(flight.scheduledArrival).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z' : ''}`,
          `SUMMARY:${flight.flightNumber} ${flight.departure.code}→${flight.arrival.code}`,
          `DESCRIPTION:${flight.airline}\\n${flight.departure.city} → ${flight.arrival.city}`,
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n');
        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        toast.success('日历文件已生成');
      },
    },
    {
      icon: <Share2 className="h-3.5 w-3.5" />,
      label: '分享航班',
      onClick: handleShare,
    },
    {
      icon: speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />,
      label: speaking ? '停止播报' : '语音播报',
      onClick: handleVoice,
      variant: speaking ? 'danger' : 'default',
      active: speaking,
    },
    {
      icon: <ExternalLink className="h-3.5 w-3.5" />,
      label: '查看详情',
      onClick: onOpenDetail || (() => {}),
    },
  ];

  return (
    <div className={`flex items-center gap-1 flex-wrap ${className || ''}`}>
      {actions.map((action, idx) => (
        <TooltipProvider key={idx} delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={action.onClick}
                className={`h-7 w-7 rounded-md flex items-center justify-center transition-all duration-200 ${
                  action.active
                    ? action.variant === 'danger'
                      ? 'bg-red-500/15 text-red-500 border border-red-500/25'
                      : action.variant === 'success'
                        ? 'bg-teal-500/15 text-teal-500 border border-teal-500/25'
                        : 'bg-primary/15 text-primary border border-primary/25'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-transparent hover:border-border/40'
                }`}
              >
                {action.icon}
              </motion.button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {action.label}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ))}
    </div>
  );
}
