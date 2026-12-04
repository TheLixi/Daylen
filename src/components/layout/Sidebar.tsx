import { motion } from 'motion/react';
import { NavLink, useLocation } from 'react-router-dom';
import { Command, PanelLeftClose, PanelLeftOpen, Plus, Search } from 'lucide-react';
import { useT } from '@/i18n';
import { useUI } from '@/store/useUI';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/cn';
import { isMac } from '@/lib/device';
import { Logo, LogoMark } from '@/brand/Logo';
import { ALL_NAV, sectionFor } from './nav';
import { Avatar } from '@/features/profile/Avatar';

export function Sidebar() {
  const collapsed = useUI((s) => s.sidebarCollapsed);
  const toggle = useUI((s) => s.toggleSidebar);
  const setPalette = useUI((s) => s.setPalette);
  const setQuick = useUI((s) => s.setQuickAdd);
  const { pathname } = useLocation();
  const section = sectionFor(pathname);
  const t = useT();
  const name = useStore((s) => s.settings.name);

  return (
    <motion.aside
      animate={{ width: collapsed ? 84 : 256 }}
      transition={{ type: 'spring', stiffness: 320, damping: 34 }}
      className="sticky top-0 z-40 hidden h-dvh shrink-0 flex-col border-r border-line/70 bg-card/40 px-3 py-5 backdrop-blur-xl lg:flex"
    >
      <div className={cn('flex items-center px-2', collapsed ? 'justify-center' : 'justify-between')}>
        {collapsed ? <LogoMark size={30} /> : <Logo size={30} />}
        {!collapsed && (
          <button onClick={toggle} aria-label={t('nav.collapse')} className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-fg">
            <PanelLeftClose size={18} />
          </button>
        )}
      </div>
      {collapsed && (
        <button onClick={toggle} aria-label={t('nav.expand')} className="mx-auto mt-4 rounded-lg p-1.5 text-muted hover:bg-surface hover:text-fg">
          <PanelLeftOpen size={18} />
        </button>
      )}

      <button
        onClick={() => setPalette(true)}
        className={cn(
          'mt-6 flex h-10 items-center gap-2.5 rounded-xl border border-line bg-surface/60 text-[13px] text-muted transition-colors hover:border-neon/40 hover:text-fg',
          collapsed ? 'justify-center px-0' : 'px-3',
        )}
        aria-label={t('nav.search')}
      >
        <Search size={16} />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">{t('common.search')}</span>
            <kbd className="flex items-center gap-0.5 rounded-md border border-line px-1.5 py-0.5 text-[10.5px]">
              {isMac() ? <Command size={10} /> : 'Ctrl'} K
            </kbd>
          </>
        )}
      </button>

      <nav className="mt-5 flex flex-1 flex-col gap-1" aria-label="Main">
        {ALL_NAV.map((item) => {
          const active = section === item.to;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed ? t(item.label) : undefined}
              className={cn(
                'group relative flex h-11 items-center gap-3 rounded-xl text-[14px] transition-colors',
                collapsed ? 'justify-center' : 'px-3',
                active ? 'text-fg' : 'text-muted hover:text-fg',
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                  className="absolute inset-0 rounded-xl border border-neon/20 bg-gradient-to-r from-neon/15 to-transparent"
                >
                  <span className="accent-bar absolute left-0 top-2.5 bottom-2.5" />
                </motion.span>
              )}
              <Icon size={19} strokeWidth={active ? 2.2 : 1.8} className={cn('relative shrink-0', active && 'text-neon')} />
              {!collapsed && <span className="relative truncate">{t(item.label)}</span>}
            </NavLink>
          );
        })}
      </nav>

      <button
        onClick={() => setQuick(true)}
        className={cn('btn-neon mb-4 flex h-11 items-center justify-center gap-2 rounded-xl text-[14px] font-medium', collapsed && 'mx-auto w-11')}
        aria-label={t('quick.title')}
      >
        <Plus size={18} />
        {!collapsed && t('quick.title')}
      </button>

      <NavLink
        to="/profile"
        className={cn(
          'flex items-center gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-line hover:bg-surface/60',
          section === '/profile' && 'border-line bg-surface/60',
          collapsed && 'justify-center',
        )}
      >
        <Avatar size={34} />
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-medium">{name || t('nav.profile')}</p>
            <p className="truncate text-[11px] text-muted">Lixi Development</p>
          </div>
        )}
      </NavLink>
    </motion.aside>
  );
}
