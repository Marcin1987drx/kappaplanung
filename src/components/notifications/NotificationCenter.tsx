'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Trash2,
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  ClipboardCheck,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';

interface Powiadomienie {
  id: string;
  typ: string;
  tytul: string;
  tresc: string;
  link?: string;
  przeczytane: boolean;
  dataPrzeczytania?: string;
  typZasobu?: string;
  idZasobu?: string;
  createdAt: string;
}

const getTypIcon = (typ: string) => {
  switch (typ) {
    case 'INFO':
      return <Info className="w-5 h-5 text-blue-500" />;
    case 'OSTRZEZENIE':
      return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
    case 'BLAD':
      return <XCircle className="w-5 h-5 text-red-500" />;
    case 'SUKCES':
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    case 'ZADANIE':
      return <Clock className="w-5 h-5 text-purple-500" />;
    case 'PRZYPOMNIENIE':
      return <Bell className="w-5 h-5 text-orange-500" />;
    case 'AUDYT':
      return <ClipboardCheck className="w-5 h-5 text-indigo-500" />;
    case 'DOKUMENT':
      return <FileText className="w-5 h-5 text-teal-500" />;
    default:
      return <Bell className="w-5 h-5 text-gray-500" />;
  }
};

export default function NotificationCenter() {
  const [powiadomienia, setPowiadomienia] = useState<Powiadomienie[]>([]);
  const [nieprzeczytane, setNieprzeczytane] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const pobierzPowiadomienia = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter === 'unread') params.set('nieprzeczytane', 'true');
      
      const res = await fetch(`/api/powiadomienia?${params}`);
      if (!res.ok) throw new Error('Błąd pobierania');
      
      const data = await res.json();
      setPowiadomienia(data.powiadomienia);
      setNieprzeczytane(data.nieprzeczytane);
    } catch (error) {
      console.error('Błąd pobierania powiadomień:', error);
    }
  }, [filter]);

  const oznaczJakoPrzeczytane = async (ids?: string[]) => {
    try {
      await fetch('/api/powiadomienia', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ids ? { ids } : { wszystkie: true }),
      });
      
      pobierzPowiadomienia();
    } catch (error) {
      console.error('Błąd oznaczania:', error);
    }
  };

  const usunStare = async () => {
    try {
      await fetch('/api/powiadomienia?starszeNizDni=30', {
        method: 'DELETE',
      });
      
      pobierzPowiadomienia();
    } catch (error) {
      console.error('Błąd usuwania:', error);
    }
  };

  useEffect(() => {
    pobierzPowiadomienia();
    
    // Odśwież co 60 sekund
    const interval = setInterval(pobierzPowiadomienia, 60000);
    return () => clearInterval(interval);
  }, [pobierzPowiadomienia]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Przed chwilą';
    if (minutes < 60) return `${minutes} min temu`;
    if (hours < 24) return `${hours} godz. temu`;
    if (days < 7) return `${days} dni temu`;
    
    return date.toLocaleDateString('pl-PL');
  };

  return (
    <div className="relative">
      {/* Przycisk dzwonka */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
      >
        <Bell className="w-6 h-6" />
        {nieprzeczytane > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {nieprzeczytane > 9 ? '9+' : nieprzeczytane}
          </span>
        )}
      </button>

      {/* Panel powiadomień */}
      {isOpen && (
        <>
          {/* Overlay */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Panel */}
          <div className="absolute right-0 mt-2 w-96 max-h-[70vh] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Powiadomienia
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => oznaczJakoPrzeczytane()}
                    className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                    title="Oznacz wszystkie jako przeczytane"
                  >
                    <CheckCheck className="w-5 h-5" />
                  </button>
                  <button
                    onClick={usunStare}
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                    title="Usuń stare przeczytane"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              {/* Filtry */}
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    filter === 'all'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  Wszystkie
                </button>
                <button
                  onClick={() => setFilter('unread')}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    filter === 'unread'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  Nieprzeczytane ({nieprzeczytane})
                </button>
              </div>
            </div>

            {/* Lista powiadomień */}
            <div className="overflow-y-auto flex-1">
              {loading ? (
                <div className="p-8 text-center text-gray-500">
                  Ładowanie...
                </div>
              ) : powiadomienia.length === 0 ? (
                <div className="p-8 text-center">
                  <BellOff className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400">
                    Brak powiadomień
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                  {powiadomienia.map((p) => (
                    <div
                      key={p.id}
                      className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                        !p.przeczytane ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                          {getTypIcon(p.typ)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className={`text-sm font-medium ${
                              !p.przeczytane 
                                ? 'text-gray-900 dark:text-white' 
                                : 'text-gray-700 dark:text-gray-300'
                            }`}>
                              {p.tytul}
                            </h4>
                            {!p.przeczytane && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  oznaczJakoPrzeczytane([p.id]);
                                }}
                                className="flex-shrink-0 p-1 text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded"
                                title="Oznacz jako przeczytane"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                            {p.tresc}
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-xs text-gray-500 dark:text-gray-500">
                              {formatDate(p.createdAt)}
                            </span>
                            {p.link && (
                              <Link
                                href={p.link}
                                onClick={() => {
                                  if (!p.przeczytane) {
                                    oznaczJakoPrzeczytane([p.id]);
                                  }
                                  setIsOpen(false);
                                }}
                                className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700"
                              >
                                Zobacz
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
