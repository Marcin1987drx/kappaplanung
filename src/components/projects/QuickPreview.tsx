'use client';

import { X, FileText, Calendar, Hash, Globe, FileCheck, TrendingUp } from 'lucide-react';

interface DocumentQuickPreview {
  id: string;
  nazwa: string;
  nazwaPliku: string;
  opis: string | null;
  kategoria: string;
  rozmiar: number;
  createdAt: string;
  // Metadane
  liczbaStron?: number;
  liczbaSlow?: number;
  jezyk?: string;
  wyodrebnioneDaty?: string;
  wyodrebnioneNumery?: string;
  kluczoweSlowaAuto?: string;
  tagi: Array<{ id: string; nazwa: string; kolor: string }>;
  trescFragment?: string | null;
}

interface QuickPreviewProps {
  dokument: DocumentQuickPreview;
  onClose: () => void;
  onFullView?: () => void;
}

const KATEGORIE_LABELS: Record<string, string> = {
  specyfikacja: 'Specyfikacja',
  rysunek: 'Rysunek',
  norma: 'Norma',
  checklista: 'Checklista',
  raport: 'Raport',
  procedura: 'Procedura',
  instrukcja: 'Instrukcja',
  inne: 'Inne',
};

const JEZYKI_LABELS: Record<string, string> = {
  pl: '🇵🇱 Polski',
  en: '🇬🇧 Angielski',
  de: '🇩🇪 Niemiecki',
  unknown: '❓ Nieznany',
};

export function QuickPreview({ dokument, onClose, onFullView }: QuickPreviewProps) {
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  // Parse JSON fields
  const daty = dokument.wyodrebnioneDaty ? JSON.parse(dokument.wyodrebnioneDaty) : [];
  const numery = dokument.wyodrebnioneNumery ? JSON.parse(dokument.wyodrebnioneNumery) : [];
  const keywords = dokument.kluczoweSlowaAuto ? JSON.parse(dokument.kluczoweSlowaAuto) : [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-200">
          <div className="flex-1 min-w-0 mr-4">
            <h2 className="text-xl font-semibold text-gray-900 mb-1 truncate">
              {dokument.nazwa}
            </h2>
            <p className="text-sm text-gray-500">{dokument.nazwaPliku}</p>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Podstawowe info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
              <FileText className="w-8 h-8 text-blue-600" />
              <div>
                <div className="text-sm text-blue-700">Kategoria</div>
                <div className="font-semibold text-blue-900">
                  {KATEGORIE_LABELS[dokument.kategoria] || dokument.kategoria}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <TrendingUp className="w-8 h-8 text-green-600" />
              <div>
                <div className="text-sm text-green-700">Rozmiar</div>
                <div className="font-semibold text-green-900">
                  {formatSize(dokument.rozmiar)}
                </div>
              </div>
            </div>

            {dokument.liczbaStron && (
              <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                <FileCheck className="w-8 h-8 text-purple-600" />
                <div>
                  <div className="text-sm text-purple-700">Stron</div>
                  <div className="font-semibold text-purple-900">
                    {dokument.liczbaStron}
                  </div>
                </div>
              </div>
            )}

            {dokument.liczbaSlow && (
              <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
                <Hash className="w-8 h-8 text-orange-600" />
                <div>
                  <div className="text-sm text-orange-700">Słów</div>
                  <div className="font-semibold text-orange-900">
                    {dokument.liczbaSlow.toLocaleString('pl-PL')}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Opis */}
          {dokument.opis && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Opis</h3>
              <p className="text-gray-700 text-sm">{dokument.opis}</p>
            </div>
          )}

          {/* Język */}
          {dokument.jezyk && (
            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
              <Globe className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">
                Język: {JEZYKI_LABELS[dokument.jezyk] || dokument.jezyk}
              </span>
            </div>
          )}

          {/* Tagi */}
          {dokument.tagi.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Hash className="w-5 h-5" />
                Tagi
              </h3>
              <div className="flex flex-wrap gap-2">
                {dokument.tagi.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-3 py-1 rounded-full text-sm font-medium"
                    style={{
                      backgroundColor: `${tag.kolor}20`,
                      color: tag.kolor,
                    }}
                  >
                    #{tag.nazwa}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Kluczowe informacje */}
          {(numery.length > 0 || daty.length > 0) && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">
                🔍 Wykryte informacje
              </h3>
              
              {/* Numery (normy, SAP, etc.) */}
              {numery.length > 0 && (
                <div className="mb-3">
                  <div className="text-sm font-medium text-gray-700 mb-2">
                    Numery i normy:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {numery.slice(0, 10).map((num: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded text-sm font-mono"
                      >
                        {num}
                      </span>
                    ))}
                    {numery.length > 10 && (
                      <span className="px-2 py-1 text-sm text-gray-500">
                        +{numery.length - 10} więcej
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Daty */}
              {daty.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-gray-700 mb-2">
                    <Calendar className="inline w-4 h-4 mr-1" />
                    Znalezione daty:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {daty.slice(0, 8).map((data: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-teal-100 text-teal-800 rounded text-sm"
                      >
                        {data}
                      </span>
                    ))}
                    {daty.length > 8 && (
                      <span className="px-2 py-1 text-sm text-gray-500">
                        +{daty.length - 8} więcej
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Słowa kluczowe */}
          {keywords.length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                💡 Słowa kluczowe
              </h3>
              <div className="flex flex-wrap gap-2">
                {keywords.slice(0, 12).map((kw: string, idx: number) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Fragment treści (jeśli dostępny) */}
          {dokument.trescFragment && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                📄 Fragment treści
              </h3>
              <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-700 leading-relaxed max-h-32 overflow-y-auto">
                {dokument.trescFragment}
              </div>
            </div>
          )}

          {/* Data dodania */}
          <div className="text-sm text-gray-500 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Dodano: {formatDate(dokument.createdAt)}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Zamknij
          </button>
          {onFullView && (
            <button
              onClick={onFullView}
              className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
            >
              Otwórz dokument
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
