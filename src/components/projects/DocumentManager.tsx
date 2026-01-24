'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Upload,
  Search,
  Filter,
  FileText,
  Image as ImageIcon,
  File,
  Trash2,
  Download,
  Eye,
  Tag,
  X,
  Plus,
  Folder,
  Clock,
  Hash,
  ChevronDown,
  Sparkles,
  Link2,
  BarChart3,
  Zap,
  ChevronLeft,
  ChevronRight,
  Grid3x3,
  List,
  Edit2,
  Check,
  Save,
} from 'lucide-react';
import { QuickPreview } from './QuickPreview';
import { RelatedDocuments } from './RelatedDocuments';
import { DocumentStats } from './DocumentStats';

interface Dokument {
  id: string;
  nazwa: string;
  nazwaPliku: string;
  opis: string | null;
  kategoria: string;
  mimeType: string;
  rozmiar: number;
  sciezka: string;
  miniatura: string | null;
  tagi: { id: string; nazwa: string; kolor: string }[];
  projekt?: { id: string; nazwa: string } | null;
  czesc?: { id: string; nazwa: string } | null;
  createdAt: string;
  // Metadane
  liczbaStron?: number;
  liczbaSlow?: number;
  jezyk?: string;
  wyodrebnioneDaty?: string;
  trescPelna?: string;
  wyodrebnioneNumery?: string;
  kluczoweSlowaAuto?: string;
  ostatnieOtwarcie?: string;
  // Wyszukiwanie
  maTresc?: boolean;
  trescFragment?: string | null;
  trescFragmenty?: { text: string; position: number }[];
}

interface DocumentManagerProps {
  projektId?: string;
  czescId?: string;
}

const KATEGORIE = [
  { value: 'specyfikacja', label: 'Specyfikacja', color: 'bg-blue-100 text-blue-700' },
  { value: 'rysunek', label: 'Rysunek', color: 'bg-purple-100 text-purple-700' },
  { value: 'checklista', label: 'Checklista', color: 'bg-green-100 text-green-700' },
  { value: 'raport', label: 'Raport', color: 'bg-orange-100 text-orange-700' },
  { value: 'procedura', label: 'Procedura', color: 'bg-teal-100 text-teal-700' },
  { value: 'instrukcja', label: 'Instrukcja', color: 'bg-indigo-100 text-indigo-700' },
  { value: 'inne', label: 'Inne', color: 'bg-gray-100 text-gray-700' },
];

