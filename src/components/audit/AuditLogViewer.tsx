'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Info,
  XCircle,
  Shield,
  ChevronDown,
  ChevronUp,
  Calendar,
  User,
  Activity,
  FileText,
} from 'lucide-react';

// Typy
interface Log {
  id: string;
  kontoId?: string;
  emailUzytkownika?: string;
  imieNazwisko?: string;
  rola?: string;
  typAkcji: string;
  modul: string;
  poziom: string;
  typZasobu?: string;
  idZasobu?: string;
  nazwaZasobu?: string;
  opis: string;
  szczegoly?: string;
  stanPrzed?: string;
  stanPo?: string;
  zmienionePola?: string;
  adresIP?: string;
  userAgent?: string;
  metodaHTTP?: string;
  sciezkaURL?: string;
  czasWykonania?: number;
  sukces: boolean;
  komunikatBledu?: string;
  hashIntegralnosci?: string;
  createdAt: string;
}

interface Paginacja {
  strona: number;
  naStrone: number;
  total: number;
  stron: number;
}

const MODULY = ['AUTH', 'UZYTKOWNICY', 'PROJEKTY', 'CZESCI', 'DOKUMENTY', 'AUDYTY', 'PRZYPISANIA', 'RAPORTY', 'USTAWIENIA', 'POWIADOMIENIA'];
const POZIOMY = ['INFO', 'WARNING', 'ERROR', 'CRITICAL', 'SECURITY'];
const AKCJE = [
  'LOGOWANIE', 'WYLOGOWANIE', 'NIEUDANE_LOGOWANIE', 'RESET_HASLA', 'ZMIANA_HASLA',
  'UTWORZENIE', 'ODCZYT', 'AKTUALIZACJA', 'USUNIECIE',
  'POBRANIE_DOKUMENTU', 'UPLOAD_DOKUMENTU', 'EKSPORT_DANYCH',
];

const getPoziomIcon = (poziom: string) => {
  switch (poziom) {
    case 'INFO':
      return <Info className="w-4 h-4 text-blue-500" />;
    case 'WARNING':
      return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    case 'ERROR':
      return <XCircle className="w-4 h-4 text-red-500" />;
    case 'CRITICAL':
      return <XCircle className="w-4 h-4 text-red-700" />;
    case 'SECURITY':
      return <Shield className="w-4 h-4 text-purple-500" />;
    default:
      return <Activity className="w-4 h-4 text-gray-500" />;
  }
};

const getPoziomColor = (poziom: string) => {
  switch (poziom) {
    case 'INFO':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800';
    case 'WARNING':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800';
    case 'ERROR':
      return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800';
    case 'CRITICAL':
      return 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-200 dark:border-red-700';
    case 'SECURITY':
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800';
    default:
      return 'bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700';
  }
};

