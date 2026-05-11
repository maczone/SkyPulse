'use client';

import React, { useSyncExternalStore, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Trash2, Plane } from 'lucide-react';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'skypulse_search_history';
const MAX_ITEMS = 10;

export interface SearchHistoryItem {
  flightNumber: string;
  searchedAt: number;
  from?: string;
  to?: string;
}

function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 30) return `${days}天前`;

  const date = new Date(timestamp);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

// Cached snapshot to avoid infinite loop in useSyncExternalStore
let cachedHistoryRaw: string | null = null;
let cachedHistoryResult: SearchHistoryItem[] = [];

export function getHistory(): SearchHistoryItem[] {
  if (typeof window === 'undefined') return cachedHistoryResult;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedHistoryRaw) return cachedHistoryResult;
    cachedHistoryRaw = raw;
    cachedHistoryResult = raw ? (JSON.parse(raw) as SearchHistoryItem[]) : [];
    return cachedHistoryResult;
  } catch {
    cachedHistoryRaw = null;
    cachedHistoryResult = [];
    return cachedHistoryResult;
  }
}

export function invalidateHistoryCache(): void {
  cachedHistoryRaw = null;
}

function setHistory(items: SearchHistoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    invalidateHistoryCache();
  } catch {
    // Storage full or unavailable
  }
}

export function addHistoryItem(flightNumber: string, from?: string, to?: string): void {
  const items = getHistory();
  const trimmed = flightNumber.trim().toUpperCase();
  if (!trimmed) return;

  // Remove duplicate entry for the same flight number
  const filtered = items.filter(item => item.flightNumber !== trimmed);

  // Add new entry at the beginning
  const newItem: SearchHistoryItem = {
    flightNumber: trimmed,
    searchedAt: Date.now(),
    from: from || undefined,
    to: to || undefined,
  };

  const updated = [newItem, ...filtered].slice(0, MAX_ITEMS);
  setHistory(updated);

  // Dispatch a custom event so any mounted panel re-reads
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skypulse-history-update'));
  }
}

interface SearchHistoryPanelProps {
  onSelect: (flightNumber: string) => void;
}

function subscribeToHistory(callback: () => void) {
  if (typeof window === 'undefined') return NOOP_UNSUBSCRIBE;
  window.addEventListener('skypulse-history-update', callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener('skypulse-history-update', callback);
    window.removeEventListener('storage', callback);
  };
}

// Cached constants (module-level, stable references)
const EMPTY_HISTORY: SearchHistoryItem[] = [];
const NOOP_UNSUBSCRIBE = () => {};
const SUBSCRIBE_NOOP = () => NOOP_UNSUBSCRIBE;
const GET_TRUE = () => true;
const GET_FALSE = () => false;

export function SearchHistoryPanel({ onSelect }: SearchHistoryPanelProps) {
  const mounted = useSyncExternalStore(
    SUBSCRIBE_NOOP,
    GET_TRUE,
    GET_FALSE,
  );
  const history = useSyncExternalStore(
    subscribeToHistory,
    getHistory,
    () => EMPTY_HISTORY,
  );

  const handleClear = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      invalidateHistoryCache();
      window.dispatchEvent(new CustomEvent('skypulse-history-update'));
    }
  }, []);

  if (!mounted || history.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>搜索历史</span>
          <span className="text-[10px] text-muted-foreground/50">({history.length})</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-[10px] text-muted-foreground hover:text-destructive"
          onClick={handleClear}
        >
          <Trash2 className="h-3 w-3 mr-1" />
          清除历史
        </Button>
      </div>
      <div className="space-y-1">
        <AnimatePresence initial={false}>
          {history.map((item) => (
            <motion.button
              key={`${item.flightNumber}-${item.searchedAt}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10, height: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-muted/60 transition-colors cursor-pointer group text-left"
              onClick={() => onSelect(item.flightNumber)}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                  <Plane className="h-3 w-3 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{item.flightNumber}</div>
                  {item.from && item.to && (
                    <div className="text-[10px] text-muted-foreground truncate">
                      {item.from} → {item.to}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-[10px] text-muted-foreground/60 shrink-0 ml-2">
                {formatRelativeTime(item.searchedAt)}
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
