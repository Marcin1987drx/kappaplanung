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
  Coffee
} from 'lucide-react';
import { format, addDays, startOfWeek, isToday, isTomorrow, isPast } from 'date-fns';
import { pl } from 'date-fns/locale';

interface DashboardData {
  uzytkownik: {
    id: string;
    imie: string;
    nazwisko: string;
    stanowisko: string;
    email: string;
    avatar?: string;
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
};

// Kolory poziomów
const levelColors: { [key: number]: string } = {
  1: 'from-gray-400 to-gray-600',
  2: 'from-green-400 to-green-600',
  3: 'from-blue-400 to-blue-600',
  4: 'from-purple-400 to-purple-600',
  5: 'from-yellow-400 to-orange-500',
  6: 'from-red-400 to-pink-600',
  7: 'from-indigo-400 to-purple-700',
  8: 'from-cyan-400 to-blue-700',
  9: 'from-amber-400 to-red-600',
  10: 'from-yellow-300 via-yellow-500 to-yellow-700',
};

const levelNames: { [key: number]: string } = {
  1: 'Początkujący',
  2: 'Praktykant',
  3: 'Asystent',
  4: 'Specjalista',
  5: 'Ekspert',
  6: 'Mistrz',
  7: 'Senior',
  8: 'Lider',
  9: 'Legenda',
  10: 'Mistrz Wszechczasów',
};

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

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
  
