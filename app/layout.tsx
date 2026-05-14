import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
});

const productName = process.env.NEXT_PUBLIC_PRODUCT_NAME || '小红书AI写作助手';

export const metadata: Metadata = {
  title: `${productName} - 违禁词检测 & 爆款标题生成`,
  description:
    '专为小红书博主打造：一键检测违禁词、高亮标注、智能改写合规文案，5秒生成5条爆款标题。避免限流，安全上热门。',
  keywords: ['小红书', '违禁词检测', '爆款标题', '文案改写', 'AI写作', '小红书助手'],
  openGraph: {
    title: `${productName} - 违禁词检测 & 爆款标题生成`,
    description: '专为小红书博主打造的 AI 写作助手，违禁词检测 + 爆款标题生成 + 一键改写',
    type: 'website',
    locale: 'zh_CN',
  },
  robots: 'index, follow',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className={geist.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
