'use client';

import { useCallback } from 'react';
import { Download, FileJson, FileSpreadsheet, ChevronDown, Clipboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type FlightInfo, type TrackedFlightData, statusLabels } from '@/types/flight';
import { toast } from 'sonner';

interface FlightDataExportProps {
  flights: FlightInfo[];
  trackedFlights: TrackedFlightData[];
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function flightsToCsv(flights: FlightInfo[]): string {
  const headers = [
    'flightNumber',
    'airline',
    'departure.code',
    'departure.city',
    'arrival.code',
    'arrival.city',
    'status',
    'scheduledDeparture',
    'scheduledArrival',
    'date',
  ];
  const escapeCsv = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const rows = flights.map((f) =>
    [
      f.flightNumber,
      f.airline,
      f.departure.code,
      f.departure.city,
      f.arrival.code,
      f.arrival.city,
      f.status,
      f.scheduledDeparture,
      f.scheduledArrival,
      f.date,
    ].map(escapeCsv).join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

function flightsToClipboardText(flights: FlightInfo[]): string {
  const now = new Date().toLocaleString('zh-CN');
  const header = `SkyPulse 航班查询结果（${now}）\n${'─'.repeat(40)}`;
  const lines = flights.map((f) => {
    const status = statusLabels[f.status] ?? f.status;
    return `${f.flightNumber} ${f.airline} ${f.departure.code}→${f.arrival.code} ${status} ${f.scheduledDeparture}-${f.scheduledArrival}`;
  });
  return [header, ...lines, '', `共 ${flights.length} 个航班`].join('\n');
}

export function FlightDataExport({ flights, trackedFlights }: FlightDataExportProps) {
  const handleExportSearchJson = useCallback(() => {
    if (flights.length === 0) {
      toast.error('暂无查询结果可导出');
      return;
    }
    const json = JSON.stringify(flights, null, 2);
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadFile(json, `skypulse-flights-${timestamp}.json`, 'application/json');
    toast.success('查询结果已导出为 JSON', {
      description: `共 ${flights.length} 个航班`,
    });
  }, [flights]);

  const handleExportSearchCsv = useCallback(() => {
    if (flights.length === 0) {
      toast.error('暂无查询结果可导出');
      return;
    }
    const csv = flightsToCsv(flights);
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadFile(csv, `skypulse-flights-${timestamp}.csv`, 'text/csv;charset=utf-8');
    toast.success('查询结果已导出为 CSV', {
      description: `共 ${flights.length} 个航班`,
    });
  }, [flights]);

  const handleExportTrackedJson = useCallback(() => {
    if (trackedFlights.length === 0) {
      toast.error('暂无追踪航班可导出');
      return;
    }
    const json = JSON.stringify(trackedFlights, null, 2);
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadFile(json, `skypulse-tracked-${timestamp}.json`, 'application/json');
    toast.success('追踪航班已导出为 JSON', {
      description: `共 ${trackedFlights.length} 个航班`,
    });
  }, [trackedFlights]);

  const handleCopyToClipboard = useCallback(async () => {
    if (flights.length === 0) {
      toast.error('暂无查询结果可复制');
      return;
    }
    const text = flightsToClipboardText(flights);
    try {
      await navigator.clipboard.writeText(text);
      toast.success('航班摘要已复制到剪贴板', {
        description: `共 ${flights.length} 个航班`,
      });
    } catch {
      toast.error('复制失败', {
        description: '请检查浏览器剪贴板权限',
      });
    }
  }, [flights]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground"
        >
          <Download className="h-3 w-3 mr-1" />
          导出
          <ChevronDown className="h-3 w-3 ml-0.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={handleExportSearchJson}>
          <FileJson className="h-4 w-4" />
          查询结果导出 JSON
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportSearchCsv}>
          <FileSpreadsheet className="h-4 w-4" />
          查询结果导出 CSV
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleExportTrackedJson}>
          <FileJson className="h-4 w-4" />
          追踪航班导出 JSON
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleCopyToClipboard}>
          <Clipboard className="h-4 w-4" />
          复制摘要到剪贴板
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
