import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 自托管（腾讯云等）：构建后可用 .next/standalone 独立运行，见 README「部署」
  output: "standalone",
  // 允许 openai SDK 在 Server Components / Route Handlers 中运行
  serverExternalPackages: ["openai"],
  // 关闭严格模式下的双重渲染（生产环境不影响）
  reactStrictMode: true,
};

export default nextConfig;
