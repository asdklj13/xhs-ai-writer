'use client';

import { useState, useCallback } from 'react';
import HighlightText from '@/components/HighlightText';
import { addHistory } from '@/lib/history';
import type { TitleOption, TitleResponse } from '@/app/api/title/route';
import type { ContentResponse } from '@/app/api/content/route';
import type { CheckResponse } from '@/app/api/check/route';
import type { RewriteResponse } from '@/app/api/rewrite/route';

const styleOptions = [
  { value: 'knowledge', label: '知识干货', emoji: '📚' },
  { value: 'story', label: '故事分享', emoji: '💬' },
  { value: 'product', label: '产品测评', emoji: '✨' },
  { value: 'lifestyle', label: '生活方式', emoji: '🌿' },
];

const lengthOptions = [
  { value: 'short', label: '短文', sub: '300字', emoji: '⚡' },
  { value: 'medium', label: '中文', sub: '500字', emoji: '📝' },
  { value: 'long', label: '长文', sub: '800字', emoji: '📖' },
];

interface ContentPanelProps {
  onUsageConsumed: () => void;
  onPaywallOpen: () => void;
  hasUsage: () => boolean;
}

// ── 步骤指示器 ──────────────────────────────────────────────
function StepBadge({
  step,
  label,
  active,
  done,
}: {
  step: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 ${active ? 'opacity-100' : done ? 'opacity-60' : 'opacity-30'}`}>
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors ${
          done
            ? 'bg-emerald-500 text-white'
            : active
            ? 'bg-rose-500 text-white'
            : 'bg-gray-200 text-gray-500'
        }`}
      >
        {done ? '✓' : step}
      </div>
      <span className={`text-sm font-semibold ${active ? 'text-gray-900' : 'text-gray-500'}`}>
        {label}
      </span>
    </div>
  );
}

