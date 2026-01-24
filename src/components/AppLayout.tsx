'use client';

import { useState, useEffect } from 'react';
import { Calendar, Users, Settings, FolderOpen, ClipboardCheck, FileText, Menu, X, FileText as LogsIcon, Shield, LayoutDashboard, Beaker } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { UserSettings } from '@/components/UserSettings';
import { WorkersModule } from '@/components/WorkersModule';
import { UserDropdown } from '@/components/UserDropdown';
import { MessagingSystem } from '@/components/messaging';

interface AppLayoutProps {
  children: React.ReactNode;
  title: string;
}

export function AppLayout({ children, title }: AppLayoutProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isWorkersOpen, setIsWorkersOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => setIsMounted(true), []);

  if (!isMounted) return null;

  const isAdmin = session?.user?.rola === 'admin' || session?.user?.rola === 'manager';

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/', label: 'Grafik Główny', icon: Calendar },
    { href: '/grafik', label: 'Mój Grafik', icon: Calendar },
    { href: '/projekty', label: 'Projekty', icon: FolderOpen },
    { href: '/dokumenty', label: 'Dokumenty', icon: FileText },
    { href: '/audyty', label: 'Audyty', icon: ClipboardCheck },
    { href: '/przyczepnosc', label: 'Przyczepność', icon: Beaker },
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900">
      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg"
      >
        {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Sidebar */}
      <aside className={`
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
        fixed md:static inset-y-0 left-0 z-40
        w-56 bg-slate-900 text-white flex flex-col
        transition-transform duration-200 ease-in-out
      `}>
        <div className="p-5">
          <h1 className="text-xl font-bold tracking-tight">📅 Kappaplanung</h1>
          <p className="text-xs text-slate-400 mt-1">Planowanie zasobów</p>
        </div>

        <nav className="flex-1 px-3 space-y-1 mt-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`
                w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors
                ${isActive(item.href)
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }
              `}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          ))}

          <div className="!mt-4 pt-4 border-t border-slate-700">
            <button
              onClick={() => {
                setIsWorkersOpen(true);
                setIsMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Users className="w-5 h-5" />
              <span>Pracownicy</span>
            </button>
          </div>

          {/* Admin Section */}
          {isAdmin && (
            <div className="!mt-4 pt-4 border-t border-slate-700">
              <p className="px-4 py-1 text-xs font-semibold text-slate-500 uppercase">Administracja</p>
              <Link
                href="/admin/uzytkownicy"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`
                  w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors
                  ${isActive('/admin/uzytkownicy')
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <Shield className="w-5 h-5" />
                <span>Użytkownicy</span>
              </Link>
              <Link
                href="/logi"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`
                  w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors
                  ${isActive('/logi')
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <LogsIcon className="w-5 h-5" />
                <span>Logi systemowe</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button
            onClick={() => {
              setIsSettingsOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 px-4 py-2 text-slate-400 hover:text-white rounded-lg transition-colors"
          >
            <Settings className="w-5 h-5" />
            <span>Ustawienia</span>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar */}
        <header className="h-14 border-b border-gray-200 bg-white flex items-center justify-between px-6">
          <h2 className="text-lg font-semibold text-slate-800 ml-10 md:ml-0">{title}</h2>
          <div className="flex items-center gap-4">
            <UserDropdown />
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            {children}
          </div>
        </div>
      </main>

      {/* Modale */}
      <UserSettings isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <WorkersModule isOpen={isWorkersOpen} onClose={() => setIsWorkersOpen(false)} />
      
      {/* System wiadomości */}
      <MessagingSystem />
    </div>
  );
}
