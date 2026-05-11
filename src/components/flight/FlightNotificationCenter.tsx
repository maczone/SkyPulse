'use client';

import React, { useCallback, useState, useSyncExternalStore } from 'react';
import {
  Bell, BellRing, BellOff, Volume2, VolumeX, Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from 'sonner';
import { type FlightInfo, statusLabels } from '@/types/flight';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface NotificationPreferences {
  enabled: boolean;
  notifyOnStatusChange: boolean;
  notifyOnDelay: boolean;
  notifyOnArrival: boolean;
  soundEnabled: boolean;
}

const DEFAULT_PREFS: NotificationPreferences = {
  enabled: false,
  notifyOnStatusChange: true,
  notifyOnDelay: true,
  notifyOnArrival: true,
  soundEnabled: true,
};

const STORAGE_KEY = 'skypulse_notif_prefs';
const PREFS_EVENT = 'skypulse-prefs-change';

// ─── Preferences External Store (useSyncExternalStore) ────────────────────────
// Avoids hydration mismatch: server returns DEFAULT_PREFS, client reads localStorage.
// React handles the transition gracefully via getServerSnapshot.

let _cachedPrefsRaw = '';
let _cachedPrefsResult: NotificationPreferences = DEFAULT_PREFS;
Object.freeze(_cachedPrefsResult);

function subscribeToPrefs(cb: () => void) {
  if (typeof window === 'undefined') return _noOpUnsubscribe;
  window.addEventListener(PREFS_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(PREFS_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

function getPrefsSnapshot(): NotificationPreferences {
  if (typeof window === 'undefined') return _cachedPrefsResult;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== _cachedPrefsRaw) {
      _cachedPrefsRaw = raw ?? '';
      _cachedPrefsResult = raw
        ? Object.freeze({ ...DEFAULT_PREFS, ...JSON.parse(raw) })
        : DEFAULT_PREFS;
    }
  } catch { /* ignore */ }
  return _cachedPrefsResult;
}

const SERVER_PREFS_SNAPSHOT = DEFAULT_PREFS;

// ─── Utility Functions ───────────────────────────────────────────────────────

export function loadPreferences(): NotificationPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_PREFS;
}

export function savePreferences(prefs: NotificationPreferences): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  _cachedPrefsRaw = ''; // Invalidate cache so next getPrefsSnapshot re-reads
  window.dispatchEvent(new Event(PREFS_EVENT));
}

export function getNotificationPermission(): NotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'denied';
  return Notification.permission;
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) {
    toast.error('此浏览器不支持通知功能');
    return 'denied';
  }
  const permission = await Notification.requestPermission();
  if (permission === 'granted') {
    toast.success('通知权限已开启');
  } else if (permission === 'denied') {
    toast.error('通知权限被拒绝，请在浏览器设置中开启');
  }
  return permission;
}

export function sendFlightNotification(flight: FlightInfo, message: string): void {
  if (!isNotificationSupported()) return;
  const prefs = loadPreferences();
  if (!prefs.enabled) return;

  try {
    const notif = new Notification(`✈️ ${flight.flightNumber} · ${flight.airline}`, {
      body: message,
      icon: '/icon-192.png',
      tag: `flight-${flight.flightNumber}-${Date.now()}`,
    });
    if (prefs.soundEnabled) {
      // Play a subtle beep via Web Audio API
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        osc.type = 'sine';
        gain.gain.value = 0.1;
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.stop(ctx.currentTime + 0.3);
      } catch {
        // audio not available
      }
    }
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
  } catch {
    // notification creation failed
  }
}

