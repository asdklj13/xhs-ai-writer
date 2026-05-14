'use client';

import { useState, useCallback } from 'react';
import type { TitleOption, TitleResponse } from '@/app/api/title/route';

const styleOptions = [
  { value: 'knowledge', label: '知识干货', emoji: '📚' },
  { value: 'story', label: '故事分享', emoji: '💬' },
  { value: 'product', label: '产品测评', emoji: '✨' },
  { value: 'lifestyle', label: '生活方式', emoji: '🌿' },
];

const hookColors: Record<string, string> = {
  好奇心: 'bg-blue-50 text-blue-600',
  恐惧感: 'bg-red-50 text-red-600',
  认同感: 'bg-emerald-50 text-emerald-600',
  利益驱动: 'bg-amber-50 text-amber-600',
  情感共鸣: 'bg-pink-50 text-pink-600',
};

interface TitlePanelProps {
  onUsageConsumed: () => void;
  onPaywallOpen: () => void;
  hasUsage: () => boolean;
}

export default function TitlePanel({ onUsageConsumed, onPaywallOpen, hasUsage }: TitlePanelProps) {
  const [topic, setTopic] = useState('');
  const [style, setStyle] = useState('knowledge');
  const [isLoading, setIsLoading] = useState(false);
  const [titles, setTitles] = useState<TitleOption[]>([]);
  const [error, setError] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) {
      setError('请先输入笔记主题');
      return;
    }
    if (!hasUsage()) {
      onPaywallOpen();
      return;
    }

    setIsLoading(true);
    setError('');
    setTitles([]);

    try {
      const res = await fetch('/api/title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, style }),
      });
      const data: TitleResponse = await res.json();

      if (!data.success) {
        setError(data.error || '生成失败，请重试');
        return;
      }

      setTitles(data.data?.titles || []);
      onUsageConsumed();
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setIsLoading(false);
    }
  }, [topic, style, hasUsage, onPaywallOpen, onUsageConsumed]);

  const handleCopy = useCallback(async (title: string, index: number) => {
    await navigator.clipboard.writeText(title);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  }, []);

  return (
    <div className="space-y-4">
      {/* 主题输入 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">笔记主题</label>
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value.slice(0, 200))}
          onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
          placeholder="如：30岁职场女性的护肤心得分享"
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent text-gray-800 placeholder-gray-400 text-sm bg-gray-50 focus:bg-white transition-colors"
        />
        <p className="text-xs text-gray-400 mt-1 text-right">{topic.length} / 200</p>
      </div>

      {/* 内容类型选择 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">内容类型</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {styleOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setStyle(opt.value)}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border-2 transition-all text-sm font-medium ${
                style === opt.value
                  ? 'border-rose-400 bg-rose-50 text-rose-600'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-rose-200 hover:bg-rose-50/50'
              }`}
            >
              <span>{opt.emoji}</span>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      )}

      {/* 生成按钮 */}
      <button
        onClick={handleGenerate}
        disabled={isLoading || !topic.trim()}
        className="w-full py-3 px-4 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 disabled:from-gray-300 disabled:to-gray-300 text-white font-semibold rounded-xl transition-all shadow-md shadow-rose-100 disabled:shadow-none flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            AI 生成中...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            生成爆款标题
          </>
        )}
      </button>

      {/* 标题结果 */}
      {titles.length > 0 && (
        <div className="space-y-3 border-t border-gray-100 pt-4">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
            <svg className="w-4 h-4 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            5 条爆款标题
          </h3>

          <div className="space-y-3">
            {titles.map((item, index) => (
              <div
                key={index}
                className="group bg-white border border-gray-200 hover:border-rose-200 rounded-xl p-4 transition-all hover:shadow-sm"
              >
                {/* 序号 + 标题 */}
                <div className="flex items-start gap-3 mb-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-rose-100 text-rose-500 text-xs font-bold rounded-full flex items-center justify-center">
                    {index + 1}
                  </span>
                  <p className="text-sm font-medium text-gray-900 leading-relaxed">{item.title}</p>
                </div>

                {/* 公式 + 钩子标签 */}
                <div className="flex items-center gap-2 ml-9 mb-3">
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                    {item.formula}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      hookColors[item.hook_type] || 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.hook_type}
                  </span>
                </div>

                {/* 复制按钮 */}
                <div className="ml-9">
                  <button
                    onClick={() => handleCopy(item.title, index)}
                    className="text-xs text-rose-500 hover:text-rose-600 border border-rose-200 hover:border-rose-300 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5"
                  >
                    {copiedIndex === index ? (
                      <>
                        <svg className="w-3 h-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        已复制
                      </>
                    ) : (
                      <>
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        复制这条
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
