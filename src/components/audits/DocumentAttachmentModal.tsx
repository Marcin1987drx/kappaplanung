'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Search,
  Upload,
  FileText,
  Image,
  File,
  Check,
  GripVertical,
  FolderOpen,
  Tag,
  Calendar,
  ChevronDown,
  AlertCircle,
  Loader2,
  Plus,
  ExternalLink
} from 'lucide-react';

// Typy dla dokumentów
type DokumentAttachment = {
  id: string;
  nazwa: string;
  nazwaPliku: string;
  kategoria: string;
  mimeType: string;
  rozmiar: number;
  projektNazwa?: string;
  czescNazwa?: string;
  tagi?: { tag: { nazwa: string; kolor: string } }[];
  createdAt: string;
};

type AttachedDocument = {
  id: string;
  dokumentId: string;
  nazwa: string;
  typ: string;
  opis?: string;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onAttach: (dokumenty: AttachedDocument[]) => void;
  currentAttachments: AttachedDocument[];
  pytanieId: string;
  projektId?: string;
  czescId?: string;
};

export function DocumentAttachmentModal({
  isOpen,
  onClose,
  onAttach,
  currentAttachments,
  pytanieId,
  projektId,
  czescId
}: Props) {
  // Stan dokumentów z bazy
  const [dokumenty, setDokumenty] = useState<DokumentAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKategoria, setFilterKategoria] = useState<string>('');
  const [filterTag, setFilterTag] = useState<string>('');
  
  // Stan wyboru
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set());
  const [draggedDoc, setDraggedDoc] = useState<DokumentAttachment | null>(null);
  
  // Stan uploadu
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Tagi dostępne
  const [availableTags, setAvailableTags] = useState<{nazwa: string; kolor: string}[]>([]);

  // Pobierz dokumenty z API
  const fetchDokumenty = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (filterKategoria) params.append('kategoria', filterKategoria);
      if (filterTag) params.append('tag', filterTag);
      // Opcjonalnie filtruj po projekcie/części
      // if (projektId) params.append('projektId', projektId);
      
      const res = await fetch(`/api/dokumenty?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setDokumenty(data.dokumenty || data);
      }
    } catch (error) {
      console.error('Błąd pobierania dokumentów:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filterKategoria, filterTag]);

  // Pobierz tagi
  const fetchTags = useCallback(async () => {
    try {
      const res = await fetch('/api/tagi');
      if (res.ok) {
        const data = await res.json();
        setAvailableTags(data);
      }
    } catch (error) {
      console.error('Błąd pobierania tagów:', error);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchDokumenty();
      fetchTags();
      // Zaznacz już dołączone dokumenty
      const attachedIds = new Set(currentAttachments.map(a => a.dokumentId));
      setSelectedDocs(attachedIds);
    }
  }, [isOpen, fetchDokumenty, fetchTags, currentAttachments]);

  // Debounce dla wyszukiwania
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isOpen) fetchDokumenty();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, filterKategoria, filterTag, isOpen, fetchDokumenty]);

  // Handlery drag & drop dla dokumentów z listy
  const handleDragStart = (e: React.DragEvent, doc: DokumentAttachment) => {
    setDraggedDoc(doc);
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', doc.id);
  };

  const handleDragEnd = () => {
    setDraggedDoc(null);
  };

  // Toggle wyboru dokumentu
  const toggleDocSelection = (docId: string) => {
    setSelectedDocs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(docId)) {
        newSet.delete(docId);
      } else {
        newSet.add(docId);
      }
      return newSet;
    });
  };

  // Upload nowego pliku
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadProgress(0);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const formData = new FormData();
      formData.append('plik', file);
      formData.append('nazwa', file.name.replace(/\.[^/.]+$/, ''));
      if (projektId) formData.append('projektId', projektId);
      if (czescId) formData.append('czescId', czescId);

      try {
        const res = await fetch('/api/dokumenty', {
          method: 'POST',
          body: formData,
        });

        if (res.ok) {
          const newDoc = await res.json();
          // Dodaj do listy i zaznacz
          setDokumenty(prev => [newDoc, ...prev]);
          setSelectedDocs(prev => new Set([...prev, newDoc.id]));
        }
      } catch (error) {
        console.error('Błąd uploadu:', error);
      }

      setUploadProgress(((i + 1) / files.length) * 100);
    }

    setIsUploading(false);
    setShowUploadForm(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Handlery drag & drop dla uploadu plików
  const handleFileDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingFile(true);
    }
  };

  const handleFileDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  // Zatwierdź wybór
  const handleConfirm = () => {
    const attachedDocs: AttachedDocument[] = Array.from(selectedDocs).map(docId => {
      const doc = dokumenty.find(d => d.id === docId);
      return {
        id: Math.random().toString(36).substr(2, 9),
        dokumentId: docId,
        nazwa: doc?.nazwa || 'Dokument',
        typ: mapKategoriaToTyp(doc?.kategoria || 'inne'),
      };
    });
    onAttach(attachedDocs);
    onClose();
  };

  // Helper do mapowania kategorii na typ załącznika
  const mapKategoriaToTyp = (kategoria: string): string => {
    const map: Record<string, string> = {
      norma: 'norma',
      rysunek: 'rysunek',
      specyfikacja: 'norma',
      procedura: 'instrukcja',
      instrukcja: 'instrukcja',
      certyfikat: 'zwolnienie',
    };
    return map[kategoria] || 'inne';
  };

  // Helper do formatowania rozmiaru
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Helper do ikony pliku
  const getFileIcon = (mimeType: string) => {
    if (mimeType?.startsWith('image/')) return <Image className="w-5 h-5 text-green-500" />;
    if (mimeType?.includes('pdf')) return <FileText className="w-5 h-5 text-red-500" />;
    if (mimeType?.includes('word') || mimeType?.includes('document')) return <FileText className="w-5 h-5 text-blue-500" />;
    if (mimeType?.includes('excel') || mimeType?.includes('spreadsheet')) return <FileText className="w-5 h-5 text-green-600" />;
    return <File className="w-5 h-5 text-slate-400" />;
  };

  // Kategorie dokumentów
  const kategorie = [
    { value: '', label: 'Wszystkie kategorie' },
    { value: 'specyfikacja', label: 'Specyfikacja' },
    { value: 'rysunek', label: 'Rysunek' },
    { value: 'norma', label: 'Norma' },
    { value: 'checklista', label: 'Checklista' },
    { value: 'raport', label: 'Raport' },
    { value: 'procedura', label: 'Procedura' },
    { value: 'instrukcja', label: 'Instrukcja' },
    { value: 'szkolenie', label: 'Szkolenie' },
    { value: 'certyfikat', label: 'Certyfikat' },
    { value: 'inne', label: 'Inne' },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-800 rounded-xl shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-xl font-semibold text-slate-800 dark:text-white">
              Dodaj załączniki
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Wybierz dokumenty z bazy lub prześlij nowe pliki
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Filtry i wyszukiwarka */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
          <div className="flex gap-3">
            {/* Wyszukiwarka */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj dokumentu po nazwie, opisie..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            {/* Filtr kategorii */}
            <select
              value={filterKategoria}
              onChange={(e) => setFilterKategoria(e.target.value)}
              className="px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              {kategorie.map(k => (
                <option key={k.value} value={k.value}>{k.label}</option>
              ))}
            </select>
            
            {/* Filtr tagów */}
            {availableTags.length > 0 && (
              <select
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                className="px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Wszystkie tagi</option>
                {availableTags.map(t => (
                  <option key={t.nazwa} value={t.nazwa}>{t.nazwa}</option>
                ))}
              </select>
            )}
            
            {/* Przycisk upload */}
            <button
              onClick={() => setShowUploadForm(!showUploadForm)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Upload className="w-4 h-4" />
              Prześlij nowy
            </button>
          </div>

          {/* Formularz uploadu */}
          {showUploadForm && (
            <div
              ref={dropZoneRef}
              onDragOver={handleFileDragOver}
              onDragLeave={handleFileDragLeave}
              onDrop={handleFileDrop}
              className={`p-6 border-2 border-dashed rounded-lg transition-colors ${
                isDraggingFile
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-slate-700/50'
              }`}
            >
              <div className="text-center">
                <Upload className="w-10 h-10 mx-auto text-slate-400 mb-3" />
                <p className="text-slate-600 dark:text-slate-300 mb-2">
                  Przeciągnij pliki tutaj lub
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-white dark:bg-slate-600 border border-gray-300 dark:border-gray-500 rounded-lg text-slate-700 dark:text-white hover:bg-gray-50 dark:hover:bg-slate-500 transition-colors"
                >
                  Wybierz z dysku
                </button>
                <p className="text-xs text-slate-400 mt-2">
                  PDF, Word, Excel, obrazy do 50MB
                </p>
              </div>
              
              {isUploading && (
                <div className="mt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                      Przesyłanie... {Math.round(uploadProgress)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Lista dokumentów */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <span className="ml-3 text-slate-500">Ładowanie dokumentów...</span>
            </div>
          ) : dokumenty.length === 0 ? (
            <div className="text-center py-12">
              <FolderOpen className="w-16 h-16 mx-auto text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300">
                Brak dokumentów
              </h3>
              <p className="text-slate-400 mt-1">
                {searchQuery || filterKategoria || filterTag
                  ? 'Spróbuj zmienić kryteria wyszukiwania'
                  : 'Prześlij pierwszy dokument do bazy'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {dokumenty.map(doc => {
                const isSelected = selectedDocs.has(doc.id);
                const isAlreadyAttached = currentAttachments.some(a => a.dokumentId === doc.id);
                
                return (
                  <div
                    key={doc.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, doc)}
                    onDragEnd={handleDragEnd}
                    onClick={() => toggleDocSelection(doc.id)}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-sm'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {/* Drag handle */}
                    <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                    
                    {/* Checkbox */}
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'border-blue-500 bg-blue-500'
                        : 'border-gray-300 dark:border-gray-500'
                    }`}>
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                    </div>
                    
                    {/* Ikona pliku */}
                    {getFileIcon(doc.mimeType)}
                    
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-800 dark:text-white truncate">
                          {doc.nazwa}
                        </span>
                        {isAlreadyAttached && (
                          <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded">
                            Dołączony
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="capitalize">{doc.kategoria}</span>
                        <span>{formatSize(doc.rozmiar)}</span>
                        {doc.projektNazwa && (
                          <span className="truncate">{doc.projektNazwa}</span>
                        )}
                      </div>
                    </div>
                    
                    {/* Tagi */}
                    {doc.tagi && doc.tagi.length > 0 && (
                      <div className="flex gap-1">
                        {doc.tagi.slice(0, 3).filter(t => t.tag).map((t, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 text-xs rounded-full"
                            style={{ 
                              backgroundColor: `${t.tag.kolor}20`,
                              color: t.tag.kolor 
                            }}
                          >
                            {t.tag.nazwa}
                          </span>
                        ))}
                        {doc.tagi.length > 3 && (
                          <span className="px-2 py-0.5 text-xs text-slate-500 bg-slate-100 dark:bg-slate-700 rounded-full">
                            +{doc.tagi.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer z podsumowaniem i akcjami */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            {selectedDocs.size > 0 ? (
              <span className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                Wybrano: <strong>{selectedDocs.size}</strong> dokument(ów)
              </span>
            ) : (
              <span>Zaznacz dokumenty do dołączenia</span>
            )}
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Anuluj
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedDocs.size === 0}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-4 h-4" />
              Dołącz wybrane ({selectedDocs.size})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DocumentAttachmentModal;
