'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Clock, AlertTriangle, TrendingUp, Shield, Zap } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import type { FlightInfo } from '@/types/flight';

interface FlightDelayAlertProps {
  flight: FlightInfo;
  className?: string;
}

/**
 * Analyzes delay risk for a flight based on available data.
 * Returns a risk level and human-readable analysis.
 */
function analyzeDelayRisk(flight: FlightInfo) {
  const riskScore: number[] = [];
  let reasons: string[] = [];

  // Historical status patterns
  if (flight.status === 'delayed') {
    riskScore.push(80);
    reasons.push(`当前已延误 ${flight.delayMinutes || '?'} 分钟`);
  } else if (flight.status === 'scheduled' || flight.status === 'boarding') {
    riskScore.push(15);
    reasons.push('航班状态正常');
  }

  // Flight number analysis (higher flight numbers often indicate later/additional flights)
  const numMatch = flight.flightNumber.match(/\d+/);
  if (numMatch) {
    const num = parseInt(numMatch[0], 10);
    if (num >= 8000) {
      riskScore.push(25);
      reasons.push('补班航班号段，可能存在调整');
    }
    if (num >= 9000) {
      riskScore.push(35);
      reasons.push('备用航班号段，历史延误率较高');
    }
  }

  // Source data quality
  if (flight.source === 'realtime') {
    riskScore.push(-10);
    reasons.push('实时数据源，信息可靠');
  } else {
    riskScore.push(10);
    reasons.push('模拟数据，仅供参考');
  }

  // Time-based heuristic (evening flights tend to accumulate delays)
  if (flight.scheduledDeparture) {
    try {
      const hour = new Date(flight.scheduledDeparture).getHours();
      if (hour >= 18) {
        riskScore.push(15);
        reasons.push('晚班航班，累积延误风险略高');
      }
      if (hour >= 21) {
        riskScore.push(10);
        reasons.push('夜间航班，可能受宵航限制影响');
      }
    } catch {
      // ignore
    }
  }

  const totalScore = Math.max(0, Math.min(100, riskScore.reduce((a, b) => a + b, 0)));

  let level: 'low' | 'medium' | 'high' = 'low';
  let levelLabel = '低风险';
  let levelColor = 'text-green-500';
  let levelBg = 'bg-green-500/10 border-green-500/20';
  let levelIcon = Shield;

  if (totalScore >= 60) {
    level = 'high';
    levelLabel = '高风险';
    levelColor = 'text-red-500';
    levelBg = 'bg-red-500/10 border-red-500/20';
    levelIcon = AlertTriangle;
  } else if (totalScore >= 30) {
    level = 'medium';
    levelLabel = '中等风险';
    levelColor = 'text-orange-500';
    levelBg = 'bg-orange-500/10 border-orange-500/20';
    levelIcon = TrendingUp;
  }

  return { score: totalScore, level, levelLabel, levelColor, levelBg, levelIcon, reasons };
}

export function FlightDelayAlert({ flight, className }: FlightDelayAlertProps) {
  const analysis = analyzeDelayRisk(flight);
  const LevelIcon = analysis.levelIcon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.2 }}
      className={className}
    >
      <Card className={`border ${analysis.levelBg} bg-card/60 backdrop-blur-sm`}>
        <CardContent className="p-3 space-y-2.5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`h-7 w-7 rounded-lg ${analysis.levelBg} flex items-center justify-center`}>
                <LevelIcon className={`h-3.5 w-3.5 ${analysis.levelColor}`} />
              </div>
              <div>
                <div className="text-xs font-medium">延误风险评估</div>
                <div className="text-[10px] text-muted-foreground">{flight.flightNumber}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`text-lg font-bold ${analysis.levelColor}`}>{analysis.score}</span>
              <span className="text-[10px] text-muted-foreground">/100</span>
            </div>
          </div>

          {/* Score bar */}
          <div className="h-1.5 rounded-full bg-muted/50 overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${
                analysis.level === 'high' ? 'bg-red-500' :
                analysis.level === 'medium' ? 'bg-orange-500' : 'bg-green-500'
              }`}
              initial={{ width: 0 }}
              animate={{ width: `${analysis.score}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
            />
          </div>

          {/* Risk level badge */}
          <div className="flex items-center gap-1.5">
            <div className={`h-2 w-2 rounded-full ${
              analysis.level === 'high' ? 'bg-red-500 animate-pulse' :
              analysis.level === 'medium' ? 'bg-orange-500' : 'bg-green-500'
            }`} />
            <span className={`text-[11px] font-medium ${analysis.levelColor}`}>
              {analysis.levelLabel}
            </span>
            <span className="text-[10px] text-muted-foreground">·</span>
            <span className="text-[10px] text-muted-foreground">基于 {analysis.reasons.length} 项分析</span>
          </div>

          {/* Analysis details */}
          <div className="space-y-1 pt-1 border-t border-border/20">
            {analysis.reasons.map((reason, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <div className="h-1 w-1 rounded-full bg-muted-foreground/30 mt-1.5 shrink-0" />
                <span className="text-[10px] text-muted-foreground leading-relaxed">{reason}</span>
              </div>
            ))}
          </div>

          {/* Delay info if applicable */}
          {flight.delayMinutes && flight.delayMinutes > 0 && (
            <div className="flex items-center gap-1.5 pt-1 border-t border-border/20">
              <Clock className="h-3 w-3 text-orange-500" />
              <span className="text-[10px] text-orange-600 dark:text-orange-400">
                当前延误 {flight.delayMinutes} 分钟
              </span>
            </div>
          )}

          {/* Data source */}
          <div className="flex items-center gap-1">
            {flight.source === 'realtime' ? (
              <>
                <Zap className="h-2.5 w-2.5 text-teal-500" />
                <span className="text-[9px] text-teal-500">实时数据</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-2.5 w-2.5 text-muted-foreground/40" />
                <span className="text-[9px] text-muted-foreground/40">模拟数据，仅供参考</span>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
