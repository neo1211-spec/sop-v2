import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function GET() {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      region: user.region,
      isAdmin: user.isAdmin,
      role: user.role,
      permissions: user.permissions,
      region_scope: (user as any).region_scope || 'all',
    },
  });
}
