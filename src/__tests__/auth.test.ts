import { describe, it, expect } from 'vitest';
import { hasPermission } from '@/lib/auth';

describe('RBAC', () => {
  const superAdmin = { id: '1', username: 'sa', region: 'na' as const, isAdmin: true, role: 'super_admin' as const, permissions: [] };
  const admin = { id: '2', username: 'a', region: 'eu' as const, isAdmin: true, role: 'admin' as const, permissions: ['view_all_products', 'edit_all_products'] };
  const operator = { id: '3', username: 'op', region: 'na' as const, isAdmin: false, role: 'operator' as const, permissions: [] };

  it('super_admin has all permissions', () => {
    expect(hasPermission(superAdmin, 'manage_system')).toBe(true);
    expect(hasPermission(superAdmin, 'anything')).toBe(true);
  });

  it('admin has only granted permissions', () => {
    expect(hasPermission(admin, 'view_all_products')).toBe(true);
    expect(hasPermission(admin, 'edit_all_products')).toBe(true);
    expect(hasPermission(admin, 'manage_users')).toBe(false);
  });

  it('operator has no permissions', () => {
    expect(hasPermission(operator, 'view_all_products')).toBe(false);
    expect(hasPermission(operator, 'edit_all_products')).toBe(false);
  });

  it('null user has no permissions', () => {
    expect(hasPermission(null, 'anything')).toBe(false);
  });
});

describe('Progress calculation', () => {
  const items = [
    { id: '1', stage: 'pre-launch', module: 'listing', category: 'A', region: 'all', sort_order: 1, action: 'a', tooltip: '' },
    { id: '2', stage: 'pre-launch', module: 'listing', category: 'B', region: 'all', sort_order: 2, action: 'b', tooltip: '' },
    { id: '3', stage: 'pre-launch', module: 'listing', category: 'C', region: 'all', sort_order: 3, action: 'c', tooltip: '' },
  ];

  it('calculates 0% when nothing completed', () => {
    const state: Record<string, any> = { '1': { completed: false, status: 'not-started' }, '2': { completed: false, status: 'not-started' }, '3': { completed: false, status: 'not-started' } };
    let c = 0, t = 0;
    items.forEach(i => { const s = state[i.id]; if (s?.status === 'na') return; t++; if (s?.completed) c++; });
    expect(c).toBe(0); expect(t).toBe(3);
  });

  it('excludes N/A items from total', () => {
    const state: Record<string, any> = { '1': { completed: true, status: 'completed' }, '2': { completed: false, status: 'na' }, '3': { completed: false, status: 'not-started' } };
    let c = 0, t = 0;
    items.forEach(i => { const s = state[i.id]; if (s?.status === 'na') return; t++; if (s?.completed) c++; });
    expect(c).toBe(1); expect(t).toBe(2);
  });

  it('calculates 100% correctly', () => {
    const state: Record<string, any> = { '1': { completed: true, status: 'completed' }, '2': { completed: true, status: 'completed' }, '3': { completed: true, status: 'completed' } };
    let c = 0, t = 0;
    items.forEach(i => { const s = state[i.id]; if (s?.status === 'na') return; t++; if (s?.completed) c++; });
    expect(c).toBe(3); expect(t).toBe(3);
  });
});
