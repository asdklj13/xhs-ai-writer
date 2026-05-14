/**
 * 钱多多全链路API聚合 - AI 对话封装
 * 接口文档：https://api2.aigcbest.top/v1（OpenAI 兼容格式）
 * 支持模型：gpt-4o-mini / gpt-4o / deepseek-v3 / claude-3-5-sonnet 等
 */
import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: process.env.QDDD_BASE_URL || 'https://api2.aigcbest.top/v1',
  apiKey: process.env.QDDD_API_KEY,
});

// 默认使用 gpt-4o-mini，中文效果好、成本低、JSON输出稳定
const DEFAULT_MODEL = process.env.AI_MODEL || 'gpt-4o-mini';

export async function chat(
  systemPrompt: string,
  userMessage: string,
  options?: { temperature?: number; max_tokens?: number }
): Promise<string> {
  const response = await client.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
    temperature: options?.temperature ?? 0.7,
    max_tokens: options?.max_tokens ?? 2000,
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('AI 接口返回了空响应');
  }
  return content;
}
