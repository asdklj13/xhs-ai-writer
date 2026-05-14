'use client';

import { useState, useCallback } from 'react';
import HighlightText from '@/components/HighlightText';
import { addHistory } from '@/lib/history';
import type { CheckResponse } from '@/app/api/check/route';
import type { RewriteResponse } from '@/app/api/rewrite/route';

const MAX_CHARS = 2000;

const riskConfig = {
  safe: { label: '安全', icon: '🟢', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  warning: { label: '注意', icon: '🟡', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  danger: { label: '危险', icon: '🔴', className: 'bg-red-50 text-red-700 border-red-200' },
};

interface CheckPanelProps {
  onUsageConsumed: () => void;
  onPaywallOpen: () => void;
  hasUsage: () => boolean;
}

export default function CheckPanel({ onUsageConsumed, onPaywallOpen, hasUsage }: CheckPanelProps) {
  const [text, setText] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);
  const [checkResult, setCheckResult] = useState<CheckResponse['data'] | null>(null);
  const [rewriteResult, setRewriteResult] = useState<RewriteResponse['data'] | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCheck = useCallback(async () => {
    if (!text.trim()) {
      setError('请先输入要检测的文案');
      return;
    }
    if (!hasUsage()) {
      onPaywallOpen();
      return;
    }

    setIsChecking(true);
    setError('');
    setCheckResult(null);
    setRewriteResult(null);

    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data: CheckResponse = await res.json();

      if (!data.success) {
        setError(data.error || '检测失败，请重试');
        return;
      }

      setCheckResult(data.data!);
      onUsageConsumed();
      addHistory({
        type: 'check',
        text,
        violations_count: data.data!.violations.length,
        risk_level: data.data!.risk_level,
      });
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setIsChecking(false);
    }
  }, [text, hasUsage, onPaywallOpen, onUsageConsumed]);

  const handleRewrite = useCallback(async () => {
    if (!checkResult) return;
    if (!hasUsage()) {
      onPaywallOpen();
      return;
    }

    setIsRewriting(true);
    setError('');

    try {
      const res = await fetch('/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: checkResult.original,
          violations: checkResult.violations,
        }),
      });
      const data: RewriteResponse = await res.json();

      if (!data.success) {
        setError(data.error || '改写失败，请重试');
        return;
      }

      setRewriteResult(data.data!);
      onUsageConsumed();
      addHistory({ type: 'rewrite', rewritten: data.data!.rewritten });
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setIsRewriting(false);
    }
  }, [checkResult, hasUsage, onPaywallOpen, onUsageConsumed]);

  const handleCopy = useCallback(async (content: string) => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  const riskInfo = checkResult ? riskConfig[checkResult.risk_level] : null;

  return (
    <div className="space-y-4">
      {/* 输入区域 */}
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
          placeholder="粘贴你的小红书文案，开始检测违禁词..."
          className="w-full min-h-[160px] p-4 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent text-gray-800 placeholder-gray-400 text-sm leading-relaxed bg-gray-50 focus:bg-white transition-colors"
        />
        <span className={`absolute bottom-3 right-3 text-xs ${text.length > MAX_CHARS * 0.9 ? 'text-amber-500' : 'text-gray-400'}`}>
          {text.length} / {MAX_CHARS}
        </span>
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

      {/* 检测按钮 */}
      <button
        onClick={handleCheck}
        disabled={isChecking || !text.trim()}
        className="w-full py-3 px-4 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 disabled:from-gray-300 disabled:to-gray-300 text-white font-semibold rounded-xl transition-all shadow-md shadow-rose-100 disabled:shadow-none flex items-center justify-center gap-2"
      >
        {isChecking ? (
          <>
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            AI 分析中...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            一键检测违禁词
          </>
        )}
      </button>

      {/* 检测结果 */}
      {checkResult && (
        <div className="space-y-4 border-t border-gray-100 pt-4">
          {/* 风险等级 + 总结 */}
          <div className={`flex items-start gap-3 border rounded-xl p-4 ${riskInfo?.className}`}>
            <span className="text-xl">{riskInfo?.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-sm">风险等级：{riskInfo?.label}</span>
                <span className="text-xs opacity-70">
                  发现 {checkResult.violations.length} 处问题
                </span>
              </div>
              <p className="text-sm opacity-80">{checkResult.summary}</p>
              {checkResult.additional_suggestions && (
                <p className="text-xs opacity-60 mt-1">{checkResult.additional_suggestions}</p>
              )}
            </div>
          </div>

          {/* 违禁词列表 */}
          {checkResult.violations.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                违禁词明细
              </h3>
              <div className="space-y-2">
                {checkResult.violations.map((v, i) => (
                  <div key={i} className="bg-red-50 border border-red-100 rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-red-500 font-bold flex-shrink-0">✕</span>
                        <span className="font-medium text-red-700 text-sm">&ldquo;{v.word}&rdquo;</span>
                        <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded flex-shrink-0">
                          {v.category}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1.5 ml-6">{v.reason}</p>
                    <p className="text-xs text-emerald-600 mt-1 ml-6 font-medium">
                      💡 {v.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 原文高亮预览 */}
          {checkResult.violations.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                原文高亮预览
                <span className="text-xs text-gray-400 font-normal">（悬停查看建议）</span>
              </h3>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <HighlightText text={checkResult.original} violations={checkResult.violations} />
              </div>
            </div>
          )}

          {/* 一键改写按钮 */}
          {checkResult.violations.length > 0 && (
            <button
              onClick={handleRewrite}
              disabled={isRewriting}
              className="w-full py-3 px-4 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 disabled:from-gray-300 disabled:to-gray-300 text-white font-semibold rounded-xl transition-all shadow-md shadow-violet-100 disabled:shadow-none flex items-center justify-center gap-2"
            >
              {isRewriting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  AI 改写中...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  一键改写全文
                </>
              )}
            </button>
          )}

          {/* 改写结果 */}
          {rewriteResult && (
            <div className="space-y-3 border-t border-gray-100 pt-4">
              <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                <svg className="w-4 h-4 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                改写结果
                {rewriteResult.quality_score && (
                  <span className="ml-auto text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full">
                    质量评分 {rewriteResult.quality_score}/100
                  </span>
                )}
              </h3>

              {/* 改写后文案 */}
              <div className="bg-violet-50 border border-violet-100 rounded-xl p-4">
                <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap">{rewriteResult.rewritten}</p>
              </div>

              {/* 改动说明 */}
              {rewriteResult.changes.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-2">改动说明：</p>
                  <div className="space-y-1">
                    {rewriteResult.changes.map((c, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-1.5">
                        <span className="text-red-400 line-through">{c.original}</span>
                        <svg className="w-3 h-3 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                        <span className="text-emerald-600 font-medium">{c.replacement}</span>
                        <span className="text-gray-400 ml-auto">{c.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 复制按钮 */}
              <button
                onClick={() => handleCopy(rewriteResult.rewritten)}
                className="w-full py-2.5 px-4 border-2 border-violet-200 text-violet-600 hover:bg-violet-50 font-medium rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    已复制！
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    复制改写结果
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
