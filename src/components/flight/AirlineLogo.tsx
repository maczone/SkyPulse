'use client';

import { motion } from 'framer-motion';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { getAirlineBrand } from '@/types/flight';
import { cn } from '@/lib/utils';

const countryFlags: Record<string, string> = {
  CN: '🇨🇳',
  HK: '🇭🇰',
  SG: '🇸🇬',
  TH: '🇹🇭',
  JP: '🇯🇵',
  KR: '🇰🇷',
  US: '🇺🇸',
};

const sizeConfig = {
  sm: { box: 'h-6 w-6 text-[9px] rounded-md', name: 'text-xs' },
  md: { box: 'h-8 w-8 text-xs rounded-lg', name: 'text-sm' },
  lg: { box: 'h-10 w-10 text-sm rounded-xl', name: 'text-base' },
  xl: { box: 'h-12 w-12 text-base rounded-xl', name: 'text-lg' },
} as const;

type SizeVariant = keyof typeof sizeConfig;

interface AirlineLogoProps {
  code: string;
  size?: SizeVariant;
  showName?: boolean;
  className?: string;
}

export default function AirlineLogo({
  code,
  size = 'md',
  showName = false,
  className,
}: AirlineLogoProps) {
  const brand = getAirlineBrand(code);
  const upperCode = code.toUpperCase();
  const flag = brand?.country ? countryFlags[brand.country] ?? '' : '';

  const tooltipText = brand
    ? `${brand.name}${flag ? ` ${flag}` : ''}`
    : upperCode;

  const gradientFrom = brand?.gradient.from ?? 'from-primary';
  const gradientTo = brand?.gradient.to ?? 'to-primary/80';
  const textColor = brand?.textColor ?? 'text-primary-foreground';

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={cn('inline-flex items-center gap-1.5', className)}>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className={cn(
              'inline-flex items-center justify-center font-bold shrink-0',
              `bg-gradient-to-br ${gradientFrom} ${gradientTo}`,
              textColor,
              sizeConfig[size].box,
              'shadow-sm border border-white/20 dark:border-black/20'
            )}
          >
            {upperCode}
          </motion.div>

          {showName && (
            <span className={cn('font-medium text-foreground', sizeConfig[size].name)}>
              {brand?.name ?? upperCode}
            </span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent sideOffset={4}>
        {tooltipText}
      </TooltipContent>
    </Tooltip>
  );
}
