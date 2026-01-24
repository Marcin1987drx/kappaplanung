import { create } from 'zustand';
import { Uzytkownik, Projekt, Przypisanie } from '@/types';
import { 
  uzytkownicyApi, 
  projektyApi, 
  przypisaniaApi, 
  checklistyApi, 
  audytyApi 
} from './api';

// Rozszerzony typ stanu z obsługą ładowania i błędów
interface AppState {
  // Dane
  uzytkownicy: Uzytkownik[];
  projekty: Projekt[];
  przypisania: Przypisanie[];
  checklisty: any[];
  audyty: any[];
  
  // Status ładowania
  isLoading: boolean;
  error: string | null;
  isInitialized: boolean;

  // Inicjalizacja - pobierz wszystkie dane z API
  initialize: () => Promise<void>;
  
  // Użytkownicy
  fetchUzytkownicy: () => Promise<void>;
  dodajUzytkownika: (dane: Omit<Uzytkownik, 'id'>) => Promise<void>;
  usunUzytkownika: (id: string) => Promise<void>;
  edytujUzytkownika: (id: string, dane: Partial<Uzytkownik>) => Promise<void>;
  
  // Projekty
  fetchProjekty: () => Promise<void>;
  dodajProjekt: (projekt: Omit<Projekt, 'id'>) => Promise<void>;
  usunProjekt: (id: string) => Promise<void>;
  edytujProjekt: (id: string, dane: Partial<Projekt>) => Promise<void>;

  // Przypisania
  fetchPrzypisania: (filters?: { rok?: number; tydzien?: number }) => Promise<void>;
  dodajPrzypisanie: (dane: Omit<Przypisanie, 'id'>) => Promise<void>;
  usunPrzypisanie: (id: string) => Promise<void>;
  edytujPrzypisanie: (id: string, dane: Partial<Przypisanie>) => Promise<void>;

  // Checklisty
  fetchChecklisty: () => Promise<void>;
  dodajCheckliste: (dane: any) => Promise<void>;
  usunCheckliste: (id: string) => void;
  edytujCheckliste: (id: string, dane: any) => void;
  
  // Audyty
  fetchAudyty: () => Promise<void>;
  dodajAudyt: (dane: any) => Promise<void>;
  usunAudyt: (id: string) => void;
  edytujAudyt: (id: string, dane: any) => void;

  // Pomocnicze
  clearError: () => void;
}

