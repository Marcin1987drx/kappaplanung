'use client';

import { useState, useEffect } from 'react';
import {
  Beaker,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Activity,
  Target,
  Minus
} from 'lucide-react';

interface StatystykiOgolne {
  liczbaTestow: number;
  liczbaWynikow: number;
  srednia: number;
  minimum: number;
  maksimum: number;
  odchylenieStandardowe: number | null;
  liczbaOK: number;
  liczbaOstrzezen: number;
  liczbaNOK: number;
}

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
  statystykiOgolne: StatystykiOgolne;
  statystykiPerSzablon: StatystykaSzablonu[];
  trendCzasowy: TrendMiesiaca[];
}

export function AdhesionDashboard() {
  const [dane, setDane] = useState<DaneStatystyk | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/przyczepnosc/statystyki');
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
    fetchData();
  }, []);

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
        <Beaker className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Brak danych do wyświetlenia</p>
        <p className="text-sm mt-2">Dodaj szablony części i wykonaj pierwszy test</p>
      </div>
    );
  }

  const { statystykiOgolne, statystykiPerSzablon, trendCzasowy } = dane;

  // Oblicz procenty
  const calkowitaLiczba = statystykiOgolne.liczbaOK + statystykiOgolne.liczbaOstrzezen + statystykiOgolne.liczbaNOK;
  const procentOK = calkowitaLiczba > 0 ? (statystykiOgolne.liczbaOK / calkowitaLiczba * 100) : 0;
  const procentOstrzezen = calkowitaLiczba > 0 ? (statystykiOgolne.liczbaOstrzezen / calkowitaLiczba * 100) : 0;
  const procentNOK = calkowitaLiczba > 0 ? (statystykiOgolne.liczbaNOK / calkowitaLiczba * 100) : 0;

  // Trend - porównaj ostatnie 2 miesiące
  const ostatniMiesiac = trendCzasowy[trendCzasowy.length - 1];
  const przedostatniMiesiac = trendCzasowy[trendCzasowy.length - 2];
  const trendSredniej = ostatniMiesiac?.srednia && przedostatniMiesiac?.srednia
    ? ostatniMiesiac.srednia - przedostatniMiesiac.srednia
    : null;

  return (
    <div className="space-y-6">
      {/* Karty KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Liczba testów */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Liczba testów</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{statystykiOgolne.liczbaTestow}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-xl">
              <Beaker className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {statystykiOgolne.liczbaWynikow} pomiarów
          </p>
        </div>

        {/* Średnia */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Średnia wartość</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {statystykiOgolne.srednia.toFixed(1)} N
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-xl">
              <Activity className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div className="flex items-center gap-1 mt-2 text-sm">
            {trendSredniej !== null && (
              <>
                {trendSredniej > 0 ? (
                  <TrendingUp className="w-4 h-4 text-green-500" />
                ) : trendSredniej < 0 ? (
                  <TrendingDown className="w-4 h-4 text-red-500" />
                ) : (
                  <Minus className="w-4 h-4 text-gray-400" />
                )}
                <span className={trendSredniej > 0 ? 'text-green-600' : trendSredniej < 0 ? 'text-red-600' : 'text-gray-500'}>
                  {trendSredniej > 0 ? '+' : ''}{trendSredniej.toFixed(1)} N vs poprz. miesiąc
                </span>
              </>
            )}
          </div>
        </div>

        {/* Min/Max */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Zakres wartości</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {statystykiOgolne.minimum.toFixed(1)} - {statystykiOgolne.maksimum.toFixed(1)}
              </p>
            </div>
            <div className="p-3 bg-indigo-100 rounded-xl">
              <Target className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
          {statystykiOgolne.odchylenieStandardowe && (
            <p className="text-sm text-gray-500 mt-2">
              σ = {statystykiOgolne.odchylenieStandardowe.toFixed(2)} N
            </p>
          )}
        </div>

        {/* Wskaźnik jakości */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Wskaźnik jakości</p>
              <p className="text-3xl font-bold text-green-600 mt-1">{procentOK.toFixed(1)}%</p>
            </div>
            <div className="p-3 bg-green-100 rounded-xl">
              <CheckCircle2 className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2 text-sm">
            <span className="text-yellow-600">{procentOstrzezen.toFixed(1)}% ⚠️</span>
            <span className="text-red-600">{procentNOK.toFixed(1)}% ❌</span>
          </div>
        </div>
      </div>

      {/* Pasek statusów */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Rozkład wyników</h3>
        <div className="h-8 rounded-full overflow-hidden flex bg-gray-100">
          {procentOK > 0 && (
            <div 
              className="bg-green-500 flex items-center justify-center text-white text-xs font-medium"
              style={{ width: `${procentOK}%` }}
            >
              {procentOK > 10 && `${statystykiOgolne.liczbaOK} OK`}
            </div>
          )}
          {procentOstrzezen > 0 && (
            <div 
              className="bg-yellow-500 flex items-center justify-center text-white text-xs font-medium"
              style={{ width: `${procentOstrzezen}%` }}
            >
              {procentOstrzezen > 10 && `${statystykiOgolne.liczbaOstrzezen}`}
            </div>
          )}
          {procentNOK > 0 && (
            <div 
              className="bg-red-500 flex items-center justify-center text-white text-xs font-medium"
              style={{ width: `${procentNOK}%` }}
            >
              {procentNOK > 10 && `${statystykiOgolne.liczbaNOK} NOK`}
            </div>
          )}
        </div>
        <div className="flex items-center justify-center gap-6 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span>OK ({statystykiOgolne.liczbaOK})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <span>Ostrzeżenie ({statystykiOgolne.liczbaOstrzezen})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span>NOK ({statystykiOgolne.liczbaNOK})</span>
          </div>
        </div>
      </div>

      {/* Tabela części z problemami */}
      {statystykiPerSzablon.filter(s => s.liczbaNOK > 0 || s.liczbaOstrzezen > 0).length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
            Części wymagające uwagi
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Część</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Materiał</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Średnia</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Tolerancja</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500">Status</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Cpk</th>
                </tr>
              </thead>
              <tbody>
                {statystykiPerSzablon
                  .filter(s => s.liczbaNOK > 0 || s.liczbaOstrzezen > 0)
                  .sort((a, b) => b.liczbaNOK - a.liczbaNOK)
                  .slice(0, 10)
                  .map(szablon => (
                    <tr key={szablon.szablonId} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900">{szablon.nazwa}</div>
                        {szablon.sapNumer && (
                          <div className="text-xs text-gray-500">{szablon.sapNumer}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{szablon.material}</td>
                      <td className="py-3 px-4 text-right font-mono">
                        {szablon.srednia?.toFixed(1) || '-'} N
                      </td>
                      <td className="py-3 px-4 text-right text-gray-500">
                        ≥ {szablon.tolerancjaGraniczna} N
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          {szablon.liczbaNOK > 0 && (
                            <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                              {szablon.liczbaNOK} NOK
                            </span>
                          )}
                          {szablon.liczbaOstrzezen > 0 && (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                              {szablon.liczbaOstrzezen} ⚠️
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {szablon.cpk !== null ? (
                          <span className={`font-mono ${szablon.cpk < 1 ? 'text-red-600' : szablon.cpk < 1.33 ? 'text-yellow-600' : 'text-green-600'}`}>
                            {szablon.cpk.toFixed(2)}
                          </span>
                        ) : '-'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Trend miesięczny - prosty wykres tekstowy */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Trend miesięczny</h3>
        <div className="space-y-2">
          {trendCzasowy.slice(-6).map(miesiac => {
            const calkowita = miesiac.liczbaOK + miesiac.liczbaOstrzezen + miesiac.liczbaNOK;
            const procOK = calkowita > 0 ? (miesiac.liczbaOK / calkowita * 100) : 0;
            
            return (
              <div key={miesiac.etykieta} className="flex items-center gap-4">
                <div className="w-16 text-sm text-gray-500">{miesiac.etykieta}</div>
                <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden flex">
                  {miesiac.liczbaOK > 0 && (
                    <div 
                      className="bg-green-500" 
                      style={{ width: `${calkowita > 0 ? (miesiac.liczbaOK / calkowita * 100) : 0}%` }}
                    />
                  )}
                  {miesiac.liczbaOstrzezen > 0 && (
                    <div 
                      className="bg-yellow-500" 
                      style={{ width: `${calkowita > 0 ? (miesiac.liczbaOstrzezen / calkowita * 100) : 0}%` }}
                    />
                  )}
                  {miesiac.liczbaNOK > 0 && (
                    <div 
                      className="bg-red-500" 
                      style={{ width: `${calkowita > 0 ? (miesiac.liczbaNOK / calkowita * 100) : 0}%` }}
                    />
                  )}
                </div>
                <div className="w-24 text-right text-sm">
                  {miesiac.liczbaTestow > 0 ? (
                    <span className={procOK >= 90 ? 'text-green-600' : procOK >= 70 ? 'text-yellow-600' : 'text-red-600'}>
                      {procOK.toFixed(0)}% OK
                    </span>
                  ) : (
                    <span className="text-gray-400">brak testów</span>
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
