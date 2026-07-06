/** Role display names — safe for both server and client components */

const ADMIN_LABELS: Record<string, string> = {
  na: '北美管理员',
  eu: '欧洲管理员',
  jp: '日本管理员',
  au: '澳洲管理员',
};

const OPERATOR_LABELS: Record<string, string> = {
  na: '美国运营',
  eu: '欧洲运营',
  jp: '日本运营',
  au: '澳洲运营',
};

/** Get role display name */
export function getRoleLabel(role: string, regionScope?: string): string {
  if (role === 'super_admin') return '超级管理员';
  if (role === 'admin') {
    if (!regionScope || regionScope === 'all') return '管理员';
    return ADMIN_LABELS[regionScope] || '管理员';
  }
  // 区域运营
  if (regionScope && regionScope !== 'all') {
    return OPERATOR_LABELS[regionScope] || '运营';
  }
  return '运营';
}
