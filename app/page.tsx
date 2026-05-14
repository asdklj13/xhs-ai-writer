'use client';

import { useState, useCallback } from 'react';
import ContentPanel from '@/components/ContentPanel';
import CheckPanel from '@/components/CheckPanel';
import HistoryPanel from '@/components/HistoryPanel';
import UsageCounter from '@/components/UsageCounter';
import PaywallModal from '@/components/PaywallModal';
import { hasRemainingUsage, recordUsage } from '@/lib/usage';

type Tab = 'create' | 'check' | 'history';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>('create');
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);

  const handleUsageConsumed = useCallback(() => {
    recordUsage();
    setUsageRefreshKey((k) => k + 1);
  }, []);

  const handlePaywallOpen = useCallback(() => {
    setIsPaywallOpen(true);
  }, []);

  // 激活码验证成功后刷新 VIP 状态
  const handleActivated = useCallback(() => {
    setUsageRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌸</span>
            <span className="font-bold text-gray-900 text-base">小红书 AI 写作助手</span>
            <span className="hidden sm:inline text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded font-medium">
              v1.1
            </span>
          </div>
          <UsageCounter
            onUpgradeClick={handlePaywallOpen}
            refreshTrigger={usageRefreshKey}
          />
        </div>
      </header>

      {/* Main */}
      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Hero */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-black text-gray-900 mb-2">
            从主题到成稿，一站搞定
          </h1>
          <p className="text-gray-500 text-sm">
            选标题 · 写正文 · 检违禁词 · 一键复制发布
          </p>
        </div>

        {/* Tab 切换 */}
        <div className="flex bg-gray-100 rounded-xl p-1 mb-5">
          <button
            onClick={() => setActiveTab('create')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'create' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            一键创作
            <span className="text-xs bg-rose-100 text-rose-500 px-1.5 py-0.5 rounded font-medium hidden sm:inline">推荐</span>
          </button>
          <button
            onClick={() => setActiveTab('check')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'check' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            检测
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'history' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            历史
          </button>
        </div>

        {/* 功能面板 */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          {activeTab === 'create' && (
            <ContentPanel
              onUsageConsumed={handleUsageConsumed}
              onPaywallOpen={handlePaywallOpen}
              hasUsage={hasRemainingUsage}
            />
          )}
          {activeTab === 'check' && (
            <CheckPanel
              onUsageConsumed={handleUsageConsumed}
              onPaywallOpen={handlePaywallOpen}
              hasUsage={hasRemainingUsage}
            />
          )}
          {activeTab === 'history' && <HistoryPanel />}
        </div>

        {/* 流程说明（仅创作 Tab 显示） */}
        {activeTab === 'create' && (
          <div className="mt-5 bg-white border border-gray-100 rounded-2xl p-4">
            <p className="text-xs font-semibold text-gray-500 mb-3">完整创作流程</p>
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {[
                { step: '①', label: '填主题' },
                { arrow: true },
                { step: '②', label: '选标题' },
                { arrow: true },
                { step: '③', label: '生正文' },
                { arrow: true },
                { step: '④', label: '检违禁词' },
                { arrow: true },
                { step: '⑤', label: '复制发布' },
              ].map((item, i) =>
                'arrow' in item ? (
                  <svg key={i} className="w-3 h-3 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                ) : (
                  <div key={i} className="flex items-center gap-1 flex-shrink-0">
                    <span className="text-rose-400 text-xs font-bold">{item.step}</span>
                    <span className="text-xs text-gray-600 whitespace-nowrap">{item.label}</span>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 mt-8 py-5">
        <div className="max-w-2xl mx-auto px-4 text-center space-y-2">
          <div className="flex items-center justify-center gap-4 text-sm">
            <button
              onClick={() => setIsPaywallOpen(true)}
              className="text-rose-500 hover:text-rose-600 font-medium flex items-center gap-1 transition-colors"
            >
              <span>☕</span> 支持作者，解锁无限次数
            </button>
          </div>
          <p className="text-xs text-gray-400">
            本工具仅供参考，不保证完全规避所有平台风险。内容创作者需自行判断合规性。
          </p>
          <p className="text-xs text-gray-300">
            © 2025 小红书AI写作助手 · Powered by AI
          </p>
        </div>
      </footer>

      {/* 付费弹窗 */}
      <PaywallModal
        isOpen={isPaywallOpen}
        onClose={() => setIsPaywallOpen(false)}
        onActivated={handleActivated}
      />
    </div>
  );
}
