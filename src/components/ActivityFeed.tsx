'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  ThumbsUp,
  Laugh,
  Frown,
  PartyPopper,
  Flame,
  Star,
  Trophy,
  Award,
  CheckCircle,
  FileText,
  ClipboardCheck,
  UserPlus,
  Gift,
  Clock,
  ChevronDown,
  ChevronUp,
  Send,
  Sparkles,
  Calendar,
  Briefcase
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { pl } from 'date-fns/locale';

// Typy aktywności
export type TypAktywnosci = 
  | 'kudos'
  | 'odznaka'
  | 'poziom_up'
  | 'audyt_zakonczony'
  | 'dokument_dodany'
  | 'projekt_zakonczony'
  | 'streak'
  | 'checklista'
  | 'obecnosc'
  | 'ogloszenie'
  | 'gratulacje'
  | 'komentarz';

export interface Aktywnosc {
  id: string;
  typ: TypAktywnosci;
  uzytkownikId: string;
  uzytkownikImie: string;
  uzytkownikNazwisko?: string;
  uzytkownikAvatar?: string;
  uzytkownikKolor?: string;
  tresc: string;
  trescDodatkowa?: string;
  powiazanyId?: string;
  powiazanyTyp?: string;
  powiazanaNazwa?: string;
  // Dla kudosów
  odUzytkownikaId?: string;
  odUzytkownikaImie?: string;
  // Reakcje i komentarze
  reakcje: {
    typ: string;
    liczba: number;
    mojaReakcja: boolean;
  }[];
  komentarze: {
    id: string;
    autorId: string;
    autorImie: string;
    autorNazwisko?: string;
    tresc: string;
    data: string;
  }[];
  liczbaKomentarzy: number;
  data: string;
  publiczne: boolean;
}

// Mapowanie ikon aktywności
const ikonyAktywnosci: Record<TypAktywnosci, any> = {
  kudos: Heart,
  odznaka: Trophy,
  poziom_up: Star,
  audyt_zakonczony: ClipboardCheck,
  dokument_dodany: FileText,
  projekt_zakonczony: CheckCircle,
  streak: Flame,
  checklista: ClipboardCheck,
  obecnosc: Clock,
  ogloszenie: Sparkles,
  gratulacje: PartyPopper,
  komentarz: MessageCircle,
};

// Kolory dla typów aktywności
const koloryAktywnosci: Record<TypAktywnosci, string> = {
  kudos: 'bg-pink-500',
  odznaka: 'bg-yellow-500',
  poziom_up: 'bg-purple-500',
  audyt_zakonczony: 'bg-green-500',
  dokument_dodany: 'bg-blue-500',
  projekt_zakonczony: 'bg-emerald-500',
  streak: 'bg-orange-500',
  checklista: 'bg-teal-500',
  obecnosc: 'bg-cyan-500',
  ogloszenie: 'bg-indigo-500',
  gratulacje: 'bg-amber-500',
  komentarz: 'bg-slate-500',
};

// Emotikony reakcji
const REAKCJE = [
  { typ: 'like', ikona: ThumbsUp, label: '👍' },
  { typ: 'love', ikona: Heart, label: '❤️' },
  { typ: 'celebrate', ikona: PartyPopper, label: '🎉' },
  { typ: 'laugh', ikona: Laugh, label: '😄' },
  { typ: 'wow', ikona: Star, label: '⭐' },
  { typ: 'sad', ikona: Frown, label: '😢' },
];

interface ActivityFeedProps {
  aktywnosci?: Aktywnosc[];
  onReakcja?: (aktywnoscId: string, typ: string) => Promise<void>;
  onKomentarz?: (aktywnoscId: string, tresc: string) => Promise<void>;
  onLoadMore?: () => Promise<void>;
  loading?: boolean;
  hasMore?: boolean;
  compact?: boolean;
}

