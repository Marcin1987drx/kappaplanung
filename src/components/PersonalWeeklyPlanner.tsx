'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  format,
  startOfWeek,
  addDays,
  addWeeks,
  subWeeks,
  isSameDay,
  getWeek,
  getYear,
} from 'date-fns';
import { pl } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  CheckCircle2,
  Plus,
  X,
  ClipboardList,
  Loader2,
  Filter,
  FolderOpen,
  ExternalLink,
  Wrench,
  Wand2,
  Sparkles,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

// Typy
interface ZadaniePlanera {
  id: string;
  tytul: string;
  opis?: string;
  priorytet: string;
  status: string;
  kategoria: string;
  rok: number;
  tydzien: number;
  dzienTygodnia?: number | null;
  kolejnosc: number;
  projektId?: string;
  projektNazwa?: string;
  czescId?: string;
  czescNazwa?: string;
  zmiana?: number;
  iloscDoWykonania?: number;
  iloscWykonana?: number;
  powiazanyUrl?: string;
}

interface CzescProjektu {
  id: string;
  nazwa: string;
  sapNumer?: string;
  iloscAudyt: number;
  czasAudyt: number;
  iloscPrzyczepnosc: number;
  czasPrzyczepnosc: number;
  wykonaneAudyty?: number;
}

interface ProjektZGrafiku {
  id: string;
  nazwa: string;
  klient: string;
  zmiana: number;
  typZadania: string;
  czesci: CzescProjektu[];
}

interface Props {
  className?: string;
}

// Nazwy dni
const DNI_KROTKIE = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];
const DNI_TYGODNIA = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];

// Globalny storage dla drag data (żeby uniknąć state updates podczas drag)
let globalDragData: {
  type: 'kafelek-audyt' | 'kafelek-przyczepnosc' | 'zadanie';
  data: any;
} | null = null;

