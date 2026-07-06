'use client';

import { useRouter } from 'next/navigation';
import { ThemeToggle } from './theme-toggle';
import { getRoleLabel } from '@/lib/role-labels';

interface HeaderProps {
  userName?: string;
  userRole?: string;
  regionScope?: string;
  onMenuClick: () => void;
  collapsed: boolean;
}

export function Header({ userName, userRole, regionScope, onMenuClick, collapsed }: HeaderProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  const roleLabel = getRoleLabel(userRole || 'operator', regionScope);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 flex items-center justify-between px-4 lg:px-6">
      {/* Left section */}
      <div className="flex items-center gap-3">
        {/* Mobile menu toggle */}
        <button
          onClick={onMenuClick}
          className="lg:hidden w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-600 dark:text-gray-400">
            {collapsed ? (
              <>
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            ) : (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            )}
          </svg>
        </button>

        {/* Desktop sidebar toggle */}
        <button
          onClick={onMenuClick}
          className="hidden lg:flex w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-700 items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-500">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Breadcrumb / page title */}
        <div className="hidden sm:block">
          <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
            {userName ? `欢迎回来，${userName}` : 'Amazon Analytics'}
          </h2>
          {userRole && (
            <p className="text-xs text-gray-400">{roleLabel}</p>
          )}
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2">
        <ThemeToggle />

        {/* User menu */}
        <div className="relative group">
          <button className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-sm font-bold">
              {userName?.charAt(0).toUpperCase() || '?'}
            </div>
            <span className="hidden sm:block text-xs font-medium text-gray-700 dark:text-gray-300">{userName}</span>
          </button>

          {/* Dropdown */}
          <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
            <div className="p-2">
              <div className="px-3 py-2 border-b border-gray-50 dark:border-gray-700 mb-1">
                <p className="text-xs font-semibold text-gray-900 dark:text-white">{userName}</p>
                <p className="text-xs text-gray-400">{roleLabel}</p>
              </div>
              <button
                onClick={() => router.push('/login')}
                className="w-full text-left px-3 py-2 text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                修改密码
              </button>
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
              >
                退出登录
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
