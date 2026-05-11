'use client';

import React, { useState, useCallback } from 'react';
import { Share2, CheckCheck, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import type { FlightInfo } from '@/types/flight';
import { statusLabels } from '@/types/flight';

interface FlightShareButtonProps {
  flight: FlightInfo;
  variant?: 'ghost' | 'outline' | 'default' | 'secondary' | 'destructive' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  label?: string;
  showLabel?: boolean;
}

export function shareFlight(flight: FlightInfo): string {
  const statusLabel = statusLabels[flight.status] || '未知';
  const progress = flight.progress != null ? `${Math.round(flight.progress)}%` : '--';
  const delay = flight.delayMinutes != null && flight.delayMinutes > 0
    ? `延误 ${flight.delayMinutes} 分钟`
    : '--';

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '--:--';
    try {
      return new Date(dateStr).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '--:--';
    }
  };

  const now = new Date();
  const queryTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const depTime = formatTime(flight.scheduledDeparture);
  const arrTime = formatTime(flight.scheduledArrival);

  return [
    `✈️ ${flight.flightNumber} ${flight.airline}`,
    `${flight.departure.city}(${flight.departure.code}) → ${flight.arrival.city}(${flight.arrival.code})`,
    `状态: ${statusLabel} ${depTime}-${arrTime}`,
    `进度: ${progress} | ${delay}`,
    `查询时间: ${queryTime}`,
    `─── SkyPulse 航班追踪`,
  ].join('\n');
}

export function FlightShareButton({
  flight,
  variant = 'ghost',
  size = 'sm',
  className = '',
  label,
  showLabel = false,
}: FlightShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = useCallback(async () => {
    const text = shareFlight(flight);

    // Try Web Share API first (mobile)
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `航班 ${flight.flightNumber}`,
          text,
        });
        return;
      } catch (err: unknown) {
        // User cancelled or share failed — fall back to clipboard
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('航班信息已复制到剪贴板');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('复制失败，请手动复制');
    }
  }, [flight]);

  return (
    <Button
      variant={variant}
      size={size}
      className={`text-xs text-muted-foreground hover:text-foreground ${className}`}
      onClick={handleShare}
    >
      {copied ? (
        <CheckCheck className="h-3.5 w-3.5 text-green-500" />
      ) : (
        <Share2 className="h-3.5 w-3.5" />
      )}
      {showLabel && (
        <span className="ml-1">{copied ? (label ? '已复制' : '') : (label || '分享')}</span>
      )}
    </Button>
  );
}
