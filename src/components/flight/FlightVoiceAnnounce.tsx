'use client';

import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { type FlightInfo, statusLabels } from '@/types/flight';
import { toast } from 'sonner';

interface FlightVoiceAnnounceProps {
  flight: FlightInfo;
  variant?: 'icon' | 'button';
  size?: 'sm' | 'md';
  className?: string;
}

export function FlightVoiceAnnounce({
  flight,
  variant = 'icon',
  size = 'sm',
  className,
}: FlightVoiceAnnounceProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const buildAnnouncement = useCallback((): string => {
    const statusLabel = statusLabels[flight.status] || '未知';
    const parts = [
      `${flight.flightNumber} ${flight.airline}，`,
      `从${flight.departure.city}飞往${flight.arrival.city}，`,
      `当前状态：${statusLabel}。`,
    ];

    if (flight.scheduledDeparture) {
      try {
        const d = new Date(flight.scheduledDeparture);
        parts.push(`计划起飞时间 ${d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}，`);
      } catch { /* skip */ }
    }

    if (flight.scheduledArrival) {
      try {
        const d = new Date(flight.scheduledArrival);
        parts.push(`计划到达时间 ${d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}。`);
      } catch { /* skip */ }
    }

    if (flight.delayMinutes && flight.delayMinutes > 0) {
      parts.push(`注意：该航班预计延误 ${flight.delayMinutes} 分钟。`);
    }

    if (flight.gate) {
      parts.push(`登机口 ${flight.gate}。`);
    }

    return parts.join('');
  }, [flight]);

  const handleAnnounce = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      toast.error('当前浏览器不支持语音播报');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const text = buildAnnouncement();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9;
    utterance.pitch = 1;

    // Try to use a Chinese voice if available
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(v => v.lang.startsWith('zh'));
    if (zhVoice) utterance.voice = zhVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      toast.error('语音播报失败');
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    toast.success('正在播报航班信息', { duration: 1500 });
  }, [isSpeaking, buildAnnouncement]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => { stopSpeaking(); };
  }, [stopSpeaking]);

  if (variant === 'button') {
    return (
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={handleAnnounce}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all ${
          isSpeaking
            ? 'bg-red-500/10 text-red-500 border border-red-500/20'
            : 'bg-muted/50 text-muted-foreground hover:bg-accent hover:text-accent-foreground border border-border/30'
        } ${className || ''}`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={isSpeaking ? 'speaking' : 'idle'}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {isSpeaking ? (
              <VolumeX className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            ) : (
              <Volume2 className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            )}
          </motion.div>
        </AnimatePresence>
        <span>{isSpeaking ? '停止播报' : '语音播报'}</span>
        {isSpeaking && (
          <motion.div
            className="h-1.5 w-1.5 rounded-full bg-red-500"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
        )}
      </motion.button>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleAnnounce}
          className={`relative flex items-center justify-center rounded-lg transition-all ${
            isSpeaking
              ? 'text-red-500 bg-red-500/10 hover:bg-red-500/15'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
          } ${size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'} ${className || ''}`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={isSpeaking ? 'speaking' : 'idle'}
              initial={{ scale: 0.5, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0.5, rotate: 90 }}
              transition={{ duration: 0.2 }}
            >
              {isSpeaking ? (
                <VolumeX className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              ) : (
                <Volume2 className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              )}
            </motion.div>
          </AnimatePresence>
          {/* Sound wave animation when speaking */}
          {isSpeaking && (
            <motion.div
              className="absolute inset-0 rounded-lg border-2 border-red-500/30"
              animate={{ scale: [1, 1.2], opacity: [0.6, 0] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
          )}
        </motion.button>
      </TooltipTrigger>
      <TooltipContent sideOffset={4}>
        {isSpeaking ? '停止播报' : '语音播报航班信息'}
      </TooltipContent>
    </Tooltip>
  );
}
