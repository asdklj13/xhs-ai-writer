/**
 * PM2 示例：在服务器项目根目录执行
 *   pm2 start ecosystem.config.cjs
 * 环境变量请用 .env 或系统环境 / pm2 的 env 注入，勿把密钥写进本文件。
 */
module.exports = {
  apps: [
    {
      name: "xhs-ai-writer",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -H 0.0.0.0 -p 3000",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