  const xpProgress = gamifikacja ? Math.min(100, ((gamifikacja.xp % 100) / gamifikacja.xpDoNastepnego) * 100) : 0;
  const levelGradient = levelColors[Math.min(gamifikacja?.poziom || 1, 10)];
  const levelName = levelNames[Math.min(gamifikacja?.poziom || 1, 10)];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header z informacjami o użytkowniku */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* Avatar i info */}
            <div className="flex items-center gap-4">
              <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${levelGradient} flex items-center justify-center text-3xl font-bold shadow-lg shadow-blue-500/20`}>
                {uzytkownik.imie?.[0]}{uzytkownik.nazwisko?.[0]}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{uzytkownik.imie} {uzytkownik.nazwisko}</h1>
                <p className="text-slate-400">{uzytkownik.stanowisko}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r ${levelGradient} text-white`}>
                    Poziom {gamifikacja?.poziom || 1}
                  </span>
                  <span className="text-sm text-slate-400">{levelName}</span>
                </div>
              </div>
            </div>

            {/* XP Bar */}
            <div className="flex-1 w-full md:w-auto">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-slate-400 flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-500" />
                  {gamifikacja?.xp || 0} XP
                </span>
                <span className="text-slate-500">{gamifikacja?.xpDoNastepnego || 100} XP do następnego poziomu</span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className={`h-full bg-gradient-to-r ${levelGradient} transition-all duration-500`}
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>

            {/* Streak */}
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

        {/* Główna siatka */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Lewa kolumna - Grafik i czas pracy */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Czas pracy */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-400" />
                  Czas pracy
                </h2>
                <span className="text-sm text-slate-400">
                  {format(new Date(), "EEEE, d MMMM", { locale: pl })}
                </span>
              </div>
              
              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* Timer */}
                <div className="flex-1 text-center">
                  <div className={`text-5xl font-mono font-bold ${pracaAktywna ? 'text-green-400' : 'text-slate-400'}`}>
                    {czasPracy !== null ? formatCzasPracy(czasPracy) : '--:--:--'}
                  </div>
                  <p className="text-slate-400 mt-2">
                    {pracaAktywna ? 'Pracujesz...' : 'Nie pracujesz'}
                  </p>
                </div>

                {/* Przycisk Start/Stop */}
                <button
                  onClick={togglePraca}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-lg ${
                    pracaAktywna 
                      ? 'bg-red-500 hover:bg-red-600 shadow-red-500/30' 
                      : 'bg-green-500 hover:bg-green-600 shadow-green-500/30'
                  }`}
                >
                  {pracaAktywna ? (
                    <Square className="w-8 h-8" />
                  ) : (
                    <Play className="w-8 h-8 ml-1" />
                  )}
                </button>

                {/* Statystyki */}
                <div className="flex-1 grid grid-cols-2 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-semibold text-blue-400">
                      {formatMinuty(gamifikacja?.czasPracyMiesiac || 0)}
                    </p>
                    <p className="text-xs text-slate-400">Ten miesiąc</p>
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-purple-400">
                      {gamifikacja?.dniObecnosci || 0}
                    </p>
                    <p className="text-xs text-slate-400">Dni obecności</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Grafik ten tydzień */}
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-green-400" />
                  Twój grafik - ten tydzień
                </h2>
              </div>
              
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 7 }, (_, i) => {
                  const day = addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), i);
                  const dayStr = format(day, 'yyyy-MM-dd');
                  const przypisanie = grafikTenTydzien?.find(p => p.data?.startsWith(dayStr));
                  const isPastDay = isPast(day) && !isToday(day);
                  
                  return (
                    <div 
                      key={i}
                      className={`p-3 rounded-xl text-center transition-all ${
                        isToday(day) 
                          ? 'bg-blue-500/30 border-2 border-blue-500 ring-2 ring-blue-500/30' 
                          : isTomorrow(day)
                          ? 'bg-purple-500/20 border border-purple-500/50'
                          : isPastDay
                          ? 'bg-slate-700/30 opacity-60'
                          : 'bg-slate-700/50'
                      }`}
                    >
                      <p className="text-xs text-slate-400 mb-1">
                        {format(day, 'EEE', { locale: pl })}
                      </p>
                      <p className={`text-lg font-semibold ${isToday(day) ? 'text-blue-300' : ''}`}>
                        {format(day, 'd')}
                      </p>
                      {przypisanie ? (
                        <div className="mt-2">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                            przypisanie.zmiana === 1 ? 'bg-yellow-500/30 text-yellow-300' :
                            przypisanie.zmiana === 2 ? 'bg-orange-500/30 text-orange-300' :
                            'bg-indigo-500/30 text-indigo-300'
                          }`}>
                            {przypisanie.zmiana === 1 ? 'Rano' : przypisanie.zmiana === 2 ? 'Poł.' : 'Noc'}
                          </span>
                          <p className="text-xs text-slate-400 mt-1 truncate">
                            {przypisanie.projekt}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 mt-2">Wolne</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grafik następny tydzień */}
            {grafikNastepnyTydzien && grafikNastepnyTydzien.length > 0 && (
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-slate-700/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <ChevronRight className="w-5 h-5 text-purple-400" />
                    Następny tydzień
                  </h2>
                </div>
                
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: 7 }, (_, i) => {
                    const day = addDays(startOfWeek(addDays(new Date(), 7), { weekStartsOn: 1 }), i);
                    const dayStr = format(day, 'yyyy-MM-dd');
                    const przypisanie = grafikNastepnyTydzien?.find(p => p.data?.startsWith(dayStr));
                    
                    return (
                      <div 
                        key={i}
                        className="p-3 rounded-xl text-center bg-slate-700/30"
                      >
                        <p className="text-xs text-slate-400 mb-1">
                          {format(day, 'EEE', { locale: pl })}
                        </p>
                        <p className="text-lg font-semibold">
                          {format(day, 'd')}
                        </p>
                        {przypisanie ? (
                          <div className="mt-2">
                            <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                              przypisanie.zmiana === 1 ? 'bg-yellow-500/30 text-yellow-300' :
                              przypisanie.zmiana === 2 ? 'bg-orange-500/30 text-orange-300' :
                              'bg-indigo-500/30 text-indigo-300'
                            }`}>
                              {przypisanie.zmiana === 1 ? 'Rano' : przypisanie.zmiana === 2 ? 'Poł.' : 'Noc'}
                            </span>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 mt-2">-</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Prawa kolumna - Odznaki, Kudos, Ogłoszenia */}
          <div className="space-y-6">
            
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
                        
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900 rounded-lg text-xs opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                          <p className="font-semibold">{odznaka.nazwa}</p>
                          <p className="text-slate-400">{odznaka.opis}</p>
                        </div>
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
                    <option value="pomocny">🤝 Pomocna osoba</option>
                    <option value="innowator">💡 Innowator</option>
                    <option value="gracz_zespolowy">⚽ Gracz zespołowy</option>
                    <option value="mentor">🎓 Mentor</option>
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
