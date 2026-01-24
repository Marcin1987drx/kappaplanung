'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Save,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Beaker,
  Plus,
  Trash2,
  Calendar
} from 'lucide-react';

interface PunktPomiarowy {
  id: string;
  nazwa: string;
  opis?: string;
  kolejnosc: number;
}

interface Szablon {
  id: string;
  nazwa: string;
  sapNumer: string | null;
  material: string;
  strona: string | null;
  tolerancjaGraniczna: number;
  tolerancjaOstrzegawcza: number;
  jednostka: string;
  punktyPomiarowe: PunktPomiarowy[];
}

interface WynikPunktu {
  punktId: string;
  wartosc: number | string;
  komentarz: string;
  dodatkowy: boolean;
}

interface AdhesionTestFormProps {
  onComplete?: () => void;
}

export function AdhesionTestForm({ onComplete }: AdhesionTestFormProps) {
  const [szablony, setSzablony] = useState<Szablon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [selectedSzablonId, setSelectedSzablonId] = useState<string>('');
  const [selectedSzablon, setSelectedSzablon] = useState<Szablon | null>(null);
  
  const [dataTestu, setDataTestu] = useState(new Date().toISOString().split('T')[0]);
  const [numerPartii, setNumerPartii] = useState('');
  const [komentarz, setKomentarz] = useState('');
  const [kwartal, setKwartal] = useState(Math.ceil((new Date().getMonth() + 1) / 3));
  const [rok, setRok] = useState(new Date().getFullYear());
  
  const [wyniki, setWyniki] = useState<WynikPunktu[]>([]);
  const [dodatkowePunkty, setDodatkowePunkty] = useState<{ nazwa: string; wartosc: number | string; komentarz: string }[]>([]);

  useEffect(() => {
    const fetchSzablony = async () => {
      try {
        const res = await fetch('/api/przyczepnosc/szablony?aktywny=true');
        if (res.ok) {
          const data = await res.json();
          setSzablony(data);
        }
      } catch (err) {
        console.error('Błąd:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSzablony();
  }, []);

  // Funkcja pomocnicza do inicjalizacji wyników
  const initWyniki = useCallback((szablon: Szablon) => {
    return szablon.punktyPomiarowe.map(p => ({
      punktId: p.id,
      wartosc: '',
      komentarz: '',
      dodatkowy: false
    }));
  }, []);

  useEffect(() => {
    if (selectedSzablonId) {
      const szablon = szablony.find(s => s.id === selectedSzablonId);
      setSelectedSzablon(szablon || null);
      if (szablon) {
        setWyniki(initWyniki(szablon));
        setDodatkowePunkty([]);
      }
    } else {
      setSelectedSzablon(null);
      setWyniki([]);
    }
  }, [selectedSzablonId, szablony, initWyniki]);

  const updateWynik = (punktId: string, field: string, value: string | number) => {
    setWyniki(prev => prev.map(w => 
      w.punktId === punktId ? { ...w, [field]: value } : w
    ));
  };

  const addDodatkowyPunkt = () => {
    setDodatkowePunkty(prev => [
      ...prev,
      { nazwa: `Dodatkowy ${prev.length + 1}`, wartosc: '', komentarz: '' }
    ]);
  };

  const removeDodatkowyPunkt = (index: number) => {
    setDodatkowePunkty(prev => prev.filter((_, i) => i !== index));
  };

  const updateDodatkowyPunkt = (index: number, field: string, value: string | number) => {
    setDodatkowePunkty(prev => prev.map((p, i) => 
      i === index ? { ...p, [field]: value } : p
    ));
  };

  const getStatusKolor = (wartosc: number | string): 'OK' | 'OSTRZEZENIE' | 'NOK' | null => {
    if (!selectedSzablon || wartosc === '' || wartosc === null) return null;
    const val = typeof wartosc === 'string' ? parseFloat(wartosc) : wartosc;
    if (isNaN(val)) return null;
    
    if (val < selectedSzablon.tolerancjaGraniczna) return 'NOK';
    if (val < selectedSzablon.tolerancjaOstrzegawcza) return 'OSTRZEZENIE';
    return 'OK';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSzablon) return;
    
    setSaving(true);
    
    try {
      // Przygotuj wyniki (tylko te z wartością)
      const wynikiDoZapisu = wyniki
        .filter(w => w.wartosc !== '' && w.wartosc !== null)
        .map(w => ({
          punktId: w.punktId,
          wartosc: typeof w.wartosc === 'string' ? parseFloat(w.wartosc) : w.wartosc,
          komentarz: w.komentarz || undefined,
          dodatkowy: false
        }));

      const res = await fetch('/api/przyczepnosc/testy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          szablonId: selectedSzablon.id,
          dataTestu,
          kwartal,
          rok,
          numerPartii: numerPartii || undefined,
          komentarz: komentarz || undefined,
          wyniki: wynikiDoZapisu
        })
      });

      if (res.ok) {
        // Reset formularza
        setSelectedSzablonId('');
        setNumerPartii('');
        setKomentarz('');
        setWyniki([]);
        setDodatkowePunkty([]);
        
        if (onComplete) onComplete();
      }
    } catch (err) {
      console.error('Błąd:', err);
    } finally {
      setSaving(false);
    }
  };

  // Oblicz statystyki na bieżąco
  const obliczStatystyki = () => {
    const wartosci = wyniki
      .filter(w => w.wartosc !== '' && !isNaN(parseFloat(String(w.wartosc))))
      .map(w => parseFloat(String(w.wartosc)));
    
    if (wartosci.length === 0) return null;
    
    const srednia = wartosci.reduce((a, b) => a + b, 0) / wartosci.length;
    const min = Math.min(...wartosci);
    const max = Math.max(...wartosci);
    
    const statusy = wartosci.map(v => getStatusKolor(v));
    const liczbaOK = statusy.filter(s => s === 'OK').length;
    const liczbaOstrzezen = statusy.filter(s => s === 'OSTRZEZENIE').length;
    const liczbaNOK = statusy.filter(s => s === 'NOK').length;
    
    return { srednia, min, max, liczbaOK, liczbaOstrzezen, liczbaNOK, total: wartosci.length };
  };

  const stats = obliczStatystyki();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
          <Beaker className="w-6 h-6 text-purple-600" />
          Nowy Test Przyczepności
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Wybór części i dane podstawowe */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Wybierz część *
              </label>
              <select
                value={selectedSzablonId}
                onChange={(e) => setSelectedSzablonId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              >
                <option value="">-- Wybierz szablon części --</option>
                {szablony.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.nazwa} {s.sapNumer && `(${s.sapNumer})`} - {s.material}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data testu
              </label>
              <input
                type="date"
                value={dataTestu}
                onChange={(e) => setDataTestu(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kwartał / Rok
              </label>
              <div className="flex gap-2">
                <select
                  value={kwartal}
                  onChange={(e) => setKwartal(parseInt(e.target.value))}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value={1}>Q1</option>
                  <option value={2}>Q2</option>
                  <option value={3}>Q3</option>
                  <option value={4}>Q4</option>
                </select>
                <input
                  type="number"
                  value={rok}
                  onChange={(e) => setRok(parseInt(e.target.value))}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Numer partii / LOT
              </label>
              <input
                type="text"
                value={numerPartii}
                onChange={(e) => setNumerPartii(e.target.value)}
                placeholder="np. LOT-2026-001"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Tolerancje info */}
          {selectedSzablon && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <span className="text-sm text-gray-500">Wybrana część:</span>
                  <span className="ml-2 font-medium">{selectedSzablon.nazwa}</span>
                  {selectedSzablon.strona && (
                    <span className="ml-2 text-gray-500">({selectedSzablon.strona})</span>
                  )}
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span>OK: ≥ {selectedSzablon.tolerancjaOstrzegawcza} {selectedSzablon.jednostka}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <span>Ostrzeżenie: {selectedSzablon.tolerancjaGraniczna} - {selectedSzablon.tolerancjaOstrzegawcza} {selectedSzablon.jednostka}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span>NOK: &lt; {selectedSzablon.tolerancjaGraniczna} {selectedSzablon.jednostka}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Punkty pomiarowe */}
          {selectedSzablon && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Punkty pomiarowe ({selectedSzablon.punktyPomiarowe.length})
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedSzablon.punktyPomiarowe.map((punkt, idx) => {
                  const wynik = wyniki.find(w => w.punktId === punkt.id);
                  const status = wynik ? getStatusKolor(wynik.wartosc) : null;
                  
                  return (
                    <div 
                      key={punkt.id}
                      className={`p-4 rounded-lg border-2 transition-colors ${
                        status === 'OK' ? 'border-green-300 bg-green-50' :
                        status === 'OSTRZEZENIE' ? 'border-yellow-300 bg-yellow-50' :
                        status === 'NOK' ? 'border-red-300 bg-red-50' :
                        'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium ${
                            status === 'OK' ? 'bg-green-500 text-white' :
                            status === 'OSTRZEZENIE' ? 'bg-yellow-500 text-white' :
                            status === 'NOK' ? 'bg-red-500 text-white' :
                            'bg-gray-200 text-gray-600'
                          }`}>
                            {idx + 1}
                          </div>
                          <div>
                            <div className="font-medium">{punkt.nazwa}</div>
                            {punkt.opis && (
                              <div className="text-xs text-gray-500">{punkt.opis}</div>
                            )}
                          </div>
                        </div>
                        {status && (
                          <div>
                            {status === 'OK' && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                            {status === 'OSTRZEZENIE' && <AlertTriangle className="w-5 h-5 text-yellow-500" />}
                            {status === 'NOK' && <XCircle className="w-5 h-5 text-red-500" />}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.1"
                          value={wynik?.wartosc || ''}
                          onChange={(e) => updateWynik(punkt.id, 'wartosc', e.target.value)}
                          placeholder="Wartość"
                          className={`flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                            status === 'NOK' ? 'border-red-300' :
                            status === 'OSTRZEZENIE' ? 'border-yellow-300' :
                            'border-gray-300'
                          }`}
                        />
                        <span className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 text-sm">
                          {selectedSzablon.jednostka}
                        </span>
                      </div>
                      
                      <input
                        type="text"
                        value={wynik?.komentarz || ''}
                        onChange={(e) => updateWynik(punkt.id, 'komentarz', e.target.value)}
                        placeholder="Komentarz (opcjonalnie)"
                        className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Dodatkowe punkty */}
              {dodatkowePunkty.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-md font-medium text-gray-700 mb-3">Dodatkowe pomiary</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {dodatkowePunkty.map((punkt, idx) => {
                      const status = getStatusKolor(punkt.wartosc);
                      
                      return (
                        <div 
                          key={idx}
                          className={`p-4 rounded-lg border-2 transition-colors ${
                            status === 'OK' ? 'border-green-300 bg-green-50' :
                            status === 'OSTRZEZENIE' ? 'border-yellow-300 bg-yellow-50' :
                            status === 'NOK' ? 'border-red-300 bg-red-50' :
                            'border-gray-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <input
                              type="text"
                              value={punkt.nazwa}
                              onChange={(e) => updateDodatkowyPunkt(idx, 'nazwa', e.target.value)}
                              className="flex-1 font-medium bg-transparent border-none p-0 focus:ring-0"
                            />
                            <button
                              type="button"
                              onClick={() => removeDodatkowyPunkt(idx)}
                              className="p-1 text-gray-400 hover:text-red-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          
                          <div className="flex gap-2">
                            <input
                              type="number"
                              step="0.1"
                              value={punkt.wartosc}
                              onChange={(e) => updateDodatkowyPunkt(idx, 'wartosc', e.target.value)}
                              placeholder="Wartość"
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                            <span className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 text-sm">
                              {selectedSzablon.jednostka}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={addDodatkowyPunkt}
                className="mt-4 flex items-center gap-2 px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Dodaj dodatkowy pomiar
              </button>
            </div>
          )}

          {/* Statystyki na żywo */}
          {stats && (
            <div className="bg-purple-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-purple-900 mb-3">Statystyki testu</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
                <div>
                  <div className="text-gray-500">Pomiarów</div>
                  <div className="font-medium text-lg">{stats.total}</div>
                </div>
                <div>
                  <div className="text-gray-500">Średnia</div>
                  <div className="font-medium text-lg">{stats.srednia.toFixed(2)} N</div>
                </div>
                <div>
                  <div className="text-gray-500">Min / Max</div>
                  <div className="font-medium text-lg">{stats.min.toFixed(1)} / {stats.max.toFixed(1)}</div>
                </div>
                <div>
                  <div className="text-gray-500">OK</div>
                  <div className="font-medium text-lg text-green-600">{stats.liczbaOK}</div>
                </div>
                <div>
                  <div className="text-gray-500">Ostrzeżenia</div>
                  <div className="font-medium text-lg text-yellow-600">{stats.liczbaOstrzezen}</div>
                </div>
                <div>
                  <div className="text-gray-500">NOK</div>
                  <div className="font-medium text-lg text-red-600">{stats.liczbaNOK}</div>
                </div>
              </div>
            </div>
          )}

          {/* Komentarz ogólny */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Komentarz ogólny
            </label>
            <textarea
              value={komentarz}
              onChange={(e) => setKomentarz(e.target.value)}
              rows={3}
              placeholder="Dodatkowe uwagi do testu..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Przycisk zapisu */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <button
              type="submit"
              disabled={!selectedSzablon || saving}
              className="flex items-center gap-2 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Zapisywanie...' : 'Zapisz test'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
