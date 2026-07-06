'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { getRoleLabel } from '@/lib/role-labels';

interface NavItem {
  label: string;
  icon: string;
  href: string;
  roles?: string[]; // if specified, only these roles see this item
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: '📊', href: '/' },
  { label: '产品管理', icon: '📦', href: '/products' },
  { label: '销售分析', icon: '📈', href: '/analytics/sales' },
  { label: '广告分析', icon: '📣', href: '/analytics/advertising' },
  { label: '利润分析', icon: '💰', href: '/analytics/profit' },
  { label: '产品排行', icon: '🏆', href: '/analytics/products' },
  { label: '数据上传', icon: '📤', href: '/upload' },
  { label: 'AI 分析', icon: '🤖', href: '/ai' },
  { label: '用户管理', icon: '👥', href: '/admin', roles: ['super_admin', 'admin'] },
  { label: '系统设置', icon: '⚙️', href: '/admin/items', roles: ['super_admin', 'admin'] },
  { label: '回收箱', icon: '🗑', href: '/recycle' },
  { label: '操作日志', icon: '📋', href: '/logs', roles: ['super_admin'] },
];

interface SidebarProps {
  userRole?: string;
  userName?: string;
  regionScope?: string;
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ userRole, userName, regionScope, collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const visibleItems = NAV_ITEMS.filter(item => {
    if (!item.roles) return true;
    return userRole && item.roles.includes(userRole);
  });

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={cn(
          'fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-300',
          collapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'
        )}
        onClick={onToggle}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-all duration-300 ease-in-out shadow-xl lg:shadow-none',
          collapsed ? '-translate-x-full lg:translate-x-0 lg:w-[72px]' : 'translate-x-0 w-[260px]'
        )}
      >
        {/* Logo */}
        <div className="flex items-center h-16 px-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <button onClick={onToggle} className="shrink-0 w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center mr-3">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#FF9900" strokeWidth="1.8">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 01-8 0" />
            </svg>
          </button>
          {!collapsed && (
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-gray-900 dark:text-white truncate">新品上架SOP</h1>
              <p className="text-xs text-gray-400 truncate">亚马逊新品项目管理系统</p>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {visibleItems.map(item => {
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <button
                key={item.href}
                onClick={() => router.push(item.href)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-base font-semibold transition-all duration-150 group relative',
                  active
                    ? 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200'
                )}
                title={collapsed ? item.label : undefined}
              >
                <span className="text-lg shrink-0">{item.icon}</span>
                {!collapsed && (
                  <>
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span className="ml-auto text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded-full">{item.badge}</span>
                    )}
                  </>
                )}
                {active && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-orange-500 rounded-l-full lg:hidden" />
                )}
              </button>
            );
          })}
        </nav>

        {/* User footer */}
        {userName && (
          <div className="border-t border-gray-100 dark:border-gray-800 p-3 shrink-0">
            <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {userName.charAt(0).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">{userName}</p>
                  <p className="text-xs text-gray-400 capitalize">
                    {getRoleLabel(userRole || 'operator', regionScope)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
