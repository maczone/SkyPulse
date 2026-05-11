'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Plus, X, Search, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

interface BatchSearchDialogProps {
  onBatchSearch: (flightNumbers: string[]) => void;
  disabled?: boolean;
}

const FLIGHT_PATTERN = /^[A-Za-z]{2}\d{1,4}$/;
const MAX_FLIGHTS = 10;

const PRESET_EXAMPLES = [
  {
    name: '京沪快线',
    flights: 'CA1501, MU5101, CZ6501',
    icon: '🚄',
  },
  {
    name: '广深航班',
    flights: 'CZ3101, ZH9401',
    icon: '✈️',
  },
];

export function BatchSearchDialog({ onBatchSearch, disabled }: BatchSearchDialogProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');

  const parsedFlights = useMemo(() => {
    const raw = input
      .split(/[\n,;，；\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    // Deduplicate while preserving order
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const f of raw) {
      if (!seen.has(f)) {
        seen.add(f);
        unique.push(f);
      }
    }

    const valid = unique.filter((f) => FLIGHT_PATTERN.test(f));
    const invalid = unique.filter((f) => !FLIGHT_PATTERN.test(f));
    return { valid, invalid, total: unique.length };
  }, [input]);

  const validCount = parsedFlights.valid.length;
  const invalidCount = parsedFlights.invalid.length;
  const isOverLimit = validCount > MAX_FLIGHTS;

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      let value = e.target.value;
      // Limit input to reasonable length
      if (value.length > 200) {
        value = value.slice(0, 200);
      }
      setInput(value);
    },
    []
  );

  const handleRemoveFlight = useCallback((flight: string) => {
    setInput((prev) => {
      const pattern = new RegExp(`\\b${flight}\\b[,\\s]*`, 'gi');
      return prev.replace(pattern, '').replace(/^\s*[\n,;]*\s*/, '');
    });
  }, []);

  const handlePreset = useCallback((flights: string) => {
    setInput(flights);
  }, []);

  const handleSearch = useCallback(() => {
    const flightsToSearch = parsedFlights.valid.slice(0, MAX_FLIGHTS);
    if (flightsToSearch.length === 0) return;
    onBatchSearch(flightsToSearch);
    setOpen(false);
    setInput('');
  }, [parsedFlights.valid, onBatchSearch]);

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setInput(''); }}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-11 w-11 shrink-0 border-border/50"
          disabled={disabled}
          title="批量查询"
        >
          <Layers className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Layers className="h-4 w-4 text-primary" />
            </div>
            批量航班查询
          </DialogTitle>
          <DialogDescription>
            输入多个航班号，一次查询所有航班状态。支持换行或逗号分隔。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Preset examples */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="h-3 w-3" />
              <span>快捷预设</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_EXAMPLES.map((preset) => (
                <motion.button
                  key={preset.name}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handlePreset(preset.flights)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 bg-muted/40 hover:bg-accent hover:text-accent-foreground transition-colors text-xs"
                >
                  <span>{preset.icon}</span>
                  <span className="font-medium">{preset.name}</span>
                  <Plus className="h-3 w-3 text-muted-foreground" />
                </motion.button>
              ))}
            </div>
          </div>

          {/* Textarea input */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              航班号输入
            </label>
            <Textarea
              placeholder="输入航班号，每行一个或用逗号分隔&#10;例如:&#10;CA1501, MU5101&#10;CZ6501"
              value={input}
              onChange={handleInputChange}
              className="min-h-[100px] resize-none font-mono text-sm bg-background/80 backdrop-blur-sm border-border/50 focus:border-primary/50 transition-all"
            />
          </div>

          {/* Parsed results */}
          {(validCount > 0 || invalidCount > 0) && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              {/* Count info */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">
                    已识别 <span className="font-medium text-foreground">{validCount}</span> 个有效航班
                  </span>
                  {invalidCount > 0 && (
                    <span className="text-destructive">
                      {invalidCount} 个无效
                    </span>
                  )}
                </div>
                {isOverLimit && (
                  <span className="text-orange-500 font-medium">
                    最多 {MAX_FLIGHTS} 个
                  </span>
                )}
              </div>

              {/* Valid flight badges */}
              {validCount > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <AnimatePresence mode="popLayout">
                    {parsedFlights.valid.slice(0, MAX_FLIGHTS).map((flight) => (
                      <motion.div
                        key={flight}
                        layout
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      >
                        <Badge
                          variant="secondary"
                          className="flex items-center gap-1 pr-1 pl-2 py-0.5 text-xs font-mono bg-primary/10 text-primary border-primary/20 hover:bg-primary/15"
                        >
                          {flight}
                          <button
                            onClick={() => handleRemoveFlight(flight)}
                            className="ml-0.5 h-4 w-4 rounded-full hover:bg-primary/20 flex items-center justify-center transition-colors"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </Badge>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              {/* Invalid flight badges */}
              {invalidCount > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <AnimatePresence mode="popLayout">
                    {parsedFlights.invalid.map((flight) => (
                      <motion.div
                        key={`invalid-${flight}`}
                        layout
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      >
                        <Badge
                          variant="outline"
                          className="text-xs font-mono text-destructive border-destructive/30 line-through opacity-60"
                        >
                          {flight}
                        </Badge>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}

          {/* Validation hint */}
          {input.trim().length > 0 && validCount === 0 && invalidCount === 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-muted-foreground"
            >
              请输入航班号，格式为2位字母+1~4位数字（如 CA1234）
            </motion.p>
          )}

          {/* Action button */}
          <Button
            onClick={handleSearch}
            disabled={validCount === 0 || disabled}
            className="w-full h-10 bg-primary hover:bg-primary/90 transition-all"
          >
            <Search className="h-4 w-4 mr-2" />
            开始查询
            {validCount > 0 && (
              <Badge variant="secondary" className="ml-2 bg-primary-foreground/20 text-primary-foreground border-0 text-[10px]">
                {Math.min(validCount, MAX_FLIGHTS)} 个航班
              </Badge>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
