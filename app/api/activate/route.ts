import { NextRequest, NextResponse } from 'next/server';
import { getKv } from '@/lib/kv';

interface CodeData {
  valid: boolean;
  expires_at: string;
  plan: string;
  created_at: string;
}

interface ActivateResponse {
  success: boolean;
  data?: { expires_at: string; plan: string };
  error?: string;
}

export async function POST(req: NextRequest): Promise<NextResponse<ActivateResponse>> {
  try {
    const body = await req.json();
    const { code } = body as { code: string };

    if (!code || typeof code !== 'string' || code.trim().length === 0) {
      return NextResponse.json({ success: false, error: '请输入激活码' });
    }

    // 标准化：去空格、转大写
    const cleanCode = code.trim().toUpperCase();

    // 格式校验：XXXX-XXXX-XXXX-XXXX（16 位十六进制，4 组）
    if (!/^[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/.test(cleanCode)) {
      return NextResponse.json({ success: false, error: '激活码格式不正确，请检查是否完整' });
    }

    const data = await getKv().get<CodeData>(`code:${cleanCode}`);

    if (!data) {
      return NextResponse.json({ success: false, error: '激活码无效，请检查是否输入正确' });
    }

    if (!data.valid) {
      return NextResponse.json({ success: false, error: '该激活码已被禁用，请联系客服' });
    }

    if (new Date(data.expires_at) < new Date()) {
      return NextResponse.json({ success: false, error: '该激活码已过期，请购买新的激活码' });
    }

    return NextResponse.json({
      success: true,
      data: {
        expires_at: data.expires_at,
        plan: data.plan,
      },
    });
  } catch (e) {
    console.error('Activate API error:', e);
    // KV 未配置时给出明确提示
    const message = e instanceof Error && e.message.includes('KV')
      ? '验证服务未配置，请联系管理员'
      : '验证服务暂时不可用，请稍后重试';
    return NextResponse.json({ success: false, error: message });
  }
}
