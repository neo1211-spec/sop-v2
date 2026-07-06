import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback');
const COOKIE = 'checklist-auth';

// Region group → marketplace sites
const REGION_SITES: Record<string, string[]> = {
  all: ['us','ca','uk','de','fr','it','es','jp','au'],
  na: ['us','ca'],
  eu: ['uk','de','fr','it','es'],
  jp: ['jp'],
  au: ['au'],
};

export interface UserPayload {
  id: string; username: string; region: string; isAdmin: boolean;
  role: 'super_admin' | 'admin' | 'operator'; permissions: string[];
  region_scope: string;
}

// ── JWT ──
export async function createToken(payload: UserPayload): Promise<string> {
  return new SignJWT({ ...payload }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('7d').sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<UserPayload | null> {
  try { const { payload } = await jwtVerify(token, JWT_SECRET); return payload as unknown as UserPayload; } catch { return null; }
}

// ── Session ──
export async function getSession(): Promise<UserPayload | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/' });
}
export async function clearSessionCookie(): Promise<void> { (await cookies()).delete(COOKIE); }
export function getTokenFromRequest(request: NextRequest): string | undefined { return request.cookies.get(COOKIE)?.value; }

// ── Region helpers ──
/** Get the list of marketplace sites a user can access */
export function getUserSites(user: UserPayload): string[] {
  if (user.role === 'super_admin') return REGION_SITES.all;
  if (!user.region_scope || user.region_scope === 'all') return REGION_SITES.all;
  return REGION_SITES[user.region_scope] || REGION_SITES.all;
}

/** Build a Supabase `.in()` filter array for product marketplace filtering */
export function getRegionFilter(user: UserPayload): string[] {
  return getUserSites(user);
}

// ── Unified Auth Guards ──
export type AuthResult = { user: UserPayload };

/** Require logged-in user. Returns 401 JSON if not. */
export async function requireAuth(): Promise<AuthResult | NextResponse> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return { user };
}

/** Require admin (or super_admin). Returns 403 if not. */
export async function requireAdmin(): Promise<AuthResult | NextResponse> {
  const result = await requireAuth();
  if (result instanceof NextResponse) return result;
  if (result.user.role !== 'super_admin' && result.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return result;
}

/** Require super_admin. Returns 403 if not. */
export async function requireSuperAdmin(): Promise<AuthResult | NextResponse> {
  const result = await requireAuth();
  if (result instanceof NextResponse) return result;
  if (result.user.role !== 'super_admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return result;
}

/** Shortcut: unwrap auth result or return the error response */
export async function guard<T>(result: AuthResult | NextResponse, fn: (user: UserPayload) => Promise<T>): Promise<T | NextResponse> {
  if (result instanceof NextResponse) return result;
  return fn(result.user);
}

// ── RBAC helpers ──
export function hasPermission(user: UserPayload | null, permission: string): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return user.permissions?.includes(permission) || false;
}

export { getRoleLabel } from '@/lib/role-labels';
