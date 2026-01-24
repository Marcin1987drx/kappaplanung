'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  format, 
  startOfWeek, 
  addDays, 
  addWeeks, 
  subWeeks,
  isSameDay,
  getWeek,
  getYear
} from 'date-fns';
import { pl } from 'date-fns/locale';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar,
  ClipboardList,
  GripVertical,
  User,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  Plus,
  X,
  Filter,
  Users
} from 'lucide-react';

// Typy
interface Checklista {
  id: string;
  nazwa: string;
  projektId: string;
  projektNazwa: string;
  status: 'nierozpoczeta' | 'w_trakcie' | 'zakonczona';
  szacowanyCzas?: number; // w minutach
  przypisanyDzien?: string; // ISO date
  przypisanyUzytkownik?: string;
  kolejnosc: number;
}

interface Projekt {
  id: string;
  nazwa: string;
  kolor: string;
  checklisty: Checklista[];
}

interface PrzypisanieTygodniowe {
  uzytkownikId: string;
  projektId: string;
  dzien: string;
  godzinyOd?: string;
  godzinyDo?: string;
}

interface Props {
  uzytkownikId?: string;
  czyAdmin?: boolean;
}

// Demo dane
const demoChecklisty: Checklista[] = [
  { id: 'c1', nazwa: '5S - Stanowisko montażu', projektId: 'p1', projektNazwa: 'Audyt 5S - Hala A', status: 'nierozpoczeta', szacowanyCzas: 45, kolejnosc: 0 },
  { id: 'c2', nazwa: '5S - Magazyn komponentów', projektId: 'p1', projektNazwa: 'Audyt 5S - Hala A', status: 'nierozpoczeta', szacowanyCzas: 30, kolejnosc: 1 },
  { id: 'c3', nazwa: '5S - Strefa pakowania', projektId: 'p1', projektNazwa: 'Audyt 5S - Hala A', status: 'w_trakcie', szacowanyCzas: 40, kolejnosc: 2 },
  { id: 'c4', nazwa: 'BHP - Gaśnice i drogi ewakuacyjne', projektId: 'p2', projektNazwa: 'Audyt BHP Q1', status: 'nierozpoczeta', szacowanyCzas: 60, kolejnosc: 0 },
  { id: 'c5', nazwa: 'BHP - Środki ochrony osobistej', projektId: 'p2', projektNazwa: 'Audyt BHP Q1', status: 'nierozpoczeta', szacowanyCzas: 45, kolejnosc: 1 },
  { id: 'c6', nazwa: 'BHP - Szkolenia i dokumentacja', projektId: 'p2', projektNazwa: 'Audyt BHP Q1', status: 'zakonczona', szacowanyCzas: 30, kolejnosc: 2 },
  { id: 'c7', nazwa: 'ISO - Procesy produkcyjne', projektId: 'p3', projektNazwa: 'Audyt ISO 9001', status: 'nierozpoczeta', szacowanyCzas: 90, kolejnosc: 0 },
  { id: 'c8', nazwa: 'ISO - Dokumentacja jakości', projektId: 'p3', projektNazwa: 'Audyt ISO 9001', status: 'nierozpoczeta', szacowanyCzas: 60, kolejnosc: 1 },
  { id: 'c9', nazwa: 'Linia 1 - Kontrola jakości', projektId: 'p4', projektNazwa: 'Audyt Procesu - Linia 1', status: 'nierozpoczeta', szacowanyCzas: 120, kolejnosc: 0 },
  { id: 'c10', nazwa: 'Linia 1 - Parametry maszyn', projektId: 'p4', projektNazwa: 'Audyt Procesu - Linia 1', status: 'w_trakcie', szacowanyCzas: 90, kolejnosc: 1 },
];

const demoProjekty: Projekt[] = [
  { id: 'p1', nazwa: 'Audyt 5S - Hala A', kolor: '#3B82F6', checklisty: [] },
  { id: 'p2', nazwa: 'Audyt BHP Q1', kolor: '#EF4444', checklisty: [] },
  { id: 'p3', nazwa: 'Audyt ISO 9001', kolor: '#10B981', checklisty: [] },
  { id: 'p4', nazwa: 'Audyt Procesu - Linia 1', kolor: '#F59E0B', checklisty: [] },
];

