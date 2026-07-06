'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface LogEntry {
  id: string;
  username: string;
  action_time: string;
  product_name: string;
  action_type: string;
  details: string;
}

export default function LogsPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterUser, setFilterUser] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 50;

  useEffect(() => { fetchLogs(); }, [page]);

  async function fetchLogs() {
    try {
      const params = new URLSearchParams();
      if (filterUser) params.set('user_id', filterUser);
      if (filterType) params.set('action_type', filterType);
      params.set('limit', String(pageSize));
      params.set('offset', String(page * pageSize));
      const res = await fetch(`/api/logs?${params}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      } else if (res.status === 403) {
        router.push('/');
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  const actionLabel = (t: string) => {
    switch (t) {
      case 'status_change': return '状态变更';
      case 'product_create': return '创建产品';
      case 'product_update': return '更新产品';
      case 'product_delete': return '删除产品';
      case 'note_add': return '添加备注';
      default: return t || '其他';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-6xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
            <h1 className="text-lg font-bold">操作日志</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Filters */}
        <div className="flex gap-3 mb-5">
          <select value={filterType} onChange={e => { setFilterType(e.target.value); setPage(0); }}
            className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm">
            <option value="">全部类型</option>
            <option value="status_change">状态变更</option>
            <option value="product_create">创建产品</option>
            <option value="product_update">更新产品</option>
            <option value="product_delete">删除产品</option>
            <option value="note_add">添加备注</option>
          </select>
          <button onClick={fetchLogs} className="text-sm text-blue-600 hover:text-blue-800">刷新</button>
          <span className="text-sm text-gray-400 ml-auto">第 {page * pageSize + 1}-{page * pageSize + logs.length} 条</span>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="text-sm px-3 py-1 border border-gray-200 rounded-lg disabled:opacity-30 hover:bg-gray-50 transition">← 上一页</button>
          <button onClick={() => setPage(p => p + 1)} disabled={logs.length < pageSize} className="text-sm px-3 py-1 border border-gray-200 rounded-lg disabled:opacity-30 hover:bg-gray-50 transition">下一页 →</button>
        </div>

        {loading ? (
          <div className="text-center text-gray-400 py-12">加载中...</div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">时间</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">操作人</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">产品</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">类型</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">详情</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                      <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">{new Date(log.action_time).toLocaleString('zh-CN')}</td>
                      <td className="px-4 py-2.5 text-sm font-medium text-gray-700">{log.username || '-'}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-600">{log.product_name || '-'}</td>
                      <td className="px-4 py-2.5 text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium">{actionLabel(log.action_type)}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 max-w-xs truncate" title={log.details}>{log.details || '-'}</td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">暂无日志记录</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
