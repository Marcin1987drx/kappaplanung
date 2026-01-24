'use client';

import { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Filter,
  Download,
  RefreshCw
} from 'lucide-react';

interface StatystykaSzablonu {
  szablonId: string;
  nazwa: string;
  sapNumer: string | null;
  material: string;
  tolerancjaGraniczna: number;
  tolerancjaOstrzegawcza: number;
  liczbaTestow: number;
  liczbaWynikow: number;
  srednia: number | null;
  minimum: number | null;
  maksimum: number | null;
  odchylenieStandardowe: number | null;
  liczbaOK: number;
  liczbaOstrzezen: number;
  liczbaNOK: number;
  cp: number | null;
  cpk: number | null;
}

interface TrendMiesiaca {
  miesiac: number;
  rok: number;
  etykieta: string;
  liczbaTestow: number;
  srednia: number | null;
  liczbaOK: number;
  liczbaOstrzezen: number;
  liczbaNOK: number;
}

interface DaneStatystyk {
  statystykiOgolne: {
    liczbaTestow: number;
    liczbaWynikow: number;
    srednia: number;
    minimum: number;
    maksimum: number;
    odchylenieStandardowe: number | null;
    liczbaOK: number;
    liczbaOstrzezen: number;
    liczbaNOK: number;
  };
  statystykiPerSzablon: StatystykaSzablonu[];
  trendCzasowy: TrendMiesiaca[];
}