export function DocumentManager({ projektId, czescId }: DocumentManagerProps) {
  const [dokumenty, setDokumenty] = useState<Dokument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [kategoriaFilter, setKategoriaFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('');
  const [availableTags, setAvailableTags] = useState<{ id: string; nazwa: string; kolor: string }[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreview, setShowPreview] = useState<Dokument | null>(null);
  const [showQuickPreview, setShowQuickPreview] = useState<Dokument | null>(null);
  const [showRelated, setShowRelated] = useState<string | null>(null);
  const [showStats, setShowStats] = useState(false);
  const [showEditModal, setShowEditModal] = useState<Dokument | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [keywordFilter, setKeywordFilter] = useState<string>('');
  const [numberFilter, setNumberFilter] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isReparsing, setIsReparsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pobierz dokumenty
  const fetchDokumenty = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (projektId) params.append('projektId', projektId);
      if (czescId) params.append('czescId', czescId);
      if (searchQuery) params.append('search', searchQuery);
      if (kategoriaFilter !== 'all') params.append('kategoria', kategoriaFilter);
      if (tagFilter) params.append('tag', tagFilter);

      const res = await fetch(`/api/dokumenty?${params}`);
      const data = await res.json();
      setDokumenty(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Błąd pobierania dokumentów:', error);
      setDokumenty([]);
    } finally {
      setIsLoading(false);
    }
  }, [projektId, czescId, searchQuery, kategoriaFilter, tagFilter]);

  // Client-side filtrowanie po słowach kluczowych i numerach
  const filteredDokumenty = useMemo(() => {
    let filtered = dokumenty;

    // Filtruj po słowie kluczowym
    if (keywordFilter) {
      filtered = filtered.filter(dok => {
        if (!dok.kluczoweSlowaAuto) return false;
        try {
          const keywords = JSON.parse(dok.kluczoweSlowaAuto);
          return keywords.includes(keywordFilter);
        } catch {
          return false;
        }
      });
    }

    // Filtruj po numerze/normie
    if (numberFilter) {
      filtered = filtered.filter(dok => {
        if (!dok.wyodrebnioneNumery) return false;
        try {
          const numbers = JSON.parse(dok.wyodrebnioneNumery);
          return numbers.includes(numberFilter);
        } catch {
          return false;
        }
      });
    }

    return filtered;
  }, [dokumenty, keywordFilter, numberFilter]);

  // Pobierz tagi
  const fetchTags = async () => {
    try {
      const res = await fetch('/api/tagi');
      const data = await res.json();
      setAvailableTags(data);
    } catch (error) {
      console.error('Błąd pobierania tagów:', error);
    }
  };

  useEffect(() => {
    fetchDokumenty();
    fetchTags();
  }, [fetchDokumenty]);

  // Formatowanie rozmiaru pliku
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Ikona typu pliku
  const getFileIcon = (mimeType: string, className: string = 'w-8 h-8') => {
    if (mimeType.startsWith('image/')) return <ImageIcon className={`${className} text-purple-500`} />;
    if (mimeType === 'application/pdf') return <FileText className={`${className} text-red-500`} />;
    if (mimeType.includes('word')) return <FileText className={`${className} text-blue-500`} />;
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return <FileText className={`${className} text-green-500`} />;
    return <File className={`${className} text-gray-500`} />;
  };

  // Usuwanie dokumentu
  const handleDelete = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć ten dokument?')) return;

    try {
      await fetch(`/api/dokumenty/${id}`, { method: 'DELETE' });
      setDokumenty((prev) => prev.filter((d) => d.id !== id));
    } catch (error) {
      console.error('Błąd usuwania:', error);
    }
  };

  // Pobieranie dokumentu
  const handleDownload = (dok: Dokument) => {
    const link = document.createElement('a');
    link.href = dok.sciezka;
    link.download = dok.nazwaPliku;
    link.click();
  };

  // Drag & Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFilesUpload(files);
    }
  };

  const handleFilesUpload = (files: File[]) => {
    // Otwórz modal z wybranymi plikami
    setShowUploadModal(true);
    // Możemy przekazać pliki przez state lub context
  };

  const handleReparse = async () => {
    if (!confirm('Czy na pewno chcesz ponownie przetworzyć wszystkie dokumenty? To może zająć chwilę.')) return;
    
    setIsReparsing(true);
    try {
      const res = await fetch('/api/dokumenty/reparse', { method: 'POST' });
      const data = await res.json();
      alert(`Przetworzono ${data.processed} z ${data.total} dokumentów`);
      fetchDokumenty(); // Odśwież listę
    } catch (error) {
      console.error('Błąd reparsowania:', error);
      alert('Błąd podczas przetwarzania dokumentów');
    } finally {
      setIsReparsing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">Dokumenty</h3>
        <div className="flex gap-2">
          {/* Przełącznik widoku */}
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 flex items-center gap-2 ${
                viewMode === 'list'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
              title="Widok listy"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 flex items-center gap-2 ${
                viewMode === 'grid'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
              title="Widok kafelków"
            >
              <Grid3x3 className="w-4 h-4" />
            </button>
          </div>

          {dokumenty.length > 0 && (
            <button
              onClick={handleReparse}
              disabled={isReparsing}
              className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 text-sm"
              title="Ponownie przeanalizuj wszystkie dokumenty"
            >
              <Sparkles className="w-4 h-4" />
              {isReparsing ? 'Przetwarzanie...' : 'Reanaliza'}
            </button>
          )}
          <button
            onClick={() => setShowStats(!showStats)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              showStats
                ? 'bg-purple-600 text-white'
                : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Statystyki
          </button>
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Upload className="w-4 h-4" />
            Dodaj dokument
          </button>
        </div>
      </div>

      {/* Statystyki - jeśli widoczne */}
      {showStats && (
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-6">
          {dokumenty.length > 0 && dokumenty.every(d => !d.liczbaStron && !d.liczbaSlow) && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-yellow-900 mb-1">Dokumenty nie zostały przeanalizowane</h4>
                  <p className="text-sm text-yellow-700 mb-3">
                    Twoje dokumenty nie mają jeszcze wyekstrahowanych metadanych (liczba stron, słów, wykryte normy, etc.).
                    Kliknij przycisk "Reanaliza" aby je wygenerować.
                  </p>
                  <button
                    onClick={handleReparse}
                    disabled={isReparsing}
                    className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 text-sm font-medium"
                  >
                    {isReparsing ? 'Przetwarzanie...' : '✨ Przeanalizuj teraz'}
                  </button>
                </div>
              </div>
            </div>
          )}
          <DocumentStats 
            projektId={projektId} 
            czescId={czescId}
            onKeywordClick={(keyword) => {
              setKeywordFilter(keyword);
              setSearchQuery('');
              setShowStats(false);
            }}
            onNumberClick={(number) => {
              setNumberFilter(number);
              setSearchQuery('');
              setShowStats(false);
            }}
          />
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Szukaj w dokumentach (nazwa, opis, treść)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={kategoriaFilter}
          onChange={(e) => setKategoriaFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Wszystkie kategorie</option>
          {KATEGORIE.map((kat) => (
            <option key={kat.value} value={kat.value}>
              {kat.label}
            </option>
          ))}
        </select>
        {availableTags.length > 0 && (
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Wszystkie tagi</option>
            {availableTags.map((tag) => (
              <option key={tag.id} value={tag.nazwa}>
                #{tag.nazwa}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <Upload className="w-10 h-10 mx-auto text-gray-400 mb-3" />
        <p className="text-gray-600">
          Przeciągnij pliki tutaj lub{' '}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            wybierz z dysku
          </button>
        </p>
        <p className="text-sm text-gray-400 mt-1">
          PDF, Word, Excel, obrazy (max 50MB)
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif"
          onChange={(e) => {
            if (e.target.files) {
              handleFilesUpload(Array.from(e.target.files));
            }
          }}
          className="hidden"
        />
      </div>

      {/* Documents List */}
      {isLoading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-500">Ładowanie dokumentów...</p>
        </div>
      ) : filteredDokumenty.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Folder className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Brak dokumentów</p>
          {(searchQuery || keywordFilter || numberFilter) && (
            <p className="text-sm">Spróbuj zmienić kryteria wyszukiwania</p>
          )}
          {(keywordFilter || numberFilter) && (
            <button
              onClick={() => {
                setKeywordFilter('');
                setNumberFilter('');
              }}
              className="mt-2 text-sm text-blue-600 hover:underline"
            >
              Wyczyść filtr
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Active filter info */}
          {(keywordFilter || numberFilter) && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-blue-900">
                  Filtr aktywny:{' '}
                  {keywordFilter && <strong>Słowo kluczowe: {keywordFilter}</strong>}
                  {numberFilter && <strong>Numer/norma: {numberFilter}</strong>}
                </span>
              </div>
              <button
                onClick={() => {
                  setKeywordFilter('');
                  setNumberFilter('');
                }}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Wyczyść
              </button>
            </div>
          )}

          {/* Info o braku metadanych */}
          {dokumenty.length > 0 && dokumenty.filter(d => d.liczbaStron || d.liczbaSlow).length === 0 && !showStats && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-3 mb-4">
              <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm text-blue-900">
                  <strong>Nowe funkcje dostępne!</strong> Kliknij "Statystyki" i uruchom analizę dokumentów, 
                  aby zobaczyć wyekstrahowane metadane, wykryte normy, słowa kluczowe i więcej.
                </p>
              </div>
              <button
                onClick={() => setShowStats(true)}
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 flex-shrink-0"
              >
                Pokaż
              </button>
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className="space-y-3">
              {filteredDokumenty.map((dok) => (
                <div
                  key={dok.id}
                  className="flex items-start gap-4 p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                >
                  {/* Thumbnail or Icon */}
                  <div className="flex-shrink-0">
                    {dok.miniatura ? (
                      <img
                        src={dok.miniatura}
                        alt={dok.nazwa}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                        {getFileIcon(dok.mimeType)}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 
                        className="font-medium text-gray-900 truncate flex-1 cursor-pointer hover:text-blue-600 transition-colors"
                        onClick={() => setShowPreview(dok)}
                        title="Kliknij aby otworzyć podgląd"
                      >
                        {dok.nazwa}
                      </h4>
                      {/* Ikony funkcji specjalnych */}
                      <div className="flex items-center gap-1">
                        {dok.maTresc && searchQuery && (
                          <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full" title="Znaleziono w treści">
                            🔍
                          </span>
                        )}
                        {dok.wyodrebnioneNumery && JSON.parse(dok.wyodrebnioneNumery).length > 0 && (
                          <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full" title="Zawiera numery/normy">
                            #
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Fragment treści jeśli znaleziono */}
                    {dok.trescFragmenty && dok.trescFragmenty.length > 0 && searchQuery && (
                      <SearchFragmentNavigator 
                        fragmenty={dok.trescFragmenty}
                        searchQuery={searchQuery}
                      />
                    )}

                    {dok.opis && !dok.trescFragmenty?.length && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">{dok.opis}</p>
                    )}
                    
                    {/* Quick info badges - metadane */}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {dok.liczbaStron && (
                        <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                          📄 {dok.liczbaStron} str.
                        </span>
                      )}
                      {dok.jezyk && (
                        <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                          🌐 {dok.jezyk.toUpperCase()}
                        </span>
                      )}
                      {dok.liczbaSlow && dok.liczbaSlow > 100 && (
                        <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                          ✍️ {Math.round(dok.liczbaSlow / 100) / 10}k słów
                        </span>
                      )}
                    </div>

                    {/* Tags */}
                    {dok.tagi.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {dok.tagi.map((tag) => (
                          <span
                            key={tag.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full"
                            style={{
                              backgroundColor: `${tag.kolor}20`,
                              color: tag.kolor,
                            }}
                          >
                            <Hash className="w-3 h-3" />
                            {tag.nazwa}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Meta */}
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      <span className={`px-2 py-0.5 rounded-full ${
                        KATEGORIE.find(k => k.value === dok.kategoria)?.color || 'bg-gray-100 text-gray-700'
                      }`}>
                        {KATEGORIE.find(k => k.value === dok.kategoria)?.label || dok.kategoria}
                      </span>
                      <span>{formatFileSize(dok.rozmiar)}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(dok.createdAt).toLocaleDateString('pl-PL')}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col items-center gap-1">
                    <button
                      onClick={() => setShowEditModal(dok)}
                      className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg"
                      title="Edytuj"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setShowQuickPreview(dok)}
                      className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg"
                      title="Szybki podgląd"
                    >
                      <Zap className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setShowRelated(dok.id)}
                      className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                      title="Powiązane"
                    >
                      <Link2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setShowPreview(dok)}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                      title="Podgląd"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(dok)}
                      className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg"
                      title="Pobierz"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(dok.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      title="Usuń"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredDokumenty.map((dok) => (
                <div
                  key={dok.id}
                  className="bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-md transition-all overflow-hidden flex flex-col"
                >
                  {/* Thumbnail */}
                  <div 
                    className="relative bg-gray-100 aspect-[4/3] flex items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors"
                    onClick={() => setShowPreview(dok)}
                    title="Kliknij aby otworzyć podgląd"
                  >
                    {dok.miniatura ? (
                      <img
                        src={dok.miniatura}
                        alt={dok.nazwa}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-gray-400">
                        {getFileIcon(dok.mimeType, 'w-12 h-12')}
                      </div>
                    )}
                    {/* Badges overlay */}
                    <div className="absolute top-2 right-2 flex flex-col gap-1">
                      {dok.maTresc && searchQuery && (
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full" title="Znaleziono w treści">
                          🔍
                        </span>
                      )}
                      {dok.wyodrebnioneNumery && JSON.parse(dok.wyodrebnioneNumery).length > 0 && (
                        <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full" title="Zawiera numery/normy">
                          #
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-3 flex-1 flex flex-col">
                    <h4 
                      className="font-medium text-gray-900 text-sm line-clamp-2 mb-2 cursor-pointer hover:text-blue-600 transition-colors" 
                      title={`${dok.nazwa} - kliknij aby otworzyć`}
                      onClick={() => setShowPreview(dok)}
                    >
                      {dok.nazwa}
                    </h4>

                    {/* Quick metadata badges */}
                    <div className="flex flex-wrap gap-1 mb-2">
                      {dok.liczbaStron && (
                        <span className="text-xs text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded">
                          📄 {dok.liczbaStron}
                        </span>
                      )}
                      {dok.jezyk && (
                        <span className="text-xs text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded">
                          {dok.jezyk.toUpperCase()}
                        </span>
                      )}
                    </div>

                    {/* Tags */}
                    {dok.tagi.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-2">
                        {dok.tagi.slice(0, 3).map((tag) => (
                          <span
                            key={tag.id}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs rounded-full"
                            style={{
                              backgroundColor: `${tag.kolor}20`,
                              color: tag.kolor,
                            }}
                          >
                            <Hash className="w-2.5 h-2.5" />
                            {tag.nazwa}
                          </span>
                        ))}
                        {dok.tagi.length > 3 && (
                          <span className="text-xs text-gray-400 px-1">
                            +{dok.tagi.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Category and date */}
                    <div className="flex items-center justify-between text-xs text-gray-400 mt-auto">
                      <span className={`px-1.5 py-0.5 rounded ${
                        KATEGORIE.find(k => k.value === dok.kategoria)?.color || 'bg-gray-100 text-gray-700'
                      }`}>
                        {KATEGORIE.find(k => k.value === dok.kategoria)?.label || dok.kategoria}
                      </span>
                      <span>{formatFileSize(dok.rozmiar)}</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between gap-1 mt-3 pt-3 border-t border-gray-100">
                      <button
                        onClick={() => setShowEditModal(dok)}
                        className="p-1.5 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded"
                        title="Edytuj"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setShowQuickPreview(dok)}
                        className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded"
                        title="Szybki podgląd"
                      >
                        <Zap className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setShowRelated(dok.id)}
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                        title="Powiązane"
                      >
                        <Link2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setShowPreview(dok)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                        title="Podgląd"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDownload(dok)}
                        className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                        title="Pobierz"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(dok.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                        title="Usuń"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <EditDocumentModal
          dokument={showEditModal}
          availableTags={availableTags}
          onClose={() => setShowEditModal(null)}
          onSuccess={() => {
            setShowEditModal(null);
            fetchDokumenty();
            fetchTags();
          }}
        />
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <UploadModal
          projektId={projektId}
          czescId={czescId}
          availableTags={availableTags}
          onClose={() => setShowUploadModal(false)}
          onSuccess={() => {
            setShowUploadModal(false);
            fetchDokumenty();
            fetchTags();
          }}
        />
      )}

      {/* Preview Modal */}
      {showPreview && (
        <PreviewModal
          dokument={showPreview}
          onClose={() => setShowPreview(null)}
        />
      )}

      {/* Quick Preview Modal */}
      {showQuickPreview && (
        <QuickPreview
          dokument={showQuickPreview}
          onClose={() => setShowQuickPreview(null)}
          onFullView={() => {
            setShowPreview(showQuickPreview);
            setShowQuickPreview(null);
          }}
        />
      )}

      {/* Related Documents Sidebar */}
      {showRelated && (
        <div className="fixed inset-0 flex items-start justify-end z-40" onClick={() => setShowRelated(null)}>
          <div 
            className="w-full max-w-md h-full backdrop-blur-xl bg-white/90 shadow-2xl p-6 overflow-y-auto border-l border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Powiązane dokumenty</h3>
              <button
                onClick={() => setShowRelated(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <RelatedDocuments
              documentId={showRelated}
              onDocumentClick={(doc) => {
                const fullDoc = dokumenty.find(d => d.id === doc.id);
                if (fullDoc) {
                  setShowQuickPreview(fullDoc);
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Upload Modal Component
function UploadModal({
  projektId,
  czescId,
  availableTags,
  onClose,
  onSuccess,
}: {
  projektId?: string;
  czescId?: string;
  availableTags: { id: string; nazwa: string; kolor: string }[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [nazwa, setNazwa] = useState('');
  const [opis, setOpis] = useState('');
  const [kategoria, setKategoria] = useState('inne');
  const [tagiInput, setTagiInput] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles(newFiles);
      if (newFiles.length === 1 && !nazwa) {
        setNazwa(newFiles[0].name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const addTag = (tag: string) => {
    const normalized = tag.toLowerCase().trim().replace(/^#/, '');
    if (normalized && !selectedTags.includes(normalized)) {
      setSelectedTags([...selectedTags, normalized]);
    }
    setTagiInput('');
  };

  const removeTag = (tag: string) => {
    setSelectedTags(selectedTags.filter((t) => t !== tag));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setIsUploading(true);

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('nazwa', files.length === 1 ? nazwa : file.name.replace(/\.[^/.]+$/, ''));
        formData.append('opis', opis);
        formData.append('kategoria', kategoria);
        if (projektId) formData.append('projektId', projektId);
        if (czescId) formData.append('czescId', czescId);
        formData.append('tagi', JSON.stringify(selectedTags));

        await fetch('/api/dokumenty', {
          method: 'POST',
          body: formData,
        });
      }

      onSuccess();
    } catch (error) {
      console.error('Błąd uploadu:', error);
      alert('Wystąpił błąd podczas przesyłania pliku');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-medium">Dodaj dokument</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* File Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Plik
            </label>
            {files.length > 0 ? (
              <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                <FileText className="w-5 h-5 text-gray-400" />
                <span className="flex-1 truncate">
                  {files.length === 1 ? files[0].name : `${files.length} plików`}
                </span>
                <button
                  onClick={() => setFiles([])}
                  className="p-1 hover:bg-gray-200 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 text-gray-500"
              >
                Kliknij aby wybrać plik
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nazwa
            </label>
            <input
              type="text"
              value={nazwa}
              onChange={(e) => setNazwa(e.target.value)}
              placeholder="Nazwa dokumentu"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Opis
            </label>
            <textarea
              value={opis}
              onChange={(e) => setOpis(e.target.value)}
              placeholder="Krótki opis dokumentu..."
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Kategoria
            </label>
            <select
              value={kategoria}
              onChange={(e) => setKategoria(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {KATEGORIE.map((kat) => (
                <option key={kat.value} value={kat.value}>
                  {kat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tagi
            </label>
            <div className="flex flex-wrap gap-1 mb-2">
              {selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 text-sm rounded-full"
                >
                  #{tag}
                  <button onClick={() => removeTag(tag)}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagiInput}
                onChange={(e) => setTagiInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addTag(tagiInput);
                  }
                }}
                placeholder="Dodaj tag (Enter lub przecinek)"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => addTag(tagiInput)}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {availableTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {availableTags
                  .filter((t) => !selectedTags.includes(t.nazwa))
                  .slice(0, 10)
                  .map((tag) => (
                    <button
                      key={tag.id}
                      onClick={() => addTag(tag.nazwa)}
                      className="px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs rounded-full"
                    >
                      #{tag.nazwa}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg"
          >
            Anuluj
          </button>
          <button
            onClick={handleUpload}
            disabled={files.length === 0 || isUploading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? 'Przesyłanie...' : 'Prześlij'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Search Fragment Navigator Component
function SearchFragmentNavigator({
  fragmenty,
  searchQuery,
}: {
  fragmenty: { text: string; position: number }[];
  searchQuery: string;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (fragmenty.length === 0) return null;

  const currentFragment = fragmenty[currentIndex];

  // Funkcja podświetlająca szukane słowo
  const highlightText = (text: string) => {
    if (!searchQuery) return text;
    const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, i) => 
      regex.test(part) ? (
        <mark key={i} className="bg-yellow-300 text-yellow-900 px-0.5 rounded font-semibold">{part}</mark>
      ) : part
    );
  };

  return (
    <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
      <div className="flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="text-xs text-gray-700 leading-relaxed">
            {highlightText(currentFragment.text)}
          </div>
        </div>
      </div>
      
      {fragmenty.length > 1 && (
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-yellow-300">
          <span className="text-xs text-yellow-800 font-medium">
            Wystąpienie {currentIndex + 1} z {fragmenty.length}
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
              className="p-1 hover:bg-yellow-200 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              title="Poprzednie"
            >
              <ChevronLeft className="w-4 h-4 text-yellow-800" />
            </button>
            <button
              onClick={() => setCurrentIndex(Math.min(fragmenty.length - 1, currentIndex + 1))}
              disabled={currentIndex === fragmenty.length - 1}
              className="p-1 hover:bg-yellow-200 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              title="Następne"
            >
              <ChevronRight className="w-4 h-4 text-yellow-800" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Preview Modal Component
function PreviewModal({
  dokument,
  onClose,
}: {
  dokument: Dokument;
  onClose: () => void;
}) {
  const [fullDocument, setFullDocument] = useState<Dokument | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState(true);

  useEffect(() => {
    // Pobierz pełny dokument z treścią
    const fetchFullDocument = async () => {
      try {
        const res = await fetch(`/api/dokumenty/${dokument.id}`);
        const data = await res.json();
        setFullDocument(data);
      } catch (error) {
        console.error('Błąd pobierania dokumentu:', error);
      } finally {
        setIsLoadingContent(false);
      }
    };
    
    fetchFullDocument();
  }, [dokument.id]);

  const doc = fullDocument || dokument;
  const isImage = doc.mimeType.startsWith('image/');
  const isPDF = doc.mimeType === 'application/pdf';
  const isWord = doc.mimeType.includes('word') || doc.mimeType.includes('officedocument.wordprocessingml');
  const isExcel = doc.mimeType.includes('excel') || doc.mimeType.includes('spreadsheet');
  const isPowerPoint = doc.mimeType.includes('powerpoint') || doc.mimeType.includes('presentation');
  const hasTextContent = fullDocument?.trescPelna && fullDocument.trescPelna.trim().length > 10;
  const isOfficeDoc = isWord || isExcel || isPowerPoint;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="relative w-full max-w-4xl max-h-[90vh] mx-4">
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 p-2 text-white hover:bg-white/20 rounded-lg"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="bg-white rounded-xl overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-medium text-gray-900">{doc.nazwa}</h3>
            <p className="text-sm text-gray-500">{doc.nazwaPliku}</p>
          </div>

          <div className="max-h-[70vh] overflow-auto">
            {isLoadingContent && isOfficeDoc ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3"></div>
                <p className="text-gray-500">Ładowanie treści dokumentu...</p>
              </div>
            ) : isImage ? (
              <img
                src={doc.sciezka}
                alt={doc.nazwa}
                className="w-full h-auto"
              />
            ) : isPDF ? (
              <iframe
                src={doc.sciezka}
                className="w-full h-[70vh]"
                title={doc.nazwa}
              />
            ) : isOfficeDoc && hasTextContent ? (
              <div className="p-6">
                {/* Info o typie dokumentu */}
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-blue-900">
                    <FileText className="w-4 h-4" />
                    <span>
                      <strong>Wyekstrahowana treść:</strong> {isWord && "Dokument Word"}{isExcel && "Arkusz Excel"}{isPowerPoint && "Prezentacja PowerPoint"}
                    </span>
                  </div>
                </div>

                {/* Treść dokumentu */}
                <div className="prose prose-sm max-w-none bg-gray-50 p-4 rounded-lg">
                  <pre className="whitespace-pre-wrap text-gray-800 font-sans text-sm leading-relaxed">
                    {fullDocument.trescPelna}
                  </pre>
                </div>

                {/* Metadane jeśli dostępne */}
                {(doc.liczbaStron || doc.liczbaSlow || doc.jezyk) && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Metadane:</h4>
                    <div className="flex flex-wrap gap-2">
                      {doc.liczbaStron && (
                        <span className="text-xs bg-white px-2 py-1 rounded border">
                          📄 {doc.liczbaStron} stron
                        </span>
                      )}
                      {doc.liczbaSlow && (
                        <span className="text-xs bg-white px-2 py-1 rounded border">
                          ✍️ {doc.liczbaSlow} słów
                        </span>
                      )}
                      {doc.jezyk && (
                        <span className="text-xs bg-white px-2 py-1 rounded border">
                          🌐 {doc.jezyk.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Przycisk pobierania */}
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = doc.sciezka;
                      link.download = doc.nazwaPliku;
                      link.click();
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Pobierz oryginalny plik ({isWord && "DOCX"}{isExcel && "XLSX"}{isPowerPoint && "PPTX"})
                  </button>
                </div>
              </div>
            ) : isOfficeDoc && !hasTextContent ? (
              <div className="p-8 text-center">
                <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <FileText className="w-6 h-6 text-yellow-600 flex-shrink-0" />
                    <div className="text-left">
                      <h4 className="font-semibold text-yellow-900 mb-1">Brak wyekstrahowanej treści</h4>
                      <p className="text-sm text-yellow-700">
                        Ten dokument {isWord && "Word"}{isExcel && "Excel"}{isPowerPoint && "PowerPoint"} nie ma jeszcze wyekstrahowanej treści. 
                        Treść może zostać wyekstrahowana automatycznie po ponownym przesłaniu lub analizie dokumentu.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Debug info */}
                {fullDocument?.trescPelna && (
                  <div className="mb-4 p-3 bg-gray-100 rounded text-xs text-left text-gray-600">
                    <strong>Debug:</strong> Treść zawiera {fullDocument.trescPelna.length} znaków
                    {fullDocument.trescPelna.trim().length === 0 && " (tylko białe znaki)"}
                  </div>
                )}

                <p className="text-gray-500 mb-4">Pobierz plik aby otworzyć go lokalnie</p>
                <button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = doc.sciezka;
                    link.download = doc.nazwaPliku;
                    link.click();
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Pobierz plik ({isWord && "DOCX"}{isExcel && "XLSX"}{isPowerPoint && "PPTX"})
                </button>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500">
                <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="font-medium text-lg mb-2">Podgląd niedostępny</p>
                <p className="text-sm mb-4">
                  Ten typ pliku nie może być wyświetlony w przeglądarce.
                </p>
                <button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = doc.sciezka;
                    link.download = doc.nazwaPliku;
                    link.click();
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Pobierz plik
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Edit Document Modal Component
function EditDocumentModal({ 
  dokument, 
  availableTags, 
  onClose, 
  onSuccess 
}: { 
  dokument: Dokument;
  availableTags: { id: string; nazwa: string; kolor: string }[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [nazwa, setNazwa] = useState(dokument.nazwa);
  const [opis, setOpis] = useState(dokument.opis || '');
  const [kategoria, setKategoria] = useState(dokument.kategoria);
  const [selectedTags, setSelectedTags] = useState<string[]>(
    dokument.tagi.map(t => t.nazwa)
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const response = await fetch(`/api/dokumenty/${dokument.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nazwa,
          opis,
          kategoria,
          tagi: selectedTags,
        }),
      });

      if (!response.ok) throw new Error('Błąd aktualizacji');

      onSuccess();
    } catch (error) {
      console.error('Błąd aktualizacji dokumentu:', error);
      alert('Nie udało się zaktualizować dokumentu');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTag = (tagName: string) => {
    setSelectedTags(prev =>
      prev.includes(tagName)
        ? prev.filter(t => t !== tagName)
        : [...prev, tagName]
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Edytuj dokument</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isSaving}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Nazwa */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nazwa dokumentu *
            </label>
            <input
              type="text"
              value={nazwa}
              onChange={(e) => setNazwa(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
              disabled={isSaving}
            />
          </div>

          {/* Opis */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Opis
            </label>
            <textarea
              value={opis}
              onChange={(e) => setOpis(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={isSaving}
            />
          </div>

          {/* Kategoria */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kategoria *
            </label>
            <select
              value={kategoria}
              onChange={(e) => setKategoria(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
              disabled={isSaving}
            >
              {KATEGORIE.map((kat) => (
                <option key={kat.value} value={kat.value}>
                  {kat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tagi */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tagi
            </label>
            <div className="flex flex-wrap gap-2">
              {availableTags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.nazwa)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm transition-all ${
                    selectedTags.includes(tag.nazwa)
                      ? 'ring-2 ring-offset-1'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: `${tag.kolor}20`,
                    color: tag.kolor,
                    borderColor: tag.kolor,
                  }}
                  disabled={isSaving}
                >
                  <Hash className="w-3 h-3" />
                  {tag.nazwa}
                  {selectedTags.includes(tag.nazwa) && (
                    <Check className="w-3 h-3" />
                  )}
                </button>
              ))}
            </div>
            {availableTags.length === 0 && (
              <p className="text-sm text-gray-500 mt-2">
                Brak dostępnych tagów. Dodaj tagi w ustawieniach projektu.
              </p>
            )}
          </div>

          {/* Metadane (read-only info) */}
          {(dokument.liczbaStron || dokument.jezyk || dokument.liczbaSlow) && (
            <div className="pt-4 border-t border-gray-200">
              <p className="text-sm font-medium text-gray-700 mb-2">Metadane (automatyczne)</p>
              <div className="flex flex-wrap gap-2">
                {dokument.liczbaStron && (
                  <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                    📄 {dokument.liczbaStron} stron
                  </span>
                )}
                {dokument.jezyk && (
                  <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                    🌐 {dokument.jezyk.toUpperCase()}
                  </span>
                )}
                {dokument.liczbaSlow && (
                  <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                    ✍️ {dokument.liczbaSlow} słów
                  </span>
                )}
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
            disabled={isSaving}
          >
            Anuluj
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSaving}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Zapisywanie...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Zapisz zmiany
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
