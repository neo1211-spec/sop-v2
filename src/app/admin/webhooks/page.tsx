'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function WebhooksPage() {
  const router = useRouter();
  const [slackUrl, setSlackUrl] = useState('');
  const [dtUrl, setDtUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/webhooks?key=slack_webhook_url'),
      fetch('/api/admin/webhooks?key=dingtalk_webhook_url'),
    ]).then(async ([sr, dr]) => {
      if (sr.ok) setSlackUrl((await sr.json()).url || '');
      if (dr.ok) setDtUrl((await dr.json()).url || '');
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function saveWebhook(key: string, url: string) {
    try {
      await fetch('/api/admin/webhooks', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, url }) });
      setSaved(key); setTimeout(() => setSaved(''), 2000);
    } catch { alert('保存失败'); }
  }

  async function testWebhook(url: string, isDingTalk: boolean) {
    if (!url) return;
    const body = isDingTalk
      ? { msgtype: 'markdown', markdown: { title: '测试通知', text: '## ✅ Webhook 测试成功！\n\n如果你看到这条消息，说明钉钉通知配置正确。' } }
      : { text: '✅ Webhook 测试成功！如果你看到这条消息，说明通知配置正确。' };
    try {
      await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      alert('已发送，请检查');
    } catch { alert('发送失败，检查 URL'); }
  }

  if (loading) return <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center"><div className="w-10 h-10 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="bg-[#0f172a] text-white sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
          <h1 className="text-lg font-bold">通知设置</h1>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* DingTalk */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-bold text-gray-900 mb-1">📱 钉钉通知</h2>
          <p className="text-xs text-gray-400 mb-4">检查项状态变更时自动发送到钉钉群。主管可通知负责人未完成部分。</p>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">钉钉 Webhook URL</label>
          <div className="flex gap-2">
            <input value={dtUrl} onChange={e => setDtUrl(e.target.value)}
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all font-mono"
              placeholder="https://oapi.dingtalk.com/robot/send?access_token=..." />
            <button onClick={() => saveWebhook('dingtalk_webhook_url', dtUrl)} className="px-4 py-2.5 bg-[#1677ff] hover:bg-[#0958d9] text-white text-sm font-semibold rounded-xl transition-all">{saved === 'dingtalk_webhook_url' ? '✓ 已保存' : '保存'}</button>
            <button onClick={() => testWebhook(dtUrl, true)} className="px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-all">测试</button>
          </div>
          <p className="text-xs text-gray-400 mt-2">获取：钉钉群 → 群设置 → 智能群助手 → 添加机器人 → 自定义 → 复制 Webhook URL</p>
        </div>

        {/* Slack */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-bold text-gray-900 mb-1">🔔 Slack 通知</h2>
          <p className="text-xs text-gray-400 mb-4">兼容 Discord / 飞书 / 企业微信 / Zapier</p>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Slack Webhook URL</label>
          <div className="flex gap-2">
            <input value={slackUrl} onChange={e => setSlackUrl(e.target.value)}
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all font-mono"
              placeholder="https://hooks.slack.com/services/..." />
            <button onClick={() => saveWebhook('slack_webhook_url', slackUrl)} className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-all">{saved === 'slack_webhook_url' ? '✓ 已保存' : '保存'}</button>
            <button onClick={() => testWebhook(slackUrl, false)} className="px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-all">测试</button>
          </div>
        </div>
      </main>
    </div>
  );
}
