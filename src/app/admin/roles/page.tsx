'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Role { id: string; name: string; display_name: string; }
interface Permission { id: string; code: string; display_name: string; }

export default function RolesPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePerms, setRolePerms] = useState<Record<string, Set<string>>>({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const [rolesRes, permsRes, rpRes] = await Promise.all([
        fetch('/api/admin/roles'),
        fetch('/api/admin/permissions'),
        fetch('/api/admin/role-permissions'),
      ]);
      if (rolesRes.ok) setRoles((await rolesRes.json()).roles || []);
      if (permsRes.ok) setPermissions((await permsRes.json()).permissions || []);
      if (rpRes.ok) {
        const rp = (await rpRes.json()).role_permissions || [];
        const map: Record<string, Set<string>> = {};
        roles.forEach(r => { map[r.id] = new Set(); });
        rp.forEach((row: { role_id: string; permission_id: string }) => {
          if (map[row.role_id]) map[row.role_id].add(row.permission_id);
        });
        setRolePerms(map);
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  async function togglePerm(roleId: string, permId: string, hasIt: boolean) {
    try {
      const res = await fetch('/api/admin/role-permissions', {
        method: hasIt ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role_id: roleId, permission_id: permId }),
      });
      if (res.ok) {
        setRolePerms(prev => {
          const n = { ...prev }; n[roleId] = new Set(prev[roleId]);
          hasIt ? n[roleId].delete(permId) : n[roleId].add(permId); return n;
        });
        showMsg('已更新');
      }
    } catch { showMsg('操作失败'); }
  }

  function showMsg(m: string) { setToast(m); setTimeout(() => setToast(''), 2500); }

  if (loading) return <div className="min-h-screen bg-[#f8f9fc] flex items-center justify-center"><div className="w-10 h-10 rounded-full border-2 border-gray-200 border-t-gray-400 animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="bg-[#0f172a] text-white sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-white font-medium px-3 py-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm">🏠 首页</button>
          <h1 className="text-lg font-bold">角色权限管理</h1>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="overflow-x-auto">
          <table className="w-full bg-white rounded-2xl shadow-sm border border-gray-100">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase w-40">权限</th>
                {roles.map(r => <th key={r.id} className="text-center px-4 py-3 text-xs font-bold text-gray-700">{r.display_name}</th>)}
              </tr>
            </thead>
            <tbody>
              {permissions.map(p => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition">
                  <td className="px-4 py-2.5">
                    <p className="text-xs font-medium text-gray-700">{p.display_name}</p>
                    <p className="text-xs text-gray-400 font-mono">{p.code}</p>
                  </td>
                  {roles.map(r => (
                    <td key={r.id} className="text-center px-4 py-2.5">
                      <button onClick={() => togglePerm(r.id, p.id, rolePerms[r.id]?.has(p.id) || false)}
                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center mx-auto transition ${rolePerms[r.id]?.has(p.id) ? 'bg-orange-500 border-orange-500' : 'border-gray-300 hover:border-gray-400'}`}>
                        {rolePerms[r.id]?.has(p.id) && <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      {toast && <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-gray-900/90 backdrop-blur text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl z-50">{toast}</div>}
    </div>
  );
}
