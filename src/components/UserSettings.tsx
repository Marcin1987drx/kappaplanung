'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store-db';
import { X, Trash2, Plus, User as UserIcon } from 'lucide-react';

interface UserSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const PASTEL_COLORS = [
  'bg-blue-500',
  'bg-green-500',
  'bg-yellow-500',
  'bg-red-500',
  'bg-purple-500',
  'bg-pink-500',
  'bg-indigo-500',
  'bg-teal-500',
  'bg-orange-500',
];

export function UserSettings({ isOpen, onClose }: UserSettingsProps) {
  const { uzytkownicy, dodajUzytkownika, usunUzytkownika } = useStore();
  const [noweImie, setNoweImie] = useState('');
  const [wybranyKolor, setWybranyKolor] = useState(PASTEL_COLORS[0]);

  if (!isOpen) return null;

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (noweImie.trim()) {
      dodajUzytkownika({ imie: noweImie, kolor: wybranyKolor });
      setNoweImie('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <h2 className="text-xl font-bold">Zarządzanie Zespołem</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          
          {/* Formularz dodawania */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Dodaj nowego pracownika</h3>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <input
                  type="text"
                  placeholder="Imię i nazwisko"
                  value={noweImie}
                  onChange={(e) => setNoweImie(e.target.value)}
                  className="w-full px-4 py-2 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="text-xs text-gray-500 mb-2 block">Wybierz kolor identyfikatora:</label>
                <div className="flex gap-2 flex-wrap">
                  {PASTEL_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setWybranyKolor(color)}
                      className={`w-8 h-8 rounded-full ${color} ${wybranyKolor === color ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-70 hover:opacity-100'} transition-all`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!noweImie.trim()}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                Dodaj Pracownika
              </button>
            </form>
          </div>

          {/* Lista pracowników */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Aktualny Zespół ({uzytkownicy.length})</h3>
            
            {uzytkownicy.length === 0 ? (
              <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-200 rounded-lg">
                <UsersIconWrapper className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Brak pracowników. Dodaj kogoś!</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                {uzytkownicy.map((u) => (
                  <div key={u.id} className="flex items-center justify-between p-3 bg-white border border-gray-100 shadow-sm rounded-lg hover:border-gray-300 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full ${u.kolor} flex items-center justify-center text-white font-bold shadow-sm`}>
                        {u.imie.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-gray-700">{u.imie}</span>
                    </div>
                    <button
                      onClick={() => usunUzytkownika(u.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
                      title="Usuń pracownika"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

// Wrapper to avoid Lucide naming conflict in rendering if needed, 
// though here I renamed the import. Just usage example.
const UsersIconWrapper = ({ className }: { className?: string }) => (
  <UserIcon className={className} />
);
