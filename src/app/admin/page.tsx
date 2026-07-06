'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface UserItem { id: string; username: string; region: string; is_admin: boolean; role_id?: string; created_at: string; }
interface UserInfo { id: string; username: string; role: string; }

export default function AdminPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState<UserItem | null>(null);
  const [formData, setFormData] = useState({ username: '', password: '', region: 'na', isAdmin: false });
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchCurrentUser(); }, []);

  async function fetchCurrentUser() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.user && (data.user.role === 'super_admin' || data.user.role === 'admin')) {
          setCurrentUser(data.user);
          fetchUsers();
          return;
        }
      }
      router.push('/');
    } catch { router.push('/'); }
  }

  async function fetchUsers() {
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setAllUsers(data.users || []);
        setUsers(data.users || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  // Search filter — fuzzy match on username
  function handleSearch(value: string) {
    setSearch(value);
    if (!value.trim()) { setUsers(allUsers); return; }
    const q = value.toLowerCase();
    setUsers(allUsers.filter(u => u.username.toLowerCase().includes(q)));
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 2500); }

  function resetForm() {
    setFormData({ username: '', password: '', region: 'na', isAdmin: false });
    setEditUser(null); setError(''); setShowForm(false);
  }

  function startEdit(u: UserItem) {
    setEditUser(u);
    setFormData({ username: u.username, password: '', region: u.region, isAdmin: u.is_admin });
    setError(''); setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!formData.username || formData.username.length < 2) { setError('用户名至少2个字符'); return; }
    if (!editUser && !formData.password) { setError('请输入密码'); return; }
    if (formData.password && formData.password.length < 8) { setError('密码至少8位'); return; }

    try {
      const method = editUser ? 'PUT' : 'POST';
      // Map region to region_scope（管理员和运营统一）
      let region_scope = 'all';
      if (formData.region === 'na') region_scope = 'na';
      else if (formData.region === 'eu') region_scope = 'eu';
      else if (formData.region === 'jp') region_scope = 'jp';
      const body: Record<string, any> = { username: formData.username, region: formData.region, isAdmin: formData.isAdmin, region_scope };
      if (editUser) body.id = editUser.id;
      if (formData.password) body.password = formData.password;

      const res = await fetch('/api/admin/users', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.error) { setError(data.error); }
      else { showToast(editUser ? '用户已更新' : '用户已创建'); resetForm(); fetchUsers(); }
    } catch { setError('操作失败'); }
  }

  async function handleDelete(userId: string) {
    if (!confirm('确定要删除此用户吗？')) return;
    try {
      const res = await fetch(`/api/admin/users?id=${userId}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { showToast('用户已删除'); fetchUsers(); }
      else { showToast(data.error || '删除失败'); }
    } catch { showToast('删除失败'); }
  }

  function roleLabel(u: UserItem): string {
    if (u.is_admin) {
      if (u.region === 'na') return '北美管理员';
      if (u.region === 'eu') return '欧洲管理员';
      if (u.region === 'jp') return '日本管理员';
      return '超级管理员';
    }
    if (u.region === 'na') return '美国运营';
    if (u.region === 'eu') return '欧洲运营';
    if (u.region === 'jp') return '日本运营';
    return '运营';
  }

  if (loading) return <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center"><div className="w-10 h-10 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="bg-[#0f172a] text-white sticky top-0 z-50 shadow-lg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
            <div>
              <h1 className="text-lg font-bold">用户管理</h1>
              <p className="text-xs text-gray-500">{currentUser?.username} · {currentUser?.role === 'super_admin' ? '超级管理员' : '管理员'}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* Toolbar: search + create */}
        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input value={search} onChange={e => handleSearch(e.target.value)}
              placeholder="搜索用户名（模糊匹配）..." className="w-full pl-9 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-orange-400 transition-all shadow-sm" />
            {search && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">{users.length} 人</span>}
          </div>
          <button onClick={() => { resetForm(); setShowForm(!showForm); }}
            className="shrink-0 px-4 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-xl transition-all">
            {showForm ? '取消' : '+ 新建用户'}
          </button>
        </div>

        {/* Create/Edit Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-6 mb-5 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4">{editUser ? `编辑: ${editUser.username}` : '新建用户'}</h3>
            {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs">{error}</div>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">用户名 *</label>
                <input type="text" value={formData.username} onChange={e => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">{editUser ? '新密码（留空不修改）' : '密码 *'}</label>
                <input type="password" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-orange-400 transition-all" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">角色 *</label>
                <select value={formData.isAdmin ? (formData.region === 'na' ? 'na_admin' : formData.region === 'eu' ? 'eu_admin' : formData.region === 'jp' ? 'jp_admin' : 'super_admin') : (formData.region === 'na' ? 'na_operator' : formData.region === 'eu' ? 'eu_operator' : formData.region === 'jp' ? 'jp_operator' : 'operator')}
                  onChange={e => {
                    const v = e.target.value;
                    if (v === 'super_admin') setFormData({ ...formData, isAdmin: true, region: 'us' });
                    else if (v === 'na_admin') setFormData({ ...formData, isAdmin: true, region: 'na' });
                    else if (v === 'eu_admin') setFormData({ ...formData, isAdmin: true, region: 'eu' });
                    else if (v === 'jp_admin') setFormData({ ...formData, isAdmin: true, region: 'jp' });
                    else if (v === 'na_operator') setFormData({ ...formData, isAdmin: false, region: 'na' });
                    else if (v === 'eu_operator') setFormData({ ...formData, isAdmin: false, region: 'eu' });
                    else if (v === 'jp_operator') setFormData({ ...formData, isAdmin: false, region: 'jp' });
                    else setFormData({ ...formData, isAdmin: false, region: 'us' });
                  }}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium">
                  <option value="super_admin">👑 超级管理员（全部站点）</option>
                  <option value="na_admin">🌎 北美管理员（美国+加拿大）</option>
                  <option value="eu_admin">🌍 欧洲管理员（英德法意西）</option>
                  <option value="jp_admin">🗾 日本管理员</option>
                  <option value="na_operator">🌎 美国运营</option>
                  <option value="eu_operator">🌍 欧洲运营</option>
                  <option value="jp_operator">🗾 日本运营</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <span className="text-xs text-gray-400">{formData.isAdmin ? (formData.region === 'na' ? '仅可见北美数据' : formData.region === 'eu' ? '仅可见欧洲数据' : formData.region === 'jp' ? '仅可见日本数据' : '可见全部数据') : (formData.region === 'na' ? '仅可见美国站点，管理自有产品' : formData.region === 'eu' ? '仅可见欧洲站点，管理自有产品' : formData.region === 'jp' ? '仅可见日本站点，管理自有产品' : '可见全部数据，管理自有产品')}</span>
              </div>
            </div>
            <button type="submit" className="px-6 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold rounded-xl transition-all">
              {editUser ? '保存修改' : '创建用户'}
            </button>
          </form>
        )}

        {/* Users Table */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left px-4 sm:px-5 py-3 text-sm font-bold text-gray-400 uppercase tracking-wider">用户名</th>
                  <th className="text-left px-4 sm:px-5 py-3 text-sm font-bold text-gray-400 uppercase tracking-wider">区域</th>
                  <th className="text-left px-4 sm:px-5 py-3 text-sm font-bold text-gray-400 uppercase tracking-wider">角色</th>
                  <th className="text-left px-4 sm:px-5 py-3 text-sm font-bold text-gray-400 uppercase tracking-wider hidden sm:table-cell">创建时间</th>
                  <th className="text-right px-4 sm:px-5 py-3 text-sm font-bold text-gray-400 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition">
                    <td className="px-4 sm:px-5 py-3 font-semibold text-gray-800 text-sm">{u.username}</td>
                    <td className="px-4 sm:px-5 py-3">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${u.region === 'na' ? 'bg-red-50 text-red-500 border border-red-100' : 'bg-blue-50 text-blue-500 border border-blue-100'}`}>
                        {u.region === 'us' ? '🇺🇸美国' : '其他'}
                      </span>
                    </td>
                    <td className="px-4 sm:px-5 py-3">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${u.is_admin ? 'bg-orange-50 text-orange-600 border border-orange-100' : 'bg-gray-100 text-gray-500 border border-gray-200'}`}>
                        {roleLabel(u)}
                      </span>
                    </td>
                    <td className="px-4 sm:px-5 py-3 text-xs text-gray-400 hidden sm:table-cell">{new Date(u.created_at).toLocaleDateString('zh-CN')}</td>
                    <td className="px-4 sm:px-5 py-3 text-right">
                      <button onClick={() => startEdit(u)} className="text-xs text-blue-600 hover:text-blue-800 mr-3 font-medium transition">编辑</button>
                      <button onClick={() => handleDelete(u.id)} className="text-xs text-red-400 hover:text-red-600 font-medium transition">删除</button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-12 text-center text-gray-400 text-sm">{search ? '无匹配用户' : '暂无用户，创建第一个'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
