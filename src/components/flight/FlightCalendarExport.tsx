'use client';

import React, { useCallback } from 'react';
import { CalendarPlus, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { FlightInfo } from '@/types/flight';
import { toast } from 'sonner';

interface FlightCalendarExportProps {
  flight: FlightInfo;
  variant?: 'icon' | 'button';
  size?: 'sm' | 'md';
}

/**
 * Generates an ICS (iCalendar) file string from flight data.
 */
function generateICS(flight: FlightInfo): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const toICSDate = (dateStr?: string) => {
    if (!dateStr) return now;
    try {
      return new Date(dateStr).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    } catch {
      return now;
    }
  };

  const statusMap: Record<string, string> = {
    scheduled: 'CONFIRMED',
    boarding: 'CONFIRMED',
    departed: 'IN-PROCESS',
    in_flight: 'IN-PROCESS',
    arrived: 'CONFIRMED',
    landed: 'CONFIRMED',
    delayed: 'TENTATIVE',
    cancelled: 'CANCELLED',
    diverted: 'TENTATIVE',
    unknown: 'TENTATIVE',
  };

  const departDate = toICSDate(flight.scheduledDeparture);
  const arriveDate = toICSDate(flight.scheduledArrival);

  // Create unique UID
  const uid = `${flight.flightNumber}-${flight.date}-${flight.departure.code}-${flight.arrival.code}@skypulse`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SkyPulse//Flight Tracker//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${departDate}`,
    `DTEND:${arriveDate}`,
    `SUMMARY:${flight.flightNumber} ${flight.departure.code} → ${flight.arrival.code}`,
    `DESCRIPTION:${flight.airline} (${flight.airlineCode})\\n航班号: ${flight.flightNumber}\\n出发: ${flight.departure.name} (${flight.departure.code})\\n到达: ${flight.arrival.name} (${flight.arrival.code})\\n状态: ${flight.status}\\n${flight.aircraft ? `机型: ${flight.aircraft}\\n` : ''}${flight.gate ? `登机口: ${flight.gate}\\n` : ''}${flight.terminal ? `航站楼: ${flight.terminal}\\n` : ''}数据来源: SkyPulse 航班追踪`,
    `LOCATION:${flight.departure.name} (${flight.departure.code})`,
    `STATUS:${statusMap[flight.status] || 'TENTATIVE'}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${flight.flightNumber} 将在30分钟后起飞`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function downloadICS(flight: FlightInfo) {
  const ics = generateICS(flight);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${flight.flightNumber}_${flight.date || 'flight'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleWebCalendar(flight: FlightInfo, type: 'google' | 'outlook') {
  const departDate = flight.scheduledDeparture
    ? new Date(flight.scheduledDeparture).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
    : '';
  const arriveDate = flight.scheduledArrival
    ? new Date(flight.scheduledArrival).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
    : '';

  const summary = encodeURIComponent(`${flight.flightNumber} ${flight.departure.code} → ${flight.arrival.code}`);
  const description = encodeURIComponent(
    `${flight.airline} (${flight.airlineCode})\n出发: ${flight.departure.name} (${flight.departure.code})\n到达: ${flight.arrival.name} (${flight.arrival.code})\n机型: ${flight.aircraft || 'TBD'}\n登机口: ${flight.gate || 'TBD'}\n数据来源: SkyPulse`
  );
  const location = encodeURIComponent(`${flight.departure.name} (${flight.departure.code})`);

  if (type === 'google') {
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${summary}&dates=${departDate}/${arriveDate}&details=${description}&location=${location}`;
    window.open(url, '_blank');
  } else {
    const ics = generateICS(flight);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }
}

export function FlightCalendarExport({ flight, variant = 'icon', size = 'sm' }: FlightCalendarExportProps) {
  const handleDownload = useCallback(() => {
    downloadICS(flight);
    toast.success('日历文件已下载', {
      description: `${flight.flightNumber}.ics`,
      duration: 2500,
    });
  }, [flight]);

  const handleGoogleCalendar = useCallback(() => {
    handleWebCalendar(flight, 'google');
    toast.success('正在打开 Google 日历', { duration: 2000 });
  }, [flight]);

  const handleOutlook = useCallback(() => {
    handleWebCalendar(flight, 'outlook');
    toast.success('正在打开 Outlook 日历', { duration: 2000 });
  }, [flight]);

  const isCancelled = flight.status === 'cancelled';

  if (variant === 'button') {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size={size}
            className="text-xs gap-1.5"
            disabled={isCancelled}
          >
            <CalendarPlus className={`h-3.5 w-3.5 ${size === 'sm' ? 'h-3 w-3' : ''}`} />
            添加到日历
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={handleDownload} className="gap-2 text-xs cursor-pointer">
            <Download className="h-3.5 w-3.5" />
            下载 .ics 文件
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleGoogleCalendar} className="gap-2 text-xs cursor-pointer">
            <CalendarPlus className="h-3.5 w-3.5" />
            Google 日历
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleOutlook} className="gap-2 text-xs cursor-pointer">
            <CalendarPlus className="h-3.5 w-3.5" />
            Outlook 日历
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`text-muted-foreground hover:text-foreground ${size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'}`}
              disabled={isCancelled}
            >
              <CalendarPlus className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>添加到日历</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={handleDownload} className="gap-2 text-xs cursor-pointer">
          <Download className="h-3.5 w-3.5" />
          下载 .ics 文件
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleGoogleCalendar} className="gap-2 text-xs cursor-pointer">
          <CalendarPlus className="h-3.5 w-3.5" />
          Google 日历
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleOutlook} className="gap-2 text-xs cursor-pointer">
          <CalendarPlus className="h-3.5 w-3.5" />
          Outlook 日历
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
