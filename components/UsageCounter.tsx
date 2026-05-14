'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { getRemainingCount, FREE_DAILY_LIMIT } from '@/lib/usage';
import { isVip, getExpiryDays } from '@/lib/vip';

interface UsageCounterProps {
  onUpgradeClick: () => void;
  refreshTrigger?: number;
}

function packUsage(): string {
  if (isVip()) {
    return `1:${getExpiryDays()}:0`;
  }
  const r = getRemainingCount();
  const rem = typeof r === 'number' && Number.isFinite(r) ? r : FREE_DAILY_LIMIT;
  return `0:0:${rem}`;
}

function parseUsage(packed: string): {
  vip: boolean;
  expiryDays: number;
  remaining: number;
} {
  const [a, b, c] = packed.split(':');
  return {
    vip: a === '1',
    expiryDays: Number(b) || 0,
    remaining: Number(c),
  };
}

/** 无订阅源：父子 re-render（如 refreshTrigger）时会重新读取 localStorage */
function noopSubscribe(): () => void {
  return () => {};
}

export default function UsageCounter({ onUpgradeClick, refreshTrigger }: UsageCounterProps) {
  const serverSnap = useMemo(() => `0:0:${FREE_DAILY_LIMIT}`, []);

  const packed = useSyncExternalStore(
    noopSubscribe,
    () => `${packUsage()}|t=${refreshTrigger ?? 0}`,
    () => `${serverSnap}|t=0`
  );

  const { vip, expiryDays, remaining } = parseUsage(packed.split('|')[0]);

  if (vip) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 px-3 py-1.5">
          <span className="text-sm">👑</span>
          <span className="text-xs font-semibold text-amber-700">VIP</span>
          <span className="text-xs text-amber-500">·</span>
          <span className="text-xs text-amber-600">
            {expiryDays > 0 ? `剩余 ${expiryDays} 天` : '即将到期'}
          </span>
        </div>
      </div>
    );
  }

  if (remaining === 0) {
    return (
      <button
        onClick={onUpgradeClick}
        className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        升级无限次 →
      </button>
    );
  }

  const safeRemaining =
    typeof remaining === 'number' && !Number.isNaN(remaining)
      ? Math.min(FREE_DAILY_LIMIT, Math.max(0, remaining))
      : FREE_DAILY_LIMIT;
  const colorClass = safeRemaining <= 2 ? 'text-amber-500' : 'text-emerald-500';

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1.5">
        <div className="flex gap-0.5">
          {Array.from({ length: FREE_DAILY_LIMIT }).map((_, i) => (
            <div
              key={i}
              className={`w-1.5 h-3.5 rounded-sm transition-colors ${
                i < safeRemaining ? 'bg-emerald-400' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>
        <span className={`text-xs font-medium ${colorClass}`}>
          今日剩余 {safeRemaining} 次
        </span>
      </div>
      <button
        onClick={onUpgradeClick}
        className="text-xs text-rose-500 hover:text-rose-600 underline underline-offset-2 transition-colors"
      >
        升级
      </button>
    </div>
  );
}
