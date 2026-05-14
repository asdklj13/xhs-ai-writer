const HISTORY_KEY = 'xhs_writer_history';
const MAX_ITEMS = 20;

export type HistoryType = 'content' | 'check' | 'rewrite';

export interface HistoryItem {
  id: string;
  type: HistoryType;
  created_at: string;
  // 通用
  topic?: string;
  // 一键创作
  title?: string;
  content?: string;
  hashtags?: string[];
  // 违禁词检测
  text?: string;
  violations_count?: number;
  risk_level?: 'safe' | 'warning' | 'danger';
  // 改写
  rewritten?: string;
}

export function getHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(HISTORY_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as HistoryItem[];
  } catch {
    return [];
  }
}

export function addHistory(item: Omit<HistoryItem, 'id' | 'created_at'>): void {
  if (typeof window === 'undefined') return;
  const history = getHistory();
  const newItem: HistoryItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    created_at: new Date().toISOString(),
  };
  const updated = [newItem, ...history].slice(0, MAX_ITEMS);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
}

export function removeHistoryItem(id: string): void {
  if (typeof window === 'undefined') return;
  const history = getHistory().filter((item) => item.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function clearHistory(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(HISTORY_KEY);
}

/** 格式化时间为"X分钟前 / X小时前 / X天前" */
export function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  return `${days}天前`;
}