export const useStore = create<AppState>()((set, get) => ({
  // Stan początkowy
  uzytkownicy: [],
  projekty: [],
  przypisania: [],
  checklisty: [],
  audyty: [],
  isLoading: false,
  error: null,
  isInitialized: false,

  // Inicjalizacja - pobierz wszystkie dane (SZYBKA wersja)
  initialize: async () => {
    if (get().isInitialized) return;
    if (get().isLoading) return;
    
    set({ isLoading: true, error: null });
    try {
      // Bardzo krótki timeout - 5 sekund (SQLite jest szybki!)
      const timeout = (ms: number) => new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), ms)
      );
      
      // Ładuj równolegle z krótkim timeoutem
      const fetchWithTimeout = async <T>(promise: Promise<T>): Promise<T | []> => {
        try {
          return await Promise.race([promise, timeout(5000)]) as T;
        } catch {
          return [] as any;
        }
      };
      
      // Tylko podstawowe dane - checklisty i audyty ładuj leniwie
      const [uzytkownicy, projekty, przypisania] = await Promise.all([
        fetchWithTimeout(uzytkownicyApi.getAll()),
        fetchWithTimeout(projektyApi.getAll()),
        fetchWithTimeout(przypisaniaApi.getAll()),
      ]);
      
      set({ 
        uzytkownicy: uzytkownicy || [], 
        projekty: projekty || [], 
        przypisania: przypisania || [],
        checklisty: [], // Ładowane leniwie
        audyty: [], // Ładowane leniwie
        isLoading: false,
        isInitialized: true,
        error: null,
      });
      
      // Ładuj checklisty i audyty w tle (nie blokują UI)
      Promise.all([
        fetchWithTimeout(checklistyApi.getAll()).then(checklisty => 
          set({ checklisty: checklisty || [] })
        ),
        fetchWithTimeout(audytyApi.getAll()).then(audyty => 
          set({ audyty: audyty || [] })
        ),
      ]).catch(() => {/* ignoruj błędy lazy load */});
      
    } catch (error) {
      console.error('Błąd inicjalizacji store:', error);
      // Ustaw jako zainicjalizowany nawet przy błędzie
      set({ 
        uzytkownicy: [],
        projekty: [],
        przypisania: [],
        checklisty: [],
        audyty: [],
        error: error instanceof Error ? error.message : 'Nieznany błąd', 
        isLoading: false,
        isInitialized: true,
      });
    }
  },

  // ============================================
  // UŻYTKOWNICY
  // ============================================
  
  fetchUzytkownicy: async () => {
    set({ isLoading: true, error: null });
    try {
      const uzytkownicy = await uzytkownicyApi.getAll();
      set({ uzytkownicy, isLoading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
    }
  },

  dodajUzytkownika: async (dane) => {
    set({ isLoading: true, error: null });
    try {
      const nowy = await uzytkownicyApi.create(dane);
      set((state) => ({ 
        uzytkownicy: [...state.uzytkownicy, nowy],
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  usunUzytkownika: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await uzytkownicyApi.delete(id);
      set((state) => ({ 
        uzytkownicy: state.uzytkownicy.filter((u) => u.id !== id),
        przypisania: state.przypisania.filter((p) => p.uzytkownikId !== id),
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  edytujUzytkownika: async (id, dane) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await uzytkownicyApi.update(id, dane);
      set((state) => ({ 
        uzytkownicy: state.uzytkownicy.map((u) => u.id === id ? updated : u),
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  // ============================================
  // PROJEKTY
  // ============================================

  fetchProjekty: async () => {
    set({ isLoading: true, error: null });
    try {
      const projekty = await projektyApi.getAll();
      set({ projekty, isLoading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
    }
  },

  dodajProjekt: async (projekt) => {
    set({ isLoading: true, error: null });
    try {
      const nowy = await projektyApi.create(projekt);
      set((state) => ({ 
        projekty: [...state.projekty, nowy],
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  usunProjekt: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await projektyApi.delete(id);
      set((state) => ({ 
        projekty: state.projekty.filter((p) => p.id !== id),
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  edytujProjekt: async (id, dane) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await projektyApi.update(id, dane);
      set((state) => ({ 
        projekty: state.projekty.map((p) => p.id === id ? updated : p),
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  // ============================================
  // PRZYPISANIA
  // ============================================

  fetchPrzypisania: async (filters) => {
    set({ isLoading: true, error: null });
    try {
      const przypisania = await przypisaniaApi.getAll(filters);
      set({ przypisania, isLoading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
    }
  },

  dodajPrzypisanie: async (dane) => {
    set({ isLoading: true, error: null });
    try {
      const nowy = await przypisaniaApi.create(dane);
      set((state) => ({ 
        przypisania: [...state.przypisania, nowy],
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  usunPrzypisanie: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await przypisaniaApi.delete(id);
      set((state) => ({ 
        przypisania: state.przypisania.filter(p => p.id !== id),
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  edytujPrzypisanie: async (id, dane) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await przypisaniaApi.update(id, dane);
      set((state) => ({ 
        przypisania: state.przypisania.map(p => p.id === id ? updated : p),
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  // ============================================
  // CHECKLISTY
  // ============================================

  fetchChecklisty: async () => {
    set({ isLoading: true, error: null });
    try {
      const checklisty = await checklistyApi.getAll();
      set({ checklisty, isLoading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
    }
  },

  dodajCheckliste: async (dane) => {
    set({ isLoading: true, error: null });
    try {
      const nowy = await checklistyApi.create(dane);
      set((state) => ({ 
        checklisty: [...state.checklisty, nowy],
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  usunCheckliste: (id) => set((state) => ({
    checklisty: state.checklisty.filter(c => c.id !== id),
  })),

  edytujCheckliste: (id, dane) => set((state) => ({
    checklisty: state.checklisty.map(c => c.id === id ? { ...c, ...dane } : c),
  })),

  // ============================================
  // AUDYTY
  // ============================================

  fetchAudyty: async () => {
    set({ isLoading: true, error: null });
    try {
      const audyty = await audytyApi.getAll();
      set({ audyty, isLoading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
    }
  },

  dodajAudyt: async (dane) => {
    set({ isLoading: true, error: null });
    try {
      const nowy = await audytyApi.create(dane);
      set((state) => ({ 
        audyty: [...state.audyty, nowy],
        isLoading: false 
      }));
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Błąd', isLoading: false });
      throw error;
    }
  },

  usunAudyt: (id) => set((state) => ({
    audyty: state.audyty.filter(a => a.id !== id),
  })),

  edytujAudyt: (id, dane) => set((state) => ({
    audyty: state.audyty.map(a => a.id === id ? { ...a, ...dane } : a),
  })),

  // Pomocnicze
  clearError: () => set({ error: null }),
}));