// Komponent pojedynczej aktywności
function AktywnoscKarta({ 
  aktywnosc, 
  onReakcja, 
  onKomentarz,
  compact = false 
}: { 
  aktywnosc: Aktywnosc; 
  onReakcja?: (aktywnoscId: string, typ: string) => Promise<void>;
  onKomentarz?: (aktywnoscId: string, tresc: string) => Promise<void>;
  compact?: boolean;
}) {
  const [pokazReakcje, setPokazReakcje] = useState(false);
  const [pokazKomentarze, setPokazKomentarze] = useState(false);
  const [nowyKomentarz, setNowyKomentarz] = useState('');
  const [wysylanieKomentarza, setWysylanieKomentarza] = useState(false);
  const [pokazWszystkieKomentarze, setPokazWszystkieKomentarze] = useState(false);
  const reaktionRef = useRef<HTMLDivElement>(null);

  const Ikona = ikonyAktywnosci[aktywnosc.typ] || Star;
  const kolor = koloryAktywnosci[aktywnosc.typ] || 'bg-slate-500';

  // Zamknij reakcje po kliknięciu poza
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (reaktionRef.current && !reaktionRef.current.contains(e.target as Node)) {
        setPokazReakcje(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleReakcja = async (typ: string) => {
    if (onReakcja) {
      await onReakcja(aktywnosc.id, typ);
    }
    setPokazReakcje(false);
  };

  const handleWyslijKomentarz = async () => {
    if (!nowyKomentarz.trim() || !onKomentarz) return;
    
    setWysylanieKomentarza(true);
    try {
      await onKomentarz(aktywnosc.id, nowyKomentarz);
      setNowyKomentarz('');
    } finally {
      setWysylanieKomentarza(false);
    }
  };

  const initials = `${aktywnosc.uzytkownikImie?.[0] || ''}${aktywnosc.uzytkownikNazwisko?.[0] || ''}`;
  
  // Suma wszystkich reakcji
  const sumaReakcji = aktywnosc.reakcje.reduce((sum, r) => sum + r.liczba, 0);
  const mojaReakcja = aktywnosc.reakcje.find(r => r.mojaReakcja);
  
  // Komentarze do wyświetlenia
  const komentarzeDoWyswietlenia = pokazWszystkieKomentarze 
    ? aktywnosc.komentarze 
    : aktywnosc.komentarze.slice(0, 2);

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors">
        <div className={`w-8 h-8 rounded-full ${kolor} flex items-center justify-center`}>
          <Ikona className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-slate-200 truncate">
            <span className="font-medium">{aktywnosc.uzytkownikImie}</span>
            {' '}{aktywnosc.tresc}
          </p>
          <p className="text-xs text-slate-500">
            {formatDistanceToNow(new Date(aktywnosc.data), { addSuffix: true, locale: pl })}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700/50 overflow-hidden transition-all hover:border-slate-600/50">
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div 
            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shadow-lg flex-shrink-0"
            style={{ backgroundColor: aktywnosc.uzytkownikKolor || '#3b82f6' }}
          >
            {initials}
          </div>
          
          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-white">
                {aktywnosc.uzytkownikImie} {aktywnosc.uzytkownikNazwisko}
              </span>
              {aktywnosc.odUzytkownikaImie && (
                <>
                  <span className="text-slate-400">otrzymał kudos od</span>
                  <span className="font-medium text-pink-400">{aktywnosc.odUzytkownikaImie}</span>
                </>
              )}
            </div>
            
            <p className="text-slate-300 mt-1">{aktywnosc.tresc}</p>
            
            {aktywnosc.trescDodatkowa && (
              <p className="text-slate-400 text-sm mt-1 italic">
                „{aktywnosc.trescDodatkowa}"
              </p>
            )}
            
            {aktywnosc.powiazanaNazwa && (
              <div className="mt-2 flex items-center gap-2">
                <span className={`w-6 h-6 rounded ${kolor} flex items-center justify-center`}>
                  <Ikona className="w-3 h-3 text-white" />
                </span>
                <span className="text-sm text-slate-400">{aktywnosc.powiazanaNazwa}</span>
              </div>
            )}
            
            <p className="text-xs text-slate-500 mt-2">
              {formatDistanceToNow(new Date(aktywnosc.data), { addSuffix: true, locale: pl })}
              {' • '}
              {format(new Date(aktywnosc.data), 'HH:mm', { locale: pl })}
            </p>
          </div>
          
          {/* Ikona typu */}
          <div className={`w-10 h-10 rounded-xl ${kolor}/20 flex items-center justify-center`}>
            <Ikona className={`w-5 h-5 ${kolor.replace('bg-', 'text-')}`} />
          </div>
        </div>
      </div>
      
      {/* Reakcje i akcje */}
      <div className="px-4 py-2 border-t border-slate-700/50 flex items-center gap-4">
        {/* Reakcje */}
        <div className="relative" ref={reaktionRef}>
          <button
            onClick={() => setPokazReakcje(!pokazReakcje)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
              mojaReakcja 
                ? 'bg-blue-500/20 text-blue-400' 
                : 'hover:bg-slate-700/50 text-slate-400'
            }`}
          >
            {mojaReakcja ? (
              <span className="text-lg">{REAKCJE.find(r => r.typ === mojaReakcja.typ)?.label || '👍'}</span>
            ) : (
              <ThumbsUp className="w-4 h-4" />
            )}
            {sumaReakcji > 0 && <span className="text-sm">{sumaReakcji}</span>}
          </button>
          
          {/* Panel reakcji */}
          {pokazReakcje && (
            <div className="absolute bottom-full left-0 mb-2 p-2 bg-slate-800 rounded-xl shadow-xl border border-slate-700 flex gap-1 z-10">
              {REAKCJE.map((reakcja) => (
                <button
                  key={reakcja.typ}
                  onClick={() => handleReakcja(reakcja.typ)}
                  className="w-10 h-10 rounded-lg hover:bg-slate-700 flex items-center justify-center text-xl transition-transform hover:scale-125"
                >
                  {reakcja.label}
                </button>
              ))}
            </div>
          )}
        </div>
        
        {/* Komentarze */}
        <button
          onClick={() => setPokazKomentarze(!pokazKomentarze)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-700/50 text-slate-400 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          {aktywnosc.liczbaKomentarzy > 0 && (
            <span className="text-sm">{aktywnosc.liczbaKomentarzy}</span>
          )}
        </button>
        
        {/* Udostępnij */}
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-700/50 text-slate-400 transition-colors ml-auto">
          <Share2 className="w-4 h-4" />
        </button>
      </div>
      
      {/* Sekcja komentarzy */}
      {pokazKomentarze && (
        <div className="px-4 pb-4 border-t border-slate-700/50">
          {/* Lista komentarzy */}
          {aktywnosc.komentarze.length > 0 && (
            <div className="pt-3 space-y-3">
              {komentarzeDoWyswietlenia.map((komentarz) => (
                <div key={komentarz.id} className="flex gap-2">
                  <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-xs font-medium">
                    {komentarz.autorImie?.[0]}{komentarz.autorNazwisko?.[0]}
                  </div>
                  <div className="flex-1 bg-slate-700/50 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{komentarz.autorImie} {komentarz.autorNazwisko}</span>
                      <span className="text-xs text-slate-500">
                        {formatDistanceToNow(new Date(komentarz.data), { addSuffix: true, locale: pl })}
                      </span>
                    </div>
                    <p className="text-sm text-slate-300 mt-1">{komentarz.tresc}</p>
                  </div>
                </div>
              ))}
              
              {aktywnosc.komentarze.length > 2 && (
                <button
                  onClick={() => setPokazWszystkieKomentarze(!pokazWszystkieKomentarze)}
                  className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
                >
                  {pokazWszystkieKomentarze ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      Pokaż mniej
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      Zobacz wszystkie ({aktywnosc.komentarze.length})
                    </>
                  )}
                </button>
              )}
            </div>
          )}
          
          {/* Formularz nowego komentarza */}
          <div className="flex gap-2 mt-3 pt-3 border-t border-slate-700/30">
            <input
              type="text"
              value={nowyKomentarz}
              onChange={(e) => setNowyKomentarz(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleWyslijKomentarz()}
              placeholder="Napisz komentarz..."
              className="flex-1 bg-slate-700/50 border border-slate-600/50 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/50"
            />
            <button
              onClick={handleWyslijKomentarz}
              disabled={!nowyKomentarz.trim() || wysylanieKomentarza}
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-600 rounded-xl transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Główny komponent Activity Feed
export default function ActivityFeed({
  aktywnosci = [],
  onReakcja,
  onKomentarz,
  onLoadMore,
  loading = false,
  hasMore = false,
  compact = false,
}: ActivityFeedProps) {
  const [filtr, setFiltr] = useState<TypAktywnosci | 'wszystko'>('wszystko');
  
  const filtrowaneAktywnosci = filtr === 'wszystko' 
    ? aktywnosci 
    : aktywnosci.filter(a => a.typ === filtr);

  const typy: { value: TypAktywnosci | 'wszystko'; label: string; ikona: any }[] = [
    { value: 'wszystko', label: 'Wszystko', ikona: Sparkles },
    { value: 'kudos', label: 'Kudos', ikona: Heart },
    { value: 'odznaka', label: 'Odznaki', ikona: Trophy },
    { value: 'poziom_up', label: 'Awanse', ikona: Star },
    { value: 'audyt_zakonczony', label: 'Audyty', ikona: ClipboardCheck },
    { value: 'projekt_zakonczony', label: 'Projekty', ikona: Briefcase },
  ];

  if (compact) {
    return (
      <div className="space-y-2">
        {filtrowaneAktywnosci.slice(0, 5).map((aktywnosc) => (
          <AktywnoscKarta
            key={aktywnosc.id}
            aktywnosc={aktywnosc}
            compact
          />
        ))}
        {filtrowaneAktywnosci.length === 0 && (
          <p className="text-center text-slate-500 py-4 text-sm">
            Brak aktywności do wyświetlenia
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtry */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {typy.map(({ value, label, ikona: Ikona }) => (
          <button
            key={value}
            onClick={() => setFiltr(value)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
              filtr === value
                ? 'bg-blue-500 text-white'
                : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
            }`}
          >
            <Ikona className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>
      
      {/* Lista aktywności */}
      <div className="space-y-4">
        {filtrowaneAktywnosci.map((aktywnosc) => (
          <AktywnoscKarta
            key={aktywnosc.id}
            aktywnosc={aktywnosc}
            onReakcja={onReakcja}
            onKomentarz={onKomentarz}
          />
        ))}
        
        {filtrowaneAktywnosci.length === 0 && (
          <div className="text-center py-12">
            <Sparkles className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">Brak aktywności do wyświetlenia</p>
            <p className="text-sm text-slate-500 mt-1">
              Kiedy Ty lub Twoi współpracownicy wykonacie jakąś akcję, pojawi się tutaj
            </p>
          </div>
        )}
      </div>
      
      {/* Load more */}
      {hasMore && (
        <div className="text-center pt-4">
          <button
            onClick={onLoadMore}
            disabled={loading}
            className="px-6 py-3 bg-slate-700/50 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
                Ładowanie...
              </span>
            ) : (
              'Załaduj więcej'
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export { AktywnoscKarta };
