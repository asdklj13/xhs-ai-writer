import { createClient, type VercelKV } from '@vercel/kv';

/**
 * Vercel 控制台已没有单独「KV」名称，Storage 里选 Redis（常为 Upstash Marketplace）。
 * 变量可能是 KV_REST_API_* 或 UPSTASH_REDIS_REST_*。
 * 占位符或非 https URL 不会在构建阶段实例化客户端，避免 next build 失败。
 */
let cached: VercelKV | null = null;

export function getKv(): VercelKV {
  if (cached) return cached;
  const url =
    process.env.KV_REST_API_URL ??
    process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN ??
    process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url?.startsWith('https://') || !token?.length) {
    throw new Error(
      'Redis/KV 未配置：请在环境变量中设置 KV_REST_API_URL + KV_REST_API_TOKEN（或 UPSTASH_REDIS_REST_*）'
    );
  }
  cached = createClient({ url, token });
  return cached;
}
