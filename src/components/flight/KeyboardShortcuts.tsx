'use client';

import React, { useCallback, useEffect } from 'react';
import {
  Search, X, RefreshCw, LayoutGrid, List, Command,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';

export interface KeyboardShortcutsConfig {
  /** Ctrl/Cmd+K → focus search input */
  onFocusSearch: () => void;
  /** Escape → close any open dialog/detail panel */
  onClose: () => void;
  /** Ctrl/Cmd+R → refresh all flights (prevent default browser refresh) */
  onRefreshAll: () => void;
  /** '1' key → switch to widget view */
  onSwitchWidget: () => void;
  /** '2' key → switch to list view */
  onSwitchList: () => void;
}

interface ShortcutItem {
  keys: string[];
  description: string;
  icon: React.ReactNode;
  onlyWhenNoInput?: boolean;
}

const SHORTCUTS: ShortcutItem[] = [
  {
    keys: ['⌘K', 'Ctrl+K'],
    description: '快速搜索',
    icon: <Search className="h-3.5 w-3.5" />,
  },
  {
    keys: ['Esc'],
    description: '关闭弹窗/面板',
    icon: <X className="h-3.5 w-3.5" />,
  },
  {
    keys: ['⌘R', 'Ctrl+R'],
    description: '刷新所有航班',
    icon: <RefreshCw className="h-3.5 w-3.5" />,
  },
  {
    keys: ['1'],
    description: '切换到卡片视图',
    icon: <LayoutGrid className="h-3.5 w-3.5" />,
    onlyWhenNoInput: true,
  },
  {
    keys: ['2'],
    description: '切换到列表视图',
    icon: <List className="h-3.5 w-3.5" />,
    onlyWhenNoInput: true,
  },
];

/**
 * Check whether an input or textarea element is currently focused.
 */
function isInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
}

/**
 * Hook that attaches global keyboard shortcut listeners.
 *
 * @param config - Callback map for each shortcut action.
 */
export function useKeyboardShortcuts(config: KeyboardShortcutsConfig): void {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Escape always works, even when an input is focused
      if (e.key === 'Escape') {
        e.preventDefault();
        config.onClose();
        return;
      }

      // For all other shortcuts, skip if an input is focused
      if (isInputFocused()) return;

      const isMod = e.ctrlKey || e.metaKey;

      // Ctrl/Cmd + K → focus search
      if (isMod && e.key === 'k') {
        e.preventDefault();
        config.onFocusSearch();
        return;
      }

      // Ctrl/Cmd + R → refresh all flights (prevent browser refresh)
      if (isMod && e.key === 'r') {
        e.preventDefault();
        config.onRefreshAll();
        return;
      }

      // '1' → widget view
      if (e.key === '1' && !isMod && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        config.onSwitchWidget();
        return;
      }

      // '2' → list view
      if (e.key === '2' && !isMod && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        config.onSwitchList();
        return;
      }
    },
    [config],
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

/**
 * Renderable help component that shows a "?" button.
 * Clicking it opens a Popover listing all available keyboard shortcuts.
 */
export function KeyboardShortcutsHelp() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
          aria-label="键盘快捷键帮助"
        >
          <HelpCircle className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        className="w-72 p-0"
      >
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center gap-2 mb-3">
            <Command className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">键盘快捷键</span>
          </div>
        </div>
        <div className="px-2 pb-3">
          {SHORTCUTS.map((shortcut) => (
            <div
              key={shortcut.description}
              className="flex items-center justify-between px-2 py-2 rounded-lg hover:bg-muted/60 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="text-muted-foreground">{shortcut.icon}</div>
                <span className="text-xs text-foreground/80">{shortcut.description}</span>
                {shortcut.onlyWhenNoInput && (
                  <span className="text-[9px] text-muted-foreground/50 bg-muted/40 px-1.5 py-0.5 rounded">
                    无焦点
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {shortcut.keys.map((key, i) => (
                  <span key={i} className="flex items-center gap-0.5">
                    <kbd className="inline-flex items-center h-5 min-w-5 px-1.5 rounded border border-border/40 bg-muted/50 font-mono text-[10px] text-muted-foreground leading-none">
                      {key}
                    </kbd>
                    {i < shortcut.keys.length - 1 && (
                      <span className="text-[9px] text-muted-foreground/40 mx-0.5">/</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="px-4 pb-3 pt-1 border-t border-border/30">
          <p className="text-[10px] text-muted-foreground/40">
            Esc 在任何情况下都可使用，其他快捷键在输入框聚焦时自动禁用
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