export function checkFlightStatusChange(
  oldFlight: FlightInfo,
  newFlight: FlightInfo
): void {
  if (!isNotificationSupported()) return;
  const prefs = loadPreferences();
  if (!prefs.enabled) return;

  const statusChanged = oldFlight.status !== newFlight.status;
  const delayChanged =
    (oldFlight.delayMinutes ?? 0) !== (newFlight.delayMinutes ?? 0);

  // Notify on status change
  if (prefs.notifyOnStatusChange && statusChanged) {
    const oldLabel = statusLabels[oldFlight.status];
    const newLabel = statusLabels[newFlight.status];

    // Special handling for arrival
    if (
      prefs.notifyOnArrival &&
      (newFlight.status === 'arrived' || newFlight.status === 'landed')
    ) {
      sendFlightNotification(
        newFlight,
        `航班已到达！${newFlight.departure.code} → ${newFlight.arrival.code}\n状态变更：${oldLabel} → ${newLabel}`
      );
      return;
    }

    // Special handling for delay
    if (prefs.notifyOnDelay && newFlight.status === 'delayed') {
      const delayMsg = newFlight.delayMinutes
        ? `，延误约 ${newFlight.delayMinutes} 分钟`
        : '';
      sendFlightNotification(
        newFlight,
        `航班延误提醒${delayMsg}！\n状态变更：${oldLabel} → ${newLabel}\n${newFlight.departure.code} → ${newFlight.arrival.code}`
      );
      return;
    }

    // General status change notification
    sendFlightNotification(
      newFlight,
      `状态变更：${oldLabel} → ${newLabel}\n${newFlight.departure.code} → ${newFlight.arrival.code}`
    );
    return;
  }

  // Notify on delay change even if status hasn't changed
  if (prefs.notifyOnDelay && delayChanged && !statusChanged) {
    const oldDelay = oldFlight.delayMinutes ?? 0;
    const newDelay = newFlight.delayMinutes ?? 0;
    if (newDelay > oldDelay && newDelay > 0) {
      sendFlightNotification(
        newFlight,
        `延误时间更新：${oldDelay}分钟 → ${newDelay}分钟\n${newFlight.departure.code} → ${newFlight.arrival.code}`
      );
    }
  }
}

// ─── Permission Indicator ────────────────────────────────────────────────────

