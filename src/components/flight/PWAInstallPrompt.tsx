'use client';

import { useEffect, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Smartphone, X, Sparkles } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'skypulse_pwa_dismissed';
const DISMISS_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const isDismissed = useCallback(() => {
    try {
      const dismissedAt = sessionStorage.getItem(DISMISS_KEY);
      if (dismissedAt) {
        const elapsed = Date.now() - Number(dismissedAt);
        return elapsed < DISMISS_DURATION;
      }
    } catch {
      // sessionStorage may not be available
    }
    return false;
  }, []);

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsVisible(false);
      }
    } catch {
      // User cancelled or prompt failed
    }
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  useEffect(() => {
    // Check if previously dismissed
    if (isDismissed()) return;

    // Detect PWA installability
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Small delay to avoid flash on page load
      setTimeout(() => setIsVisible(true), 2000);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Listen for successful installation
    const installedHandler = () => {
      setIsVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('appinstalled', installedHandler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, [isDismissed]);

  if (!isVisible || !deferredPrompt) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 80, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 80, scale: 0.9 }}
          transition={{
            type: 'spring',
            stiffness: 300,
            damping: 25,
          }}
          className="fixed bottom-6 left-1/2 z-[9999] -translate-x-1/2 w-[calc(100%-2rem)] max-w-md"
        >
          <div className="relative rounded-2xl p-[1.5px] bg-gradient-to-r from-[#3760a0] via-[#2d8a9e] to-[#0d9488] shadow-lg shadow-[#3760a0]/20">
            {/* Glass card body */}
            <div className="relative rounded-[15px] bg-background/95 backdrop-blur-xl px-5 py-4">
              {/* Close button */}
              <button
                onClick={handleDismiss}
                className="absolute top-3 right-3 rounded-full p-1 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                aria-label="关闭"
              >
                <X className="size-4" />
              </button>

              <div className="flex items-start gap-4">
                {/* App icon */}
                <div className="relative shrink-0 mt-0.5">
                  <div className="size-12 rounded-xl overflow-hidden ring-1 ring-black/5 shadow-sm">
                      <img
                      src="/icon-192.png"
                      alt="SkyPulse"
                      width={48}
                      height={48}
                      className="size-full object-cover"
                    />
                  </div>
                  {/* Sparkle badge */}
                  <motion.div
                    className="absolute -top-1 -right-1"
                    animate={{ rotate: [0, 15, -15, 0] }}
                    transition={{
                      repeat: Infinity,
                      duration: 2,
                      ease: 'easeInOut',
                    }}
                  >
                    <Sparkles className="size-4 text-amber-500 fill-amber-400 drop-shadow-sm" />
                  </motion.div>
                </div>

                {/* Text content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      安装 SkyPulse 到桌面
                    </h3>
                    <Badge
                      variant="secondary"
                      className="text-[10px] px-1.5 py-0 h-4 shrink-0"
                    >
                      <Smartphone className="size-2.5 mr-0.5" />
                      PWA
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    快速访问航班追踪，无需打开浏览器。支持离线使用与桌面通知。
                  </p>

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 mt-3">
                    <Button
                      size="sm"
                      onClick={handleInstall}
                      className="h-8 gap-1.5 bg-gradient-to-r from-[#3760a0] to-[#0d9488] text-white hover:opacity-90 shadow-sm border-0 px-4 text-xs font-medium"
                    >
                      <Download className="size-3.5" />
                      安装到桌面
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleDismiss}
                      className="h-8 text-xs text-muted-foreground hover:text-foreground px-3"
                    >
                      以后再说
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
