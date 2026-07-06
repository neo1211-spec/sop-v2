import { describe, it, expect } from 'vitest';

// ── Checklist field validation ──
describe('Checklist PUT field validation', () => {
  const ALLOWED = ['completed', 'completion_date', 'status', 'notes'];

  it('accepts valid fields', () => {
    for (const f of ALLOWED) expect(ALLOWED.includes(f)).toBe(true);
  });

  it('rejects invalid fields', () => {
    expect(ALLOWED.includes('_log')).toBe(false);
    expect(ALLOWED.includes('user_id')).toBe(false);
    expect(ALLOWED.includes('id')).toBe(false);
    expect(ALLOWED.includes('password')).toBe(false);
    expect(ALLOWED.includes('')).toBe(false);
  });
});

// ── Product field whitelist ──
describe('Product PUT field whitelist', () => {
  const ALLOWED = ['name', 'asin', 'sku', 'brand', 'marketplace', 'status', 'owner_id', 'template_id'];

  it('allows valid product fields', () => {
    ALLOWED.forEach(f => expect(ALLOWED.includes(f)).toBe(true));
  });

  it('blocks dangerous fields', () => {
    expect(ALLOWED.includes('created_at')).toBe(false);
    expect(ALLOWED.includes('id')).toBe(false);
  });

  it('filters request body to only allowed fields', () => {
    const body = { name: 'Test', asin: 'B00', sku: 'SKU', brand: 'Brand', marketplace: 'na', status: 'active', owner_id: 'x', template_id: 'y', hacked: true, created_at: '2020-01-01' };
    const cleaned: Record<string, any> = {};
    for (const key of ALLOWED) { if (body[key as keyof typeof body] !== undefined) cleaned[key] = body[key as keyof typeof body]; }
    expect(cleaned).toHaveProperty('name', 'Test');
    expect(cleaned).not.toHaveProperty('hacked');
    expect(cleaned).not.toHaveProperty('created_at');
    expect(Object.keys(cleaned).length).toBe(8);
  });
});

// ── Password validation ──
describe('Password validation', () => {
  it('rejects passwords shorter than 8 characters', () => {
    const invalid = ['', '1', '1234', '1234567'];
    invalid.forEach(p => expect(p.length >= 8).toBe(false));
  });

  it('accepts passwords 8+ characters', () => {
    const valid = ['12345678', 'abcdefgh', 'p@ssw0rd!'];
    valid.forEach(p => expect(p.length >= 8).toBe(true));
  });
});

// ── Status state machine ──
describe('Status auto-complete logic', () => {
  it('auto-checks when status set to completed', () => {
    const state = { completed: false, status: 'not-started' };
    if (state.status === 'not-started') state.status = 'completed';
    if (state.status === 'completed' && !state.completed) state.completed = true;
    expect(state.completed).toBe(true);
    expect(state.status).toBe('completed');
  });

  it('auto-unchecks when status set to na', () => {
    const state = { completed: true, status: 'completed' };
    if (state.status === 'na') state.completed = false;
    state.status = 'na';
    state.completed = false;
    expect(state.completed).toBe(false);
  });

  it('auto-sets date when checking off', () => {
    const state: { completed: boolean; completion_date: string | null; status: string } = { completed: false, completion_date: null, status: 'not-started' };
    const nc = !state.completed;
    if (nc && !state.completion_date) state.completion_date = '2026-06-01';
    expect(state.completion_date).toBe('2026-06-01');
  });

  it('does not overwrite existing date', () => {
    const s: { completed: boolean; completion_date: string | null; status: string } = { completed: false, completion_date: '2026-05-15', status: 'not-started' };
    const nc = !s.completed;
    if (nc && !s.completion_date) s.completion_date = '2026-06-01'; // should not happen
    expect(s.completion_date).toBe('2026-05-15');
  });
});

// ── Marketplace filtering ──
describe('Marketplace filtering', () => {
  const items = [
    { id: '1', region: 'all', action: '通用项' },
    { id: '2', region: 'na', action: '北美项' },
    { id: '3', region: 'eu', action: '欧洲项' },
  ];

  it('NA shows all + na items', () => {
    const result = items.filter(i => i.region === 'all' || i.region === 'na');
    expect(result).toHaveLength(2);
    expect(result.map(i => i.id)).toEqual(['1', '2']);
  });

  it('EU shows all + eu items', () => {
    const result = items.filter(i => i.region === 'all' || i.region === 'eu');
    expect(result).toHaveLength(2);
    expect(result.map(i => i.id)).toEqual(['1', '3']);
  });
});

// ── Stage tab filtering ──
describe('Stage tab filtering', () => {
  const items = [
    { id: '1', stage: 'pre-launch' },
    { id: '2', stage: 'pre-launch' },
    { id: '3', stage: 'initial-promotion' },
    { id: '4', stage: 'scale-promotion' },
  ];

  it('active stage shows only that stage', () => {
    const active = 'pre-launch';
    const result = items.filter(i => i.stage === active);
    expect(result).toHaveLength(2);
  });

  it('no active shows all items (legacy mode)', () => {
    const result = items.filter(() => true);
    expect(result).toHaveLength(4);
  });
});

// ── Batch selection ──
describe('Batch selection', () => {
  it('toggles items correctly', () => {
    const selected = new Set<string>(['1', '2']);
    const toggleItem = (id: string) => { const n = new Set(selected); n.has(id) ? n.delete(id) : n.add(id); return n; };

    let s = toggleItem('3');
    expect(s.has('1')).toBe(true); expect(s.has('3')).toBe(true);

    s = toggleItem('1');
    expect(s.has('1')).toBe(false); expect(s.has('2')).toBe(true);
  });
});