export function AdhesionStatistics() {
  const [dane, setDane] = useState<DaneStatystyk | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterRok, setFilterRok] = useState<string>(new Date().getFullYear().toString());
  const [filterKwartal, setFilterKwartal] = useState<string>('');
  const [sortBy, setSortBy] = useState<'nazwa' | 'srednia' | 'cpk' | 'nok'>('nazwa');

  useEffect(() => {
    fetchStats();
  }, [filterRok, filterKwartal]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterRok) params.append('rok', filterRok);
      if (filterKwartal) params.append('kwartal', filterKwartal);

      const res = await fetch(`/api/przyczepnosc/statystyki?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setDane(data);
      }
    } catch (err) {
      console.error('Błąd:', err);
    } finally {
      setLoading(false);
    }
  };

  const getSortedSzablony = () => {
    if (!dane) return [];
    
    return [...dane.statystykiPerSzablon].sort((a, b) => {
      switch (sortBy) {
        case 'srednia':
          return (b.srednia || 0) - (a.srednia || 0);
        case 'cpk':
          return (b.cpk || 0) - (a.cpk || 0);
        case 'nok':
          return b.liczbaNOK - a.liczbaNOK;
        default:
          return a.nazwa.localeCompare(b.nazwa);
      }
    });
  };

  const getCpkColor = (cpk: number | null) => {
    if (cpk === null) return 'text-gray-400';
    if (cpk >= 1.33) return 'text-green-600';
    if (cpk >= 1.0) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getCpkBg = (cpk: number | null) => {
    if (cpk === null) return 'bg-gray-100';
    if (cpk >= 1.33) return 'bg-green-100';
    if (cpk >= 1.0) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!dane) {
    return (
      <div className="text-center py-12 text-gray-500">
        <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Brak danych do wyświetlenia</p>
      </div>
    );
  }

  const sortedSzablony = getSortedSzablony();

  return (
    <div className="space-y-6">
      {/* Filtry */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-500">Filtry:</span>
            </div>
            
            <select
              value={filterRok}
              onChange={(e) => setFilterRok(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="">Wszystkie lata</option>
              {[2024, 2025, 2026, 2027].map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <select
              value={filterKwartal}
              onChange={(e) => setFilterKwartal(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="">Wszystkie kwartały</option>
              <option value="1">Q1</option>
              <option value="2">Q2</option>
              <option value="3">Q3</option>
              <option value="4">Q4</option>
            </select>
          </div>

          <button
            onClick={fetchStats}
            className="flex items-center gap-2 px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Odśwież
          </button>
        </div>
      </div>

      {/* Podsumowanie */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm text-gray-500">Testów</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{dane.statystykiOgolne.liczbaTestow}</div>
          <div className="text-sm text-gray-500 mt-1">{dane.statystykiOgolne.liczbaWynikow} pomiarów</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm text-gray-500">Średnia globalna</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">{dane.statystykiOgolne.srednia.toFixed(1)} N</div>
          <div className="text-sm text-gray-500 mt-1">
            {dane.statystykiOgolne.minimum.toFixed(1)} - {dane.statystykiOgolne.maksimum.toFixed(1)} N
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm text-gray-500">Wskaźnik jakości</div>
          <div className="text-3xl font-bold text-green-600 mt-1">
            {dane.statystykiOgolne.liczbaWynikow > 0 
              ? ((dane.statystykiOgolne.liczbaOK / dane.statystykiOgolne.liczbaWynikow) * 100).toFixed(1)
              : 0}%
          </div>
          <div className="flex items-center gap-3 mt-1 text-sm">
            <span className="text-green-600">{dane.statystykiOgolne.liczbaOK} OK</span>
            <span className="text-yellow-600">{dane.statystykiOgolne.liczbaOstrzezen} ⚠️</span>
            <span className="text-red-600">{dane.statystykiOgolne.liczbaNOK} NOK</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm text-gray-500">Odch. standardowe</div>
          <div className="text-3xl font-bold text-gray-900 mt-1">
            {dane.statystykiOgolne.odchylenieStandardowe?.toFixed(2) || '-'} N
          </div>
          <div className="text-sm text-gray-500 mt-1">σ (sigma)</div>
        </div>
      </div>

      {/* Tabela szczegółowa */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Statystyki per część</h3>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Sortuj:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="nazwa">Nazwa</option>
                <option value="srednia">Średnia</option>
                <option value="cpk">Cpk</option>
                <option value="nok">Liczba NOK</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Część</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Testów</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Pomiarów</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Średnia</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Min</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Max</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">σ</th>
                <th className="text-center py-3 px-4 font-medium text-gray-500">OK / ⚠️ / NOK</th>
                <th className="text-center py-3 px-4 font-medium text-gray-500">Cp</th>
                <th className="text-center py-3 px-4 font-medium text-gray-500">Cpk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedSzablony.map(szablon => (
                <tr key={szablon.szablonId} className="hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-gray-900">{szablon.nazwa}</div>
                    <div className="text-xs text-gray-500 flex items-center gap-2">
                      {szablon.sapNumer && <span>{szablon.sapNumer}</span>}
                      <span className="capitalize">{szablon.material}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{szablon.liczbaTestow}</td>
                  <td className="py-3 px-4 text-right font-mono">{szablon.liczbaWynikow}</td>
                  <td className="py-3 px-4 text-right font-mono font-medium">
                    {szablon.srednia?.toFixed(1) || '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-gray-500">
                    {szablon.minimum?.toFixed(1) || '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-gray-500">
                    {szablon.maksimum?.toFixed(1) || '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-gray-500">
                    {szablon.odchylenieStandardowe?.toFixed(2) || '-'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-green-600 font-medium">{szablon.liczbaOK}</span>
                      <span className="text-gray-300">/</span>
                      <span className="text-yellow-600 font-medium">{szablon.liczbaOstrzezen}</span>
                      <span className="text-gray-300">/</span>
                      <span className="text-red-600 font-medium">{szablon.liczbaNOK}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {szablon.cp !== null ? (
                      <span className={`font-mono ${getCpkColor(szablon.cp)}`}>
                        {szablon.cp.toFixed(2)}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {szablon.cpk !== null ? (
                      <span className={`px-2 py-1 rounded font-mono font-medium ${getCpkBg(szablon.cpk)} ${getCpkColor(szablon.cpk)}`}>
                        {szablon.cpk.toFixed(2)}
                      </span>
                    ) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {sortedSzablony.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            Brak danych dla wybranych filtrów
          </div>
        )}
      </div>

      {/* Legenda Cpk */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Legenda wskaźnika Cpk (zdolność procesu)</h4>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 rounded bg-green-100 text-green-600 font-mono">≥ 1.33</span>
            <span className="text-gray-600">Proces zdolny (zielony)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 rounded bg-yellow-100 text-yellow-600 font-mono">1.0 - 1.33</span>
            <span className="text-gray-600">Proces wymaga uwagi (żółty)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 rounded bg-red-100 text-red-600 font-mono">&lt; 1.0</span>
            <span className="text-gray-600">Proces niezdolny (czerwony)</span>
          </div>
        </div>
      </div>

      {/* Trend miesięczny */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-purple-600" />
          Trend ostatnich 12 miesięcy
        </h3>
        
        <div className="space-y-3">
          {dane.trendCzasowy.map(miesiac => {
            const total = miesiac.liczbaOK + miesiac.liczbaOstrzezen + miesiac.liczbaNOK;
            const procOK = total > 0 ? (miesiac.liczbaOK / total * 100) : 0;
            const procOstrzezen = total > 0 ? (miesiac.liczbaOstrzezen / total * 100) : 0;
            const procNOK = total > 0 ? (miesiac.liczbaNOK / total * 100) : 0;
            
            return (
              <div key={miesiac.etykieta} className="flex items-center gap-4">
                <div className="w-20 text-sm text-gray-500 font-mono">{miesiac.etykieta}</div>
                <div className="flex-1 h-8 bg-gray-100 rounded-full overflow-hidden flex">
                  {procOK > 0 && (
                    <div 
                      className="bg-green-500 flex items-center justify-center text-white text-xs"
                      style={{ width: `${procOK}%` }}
                    >
                      {procOK > 15 && miesiac.liczbaOK}
                    </div>
                  )}
                  {procOstrzezen > 0 && (
                    <div 
                      className="bg-yellow-500 flex items-center justify-center text-white text-xs"
                      style={{ width: `${procOstrzezen}%` }}
                    >
                      {procOstrzezen > 15 && miesiac.liczbaOstrzezen}
                    </div>
                  )}
                  {procNOK > 0 && (
                    <div 
                      className="bg-red-500 flex items-center justify-center text-white text-xs"
                      style={{ width: `${procNOK}%` }}
                    >
                      {procNOK > 15 && miesiac.liczbaNOK}
                    </div>
                  )}
                </div>
                <div className="w-32 text-right text-sm">
                  {total > 0 ? (
                    <>
                      <span className="font-medium">{miesiac.liczbaTestow}</span>
                      <span className="text-gray-500"> testów</span>
                      {miesiac.srednia && (
                        <span className="text-gray-400 ml-2">ø {miesiac.srednia.toFixed(1)}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-gray-400">brak</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