function PermissionBadge({ permission }: { permission: NotificationPermission }) {
  if (permission === 'granted') {
    return (
      <Badge variant="default" className="text-[10px] px-1.5 py-0 h-5 bg-green-500/90 hover:bg-green-600">
        已授权
      </Badge>
    );
  }
  if (permission === 'denied') {
    return (
      <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-5">
        已拒绝
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 text-muted-foreground">
      未授权
    </Badge>
  );
}

// ─── Settings Toggle Row ─────────────────────────────────────────────────────

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium leading-tight">{label}</div>
        <div className="text-[11px] text-muted-foreground leading-tight mt-0.5">{description}</div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="shrink-0"
      />
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

// Module-level stable constants for useSyncExternalStore
const _noOpUnsubscribe = () => {};
const _subscribeNoop = () => _noOpUnsubscribe;
const _getTrue = () => true;
const _getFalse = () => false;

export function FlightNotificationCenter() {
  const prefs = useSyncExternalStore(subscribeToPrefs, getPrefsSnapshot, () => SERVER_PREFS_SNAPSHOT);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(_subscribeNoop, _getTrue, _getFalse);

  const handleRequestPermission = useCallback(async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      const currentPrefs = getPrefsSnapshot();
      const updated = { ...currentPrefs, enabled: true };
      savePreferences(updated); // Dispatches PREFS_EVENT → triggers re-render
    }
  }, []);

  const updatePref = useCallback(
    <K extends keyof NotificationPreferences>(key: K, value: NotificationPreferences[K]) => {
      const currentPrefs = getPrefsSnapshot();
      const updated = { ...currentPrefs, [key]: value };
      savePreferences(updated); // Dispatches PREFS_EVENT → triggers re-render
    },
    []
  );

  const handleMasterToggle = useCallback(
    async (checked: boolean) => {
      if (checked && permission !== 'granted') {
        const result = await requestNotificationPermission();
        setPermission(result);
        if (result !== 'granted') return;
      }
      updatePref('enabled', checked);
    },
    [permission, updatePref]
  );

  // Re-read permission when popover opens; prefs auto-sync via storage event
  const handleOpenChange = useCallback((isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      setPermission(getNotificationPermission());
      // Force prefs re-read in case another tab changed them
      _cachedPrefsRaw = '';
      window.dispatchEvent(new Event(PREFS_EVENT));
    }
  }, []);

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg relative"
          aria-label="通知设置"
        >
          <span className="relative inline-flex h-4 w-4">
            <Bell className="h-4 w-4" />
            {mounted && prefs.enabled && (
              <BellRing className="h-4 w-4 absolute inset-0" />
            )}
          </span>
          {mounted && prefs.enabled && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-green-500 ring-2 ring-background" />
          )}
          {mounted && permission === 'default' && !prefs.enabled && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-orange-400 ring-2 ring-background" />
          )}
          {mounted && permission === 'denied' && (
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end" sideOffset={8}>
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold">通知设置</span>
            </div>
            <PermissionBadge permission={permission} />
          </div>
          {permission === 'denied' && (
            <p className="mt-2 text-[11px] text-destructive/80 leading-relaxed">
              通知权限已被拒绝。请在浏览器地址栏左侧点击锁头图标，找到通知设置并重新允许。
            </p>
          )}
        </div>

        {/* Master toggle */}
        <div className="px-4 py-3 border-b border-border/30 bg-muted/20">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {prefs.enabled ? (
                <Volume2 className="h-4 w-4 text-green-500" />
              ) : (
                <BellOff className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="text-sm font-medium">
                {prefs.enabled ? '通知已开启' : '通知已关闭'}
              </span>
            </div>
            <Switch
              checked={prefs.enabled}
              onCheckedChange={handleMasterToggle}
              disabled={permission === 'denied'}
            />
          </div>
          {permission !== 'granted' && permission !== 'denied' && (
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full h-7 text-xs"
              onClick={handleRequestPermission}
            >
              <Bell className="h-3 w-3 mr-1.5" />
              开启浏览器通知权限
            </Button>
          )}
        </div>

        {/* Detail settings */}
        <div className="px-4 py-2">
          <div className="text-[11px] text-muted-foreground font-medium mb-1 mt-1">通知类型</div>
          <ToggleRow
            label="状态变更通知"
            description="航班状态发生任何变化时通知"
            checked={prefs.notifyOnStatusChange}
            onCheckedChange={(v) => updatePref('notifyOnStatusChange', v)}
            disabled={!prefs.enabled || permission === 'denied'}
          />
          <ToggleRow
            label="延误提醒"
            description="航班延误或延误时间变化时通知"
            checked={prefs.notifyOnDelay}
            onCheckedChange={(v) => updatePref('notifyOnDelay', v)}
            disabled={!prefs.enabled || permission === 'denied'}
          />
          <ToggleRow
            label="到达提醒"
            description="航班降落或到达目的地时通知"
            checked={prefs.notifyOnArrival}
            onCheckedChange={(v) => updatePref('notifyOnArrival', v)}
            disabled={!prefs.enabled || permission === 'denied'}
          />

          <div className="border-t border-border/30 my-2" />
          <div className="text-[11px] text-muted-foreground font-medium mb-1">其他</div>
          <ToggleRow
            label="提示音"
            description="收到通知时播放提示音"
            checked={prefs.soundEnabled}
            onCheckedChange={(v) => updatePref('soundEnabled', v)}
            disabled={!prefs.enabled || permission === 'denied'}
          />
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-border/30 bg-muted/10">
          <div className="flex items-center gap-1.5">
            <VolumeX className="h-3 w-3 text-muted-foreground/50" />
            <p className="text-[10px] text-muted-foreground/60">
              通知在浏览器后台运行，关闭页面后仍可接收
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