export default function PersonalWeeklyPlanner({ className = '' }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [zadania, setZadania] = useState<ZadaniePlanera[]>([]);
  const [projektyZGrafiku, setProjektyZGrafiku] = useState<ProjektZGrafiku[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filtrProjekt, setFiltrProjekt] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState<{ dzien: number | null } | null>(null);
  const [dropTargetDay, setDropTargetDay] = useState<number | null>(null);

  const uzytkownikId = (session?.user as any)?.uzytkownikId;

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekNumber = getWeek(currentDate, { weekStartsOn: 1 });
  const year = getYear(currentDate);

  // Pobierz dane
  const fetchData = useCallback(async () => {
    if (!uzytkownikId) return;

    setLoading(true);
    try {
      const zadaniaRes = await fetch(`/api/planer?rok=${year}&tydzien=${weekNumber}`);
      if (zadaniaRes.ok) {
        const data = await zadaniaRes.json();
        setZadania(data.zadania || []);
      }

      const przypisaniaRes = await fetch(
        `/api/przypisania?rok=${year}&tydzien=${weekNumber}&uzytkownikId=${uzytkownikId}`
      );
      if (przypisaniaRes.ok) {
        const przypisania = await przypisaniaRes.json();
        const projektyMap = new Map<string, ProjektZGrafiku>();

        for (const p of przypisania) {
          if (!projektyMap.has(p.projektId)) {
            const projektRes = await fetch(`/api/projekty/${p.projektId}`);
            if (projektRes.ok) {
              const projekt = await projektRes.json();
              projektyMap.set(p.projektId, {
                id: projekt.id,
                nazwa: projekt.nazwa,
                klient: projekt.klient,
                zmiana: p.zmiana,
                typZadania: p.typZadania,
                czesci: projekt.czesci || [],
              });
            }
          }
        }

        setProjektyZGrafiku(Array.from(projektyMap.values()));
      }
    } catch (e) {
      console.error('Błąd pobierania danych:', e);
    } finally {
      setLoading(false);
    }
  }, [year, weekNumber, uzytkownikId]);

  useEffect(() => {
    if (uzytkownikId) {
      fetchData();
    }
  }, [fetchData, uzytkownikId]);

  // Grupuj zadania według dnia
  const zadaniaWgDnia = useMemo(() => {
    const grouped: Record<number | 'backlog', ZadaniePlanera[]> = {
      backlog: [],
      0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    };

    zadania.forEach((z) => {
      if (z.dzienTygodnia === null || z.dzienTygodnia === undefined) {
        grouped.backlog.push(z);
      } else if (grouped[z.dzienTygodnia] !== undefined) {
        grouped[z.dzienTygodnia].push(z);
      }
    });

    return grouped;
  }, [zadania]);

  // Generuj kafelki audytów (tylko audyty - przyczepność będzie osobno)
  // Liczymy ile zadań z danej części jest już zaplanowanych w tym tygodniu
  const kafelkiAudytow = useMemo(() => {
    const kafelki: Array<{
      id: string;
      czescId: string;
      czescNazwa: string;
      projektId: string;
      projektNazwa: string;
      klient: string;
      zmiana: number;
      iloscCalkowita: number;
      zaplanowane: number; // ile jest już w planerze (w tym tygodniu)
      pozostalo: number; // iloscCalkowita - zaplanowane
    }> = [];

    projektyZGrafiku.forEach((projekt) => {
      projekt.czesci.forEach((czesc) => {
        if (czesc.iloscAudyt > 0) {
          // Policz ile zadań dla tej części jest już zaplanowanych
          const zaplanowaneZadania = zadania.filter(
            (z) => z.czescId === czesc.id && z.kategoria === 'audyt'
          ).length;
          
          const pozostalo = czesc.iloscAudyt - zaplanowaneZadania;
          
          kafelki.push({
            id: `audyt-${czesc.id}`,
            czescId: czesc.id,
            czescNazwa: czesc.nazwa,
            projektId: projekt.id,
            projektNazwa: projekt.nazwa,
            klient: projekt.klient,
            zmiana: projekt.zmiana,
            iloscCalkowita: czesc.iloscAudyt,
            zaplanowane: zaplanowaneZadania,
            pozostalo: pozostalo,
          });
        }
      });
    });

    return kafelki;
  }, [projektyZGrafiku, zadania]);

  // Generuj kafelki przyczepności
  const kafelkiPrzyczepnosci = useMemo(() => {
    const kafelki: Array<{
      id: string;
      czescId: string;
      czescNazwa: string;
      projektId: string;
      projektNazwa: string;
      klient: string;
      zmiana: number;
      iloscCalkowita: number;
      zaplanowane: number;
      pozostalo: number;
    }> = [];

    projektyZGrafiku.forEach((projekt) => {
      projekt.czesci.forEach((czesc) => {
        if (czesc.iloscPrzyczepnosc > 0) {
          // Policz ile zadań przyczepności dla tej części jest już zaplanowanych
          const zaplanowaneZadania = zadania.filter(
            (z) => z.czescId === czesc.id && z.kategoria === 'przyczepnosc'
          ).length;
          
          const pozostalo = czesc.iloscPrzyczepnosc - zaplanowaneZadania;
          
          kafelki.push({
            id: `przyczepnosc-${czesc.id}`,
            czescId: czesc.id,
            czescNazwa: czesc.nazwa,
            projektId: projekt.id,
            projektNazwa: projekt.nazwa,
            klient: projekt.klient,
            zmiana: projekt.zmiana,
            iloscCalkowita: czesc.iloscPrzyczepnosc,
            zaplanowane: zaplanowaneZadania,
            pozostalo: pozostalo,
          });
        }
      });
    });

    return kafelki;
  }, [projektyZGrafiku, zadania]);

  // Filtrowane kafelki
  const filteredKafelki = useMemo(() => {
    if (filtrProjekt === 'all') return kafelkiAudytow;
    return kafelkiAudytow.filter((k) => k.projektId === filtrProjekt);
  }, [kafelkiAudytow, filtrProjekt]);

  // Filtrowane kafelki przyczepności
  const filteredKafelkiPrzyczepnosci = useMemo(() => {
    if (filtrProjekt === 'all') return kafelkiPrzyczepnosci;
    return kafelkiPrzyczepnosci.filter((k) => k.projektId === filtrProjekt);
  }, [kafelkiPrzyczepnosci, filtrProjekt]);

  // API
  const updateZadanie = async (id: string, updates: Partial<ZadaniePlanera>) => {
    setSaving(true);
    try {
      await fetch('/api/planer', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...updates }),
      });
    } catch (e) {
      console.error('Błąd aktualizacji:', e);
    } finally {
      setSaving(false);
    }
  };

  const deleteZadanie = async (id: string) => {
    try {
      await fetch('/api/planer', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      setZadania((prev) => prev.filter((z) => z.id !== id));
    } catch (e) {
      console.error('Błąd usuwania:', e);
    }
  };

  // Utwórz zadanie z kafelka - tworzy JEDNO zadanie (1 sztuka)
  const createZadanieZKafelka = async (
    kafelek: typeof kafelkiAudytow[0], 
    dzien: number | null,
    typ: 'audyt' | 'przyczepnosc' = 'audyt'
  ) => {
    if (kafelek.pozostalo <= 0) return;

    const typLabel = typ === 'audyt' ? 'Audyt' : 'Przyczepność';
    
    setSaving(true);
    try {
      const res = await fetch('/api/planer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tytul: `${typLabel}: ${kafelek.czescNazwa}`,
          opis: `${kafelek.projektNazwa} - ${kafelek.klient} • Zmiana ${kafelek.zmiana}`,
          kategoria: typ,
          priorytet: 'normalny',
          status: 'do_zrobienia',
          projektId: kafelek.projektId,
          czescId: kafelek.czescId,
          projektNazwa: kafelek.projektNazwa,
          czescNazwa: kafelek.czescNazwa,
          zmiana: kafelek.zmiana,
          dzienTygodnia: dzien,
          kolejnosc: 0,
          rok: year,
          tydzien: weekNumber,
          iloscDoWykonania: 1, // Zawsze 1 sztuka per zadanie
          iloscWykonana: 0,
          powiazanyUrl: `/projekty?id=${kafelek.projektId}`,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setZadania((prev) => [...prev, created]);
      }
    } catch (e) {
      console.error('Błąd tworzenia:', e);
    } finally {
      setSaving(false);
    }
  };

  // ========== HTML5 DRAG & DROP (bez React state podczas drag) ==========

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>, 
    type: 'kafelek-audyt' | 'kafelek-przyczepnosc' | 'zadanie', 
    data: any
  ) => {
    // Zapisz dane w globalnej zmiennej (nie w state!)
    globalDragData = { type, data };
    
    // HTML5 drag data
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ type, id: data.id }));
    
    // Dodaj klasę do przeciąganego elementu
    (e.target as HTMLElement).style.opacity = '0.5';
  };

  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    // Reset
    globalDragData = null;
    setDropTargetDay(null);
    (e.target as HTMLElement).style.opacity = '1';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>, dzien: number | null) => {
    e.preventDefault();
    setDropTargetDay(dzien);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    // Sprawdź czy opuszczamy element (nie wchodzimy w child)
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    
    if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
      setDropTargetDay(null);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>, dzien: number | null) => {
    e.preventDefault();
    setDropTargetDay(null);

    if (!globalDragData) return;

    const { type, data } = globalDragData;

    if (type === 'kafelek-audyt') {
      await createZadanieZKafelka(data, dzien, 'audyt');
    } else if (type === 'kafelek-przyczepnosc') {
      await createZadanieZKafelka(data, dzien, 'przyczepnosc');
    } else if (type === 'zadanie') {
      const zadanie = data as ZadaniePlanera;
      if (zadanie.dzienTygodnia !== dzien) {
        await updateZadanie(zadanie.id, { dzienTygodnia: dzien });
        setZadania((prev) =>
          prev.map((z) => (z.id === zadanie.id ? { ...z, dzienTygodnia: dzien } : z))
        );
      }
    }

    globalDragData = null;
  };

  // Zwiększ ilość wykonaną
  const incrementWykonana = async (zadanie: ZadaniePlanera) => {
    const nowaIlosc = (zadanie.iloscWykonana || 0) + 1;
    const doWykonania = zadanie.iloscDoWykonania || 1;
    const nowyStatus = nowaIlosc >= doWykonania ? 'wykonane' : 'w_trakcie';

    setZadania((prev) =>
      prev.map((z) =>
        z.id === zadanie.id
          ? { ...z, iloscWykonana: nowaIlosc, status: nowyStatus }
          : z
      )
    );

    await updateZadanie(zadanie.id, {
      iloscWykonana: nowaIlosc,
      status: nowyStatus,
    });
  };

  // Zmniejsz ilość wykonaną
  const decrementWykonana = async (zadanie: ZadaniePlanera) => {
    const nowaIlosc = Math.max(0, (zadanie.iloscWykonana || 0) - 1);
    const nowyStatus = nowaIlosc === 0 ? 'do_zrobienia' : 'w_trakcie';

    setZadania((prev) =>
      prev.map((z) =>
        z.id === zadanie.id
          ? { ...z, iloscWykonana: nowaIlosc, status: nowyStatus }
          : z
      )
    );

    await updateZadanie(zadanie.id, {
      iloscWykonana: nowaIlosc,
      status: nowyStatus,
    });
  };

  const handleTaskClick = (zadanie: ZadaniePlanera) => {
    if (zadanie.powiazanyUrl) {
      router.push(zadanie.powiazanyUrl);
    } else if (zadanie.projektId) {
      router.push(`/projekty?id=${zadanie.projektId}`);
    }
  };

  // ========== AUTO-PLANER (zgodny z VDA/Automotive) ==========
  /**
   * Zasady planowania zgodne z VDA 6.3 / IATF 16949:
   * 1. Równomierne rozłożenie audytów w tygodniu (nie wszystko na jeden dzień)
   * 2. Maksymalnie 3-4 audyty/przyczepności dziennie (dla jakości pracy)
   * 3. Przyczepność planowana PO audycie tej samej części (logiczna kolejność)
   * 4. Różne projekty rozłożone - nie wszystkie audyty jednego projektu w jednym dniu
   * 5. Początek tygodnia (Pn-Śr) preferowany dla audytów, koniec (Cz-Pt) dla przyczepności
   */
  const [autoPlanning, setAutoPlanning] = useState(false);

  const runAutoPlanner = async () => {
    // Zbierz wszystkie niezaplanowane zadania
    const niezaplanowaneAudyty: Array<{kafelek: typeof kafelkiAudytow[0], typ: 'audyt'}> = [];
    const niezaplanowanePrzyczepnosc: Array<{kafelek: typeof kafelkiPrzyczepnosci[0], typ: 'przyczepnosc'}> = [];

    // Dodaj wszystkie pozostałe audyty
    kafelkiAudytow.forEach(kafelek => {
      for (let i = 0; i < kafelek.pozostalo; i++) {
        niezaplanowaneAudyty.push({ kafelek, typ: 'audyt' });
      }
    });

    // Dodaj wszystkie pozostałe przyczepności
    kafelkiPrzyczepnosci.forEach(kafelek => {
      for (let i = 0; i < kafelek.pozostalo; i++) {
        niezaplanowanePrzyczepnosc.push({ kafelek, typ: 'przyczepnosc' });
      }
    });

    if (niezaplanowaneAudyty.length === 0 && niezaplanowanePrzyczepnosc.length === 0) {
      alert('Wszystko już zaplanowane! Brak zadań do rozplanowania.');
      return;
    }

    const confirmed = confirm(
      `Auto-planer rozplanuje:\n` +
      `• ${niezaplanowaneAudyty.length} audytów\n` +
      `• ${niezaplanowanePrzyczepnosc.length} przyczepności\n\n` +
      `Zgodnie z zasadami VDA:\n` +
      `- Równomierne rozłożenie w tygodniu\n` +
      `- Max 4 zadania/dzień\n` +
      `- Audyty przed przyczepnościami\n\n` +
      `Kontynuować?`
    );

    if (!confirmed) return;

    setAutoPlanning(true);
    setSaving(true);

    try {
      // ===== ALGORYTM VDA =====
      // Dni robocze: 0=Pn, 1=Wt, 2=Śr, 3=Cz, 4=Pt
      const DNI_ROBOCZE = [0, 1, 2, 3, 4];
      const MAX_ZADAN_NA_DZIEN = 4;

      // Licznik zadań per dzień
      const zadaniaNaDzien: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };

      // Policz istniejące zadania
      zadania.forEach(z => {
        if (z.dzienTygodnia !== null && z.dzienTygodnia !== undefined && z.dzienTygodnia <= 4) {
          zadaniaNaDzien[z.dzienTygodnia]++;
        }
      });

      // Posortuj audyty wg projektu (grupowanie) 
      const audytySorted = [...niezaplanowaneAudyty].sort((a, b) => 
        a.kafelek.projektId.localeCompare(b.kafelek.projektId)
      );

      // Posortuj przyczepności wg projektu
      const przyczepnoscSorted = [...niezaplanowanePrzyczepnosc].sort((a, b) =>
        a.kafelek.projektId.localeCompare(b.kafelek.projektId)
      );

      // Funkcja znajdująca najlepszy dzień
      const znajdzNajlepszyDzien = (preferowanyPoczatek: number = 0): number | null => {
        // Szukaj od preferowanego dnia
        for (let offset = 0; offset < 5; offset++) {
          const dzien = (preferowanyPoczatek + offset) % 5;
          if (zadaniaNaDzien[dzien] < MAX_ZADAN_NA_DZIEN) {
            return dzien;
          }
        }
        return null; // Wszystkie dni pełne
      };

      // Funkcja rozdzielająca równomiernie
      const rozdzielRownomiernie = (
        items: Array<{kafelek: any, typ: 'audyt' | 'przyczepnosc'}>,
        startDzien: number = 0
      ): Array<{kafelek: any, typ: 'audyt' | 'przyczepnosc', dzien: number}> => {
        const result: Array<{kafelek: any, typ: 'audyt' | 'przyczepnosc', dzien: number}> = [];
        let aktualnyDzien = startDzien;
        
        items.forEach(item => {
          // Znajdź dzień z najmniejszą liczbą zadań
          let minZadan = Infinity;
          let najlepszyDzien = aktualnyDzien;
          
          for (const dzien of DNI_ROBOCZE) {
            if (zadaniaNaDzien[dzien] < minZadan && zadaniaNaDzien[dzien] < MAX_ZADAN_NA_DZIEN) {
              minZadan = zadaniaNaDzien[dzien];
              najlepszyDzien = dzien;
            }
          }
          
          // Jeśli wszystkie pełne, użyj Round-robin
          if (minZadan === MAX_ZADAN_NA_DZIEN) {
            najlepszyDzien = aktualnyDzien;
            aktualnyDzien = (aktualnyDzien + 1) % 5;
          }
          
          result.push({ ...item, dzien: najlepszyDzien });
          zadaniaNaDzien[najlepszyDzien]++;
        });
        
        return result;
      };

      // 1. Rozplanuj audyty (preferowane Pn-Śr)
      const zaplanowaneAudyty = rozdzielRownomiernie(audytySorted, 0);

      // 2. Rozplanuj przyczepności (preferowane Śr-Pt, ale po audytach)
      const zaplanowanePrzyczepnosc = rozdzielRownomiernie(przyczepnoscSorted, 2);

      // 3. Utwórz wszystkie zadania
      const wszystkieDoUtworzenia = [...zaplanowaneAudyty, ...zaplanowanePrzyczepnosc];

      for (const item of wszystkieDoUtworzenia) {
        const typLabel = item.typ === 'audyt' ? 'Audyt' : 'Przyczepność';
        
        const res = await fetch('/api/planer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tytul: `${typLabel}: ${item.kafelek.czescNazwa}`,
            opis: `${item.kafelek.projektNazwa} - ${item.kafelek.klient} • Zmiana ${item.kafelek.zmiana}`,
            kategoria: item.typ,
            priorytet: 'normalny',
            status: 'do_zrobienia',
            projektId: item.kafelek.projektId,
            czescId: item.kafelek.czescId,
            projektNazwa: item.kafelek.projektNazwa,
            czescNazwa: item.kafelek.czescNazwa,
            zmiana: item.kafelek.zmiana,
            dzienTygodnia: item.dzien,
            kolejnosc: 0,
            rok: year,
            tydzien: weekNumber,
            iloscDoWykonania: 1,
            iloscWykonana: 0,
            powiazanyUrl: `/projekty?id=${item.kafelek.projektId}`,
          }),
        });

        if (res.ok) {
          const created = await res.json();
          setZadania(prev => [...prev, created]);
        }
        
        // Małe opóźnienie żeby nie przeciążyć serwera
        await new Promise(r => setTimeout(r, 50));
      }

      alert(
        `✅ Auto-planer zakończony!\n\n` +
        `Rozplanowano:\n` +
        `• ${zaplanowaneAudyty.length} audytów\n` +
        `• ${zaplanowanePrzyczepnosc.length} przyczepności\n\n` +
        `Rozkład dni:\n` +
        `Pn: ${zadaniaNaDzien[0]} | Wt: ${zadaniaNaDzien[1]} | Śr: ${zadaniaNaDzien[2]} | Cz: ${zadaniaNaDzien[3]} | Pt: ${zadaniaNaDzien[4]}`
      );

    } catch (e) {
      console.error('Błąd auto-planera:', e);
      alert('Wystąpił błąd podczas auto-planowania.');
    } finally {
      setAutoPlanning(false);
      setSaving(false);
    }
  };

  // ========== RENDER ==========

  if (loading) {
    return (
      <div className={`flex items-center justify-center h-96 ${className}`}>
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className={`flex h-[650px] bg-gray-50 rounded-xl overflow-hidden border ${className}`}>
      {/* Panel boczny - Audyty */}
      <div className="w-80 bg-white border-r flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-blue-600" />
              Zadania (KW {weekNumber})
            </h2>
            {/* Przycisk Auto-plan */}
            <button
              onClick={runAutoPlanner}
              disabled={autoPlanning || saving}
              className={`
                flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                transition-all duration-200
                ${autoPlanning 
                  ? 'bg-purple-100 text-purple-400 cursor-wait' 
                  : 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:from-purple-600 hover:to-indigo-600 shadow-sm hover:shadow-md'
                }
              `}
              title="Auto-planuj zgodnie z VDA"
            >
              {autoPlanning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              {autoPlanning ? 'Planuje...' : 'Auto'}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Przeciągnij na dzień lub użyj Auto-planera
          </p>
        </div>

        {/* Filtr */}
        {projektyZGrafiku.length > 1 && (
          <div className="p-2 border-b">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={filtrProjekt}
                onChange={(e) => setFiltrProjekt(e.target.value)}
                className="flex-1 text-sm border rounded px-2 py-1 bg-white"
              >
                <option value="all">Wszystkie projekty</option>
                {projektyZGrafiku.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nazwa}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Lista kafelków */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {projektyZGrafiku.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">Brak przypisanych projektów</p>
              <p className="text-xs mt-1">w tym tygodniu</p>
            </div>
          ) : (
            projektyZGrafiku.map((projekt) => {
              const kafelkiProjektuAudyt = filteredKafelki.filter((k) => k.projektId === projekt.id);
              const kafelkiProjektuPrzyczepnosc = filteredKafelkiPrzyczepnosci.filter((k) => k.projektId === projekt.id);
              
              // Jeśli nie ma żadnych kafelków dla projektu, pomiń
              if (kafelkiProjektuAudyt.length === 0 && kafelkiProjektuPrzyczepnosc.length === 0 && filtrProjekt !== 'all') return null;

              return (
                <div key={projekt.id} className="space-y-2">
                  {/* Nagłówek projektu */}
                  <div className="flex items-center gap-2 px-1">
                    <div className="w-3 h-3 rounded-full bg-blue-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-900 truncate">
                        {projekt.nazwa}
                      </div>
                      <div className="text-xs text-gray-500">
                        {projekt.klient} • Zm. {projekt.zmiana}
                      </div>
                    </div>
                    <button
                      onClick={() => router.push(`/projekty?id=${projekt.id}`)}
                      className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-blue-600"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Sekcja AUDYTY */}
                  {kafelkiProjektuAudyt.length > 0 && (
                    <div className="pl-5">
                      <div className="text-[10px] uppercase tracking-wide text-blue-600 font-semibold mb-1 flex items-center gap-1">
                        <ClipboardList className="w-3 h-3" /> Audyty
                      </div>
                      <div className="space-y-1.5">
                        {kafelkiProjektuAudyt.map((kafelek) => {
                          if (kafelek.pozostalo <= 0) {
                            return (
                              <div key={kafelek.id} className="p-2 rounded-lg border border-gray-200 bg-gray-100 opacity-50">
                                <div className="flex items-center gap-2">
                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-xs text-gray-400 truncate line-through">
                                      {kafelek.czescNazwa}
                                    </div>
                                    <div className="text-[10px] text-gray-400">
                                      ✓ {kafelek.zaplanowane}/{kafelek.iloscCalkowita}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={kafelek.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, 'kafelek-audyt', kafelek)}
                              onDragEnd={handleDragEnd}
                              className="p-2 rounded-lg border-2 border-l-4 border-l-blue-500 border-gray-200 
                                         bg-white cursor-grab active:cursor-grabbing select-none
                                         hover:border-blue-400 hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-center gap-2">
                                <GripVertical className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-xs text-gray-900 truncate">
                                      {kafelek.czescNazwa}
                                    </span>
                                    <span className="ml-auto bg-blue-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[22px] text-center">
                                      {kafelek.pozostalo}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-gray-500 mt-0.5">
                                    {kafelek.zaplanowane > 0 && `${kafelek.zaplanowane}↓ • `}{kafelek.iloscCalkowita} wym.
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sekcja PRZYCZEPNOŚĆ */}
                  {kafelkiProjektuPrzyczepnosc.length > 0 && (
                    <div className="pl-5 mt-2">
                      <div className="text-[10px] uppercase tracking-wide text-orange-600 font-semibold mb-1 flex items-center gap-1">
                        <Wrench className="w-3 h-3" /> Przyczepność
                      </div>
                      <div className="space-y-1.5">
                        {kafelkiProjektuPrzyczepnosc.map((kafelek) => {
                          if (kafelek.pozostalo <= 0) {
                            return (
                              <div key={kafelek.id} className="p-2 rounded-lg border border-gray-200 bg-gray-100 opacity-50">
                                <div className="flex items-center gap-2">
                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-xs text-gray-400 truncate line-through">
                                      {kafelek.czescNazwa}
                                    </div>
                                    <div className="text-[10px] text-gray-400">
                                      ✓ {kafelek.zaplanowane}/{kafelek.iloscCalkowita}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={kafelek.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, 'kafelek-przyczepnosc', kafelek)}
                              onDragEnd={handleDragEnd}
                              className="p-2 rounded-lg border-2 border-l-4 border-l-orange-500 border-gray-200 
                                         bg-white cursor-grab active:cursor-grabbing select-none
                                         hover:border-orange-400 hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-center gap-2">
                                <GripVertical className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-medium text-xs text-gray-900 truncate">
                                      {kafelek.czescNazwa}
                                    </span>
                                    <span className="ml-auto bg-orange-600 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[22px] text-center">
                                      {kafelek.pozostalo}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-gray-500 mt-0.5">
                                    {kafelek.zaplanowane > 0 && `${kafelek.zaplanowane}↓ • `}{kafelek.iloscCalkowita} wym.
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Dodaj własne */}
        <div className="p-3 border-t">
          <button
            onClick={() => setShowAddModal({ dzien: null })}
            className="w-full py-2 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg
                       flex items-center justify-center gap-2 text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Dodaj własne zadanie
          </button>
        </div>
      </div>

      {/* Kalendarz */}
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
                <h2 className="text-lg font-semibold text-gray-900">
                  KW {weekNumber}, {year}
                </h2>
                <p className="text-sm text-gray-500">
                  {format(weekStart, 'd MMM', { locale: pl })} –{' '}
                  {format(addDays(weekStart, 6), 'd MMM', { locale: pl })}
                </p>
              </div>
              <button
                onClick={() => setCurrentDate(addWeeks(currentDate, 1))}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              {saving && (
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Zapisuję...
                </span>
              )}
              <button
                onClick={() => setCurrentDate(new Date())}
                className="px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"
              >
                Dziś
              </button>
            </div>
          </div>
        </div>

        {/* Siatka dni */}
        <div className="flex-1 overflow-x-auto">
          <div className="flex h-full min-w-[750px]">
            {weekDays.slice(0, 5).map((day, index) => {
              const isToday = isSameDay(day, new Date());
              const dayTasks = zadaniaWgDnia[index] || [];
              const ukonczone = dayTasks.filter((t) => t.status === 'wykonane').length;
              const isDropTarget = dropTargetDay === index;

              return (
                <div
                  key={index}
                  className={`
                    flex-1 border-r last:border-r-0 flex flex-col min-w-[140px]
                    transition-colors duration-150
                    ${isToday ? 'bg-blue-50/50' : 'bg-white'}
                    ${isDropTarget ? 'bg-green-100 ring-2 ring-inset ring-green-400' : ''}
                  `}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => handleDragEnter(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                >
                  {/* Nagłówek dnia */}
                  <div className={`p-3 border-b text-center ${isToday ? 'bg-blue-100' : 'bg-gray-50'}`}>
                    <div className={`text-xs uppercase tracking-wide ${isToday ? 'text-blue-600 font-medium' : 'text-gray-500'}`}>
                      {DNI_KROTKIE[index]}
                    </div>
                    <div className={`text-2xl font-bold mt-0.5 ${isToday ? 'text-blue-600' : 'text-gray-900'}`}>
                      {format(day, 'd')}
                    </div>
                    {dayTasks.length > 0 && (
                      <div className="text-xs text-gray-500 mt-1">
                        {ukonczone}/{dayTasks.length}
                      </div>
                    )}
                  </div>

                  {/* Zadania */}
                  <div className="flex-1 p-2 overflow-y-auto space-y-1.5">
                    {dayTasks.length === 0 ? (
                      <div
                        className={`
                          h-full min-h-[100px] flex items-center justify-center
                          border-2 border-dashed rounded-lg transition-colors
                          ${isDropTarget ? 'border-green-400 bg-green-50' : 'border-gray-200'}
                        `}
                      >
                        <span className="text-xs text-gray-400">
                          {isDropTarget ? '↓ Upuść tutaj' : 'Przeciągnij zadanie'}
                        </span>
                      </div>
                    ) : (
                      dayTasks.map((zadanie) => {
                        const wykonana = zadanie.iloscWykonana || 0;
                        const doWykonania = zadanie.iloscDoWykonania || 1;
                        const isComplete = wykonana >= doWykonania;
                        const borderColor = zadanie.kategoria === 'przyczepnosc' ? 'border-l-orange-500' : 'border-l-blue-500';

                        return (
                          <div
                            key={zadanie.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, 'zadanie', zadanie)}
                            onDragEnd={handleDragEnd}
                            className={`
                              group p-2 bg-white border rounded-lg border-l-4 ${borderColor}
                              cursor-grab active:cursor-grabbing select-none
                              hover:shadow-md transition-shadow
                              ${isComplete ? 'opacity-70 bg-green-50' : ''}
                            `}
                          >
                            <div className="flex items-start gap-1.5">
                              <div className="flex-1 min-w-0">
                                <div
                                  className={`
                                    text-xs font-medium truncate cursor-pointer hover:text-blue-600
                                    ${isComplete ? 'line-through text-gray-400' : 'text-gray-900'}
                                  `}
                                  onClick={() => handleTaskClick(zadanie)}
                                >
                                  {zadanie.tytul}
                                </div>
                                {zadanie.opis && (
                                  <div className="text-[10px] text-gray-500 truncate mt-0.5">
                                    {zadanie.opis}
                                  </div>
                                )}
                                {/* Licznik postępu */}
                                <div className="flex items-center gap-2 mt-1">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); decrementWykonana(zadanie); }}
                                    disabled={wykonana === 0}
                                    className="w-5 h-5 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-30 
                                               flex items-center justify-center text-xs font-bold text-gray-600"
                                  >
                                    -
                                  </button>
                                  <span className={`text-xs font-medium ${isComplete ? 'text-green-600' : 'text-gray-700'}`}>
                                    {wykonana}/{doWykonania}
                                  </span>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); incrementWykonana(zadanie); }}
                                    disabled={isComplete}
                                    className="w-5 h-5 rounded bg-blue-100 hover:bg-blue-200 disabled:opacity-30 
                                               flex items-center justify-center text-xs font-bold text-blue-600"
                                  >
                                    +
                                  </button>
                                  {isComplete && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                                </div>
                              </div>
                              <button
                                onClick={(e) => { e.stopPropagation(); deleteZadanie(zadanie.id); }}
                                className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-red-100 rounded text-red-500"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Dodaj */}
                  <div className="p-2 border-t">
                    <button
                      onClick={() => setShowAddModal({ dzien: index })}
                      className="w-full py-1.5 text-xs text-gray-500 hover:text-blue-600 
                                 hover:bg-blue-50 rounded flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Dodaj
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legenda */}
        <div className="bg-white border-t p-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-blue-500" />
                <span className="text-gray-600">Audyt</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-orange-500" />
                <span className="text-gray-600">Przyczepność</span>
              </div>
            </div>
            <div className="text-gray-500">
              Zaplanowane: {zadania.filter((z) => z.dzienTygodnia !== null).length} |
              Wykonane: {zadania.filter((z) => z.status === 'wykonane').length}
            </div>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showAddModal && (
        <AddTaskModal
          dzien={showAddModal.dzien}
          onClose={() => setShowAddModal(null)}
          onCreate={async (task) => {
            setSaving(true);
            try {
              const res = await fetch('/api/planer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  ...task,
                  rok: year,
                  tydzien: weekNumber,
                  iloscDoWykonania: 1,
                  iloscWykonana: 0,
                }),
              });
              if (res.ok) {
                const created = await res.json();
                setZadania((prev) => [...prev, created]);
              }
            } catch (e) {
              console.error('Błąd tworzenia:', e);
            } finally {
              setSaving(false);
              setShowAddModal(null);
            }
          }}
        />
      )}
    </div>
  );
}

// Modal
function AddTaskModal({
  dzien,
  onClose,
  onCreate,
}: {
  dzien: number | null;
  onClose: () => void;
  onCreate: (task: any) => void;
}) {
  const [tytul, setTytul] = useState('');
  const [kategoria, setKategoria] = useState('audyt');

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">
            Nowe zadanie {dzien !== null ? `– ${DNI_TYGODNIA[dzien]}` : ''}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tytul.trim()) return;
            onCreate({
              tytul: tytul.trim(),
              kategoria,
              priorytet: 'normalny',
              status: 'do_zrobienia',
              dzienTygodnia: dzien,
              kolejnosc: 0,
            });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm text-gray-600 mb-1">Tytuł *</label>
            <input
              type="text"
              value={tytul}
              onChange={(e) => setTytul(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Co chcesz zrobić?"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">Kategoria</label>
            <select
              value={kategoria}
              onChange={(e) => setKategoria(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="audyt">Audyt</option>
              <option value="dokumenty">Dokumenty</option>
              <option value="szkolenie">Szkolenie</option>
              <option value="spotkanie">Spotkanie</option>
              <option value="inne">Inne</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Anuluj
            </button>
            <button
              type="submit"
              disabled={!tytul.trim()}
              className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              Dodaj
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
