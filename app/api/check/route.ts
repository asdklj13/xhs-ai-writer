import { NextRequest, NextResponse } from 'next/server';
import { chat } from '@/lib/deepseek';
import { CHECK_SYSTEM_PROMPT, buildCheckUserPrompt } from '@/lib/prompts';
import { detectLocalViolations, formatViolationsForPrompt } from '@/lib/banned-words';

export interface Violation {
  word: string;
  category: string;
  position: number;
  suggestion: string;
  reason: string;
}

export interface CheckResponse {
  success: boolean;
  data?: {
    original: string;
    violations: Violation[];
    risk_level: 'safe' | 'warning' | 'danger';
    summary: string;
    additional_suggestions?: string;
  };
  error?: string;
}

export async function POST(req: NextRequest): Promise<NextResponse<CheckResponse>> {
  try {
    const body = await req.json();
    const { text } = body as { text: string };

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ success: false, error: '请输入要检测的文案' });
    }

    if (text.length > 2000) {
      return NextResponse.json({ success: false, error: '文案不能超过 2000 字' });
    }

    // Step 1: 本地词库精确匹配
    const localViolations = detectLocalViolations(text);
    const localSummary = formatViolationsForPrompt(localViolations);

    // Step 2: DeepSeek 语义分析
    const userPrompt = buildCheckUserPrompt(text, localSummary);
    const rawResult = await chat(CHECK_SYSTEM_PROMPT, userPrompt, {
      temperature: 0.3,
      max_tokens: 1500,
    });

    let aiResult: {
      violations?: Array<{
        word: string;
        category: string;
        reason: string;
        suggestion: string;
      }>;
      risk_level?: string;
      summary?: string;
      additional_suggestions?: string;
    };

    try {
      aiResult = JSON.parse(rawResult);
    } catch {
      return NextResponse.json({ success: false, error: '结果解析失败，请重试' });
    }

    // Step 3: 合并本地检测 + AI 分析结果，去重
    const aiWords = new Set((aiResult.violations || []).map((v) => v.word));
    const mergedViolations: Violation[] = [];

    // 先加入 AI 结果（带语义分析）
    for (const v of aiResult.violations || []) {
      const positions: number[] = [];
      let idx = 0;
      while (idx < text.length) {
        const found = text.indexOf(v.word, idx);
        if (found === -1) break;
        positions.push(found);
        idx = found + 1;
      }
      mergedViolations.push({
        word: v.word,
        category: v.category,
        position: positions[0] ?? -1,
        suggestion: v.suggestion,
        reason: v.reason,
      });
    }

    // 补入本地词库中 AI 未检测到的词
    for (const lv of localViolations) {
      if (!aiWords.has(lv.word)) {
        mergedViolations.push({
          word: lv.word,
          category: lv.categoryName,
          position: lv.positions[0],
          suggestion: lv.suggestion,
          reason: `属于${lv.categoryName}，可能导致限流`,
        });
      }
    }

    const risk_level = (aiResult.risk_level as 'safe' | 'warning' | 'danger') ?? 'safe';

    return NextResponse.json({
      success: true,
      data: {
        original: text,
        violations: mergedViolations,
        risk_level,
        summary: aiResult.summary ?? '检测完成',
        additional_suggestions: aiResult.additional_suggestions || undefined,
      },
    });
  } catch (e) {
    console.error('Check API error:', e);
    return NextResponse.json({ success: false, error: 'AI 分析失败，请稍后重试' });
  }
}
