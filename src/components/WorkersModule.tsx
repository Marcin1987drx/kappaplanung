'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store-db';
import { Uzytkownik, Kwalifikacja, StatusPracownika } from '@/types';
import {
  Users, Plus, Search, Edit2, Trash2, X, Save, Mail, Phone, Briefcase,
  Calendar, Award, AlertTriangle, CheckCircle, XCircle, FileText,
  ChevronDown, ChevronUp, Star, Clock, BarChart3, Filter
} from 'lucide-react';

// Predefiniowane kolory dla avatarów
const AVATAR_COLORS = [
  'bg-blue-500', 'bg-red-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500',
  'bg-pink-500', 'bg-indigo-500', 'bg-teal-500', 'bg-orange-500', 'bg-cyan-500'
];

const STATUS_CONFIG: Record<StatusPracownika, { label: string; color: string; icon: React.ReactNode }> = {
  aktywny: { label: 'Aktywny', color: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-4 h-4" /> },
  nieaktywny: { label: 'Nieaktywny', color: 'bg-gray-100 text-gray-700', icon: <XCircle className="w-4 h-4" /> },
  l4: { label: 'L4 (Zwolnienie)', color: 'bg-red-100 text-red-700', icon: <AlertTriangle className="w-4 h-4" /> },
  urlop_dlugookresowy: { label: 'Urlop długoterminowy', color: 'bg-yellow-100 text-yellow-700', icon: <Calendar className="w-4 h-4" /> }
};

// Generuj ID
const generateId = () => Math.random().toString(36).substr(2, 9);

interface WorkersModuleProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WorkersModule({ isOpen, onClose }: WorkersModuleProps) {
  const { uzytkownicy, przypisania, projekty, dodajUzytkownika, usunUzytkownika, edytujUzytkownika } = useStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusPracownika | 'all'>('all');
  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [expandedStats, setExpandedStats] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState<Partial<Uzytkownik>>({
    imie: '',
    nazwisko: '',
    email: '',
    telefon: '',
    stanowisko: '',
    kolor: AVATAR_COLORS[0],
    status: 'aktywny',
    kwalifikacje: [],
    notatki: ''
  });

  // New qualification form
  const [newQualification, setNewQualification] = useState('');
  const [newQualLevel, setNewQualLevel] = useState<number>(3);
  const [newQualExpiry, setNewQualExpiry] = useState('');

  // Statistics date range
  const [statsYear, setStatsYear] = useState<number>(new Date().getFullYear());
  const [statsKwFrom, setStatsKwFrom] = useState<number>(1);
  const [statsKwTo, setStatsKwTo] = useState<number>(52);

  // Filter workers
  const filteredWorkers = useMemo(() => {
    return uzytkownicy.filter(u => {
      const matchesSearch = 
        u.imie.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.nazwisko?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (u.email?.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (u.stanowisko?.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesStatus = statusFilter === 'all' || (u.status || 'aktywny') === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [uzytkownicy, searchTerm, statusFilter]);

  // Get week number
  const getWeekNumber = (date: Date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  };

  const currentYear = new Date().getFullYear();
  const currentWeek = getWeekNumber(new Date());

  // Calculate worker stats (based on selected year and KW range)
  const getWorkerStats = (userId: string) => {
    const userAssignments = przypisania.filter(a => a.uzytkownikId === userId);
    
    // Filter by selected year and KW range
    const rangeAssignments = userAssignments.filter(a => 
      a.rok === statsYear && a.tydzien >= statsKwFrom && a.tydzien <= statsKwTo
    );
    
    // Count unique shifts (kw+zmiana combination) - not raw assignment count
    const getUniqueShifts = (assignments: typeof userAssignments) => {
      const uniqueKeys = new Set<string>();
      assignments.forEach(a => {
        const zmiana = a.zmiana || 1;
        uniqueKeys.add(`${a.rok}-${a.tydzien}-${zmiana}`);
      });
      return uniqueKeys.size;
    };
    
    const thisWeekAssignments = userAssignments.filter(a => a.rok === currentYear && a.tydzien === currentWeek);
    const thisWeek = getUniqueShifts(thisWeekAssignments);
    
    const last4WeeksAssignments = userAssignments.filter(a => {
      let weekDiff = (currentYear - a.rok) * 52 + (currentWeek - a.tydzien);
      return weekDiff >= 0 && weekDiff < 4;
    });
    const thisMonth = getUniqueShifts(last4WeeksAssignments);
    
    const total = getUniqueShifts(rangeAssignments);
    
    // Unique projects (from selected range)
    const uniqueProjects = new Set(rangeAssignments.map(a => a.projektId));
    
    return { thisWeek, thisMonth, total, uniqueProjects: uniqueProjects.size };
  };

  // Get detailed stats for charts (based on selected year and KW range)
  const getDetailedStats = (userId: string) => {
    const userAssignments = przypisania.filter(a => a.uzytkownikId === userId);
    
    // Filter by selected year and KW range
    const rangeAssignments = userAssignments.filter(a => 
      a.rok === statsYear && a.tydzien >= statsKwFrom && a.tydzien <= statsKwTo
    );
    
    // Helper to get unique shifts (kw+rok+zmiana combination)
    const getUniqueShifts = (assignments: typeof userAssignments) => {
      const uniqueKeys = new Set<string>();
      assignments.forEach(a => {
        const zmiana = a.zmiana || 1;
        uniqueKeys.add(`${a.rok}-${a.tydzien}-${zmiana}`);
      });
      return uniqueKeys.size;
    };
    
    // Weekly data for selected range
    const weeklyData: { kw: number; rok: number; count: number; minutes: number; audyt: number; przyczepnosc: number }[] = [];
    for (let weekNum = statsKwFrom; weekNum <= statsKwTo; weekNum++) {
      const weekAssignments = userAssignments.filter(a => a.rok === statsYear && a.tydzien === weekNum);
      
      // Calculate minutes from projects
      let totalMinutes = 0;
      weekAssignments.forEach(a => {
        const projekt = projekty.find(p => p.id === a.projektId);
        if (projekt?.czasPrzewidywany) {
          totalMinutes += projekt.czasPrzewidywany;
        }
      });
      
      // Count unique shifts in this week (not total assignments)
      const uniqueShiftsInWeek = getUniqueShifts(weekAssignments);
      
      // Count unique audyt/przyczepnosc shifts (not assignments)
      const audytShifts = new Set(weekAssignments.filter(a => a.typZadania === 'audyt').map(a => a.zmiana || 1));
      const przyczepnoscShifts = new Set(weekAssignments.filter(a => a.typZadania === 'przyczepnosc').map(a => a.zmiana || 1));
      
      weeklyData.push({
        kw: weekNum,
        rok: statsYear,
        count: uniqueShiftsInWeek, // Unique shifts, not total assignments
        minutes: totalMinutes,
        audyt: audytShifts.size,
        przyczepnosc: przyczepnoscShifts.size
      });
    }
    
    // Shift distribution - count unique (kw, rok) combinations per shift type (from selected range)
    const zmiana1Set = new Set<string>();
    const zmiana2Set = new Set<string>();
    const zmiana3Set = new Set<string>();
    
    rangeAssignments.forEach(a => {
      const key = `${a.rok}-${a.tydzien}`;
      const zmiana = a.zmiana || 1;
      if (zmiana === 1) zmiana1Set.add(key);
      else if (zmiana === 2) zmiana2Set.add(key);
      else if (zmiana === 3) zmiana3Set.add(key);
    });
    
    const shiftDistribution = {
      zmiana1: zmiana1Set.size,
      zmiana2: zmiana2Set.size,
      zmiana3: zmiana3Set.size
    };
    
    // Top projects (from selected range)
    const projectCounts: Record<string, number> = {};
    rangeAssignments.forEach(a => {
      projectCounts[a.projektId] = (projectCounts[a.projektId] || 0) + 1;
    });
    const topProjects = Object.entries(projectCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([projektId, count]) => ({
        projekt: projekty.find(p => p.id === projektId),
        count
      }));
    
    // Total minutes (from selected range)
    let totalMinutes = 0;
    rangeAssignments.forEach(a => {
      const projekt = projekty.find(p => p.id === a.projektId);
      if (projekt?.czasPrzewidywany) {
        totalMinutes += projekt.czasPrzewidywany;
      }
    });
    
    // Vacation weeks (from selected range)
    const worker = uzytkownicy.find(u => u.id === userId);
    let vacationWeeks = 0;
    for (let kw = statsKwFrom; kw <= statsKwTo; kw++) {
      const key = `${statsYear}-KW${kw}`;
      if (worker?.urlopPerKw?.[key]) vacationWeeks++;
    }
    
    return { weeklyData, shiftDistribution, topProjects, totalMinutes, vacationWeeks };
  };

  // Get all existing qualifications for autocomplete
  const getAllExistingQualifications = () => {
    const allQuals = new Set<string>();
    uzytkownicy.forEach(u => {
      u.kwalifikacje?.forEach(k => allQuals.add(k.nazwa));
    });
    return Array.from(allQuals).sort();
  };

  // Check for expiring qualifications
  const getExpiringQualifications = (kwalifikacje?: Kwalifikacja[]) => {
    if (!kwalifikacje) return [];
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    return kwalifikacje.filter(k => {
      if (!k.dataWaznosci) return false;
      const expiry = new Date(k.dataWaznosci);
      return expiry <= thirtyDaysFromNow;
    });
  };

  // Handle form submit
  const handleSubmit = () => {
    if (!formData.imie?.trim()) return;
    
    if (isAdding) {
      // Add new worker with all data
      dodajUzytkownika({
        imie: formData.imie,
        nazwisko: formData.nazwisko,
        email: formData.email,
        telefon: formData.telefon,
        stanowisko: formData.stanowisko,
        kolor: formData.kolor || AVATAR_COLORS[0],
        status: formData.status || 'aktywny',
        kwalifikacje: formData.kwalifikacje || [],
        notatki: formData.notatki,
        dataZatrudnienia: formData.dataZatrudnienia
      });
    } else if (selectedWorker) {
      edytujUzytkownika(selectedWorker, formData);
    }
    
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      imie: '',
      nazwisko: '',
      email: '',
      telefon: '',
      stanowisko: '',
      kolor: AVATAR_COLORS[0],
      status: 'aktywny',
      kwalifikacje: [],
      notatki: ''
    });
    setIsEditing(false);
    setIsAdding(false);
    setSelectedWorker(null);
  };

  const startEdit = (worker: Uzytkownik) => {
    setFormData({ ...worker });
    setSelectedWorker(worker.id);
    setIsEditing(true);
    setIsAdding(false);
  };

  const startAdd = () => {
    resetForm();
    setIsAdding(true);
    setIsEditing(true);
  };

  const addQualification = () => {
    if (!newQualification.trim()) return;
    
    const newKwal: Kwalifikacja = {
      id: generateId(),
      nazwa: newQualification,
      poziom: newQualLevel as 1 | 2 | 3 | 4 | 5,
      dataWaznosci: newQualExpiry || undefined,
      dataUzyskania: new Date().toISOString().split('T')[0]
    };
    
    setFormData(prev => ({
      ...prev,
      kwalifikacje: [...(prev.kwalifikacje || []), newKwal]
    }));
    
    setNewQualification('');
    setNewQualLevel(3);
    setNewQualExpiry('');
  };

  const removeQualification = (qualId: string) => {
    setFormData(prev => ({
      ...prev,
      kwalifikacje: prev.kwalifikacje?.filter(k => k.id !== qualId) || []
    }));
  };

  const handleDelete = (id: string) => {
    if (confirm('Czy na pewno chcesz usunąć tego pracownika? Zostaną usunięte również wszystkie jego przypisania.')) {
      usunUzytkownika(id);
      if (selectedWorker === id) {
        resetForm();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      
      {/* Panel */}
      <div className="relative ml-auto w-full max-w-5xl bg-white shadow-2xl flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-xl">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">Zarządzanie Pracownikami</h2>
              <p className="text-sm text-gray-500">{uzytkownicy.length} pracowników</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Left Panel - Worker List */}
          <div className="w-80 border-r flex flex-col bg-gray-50">
            {/* Search & Filter */}
            <div className="p-3 space-y-2 border-b bg-white">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Szukaj pracownika..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusPracownika | 'all')}
                  className="flex-1 px-3 py-1.5 border rounded-lg text-sm bg-white"
                >
                  <option value="all">Wszystkie statusy</option>
                  <option value="aktywny">Aktywni</option>
                  <option value="nieaktywny">Nieaktywni</option>
                  <option value="l4">L4</option>
                  <option value="urlop_dlugookresowy">Urlop długoterminowy</option>
                </select>
                <button
                  onClick={startAdd}
                  className="px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Worker List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredWorkers.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  {searchTerm ? 'Brak wyników' : 'Brak pracowników'}
                </div>
              ) : (
                filteredWorkers.map(worker => {
                  const stats = getWorkerStats(worker.id);
                  const expiringQuals = getExpiringQualifications(worker.kwalifikacje);
                  const status = worker.status || 'aktywny';
                  const statusConfig = STATUS_CONFIG[status];
                  
                  return (
                    <div
                      key={worker.id}
                      onClick={() => { setSelectedWorker(worker.id); setIsEditing(false); setIsAdding(false); setFormData({ ...worker }); }}
                      className={`p-3 rounded-xl cursor-pointer transition-all ${
                        selectedWorker === worker.id 
                          ? 'bg-blue-50 border-2 border-blue-300' 
                          : 'bg-white border-2 border-transparent hover:border-gray-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full ${worker.kolor} flex items-center justify-center text-white font-bold shadow`}>
                          {worker.imie.charAt(0).toUpperCase()}
                          {worker.nazwisko?.charAt(0).toUpperCase() || ''}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-gray-800 truncate">
                            {worker.imie} {worker.nazwisko || ''}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {worker.stanowisko || 'Brak stanowiska'}
                          </div>
                        </div>
                        {expiringQuals.length > 0 && (
                          <div className="p-1 bg-orange-100 rounded-full" title="Wygasające kwalifikacje">
                            <AlertTriangle className="w-4 h-4 text-orange-500" />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${statusConfig.color}`}>
                          {statusConfig.icon}
                          {statusConfig.label}
                        </span>
                        <span className="text-xs text-gray-400">
                          {stats.thisWeek} ten tydz.
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel - Details/Edit */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {(selectedWorker || isAdding) ? (
              <>
                {/* Action Bar */}
                <div className="flex items-center justify-between p-3 border-b bg-white">
                  <h3 className="font-semibold text-gray-700">
                    {isAdding ? 'Nowy pracownik' : isEditing ? 'Edycja pracownika' : 'Szczegóły pracownika'}
                  </h3>
                  <div className="flex gap-2">
                    {!isEditing && selectedWorker && (
                      <>
                        <button
                          onClick={() => startEdit(uzytkownicy.find(u => u.id === selectedWorker)!)}
                          className="px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-1 text-sm"
                        >
                          <Edit2 className="w-4 h-4" /> Edytuj
                        </button>
                        <button
                          onClick={() => handleDelete(selectedWorker)}
                          className="px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-1 text-sm"
                        >
                          <Trash2 className="w-4 h-4" /> Usuń
                        </button>
                      </>
                    )}
                    {isEditing && (
                      <>
                        <button
                          onClick={resetForm}
                          className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
                        >
                          Anuluj
                        </button>
                        <button
                          onClick={handleSubmit}
                          className="px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-1 text-sm"
                        >
                          <Save className="w-4 h-4" /> Zapisz
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Form / Details */}
                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                  {/* Basic Info */}
                  <div className="bg-white rounded-xl border p-4">
                    <h4 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                      <Users className="w-4 h-4" /> Dane podstawowe
                    </h4>
                    
                    <div className="grid grid-cols-2 gap-4">
                      {/* Avatar & Color */}
                      <div className="col-span-2 flex items-center gap-4">
                        <div className={`w-16 h-16 rounded-full ${formData.kolor} flex items-center justify-center text-white text-2xl font-bold shadow-lg`}>
                          {formData.imie?.charAt(0).toUpperCase() || '?'}
                          {formData.nazwisko?.charAt(0).toUpperCase() || ''}
                        </div>
                        {isEditing && (
                          <div className="flex flex-wrap gap-2">
                            {AVATAR_COLORS.map(color => (
                              <button
                                key={color}
                                onClick={() => setFormData(prev => ({ ...prev, kolor: color }))}
                                className={`w-8 h-8 rounded-full ${color} ${formData.kolor === color ? 'ring-2 ring-offset-2 ring-blue-500' : ''}`}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Name */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Imię *</label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={formData.imie || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, imie: e.target.value }))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Jan"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-gray-50 rounded-lg">{formData.imie || '-'}</div>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Nazwisko</label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={formData.nazwisko || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, nazwisko: e.target.value }))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Kowalski"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-gray-50 rounded-lg">{formData.nazwisko || '-'}</div>
                        )}
                      </div>

                      {/* Contact */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                          <Mail className="w-3 h-3 inline mr-1" /> Email
                        </label>
                        {isEditing ? (
                          <input
                            type="email"
                            value={formData.email || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="jan.kowalski@firma.pl"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-gray-50 rounded-lg">{formData.email || '-'}</div>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                          <Phone className="w-3 h-3 inline mr-1" /> Telefon
                        </label>
                        {isEditing ? (
                          <input
                            type="tel"
                            value={formData.telefon || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, telefon: e.target.value }))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="+48 123 456 789"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-gray-50 rounded-lg">{formData.telefon || '-'}</div>
                        )}
                      </div>

                      {/* Position & Status */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                          <Briefcase className="w-3 h-3 inline mr-1" /> Stanowisko
                        </label>
                        {isEditing ? (
                          <input
                            type="text"
                            value={formData.stanowisko || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, stanowisko: e.target.value }))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="Operator maszyn"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-gray-50 rounded-lg">{formData.stanowisko || '-'}</div>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                        {isEditing ? (
                          <select
                            value={formData.status || 'aktywny'}
                            onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as StatusPracownika }))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="aktywny">Aktywny</option>
                            <option value="nieaktywny">Nieaktywny</option>
                            <option value="l4">L4 (Zwolnienie)</option>
                            <option value="urlop_dlugookresowy">Urlop długoterminowy</option>
                          </select>
                        ) : (
                          <div className={`px-3 py-2 rounded-lg inline-flex items-center gap-2 ${STATUS_CONFIG[formData.status || 'aktywny'].color}`}>
                            {STATUS_CONFIG[formData.status || 'aktywny'].icon}
                            {STATUS_CONFIG[formData.status || 'aktywny'].label}
                          </div>
                        )}
                      </div>

                      {/* Hire Date */}
                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                          <Calendar className="w-3 h-3 inline mr-1" /> Data zatrudnienia
                        </label>
                        {isEditing ? (
                          <input
                            type="date"
                            value={formData.dataZatrudnienia || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, dataZatrudnienia: e.target.value }))}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-gray-50 rounded-lg">
                            {formData.dataZatrudnienia ? new Date(formData.dataZatrudnienia).toLocaleDateString('pl-PL') : '-'}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Qualifications */}
                  <div className="bg-white rounded-xl border p-4">
                    <h4 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                      <Award className="w-4 h-4" /> Kwalifikacje i uprawnienia
                    </h4>
                    
                    {/* Existing Qualifications */}
                    <div className="space-y-2 mb-4">
                      {(formData.kwalifikacje || []).length === 0 ? (
                        <div className="text-sm text-gray-400 text-center py-4">Brak kwalifikacji</div>
                      ) : (
                        formData.kwalifikacje?.map(qual => {
                          const isExpiring = qual.dataWaznosci && new Date(qual.dataWaznosci) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
                          const isExpired = qual.dataWaznosci && new Date(qual.dataWaznosci) < new Date();
                          
                          return (
                            <div 
                              key={qual.id} 
                              className={`flex items-center gap-3 p-3 rounded-lg ${
                                isExpired ? 'bg-red-50 border border-red-200' : 
                                isExpiring ? 'bg-orange-50 border border-orange-200' : 
                                'bg-gray-50'
                              }`}
                            >
                              <div className="flex-1">
                                <div className="font-medium text-gray-800">{qual.nazwa}</div>
                                <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                                  {qual.poziom && (
                                    <span className="flex items-center gap-0.5">
                                      {[...Array(5)].map((_, i) => (
                                        <Star 
                                          key={i} 
                                          className={`w-3 h-3 ${i < qual.poziom! ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} 
                                        />
                                      ))}
                                    </span>
                                  )}
                                  {qual.dataWaznosci && (
                                    <span className={isExpired ? 'text-red-600 font-medium' : isExpiring ? 'text-orange-600 font-medium' : ''}>
                                      {isExpired ? '⚠️ Wygasło: ' : isExpiring ? '⚠️ Wygasa: ' : 'Ważne do: '}
                                      {new Date(qual.dataWaznosci).toLocaleDateString('pl-PL')}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {isEditing && (
                                <button
                                  onClick={() => removeQualification(qual.id)}
                                  className="p-1.5 text-red-500 hover:bg-red-100 rounded-lg transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Add Qualification */}
                    {isEditing && (
                      <div className="border-t pt-4">
                        <div className="text-sm font-medium text-gray-600 mb-2">Dodaj kwalifikację</div>
                        <div className="flex gap-2 flex-wrap">
                          <div className="flex-1 min-w-[200px] relative">
                            <input
                              type="text"
                              value={newQualification}
                              onChange={(e) => setNewQualification(e.target.value)}
                              placeholder="Wpisz nazwę kwalifikacji..."
                              className="w-full px-3 py-2 border rounded-lg text-sm"
                              list="existing-qualifications"
                            />
                            <datalist id="existing-qualifications">
                              {getAllExistingQualifications().map(q => (
                                <option key={q} value={q} />
                              ))}
                            </datalist>
                          </div>
                          <select
                            value={newQualLevel}
                            onChange={(e) => setNewQualLevel(Number(e.target.value))}
                            className="w-24 px-3 py-2 border rounded-lg text-sm"
                          >
                            <option value={1}>★</option>
                            <option value={2}>★★</option>
                            <option value={3}>★★★</option>
                            <option value={4}>★★★★</option>
                            <option value={5}>★★★★★</option>
                          </select>
                          <input
                            type="date"
                            value={newQualExpiry}
                            onChange={(e) => setNewQualExpiry(e.target.value)}
                            className="px-3 py-2 border rounded-lg text-sm"
                            title="Data ważności (opcjonalnie)"
                          />
                          <button
                            onClick={addQualification}
                            disabled={!newQualification.trim()}
                            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  <div className="bg-white rounded-xl border p-4">
                    <h4 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                      <FileText className="w-4 h-4" /> Notatki wewnętrzne
                    </h4>
                    {isEditing ? (
                      <textarea
                        value={formData.notatki || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, notatki: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                        placeholder="Dodaj notatki o pracowniku..."
                      />
                    ) : (
                      <div className="px-3 py-2 bg-gray-50 rounded-lg min-h-[60px] whitespace-pre-wrap">
                        {formData.notatki || <span className="text-gray-400">Brak notatek</span>}
                      </div>
                    )}
                  </div>

                  {/* Statistics (only in view mode) */}
                  {!isAdding && selectedWorker && (
                    <div className="bg-white rounded-xl border p-4">
                      <h4 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" /> Statystyki szczegółowe
                      </h4>
                      
                      {/* Date Range Selector */}
                      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                        <div className="text-xs font-medium text-gray-500 mb-2">Zakres danych</div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600">Rok:</label>
                            <select 
                              value={statsYear}
                              onChange={(e) => setStatsYear(Number(e.target.value))}
                              className="px-2 py-1 border rounded text-sm"
                            >
                              {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map(y => (
                                <option key={y} value={y}>{y}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600">Od KW:</label>
                            <select 
                              value={statsKwFrom}
                              onChange={(e) => setStatsKwFrom(Number(e.target.value))}
                              className="px-2 py-1 border rounded text-sm w-16"
                            >
                              {Array.from({ length: 52 }, (_, i) => i + 1).map(kw => (
                                <option key={kw} value={kw}>{kw}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600">Do KW:</label>
                            <select 
                              value={statsKwTo}
                              onChange={(e) => setStatsKwTo(Number(e.target.value))}
                              className="px-2 py-1 border rounded text-sm w-16"
                            >
                              {Array.from({ length: 52 }, (_, i) => i + 1).map(kw => (
                                <option key={kw} value={kw}>{kw}</option>
                              ))}
                            </select>
                          </div>
                          <button
                            onClick={() => {
                              setStatsYear(currentYear);
                              setStatsKwFrom(1);
                              setStatsKwTo(52);
                            }}
                            className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                          >
                            Cały rok
                          </button>
                          <button
                            onClick={() => {
                              setStatsYear(currentYear);
                              setStatsKwFrom(Math.max(1, currentWeek - 11));
                              setStatsKwTo(currentWeek);
                            }}
                            className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                          >
                            Ostatnie 12 tyg.
                          </button>
                        </div>
                        <div className="text-xs text-gray-400 mt-2">
                          📊 Pokazuje dane z {statsYear}, KW {statsKwFrom} - KW {statsKwTo} ({statsKwTo - statsKwFrom + 1} tyg.)
                        </div>
                      </div>

                      {(() => {
                        const stats = getWorkerStats(selectedWorker);
                        const detailed = getDetailedStats(selectedWorker);
                        const maxCount = Math.max(...detailed.weeklyData.map(w => w.count), 1);
                        const totalShifts = detailed.shiftDistribution.zmiana1 + detailed.shiftDistribution.zmiana2 + detailed.shiftDistribution.zmiana3;
                        
                        // Format minutes to hours
                        const formatTime = (minutes: number) => {
                          if (minutes < 60) return `${minutes} min`;
                          const hours = Math.floor(minutes / 60);
                          const mins = minutes % 60;
                          return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
                        };
                        
                        return (
                          <div className="space-y-6">
                            {/* Summary Cards */}
                            <div className="grid grid-cols-5 gap-3">
                              <div className="text-center p-3 bg-blue-50 rounded-lg">
                                <div className="text-2xl font-bold text-blue-600">{stats.thisWeek}</div>
                                <div className="text-[10px] text-gray-500">Ten tydzień</div>
                              </div>
                              <div className="text-center p-3 bg-green-50 rounded-lg">
                                <div className="text-2xl font-bold text-green-600">{stats.thisMonth}</div>
                                <div className="text-[10px] text-gray-500">Ostatnie 4 tyg.</div>
                              </div>
                              <div className="text-center p-3 bg-purple-50 rounded-lg">
                                <div className="text-2xl font-bold text-purple-600">{stats.total}</div>
                                <div className="text-[10px] text-gray-500">W zakresie</div>
                              </div>
                              <div className="text-center p-3 bg-orange-50 rounded-lg">
                                <div className="text-2xl font-bold text-orange-600">{stats.uniqueProjects}</div>
                                <div className="text-[10px] text-gray-500">Projektów</div>
                              </div>
                              <div className="text-center p-3 bg-yellow-50 rounded-lg">
                                <div className="text-2xl font-bold text-yellow-600">{detailed.vacationWeeks}</div>
                                <div className="text-[10px] text-gray-500">Tyg. urlopu</div>
                              </div>
                            </div>

                            {/* Time Summary */}
                            <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl">
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="text-sm text-gray-600">Łączny czas pracy (w zakresie)</div>
                                  <div className="text-3xl font-bold text-indigo-600">{formatTime(detailed.totalMinutes)}</div>
                                </div>
                                <Clock className="w-12 h-12 text-indigo-300" />
                              </div>
                            </div>

                            {/* Weekly Chart */}
                            <div>
                              <div className="text-sm font-medium text-gray-600 mb-3">Zmiany w wybranym zakresie ({statsYear}, KW {statsKwFrom}-{statsKwTo})</div>
                              <div className="flex items-end gap-0.5 h-24 bg-gray-50 rounded-lg p-2 overflow-x-auto">
                                {detailed.weeklyData.map((week, i) => {
                                  const height = maxCount > 0 ? (week.count / maxCount) * 100 : 0;
                                  const isCurrentWeek = week.kw === currentWeek && week.rok === currentYear;
                                  return (
                                    <div 
                                      key={i} 
                                      className="flex flex-col items-center gap-1"
                                      style={{ minWidth: detailed.weeklyData.length > 20 ? '12px' : '20px', flex: 1 }}
                                      title={`KW ${week.kw}: ${week.count} zmian, ${formatTime(week.minutes)}`}
                                    >
                                      <div 
                                        className={`w-full rounded-t transition-all ${
                                          isCurrentWeek ? 'bg-blue-500' : 
                                          week.count > 0 ? 'bg-blue-300 hover:bg-blue-400' : 'bg-gray-200'
                                        }`}
                                        style={{ height: `${Math.max(height, 4)}%` }}
                                      />
                                      {detailed.weeklyData.length <= 20 && (
                                        <span className={`text-[8px] ${isCurrentWeek ? 'font-bold text-blue-600' : 'text-gray-400'}`}>
                                          {week.kw}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                              {detailed.weeklyData.length > 20 && (
                                <div className="flex justify-between text-[10px] text-gray-400 mt-1 px-2">
                                  <span>KW {statsKwFrom}</span>
                                  <span>KW {statsKwTo}</span>
                                </div>
                              )}
                            </div>

                            {/* Shift Distribution */}
                            <div>
                              <div className="text-sm font-medium text-gray-600 mb-3">Rozkład zmian</div>
                              <div className="grid grid-cols-3 gap-3">
                                <div className="p-3 bg-yellow-50 rounded-lg">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs text-gray-600">☀️ I zmiana</span>
                                    <span className="font-bold text-yellow-600">{detailed.shiftDistribution.zmiana1}</span>
                                  </div>
                                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div 
                                      className="h-full bg-yellow-400 transition-all"
                                      style={{ width: `${totalShifts > 0 ? (detailed.shiftDistribution.zmiana1 / totalShifts) * 100 : 0}%` }}
                                    />
                                  </div>
                                </div>
                                <div className="p-3 bg-orange-50 rounded-lg">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs text-gray-600">🌅 II zmiana</span>
                                    <span className="font-bold text-orange-600">{detailed.shiftDistribution.zmiana2}</span>
                                  </div>
                                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div 
                                      className="h-full bg-orange-400 transition-all"
                                      style={{ width: `${totalShifts > 0 ? (detailed.shiftDistribution.zmiana2 / totalShifts) * 100 : 0}%` }}
                                    />
                                  </div>
                                </div>
                                <div className="p-3 bg-indigo-50 rounded-lg">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs text-gray-600">🌙 III zmiana</span>
                                    <span className="font-bold text-indigo-600">{detailed.shiftDistribution.zmiana3}</span>
                                  </div>
                                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div 
                                      className="h-full bg-indigo-400 transition-all"
                                      style={{ width: `${totalShifts > 0 ? (detailed.shiftDistribution.zmiana3 / totalShifts) * 100 : 0}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Task Type Distribution */}
                            <div>
                              <div className="text-sm font-medium text-gray-600 mb-3">Podział wg typu zadania (ostatnie 12 tyg.)</div>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 bg-blue-50 rounded-lg flex items-center gap-3">
                                  <div className="p-2 bg-blue-100 rounded-lg">
                                    <Briefcase className="w-5 h-5 text-blue-600" />
                                  </div>
                                  <div>
                                    <div className="text-2xl font-bold text-blue-600">
                                      {detailed.weeklyData.reduce((sum, w) => sum + w.audyt, 0)}
                                    </div>
                                    <div className="text-xs text-gray-500">Audyt</div>
                                  </div>
                                </div>
                                <div className="p-3 bg-orange-50 rounded-lg flex items-center gap-3">
                                  <div className="p-2 bg-orange-100 rounded-lg">
                                    <Award className="w-5 h-5 text-orange-600" />
                                  </div>
                                  <div>
                                    <div className="text-2xl font-bold text-orange-600">
                                      {detailed.weeklyData.reduce((sum, w) => sum + w.przyczepnosc, 0)}
                                    </div>
                                    <div className="text-xs text-gray-500">Przyczepność</div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Top Projects */}
                            {detailed.topProjects.length > 0 && (
                              <div>
                                <div className="text-sm font-medium text-gray-600 mb-3">Najczęstsze projekty</div>
                                <div className="space-y-2">
                                  {detailed.topProjects.map(({ projekt, count }, i) => (
                                    <div key={i} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                                        i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-orange-400' : 'bg-gray-300'
                                      }`}>
                                        {i + 1}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="font-medium text-sm truncate">{projekt?.nazwa || 'Nieznany projekt'}</div>
                                        <div className="text-xs text-gray-400">{projekt?.klient}</div>
                                      </div>
                                      <div className="text-sm font-bold text-gray-600">{count}x</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <Users className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Wybierz pracownika z listy</p>
                  <p className="text-sm">lub dodaj nowego</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
