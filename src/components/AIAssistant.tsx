'use client';

import { useState, useRef, useEffect } from 'react';

interface Message { role: 'user' | 'assistant'; content: string; }
interface AIContext { productId?: string; productName?: string; pageType?: string; }

export default function AIAssistant({ context }: { context?: AIContext }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const pageCtx = context || {};

  const suggestions = pageCtx.productId
    ? ['当前产品进度如何？', '有哪些延迟或阻塞？', '下一步该做什么？', '发现什么问题需要处理？']
    : ['项目整体进度如何？', '有哪些产品存在延迟？', '哪个产品风险最高？', '团队负载情况如何？'];

  async function send(msg?: string) {
    const text = msg || input;
    if (!text.trim()) return;
    const userMsg: Message = { role: 'user', content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updated, context: pageCtx }),
      });
      const d = await res.json();
      setMessages([...updated, { role: 'assistant', content: d.reply || '请稍后重试' }]);
    } catch { setMessages([...updated, { role: 'assistant', content: '网络错误' }]); }
    finally { setLoading(false); }
  }

  return (
    <>
      {/* Float button */}
      {!open && (
        <button onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center text-2xl animate-bounce">
          🤖
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-6 right-6 z-40 w-80 sm:w-96 h-[500px] max-h-[80vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#0f172a] text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-lg">🤖</span>
              <div>
                <h3 className="text-sm font-bold">AI 运营助手</h3>
                <p className="text-xs text-gray-400">Amazon Expert</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-white text-lg">✕</button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm text-gray-400 mb-3">我可以帮你：</p>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {suggestions.map(s => (
                    <button key={s} onClick={() => send(s)}
                      className="text-sm px-2.5 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-full transition font-medium">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user' ? 'bg-[#0f172a] text-white rounded-br-md' : 'bg-gray-100 text-gray-800 rounded-bl-md'
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && <div className="text-gray-400 text-xs pl-1">AI 思考中...</div>}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form onSubmit={e => { e.preventDefault(); send(); }} className="p-3 border-t border-gray-100 flex gap-2 shrink-0">
            <input value={input} onChange={e => setInput(e.target.value)}
              placeholder="输入问题..." className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all" />
            <button type="submit" disabled={loading} className="px-3 py-2 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm rounded-xl transition-all disabled:opacity-50">发送</button>
          </form>
        </div>
      )}
    </>
  );
}