export default function AuditLogViewer() {
  const [logi, setLogi] = useState<Log[]>([]);
  const [paginacja, setPaginacja] = useState<Paginacja | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Filtry
  const [szukaj, setSzukaj] = useState('');
  const [modul, setModul] = useState('');
  const [poziom, setPoziom] = useState('');
  const [typAkcji, setTypAkcji] = useState('');
  const [dataOd, setDataOd] = useState('');
  const [dataDo, setDataDo] = useState('');
  const [tylkoBledy, setTylkoBledy] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  
  // Szczegóły
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const pobierzLogi = async (strona = 1) => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('strona', strona.toString());
      params.set('naStrone', '30');
      
      if (szukaj) params.set('szukaj', szukaj);
      if (modul) params.set('modul', modul);
      if (poziom) params.set('poziom', poziom);
      if (typAkcji) params.set('typAkcji', typAkcji);
      if (dataOd) params.set('dataOd', dataOd);
      if (dataDo) params.set('dataDo', dataDo);
      if (tylkoBledy) params.set('sukces', 'false');

      const res = await fetch(`/api/logi?${params}`);
      
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error('Brak uprawnień do przeglądania logów');
        }
        throw new Error('Błąd pobierania logów');
      }

      const data = await res.json();
      setLogi(data.logi);
      setPaginacja(data.paginacja);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd');
    } finally {
      setLoading(false);
    }
  };

  const eksportujCSV = async () => {
    try {
      const params = new URLSearchParams();
      if (dataOd) params.set('dataOd', dataOd);
      if (dataDo) params.set('dataDo', dataDo);
      if (modul) params.set('modul', modul);

      const res = await fetch(`/api/logi/eksport?${params}`);
      
      if (!res.ok) throw new Error('Błąd eksportu');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `logi_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd eksportu');
    }
  };

  useEffect(() => {
    pobierzLogi();
  }, []);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('pl-PL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Logi Audytowe
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Historia wszystkich akcji w systemie - zgodne z wymogami audytu zewnętrznego
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => pobierzLogi()}
              className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              title="Odśwież"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={eksportujCSV}
              className="flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Eksport CSV
            </button>
          </div>
        </div>

        {/* Wyszukiwanie */}
        <div className="mt-4 flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={szukaj}
              onChange={(e) => setSzukaj(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && pobierzLogi()}
              placeholder="Szukaj w logach..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 border rounded-lg ${
              showFilters 
                ? 'border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-900/20' 
                : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filtry
            {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            onClick={() => pobierzLogi()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
          >
            Szukaj
          </button>
        </div>

        {/* Filtry rozwinięte */}
        {showFilters && (
          <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Moduł
              </label>
              <select
                value={modul}
                onChange={(e) => setModul(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              >
                <option value="">Wszystkie</option>
                {MODULY.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Poziom
              </label>
              <select
                value={poziom}
                onChange={(e) => setPoziom(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              >
                <option value="">Wszystkie</option>
                {POZIOMY.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Typ akcji
              </label>
              <select
                value={typAkcji}
                onChange={(e) => setTypAkcji(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              >
                <option value="">Wszystkie</option>
                {AKCJE.map(a => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Data od
              </label>
              <input
                type="date"
                value={dataOd}
                onChange={(e) => setDataOd(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Data do
              </label>
              <input
                type="date"
                value={dataDo}
                onChange={(e) => setDataDo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tylkoBledy}
                  onChange={(e) => setTylkoBledy(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">Tylko błędy</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Błąd */}
      {error && (
        <div className="m-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Lista logów */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Data/Czas
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Użytkownik
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Akcja
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Moduł
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Opis
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                  Ładowanie...
                </td>
              </tr>
            ) : logi.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Brak logów spełniających kryteria
                </td>
              </tr>
            ) : (
              logi.map((log) => (
                <React.Fragment key={log.id}>
                  <tr 
                    className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer ${
                      expandedLog === log.id ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                    }`}
                    onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                  >
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {formatDate(log.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {log.imieNazwisko || log.emailUzytkownika || 'System'}
                          </div>
                          {log.rola && (
                            <div className="text-xs text-gray-500">{log.rola}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                        {log.typAkcji}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {log.modul}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <p className="text-sm text-gray-900 dark:text-white truncate">
                        {log.opis}
                      </p>
                      {log.nazwaZasobu && (
                        <p className="text-xs text-gray-500 truncate">
                          Zasób: {log.nazwaZasobu}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getPoziomIcon(log.poziom)}
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getPoziomColor(log.poziom)}`}>
                          {log.poziom}
                        </span>
                        {log.sukces ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                    </td>
                  </tr>
                  {/* Rozwinięte szczegóły */}
                  {expandedLog === log.id && (
                    <tr>
                      <td colSpan={6} className="px-4 py-4 bg-gray-50 dark:bg-gray-700/30">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                          {log.adresIP && (
                            <div>
                              <span className="font-medium text-gray-600 dark:text-gray-400">Adres IP:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">{log.adresIP}</span>
                            </div>
                          )}
                          {log.userAgent && (
                            <div className="col-span-2">
                              <span className="font-medium text-gray-600 dark:text-gray-400">User Agent:</span>
                              <span className="ml-2 text-gray-900 dark:text-white text-xs">{log.userAgent}</span>
                            </div>
                          )}
                          {log.metodaHTTP && (
                            <div>
                              <span className="font-medium text-gray-600 dark:text-gray-400">Metoda HTTP:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">{log.metodaHTTP}</span>
                            </div>
                          )}
                          {log.sciezkaURL && (
                            <div>
                              <span className="font-medium text-gray-600 dark:text-gray-400">URL:</span>
                              <span className="ml-2 text-gray-900 dark:text-white font-mono text-xs">{log.sciezkaURL}</span>
                            </div>
                          )}
                          {log.czasWykonania !== undefined && (
                            <div>
                              <span className="font-medium text-gray-600 dark:text-gray-400">Czas wykonania:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">{log.czasWykonania}ms</span>
                            </div>
                          )}
                          {log.komunikatBledu && (
                            <div className="col-span-full">
                              <span className="font-medium text-red-600 dark:text-red-400">Błąd:</span>
                              <span className="ml-2 text-red-700 dark:text-red-300">{log.komunikatBledu}</span>
                            </div>
                          )}
                          {log.zmienionePola && (
                            <div className="col-span-full">
                              <span className="font-medium text-gray-600 dark:text-gray-400">Zmienione pola:</span>
                              <span className="ml-2 text-gray-900 dark:text-white">{JSON.parse(log.zmienionePola).join(', ')}</span>
                            </div>
                          )}
                          {log.hashIntegralnosci && (
                            <div className="col-span-full">
                              <span className="font-medium text-gray-600 dark:text-gray-400">Hash integralności:</span>
                              <span className="ml-2 text-gray-500 font-mono text-xs">{log.hashIntegralnosci}</span>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Paginacja */}
      {paginacja && paginacja.stron > 1 && (
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Wyświetlono {((paginacja.strona - 1) * paginacja.naStrone) + 1} - {Math.min(paginacja.strona * paginacja.naStrone, paginacja.total)} z {paginacja.total} logów
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => pobierzLogi(paginacja.strona - 1)}
              disabled={paginacja.strona <= 1}
              className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              Poprzednia
            </button>
            <span className="px-3 py-1 text-gray-600 dark:text-gray-400">
              Strona {paginacja.strona} z {paginacja.stron}
            </span>
            <button
              onClick={() => pobierzLogi(paginacja.strona + 1)}
              disabled={paginacja.strona >= paginacja.stron}
              className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              Następna
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