const demoUzytkownicy = [
  { id: 'u1', imie: 'Jan', nazwisko: 'Kowalski' },
  { id: 'u2', imie: 'Anna', nazwisko: 'Nowak' },
  { id: 'u3', imie: 'Piotr', nazwisko: 'Wiśniewski' },
];

export default function WeeklySchedule({ uzytkownikId, czyAdmin = false }: Props) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [checklisty, setChecklisty] = useState<Checklista[]>(demoChecklisty);
  const [projekty] = useState<Projekt[]>(demoProjekty);
  const [draggedItem, setDraggedItem] = useState<Checklista | null>(null);
  const [filtrProjekt, setFiltrProjekt] = useState<string>('all');
  const [pokazPrzypisane, setPokazPrzypisane] = useState(true);
  const [pokazNieprzypisane, setPokazNieprzypisane] = useState(true);
  const [przypisanieModal, setPrzypisanieModal] = useState<{checklista: Checklista, dzien: string} | null>(null);

  // Oblicz dni tygodnia
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // Poniedziałek
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekNumber = getWeek(currentDate, { weekStartsOn: 1 });
  const year = getYear(currentDate);

  // Grupuj checklisty według dnia
  const checklistyWgDnia = useMemo(() => {
    const grouped: Record<string, Checklista[]> = {};
    weekDays.forEach(day => {
      const dateKey = format(day, 'yyyy-MM-dd');
      grouped[dateKey] = checklisty
        .filter(c => c.przypisanyDzien === dateKey)
        .sort((a, b) => a.kolejnosc - b.kolejnosc);
    });
    return grouped;
  }, [checklisty, weekDays]);

  // Nieprzypisane checklisty (backlog)
  const nieprzypisaneChecklisty = useMemo(() => {
    let filtered = checklisty.filter(c => !c.przypisanyDzien);
    if (filtrProjekt !== 'all') {
      filtered = filtered.filter(c => c.projektId === filtrProjekt);
    }
    return filtered;
  }, [checklisty, filtrProjekt]);

  // Oblicz sumaryczny czas dla dnia
  const czasDnia = (dzien: string): number => {
    return (checklistyWgDnia[dzien] || []).reduce((sum, c) => sum + (c.szacowanyCzas || 0), 0);
  };

  // Formatuj czas
  const formatCzas = (minuty: number): string => {
    const h = Math.floor(minuty / 60);
    const m = minuty % 60;
    if (h > 0 && m > 0) return `${h}h ${m}min`;
    if (h > 0) return `${h}h`;
    return `${m}min`;
  };

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, checklista: Checklista) => {
    setDraggedItem(checklista);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', checklista.id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropNaDzien = (e: React.DragEvent, dzien: string) => {
    e.preventDefault();
    if (!draggedItem) return;

    setChecklisty(prev => prev.map(c => 
      c.id === draggedItem.id 
        ? { ...c, przypisanyDzien: dzien, kolejnosc: checklistyWgDnia[dzien]?.length || 0 }
        : c
    ));
    setDraggedItem(null);
  };

  const handleDropDoBacklog = (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedItem) return;

    setChecklisty(prev => prev.map(c => 
      c.id === draggedItem.id 
        ? { ...c, przypisanyDzien: undefined, kolejnosc: nieprzypisaneChecklisty.length }
        : c
    ));
    setDraggedItem(null);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
  };

  // Zmień kolejność w ramach dnia
  const handleReorder = (dzien: string, fromIndex: number, toIndex: number) => {
    const items = [...(checklistyWgDnia[dzien] || [])];
    const [removed] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, removed);
    
    // Zaktualizuj kolejność
    const updatedIds = items.map((item, i) => ({ id: item.id, kolejnosc: i }));
    setChecklisty(prev => prev.map(c => {
      const update = updatedIds.find(u => u.id === c.id);
      return update ? { ...c, kolejnosc: update.kolejnosc } : c;
    }));
  };

  // Usuń przypisanie
  const usunPrzypisanie = (checklistaId: string) => {
    setChecklisty(prev => prev.map(c => 
      c.id === checklistaId 
        ? { ...c, przypisanyDzien: undefined }
        : c
    ));
  };

  // Przypisz do użytkownika
  const przypiszDoUzytkownika = (checklistaId: string, uzytkownikId: string) => {
    setChecklisty(prev => prev.map(c => 
      c.id === checklistaId 
        ? { ...c, przypisanyUzytkownik: uzytkownikId }
        : c
    ));
    setPrzypisanieModal(null);
  };

  // Kolor statusu
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'zakonczona':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'w_trakcie':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Circle className="w-4 h-4 text-gray-400" />;
    }
  };

  // Znajdź projekt
  const getProjekt = (projektId: string) => projekty.find(p => p.id === projektId);

  return (
    <div className="flex h-full bg-gray-50">
      {/* Panel boczny - Backlog checklist */}
      <div className="w-80 bg-white border-r flex flex-col">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <ClipboardList className="w-5 h-5" />
            Checklisty do zaplanowania
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Przeciągnij na dzień w kalendarzu
          </p>
        </div>

        {/* Filtry */}
        <div className="p-3 border-b space-y-2">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select 
              value={filtrProjekt}
              onChange={(e) => setFiltrProjekt(e.target.value)}
              className="flex-1 text-sm border rounded px-2 py-1"
            >
              <option value="all">Wszystkie projekty</option>
              {projekty.map(p => (
                <option key={p.id} value={p.id}>{p.nazwa}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Lista checklist */}
        <div 
          className="flex-1 overflow-y-auto p-2"
          onDragOver={handleDragOver}
          onDrop={handleDropDoBacklog}
        >
          {nieprzypisaneChecklisty.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <ClipboardList className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Wszystkie checklisty zaplanowane!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {nieprzypisaneChecklisty.map((checklista) => {
                const projekt = getProjekt(checklista.projektId);
                return (
                  <div
                    key={checklista.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, checklista)}
                    onDragEnd={handleDragEnd}
                    className={`
                      p-3 bg-white border rounded-lg cursor-grab active:cursor-grabbing
                      hover:shadow-md transition-shadow
                      ${draggedItem?.id === checklista.id ? 'opacity-50' : ''}
                    `}
                    style={{ borderLeftColor: projekt?.kolor, borderLeftWidth: 4 }}
                  >
                    <div className="flex items-start gap-2">
                      <GripVertical className="w-4 h-4 text-gray-300 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(checklista.status)}
                          <span className="font-medium text-sm truncate">
                            {checklista.nazwa}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {checklista.projektNazwa}
                        </div>
                        {checklista.szacowanyCzas && (
                          <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                            <Clock className="w-3 h-3" />
                            {formatCzas(checklista.szacowanyCzas)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Statystyki */}
        <div className="p-3 border-t bg-gray-50 text-xs text-gray-600">
          <div className="flex justify-between">
            <span>Nieprzypisane:</span>
            <span className="font-medium">{nieprzypisaneChecklisty.length}</span>
          </div>
          <div className="flex justify-between mt-1">
            <span>Łączny czas:</span>
            <span className="font-medium">
              {formatCzas(nieprzypisaneChecklisty.reduce((sum, c) => sum + (c.szacowanyCzas || 0), 0))}
            </span>
          </div>
        </div>
      </div>

      {/* Główna część - Kalendarz tygodniowy */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Nagłówek */}
        <div className="bg-white border-b p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setCurrentDate(subWeeks(currentDate, 1))}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-center">
                <h2 className="text-lg font-semibold">
                  Tydzień {weekNumber}, {year}
                </h2>
                <p className="text-sm text-gray-500">
                  {format(weekStart, 'd MMM', { locale: pl })} - {format(addDays(weekStart, 6), 'd MMM yyyy', { locale: pl })}
                </p>
              </div>
              <button
                onClick={() => setCurrentDate(addWeeks(currentDate, 1))}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"
            >
              Dziś
            </button>
          </div>
        </div>

        {/* Siatka dni */}
        <div className="flex-1 overflow-x-auto">
          <div className="flex h-full min-w-[900px]">
            {weekDays.map((day, index) => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const isToday = isSameDay(day, new Date());
              const isWeekend = index >= 5;
              const dayChecklisty = checklistyWgDnia[dateKey] || [];
              const totalCzas = czasDnia(dateKey);

              return (
                <div
                  key={dateKey}
                  className={`
                    flex-1 border-r last:border-r-0 flex flex-col min-w-[130px]
                    ${isWeekend ? 'bg-gray-50' : 'bg-white'}
                  `}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropNaDzien(e, dateKey)}
                >
                  {/* Nagłówek dnia */}
                  <div className={`
                    p-3 border-b text-center
                    ${isToday ? 'bg-blue-50' : ''}
                  `}>
                    <div className={`
                      text-xs uppercase tracking-wide
                      ${isToday ? 'text-blue-600' : 'text-gray-500'}
                    `}>
                      {format(day, 'EEEE', { locale: pl })}
                    </div>
                    <div className={`
                      text-2xl font-bold mt-1
                      ${isToday ? 'text-blue-600' : 'text-gray-900'}
                    `}>
                      {format(day, 'd')}
                    </div>
                    {totalCzas > 0 && (
                      <div className="text-xs text-gray-500 mt-1 flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatCzas(totalCzas)}
                      </div>
                    )}
                  </div>

                  {/* Checklisty dnia */}
                  <div className="flex-1 p-2 overflow-y-auto space-y-2">
                    {dayChecklisty.length === 0 ? (
                      <div className={`
                        h-full flex items-center justify-center
                        border-2 border-dashed rounded-lg
                        ${draggedItem ? 'border-blue-300 bg-blue-50' : 'border-gray-200'}
                      `}>
                        <span className="text-xs text-gray-400">
                          {draggedItem ? 'Upuść tutaj' : 'Brak zadań'}
                        </span>
                      </div>
                    ) : (
                      dayChecklisty.map((checklista, idx) => {
                        const projekt = getProjekt(checklista.projektId);
                        return (
                          <div
                            key={checklista.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, checklista)}
                            onDragEnd={handleDragEnd}
                            className={`
                              p-2 bg-white border rounded-lg cursor-grab active:cursor-grabbing
                              hover:shadow-md transition-all group
                              ${draggedItem?.id === checklista.id ? 'opacity-50' : ''}
                            `}
                            style={{ borderLeftColor: projekt?.kolor, borderLeftWidth: 3 }}
                          >
                            <div className="flex items-start gap-1">
                              {getStatusIcon(checklista.status)}
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-medium truncate">
                                  {checklista.nazwa}
                                </div>
                                <div className="text-[10px] text-gray-500 truncate">
                                  {checklista.projektNazwa}
                                </div>
                              </div>
                              <button
                                onClick={() => usunPrzypisanie(checklista.id)}
                                className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-red-100 rounded text-red-500"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                            {checklista.szacowanyCzas && (
                              <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-1">
                                <Clock className="w-2.5 h-2.5" />
                                {formatCzas(checklista.szacowanyCzas)}
                              </div>
                            )}
                            {czyAdmin && (
                              <button
                                onClick={() => setPrzypisanieModal({ checklista, dzien: dateKey })}
                                className="mt-1 text-[10px] text-blue-500 hover:underline flex items-center gap-1"
                              >
                                <User className="w-2.5 h-2.5" />
                                {checklista.przypisanyUzytkownik 
                                  ? demoUzytkownicy.find(u => u.id === checklista.przypisanyUzytkownik)?.imie
                                  : 'Przypisz osobę'
                                }
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legenda */}
        <div className="bg-white border-t p-3">
          <div className="flex items-center gap-6 text-xs">
            <span className="text-gray-500">Projekty:</span>
            {projekty.map(p => (
              <div key={p.id} className="flex items-center gap-1">
                <div 
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: p.kolor }}
                />
                <span>{p.nazwa}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal przypisania do użytkownika */}
      {przypisanieModal && czyAdmin && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 shadow-xl">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Przypisz checklistę
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              <strong>{przypisanieModal.checklista.nazwa}</strong>
            </p>
            <div className="space-y-2">
              {demoUzytkownicy.map(u => (
                <button
                  key={u.id}
                  onClick={() => przypiszDoUzytkownika(przypisanieModal.checklista.id, u.id)}
                  className={`
                    w-full p-3 text-left rounded-lg border hover:bg-gray-50 flex items-center gap-3
                    ${przypisanieModal.checklista.przypisanyUzytkownik === u.id ? 'border-blue-500 bg-blue-50' : ''}
                  `}
                >
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium">
                    {u.imie[0]}{u.nazwisko[0]}
                  </div>
                  <span>{u.imie} {u.nazwisko}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setPrzypisanieModal(null)}
              className="mt-4 w-full py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              Anuluj
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
