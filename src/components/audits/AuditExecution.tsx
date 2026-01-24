'use client';

import { useState, useMemo, useRef } from 'react';
import { useStore } from '@/lib/store-db';
import { 
  Audyt, 
  OdpowiedzAudytu, 
  StatusOdpowiedzi, 
  PytanieChecklisty,
  Checklista,
  ZalacznikPytania
} from '@/types';
import { 
  Play, 
  Pause, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Camera,
  MessageSquare,
  AlertTriangle,
  Clock,
  Save,
  Send,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Image,
  FileText,
  Info,
  Zap
} from 'lucide-react';

export function AuditExecution() {
  const { 
    checklisty, 
    projekty, 
    uzytkownicy, 
    audyty,
    przypisania,
    dodajAudyt, 
    edytujAudyt 
  } = useStore();
  
  const [selectedChecklistaId, setSelectedChecklistaId] = useState<string | null>(null);
  const [currentAudyt, setCurrentAudyt] = useState<Audyt | null>(null);
  const [currentPytanieIndex, setCurrentPytanieIndex] = useState(0);
  const [activeJezyk, setActiveJezyk] = useState<'pl' | 'de' | 'en'>('pl');
  
  // Formularz nowego audytu
  const [iloscSprawdzonych, setIloscSprawdzonych] = useState(5);
  const [numerPartii, setNumerPartii] = useState('');
  const [wybranyAudytor, setWybranyAudytor] = useState('');
  
  // Uzyskaj dostępne checklisty
  const dostepneChecklisty = checklisty.filter(ch => ch.aktywna);
  
  // Wybrana checklista (na podstawie ID)
  const selectedChecklista = useMemo(() => {
    return dostepneChecklisty.find(ch => ch.id === selectedChecklistaId) || null;
  }, [dostepneChecklisty, selectedChecklistaId]);
  
  // Historia NOK dla podświetlania
  const historiaNOK = useMemo(() => {
    const historia: Record<string, number> = {};
    audyty
      .filter(a => a.status === 'zakonczony')
      .forEach(a => {
        (a.odpowiedzi || [])
          .filter((o: { odpowiedz?: string; pytanieId?: string }) => o.odpowiedz === 'nie' || o.odpowiedz === 'NOK')
          .forEach((o: { pytanieId?: string }) => {
            const key = `${a.czescId}_${o.pytanieId}`;
            historia[key] = (historia[key] || 0) + 1;
          });
      });
    return historia;
  }, [audyty]);
  
  // Rozpocznij nowy audyt
  const handleRozpocznijAudyt = () => {
    if (!selectedChecklista || !wybranyAudytor) return;
    
    const now = new Date().toISOString();
    const nowyAudyt: Omit<Audyt, 'id'> = {
      checklistaId: selectedChecklista.id,
      projektId: selectedChecklista.projektId,
      czescId: selectedChecklista.czescId,
      audytorId: wybranyAudytor,
      dataAudytu: new Date().toISOString().split('T')[0],
      godzinaRozpoczecia: new Date().toTimeString().slice(0, 5),
      iloscSprawdzonych,
      numerPartii: numerPartii || undefined,
      odpowiedzi: selectedChecklista.pytania
        .filter((p: PytanieChecklisty) => p.aktywne)
        .map((p: PytanieChecklisty) => ({
          pytanieId: p.id,
          status: 'niesprawdzone' as StatusOdpowiedzi,
          zdjecia: [],
        })),
      status: 'w_trakcie',
      createdAt: now,
      updatedAt: now,
    };
    
    dodajAudyt(nowyAudyt);
    
    // Pobierz nowo dodany audyt
    setTimeout(() => {
      const nowy = useStore.getState().audyty.slice(-1)[0];
      if (nowy) {
        setCurrentAudyt(nowy);
        setCurrentPytanieIndex(0);
      }
    }, 100);
  };
  
  // Aktualizuj odpowiedź
  const handleOdpowiedz = (status: StatusOdpowiedzi) => {
    if (!currentAudyt) return;
    
    const pytanie = selectedChecklista?.pytania.filter((p: PytanieChecklisty) => p.aktywne)[currentPytanieIndex];
    if (!pytanie) return;
    
    const noweOdpowiedzi = (currentAudyt.odpowiedzi || []).map(o => 
      o.pytanieId === pytanie.id 
        ? { ...o, status, czasOdpowiedzi: new Date().toISOString() }
        : o
    );
    
    edytujAudyt(currentAudyt.id, { odpowiedzi: noweOdpowiedzi });
    setCurrentAudyt({ ...currentAudyt, odpowiedzi: noweOdpowiedzi });
    
    // Automatycznie przejdź do następnego pytania
    if (currentPytanieIndex < (selectedChecklista?.pytania.filter((p: PytanieChecklisty) => p.aktywne).length || 0) - 1) {
      setCurrentPytanieIndex(currentPytanieIndex + 1);
    }
  };
  
  // Dodaj komentarz do aktualnej odpowiedzi
  const handleDodajKomentarz = (komentarz: string) => {
    if (!currentAudyt) return;
    
    const pytanie = selectedChecklista?.pytania.filter((p: PytanieChecklisty) => p.aktywne)[currentPytanieIndex];
    if (!pytanie) return;
    
    const noweOdpowiedzi = (currentAudyt.odpowiedzi || []).map(o => 
      o.pytanieId === pytanie.id 
        ? { ...o, komentarz }
        : o
    );
    
    edytujAudyt(currentAudyt.id, { odpowiedzi: noweOdpowiedzi });
    setCurrentAudyt({ ...currentAudyt, odpowiedzi: noweOdpowiedzi });
  };
  
  // Dodaj wartość pomiarową
  const handleDodajWartoscPomiarowa = (wartosc: number) => {
    if (!currentAudyt) return;
    
    const pytanie = selectedChecklista?.pytania.filter((p: PytanieChecklisty) => p.aktywne)[currentPytanieIndex];
    if (!pytanie) return;
    
    // Automatycznie ustaw OK/NOK na podstawie tolerancji
    let status: StatusOdpowiedzi = 'niesprawdzone';
    if (pytanie.tolerancjaMin !== undefined && pytanie.tolerancjaMax !== undefined) {
      status = (wartosc >= pytanie.tolerancjaMin && wartosc <= pytanie.tolerancjaMax) ? 'ok' : 'nok';
    }
    
    const noweOdpowiedzi = (currentAudyt.odpowiedzi || []).map(o => 
      o.pytanieId === pytanie.id 
        ? { ...o, wartoscPomiarowa: wartosc, status, czasOdpowiedzi: new Date().toISOString() }
        : o
    );
    
    edytujAudyt(currentAudyt.id, { odpowiedzi: noweOdpowiedzi });
    setCurrentAudyt({ ...currentAudyt, odpowiedzi: noweOdpowiedzi });
  };
  
  // Zakończ audyt
  const handleZakonczAudyt = () => {
    if (!currentAudyt || !selectedChecklista) return;
    
    // Wylicz wynik VDA 6.5
    const aktywnePytania = selectedChecklista.pytania.filter((p: PytanieChecklisty) => p.aktywne);
    const odpowiedzi = currentAudyt.odpowiedzi || [];
    
    let punktyMax = 0;
    let punktyUzyskane = 0;
    
    aktywnePytania.forEach((pytanie: PytanieChecklisty) => {
      const odpowiedz = odpowiedzi.find((o: OdpowiedzAudytu) => o.pytanieId === pytanie.id);
      const waga = (pytanie as PytanieChecklisty & { wagaVDA?: string }).wagaVDA === 'A' ? 10 : (pytanie as PytanieChecklisty & { wagaVDA?: string }).wagaVDA === 'B' ? 5 : 1;
      
      punktyMax += waga;
      
      if (odpowiedz?.status === 'ok') {
        punktyUzyskane += waga;
      } else if (odpowiedz?.status === 'na') {
        punktyMax -= waga; // Nie liczymy N/A
      }
    });
    
    const wynikProcentowy = punktyMax > 0 ? Math.round((punktyUzyskane / punktyMax) * 100) : 0;
    
    edytujAudyt(currentAudyt.id, {
      status: 'zakonczony',
      godzinaZakonczenia: new Date().toTimeString().slice(0, 5),
      wynikProcentowy,
    });
    
    // Reset
    setCurrentAudyt(null);
    setSelectedChecklistaId(null);
    setCurrentPytanieIndex(0);
  };
  
  // Widok wyboru checklisty (przed rozpoczęciem audytu)
  if (!currentAudyt) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Wykonaj audyt</h1>
          <p className="text-slate-500 mt-1">
            Wybierz checklistę i rozpocznij audyt
          </p>
        </div>
        
        {dostepneChecklisty.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <FileText className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-600">Brak aktywnych checklist</h3>
            <p className="text-slate-400 mt-1">
              Utwórz najpierw checklistę w zakładce "Checklisty"
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Lista checklist */}
            <div className="space-y-4">
              <h2 className="font-semibold text-slate-700">Wybierz checklistę</h2>
              {dostepneChecklisty.map(ch => {
                const projekt = projekty.find(p => p.id === ch.projektId);
                const czesc = projekt?.czesci.find(c => c.id === ch.czescId);
                const ostatniAudyt = audyty
                  .filter(a => a.checklistaId === ch.id && a.status === 'zakonczony')
                  .sort((a, b) => new Date(b.dataAudytu).getTime() - new Date(a.dataAudytu).getTime())[0];
                
                // Sprawdź czy były NOK w ostatnim audycie
                const ostatnieNOK = (ostatniAudyt?.odpowiedzi || []).filter((o: OdpowiedzAudytu) => o.status === 'nok').length;
                
                return (
                  <div 
                    key={ch.id}
                    onClick={() => setSelectedChecklistaId(ch.id)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      selectedChecklista?.id === ch.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-800">{ch.nazwa}</h3>
                        <p className="text-sm text-slate-500 mt-1">
                          {projekt?.nazwa} • {czesc?.nazwa}
                        </p>
                        <div className="flex items-center gap-2 mt-2 text-xs">
                          <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600">
                            {ch.pytania.filter((p: PytanieChecklisty) => p.aktywne).length} pytań
                          </span>
                          {ostatniAudyt && (
                            <span className="text-slate-400">
                              Ostatni: {formatDate(ostatniAudyt.dataAudytu)}
                            </span>
                          )}
                        </div>
                      </div>
                      {ostatnieNOK > 0 && (
                        <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          {ostatnieNOK} NOK
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Formularz rozpoczęcia */}
            {selectedChecklista && (
              <div className="bg-white rounded-xl border border-gray-200 p-6 h-fit">
                <h2 className="font-semibold text-slate-800 mb-4">Rozpocznij audyt</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Audytor
                    </label>
                    <select
                      value={wybranyAudytor}
                      onChange={(e) => setWybranyAudytor(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Wybierz audytora</option>
                      {uzytkownicy.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.imie} {u.nazwisko}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Ilość sprawdzanych sztuk
                    </label>
                    <input
                      type="number"
                      value={iloscSprawdzonych}
                      onChange={(e) => setIloscSprawdzonych(parseInt(e.target.value) || 1)}
                      min={1}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Numer partii / LOT (opcjonalnie)
                    </label>
                    <input
                      type="text"
                      value={numerPartii}
                      onChange={(e) => setNumerPartii(e.target.value)}
                      placeholder="np. LOT2026-01-20"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Język checklisty
                    </label>
                    <div className="flex bg-slate-100 rounded-lg p-1">
                      {(['pl', 'de', 'en'] as const).map(lang => (
                        <button
                          key={lang}
                          onClick={() => setActiveJezyk(lang)}
                          className={`flex-1 px-3 py-2 text-sm rounded-md transition-colors ${
                            activeJezyk === lang 
                              ? 'bg-white text-slate-800 shadow-sm' 
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          {lang === 'pl' ? '🇵🇱 Polski' : lang === 'de' ? '🇩🇪 Deutsch' : '🇬🇧 English'}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <button
                    onClick={handleRozpocznijAudyt}
                    disabled={!wybranyAudytor}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
                  >
                    <Play className="w-5 h-5" />
                    Rozpocznij audyt
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
  
  // Widok wykonywania audytu
  if (currentAudyt && selectedChecklista) {
    const aktywnePytania = selectedChecklista.pytania.filter((p: PytanieChecklisty) => p.aktywne);
    const currentPytanie = aktywnePytania[currentPytanieIndex];
    const odpowiedzi = currentAudyt.odpowiedzi || [];
    const currentOdpowiedz = odpowiedzi.find(o => o.pytanieId === currentPytanie?.id);
    
    // Sprawdź czy to pytanie miało NOK w przeszłości
    const klucz = `${currentAudyt.czescId}_${currentPytanie?.id}`;
    const iloscPoprzednichNOK = historiaNOK[klucz] || 0;
    
    // Postęp
    const odpowiedziane = odpowiedzi.filter(o => o.status !== 'niesprawdzone').length;
    const postepProcent = Math.round((odpowiedziane / aktywnePytania.length) * 100);
    
    return (
      <div className="h-full flex flex-col">
        {/* Nagłówek audytu */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-slate-800">{selectedChecklista.nazwa}</h1>
              <p className="text-sm text-slate-500">
                {projekty.find(p => p.id === selectedChecklista.projektId)?.nazwa} • 
                {iloscSprawdzonych} szt. • 
                {numerPartii && `LOT: ${numerPartii}`}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {/* Przełącznik języka */}
              <div className="flex bg-slate-100 rounded-lg p-0.5">
                {(['pl', 'de', 'en'] as const).map(lang => (
                  <button
                    key={lang}
                    onClick={() => setActiveJezyk(lang)}
                    className={`px-2 py-1 text-xs rounded transition-colors ${
                      activeJezyk === lang 
                        ? 'bg-white text-slate-800 shadow-sm' 
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {lang.toUpperCase()}
                  </button>
                ))}
              </div>
              
              <div className="text-sm text-slate-500">
                <Clock className="w-4 h-4 inline mr-1" />
                Start: {currentAudyt.godzinaRozpoczecia}
              </div>
              
              <button
                onClick={handleZakonczAudyt}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Send className="w-4 h-4" />
                Zakończ audyt
              </button>
            </div>
          </div>
          
          {/* Pasek postępu */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm text-slate-600 mb-1">
              <span>Postęp: {odpowiedziane} / {aktywnePytania.length}</span>
              <span>{postepProcent}%</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${postepProcent}%` }}
              />
            </div>
          </div>
        </div>
        
        {/* Główna część - pytanie */}
        <div className="flex-1 overflow-auto p-6">
          {currentPytanie && (
            <div className={`max-w-4xl mx-auto space-y-6 ${
              currentPytanie.krytyczny || iloscPoprzednichNOK > 0 
                ? 'bg-red-50 p-6 rounded-xl border-2 border-red-200' 
                : ''
            }`}>
              {/* Ostrzeżenia */}
              {(currentPytanie.krytyczny || iloscPoprzednichNOK > 0) && (
                <div className="flex items-center gap-2 text-red-700 bg-red-100 px-4 py-2 rounded-lg">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-medium">
                    {currentPytanie.krytyczny && 'Punkt krytyczny! '}
                    {iloscPoprzednichNOK > 0 && `Poprzednie NOK: ${iloscPoprzednichNOK}x - zwróć szczególną uwagę!`}
                  </span>
                </div>
              )}
              
              {/* Numer i kategoria */}
              <div className="flex items-center gap-4">
                <span className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${
                  currentPytanie.krytyczny 
                    ? 'bg-red-200 text-red-800' 
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {currentPytanie.numer}
                </span>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-slate-100 rounded-full text-sm text-slate-600">
                    {getKategoriaLabel(currentPytanie.kategoria)}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    currentPytanie.wagaVDA === 'A' ? 'bg-red-100 text-red-700' :
                    currentPytanie.wagaVDA === 'B' ? 'bg-amber-100 text-amber-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    VDA: {currentPytanie.wagaVDA}
                  </span>
                </div>
              </div>
              
              {/* Treść pytania */}
              <div className="text-2xl font-semibold text-slate-800">
                {currentPytanie.tresc[activeJezyk] || currentPytanie.tresc.pl}
              </div>
              
              {/* Opis/podpowiedź */}
              {currentPytanie.opis?.[activeJezyk] && (
                <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <div className="text-slate-700">
                    {currentPytanie.opis[activeJezyk]}
                  </div>
                </div>
              )}
              
              {/* Tolerancje i wartość pomiarowa */}
              {currentPytanie.tolerancjaMin !== undefined && (
                <div className="p-4 bg-white rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-slate-700">Wartość pomiarowa</span>
                    <span className="text-sm text-slate-500">
                      Tolerancja: {currentPytanie.tolerancjaMin} - {currentPytanie.tolerancjaMax} {currentPytanie.jednostka}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      step="0.01"
                      value={currentOdpowiedz?.wartoscPomiarowa ?? ''}
                      onChange={(e) => handleDodajWartoscPomiarowa(parseFloat(e.target.value))}
                      className="flex-1 px-4 py-3 text-lg border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder={`Wprowadź wartość (${currentPytanie.jednostka})`}
                    />
                    {currentOdpowiedz?.wartoscPomiarowa !== undefined && (
                      <span className={`px-4 py-3 rounded-lg font-medium ${
                        currentOdpowiedz.wartoscPomiarowa >= (currentPytanie.tolerancjaMin || 0) &&
                        currentOdpowiedz.wartoscPomiarowa <= (currentPytanie.tolerancjaMax || 0)
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {currentOdpowiedz.wartoscPomiarowa >= (currentPytanie.tolerancjaMin || 0) &&
                        currentOdpowiedz.wartoscPomiarowa <= (currentPytanie.tolerancjaMax || 0)
                          ? 'W tolerancji'
                          : 'Poza tolerancją'}
                      </span>
                    )}
                  </div>
                </div>
              )}
              
              {/* Przyciski odpowiedzi */}
              <div className="flex gap-4">
                <button
                  onClick={() => handleOdpowiedz('ok')}
                  className={`flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-xl text-lg font-medium transition-all ${
                    currentOdpowiedz?.status === 'ok'
                      ? 'bg-green-600 text-white shadow-lg scale-105'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  <CheckCircle2 className="w-6 h-6" />
                  OK
                </button>
                <button
                  onClick={() => handleOdpowiedz('nok')}
                  className={`flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-xl text-lg font-medium transition-all ${
                    currentOdpowiedz?.status === 'nok'
                      ? 'bg-red-600 text-white shadow-lg scale-105'
                      : 'bg-red-100 text-red-700 hover:bg-red-200'
                  }`}
                >
                  <XCircle className="w-6 h-6" />
                  NOK
                </button>
                <button
                  onClick={() => handleOdpowiedz('na')}
                  className={`flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-xl text-lg font-medium transition-all ${
                    currentOdpowiedz?.status === 'na'
                      ? 'bg-slate-600 text-white shadow-lg scale-105'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <HelpCircle className="w-6 h-6" />
                  N/A
                </button>
              </div>
              
              {/* Komentarz */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Komentarz (opcjonalnie)
                </label>
                <div className="flex items-start gap-3">
                  <textarea
                    value={currentOdpowiedz?.komentarz || ''}
                    onChange={(e) => handleDodajKomentarz(e.target.value)}
                    rows={2}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Dodaj komentarz lub uwagi..."
                  />
                  {currentPytanie.wymagaZdjecia && currentOdpowiedz?.status === 'nok' && (
                    <button className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors">
                      <Camera className="w-5 h-5" />
                      Dodaj zdjęcie
                    </button>
                  )}
                </div>
              </div>
              
              {/* Załączniki */}
              {currentPytanie.zalaczniki.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Materiały pomocnicze
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {currentPytanie.zalaczniki.map((z: ZalacznikPytania) => (
                      <a
                        key={z.id}
                        href={z.url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                      >
                        {z.typ === 'norma' && <FileText className="w-4 h-4 text-blue-500" />}
                        {z.typ === 'rysunek' && <Image className="w-4 h-4 text-green-500" />}
                        {z.typ === 'zwolnienie' && <CheckCircle2 className="w-4 h-4 text-amber-500" />}
                        {z.typ === 'instrukcja' && <FileText className="w-4 h-4 text-purple-500" />}
                        {z.nazwa}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Nawigacja */}
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <button
              onClick={() => setCurrentPytanieIndex(Math.max(0, currentPytanieIndex - 1))}
              disabled={currentPytanieIndex === 0}
              className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              Poprzednie
            </button>
            
            {/* Miniaturki pytań */}
            <div className="flex items-center gap-1">
              {aktywnePytania.map((p: PytanieChecklisty & { krytyczny?: boolean }, i: number) => {
                const odp = (currentAudyt.odpowiedzi || []).find((o: OdpowiedzAudytu) => o.pytanieId === p.id);
                const hasNOKHistory = (historiaNOK[`${currentAudyt.czescId}_${p.id}`] || 0) > 0;
                
                return (
                  <button
                    key={p.id}
                    onClick={() => setCurrentPytanieIndex(i)}
                    className={`w-8 h-8 rounded text-xs font-medium transition-all ${
                      i === currentPytanieIndex
                        ? 'bg-blue-600 text-white scale-110'
                        : odp?.status === 'ok'
                          ? 'bg-green-100 text-green-700'
                          : odp?.status === 'nok'
                            ? 'bg-red-100 text-red-700'
                            : odp?.status === 'na'
                              ? 'bg-slate-100 text-slate-600'
                              : hasNOKHistory || p.krytyczny
                                ? 'bg-red-50 text-red-400 border border-red-200'
                                : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            
            <button
              onClick={() => setCurrentPytanieIndex(Math.min(aktywnePytania.length - 1, currentPytanieIndex + 1))}
              disabled={currentPytanieIndex === aktywnePytania.length - 1}
              className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Następne
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }
  
  return null;
}

// Pomocnicze funkcje
function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function getKategoriaLabel(kategoria: string): string {
  const labels: Record<string, string> = {
    wymiary: 'Wymiary',
    wyglad: 'Wygląd',
    dokumentacja: 'Dokumentacja',
    funkcjonalnosc: 'Funkcjonalność',
    oznakowanie: 'Oznakowanie',
    opakowanie: 'Opakowanie',
    inne: 'Inne',
  };
  return labels[kategoria] || kategoria;
}
