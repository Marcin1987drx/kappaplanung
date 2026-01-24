'use client';

import { useState, useEffect } from 'react';
import {
  BarChart3,
  PieChart,
  TrendingUp,
  FileText,
  Hash,
  Calendar,
  Globe,
  ListChecks,
} from 'lucide-react';

interface DocumentStats {
  total: number;
  totalSize: number;
  byCategory: Record<string, number>;
  byLanguage: Record<string, number>;
  topTags: Record<string, { count: number; kolor: string }>;
  timeline: Array<{ date: string; count: number }>;
  avgPages: number;
  avgWords: number;
  documentsWithDates: number;
  documentsWithNumbers: number;
  documentsWithKeywords: number;
  topNumbers: Array<{ number: string; count: number }>;
  topKeywords: Array<{ keyword: string; count: number }>;
}

interface DocumentStatsProps {
  projektId?: string;
  czescId?: string;
  onKeywordClick?: (keyword: string) => void;
  onNumberClick?: (number: string) => void;
}

const KATEGORIE_LABELS: Record<string, string> = {
  specyfikacja: 'Specyfikacja',
  rysunek: 'Rysunek',
  norma: 'Norma',
  checklista: 'Checklista',
  raport: 'Raport',
  procedura: 'Procedura',
  instrukcja: 'Instrukcja',
  szkolenie: 'Szkolenie',
  certyfikat: 'Certyfikat',
  inne: 'Inne',
};

const KATEGORIE_COLORS: Record<string, string> = {
  specyfikacja: '#3b82f6',
  rysunek: '#8b5cf6',
  norma: '#06b6d4',
  checklista: '#10b981',
  raport: '#f59e0b',
  procedura: '#14b8a6',
  instrukcja: '#6366f1',
  szkolenie: '#ec4899',
  certyfikat: '#f97316',
  inne: '#6b7280',
};

const JEZYKI_LABELS: Record<string, string> = {
  pl: 'Polski',
  en: 'Angielski',
  de: 'Niemiecki',
  unknown: 'Nieznany',
};

