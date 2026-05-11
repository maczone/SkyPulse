'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { Palette, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface AccentColor {
  name: string;
  nameEn: string;
  hue: number;
  cssVar: string;
}

const ACCENT_COLORS: AccentColor[] = [
  { name: '默认蓝', nameEn: 'Default', hue: 260, cssVar: '' },
  { name: '翡翠绿', nameEn: 'Emerald', hue: 160, cssVar: 'accent-emerald' },
  { name: '琥珀橙', nameEn: 'Amber', hue: 60, cssVar: 'accent-amber' },
  { name: '玫瑰红', nameEn: 'Rose', hue: 350, cssVar: 'accent-rose' },
  { name: '紫罗兰', nameEn: 'Violet', hue: 280, cssVar: 'accent-violet' },
  { name: '青碧色', nameEn: 'Teal', hue: 180, cssVar: 'accent-teal' },
];

const STORAGE_KEY = 'skypulse-accent-hue';

// Module-level stable constants for useSyncExternalStore
const _noOpUnsubscribe2 = () => {};
const _subscribeNoop2 = () => _noOpUnsubscribe2;
const _getTrue2 = () => true;
const _getFalse2 = () => false;

const DEFAULT_HUE = 260;
const EMPTY_SUB = () => EMPTY_SUB;

function subscribeAccent(cb: () => void) {
  if (typeof window === 'undefined') return EMPTY_SUB;
  window.addEventListener('skypulse-accent-change', cb);
 return () => window.removeEventListener('skypulse-accent-change', cb);
}

function getAccentHue(): number {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? parseInt(saved, 10) || DEFAULT_HUE : DEFAULT_HUE;
  } catch {
    return DEFAULT_HUE;
  }
}

const SERVER_HUE = DEFAULT_HUE;

export function ThemeAccentPicker() {
  const mounted = useSyncExternalStore(_subscribeNoop2, _getTrue2, _getFalse2);
  const activeHue = useSyncExternalStore(subscribeAccent, getAccentHue, () => SERVER_HUE);

  const applyAccentHue = (hue: number) => {
    document.documentElement.style.setProperty('--accent-hue', `${hue}`);
  };

  // Apply accent after mount (when activeHue has been updated from localStorage)
  useEffect(() => {
    if (mounted) applyAccentHue(activeHue);
  }, [mounted, activeHue]);

  const handleSelect = (color: AccentColor) => {
    const updated = color.hue;
    localStorage.setItem(STORAGE_KEY, String(updated));
    applyAccentHue(updated);
    window.dispatchEvent(new CustomEvent('skypulse-accent-change'));
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg"
        >
          <Palette className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-52 p-3" align="end">
        <div className="text-xs font-medium mb-2.5">主题色</div>
        <div className="grid grid-cols-3 gap-2">
          {ACCENT_COLORS.map((color) => {
            const isActive = activeHue === color.hue;
            return (
              <button
                key={color.hue}
                onClick={() => handleSelect(color)}
                className={`relative flex flex-col items-center gap-1 p-2 rounded-lg transition-all cursor-pointer group ${
                  isActive
                    ? 'bg-primary/10 border border-primary/30'
                    : 'hover:bg-muted/50 border border-transparent'
                }`}
              >
                {/* Color preview circle */}
                <div className="relative">
                  <div
                    className="h-6 w-6 rounded-full border-2 transition-all"
                    style={{
                      backgroundColor: `oklch(0.55 0.15 ${color.hue})`,
                      borderColor: isActive ? `oklch(0.55 0.15 ${color.hue})` : 'transparent',
                    }}
                  />
                  {isActive && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <div className="h-3 w-3 rounded-full bg-white/90 flex items-center justify-center">
                        <Check className="h-2 w-2" style={{ color: `oklch(0.35 0.12 ${color.hue})` }} />
                      </div>
                    </motion.div>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground group-hover:text-foreground transition-colors">
                  {color.name}
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
