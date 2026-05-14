import { NextRequest, NextResponse } from 'next/server';
import { getKv } from '@/lib/kv';
import { randomBytes } from 'crypto';

/** 生成 XXXX-XXXX-XXXX-XXXX 格式的激活码 */
function generateCode(): string {
  const hex = randomBytes(8).toString('hex').toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { secret, count = 1, days = 30 } = body as {
      secret: string;
      count?: number;
      days?: number;
    };

    // 鉴权
    if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const safeCount = Math.min(Math.max(1, count), 50); // 单次最多 50 个
    const safeDays = Math.min(Math.max(1, days), 365);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + safeDays);

    const codes: string[] = [];

    for (let i = 0; i < safeCount; i++) {
      const code = generateCode();
      await getKv().set(`code:${code}`, {
        valid: true,
        expires_at: expiresAt.toISOString(),
        plan: 'monthly',
        created_at: new Date().toISOString(),
      });
      codes.push(code);
    }

    return NextResponse.json({
      success: true,
      codes,
      expires_at: expiresAt.toISOString(),
      plan: 'monthly',
      days: safeDays,
    });
  } catch (e) {
    console.error('Generate code error:', e);
    return NextResponse.json({ error: '生成失败，请检查 KV 配置' }, { status: 500 });
  }
}
