'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/AppLayout';
import { 
  Users, Search, Plus, Edit2, Trash2, Shield, Mail, Phone,
  Building, Loader2, AlertCircle, CheckCircle, X, Eye, EyeOff, Key
} from 'lucide-react';

interface Konto {
  id: string;
  email: string;
  rola: string;
  statusKonta: string;
  uzytkownik?: {
    id: string;
    imie: string;
    nazwisko: string;
    telefon?: string;
    stanowisko?: string;
    kolor: string;
  };
  createdAt: string;
  lastLogin?: string;
}

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrator', color: 'bg-red-100 text-red-700' },
  { value: 'manager', label: 'Manager', color: 'bg-purple-100 text-purple-700' },
  { value: 'audytor', label: 'Audytor', color: 'bg-blue-100 text-blue-700' },
  { value: 'pracownik', label: 'Pracownik', color: 'bg-green-100 text-green-700' },
  { value: 'klient', label: 'Klient', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'gosc', label: 'Gość', color: 'bg-gray-100 text-gray-700' },
];

const STATUS_OPTIONS = [
  { value: 'aktywne', label: 'Aktywne', color: 'bg-green-100 text-green-700' },
  { value: 'nieaktywne', label: 'Nieaktywne', color: 'bg-gray-100 text-gray-700' },
  { value: 'zablokowane', label: 'Zablokowane', color: 'bg-red-100 text-red-700' },
];

export default function ZarzadzanieUzytkownikamiPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [konta, setKonta] = useState<Konto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKonto, setEditingKonto] = useState<Konto | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    haslo: '',
    rola: 'pracownik',
    imie: '',
    nazwisko: '',
    telefon: '',
    stanowisko: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/logowanie');
    } else if (session?.user?.rola !== 'admin' && session?.user?.rola !== 'manager') {
      router.push('/');
    }
  }, [status, session, router]);

  useEffect(() => {
    loadKonta();
  }, []);

  const loadKonta = async () => {
    try {
      const res = await fetch('/api/konta');
      if (res.ok) {
        const data = await res.json();
        setKonta(data.konta || data);
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (konto?: Konto) => {
    if (konto) {
      setEditingKonto(konto);
      setFormData({
        email: konto.email,
        haslo: '',
        rola: konto.rola,
        imie: konto.uzytkownik?.imie || '',
        nazwisko: konto.uzytkownik?.nazwisko || '',
        telefon: konto.uzytkownik?.telefon || '',
        stanowisko: konto.uzytkownik?.stanowisko || '',
      });
    } else {
      setEditingKonto(null);
      setFormData({
        email: '',
        haslo: '',
        rola: 'pracownik',
        imie: '',
        nazwisko: '',
        telefon: '',
        stanowisko: '',
      });
    }
    setMessage(null);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const url = editingKonto ? `/api/konta/${editingKonto.id}` : '/api/konta';
      const method = editingKonto ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Błąd zapisywania');
      }

      setMessage({ type: 'success', text: editingKonto ? 'Konto zaktualizowane' : 'Konto utworzone' });
      loadKonta();
      setTimeout(() => setIsModalOpen(false), 1500);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Wystąpił błąd' 
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (konto: Konto) => {
    if (!confirm(`Czy na pewno chcesz usunąć konto ${konto.email}?`)) return;

    try {
      const res = await fetch(`/api/konta/${konto.id}`, { method: 'DELETE' });
      if (res.ok) {
        loadKonta();
      }
    } catch (error) {
      console.error('Error deleting account:', error);
    }
  };

  const handleToggleStatus = async (konto: Konto) => {
    const newStatus = konto.statusKonta === 'aktywne' ? 'zablokowane' : 'aktywne';
    
    try {
      const res = await fetch(`/api/konta/${konto.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statusKonta: newStatus }),
      });
      if (res.ok) {
        loadKonta();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
    }
  };

  const filteredKonta = konta.filter(k => {
    const matchesSearch = !searchQuery || 
      k.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      k.uzytkownik?.imie?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      k.uzytkownik?.nazwisko?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = !filterRole || k.rola === filterRole;
    const matchesStatus = !filterStatus || k.statusKonta === filterStatus;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const getRoleConfig = (role: string) => ROLE_OPTIONS.find(r => r.value === role) || ROLE_OPTIONS[5];
  const getStatusConfig = (status: string) => STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[1];

  if (status === 'loading' || loading) {
    return (
      <AppLayout title="Zarządzanie użytkownikami">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Zarządzanie użytkownikami">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Użytkownicy systemu</h2>
              <p className="text-sm text-gray-500">{konta.length} kont w systemie</p>
            </div>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            Dodaj użytkownika
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj po email, imieniu lub nazwisku..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Wszystkie role</option>
              {ROLE_OPTIONS.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Wszystkie statusy</option>
              {STATUS_OPTIONS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Użytkownik</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Email</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Rola</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Stanowisko</th>
                  <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredKonta.map((konto) => {
                  const roleConfig = getRoleConfig(konto.rola);
                  const statusConfig = getStatusConfig(konto.statusKonta);
                  const initials = konto.uzytkownik
                    ? `${konto.uzytkownik.imie[0]}${konto.uzytkownik.nazwisko[0]}`.toUpperCase()
                    : konto.email[0].toUpperCase();
                  
                  return (
                    <tr key={konto.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                            style={{ backgroundColor: konto.uzytkownik?.kolor || '#6b7280' }}
                          >
                            {initials}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">
                              {konto.uzytkownik 
                                ? `${konto.uzytkownik.imie} ${konto.uzytkownik.nazwisko}`
                                : 'Brak danych'
                              }
                            </p>
                            {konto.uzytkownik?.telefon && (
                              <p className="text-sm text-gray-500">{konto.uzytkownik.telefon}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{konto.email}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${roleConfig.color}`}>
                          {roleConfig.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${statusConfig.color}`}>
                          {statusConfig.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {konto.uzytkownik?.stanowisko || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenModal(konto)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edytuj"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(konto)}
                            className={`p-2 rounded-lg transition-colors ${
                              konto.statusKonta === 'aktywne'
                                ? 'text-gray-400 hover:text-orange-600 hover:bg-orange-50'
                                : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                            }`}
                            title={konto.statusKonta === 'aktywne' ? 'Zablokuj' : 'Aktywuj'}
                          >
                            <Shield className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(konto)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Usuń"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredKonta.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Brak użytkowników spełniających kryteria</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingKonto ? 'Edytuj użytkownika' : 'Nowy użytkownik'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {message && (
                <div className={`p-4 rounded-lg flex items-center gap-3 ${
                  message.type === 'success' 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-red-50 border border-red-200'
                }`}>
                  {message.type === 'success' 
                    ? <CheckCircle className="w-5 h-5 text-green-600" />
                    : <AlertCircle className="w-5 h-5 text-red-600" />
                  }
                  <span className={message.type === 'success' ? 'text-green-700' : 'text-red-700'}>
                    {message.text}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Imię</label>
                  <input
                    type="text"
                    value={formData.imie}
                    onChange={(e) => setFormData({ ...formData, imie: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nazwisko</label>
                  <input
                    type="text"
                    value={formData.nazwisko}
                    onChange={(e) => setFormData({ ...formData, nazwisko: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                    disabled={!!editingKonto}
                  />
                </div>
              </div>

              {!editingKonto && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Hasło</label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.haslo}
                      onChange={(e) => setFormData({ ...formData, haslo: e.target.value })}
                      className="w-full pl-10 pr-12 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required={!editingKonto}
                      placeholder="Min. 8 znaków"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Rola</label>
                <select
                  value={formData.rola}
                  onChange={(e) => setFormData({ ...formData, rola: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {ROLE_OPTIONS.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Telefon</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="tel"
                    value={formData.telefon}
                    onChange={(e) => setFormData({ ...formData, telefon: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="+49 123 456 789"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Stanowisko</label>
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.stanowisko}
                    onChange={(e) => setFormData({ ...formData, stanowisko: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="np. Audytor, Technik"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Anuluj
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-lg transition-colors"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Zapisywanie...
                  </>
                ) : (
                  'Zapisz'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
