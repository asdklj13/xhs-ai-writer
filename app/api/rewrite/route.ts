import { NextRequest, NextResponse } from 'next/server';
import { chat } from '@/lib/deepseek';
import { REWRITE_SYSTEM_PROMPT, buildRewriteUserPrompt } from '@/lib/prompts';
import type { Violation } from '../check/route';

export interface Change {
  original: string;
  replacement: string;
  reason: string;
}

export interface RewriteResponse {
  success: boolean;
  data?: {
    rewritten: string;
    changes: Change[];
    quality_score?: number;
  };
  error?: string;
}

export async function POST(req: NextRequest): Promise<NextResponse<RewriteResponse>> {
  try {
    const body = await req.json();
    const { text, violations = [] } = body as {
      text: string;
      violations: Violation[];
    };

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ success: false, error: '请提供要改写的文案' });
    }

    if (text.length > 2000) {
      return NextResponse.json({ success: false, error: '文案不能超过 2000 字' });
    }

    const violationsSummary =
      violations.length > 0
        ? violations.map((v) => `"${v.word}"（${v.category}）→ ${v.suggestion}`).join('；')
        : '请根据小红书平台规则进行全面优化';

    const userPrompt = buildRewriteUserPrompt(text, violationsSummary);
    const rawResult = await chat(REWRITE_SYSTEM_PROMPT, userPrompt, {
      temperature: 0.5,
      max_tokens: 2500,
    });

    let aiResult: {
      rewritten?: string;
      changes?: Change[];
      quality_score?: number;
    };

    try {
      aiResult = JSON.parse(rawResult);
    } catch {
      return NextResponse.json({ success: false, error: '结果解析失败，请重试' });
    }

    if (!aiResult.rewritten) {
      return NextResponse.json({ success: false, error: '改写失败，请重试' });
    }

    return NextResponse.json({
      success: true,
      data: {
        rewritten: aiResult.rewritten,
        changes: aiResult.changes || [],
        quality_score: aiResult.quality_score,
      },
    });
  } catch (e) {
    console.error('Rewrite API error:', e);
    return NextResponse.json({ success: false, error: 'AI 改写失败，请稍后重试' });
  }
}
