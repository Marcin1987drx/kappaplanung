'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  User,
  Calendar,
  Trophy,
  Bell,
  Clock,
  Heart,
  Star,
  Flame,
  Award,
  TrendingUp,
  Megaphone,
  ChevronRight,
  ChevronLeft,
  Play,
  Square,
  ThumbsUp,
  Send,
  CheckCircle,
  AlertTriangle,
  Gift,
  Zap,
  Target,
  Coffee,
  Activity,
  ListTodo,
  Sparkles,
  Medal,
  Crown
} from 'lucide-react';
import { format, addDays, startOfWeek, isToday, isTomorrow, isPast, getISOWeek, getYear } from 'date-fns';
import { pl } from 'date-fns/locale';
import ActivityFeed, { Aktywnosc } from '@/components/ActivityFeed';
import WeeklyTaskList, { ZadanieTygodniowe } from '@/components/WeeklyTaskList';
import PersonalWeeklyPlanner from '@/components/PersonalWeeklyPlanner';
import { znajdzPoziomDlaXP, pobierzNastepnyPoziom, obliczPostep, NAGRODY_XP, PoziomXP } from '@/data/poziomy-xp';

interface DashboardData {
  uzytkownik: {
    id: string;
    imie: string;
    nazwisko: string;
    stanowisko: string;
    email: string;
    avatar?: string;
    kolor?: string;
  };
  gamifikacja: {
    xp: number;
    poziom: number;
    xpDoNastepnego: number;
    aktualnyStreak: number;
    najdluzszyStreak: number;
    czasPracyMiesiac: number;
    czasPracyRok: number;
    dniObecnosci: number;
    ukonczonychAudytow: number;
    nadanychKudosow: number;
    otrzymanychKudosow: number;
  };
  odznaki: Array<{
    id: string;
    nazwa: string;
    opis: string;
    ikona: string;
    kolor: string;
    przyznano?: string;
    nowa?: boolean;
    wyroznienie?: boolean;
  }>;
  wszystkieOdznaki: Array<{
    id: string;
    nazwa: string;
    opis: string;
    ikona: string;
    kolor: string;
    wymaganie: string;
    zdobyta: boolean;
  }>;
  kudosOtrzymane: Array<{
    id: string;
    typ: string;
    wiadomosc?: string;
    odKogo: string;
    data: string;
  }>;
  grafikTenTydzien: Array<{
    id: string;
    data: string;
    zmiana: number;
    projekt: string;
  }>;
  grafikNastepnyTydzien: Array<{
    id: string;
    data: string;
    zmiana: number;
    projekt: string;
  }>;
  obecnosc: {
    dzisiaj?: {
      status: string;
      godzinaRozpoczecia?: string;
      godzinaZakonczenia?: string;
    };
    statystyki: {
      obecneDni: number;
      nieobecneDni: number;
      dni: number;
    };
  };
  ogloszenia: Array<{
    id: string;
    tytul: string;
    tresc: string;
    priorytet: string;
    autor: string;
    data: string;
    polubienia: number;
    polubione: boolean;
  }>;
  alerty: Array<{
    id: string;
    typ: string;
    tytul: string;
    tresc: string;
    data: string;
    przeczytane: boolean;
  }>;
  zamianyOczekujace: number;
  wniosekUrlopOczekujacy: boolean;
}

// Mapowanie ikon do nazw
const iconMap: { [key: string]: any } = {
  'trophy': Trophy,
  'star': Star,
  'flame': Flame,
  'award': Award,
  'heart': Heart,
  'zap': Zap,
  'target': Target,
  'coffee': Coffee,
  'check-circle': CheckCircle,
  'trending-up': TrendingUp,
  'gift': Gift,
  'medal': Medal,
  'crown': Crown,
};

