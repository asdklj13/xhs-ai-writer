'use client';

import { useState, useCallback } from 'react';
import Image from 'next/image';
import { activateVip } from '@/lib/vip';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onActivated?: () => void;
}

const features = [
  '违禁词检测不限次',
  '正文 + 标题生成不限次',
  '一键改写不限次',
  '历史记录本地保存',
  '词库持续更新',
];

const steps = [
  { icon: '📱', text: '微信扫码，付款 ¥9.9' },
  { icon: '💬', text: '截图发给客服，备注「激活码」' },
  { icon: '🔑', text: '收到激活码后点右侧「我有激活码」' },
];

export default function PaywallModal({ isOpen, onClose, onActivated }: PaywallModalProps) {
  const [tab, setTab] = useState<'buy' | 'activate'>('buy');
  const [code, setCode] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [activateError, setActivateError] = useState('');
  const [activateSuccess, setActivateSuccess] = useState(false);

  const handleActivate = useCallback(async () => {
    if (!code.trim()) {
      setActivateError('请输入激活码');
      return;
    }

    setIsValidating(true);
    setActivateError('');

    try {
      const res = await fetch('/api/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();

      if (!data.success) {
        setActivateError(data.error || '激活失败，请重试');
        return;
      }

      activateVip(code.trim().toUpperCase(), data.data.expires_at, data.data.plan);
      setActivateSuccess(true);
      setTimeout(() => {
        onActivated?.();
        onClose();
        setActivateSuccess(false);
        setCode('');
        setTab('buy');
      }, 1800);
    } catch {
      setActivateError('网络错误，请检查连接后重试');
    } finally {
      setIsValidating(false);
    }
  }, [code, onActivated, onClose]);

  const handleClose = useCallback(() => {
    onClose();
    setActivateError('');
    setCode('');
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={handleClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm animate-in fade-in zoom-in duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 关闭按钮 */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-10 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Tab 切换 */}
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => setTab('buy')}
            className={`flex-1 py-3.5 text-sm font-semibold transition-colors ${
              tab === 'buy'
                ? 'text-rose-500 border-b-2 border-rose-500 bg-rose-50/50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            💳 微信扫码购买
          </button>
          <button
            onClick={() => setTab('activate')}
            className={`flex-1 py-3.5 text-sm font-semibold transition-colors ${
              tab === 'activate'
                ? 'text-rose-500 border-b-2 border-rose-500 bg-rose-50/50'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            🔑 我有激活码
          </button>
        </div>

        <div className="p-5">
          {/* ── 购买 Tab ── */}
          {tab === 'buy' && (
            <div className="space-y-4">
              {/* 价格 + 权益 */}
              <div className="flex items-start gap-3">
                <div className="bg-gradient-to-br from-rose-50 to-pink-50 border border-rose-100 rounded-xl px-4 py-3 text-center flex-shrink-0">
                  <div className="flex items-baseline justify-center gap-0.5">
                    <span className="text-gray-400 text-xs">¥</span>
                    <span className="text-3xl font-black text-rose-500">9.9</span>
                  </div>
                  <p className="text-rose-400 text-xs mt-0.5 whitespace-nowrap">30天无限次</p>
                </div>
                <ul className="space-y-1 pt-1">
                  {features.map((f) => (
                    <li key={f} className="flex items-center gap-1.5 text-xs text-gray-600">
                      <svg className="w-3 h-3 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* 微信收款码 */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative w-44 h-44 rounded-xl overflow-hidden border-2 border-gray-100 shadow-sm">
                  <Image
                    src="/erweima.jpg"
                    alt="微信收款码"
                    fill
                    sizes="176px"
                    className="object-cover"
                    priority
                  />
                </div>
                <p className="text-xs text-gray-400">微信扫码付款 ¥9.9</p>
              </div>

              {/* 步骤说明 */}
              <div className="bg-gray-50 rounded-xl p-3 space-y-2">
                {steps.map((s, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <span className="text-base">{s.icon}</span>
                    <span className="text-xs text-gray-600">{s.text}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setTab('activate')}
                className="w-full py-2.5 border-2 border-rose-200 text-rose-500 hover:bg-rose-50 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                🔑 已收到激活码，去激活
              </button>
            </div>
          )}

          {/* ── 激活码 Tab ── */}
          {tab === 'activate' && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-violet-100 to-purple-100 rounded-2xl mb-3">
                  <span className="text-2xl">🔑</span>
                </div>
                <h2 className="text-lg font-bold text-gray-900">输入激活码</h2>
                <p className="text-gray-400 text-xs mt-1">付款后联系客服获取激活码</p>
              </div>

              {activateSuccess ? (
                <div className="text-center py-6">
                  <div className="text-5xl mb-3">🎉</div>
                  <p className="text-emerald-600 font-bold text-lg">激活成功！</p>
                  <p className="text-gray-400 text-sm mt-1">已解锁 30 天无限使用</p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">
                      激活码格式：XXXX-XXXX-XXXX-XXXX
                    </label>
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value.toUpperCase());
                        setActivateError('');
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleActivate()}
                      placeholder="粘贴你的激活码"
                      maxLength={19}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-transparent bg-gray-50 focus:bg-white transition-colors"
                    />
                    {activateError && (
                      <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {activateError}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleActivate}
                    disabled={isValidating || !code.trim()}
                    className="w-full py-3 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 disabled:from-gray-300 disabled:to-gray-300 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    {isValidating ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        验证中...
                      </>
                    ) : (
                      '立即激活'
                    )}
                  </button>

                  <p className="text-xs text-gray-400 text-center">
                    还没有激活码？
                    <button
                      onClick={() => setTab('buy')}
                      className="text-rose-400 underline underline-offset-2 ml-1"
                    >
                      查看购买方式
                    </button>
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
