import { isVip } from '@/lib/vip';

const STORAGE_KEY = 'xhs_writer_usage';
const FREE_LIMIT = 8;

interface UsageData {
  date: string;
  count: number;
}

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

export function getTodayUsage(): UsageData {
  const today = getToday();

  if (typeof window === 'undefined') {
    return { date: today, count: 0 };
  }

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { date: today, count: 0 };

  try {
    const data: UsageData = JSON.parse(raw);
    if (data.date !== today) {
      return { date: today, count: 0 };
    }
    return data;
  } catch {
    return { date: today, count: 0 };
  }
}

export function recordUsage(): void {
  if (typeof window === 'undefined') return;
  // VIP 不计入免费次数
  if (isVip()) return;
  const usage = getTodayUsage();
  usage.count += 1;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
}

export function hasRemainingUsage(): boolean {
  if (isVip()) return true;
  const usage = getTodayUsage();
  return usage.count < FREE_LIMIT;
}

export function getRemainingCount(): number {
  if (isVip()) return Infinity;
  const usage = getTodayUsage();
  return Math.max(0, FREE_LIMIT - usage.count);
}

export const FREE_DAILY_LIMIT = FREE_LIMIT;
