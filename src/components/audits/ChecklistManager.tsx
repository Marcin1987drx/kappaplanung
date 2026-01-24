'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store-db';
import { 
  Checklista, 
  PytanieChecklisty, 
  KategoriaPytania, 
  WagaVDA,
  TekstWielojezyczny,
  ZalacznikPytania
} from '@/types';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Copy, 
  Eye, 
  ChevronDown, 
  ChevronUp,
  FileText,
  AlertCircle,
  CheckCircle,
  Globe,
  Save,
  X,
  GripVertical,
  Image,
  Link as LinkIcon,
  AlertTriangle,
  Layers,
  Paperclip,
  ExternalLink
} from 'lucide-react';
import { DocumentAttachmentModal } from './DocumentAttachmentModal';

type ViewMode = 'lista' | 'edycja' | 'podglad';

export function ChecklistManager() {
  const { checklisty, projekty, uzytkownicy, dodajCheckliste, edytujCheckliste, usunCheckliste } = useStore();
  
  const [viewMode, setViewMode] = useState<ViewMode>('lista');
  const [selectedChecklista, setSelectedChecklista] = useState<Checklista | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProjekt, setFilterProjekt] = useState<string>('');
  
  // Filtrowanie checklist
  const filteredChecklisty = useMemo(() => {
    return checklisty.filter(ch => {
      const matchesSearch = ch.nazwa.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesProjekt = !filterProjekt || ch.projektId === filterProjekt;
      return matchesSearch && matchesProjekt;
    });
  }, [checklisty, searchQuery, filterProjekt]);
  
  // Nowa checklista
  const handleNowaChecklista = () => {
    const now = new Date().toISOString();
    const nowaChecklista: Omit<Checklista, 'id'> = {
      nazwa: 'Nowa checklista',
      projektId: projekty[0]?.id || '',
      czescId: '',
      wersja: '1.0',
      dataUtworzenia: now,
      dataModyfikacji: now,
      utworzylId: uzytkownicy[0]?.id || '',
      pytania: [],
      domyslnyJezyk: 'pl',
      aktywna: true,
      createdAt: now,
      updatedAt: now,
    };
    dodajCheckliste(nowaChecklista);
    // Znajdź nowo dodaną checklistę
    setTimeout(() => {
      const nowa = useStore.getState().checklisty.slice(-1)[0];
      if (nowa) {
        setSelectedChecklista(nowa);
        setViewMode('edycja');
      }
    }, 100);
  };
  
  // Kopiuj checklistę
  const handleKopiuj = (ch: Checklista) => {
    const kopia: Omit<Checklista, 'id'> = {
      ...ch,
      nazwa: `${ch.nazwa} (kopia)`,
      dataUtworzenia: new Date().toISOString(),
      dataModyfikacji: new Date().toISOString(),
    };
    dodajCheckliste(kopia);
  };
  
  // Usuń checklistę
  const handleUsun = (id: string) => {
    if (confirm('Czy na pewno chcesz usunąć tę checklistę?')) {
      usunCheckliste(id);
      if (selectedChecklista?.id === id) {
        setSelectedChecklista(null);
        setViewMode('lista');
      }
    }
  };

  return (
    <div className="space-y-6">
      {viewMode === 'lista' && (
        <>
          {/* Nagłówek */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Checklisty</h1>
              <p className="text-slate-500 mt-1">
                Zarządzaj checklistami audytowymi dla części
              </p>
            </div>
            <button
              onClick={handleNowaChecklista}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Nowa checklista
            </button>
          </div>
          
          {/* Filtry */}
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj checklisty..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterProjekt}
              onChange={(e) => setFilterProjekt(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Wszystkie projekty</option>
              {projekty.map(p => (
                <option key={p.id} value={p.id}>{p.nazwa} ({p.klient})</option>
              ))}
            </select>
          </div>
          
          {/* Lista checklist */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredChecklisty.length === 0 ? (
              <div className="col-span-full p-12 text-center bg-white rounded-xl border border-gray-200">
                <FileText className="w-16 h-16 mx-auto text-slate-300 mb-4" />
                <h3 className="text-lg font-medium text-slate-600">Brak checklist</h3>
                <p className="text-slate-400 mt-1">
                  Utwórz pierwszą checklistę dla swoich części
                </p>
                <button
                  onClick={handleNowaChecklista}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Utwórz checklistę
                </button>
              </div>
            ) : (
              filteredChecklisty.map(ch => {
                const projekt = projekty.find(p => p.id === ch.projektId);
                const czesc = projekt?.czesci.find(c => c.id === ch.czescId);
                const krytycznePytania = (ch.pytania || []).filter((p: PytanieChecklisty & { krytyczny?: boolean }) => p.krytyczny).length;
                
                return (
                  <div 
                    key={ch.id}
                    className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-slate-800">{ch.nazwa}</h3>
                          <p className="text-sm text-slate-500 mt-1">
                            {projekt?.nazwa || 'Brak projektu'} • {czesc?.nazwa || 'Brak części'}
                          </p>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          ch.aktywna 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {ch.aktywna ? 'Aktywna' : 'Nieaktywna'}
                        </span>
                      </div>
                      
                      <div className="mt-4 flex items-center gap-4 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {ch.pytania.length} pytań
                        </span>
                        {krytycznePytania > 0 && (
                          <span className="flex items-center gap-1 text-red-500">
                            <AlertTriangle className="w-4 h-4" />
                            {krytycznePytania} krytycznych
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Globe className="w-4 h-4" />
                          {(ch.domyslnyJezyk || 'PL').toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="mt-2 text-xs text-slate-400">
                        Wersja {ch.wersja} • Ostatnia zmiana: {formatDate(ch.dataModyfikacji)}
                      </div>
                    </div>
                    
                    <div className="px-4 py-3 bg-slate-50 border-t border-gray-100 flex gap-2">
                      <button
                        onClick={() => {
                          setSelectedChecklista(ch);
                          setViewMode('edycja');
                        }}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edytuj
                      </button>
                      <button
                        onClick={() => {
                          setSelectedChecklista(ch);
                          setViewMode('podglad');
                        }}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        Podgląd
                      </button>
                      <button
                        onClick={() => handleKopiuj(ch)}
                        className="px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleUsun(ch.id)}
                        className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
      
      {viewMode === 'edycja' && selectedChecklista && (
        <ChecklistEditor 
          checklista={selectedChecklista}
          onSave={(updated) => {
            edytujCheckliste(selectedChecklista.id, updated);
            setSelectedChecklista({ ...selectedChecklista, ...updated });
          }}
          onClose={() => {
            setViewMode('lista');
            setSelectedChecklista(null);
          }}
        />
      )}
      
      {viewMode === 'podglad' && selectedChecklista && (
        <ChecklistPreview 
          checklista={selectedChecklista}
          onClose={() => {
            setViewMode('lista');
            setSelectedChecklista(null);
          }}
          onEdit={() => setViewMode('edycja')}
        />
      )}
    </div>
  );
}

// ============================================
// HELPER FUNCTIONS
// ============================================

// Helper do bezpiecznego dostępu do tekstu wielojęzycznego
function getTrescValue(tresc: string | TekstWielojezyczny, jezyk: 'pl' | 'de' | 'en'): string {
  if (typeof tresc === 'string') return tresc;
  return tresc[jezyk] || tresc.pl || '';
}

// Helper do aktualizacji tekstu wielojęzycznego
function updateTresc(tresc: string | TekstWielojezyczny, jezyk: 'pl' | 'de' | 'en', value: string): TekstWielojezyczny {
  if (typeof tresc === 'string') {
    return { pl: jezyk === 'pl' ? value : tresc, de: jezyk === 'de' ? value : '', en: jezyk === 'en' ? value : '' };
  }
  return { ...tresc, [jezyk]: value };
}

// ============================================
// EDYTOR CHECKLISTY
// ============================================

function ChecklistEditor({ 
  checklista, 
  onSave, 
  onClose 
}: { 
  checklista: Checklista;
  onSave: (data: Partial<Checklista>) => void;
  onClose: () => void;
}) {
  const { projekty } = useStore();
  
  const [formData, setFormData] = useState({
    nazwa: checklista.nazwa,
    projektId: checklista.projektId,
    czescId: checklista.czescId,
    wersja: checklista.wersja,
    domyslnyJezyk: checklista.domyslnyJezyk,
    aktywna: checklista.aktywna,
    notatki: checklista.notatki || '',
  });
  
  const [pytania, setPytania] = useState<PytanieChecklisty[]>(checklista.pytania || []);
  const [expandedPytanie, setExpandedPytanie] = useState<string | null>(null);
  const [activeJezyk, setActiveJezyk] = useState<'pl' | 'de' | 'en'>('pl');
  
  // Stan dla modala załączników
  const [attachmentModalOpen, setAttachmentModalOpen] = useState(false);
  const [attachmentPytanieId, setAttachmentPytanieId] = useState<string | null>(null);
  
  const wybranyProjekt = projekty.find(p => p.id === formData.projektId);
  const czesciProjektu = wybranyProjekt?.czesci || [];
  
  // Otwórz modal załączników dla pytania
  const openAttachmentModal = (pytanieId: string) => {
    setAttachmentPytanieId(pytanieId);
    setAttachmentModalOpen(true);
  };
  
  // Handler dla dodania załączników z modala
  const handleAttachDocuments = (docs: { id: string; dokumentId: string; nazwa: string; typ: string }[]) => {
    if (!attachmentPytanieId) return;
    
    const pytanie = pytania.find(p => p.id === attachmentPytanieId);
    if (!pytanie) return;
    
    const noweZalaczniki: ZalacznikPytania[] = docs.map(d => ({
      id: d.id,
      nazwa: d.nazwa,
      typ: d.typ as 'norma' | 'rysunek' | 'zwolnienie' | 'instrukcja' | 'inne',
      url: `/api/dokumenty/${d.dokumentId}/pobierz`,
    }));
    
    handleUpdatePytanie(attachmentPytanieId, {
      zalaczniki: [...(pytanie.zalaczniki || []), ...noweZalaczniki]
    });
    
    setAttachmentModalOpen(false);
    setAttachmentPytanieId(null);
  };
  
  // Dodaj nowe pytanie
  const handleDodajPytanie = () => {
    const nowePytanie: PytanieChecklisty = {
      id: Math.random().toString(36).substr(2, 9),
      numer: pytania.length + 1,
      tresc: { pl: '', de: '', en: '' },
      opis: { pl: '', de: '', en: '' },
      kategoria: 'inne',
      wagaVDA: 'C',
      krytyczny: false,
      wymagaZdjecia: false,
      zalaczniki: [],
      aktywne: true,
      kolejnosc: pytania.length + 1,
      wymagane: false,
      typOdpowiedzi: 'tak_nie',
      checklistaId: checklista.id,
      createdAt: new Date().toISOString(),
    };
    setPytania([...pytania, nowePytanie]);
    setExpandedPytanie(nowePytanie.id);
  };
  
  // Aktualizuj pytanie
  const handleUpdatePytanie = (id: string, data: Partial<PytanieChecklisty>) => {
    setPytania(pytania.map(p => p.id === id ? { ...p, ...data } : p));
  };
  
  // Usuń pytanie
  const handleUsunPytanie = (id: string) => {
    setPytania(pytania.filter(p => p.id !== id).map((p, i) => ({ ...p, numer: i + 1 })));
  };
  
  // Przenieś pytanie w górę/dół
  const handleMovePytanie = (id: string, direction: 'up' | 'down') => {
    const index = pytania.findIndex(p => p.id === id);
    if (
      (direction === 'up' && index === 0) || 
      (direction === 'down' && index === pytania.length - 1)
    ) return;
    
    const newPytania = [...pytania];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newPytania[index], newPytania[targetIndex]] = [newPytania[targetIndex], newPytania[index]];
    setPytania(newPytania.map((p, i) => ({ ...p, numer: i + 1 })));
  };
  
  // Zapisz wszystko
  const handleSave = () => {
    onSave({
      ...formData,
      pytania,
      dataModyfikacji: new Date().toISOString(),
    });
  };

  const kategorie: { value: KategoriaPytania; label: string }[] = [
    { value: 'wymiary', label: 'Wymiary' },
    { value: 'wyglad', label: 'Wygląd' },
    { value: 'dokumentacja', label: 'Dokumentacja' },
    { value: 'funkcjonalnosc', label: 'Funkcjonalność' },
    { value: 'oznakowanie', label: 'Oznakowanie' },
    { value: 'opakowanie', label: 'Opakowanie' },
    { value: 'inne', label: 'Inne' },
  ];

  return (
    <div className="space-y-6">
      {/* Nagłówek */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Edycja checklisty</h1>
          <p className="text-slate-500 mt-1">
            Definiuj pytania i kryteria kontroli
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Anuluj
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Save className="w-5 h-5" />
            Zapisz
          </button>
        </div>
      </div>
      
      {/* Podstawowe dane */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-slate-800 mb-4">Podstawowe informacje</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nazwa checklisty
            </label>
            <input
              type="text"
              value={formData.nazwa}
              onChange={(e) => setFormData({ ...formData, nazwa: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Projekt
            </label>
            <select
              value={formData.projektId}
              onChange={(e) => setFormData({ ...formData, projektId: e.target.value, czescId: '' })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Wybierz projekt</option>
              {projekty.map(p => (
                <option key={p.id} value={p.id}>{p.nazwa} ({p.klient})</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Część
            </label>
            <select
              value={formData.czescId}
              onChange={(e) => setFormData({ ...formData, czescId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
              disabled={!formData.projektId}
            >
              <option value="">Wybierz część</option>
              {czesciProjektu.map(c => (
                <option key={c.id} value={c.id}>{c.nazwa} {c.sapNumer && `(${c.sapNumer})`}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Wersja
            </label>
            <input
              type="text"
              value={formData.wersja}
              onChange={(e) => setFormData({ ...formData, wersja: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="np. 1.0"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Domyślny język
            </label>
            <select
              value={formData.domyslnyJezyk}
              onChange={(e) => setFormData({ ...formData, domyslnyJezyk: e.target.value as 'pl' | 'de' | 'en' })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="pl">Polski</option>
              <option value="de">Niemiecki</option>
              <option value="en">Angielski</option>
            </select>
          </div>
          
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.aktywna}
                onChange={(e) => setFormData({ ...formData, aktywna: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-slate-700">Aktywna</span>
            </label>
          </div>
        </div>
        
        <div className="mt-4">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Notatki
          </label>
          <textarea
            value={formData.notatki}
            onChange={(e) => setFormData({ ...formData, notatki: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Dodatkowe informacje o checkliście..."
          />
        </div>
      </div>
      
      {/* Pytania */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">
            Pytania kontrolne ({pytania.length})
          </h2>
          <div className="flex items-center gap-2">
            {/* Przełącznik języka */}
            <div className="flex bg-slate-100 rounded-lg p-1">
              {(['pl', 'de', 'en'] as const).map(lang => (
                <button
                  key={lang}
                  onClick={() => setActiveJezyk(lang)}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${
                    activeJezyk === lang 
                      ? 'bg-white text-slate-800 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              onClick={handleDodajPytanie}
              className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Dodaj pytanie
            </button>
          </div>
        </div>
        
        <div className="divide-y divide-gray-100">
          {pytania.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Brak pytań w checkliście</p>
              <button
                onClick={handleDodajPytanie}
                className="mt-3 text-blue-600 hover:text-blue-700"
              >
                Dodaj pierwsze pytanie
              </button>
            </div>
          ) : (
            pytania.map((pytanie, index) => (
              <div 
                key={pytanie.id}
                className={`${pytanie.krytyczny ? 'bg-red-50' : ''}`}
              >
                {/* Nagłówek pytania */}
                <div 
                  className="p-4 flex items-center gap-3 cursor-pointer hover:bg-slate-50"
                  onClick={() => setExpandedPytanie(expandedPytanie === pytanie.id ? null : pytanie.id)}
                >
                  <GripVertical className="w-4 h-4 text-slate-400" />
                  
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    pytanie.krytyczny 
                      ? 'bg-red-200 text-red-800' 
                      : 'bg-slate-200 text-slate-700'
                  }`}>
                    {pytanie.numer}
                  </span>
                  
                  <div className="flex-1">
                    <div className="font-medium text-slate-800">
                      {typeof pytanie.tresc === 'string' ? pytanie.tresc : (pytanie.tresc[activeJezyk] || pytanie.tresc.pl || 'Brak treści')}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                      <span className="px-2 py-0.5 bg-slate-100 rounded">
                        {kategorie.find(k => k.value === pytanie.kategoria)?.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded ${
                        pytanie.wagaVDA === 'A' ? 'bg-red-100 text-red-700' :
                        pytanie.wagaVDA === 'B' ? 'bg-amber-100 text-amber-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        VDA: {pytanie.wagaVDA}
                      </span>
                      {pytanie.krytyczny && (
                        <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded">
                          Krytyczny
                        </span>
                      )}
                      {pytanie.tolerancjaMin !== undefined && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                          {pytanie.tolerancjaMin} - {pytanie.tolerancjaMax} {pytanie.jednostka}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMovePytanie(pytanie.id, 'up'); }}
                      className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30"
                      disabled={index === 0}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMovePytanie(pytanie.id, 'down'); }}
                      className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-30"
                      disabled={index === pytania.length - 1}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleUsunPytanie(pytanie.id); }}
                      className="p-1 text-red-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${
                    expandedPytanie === pytanie.id ? 'rotate-180' : ''
                  }`} />
                </div>
                
                {/* Rozwinięta edycja */}
                {expandedPytanie === pytanie.id && (
                  <div className="px-4 pb-4 space-y-4 border-t border-gray-100 pt-4 ml-12">
                    {/* Treść w różnych językach */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Treść (PL) *
                        </label>
                        <textarea
                          value={getTrescValue(pytanie.tresc, 'pl')}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                            tresc: updateTresc(pytanie.tresc, 'pl', e.target.value) 
                          })}
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="Treść pytania po polsku..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Treść (DE)
                        </label>
                        <textarea
                          value={getTrescValue(pytanie.tresc, 'de')}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                            tresc: updateTresc(pytanie.tresc, 'de', e.target.value) 
                          })}
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="Frage auf Deutsch..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Treść (EN)
                        </label>
                        <textarea
                          value={getTrescValue(pytanie.tresc, 'en')}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                            tresc: updateTresc(pytanie.tresc, 'en', e.target.value) 
                          })}
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="Question in English..."
                        />
                      </div>
                    </div>
                    
                    {/* Opis/podpowiedź */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Opis / Podpowiedź ({activeJezyk.toUpperCase()})
                      </label>
                      <textarea
                        value={getTrescValue(pytanie.opis || '', activeJezyk)}
                        onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                          opis: updateTresc(pytanie.opis || { pl: '', de: '', en: '' }, activeJezyk, e.target.value) 
                        })}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="Dodatkowe wskazówki dla audytora..."
                      />
                    </div>
                    
                    {/* Ustawienia */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Kategoria
                        </label>
                        <select
                          value={pytanie.kategoria}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                            kategoria: e.target.value as KategoriaPytania 
                          })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                        >
                          {kategorie.map(k => (
                            <option key={k.value} value={k.value}>{k.label}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Waga VDA 6.5
                        </label>
                        <select
                          value={pytanie.wagaVDA}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                            wagaVDA: e.target.value as WagaVDA 
                          })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                        >
                          <option value="A">A - Krytyczny</option>
                          <option value="B">B - Ważny</option>
                          <option value="C">C - Mniejszy</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Tolerancja min
                        </label>
                        <input
                          type="number"
                          value={pytanie.tolerancjaMin ?? ''}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                            tolerancjaMin: e.target.value ? parseFloat(e.target.value) : undefined 
                          })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="np. 10.5"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Tolerancja max
                        </label>
                        <input
                          type="number"
                          value={pytanie.tolerancjaMax ?? ''}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { 
                            tolerancjaMax: e.target.value ? parseFloat(e.target.value) : undefined 
                          })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="np. 11.0"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Jednostka
                        </label>
                        <input
                          type="text"
                          value={pytanie.jednostka || ''}
                          onChange={(e) => handleUpdatePytanie(pytanie.id, { jednostka: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="mm, °C, N..."
                        />
                      </div>
                      
                      <div className="flex items-end gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pytanie.krytyczny}
                            onChange={(e) => handleUpdatePytanie(pytanie.id, { krytyczny: e.target.checked })}
                            className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                          />
                          <span className="text-sm text-slate-700">Punkt krytyczny</span>
                        </label>
                      </div>
                      
                      <div className="flex items-end gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pytanie.wymagaZdjecia}
                            onChange={(e) => handleUpdatePytanie(pytanie.id, { wymagaZdjecia: e.target.checked })}
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-slate-700">Wymagaj zdjęcia przy NOK</span>
                        </label>
                      </div>
                      
                      <div className="flex items-end gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pytanie.aktywne}
                            onChange={(e) => handleUpdatePytanie(pytanie.id, { aktywne: e.target.checked })}
                            className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                          />
                          <span className="text-sm text-slate-700">Aktywne</span>
                        </label>
                      </div>
                    </div>
                    
                    {/* Załączniki */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Załączniki (normy, rysunki, zwolnienia)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(pytanie.zalaczniki || []).map((z, i) => (
                          <div 
                            key={i}
                            className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg text-sm group"
                          >
                            {z.typ === 'norma' && <FileText className="w-4 h-4 text-blue-500" />}
                            {z.typ === 'rysunek' && <Image className="w-4 h-4 text-green-500" />}
                            {z.typ === 'zwolnienie' && <CheckCircle className="w-4 h-4 text-amber-500" />}
                            {z.typ === 'instrukcja' && <FileText className="w-4 h-4 text-purple-500" />}
                            {(!z.typ || z.typ === 'inne') && <Paperclip className="w-4 h-4 text-slate-500" />}
                            <span className="max-w-[150px] truncate">{z.nazwa}</span>
                            {z.url && (
                              <a
                                href={z.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-blue-500 hover:text-blue-700"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            <button
                              onClick={() => handleUpdatePytanie(pytanie.id, {
                                zalaczniki: (pytanie.zalaczniki || []).filter((_, idx) => idx !== i)
                              })}
                              className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => openAttachmentModal(pytanie.id)}
                          className="flex items-center gap-1 px-3 py-1.5 border border-dashed border-slate-300 rounded-lg text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          Dodaj załącznik
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
      
      {/* Modal załączników */}
      <DocumentAttachmentModal
        isOpen={attachmentModalOpen}
        onClose={() => {
          setAttachmentModalOpen(false);
          setAttachmentPytanieId(null);
        }}
        onAttach={handleAttachDocuments}
        currentAttachments={
          attachmentPytanieId
            ? (pytania.find(p => p.id === attachmentPytanieId)?.zalaczniki || []).map(z => ({
                id: z.id,
                dokumentId: z.id, // zakładamy że id załącznika = dokumentId
                nazwa: z.nazwa || 'Bez nazwy',
                typ: z.typ || 'inne',
              }))
            : []
        }
        pytanieId={attachmentPytanieId || ''}
        projektId={formData.projektId}
        czescId={formData.czescId}
      />
    </div>
  );
}

// ============================================
// PODGLĄD CHECKLISTY
// ============================================

function ChecklistPreview({ 
  checklista, 
  onClose,
  onEdit 
}: { 
  checklista: Checklista;
  onClose: () => void;
  onEdit: () => void;
}) {
  const { projekty } = useStore();
  const [activeJezyk, setActiveJezyk] = useState<'pl' | 'de' | 'en'>((checklista.domyslnyJezyk as 'pl' | 'de' | 'en') || 'pl');
  
  const projekt = projekty.find(p => p.id === checklista.projektId);
  const czesc = projekt?.czesci.find(c => c.id === checklista.czescId);

  const kategorie: Record<KategoriaPytania, string> = {
    wymiary: 'Wymiary',
    powierzchnia: 'Powierzchnia',
    wyglad: 'Wygląd',
    dokumentacja: 'Dokumentacja',
    funkcjonalnosc: 'Funkcjonalność',
    oznaczenia: 'Oznaczenia',
    oznakowanie: 'Oznakowanie',
    opakowanie: 'Opakowanie',
    montaz: 'Montaż',
    funkcja: 'Funkcja',
    pakowanie: 'Pakowanie',
    inne: 'Inne',
  };

  return (
    <div className="space-y-6">
      {/* Nagłówek */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{checklista.nazwa}</h1>
          <p className="text-slate-500 mt-1">
            {projekt?.nazwa} • {czesc?.nazwa} • Wersja {checklista.wersja}
          </p>
        </div>
        <div className="flex gap-2">
          {/* Przełącznik języka */}
          <div className="flex bg-slate-100 rounded-lg p-1">
            {(['pl', 'de', 'en'] as const).map(lang => (
              <button
                key={lang}
                onClick={() => setActiveJezyk(lang)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  activeJezyk === lang 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            onClick={onEdit}
            className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <Edit2 className="w-5 h-5" />
            Edytuj
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Zamknij
          </button>
        </div>
      </div>
      
      {/* Lista pytań */}
      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        {(checklista.pytania || []).filter((p: PytanieChecklisty) => p.aktywne).map(pytanie => (
          <div 
            key={pytanie.id}
            className={`p-4 ${pytanie.krytyczny ? 'bg-red-50 border-l-4 border-red-500' : ''}`}
          >
            <div className="flex items-start gap-4">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 ${
                pytanie.krytyczny 
                  ? 'bg-red-200 text-red-800' 
                  : 'bg-slate-200 text-slate-700'
              }`}>
                {pytanie.numer}
              </span>
              
              <div className="flex-1">
                <div className="font-medium text-slate-800">
                  {getTrescValue(pytanie.tresc, activeJezyk)}
                </div>
                
                {pytanie.opis && getTrescValue(pytanie.opis as string | TekstWielojezyczny, activeJezyk) && (
                  <div className="mt-1 text-sm text-slate-500 italic">
                    💡 {getTrescValue(pytanie.opis as string | TekstWielojezyczny, activeJezyk)}
                  </div>
                )}
                
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="px-2 py-0.5 bg-slate-100 rounded text-xs text-slate-600">
                    {pytanie.kategoria ? kategorie[pytanie.kategoria] : 'Inne'}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    pytanie.wagaVDA === 'A' ? 'bg-red-100 text-red-700' :
                    pytanie.wagaVDA === 'B' ? 'bg-amber-100 text-amber-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    VDA: {pytanie.wagaVDA}
                  </span>
                  {pytanie.tolerancjaMin !== undefined && (
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">
                      {pytanie.tolerancjaMin} - {pytanie.tolerancjaMax} {pytanie.jednostka}
                    </span>
                  )}
                  {pytanie.wymagaZdjecia && (
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs flex items-center gap-1">
                      <Image className="w-3 h-3" />
                      Foto przy NOK
                    </span>
                  )}
                  {(pytanie.zalaczniki || []).length > 0 && (
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs flex items-center gap-1">
                      <LinkIcon className="w-3 h-3" />
                      {(pytanie.zalaczniki || []).length} załączników
                    </span>
                  )}
                </div>
              </div>
              
              <div className="flex gap-2">
                <div className="w-16 h-8 border-2 border-green-300 rounded flex items-center justify-center text-xs text-green-600">
                  OK
                </div>
                <div className="w-16 h-8 border-2 border-red-300 rounded flex items-center justify-center text-xs text-red-600">
                  NOK
                </div>
                <div className="w-16 h-8 border-2 border-slate-300 rounded flex items-center justify-center text-xs text-slate-500">
                  N/A
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Pomocnicze funkcje
function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
