'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  GripVertical,
  Edit2,
  Trash2,
  Star,
  AlertCircle,
  RotateCcw,
  Flag,
  Tag,
  MoreHorizontal,
  ArrowRight,
  CheckCheck,
  Filter,
  SortAsc,
  Sparkles,
  Wrench
} from 'lucide-react';
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, isSameWeek, isToday, isBefore, isAfter, addDays, getISOWeek, getYear } from 'date-fns';
import { pl } from 'date-fns/locale';

// Typy
export type PriorytetZadania = 'niski' | 'normalny' | 'wysoki' | 'pilny';
export type StatusZadania = 'do_zrobienia' | 'w_trakcie' | 'wykonane' | 'odlozone' | 'przeniesione';
export type KategoriaZadania = 'audyt' | 'przyczepnosc' | 'dokumenty' | 'projekt' | 'szkolenie' | 'spotkanie' | 'inne';

export interface ZadanieTygodniowe {
  id: string;
  tytul: string;
  opis?: string;
  priorytet: PriorytetZadania;
  status: StatusZadania;
  kategoria: KategoriaZadania;
  termin?: string;
  czasSzacowany?: number; // w minutach
  czasSpedzony?: number;
  tagi?: string[];
  powiazanyId?: string;
  powiazanyTyp?: string;
  powiazanaNazwa?: string;
  powiazanyUrl?: string;
  projektId?: string;
  projektNazwa?: string;
  czescId?: string;
  czescNazwa?: string;
  dzienTygodnia?: number | null;
  rok: number;
  tydzien: number;
  kolejnosc: number;
  wykonanePrzez?: string;
  dataWykonania?: string;
  przenoszone?: number; // ile razy przeniesione
  createdAt: string;
  updatedAt: string;
}

