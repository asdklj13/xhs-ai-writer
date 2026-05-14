const VIP_KEY = 'xhs_writer_vip';

export interface VipData {
  code: string;
  activated_at: string;
  expires_at: string;
  plan: string;
}

export function getVipData(): VipData | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(VIP_KEY);
  if (!raw) return null;
  try {
    const data: VipData = JSON.parse(raw);
    // 过期自动清除
    if (new Date(data.expires_at) < new Date()) {
      localStorage.removeItem(VIP_KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function isVip(): boolean {
  return getVipData() !== null;
}

export function activateVip(code: string, expiresAt: string, plan: string): void {
  if (typeof window === 'undefined') return;
  const data: VipData = {
    code,
    activated_at: new Date().toISOString(),
    expires_at: expiresAt,
    plan,
  };
  localStorage.setItem(VIP_KEY, JSON.stringify(data));
}

export function clearVip(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(VIP_KEY);
}

/** 返回剩余天数（已过期返回 0）*/
export function getExpiryDays(): number {
  const data = getVipData();
  if (!data) return 0;
  const diff = new Date(data.expires_at).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
