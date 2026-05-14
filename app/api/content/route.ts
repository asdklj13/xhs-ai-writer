import { NextRequest, NextResponse } from 'next/server';
import { chat } from '@/lib/deepseek';
import { CONTENT_SYSTEM_PROMPT, buildContentUserPrompt } from '@/lib/prompts';

export interface Section {
  name: string;
  content: string;
}

export interface ContentResponse {
  success: boolean;
  data?: {
    content: string;
    structure: Section[];
    word_count: number;
    hashtags: string[];
  };
  error?: string;
}

export async function POST(req: NextRequest): Promise<NextResponse<ContentResponse>> {
  try {
    const body = await req.json();
    const {
      topic,
      title,
      style = 'knowledge',
      key_points = '',
      length = 'medium',
    } = body as {
      topic: string;
      title: string;
      style?: string;
      key_points?: string;
      length?: string;
    };

    if (!topic || topic.trim().length === 0) {
      return NextResponse.json({ success: false, error: '请输入笔记主题' });
    }
    if (!title || title.trim().length === 0) {
      return NextResponse.json({ success: false, error: '请先生成并选定一个标题' });
    }
    if (topic.length > 200) {
      return NextResponse.json({ success: false, error: '主题描述不能超过 200 字' });
    }
    if (key_points.length > 100) {
      return NextResponse.json({ success: false, error: '核心要点不能超过 100 字' });
    }

    const validLengths = ['short', 'medium', 'long'];
    const safeLength = validLengths.includes(length) ? length : 'medium';

    const maxTokensMap: Record<string, number> = {
      short: 1200,
      medium: 2000,
      long: 3000,
    };

    const userPrompt = buildContentUserPrompt(title, topic, style, key_points, safeLength);
    const rawResult = await chat(CONTENT_SYSTEM_PROMPT, userPrompt, {
      temperature: 0.8,
      max_tokens: maxTokensMap[safeLength],
    });

    let aiResult: {
      content?: string;
      structure?: Section[];
      word_count?: number;
      hashtags?: string[];
    };

    try {
      aiResult = JSON.parse(rawResult);
    } catch {
      return NextResponse.json({ success: false, error: '结果解析失败，请重试' });
    }

    if (!aiResult.content) {
      return NextResponse.json({ success: false, error: '正文生成失败，请重试' });
    }

    return NextResponse.json({
      success: true,
      data: {
        content: aiResult.content,
        structure: aiResult.structure || [],
        word_count: aiResult.word_count || aiResult.content.length,
        hashtags: aiResult.hashtags || [],
      },
    });
  } catch (e) {
    console.error('Content API error:', e);
    return NextResponse.json({ success: false, error: 'AI 生成失败，请稍后重试' });
  }
}
