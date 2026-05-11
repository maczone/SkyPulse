'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, Search, Bell, Keyboard, Plane, Layers, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'skypulse-onboarding-done';

interface Step {
  title: string;
  description: string;
  icon: React.ReactNode;
  targetHint?: string; // CSS selector hint for highlighting
  position?: 'center' | 'bottom';
}

const steps: Step[] = [
  {
    title: '欢迎来到 SkyPulse',
    description: '你的个人航班追踪助手。输入航班号即可实时查询航班动态，支持国内外主要航空公司。',
    icon: <Plane className="h-5 w-5" />,
    position: 'center',
  },
  {
    title: '搜索航班',
    description: '在搜索框输入航班号（如 CA1234），按 Enter 查询。也可以使用 ⌘K 快速搜索。',
    icon: <Search className="h-5 w-5" />,
  },
  {
    title: '追踪与通知',
    description: '点击 + 号追踪航班，开启浏览器通知后，状态变更会自动推送提醒。',
    icon: <Bell className="h-5 w-5" />,
  },
  {
    title: '多维度查看',
    description: '切换 Widget/列表视图，使用筛选器按状态或航司过滤，对比两个航班差异。',
    icon: <Layers className="h-5 w-5" />,
  },
  {
    title: '键盘快捷键',
    description: '⌘K 快速搜索 · Esc 关闭弹窗 · ⌘R 刷新所有 · 1/2 切换视图',
    icon: <Keyboard className="h-5 w-5" />,
  },
];

export function OnboardingOverlay() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    const done = localStorage.getItem(STORAGE_KEY);
    if (!done) {
      // Small delay so the page loads first
      const timer = setTimeout(() => setIsVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleNext = useCallback(() => {
    if (currentStep < steps.length - 1) {
      setDirection(1);
      setCurrentStep(s => s + 1);
    } else {
      setIsVisible(false);
      localStorage.setItem(STORAGE_KEY, '1');
    }
  }, [currentStep]);

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
    localStorage.setItem(STORAGE_KEY, '1');
  }, []);

  const handlePrev = useCallback(() => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(s => s - 1);
    }
  }, [currentStep]);

  const handleSkip = useCallback(() => {
    handleDismiss();
  }, [handleDismiss]);

  if (!isVisible) return null;

  const step = steps[currentStep];
  const isLast = currentStep === steps.length - 1;
  const isFirst = currentStep === 0;

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleSkip}
          />

          {/* Card */}
          <motion.div
            className="fixed inset-0 z-[101] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="relative w-full max-w-sm bg-card/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl overflow-hidden"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top gradient line */}
              <div className="h-1 bg-gradient-to-r from-primary via-primary/60 to-primary/20" />

              <div className="p-6">
                {/* Close button */}
                <button
                  onClick={handleSkip}
                  className="absolute top-4 right-4 h-7 w-7 rounded-full bg-muted/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                {/* Step content */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep}
                    initial={{ opacity: 0, x: direction * 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -direction * 20 }}
                    transition={{ duration: 0.2 }}
                  >
                    {/* Icon */}
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4">
                      {step.icon}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-bold mb-2">{step.title}</h3>

                    {/* Description */}
                    <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                  </motion.div>
                </AnimatePresence>

                {/* Progress dots */}
                <div className="flex items-center gap-1.5 mt-5">
                  {steps.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === currentStep
                          ? 'bg-primary w-6'
                          : i < currentStep
                            ? 'bg-primary/40 w-1.5'
                            : 'bg-muted w-1.5'
                      }`}
                    />
                  ))}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between mt-5">
                  <div>
                    {!isFirst && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground"
                        onClick={handlePrev}
                      >
                        上一步
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {!isLast && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground"
                        onClick={handleSkip}
                      >
                        跳过
                      </Button>
                    )}
                    <Button
                      size="sm"
                      className="text-xs gap-1"
                      onClick={handleNext}
                    >
                      {isLast ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          开始使用
                        </>
                      ) : (
                        <>
                          下一步
                          <ChevronRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Step counter */}
                <div className="text-center mt-3">
                  <span className="text-[10px] text-muted-foreground/40">
                    {currentStep + 1} / {steps.length}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