// Kolory priorytetów
const koloryPriorytetow: Record<PriorytetZadania, { bg: string; text: string; border: string }> = {
  niski: { bg: 'bg-slate-500/20', text: 'text-slate-400', border: 'border-slate-500/30' },
  normalny: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
  wysoki: { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30' },
  pilny: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
};

// Ikony kategorii
const ikonyKategorii: Record<KategoriaZadania, any> = {
  audyt: CheckCircle2,
  przyczepnosc: Wrench,
  dokumenty: Tag,
  projekt: Star,
  szkolenie: Sparkles,
  spotkanie: Calendar,
  inne: Circle,
};

// Kolory kategorii
const koloryKategorii: Record<KategoriaZadania, string> = {
  audyt: 'bg-blue-500',
  przyczepnosc: 'bg-orange-500',
  dokumenty: 'bg-green-500',
  projekt: 'bg-purple-500',
  szkolenie: 'bg-yellow-500',
  spotkanie: 'bg-pink-500',
  inne: 'bg-slate-500',
};

// Etykiety statusów
const etykietyStatusow: Record<StatusZadania, string> = {
  do_zrobienia: 'Do zrobienia',
  w_trakcie: 'W trakcie',
  wykonane: 'Wykonane',
  odlozone: 'Odłożone',
  przeniesione: 'Przeniesione',
};

interface WeeklyTaskListProps {
  zadania?: ZadanieTygodniowe[];
  onDodajZadanie?: (zadanie: Omit<ZadanieTygodniowe, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onEdytujZadanie?: (id: string, dane: Partial<ZadanieTygodniowe>) => Promise<void>;
  onUsunZadanie?: (id: string) => Promise<void>;
  onZmienStatus?: (id: string, status: StatusZadania) => Promise<void>;
  onPrzenosZadanie?: (id: string, doRoku: number, doTygodnia: number) => Promise<void>;
  onZmienKolejnosc?: (zadaniaIds: string[]) => Promise<void>;
  pokazPrzeszlosc?: boolean;
}

// Komponent pojedynczego zadania z drag & drop
function ZadanieKarta({
  zadanie,
  onZmienStatus,
  onEdytuj,
  onUsun,
  onPrzenos,
  draggable = true,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: {
  zadanie: ZadanieTygodniowe;
  onZmienStatus?: (status: StatusZadania) => void;
  onEdytuj?: () => void;
  onUsun?: () => void;
  onPrzenos?: () => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
}) {
  const [pokazMenu, setPokazMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const kolory = koloryPriorytetow[zadanie.priorytet];
  const IkonaKategorii = ikonyKategorii[zadanie.kategoria] || Circle;
  const kolorKategorii = koloryKategorii[zadanie.kategoria];
  
  const czyWykonane = zadanie.status === 'wykonane';
  const czyPrzeniesione = zadanie.status === 'przeniesione';
  const czyOdlozone = zadanie.status === 'odlozone';
  
  const handleDragStart = (e: React.DragEvent) => {
    setIsDragging(true);
    e.dataTransfer.setData('text/plain', zadanie.id);
    e.dataTransfer.effectAllowed = 'move';
    onDragStart?.(e);
  };
  
  const handleDragEnd = (e: React.DragEvent) => {
    setIsDragging(false);
    onDragEnd?.(e);
  };

  return (
    <div
      draggable={draggable && !czyWykonane}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver?.(e);
      }}
      onDrop={onDrop}
      className={`group relative p-3 rounded-xl border transition-all ${
        isDragging ? 'opacity-50 scale-95' : ''
      } ${
        czyWykonane 
          ? 'bg-green-500/10 border-green-500/30 opacity-60' 
          : czyPrzeniesione
          ? 'bg-yellow-500/10 border-yellow-500/30 opacity-70'
          : czyOdlozone
          ? 'bg-slate-600/30 border-slate-600/50 opacity-60'
          : `${kolory.bg} ${kolory.border}`
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Uchwyt do drag */}
        {draggable && !czyWykonane && (
          <div className="cursor-grab opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">
            <GripVertical className="w-4 h-4 text-slate-500" />
          </div>
        )}
        
        {/* Checkbox */}
        <button
          onClick={() => onZmienStatus?.(czyWykonane ? 'do_zrobienia' : 'wykonane')}
          className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
            czyWykonane 
              ? 'bg-green-500 border-green-500' 
              : `border-slate-500 hover:border-green-400`
          }`}
        >
          {czyWykonane && <CheckCircle2 className="w-3 h-3 text-white" />}
        </button>
        
        {/* Treść */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {/* Ikona kategorii */}
            <span className={`w-5 h-5 rounded flex items-center justify-center ${kolorKategorii}`}>
              <IkonaKategorii className="w-3 h-3 text-white" />
            </span>
            
            <h4 className={`font-medium text-sm truncate ${
              czyWykonane ? 'line-through text-slate-500' : 'text-white'
            }`}>
              {zadanie.tytul}
            </h4>
            
            {/* Badge przenoszenia */}
            {(zadanie.przenoszone || 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded text-xs bg-yellow-500/20 text-yellow-400 flex items-center gap-0.5">
                <RotateCcw className="w-3 h-3" />
                {zadanie.przenoszone}
              </span>
            )}
          </div>
          
          {zadanie.opis && (
            <p className={`text-xs mt-1 ${czyWykonane ? 'text-slate-600' : 'text-slate-400'}`}>
              {zadanie.opis}
            </p>
          )}
          
          {/* Tagi i meta */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {zadanie.termin && (
              <span className={`flex items-center gap-1 text-xs ${
                isBefore(new Date(zadanie.termin), new Date()) && !czyWykonane
                  ? 'text-red-400'
                  : 'text-slate-500'
              }`}>
                <Clock className="w-3 h-3" />
                {format(new Date(zadanie.termin), 'dd.MM HH:mm')}
              </span>
            )}
            
            {zadanie.czasSzacowany && (
              <span className="text-xs text-slate-500">
                ~{Math.floor(zadanie.czasSzacowany / 60)}h {zadanie.czasSzacowany % 60}m
              </span>
            )}
            
            {zadanie.tagi?.map((tag) => (
              <span key={tag} className="px-1.5 py-0.5 rounded bg-slate-600/50 text-xs text-slate-400">
                #{tag}
              </span>
            ))}
          </div>
        </div>
        
        {/* Menu akcji */}
        <div className="relative">
          <button
            onClick={() => setPokazMenu(!pokazMenu)}
            className="p-1 rounded hover:bg-slate-600/50 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <MoreHorizontal className="w-4 h-4 text-slate-400" />
          </button>
          
          {pokazMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setPokazMenu(false)} />
              <div className="absolute right-0 top-6 z-20 w-40 py-1 bg-slate-800 border border-slate-700 rounded-lg shadow-xl">
                <button
                  onClick={() => { onZmienStatus?.('w_trakcie'); setPokazMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-700 flex items-center gap-2"
                >
                  <Clock className="w-4 h-4 text-blue-400" />
                  W trakcie
                </button>
                <button
                  onClick={() => { onPrzenos?.(); setPokazMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-700 flex items-center gap-2"
                >
                  <ArrowRight className="w-4 h-4 text-yellow-400" />
                  Przenieś na przyszły tydzień
                </button>
                <button
                  onClick={() => { onZmienStatus?.('odlozone'); setPokazMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-700 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-slate-400" />
                  Odłóż
                </button>
                <hr className="my-1 border-slate-700" />
                <button
                  onClick={() => { onEdytuj?.(); setPokazMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-700 flex items-center gap-2"
                >
                  <Edit2 className="w-4 h-4 text-slate-400" />
                  Edytuj
                </button>
                <button
                  onClick={() => { onUsun?.(); setPokazMenu(false); }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-700 flex items-center gap-2 text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                  Usuń
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Komponent formularza nowego zadania
function FormularzZadania({
  onSubmit,
  onCancel,
  domyslnyRok,
  domyslnyTydzien,
}: {
  onSubmit: (zadanie: Omit<ZadanieTygodniowe, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancel: () => void;
  domyslnyRok: number;
  domyslnyTydzien: number;
}) {
  const [tytul, setTytul] = useState('');
  const [opis, setOpis] = useState('');
  const [priorytet, setPriorytet] = useState<PriorytetZadania>('normalny');
  const [kategoria, setKategoria] = useState<KategoriaZadania>('inne');
  const [termin, setTermin] = useState('');
  const [czasSzacowany, setCzasSzacowany] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tytul.trim()) return;

    onSubmit({
      tytul: tytul.trim(),
      opis: opis.trim() || undefined,
      priorytet,
      status: 'do_zrobienia',
      kategoria,
      termin: termin || undefined,
      czasSzacowany: czasSzacowany ? parseInt(czasSzacowany) : undefined,
      rok: domyslnyRok,
      tydzien: domyslnyTydzien,
      kolejnosc: 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-slate-700/50 rounded-xl border border-slate-600 space-y-4">
      <div>
        <input
          type="text"
          value={tytul}
          onChange={(e) => setTytul(e.target.value)}
          placeholder="Co trzeba zrobić?"
          className="w-full bg-transparent border-b border-slate-600 pb-2 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          autoFocus
        />
      </div>

      <div>
        <textarea
          value={opis}
          onChange={(e) => setOpis(e.target.value)}
          placeholder="Opis (opcjonalnie)"
          rows={2}
          className="w-full bg-slate-800/50 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Priorytet</label>
          <select
            value={priorytet}
            onChange={(e) => setPriorytet(e.target.value as PriorytetZadania)}
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="niski">Niski</option>
            <option value="normalny">Normalny</option>
            <option value="wysoki">Wysoki</option>
            <option value="pilny">Pilny</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Kategoria</label>
          <select
            value={kategoria}
            onChange={(e) => setKategoria(e.target.value as KategoriaZadania)}
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="audyt">Audyt</option>
            <option value="dokumenty">Dokumenty</option>
            <option value="projekt">Projekt</option>
            <option value="szkolenie">Szkolenie</option>
            <option value="spotkanie">Spotkanie</option>
            <option value="inne">Inne</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Termin</label>
          <input
            type="datetime-local"
            value={termin}
            onChange={(e) => setTermin(e.target.value)}
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Szacowany czas (minuty)</label>
          <input
            type="number"
            value={czasSzacowany}
            onChange={(e) => setCzasSzacowany(e.target.value)}
            placeholder="np. 60"
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          Anuluj
        </button>
        <button
          type="submit"
          disabled={!tytul.trim()}
          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-600 rounded-lg text-sm text-white transition-colors"
        >
          Dodaj zadanie
        </button>
      </div>
    </form>
  );
}

// Główny komponent
export default function WeeklyTaskList({
  zadania = [],
  onDodajZadanie,
  onEdytujZadanie,
  onUsunZadanie,
  onZmienStatus,
  onPrzenosZadanie,
  onZmienKolejnosc,
  pokazPrzeszlosc = false,
}: WeeklyTaskListProps) {
  const [aktualnyTydzien, setAktualnyTydzien] = useState(() => new Date());
  const [pokazFormularz, setPokazFormularz] = useState(false);
  const [edytowaneZadanie, setEdytowaneZadanie] = useState<string | null>(null);
  const [filtr, setFiltr] = useState<'wszystkie' | 'do_zrobienia' | 'wykonane'>('wszystkie');
  const [sortowanie, setSortowanie] = useState<'kolejnosc' | 'priorytet' | 'termin'>('kolejnosc');
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const rok = getYear(aktualnyTydzien);
  const tydzien = getISOWeek(aktualnyTydzien);
  const poczatekTygodnia = startOfWeek(aktualnyTydzien, { weekStartsOn: 1 });
  const koniecTygodnia = endOfWeek(aktualnyTydzien, { weekStartsOn: 1 });
  
  const czyBiezacyTydzien = isSameWeek(aktualnyTydzien, new Date(), { weekStartsOn: 1 });
  
  // Filtruj zadania dla aktualnego tygodnia
  const zadaniaTygodnia = zadania.filter(z => z.rok === rok && z.tydzien === tydzien);
  
  // Zastosuj filtr statusu
  let filtrowaneZadania = zadaniaTygodnia;
  if (filtr === 'do_zrobienia') {
    filtrowaneZadania = zadaniaTygodnia.filter(z => z.status !== 'wykonane');
  } else if (filtr === 'wykonane') {
    filtrowaneZadania = zadaniaTygodnia.filter(z => z.status === 'wykonane');
  }
  
  // Zastosuj sortowanie
  const posortowaneZadania = [...filtrowaneZadania].sort((a, b) => {
    if (sortowanie === 'kolejnosc') {
      return a.kolejnosc - b.kolejnosc;
    } else if (sortowanie === 'priorytet') {
      const priorytety = { pilny: 0, wysoki: 1, normalny: 2, niski: 3 };
      return priorytety[a.priorytet] - priorytety[b.priorytet];
    } else if (sortowanie === 'termin') {
      if (!a.termin && !b.termin) return 0;
      if (!a.termin) return 1;
      if (!b.termin) return -1;
      return new Date(a.termin).getTime() - new Date(b.termin).getTime();
    }
    return 0;
  });
  
  // Statystyki
  const wykonane = zadaniaTygodnia.filter(z => z.status === 'wykonane').length;
  const wszystkie = zadaniaTygodnia.length;
  const postep = wszystkie > 0 ? Math.round((wykonane / wszystkie) * 100) : 0;
  
  const handleDodajZadanie = async (zadanie: Omit<ZadanieTygodniowe, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (onDodajZadanie) {
      await onDodajZadanie({
        ...zadanie,
        kolejnosc: zadaniaTygodnia.length,
      });
    }
    setPokazFormularz(false);
  };
  
  const handleZmienStatus = async (id: string, status: StatusZadania) => {
    if (onZmienStatus) {
      await onZmienStatus(id, status);
    }
  };
  
  const handlePrzenosNaNastepnyTydzien = async (id: string) => {
    if (onPrzenosZadanie) {
      const nastepnyTydzien = addWeeks(aktualnyTydzien, 1);
      await onPrzenosZadanie(id, getYear(nastepnyTydzien), getISOWeek(nastepnyTydzien));
    }
  };
  
  const handleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId === targetId || !onZmienKolejnosc) return;
    
    const nowaKolejnosc = posortowaneZadania
      .filter(z => z.id !== sourceId)
      .map(z => z.id);
    
    const targetIndex = nowaKolejnosc.indexOf(targetId);
    nowaKolejnosc.splice(targetIndex, 0, sourceId);
    
    await onZmienKolejnosc(nowaKolejnosc);
    setDragOverId(null);
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-700/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setAktualnyTydzien(subWeeks(aktualnyTydzien, 1))}
              className="p-2 rounded-lg hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            <div className="text-center">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-400" />
                KW {tydzien}, {rok}
                {czyBiezacyTydzien && (
                  <span className="px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 text-xs">
                    Ten tydzień
                  </span>
                )}
              </h2>
              <p className="text-sm text-slate-400">
                {format(poczatekTygodnia, 'd MMM', { locale: pl })} - {format(koniecTygodnia, 'd MMM yyyy', { locale: pl })}
              </p>
            </div>
            
            <button
              onClick={() => setAktualnyTydzien(addWeeks(aktualnyTydzien, 1))}
              className="p-2 rounded-lg hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            
            {!czyBiezacyTydzien && (
              <button
                onClick={() => setAktualnyTydzien(new Date())}
                className="px-3 py-1 text-sm text-blue-400 hover:text-blue-300"
              >
                Dziś
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {/* Filtry */}
            <select
              value={filtr}
              onChange={(e) => setFiltr(e.target.value as typeof filtr)}
              className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-white"
            >
              <option value="wszystkie">Wszystkie</option>
              <option value="do_zrobienia">Do zrobienia</option>
              <option value="wykonane">Wykonane</option>
            </select>
            
            <select
              value={sortowanie}
              onChange={(e) => setSortowanie(e.target.value as typeof sortowanie)}
              className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-white"
            >
              <option value="kolejnosc">Kolejność</option>
              <option value="priorytet">Priorytet</option>
              <option value="termin">Termin</option>
            </select>
            
            <button
              onClick={() => setPokazFormularz(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white text-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Dodaj
            </button>
          </div>
        </div>
        
        {/* Pasek postępu */}
        <div className="flex items-center gap-4">
          <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${postep}%` }}
            />
          </div>
          <div className="text-sm text-slate-400 whitespace-nowrap">
            <span className="text-green-400 font-medium">{wykonane}</span>
            <span className="text-slate-500"> / </span>
            <span>{wszystkie}</span>
            <span className="text-slate-500 ml-1">({postep}%)</span>
          </div>
        </div>
      </div>
      
      {/* Formularz dodawania */}
      {pokazFormularz && (
        <div className="p-4 border-b border-slate-700/50">
          <FormularzZadania
            onSubmit={handleDodajZadanie}
            onCancel={() => setPokazFormularz(false)}
            domyslnyRok={rok}
            domyslnyTydzien={tydzien}
          />
        </div>
      )}
      
      {/* Lista zadań */}
      <div className="p-4 space-y-2 max-h-[500px] overflow-y-auto">
        {posortowaneZadania.length > 0 ? (
          posortowaneZadania.map((zadanie) => (
            <ZadanieKarta
              key={zadanie.id}
              zadanie={zadanie}
              onZmienStatus={(status) => handleZmienStatus(zadanie.id, status)}
              onEdytuj={() => setEdytowaneZadanie(zadanie.id)}
              onUsun={() => onUsunZadanie?.(zadanie.id)}
              onPrzenos={() => handlePrzenosNaNastepnyTydzien(zadanie.id)}
              draggable={sortowanie === 'kolejnosc'}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverId(zadanie.id);
              }}
              onDrop={(e) => handleDrop(e, zadanie.id)}
            />
          ))
        ) : (
          <div className="text-center py-8">
            <CheckCheck className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">Brak zadań na ten tydzień</p>
            <p className="text-sm text-slate-500 mt-1">
              Kliknij "Dodaj" aby utworzyć nowe zadanie
            </p>
          </div>
        )}
      </div>
      
      {/* Podsumowanie tygodnia */}
      <div className="p-4 border-t border-slate-700/50 bg-slate-800/30">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Star className="w-4 h-4 text-yellow-500" />
              {zadaniaTygodnia.filter(z => z.priorytet === 'pilny' || z.priorytet === 'wysoki').length} ważnych
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-4 h-4 text-blue-500" />
              {zadaniaTygodnia.filter(z => z.status === 'w_trakcie').length} w trakcie
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <RotateCcw className="w-4 h-4 text-orange-500" />
              {zadaniaTygodnia.filter(z => (z.przenoszone || 0) > 0).length} przeniesionych
            </span>
          </div>
          
          {wykonane === wszystkie && wszystkie > 0 && (
            <span className="flex items-center gap-1.5 text-green-400 font-medium">
              <Sparkles className="w-4 h-4" />
              Wszystko wykonane! 🎉
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
