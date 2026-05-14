import { NextRequest, NextResponse } from 'next/server';
import { chat } from '@/lib/deepseek';
import { TITLE_SYSTEM_PROMPT, buildTitleUserPrompt } from '@/lib/prompts';

export interface TitleOption {
  title: string;
  formula: string;
  hook_type: string;
}

export interface TitleResponse {
  success: boolean;
  data?: {
    titles: TitleOption[];
  };
  error?: string;
}

export async function POST(req: NextRequest): Promise<NextResponse<TitleResponse>> {
  try {
    const body = await req.json();
    const { topic, style = 'knowledge' } = body as {
      topic: string;
      style?: string;
    };

    if (!topic || topic.trim().length === 0) {
      return NextResponse.json({ success: false, error: '请输入笔记主题' });
    }

    if (topic.length > 200) {
      return NextResponse.json({ success: false, error: '主题描述不能超过 200 字' });
    }

    const userPrompt = buildTitleUserPrompt(topic, style);
    const rawResult = await chat(TITLE_SYSTEM_PROMPT, userPrompt, {
      temperature: 0.9,
      max_tokens: 1000,
    });

    let aiResult: { titles?: TitleOption[] };

    try {
      aiResult = JSON.parse(rawResult);
    } catch {
      return NextResponse.json({ success: false, error: '结果解析失败，请重试' });
    }

    if (!aiResult.titles || !Array.isArray(aiResult.titles) || aiResult.titles.length === 0) {
      return NextResponse.json({ success: false, error: '标题生成失败，请重试' });
    }

    return NextResponse.json({
      success: true,
      data: {
        titles: aiResult.titles.slice(0, 5),
      },
    });
  } catch (e) {
    console.error('Title API error:', e);
    return NextResponse.json({ success: false, error: 'AI 生成失败，请稍后重试' });
  }
}