export function DocumentStats({ projektId, czescId, onKeywordClick, onNumberClick }: DocumentStatsProps) {
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedView, setSelectedView] = useState<'overview' | 'keywords' | 'numbers'>('overview');

  useEffect(() => {
    fetchStats();
  }, [projektId, czescId]);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (projektId) params.append('projektId', projektId);
      if (czescId) params.append('czescId', czescId);

      const res = await fetch(`/api/dokumenty/stats?${params}`);
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error('Błąd pobierania statystyk:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-2 text-gray-500">Ładowanie statystyk...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-8 text-gray-500">
        Brak danych statystycznych
      </div>
    );
  }

  const maxCategoryCount = Math.max(...Object.values(stats.byCategory));
  const maxTimelineCount = Math.max(...stats.timeline.map(t => t.count), 1);

  return (
    <div className="space-y-6">
      {/* Przełącznik widoków */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setSelectedView('overview')}
          className={`px-4 py-2 font-medium transition-colors ${
            selectedView === 'overview'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <BarChart3 className="inline w-4 h-4 mr-1" />
          Przegląd
        </button>
        <button
          onClick={() => setSelectedView('keywords')}
          className={`px-4 py-2 font-medium transition-colors ${
            selectedView === 'keywords'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Hash className="inline w-4 h-4 mr-1" />
          Słowa kluczowe
        </button>
        <button
          onClick={() => setSelectedView('numbers')}
          className={`px-4 py-2 font-medium transition-colors ${
            selectedView === 'numbers'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <ListChecks className="inline w-4 h-4 mr-1" />
          Numery i normy
        </button>
      </div>

      {/* Widok: Przegląd */}
      {selectedView === 'overview' && (
        <div className="space-y-6">
          {/* Ogólne statystyki */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <FileText className="w-8 h-8 text-blue-600 mb-2" />
              <div className="text-2xl font-bold text-blue-900">{stats.total}</div>
              <div className="text-sm text-blue-700">Dokumentów</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <BarChart3 className="w-8 h-8 text-green-600 mb-2" />
              <div className="text-2xl font-bold text-green-900">{formatSize(stats.totalSize)}</div>
              <div className="text-sm text-green-700">Łączny rozmiar</div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <FileText className="w-8 h-8 text-purple-600 mb-2" />
              <div className="text-2xl font-bold text-purple-900">{stats.avgPages || '—'}</div>
              <div className="text-sm text-purple-700">Śr. stron</div>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <Hash className="w-8 h-8 text-orange-600 mb-2" />
              <div className="text-2xl font-bold text-orange-900">{stats.avgWords || '—'}</div>
              <div className="text-sm text-orange-700">Śr. słów</div>
            </div>
          </div>

          {/* Kategorie - wykres słupkowy */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Dokumenty po kategoriach
            </h3>
            <div className="space-y-3">
              {Object.entries(stats.byCategory).map(([kategoria, count]) => (
                <div key={kategoria}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-gray-700">
                      {KATEGORIE_LABELS[kategoria] || kategoria}
                    </span>
                    <span className="text-sm text-gray-500">{count}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{
                        width: `${(count / maxCategoryCount) * 100}%`,
                        backgroundColor: KATEGORIE_COLORS[kategoria] || '#6b7280',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Języki i Tagi */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Języki */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Języki dokumentów
              </h3>
              <div className="space-y-2">
                {Object.entries(stats.byLanguage).map(([lang, count]) => (
                  <div key={lang} className="flex justify-between items-center">
                    <span className="text-sm text-gray-700">
                      {JEZYKI_LABELS[lang] || lang}
                    </span>
                    <span className="text-sm font-medium text-gray-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top tagi */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Hash className="w-5 h-5" />
                Najczęstsze tagi
              </h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(stats.topTags).map(([nazwa, data]) => (
                  <span
                    key={nazwa}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium"
                    style={{
                      backgroundColor: `${data.kolor}20`,
                      color: data.kolor,
                    }}
                  >
                    #{nazwa}
                    <span className="ml-1 text-xs opacity-70">({data.count})</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Timeline - ostatnie 30 dni */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Aktywność (ostatnie 30 dni)
            </h3>
            <div className="flex items-end gap-1 h-32">
              {stats.timeline.map((item) => (
                <div
                  key={item.date}
                  className="flex-1 bg-blue-200 hover:bg-blue-300 rounded-t transition-colors relative group"
                  style={{
                    height: `${(item.count / maxTimelineCount) * 100}%`,
                    minHeight: item.count > 0 ? '4px' : '0',
                  }}
                  title={`${item.date}: ${item.count} dokumentów`}
                >
                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    {new Date(item.date).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })}
                    <br />
                    {item.count} dok.
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Wyodrębnione dane */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-indigo-50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-indigo-900">{stats.documentsWithDates}</div>
              <div className="text-sm text-indigo-700">Z datami</div>
            </div>
            <div className="bg-teal-50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-teal-900">{stats.documentsWithNumbers}</div>
              <div className="text-sm text-teal-700">Z numerami</div>
            </div>
            <div className="bg-pink-50 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-pink-900">{stats.documentsWithKeywords}</div>
              <div className="text-sm text-pink-700">Ze słowami kluczowymi</div>
            </div>
          </div>
        </div>
      )}

      {/* Widok: Słowa kluczowe */}
      {selectedView === 'keywords' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-4">
            Najczęstsze słowa kluczowe w dokumentach
          </h3>
          {stats.topKeywords.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {stats.topKeywords.map((kw) => (
                <button
                  key={kw.keyword}
                  onClick={() => onKeywordClick?.(kw.keyword)}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-blue-50 hover:border-blue-300 border border-transparent transition-all cursor-pointer group"
                  title={`Kliknij aby filtrować dokumenty ze słowem: ${kw.keyword}`}
                >
                  <span className="text-sm font-medium text-gray-700 truncate group-hover:text-blue-700">
                    {kw.keyword}
                  </span>
                  <span className="ml-2 px-2 py-1 text-xs font-semibold bg-blue-100 text-blue-700 rounded-full group-hover:bg-blue-600 group-hover:text-white">
                    {kw.count}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">Brak wyodrębnionych słów kluczowych</p>
          )}
        </div>
      )}

      {/* Widok: Numery i normy */}
      {selectedView === 'numbers' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-4">
            Wykryte numery, normy i oznaczenia
          </h3>
          {stats.topNumbers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {stats.topNumbers.map((num) => (
                <button
                  key={num.number}
                  onClick={() => onNumberClick?.(num.number)}
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100 hover:from-blue-100 hover:to-indigo-100 hover:border-blue-300 transition-all cursor-pointer group"
                  title={`Kliknij aby filtrować dokumenty z numerem: ${num.number}`}
                >
                  <span className="text-sm font-mono font-medium text-gray-900 group-hover:text-blue-700">
                    {num.number}
                  </span>
                  <span className="ml-2 px-3 py-1 text-xs font-semibold bg-blue-500 text-white rounded-full group-hover:bg-blue-600">
                    {num.count} dok.
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">Brak wyodrębnionych numerów</p>
          )}
        </div>
      )}
    </div>
  );
}