// Tab aktywny na dashboardzie
type TabDashboard = 'przeglad' | 'planer' | 'aktywnosc' | 'zadania';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [czasPracy, setCzasPracy] = useState<number | null>(null);
  const [pracaAktywna, setPracaAktywna] = useState(false);
  const [kudosTarget, setKudosTarget] = useState('');
  const [kudosMessage, setKudosMessage] = useState('');
  const [kudosType, setKudosType] = useState('swietna_robota');
  const [showKudosModal, setShowKudosModal] = useState(false);
  const [wspolpracownicy, setWspolpracownicy] = useState<any[]>([]);
  const [aktywnyTab, setAktywnyTab] = useState<TabDashboard>('przeglad');
  
  // Dane dla nowych komponentów
  const [aktywnosci, setAktywnosci] = useState<Aktywnosc[]>([]);
  const [zadania, setZadania] = useState<ZadanieTygodniowe[]>([]);
  const [ladowanieAktywnosci, setLadowanieAktywnosci] = useState(false);
  const [ladowanieZadan, setLadowanieZadan] = useState(false);
  
  // Poziom XP - nowy system
  const [poziomInfo, setPoziomInfo] = useState<PoziomXP | null>(null);

  // Pobierz dane dashboard
  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = '/auth/logowanie';
          return;
        }
        throw new Error('Błąd pobierania danych');
      }
      const json = await res.json();
      setData(json);
      
      // Oblicz poziom na podstawie XP
      if (json.gamifikacja?.xp !== undefined) {
        const poziom = znajdzPoziomDlaXP(json.gamifikacja.xp);
        setPoziomInfo(poziom);
      }
      
      // Sprawdź czy jest aktywna praca
      if (json.obecnosc?.dzisiaj?.godzinaRozpoczecia && !json.obecnosc?.dzisiaj?.godzinaZakonczenia) {
        setPracaAktywna(true);
        const start = new Date(json.obecnosc.dzisiaj.godzinaRozpoczecia);
        setCzasPracy(Math.floor((Date.now() - start.getTime()) / 1000));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wystąpił błąd');
    } finally {
      setLoading(false);
    }
  }, []);

  // Pobierz aktywności
  const fetchAktywnosci = useCallback(async () => {
    setLadowanieAktywnosci(true);
    try {
      const res = await fetch('/api/aktywnosci?limit=20');
      if (res.ok) {
        const json = await res.json();
        setAktywnosci(json.aktywnosci || []);
      }
    } catch (e) {
      console.error('Błąd pobierania aktywności:', e);
    } finally {
      setLadowanieAktywnosci(false);
    }
  }, []);

  // Pobierz zadania
  const fetchZadania = useCallback(async () => {
    setLadowanieZadan(true);
    try {
      const res = await fetch(`/api/zadania?rok=${getYear(new Date())}&tydzien=${getISOWeek(new Date())}`);
      if (res.ok) {
        const json = await res.json();
        setZadania(json.zadania || []);
      }
    } catch (e) {
      console.error('Błąd pobierania zadań:', e);
    } finally {
      setLadowanieZadan(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchAktywnosci();
    fetchZadania();
  }, [fetchData, fetchAktywnosci, fetchZadania]);

  // Timer dla czasu pracy
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (pracaAktywna && czasPracy !== null) {
      interval = setInterval(() => {
        setCzasPracy(prev => (prev ?? 0) + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [pracaAktywna, czasPracy]);

  // Pobierz współpracowników do kudosów
  useEffect(() => {
    async function fetchWspolpracownicy() {
      try {
        const res = await fetch('/api/uzytkownicy');
        if (res.ok) {
          const users = await res.json();
          setWspolpracownicy(users.filter((u: any) => u.id !== data?.uzytkownik?.id));
        }
      } catch (e) {}
    }
    if (data?.uzytkownik?.id) {
      fetchWspolpracownicy();
    }
  }, [data?.uzytkownik?.id]);

  // Start/Stop pracy
  const togglePraca = async () => {
    try {
      const res = await fetch('/api/obecnosc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ akcja: pracaAktywna ? 'stop' : 'start' }),
      });
      
      if (res.ok) {
        if (pracaAktywna) {
          setPracaAktywna(false);
          setCzasPracy(null);
        } else {
          setPracaAktywna(true);
          setCzasPracy(0);
        }
        fetchData();
      }
    } catch (e) {
      console.error('Błąd rejestracji czasu:', e);
    }
  };

  // Wyślij kudos
  const sendKudos = async () => {
    if (!kudosTarget) return;
    
    try {
      const res = await fetch('/api/kudos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doKogoId: kudosTarget,
          typ: kudosType,
          wiadomosc: kudosMessage,
        }),
      });
      
      if (res.ok) {
        setShowKudosModal(false);
        setKudosTarget('');
        setKudosMessage('');
        fetchData();
        fetchAktywnosci();
      }
    } catch (e) {
      console.error('Błąd wysyłania kudos:', e);
    }
  };

  // Polub ogłoszenie
  const toggleLike = async (ogloszenieId: string) => {
    try {
      await fetch('/api/ogloszenia', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ogloszenieId, akcja: 'like' }),
      });
      fetchData();
    } catch (e) {
      console.error('Błąd polubienia:', e);
    }
  };

  // Obsługa zadań
  const handleDodajZadanie = async (zadanie: Omit<ZadanieTygodniowe, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await fetch('/api/zadania', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(zadanie),
      });
      fetchZadania();
    } catch (e) {
      console.error('Błąd dodawania zadania:', e);
    }
  };

  const handleZmienStatus = async (id: string, status: string) => {
    try {
      await fetch('/api/zadania', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, akcja: 'zmien_status', status }),
      });
      fetchZadania();
    } catch (e) {
      console.error('Błąd zmiany statusu:', e);
    }
  };

  const handlePrzenosZadanie = async (id: string, doRoku: number, doTygodnia: number) => {
    try {
      await fetch('/api/zadania', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, akcja: 'przenos', doRoku, doTygodnia }),
      });
      fetchZadania();
    } catch (e) {
      console.error('Błąd przenoszenia zadania:', e);
    }
  };

  const formatCzasPracy = (sekundy: number): string => {
    const h = Math.floor(sekundy / 3600);
    const m = Math.floor((sekundy % 3600) / 60);
    const s = sekundy % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatMinuty = (minuty: number): string => {
    const h = Math.floor(minuty / 60);
    const m = minuty % 60;
    return `${h}h ${m}m`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="text-slate-400">Ładowanie dashboardu...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-6 max-w-md">
          <h2 className="text-red-400 font-semibold mb-2">Błąd</h2>
          <p className="text-slate-300">{error || 'Nie można załadować danych'}</p>
          <button 
            onClick={fetchData}
            className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-300"
          >
            Spróbuj ponownie
          </button>
        </div>
      </div>
    );
  }

  const { uzytkownik, gamifikacja, odznaki, kudosOtrzymane, grafikTenTydzien, grafikNastepnyTydzien, ogloszenia, alerty, obecnosc } = data;
  
  // Użyj nowego systemu poziomów
  const xpProgress = poziomInfo ? obliczPostep(gamifikacja?.xp || 0) : 0;
  const nastepnyPoziom = poziomInfo ? pobierzNastepnyPoziom(poziomInfo.poziom) : null;
  const levelGradient = poziomInfo?.kolor || 'from-gray-400 to-gray-600';
  const levelName = poziomInfo?.nazwaKompletna || 'Kandydat I';
  const levelIkona = poziomInfo?.ikona || '👤';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header z informacjami o użytkowniku - NOWY DESIGN */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* Avatar i info */}
            <div className="flex items-center gap-4">
              <div className={`relative w-20 h-20 rounded-full bg-gradient-to-br ${levelGradient} flex items-center justify-center text-3xl font-bold shadow-lg shadow-blue-500/20`}>
                {uzytkownik.imie?.[0]}{uzytkownik.nazwisko?.[0]}
                {/* Badge poziomu */}
                <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-slate-800 rounded-full flex items-center justify-center border-2 border-slate-700 text-sm">
                  {levelIkona}
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold">{uzytkownik.imie} {uzytkownik.nazwisko}</h1>
                <p className="text-slate-400">{uzytkownik.stanowisko}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r ${levelGradient} text-white`}>
                    Poziom {poziomInfo?.poziom || 1}
                  </span>
                  <span className="text-sm text-slate-400">{levelName}</span>
                  <span className="text-xs text-slate-500">({poziomInfo?.kategoria || 'początkujący'})</span>
                </div>
              </div>
            </div>

            {/* XP Bar - NOWY */}
            <div className="flex-1 w-full md:w-auto">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-slate-400 flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-500" />
                  {gamifikacja?.xp || 0} XP
                </span>
                <span className="text-slate-500">
                  {nastepnyPoziom 
                    ? `${nastepnyPoziom.xpWymagane - (gamifikacja?.xp || 0)} XP do ${nastepnyPoziom.nazwaKompletna}`
                    : 'Maksymalny poziom!'
                  }
                </span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className={`h-full bg-gradient-to-r ${levelGradient} transition-all duration-500`}
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                <span>Poziom {poziomInfo?.poziom || 1}</span>
                <span>{xpProgress}%</span>
                <span>Poziom {(poziomInfo?.poziom || 0) + 1}</span>
              </div>
            </div>

            {/* Streak i statystyki */}
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="flex items-center gap-1 text-orange-500">
                  <Flame className="w-6 h-6" />
                  <span className="text-3xl font-bold">{gamifikacja?.aktualnyStreak || 0}</span>
                </div>
                <p className="text-xs text-slate-400">Seria dni</p>
              </div>
              {(gamifikacja?.najdluzszyStreak || 0) > 0 && (
                <div className="text-center border-l border-slate-600 pl-4">
                  <div className="text-slate-400 text-lg font-medium">
                    {gamifikacja?.najdluzszyStreak}
                  </div>
                  <p className="text-xs text-slate-500">Rekord</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabs nawigacji */}
        <div className="flex gap-2 bg-slate-800/30 p-1 rounded-xl">
          <button
            onClick={() => setAktywnyTab('przeglad')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              aktywnyTab === 'przeglad'
                ? 'bg-blue-500 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Przegląd
          </button>
          <button
            onClick={() => setAktywnyTab('planer')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              aktywnyTab === 'planer'
                ? 'bg-blue-500 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Mój planer
          </button>
          <button
            onClick={() => setAktywnyTab('aktywnosc')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              aktywnyTab === 'aktywnosc'
                ? 'bg-blue-500 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Activity className="w-4 h-4" />
            Aktywność
          </button>
          <button
            onClick={() => setAktywnyTab('zadania')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
              aktywnyTab === 'zadania'
                ? 'bg-blue-500 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <ListTodo className="w-4 h-4" />
            Moje zadania
          </button>
        </div>

        {/* TAB: Przegląd */}
        {aktywnyTab === 'przeglad' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Lewa kolumna - Grafik */}
            <div className="lg:col-span-2 space-y-6">

              {/* Zadania do zrobienia */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <ListTodo className="w-5 h-5 text-green-400" />
                    Do zrobienia
                  </h2>
                  <button
                    onClick={() => setAktywnyTab('planer')}
                    className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
                  >
                    Zaplanuj tydzień
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Lista zadań z grafiku i planera */}
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {/* Zadania z grafiku (audyty) */}
                  {grafikTenTydzien?.filter(g => {
                    const dayDate = new Date(g.data);
                    return isToday(dayDate) || dayDate > new Date();
                  }).map((przypisanie, idx) => (
                    <div 
                      key={`grafik-${przypisanie.id || idx}`}
                      className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700/70 transition-colors cursor-pointer"
                      onClick={() => setAktywnyTab('planer')}
                    >
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        przypisanie.zmiana === 1 ? 'bg-yellow-500/20' :
                        przypisanie.zmiana === 2 ? 'bg-orange-500/20' :
                        'bg-indigo-500/20'
                      }`}>
                        <Calendar className={`w-5 h-5 ${
                          przypisanie.zmiana === 1 ? 'text-yellow-400' :
                          przypisanie.zmiana === 2 ? 'text-orange-400' :
                          'text-indigo-400'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-slate-200 truncate">
                            {przypisanie.projekt}
                          </p>
                          <span className={`px-1.5 py-0.5 rounded text-xs ${
                            przypisanie.zmiana === 1 ? 'bg-yellow-500/30 text-yellow-300' :
                            przypisanie.zmiana === 2 ? 'bg-orange-500/30 text-orange-300' :
                            'bg-indigo-500/30 text-indigo-300'
                          }`}>
                            Zm. {przypisanie.zmiana}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">
                          {format(new Date(przypisanie.data), 'EEEE, d MMM', { locale: pl })}
                          {isToday(new Date(przypisanie.data)) && (
                            <span className="ml-2 text-green-400">• Dziś</span>
                          )}
                          {isTomorrow(new Date(przypisanie.data)) && (
                            <span className="ml-2 text-purple-400">• Jutro</span>
                          )}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    </div>
                  ))}
                  
                  {/* Zadania z planera */}
                  {zadania?.filter(z => z.status !== 'wykonane').slice(0, 10).map((zadanie) => (
                    <div 
                      key={`zadanie-${zadanie.id}`}
                      className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700/70 transition-colors cursor-pointer group"
                      onClick={() => setAktywnyTab('planer')}
                    >
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        zadanie.kategoria === 'audyt' ? 'bg-blue-500/20' :
                        zadanie.kategoria === 'dokumenty' ? 'bg-purple-500/20' :
                        zadanie.kategoria === 'szkolenie' ? 'bg-green-500/20' :
                        zadanie.kategoria === 'spotkanie' ? 'bg-pink-500/20' :
                        'bg-slate-500/20'
                      }`}>
                        {zadanie.kategoria === 'audyt' ? (
                          <Target className="w-5 h-5 text-blue-400" />
                        ) : zadanie.kategoria === 'dokumenty' ? (
                          <Activity className="w-5 h-5 text-purple-400" />
                        ) : zadanie.kategoria === 'szkolenie' ? (
                          <Trophy className="w-5 h-5 text-green-400" />
                        ) : zadanie.kategoria === 'spotkanie' ? (
                          <Coffee className="w-5 h-5 text-pink-400" />
                        ) : (
                          <ListTodo className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-slate-200 truncate">
                            {zadanie.tytul}
                          </p>
                          {zadanie.priorytet === 'wysoki' && (
                            <span className="px-1.5 py-0.5 rounded text-xs bg-red-500/30 text-red-300">
                              Pilne
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 truncate">
                          {zadanie.opis || zadanie.projektNazwa || 'Zadanie'}
                          {zadanie.dzienTygodnia !== null && zadanie.dzienTygodnia !== undefined && (
                            <span className="ml-2">• {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'][zadanie.dzienTygodnia]}</span>
                          )}
                        </p>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleZmienStatus(zadanie.id, 'wykonane'); }}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-green-500/20 hover:bg-green-500/30 text-green-400 transition-all"
                        title="Oznacz jako wykonane"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  
                  {/* Komunikat gdy brak zadań */}
                  {(!grafikTenTydzien || grafikTenTydzien.filter(g => {
                    const dayDate = new Date(g.data);
                    return isToday(dayDate) || dayDate > new Date();
                  }).length === 0) && (!zadania || zadania.filter(z => z.status !== 'wykonane').length === 0) && (
                    <div className="text-center py-8 text-slate-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p className="font-medium">Wszystko zrobione!</p>
                      <p className="text-sm mt-1">Brak zadań do wykonania</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Ostatnia aktywność - mini feed */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Activity className="w-5 h-5 text-cyan-400" />
                    Ostatnia aktywność
                  </h2>
                  <button
                    onClick={() => setAktywnyTab('aktywnosc')}
                    className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
                  >
                    Zobacz więcej
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                
                <ActivityFeed aktywnosci={aktywnosci.slice(0, 5)} compact />
              </div>
            </div>

            {/* Prawa kolumna - Odznaki, Kudos, Ogłoszenia */}
            <div className="space-y-6">
              
              {/* Nagrody XP */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-yellow-400" />
                    Zdobądź XP
                  </h2>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Przeprowadź audyt</span>
                    <span className="text-green-400 font-medium">+{NAGRODY_XP.AUDYT_PRZEPROWADZONY} XP</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Dodaj dokument</span>
                    <span className="text-blue-400 font-medium">+{NAGRODY_XP.DOKUMENT_DODANY} XP</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Wyślij kudos</span>
                    <span className="text-pink-400 font-medium">+{NAGRODY_XP.KUDOS_WYSLANE} XP</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Obecność dzienna</span>
                    <span className="text-cyan-400 font-medium">+{NAGRODY_XP.OBECNOSC_DZIENNA} XP</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Streak 7 dni</span>
                    <span className="text-orange-400 font-medium">+{NAGRODY_XP.STREAK_7_DNI} XP</span>
                  </div>
                </div>
              </div>
              
              {/* Odznaki */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-yellow-400" />
                    Odznaki ({odznaki?.length || 0})
                  </h2>
                </div>
                
                {odznaki && odznaki.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {odznaki.slice(0, 8).map((odznaka) => {
                      const Icon = iconMap[odznaka.ikona] || Award;
                      return (
                        <div 
                          key={odznaka.id}
                          className={`relative group w-14 h-14 rounded-xl flex items-center justify-center transition-all hover:scale-110 ${
                            odznaka.nowa ? 'animate-pulse ring-2 ring-yellow-400' : ''
                          }`}
                          style={{ backgroundColor: `${odznaka.kolor}30` }}
                          title={`${odznaka.nazwa}: ${odznaka.opis}`}
                        >
                          <Icon className="w-7 h-7" style={{ color: odznaka.kolor }} />
                          {odznaka.nowa && (
                            <span className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-slate-400 text-sm">Jeszcze nie masz żadnych odznak. Działaj!</p>
                )}
              </div>

              {/* Kudos */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Heart className="w-5 h-5 text-pink-400" />
                    Kudos
                  </h2>
                  <button 
                    onClick={() => setShowKudosModal(true)}
                    className="px-3 py-1.5 bg-pink-500/20 hover:bg-pink-500/30 rounded-lg text-pink-300 text-sm flex items-center gap-1"
                  >
                    <Send className="w-4 h-4" />
                    Wyślij
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-green-500/10 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-green-400">{gamifikacja?.otrzymanychKudosow || 0}</p>
                    <p className="text-xs text-slate-400">Otrzymanych</p>
                  </div>
                  <div className="bg-pink-500/10 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-pink-400">{gamifikacja?.nadanychKudosow || 0}</p>
                    <p className="text-xs text-slate-400">Wysłanych</p>
                  </div>
                </div>

                {kudosOtrzymane && kudosOtrzymane.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400 mb-2">Ostatnie kudosy:</p>
                    {kudosOtrzymane.slice(0, 3).map((kudos) => (
                      <div key={kudos.id} className="bg-slate-700/30 rounded-lg p-2 text-sm">
                        <div className="flex items-center gap-2">
                          <ThumbsUp className="w-4 h-4 text-pink-400" />
                          <span className="font-medium">{kudos.odKogo}</span>
                        </div>
                        {kudos.wiadomosc && (
                          <p className="text-slate-400 text-xs mt-1">„{kudos.wiadomosc}"</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ogłoszenia */}
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Megaphone className="w-5 h-5 text-cyan-400" />
                    Ogłoszenia
                  </h2>
                </div>
                
                {ogloszenia && ogloszenia.length > 0 ? (
                  <div className="space-y-3">
                    {ogloszenia.slice(0, 3).map((og) => (
                      <div 
                        key={og.id} 
                        className={`p-3 rounded-xl ${
                          og.priorytet === 'wysoki' 
                            ? 'bg-red-500/10 border border-red-500/30' 
                            : og.priorytet === 'normalny'
                            ? 'bg-slate-700/30'
                            : 'bg-slate-700/20'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-medium text-sm">{og.tytul}</h3>
                            <p className="text-xs text-slate-400 mt-1 line-clamp-2">{og.tresc}</p>
                          </div>
                          <button
                            onClick={() => toggleLike(og.id)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              og.polubione ? 'bg-pink-500/30 text-pink-300' : 'hover:bg-slate-600/50 text-slate-400'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${og.polubione ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                          <span>{og.autor}</span>
                          <span className="flex items-center gap-1">
                            <Heart className="w-3 h-3" /> {og.polubienia}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-sm">Brak nowych ogłoszeń</p>
                )}
              </div>

              {/* Alerty */}
              {alerty && alerty.length > 0 && (
                <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                      <Bell className="w-5 h-5 text-yellow-400" />
                      Alerty ({alerty.filter(a => !a.przeczytane).length})
                    </h2>
                  </div>
                  
                  <div className="space-y-2">
                    {alerty.slice(0, 5).map((alert) => (
                      <div 
                        key={alert.id}
                        className={`p-3 rounded-lg flex items-start gap-3 ${
                          alert.przeczytane ? 'bg-slate-700/20' : 'bg-yellow-500/10 border border-yellow-500/30'
                        }`}
                      >
                        <AlertTriangle className={`w-4 h-4 mt-0.5 ${
                          alert.przeczytane ? 'text-slate-500' : 'text-yellow-400'
                        }`} />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{alert.tytul}</p>
                          <p className="text-xs text-slate-400">{alert.tresc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: Mój Planer */}
        {aktywnyTab === 'planer' && (
          <PersonalWeeklyPlanner className="h-[calc(100vh-280px)] min-h-[500px]" />
        )}

        {/* TAB: Aktywność */}
        {aktywnyTab === 'aktywnosc' && (
          <div className="max-w-3xl mx-auto">
            <ActivityFeed 
              aktywnosci={aktywnosci}
              onReakcja={async (aktywnoscId, typ) => {
                await fetch('/api/aktywnosci', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ aktywnoscId, akcja: 'reakcja', typ }),
                });
              }}
              onKomentarz={async (aktywnoscId, tresc) => {
                await fetch('/api/aktywnosci', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ aktywnoscId, akcja: 'komentarz', tresc }),
                });
                fetchAktywnosci();
              }}
              loading={ladowanieAktywnosci}
              hasMore={aktywnosci.length >= 20}
              onLoadMore={async () => {
                // Załaduj więcej
              }}
            />
          </div>
        )}

        {/* TAB: Zadania */}
        {aktywnyTab === 'zadania' && (
          <div className="max-w-4xl mx-auto">
            <WeeklyTaskList 
              zadania={zadania}
              onDodajZadanie={handleDodajZadanie}
              onZmienStatus={handleZmienStatus as any}
              onPrzenosZadanie={handlePrzenosZadanie}
              onUsunZadanie={async (id) => {
                await fetch(`/api/zadania?id=${id}`, { method: 'DELETE' });
                fetchZadania();
              }}
            />
          </div>
        )}

        {/* Modal Kudos */}
        {showKudosModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 rounded-2xl p-6 max-w-md w-full border border-slate-700">
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Heart className="w-5 h-5 text-pink-400" />
                Wyślij Kudos
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Komu?</label>
                  <select
                    value={kudosTarget}
                    onChange={(e) => setKudosTarget(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="">Wybierz osobę...</option>
                    {wspolpracownicy.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.imie} {u.nazwisko}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-1">Typ</label>
                  <select
                    value={kudosType}
                    onChange={(e) => setKudosType(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="swietna_robota">🌟 Świetna robota!</option>
                    <option value="pomocna_dlon">🤝 Pomocna osoba</option>
                    <option value="inspiracja">💡 Innowator</option>
                    <option value="team_player">⚽ Gracz zespołowy</option>
                    <option value="problem_solver">🧠 Problem solver</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-1">Wiadomość (opcjonalnie)</label>
                  <textarea
                    value={kudosMessage}
                    onChange={(e) => setKudosMessage(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white resize-none"
                    rows={3}
                    placeholder="Dlaczego ta osoba zasługuje na kudos?"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowKudosModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors"
                >
                  Anuluj
                </button>
                <button
                  onClick={sendKudos}
                  disabled={!kudosTarget}
                  className="px-4 py-2 rounded-lg bg-pink-500 hover:bg-pink-600 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Wyślij
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