// ── 主组件 ────────────────────────────────────────────────────
export default function ContentPanel({
  onUsageConsumed,
  onPaywallOpen,
  hasUsage,
}: ContentPanelProps) {
  // Step 1
  const [topic, setTopic] = useState('');
  const [style, setStyle] = useState('knowledge');
  const [keyPoints, setKeyPoints] = useState('');
  const [length, setLength] = useState('medium');

  // Step 2 - 标题
  const [isTitleLoading, setIsTitleLoading] = useState(false);
  const [titles, setTitles] = useState<TitleOption[]>([]);
  const [selectedTitleIndex, setSelectedTitleIndex] = useState<number | null>(null);

  // Step 3 - 正文 + 自动检测（合并）
  type GenStage = 'generating' | 'checking' | null;
  const [genStage, setGenStage] = useState<GenStage>(null);
  const [isRewriteLoading, setIsRewriteLoading] = useState(false);
  const [contentData, setContentData] = useState<ContentResponse['data'] | null>(null);
  const [editedContent, setEditedContent] = useState('');
  const [checkResult, setCheckResult] = useState<CheckResponse['data'] | null>(null);
  const [rewriteResult, setRewriteResult] = useState<RewriteResponse['data'] | null>(null);

  // 通用
  const [error, setError] = useState('');
  const [copiedFinal, setCopiedFinal] = useState(false);

  const selectedTitle = selectedTitleIndex !== null ? titles[selectedTitleIndex]?.title : '';
  const finalContent = rewriteResult?.rewritten || editedContent;
  const isGenerating = genStage !== null;

  // ── Step 2：生成标题 ──────────────────────────────────────
  const handleGenerateTitles = useCallback(async () => {
    if (!topic.trim()) { setError('请先输入笔记主题'); return; }
    if (!hasUsage()) { onPaywallOpen(); return; }

    setIsTitleLoading(true);
    setError('');
    setTitles([]);
    setSelectedTitleIndex(null);
    setContentData(null);
    setEditedContent('');
    setCheckResult(null);
    setRewriteResult(null);

    try {
      const res = await fetch('/api/title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, style }),
      });
      const data: TitleResponse = await res.json();
      if (!data.success) { setError(data.error || '标题生成失败'); return; }
      setTitles(data.data?.titles || []);
      onUsageConsumed();
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setIsTitleLoading(false);
    }
  }, [topic, style, hasUsage, onPaywallOpen, onUsageConsumed]);

  // ── Step 3：生成正文 + 自动检测违禁词 ────────────────────
  const handleGenerateContent = useCallback(async () => {
    if (selectedTitleIndex === null) { setError('请先选定一个标题'); return; }
    if (!hasUsage()) { onPaywallOpen(); return; }

    setGenStage('generating');
    setError('');
    setContentData(null);
    setEditedContent('');
    setCheckResult(null);
    setRewriteResult(null);

    try {
      // 第一步：生成正文
      const contentRes = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          title: selectedTitle,
          style,
          key_points: keyPoints,
          length,
        }),
      });
      const contentData: ContentResponse = await contentRes.json();
      if (!contentData.success) {
        setError(contentData.error || '正文生成失败');
        return;
      }

      const generatedContent = contentData.data!.content;
      setContentData(contentData.data!);
      setEditedContent(generatedContent);

      // 第二步：自动检测违禁词（不额外消耗次数）
      setGenStage('checking');
      const checkRes = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: generatedContent }),
      });
      const checkData: CheckResponse = await checkRes.json();
      if (checkData.success) {
        setCheckResult(checkData.data!);
      }

      // 整个流程只消耗一次
      onUsageConsumed();

      addHistory({
        type: 'content',
        topic,
        title: selectedTitle,
        content: generatedContent,
        hashtags: contentData.data!.hashtags,
      });
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setGenStage(null);
    }
  }, [
    selectedTitleIndex,
    selectedTitle,
    topic,
    style,
    keyPoints,
    length,
    hasUsage,
    onPaywallOpen,
    onUsageConsumed,
  ]);

  // ── 一键改写 ──────────────────────────────────────────────
  const handleRewrite = useCallback(async () => {
    if (!checkResult) return;
    if (!hasUsage()) { onPaywallOpen(); return; }

    setIsRewriteLoading(true);
    setError('');

    try {
      const res = await fetch('/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: editedContent, violations: checkResult.violations }),
      });
      const data: RewriteResponse = await res.json();
      if (!data.success) { setError(data.error || '改写失败'); return; }
      setRewriteResult(data.data!);
      setEditedContent(data.data!.rewritten);
      // 改写后清除旧检测结果，防止与新内容混淆
      setCheckResult(null);
      onUsageConsumed();
      addHistory({ type: 'rewrite', rewritten: data.data!.rewritten });
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setIsRewriteLoading(false);
    }
  }, [checkResult, editedContent, hasUsage, onPaywallOpen, onUsageConsumed]);

  // ── 复制完整笔记 ──────────────────────────────────────────
  const handleCopyFinal = useCallback(async () => {
    const hashtags = contentData?.hashtags.join(' ') || '';
    const full = `${selectedTitle}\n\n${finalContent}${hashtags ? '\n\n' + hashtags : ''}`;
    await navigator.clipboard.writeText(full);
    setCopiedFinal(true);
    setTimeout(() => setCopiedFinal(false), 1500);
  }, [selectedTitle, finalContent, contentData]);

  // ── 状态派生 ──────────────────────────────────────────────
  const step1Done = topic.trim().length > 0;
  const step2Done = selectedTitleIndex !== null;
  const step3Done = contentData !== null && genStage === null;

  // ── 渲染 ──────────────────────────────────────────────────
  return (
    <div className="space-y-0">

      {/* ── STEP 1：基本信息 ── */}
      <section className="pb-5">
        <StepBadge
          step={1}
          label="填写基本信息"
          active={!step1Done || titles.length === 0}
          done={step1Done && titles.length > 0}
        />

        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">笔记主题</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value.slice(0, 200))}
              placeholder="如：30岁职场女性护肤心得"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent placeholder-gray-400 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">内容类型</label>
            <div className="grid grid-cols-4 gap-1.5">
              {styleOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setStyle(opt.value)}
                  className={`flex flex-col items-center py-2 px-1 rounded-xl border-2 text-xs font-medium transition-all ${
                    style === opt.value
                      ? 'border-rose-400 bg-rose-50 text-rose-600'
                      : 'border-gray-200 bg-white text-gray-500 hover:border-rose-200'
                  }`}
                >
                  <span className="text-base mb-0.5">{opt.emoji}</span>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              核心要点{' '}
              <span className="text-gray-400 font-normal">（可选，最多 100 字）</span>
            </label>
            <textarea
              value={keyPoints}
              onChange={(e) => setKeyPoints(e.target.value.slice(0, 100))}
              placeholder="可以补充你想提到的具体内容，如：用了哪些产品、具体步骤、踩过的坑..."
              rows={2}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-300 focus:border-transparent placeholder-gray-400 resize-none transition-colors"
            />
            <p className="text-xs text-gray-400 text-right mt-0.5">{keyPoints.length} / 100</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">正文长度</label>
            <div className="grid grid-cols-3 gap-2">
              {lengthOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setLength(opt.value)}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-xs font-medium transition-all ${
                    length === opt.value
                      ? 'border-rose-400 bg-rose-50 text-rose-600'
                      : 'border-gray-200 bg-white text-gray-500 hover:border-rose-200'
                  }`}
                >
                  <span>{opt.emoji}</span>
                  <span>{opt.label}</span>
                  <span className="text-gray-400 font-normal">·{opt.sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="border-t border-gray-100 my-1" />

      {/* ── STEP 2：选标题 ── */}
      <section className="py-5">
        <StepBadge
          step={2}
          label="生成并选定标题"
          active={step1Done && !step2Done}
          done={step2Done}
        />

        <div className="mt-4 space-y-3">
          <button
            onClick={handleGenerateTitles}
            disabled={isTitleLoading || !topic.trim()}
            className="w-full py-2.5 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 disabled:from-gray-300 disabled:to-gray-300 text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-rose-100 disabled:shadow-none flex items-center justify-center gap-2"
          >
            {isTitleLoading ? (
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

          {titles.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-500">点击选定一条标题 →</p>
              {titles.map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedTitleIndex(i);
                    setContentData(null);
                    setEditedContent('');
                    setCheckResult(null);
                    setRewriteResult(null);
                  }}
                  className={`w-full text-left px-3 py-3 rounded-xl border-2 transition-all ${
                    selectedTitleIndex === i
                      ? 'border-rose-400 bg-rose-50'
                      : 'border-gray-200 bg-white hover:border-rose-200 hover:bg-rose-50/30'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 transition-colors ${
                        selectedTitleIndex === i ? 'border-rose-500 bg-rose-500' : 'border-gray-300'
                      }`}
                    >
                      {selectedTitleIndex === i && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium leading-snug ${
                          selectedTitleIndex === i ? 'text-rose-700' : 'text-gray-800'
                        }`}
                      >
                        {item.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">{item.formula}</span>
                        <span className="text-xs text-rose-400 bg-rose-50 px-1.5 py-0.5 rounded">{item.hook_type}</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="border-t border-gray-100 my-1" />

      {/* ── STEP 3：生成正文（含自动违禁词检测）── */}
      <section className="py-5">
        <StepBadge
          step={3}
          label="生成正文"
          active={step2Done && !step3Done}
          done={step3Done}
        />

        <div className="mt-4 space-y-3">
          <button
            onClick={handleGenerateContent}
            disabled={isGenerating || selectedTitleIndex === null}
            className="w-full py-2.5 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 disabled:from-gray-300 disabled:to-gray-300 text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-violet-100 disabled:shadow-none flex items-center justify-center gap-2"
          >
            {genStage === 'generating' ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                ✍️ AI 创作中...
              </>
            ) : genStage === 'checking' ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                🔍 检测违禁词...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                根据选定标题生成正文
              </>
            )}
          </button>

          {selectedTitleIndex === null && (
            <p className="text-xs text-gray-400 text-center">← 请先在 Step 2 选定一条标题</p>
          )}

          {/* ── 正文内容区 ── */}
          {contentData && (
            <div className="space-y-3">
              {/* 元信息 + 检测结果徽章 */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full">
                  约 {contentData.word_count} 字
                </span>
                {checkResult && (
                  <span
                    className={`text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1 ${
                      checkResult.risk_level === 'safe'
                        ? 'bg-emerald-50 text-emerald-600'
                        : checkResult.risk_level === 'warning'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-red-50 text-red-600'
                    }`}
                  >
                    {checkResult.risk_level === 'safe' ? '🟢 安全' : checkResult.risk_level === 'warning' ? '🟡 建议修改' : '🔴 存在风险'}
                  </span>
                )}
                <span className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded-full">可直接编辑</span>
              </div>

              {/* ── 可编辑正文 / 违禁词高亮 ── */}
              {checkResult && checkResult.violations.length > 0 ? (
                // 有违禁词：显示高亮预览（不可编辑），等待改写或手动修改
                <div className="border border-amber-200 rounded-xl p-3 bg-amber-50/30">
                  <p className="text-xs text-amber-600 mb-2 font-medium">⚠️ 以下词语已标出，可点击「一键改写」或手动修改后复制</p>
                  <HighlightText text={editedContent} violations={checkResult.violations} />
                </div>
              ) : (
                // 无违禁词 or 改写后：可编辑文本框
                <textarea
                  value={editedContent}
                  onChange={(e) => {
                    setEditedContent(e.target.value);
                    setCheckResult(null);
                    setRewriteResult(null);
                  }}
                  rows={12}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm leading-relaxed bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-transparent resize-none transition-colors"
                />
              )}

              {/* ── 违禁词详情 + 改写按钮 ── */}
              {checkResult && checkResult.violations.length > 0 && (
                <button
                  onClick={handleRewrite}
                  disabled={isRewriteLoading}
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:from-gray-300 disabled:to-gray-300 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2"
                >
                  {isRewriteLoading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      改写中...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      一键改写违规内容
                    </>
                  )}
                </button>
              )}

              {/* ── 改写完成提示 ── */}
              {rewriteResult && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-sm flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span className="text-emerald-700 font-medium">改写完成，正文已更新</span>
                  {rewriteResult.quality_score && (
                    <span className="ml-auto text-xs bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full">
                      质量 {rewriteResult.quality_score}/100
                    </span>
                  )}
                </div>
              )}

              {/* ── 话题标签 ── */}
              {contentData.hashtags.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-1.5">📌 推荐话题标签</p>
                  <div className="flex flex-wrap gap-1.5">
                    {contentData.hashtags.map((tag, i) => (
                      <span
                        key={i}
                        className="text-xs bg-rose-50 text-rose-500 border border-rose-100 px-2 py-1 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── 错误提示 ── */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </div>
      )}

      {/* ── 复制完整笔记 ── */}
      {contentData && selectedTitle && (
        <div className="border-t border-gray-100 pt-5">
          <button
            onClick={handleCopyFinal}
            className="w-full py-3.5 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-rose-100 text-sm flex items-center justify-center gap-2"
          >
            {copiedFinal ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                已复制完整笔记 ✓
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                复制完整笔记（标题 + 正文 + 标签）
              </>
            )}
          </button>
          <p className="text-xs text-center text-gray-400 mt-2">复制后直接去小红书粘贴发布 🌸</p>
        </div>
      )}
    </div>
  );
}
