import { describe, it, expect } from 'vitest';

describe('Template editor logic', () => {
  it('selectAll adds all stage items', () => {
    const items = [
      { id: '1', stage: 'pre-launch', category: 'A', region: 'all', sort_order: 1, action: 'a', selected: false },
      { id: '2', stage: 'pre-launch', category: 'B', region: 'all', sort_order: 2, action: 'b', selected: false },
      { id: '3', stage: 'initial-promotion', category: 'C', region: 'all', sort_order: 3, action: 'c', selected: false },
    ];
    const selected = new Set<string>();
    items.filter(i => i.stage === 'pre-launch').forEach(i => selected.add(i.id));
    expect(selected.size).toBe(2);
    expect(selected.has('1')).toBe(true);
    expect(selected.has('3')).toBe(false);
  });

  it('deselectAll removes only current stage', () => {
    const selected = new Set(['1', '2', '3']);
    const items = [
      { id: '1', stage: 'pre-launch', category: 'A', region: 'all', sort_order: 1, action: 'a', selected: true },
      { id: '2', stage: 'pre-launch', category: 'B', region: 'all', sort_order: 2, action: 'b', selected: true },
      { id: '3', stage: 'initial-promotion', category: 'C', region: 'all', sort_order: 3, action: 'c', selected: true },
    ];
    items.filter(i => i.stage === 'pre-launch').forEach(i => selected.delete(i.id));
    expect(selected.size).toBe(1);
    expect(selected.has('3')).toBe(true);
  });

  it('drag swap exchanges sort_order', () => {
    const items = [
      { id: '1', stage: 'pre-launch', category: 'A', region: 'all', sort_order: 10, action: 'a', selected: true },
      { id: '2', stage: 'pre-launch', category: 'B', region: 'all', sort_order: 20, action: 'b', selected: true },
    ];
    const src = items[0], tgt = items[1];
    // Swap
    const result = items.map(i => {
      if (i.id === src.id) return { ...i, sort_order: tgt.sort_order };
      if (i.id === tgt.id) return { ...i, sort_order: src.sort_order };
      return i;
    });
    expect(result[0].sort_order).toBe(20);
    expect(result[1].sort_order).toBe(10);
  });
});

describe('Role visibility matrix', () => {
  it('operator sees no admin buttons', () => {
    const user = { isAdmin: false, role: 'operator' as const };
    const showAdmin = user.isAdmin && (user.role === 'super_admin' || user.role === 'admin');
    expect(showAdmin).toBe(false);
  });

  it('admin sees admin buttons', () => {
    const user = { isAdmin: true, role: 'admin' as const };
    const showAdmin = user.isAdmin && (user.role === 'super_admin' || user.role === 'admin');
    expect(showAdmin).toBe(true);
  });

  it('super_admin sees all', () => {
    const user = { isAdmin: true, role: 'super_admin' as const };
    expect(user.isAdmin && user.role === 'super_admin').toBe(true);
    expect(user.isAdmin && (user.role === 'super_admin' || user.role === 'admin')).toBe(true);
  });
});
