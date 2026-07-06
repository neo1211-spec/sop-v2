'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type ReportType = 'business' | 'advertising' | 'profit';

export default function UploadPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [reportType, setReportType] = useState<ReportType>('business');
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<any[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchUser(); }, []);

  async function fetchUser() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) { const d = await res.json(); if (d.user) { setUser(d.user); return; } }
      router.push('/login');
    } catch { router.push('/login'); }
  }

  function handleFile(f: File) {
    setFile(f);
    setErrors([]);
    setPreview([]);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && (f.name.endsWith('.xlsx') || f.name.endsWith('.xls') || f.name.endsWith('.csv'))) {
      handleFile(f);
    } else {
      setErrors(['请上传 .xlsx, .xls 或 .csv 格式的文件']);
    }
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setErrors([]);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`/api/upload/${reportType}`, { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok) {
        showMsg(`上传成功！导入了 ${data.imported || 0} 条记录`);
        setPreview(data.preview || []);
        if (data.errors?.length) setErrors(data.errors);
      } else {
        setErrors([data.error || '上传失败']);
      }
    } catch {
      setErrors(['网络错误，请重试']);
    } finally {
      setUploading(false);
    }
  }

  function showMsg(msg: string) { setToast(msg); setTimeout(() => setToast(''), 3000); }

  if (!user) return null;

  const reportLabels: Record<ReportType, { title: string; desc: string; icon: string }> = {
    business: { title: '业务报告', desc: '日期 · 销量 · 销售额 · Sessions · 转化率 · Buy Box', icon: '📊' },
    advertising: { title: '广告报告', desc: 'Spend · Sales · CPC · CTR · ACOS · ROAS · Orders', icon: '📣' },
    profit: { title: '利润表', desc: '产品成本 · 头程 · FBA费 · 广告费 · 退款 · 仓储费', icon: '💰' },
  };

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Sidebar userRole={user.role} userName={user.username} regionScope={user.region_scope} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[260px]'}`}>
        <Header userName={user.username} userRole={user.role} regionScope={user.region_scope} collapsed={sidebarCollapsed} onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <main className="p-4 lg:p-6 max-w-[1200px] mx-auto">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">📤 数据上传</h1>
            <p className="text-xs text-gray-400 mt-0.5">上传Excel/CSV文件，自动识别表头并入库</p>
          </div>

          {/* Report Type Selector */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            {(Object.entries(reportLabels) as [ReportType, any][]).map(([key, info]) => (
              <button key={key} onClick={() => setReportType(key)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  reportType === key
                    ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/30 shadow-sm'
                    : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700'
                }`}>
                <p className="text-2xl mb-1">{info.icon}</p>
                <p className="text-sm font-bold text-gray-900 dark:text-white">{info.title}</p>
                <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{info.desc}</p>
              </button>
            ))}
          </div>

          {/* Dropzone */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{reportLabels[reportType].title} — 上传文件</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${
                  dragOver
                    ? 'border-orange-400 bg-orange-50 dark:bg-orange-500/5'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-gray-50/50 dark:bg-gray-800/50'
                }`}
              >
                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} className="hidden" />
                <div className="text-5xl mb-4">📁</div>
                {file ? (
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{file.name}</p>
                    <p className="text-xs text-gray-400 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">拖拽文件到此处，或点击选择</p>
                    <p className="text-xs text-gray-400 mt-1">支持 .xlsx, .xls, .csv 格式</p>
                  </div>
                )}
              </div>

              {file && (
                <button onClick={handleUpload} disabled={uploading}
                  className="mt-4 w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2">
                  {uploading ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      解析上传中...
                    </>
                  ) : '🚀 上传并导入'}
                </button>
              )}
            </CardContent>
          </Card>

          {/* Errors */}
          {errors.length > 0 && (
            <Card className="mb-6 border-red-200 dark:border-red-500/20">
              <CardHeader><CardTitle className="text-red-600">⚠️ 警告</CardTitle></CardHeader>
              <CardContent>
                <ul className="text-xs text-red-500 space-y-1">
                  {errors.map((e, i) => <li key={i}>• {e}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Preview */}
          {preview.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>预览数据 ({preview.length} 条)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 dark:border-gray-800">
                        {Object.keys(preview[0] || {}).slice(0, 8).map(h => (
                          <th key={h} className="text-left py-2 font-semibold text-gray-400 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.slice(0, 20).map((row, i) => (
                        <tr key={i} className="border-b border-gray-50 dark:border-gray-800/50">
                          {Object.values(row).slice(0, 8).map((v: any, j) => (
                            <td key={j} className="py-2 text-gray-600 dark:text-gray-400">{String(v ?? '-')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>

      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
