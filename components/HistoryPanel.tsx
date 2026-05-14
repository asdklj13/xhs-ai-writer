'use client';

import { useState, useCallback } from 'react';
import { getHistory, removeHistoryItem, clearHistory, formatRelativeTime, type HistoryItem } from '@/lib/history';

const typeConfig = {
  content: { label: '一键创作', icon: '✍️', color: 'bg-violet-50 text-violet-600 border-violet-100' },
  check: { label: '违禁词检测', icon: '🔍', color: 'bg-rose-50 text-rose-600 border-rose-100' },
  rewrite: { label: '一键改写', icon: '♻️', color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
};

const riskConfig = {
  safe: { label: '安全', icon: '🟢' },
  warning: { label: '注意', icon: '🟡' },
  danger: { label: '危险', icon: '🔴' },
};

function HistoryCard({
  item,
  onDelete,
}: {
  item: HistoryItem;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const tc = typeConfig[item.type];

  const handleCopy = useCallback(async () => {
    const text =
      item.type === 'content'
        ? `${item.title || ''}\n\n${item.content || ''}${item.hashtags?.length ? '\n\n' + item.hashtags.join(' ') : ''}`
        : item.type === 'rewrite'
        ? item.rewritten || ''
        : item.text || '';

    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [item]);

  return (
    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden hover:border-gray-200 transition-colors">
      {/* 卡片头部 */}
      <div
        className="flex items-start gap-3 p-3 cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        {/* 类型标签 */}
        <span className={`text-xs px-2 py-1 rounded-lg border font-medium flex-shrink-0 ${tc.color}`}>
          {tc.icon} {tc.label}
        </span>

        {/* 摘要 */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-gray-800 font-medium truncate">
            {item.type === 'content' && (item.title || item.topic || '创作内容')}
            {item.type === 'check' && (item.text?.slice(0, 40) || '检测内容') + (item.text && item.text.length > 40 ? '...' : '')}
            {item.type === 'rewrite' && '改写内容'}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-gray-400">{formatRelativeTime(item.created_at)}</span>
            {item.type === 'check' && item.risk_level && (
              <span className="text-xs">{riskConfig[item.risk_level].icon} {riskConfig[item.risk_level].label}</span>
            )}
            {item.type === 'check' && item.violations_count !== undefined && (
              <span className="text-xs text-gray-400">{item.violations_count} 处问题</span>
            )}
            {item.type === 'content' && item.content && (
              <span className="text-xs text-gray-400">约 {item.content.length} 字</span>
            )}
          </div>
        </div>

        {/* 展开箭头 */}
        <svg
          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform mt-0.5 ${expanded ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* 展开内容 */}
      {expanded && (
        <div className="border-t border-gray-50 p-3 space-y-3 bg-gray-50/50">
          {/* 一键创作：展示标题 + 正文 + 标签 */}
          {item.type === 'content' && (
            <>
              {item.title && (
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">标题</p>
                  <p className="text-sm text-gray-800 font-medium">{item.title}</p>
                </div>
              )}
              {item.content && (
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">正文</p>
                  <p className="text-xs text-gray-600 whitespace-pre-wrap leading-relaxed line-clamp-6">{item.content}</p>
                </div>
              )}
              {item.hashtags && item.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.hashtags.map((tag, i) => (
                    <span key={i} className="text-xs bg-rose-50 text-rose-400 border border-rose-100 px-1.5 py-0.5 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}

          {/* 检测：展示原文摘要 */}
          {item.type === 'check' && item.text && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">检测文案</p>
              <p className="text-xs text-gray-600 whitespace-pre-wrap leading-relaxed line-clamp-4">{item.text}</p>
            </div>
          )}

          {/* 改写：展示改写后内容 */}
          {item.type === 'rewrite' && item.rewritten && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">改写结果</p>
              <p className="text-xs text-gray-600 whitespace-pre-wrap leading-relaxed line-clamp-6">{item.rewritten}</p>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-800 border border-gray-200 hover:border-gray-300 px-2.5 py-1.5 rounded-lg transition-colors bg-white"
            >
              {copied ? (
                <><svg className="w-3 h-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>已复制</>
              ) : (
                <><svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>复制</>
              )}
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-500 border border-red-100 hover:border-red-200 px-2.5 py-1.5 rounded-lg transition-colors bg-white"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              删除
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HistoryPanel() {
  // 只在首次渲染时读取一次 localStorage（客户端安全）
  const [items, setItems] = useState<HistoryItem[]>(() => getHistory());
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleDelete = useCallback((id: string) => {
    removeHistoryItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const handleClearAll = useCallback(() => {
    clearHistory();
    setItems([]);
    setShowClearConfirm(false);
  }, []);

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4">📭</div>
        <p className="text-gray-500 font-medium">暂无历史记录</p>
        <p className="text-gray-400 text-sm mt-1">使用「一键创作」或「违禁词检测」后会自动保存</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 头部统计 */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          共 <span className="font-semibold text-gray-700">{items.length}</span> 条记录
          <span className="text-xs text-gray-400 ml-1">（最多保存 20 条）</span>
        </p>

        {showClearConfirm ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">确认清空？</span>
            <button onClick={handleClearAll} className="text-xs text-red-500 font-medium hover:text-red-600">确认</button>
            <button onClick={() => setShowClearConfirm(false)} className="text-xs text-gray-400 hover:text-gray-600">取消</button>
          </div>
        ) : (
          <button
            onClick={() => setShowClearConfirm(true)}
            className="text-xs text-gray-400 hover:text-red-400 transition-colors flex items-center gap-1"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            清空全部
          </button>
        )}
      </div>

      {/* 历史列表 */}
      <div className="space-y-2">
        {items.map((item) => (
          <HistoryCard key={item.id} item={item} onDelete={handleDelete} />
        ))}
      </div>

      <p className="text-xs text-center text-gray-300 pt-2">历史记录存储在本地，清除浏览器数据后会消失</p>
    </div>
  );
}
