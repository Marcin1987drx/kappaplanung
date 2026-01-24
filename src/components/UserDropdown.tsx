'use client';

import { useState, useRef, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  User, LogOut, Key, Settings, Shield, ChevronDown,
  Camera, Bell, FileText
} from 'lucide-react';
import Image from 'next/image';

export function UserDropdown() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (status === 'loading') {
    return (
      <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse" />
    );
  }

  if (!session) {
    return (
      <button
        onClick={() => router.push('/auth/logowanie')}
        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
      >
        <User className="w-4 h-4" />
        Zaloguj się
      </button>
    );
  }

  const user = session.user;
  const fullName = user?.imie ? `${user.imie} ${user.nazwisko || ''}`.trim() : user?.email;
  const initials = fullName
    ? fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.[0].toUpperCase() || 'U';

  const getRoleBadge = (rola?: string) => {
    const roleConfig: Record<string, { label: string; color: string }> = {
      admin: { label: 'Admin', color: 'bg-red-100 text-red-700' },
      manager: { label: 'Manager', color: 'bg-purple-100 text-purple-700' },
      pracownik: { label: 'Pracownik', color: 'bg-green-100 text-green-700' },
    };
    const config = roleConfig[rola || 'pracownik'] || roleConfig.pracownik;
    return (
      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${config.color}`}>
        {config.label}
      </span>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
      >
        {(user as any)?.image ? (
          <Image
            src={(user as any).image}
            alt={fullName || 'User'}
            width={36}
            height={36}
            className="rounded-full"
          />
        ) : (
          <div 
            className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm"
            style={{ backgroundColor: '#3b82f6' }}
          >
            {initials}
          </div>
        )}
        <div className="hidden md:flex flex-col items-start">
          <span className="text-sm font-medium text-gray-900 max-w-[120px] truncate">
            {fullName || user?.email}
          </span>
          {getRoleBadge(user?.rola)}
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
          {/* User Info Header */}
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div 
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
                  style={{ backgroundColor: '#3b82f6' }}
                >
                  {initials}
                </div>
                <button 
                  className="absolute -bottom-1 -right-1 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center hover:bg-gray-50"
                  title="Zmień zdjęcie"
                >
                  <Camera className="w-3 h-3 text-gray-500" />
                </button>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{fullName || 'Użytkownik'}</p>
                <p className="text-sm text-gray-500 truncate">{user?.email}</p>
                <div className="mt-1">{getRoleBadge(user?.rola)}</div>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            <button
              onClick={() => {
                setIsOpen(false);
                router.push('/profil');
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <User className="w-4 h-4 text-gray-400" />
              <span>Mój profil</span>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                router.push('/profil/haslo');
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Key className="w-4 h-4 text-gray-400" />
              <span>Zmień hasło</span>
            </button>

            <button
              onClick={() => {
                setIsOpen(false);
                router.push('/profil/powiadomienia');
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Bell className="w-4 h-4 text-gray-400" />
              <span>Powiadomienia</span>
            </button>
          </div>

          {/* Admin Section */}
          {(user?.rola === 'admin' || user?.rola === 'manager') && (
            <>
              <div className="border-t border-gray-100 my-2" />
              <div className="py-1">
                <p className="px-4 py-1 text-xs font-semibold text-gray-400 uppercase">Administracja</p>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/admin/uzytkownicy');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Shield className="w-4 h-4 text-gray-400" />
                  <span>Zarządzanie użytkownikami</span>
                </button>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/logi');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <FileText className="w-4 h-4 text-gray-400" />
                  <span>Logi systemowe</span>
                </button>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/admin/ustawienia');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings className="w-4 h-4 text-gray-400" />
                  <span>Ustawienia systemu</span>
                </button>
              </div>
            </>
          )}

          {/* Logout */}
          <div className="border-t border-gray-100 my-2" />
          <div className="py-1">
            <button
              onClick={() => signOut({ callbackUrl: '/auth/logowanie' })}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Wyloguj się</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
