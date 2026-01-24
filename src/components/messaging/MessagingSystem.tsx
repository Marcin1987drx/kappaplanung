'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageCircle,
  X,
  Send,
  Plus,
  Search,
  Settings,
  Users,
  Hash,
  Lock,
  Bell,
  BellOff,
  Smile,
  Paperclip,
  Image,
  MoreVertical,
  Reply,
  Edit2,
  Trash2,
  Pin,
  Check,
  CheckCheck,
  ChevronLeft,
  Loader2,
  AlertTriangle,
  Info,
  AlertCircle,
  XCircle,
  User,
  AtSign,
  FileText,
  UserPlus,
  Mail,
  Upload
} from 'lucide-react';

// ===========================================
// TYPY
// ===========================================

type TypKanalu = 'ogolny' | 'zespolowy' | 'prywatny' | 'grupowy';
type PoziomAlertu = 'info' | 'ostrzezenie' | 'blad' | 'krytyczny';

type Kanal = {
  id: string;
  nazwa: string;
  opis?: string;
  typ: TypKanalu;
  ikona?: string;
  kolor?: string;
  tylkoOdczyt: boolean;
  projekt?: { id: string; nazwa: string };
  liczbaWiadomosci: number;
  liczbaCzlonkow: number;
  nieprzeczytane: number;
  wyciszony: boolean;
  administrator?: boolean;
  ostatniaWiadomosc?: Wiadomosc;
  createdAt: string;
  updatedAt: string;
};

type UzytkownikDoKonwersacji = {
  id: string;
  imie: string;
  nazwisko: string;
  stanowisko: string | null;
  kontoId: string;
  email: string;
  rola: string;
  istniejacyKanalId: string | null;
  liczbaWiadomosci: number;
};

type Autor = {
  id: string;
  email: string;
  uzytkownik?: { imie: string; nazwisko?: string };
};

type Wiadomosc = {
  id: string;
  tresc: string;
  priorytet: string;
  edytowana: boolean;
  przypieta: boolean;
  autor: Autor;
  odpowiedzNa?: {
    id: string;
    tresc: string;
    autor: { email: string; uzytkownik?: { imie: string } };
  };
  zalaczniki: {
    id: string;
    nazwa: string;
    mimeType: string;
    rozmiar: number;
    miniatura?: string;
  }[];
  reakcje: Record<string, string[]>; // emotikon -> kontoIds
  wzmianki: { kontoId: string; konto: { email: string; uzytkownik?: { imie: string } } }[];
  liczbaOdpowiedzi: number;
  createdAt: string;
};

type Alert = {
  id: string;
  tytul: string;
  tresc: string;
  poziom: PoziomAlertu;
  wymagaPotwierdzenia: boolean;
  przypiety: boolean;
  linkUrl?: string;
  linkTekst?: string;
  autor?: Autor;
  przeczytany: boolean;
  potwierdzony: boolean;
  createdAt: string;
};

// ===========================================
// EMOTIKONY
// ===========================================

const EMOTIKONY = ['👍', '❤️', '😂', '😮', '😢', '😡', '🎉', '🚀', '✅', '❌'];

// ===========================================
// GŁÓWNY KOMPONENT
// ===========================================

export function MessagingSystem() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeView, setActiveView] = useState<'kanaly' | 'chat' | 'alerty' | 'uzytkownicy'>('kanaly');
  const [kanaly, setKanaly] = useState<Kanal[]>([]);
  const [activeKanal, setActiveKanal] = useState<Kanal | null>(null);
  const [wiadomosci, setWiadomosci] = useState<Wiadomosc[]>([]);
  const [alerty, setAlerty] = useState<Alert[]>([]);
  const [uzytkownicy, setUzytkownicy] = useState<UzytkownikDoKonwersacji[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Input
  const [messageInput, setMessageInput] = useState('');
  const [replyingTo, setReplyingTo] = useState<Wiadomosc | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  
  // Załączniki i menu
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [selectedAttachments, setSelectedAttachments] = useState<{id: string; nazwa: string; typ: string}[]>([]);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [availableDokumenty, setAvailableDokumenty] = useState<any[]>([]);
  const [loadingDokumenty, setLoadingDokumenty] = useState(false);
  
  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Liczba nieprzeczytanych
  const totalUnread = kanaly.reduce((sum, k) => sum + k.nieprzeczytane, 0);
  const unreadAlerts = alerty.filter(a => !a.przeczytany).length;

  // Filtruj użytkowników po wyszukiwaniu
  const filteredUzytkownicy = uzytkownicy.filter(u => {
    const query = searchQuery.toLowerCase();
    return (
      u.imie.toLowerCase().includes(query) ||
      u.nazwisko.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      (u.stanowisko && u.stanowisko.toLowerCase().includes(query))
    );
  });

  // ===========================================
  // FETCH DATA
  // ===========================================

  const fetchKanaly = useCallback(async () => {
    try {
      const res = await fetch('/api/kanaly');
      if (res.ok) {
        const data = await res.json();
        setKanaly(data);
      }
    } catch (error) {
      console.error('Błąd pobierania kanałów:', error);
    }
  }, []);

  const fetchUzytkownicy = useCallback(async () => {
    try {
      const res = await fetch('/api/uzytkownicy/lista');
      if (res.ok) {
        const data = await res.json();
        setUzytkownicy(data);
      }
    } catch (error) {
      console.error('Błąd pobierania użytkowników:', error);
    }
  }, []);

  const fetchWiadomosci = useCallback(async (kanalId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/wiadomosci?kanalId=${kanalId}`);
      if (res.ok) {
        const data = await res.json();
        setWiadomosci(data.wiadomosci || []);
      }
    } catch (error) {
      console.error('Błąd pobierania wiadomości:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAlerty = useCallback(async () => {
    try {
      const res = await fetch('/api/alerty');
      if (res.ok) {
        const data = await res.json();
        setAlerty(data);
      }
    } catch (error) {
      console.error('Błąd pobierania alertów:', error);
    }
  }, []);

  // Inicjalizacja
  useEffect(() => {
    fetchKanaly();
    fetchAlerty();
  }, [fetchKanaly, fetchAlerty]);

  // Pobierz użytkowników gdy otwieramy widok użytkowników
  useEffect(() => {
    if (activeView === 'uzytkownicy' && uzytkownicy.length === 0) {
      fetchUzytkownicy();
    }
  }, [activeView, uzytkownicy.length, fetchUzytkownicy]);

  // Scroll na dół po nowych wiadomościach
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [wiadomosci]);

  // Otwórz kanał
  const openKanal = (kanal: Kanal) => {
    setActiveKanal(kanal);
    setActiveView('chat');
    fetchWiadomosci(kanal.id);
    setReplyingTo(null);
  };

  // ===========================================
  // ROZPOCZNIJ PRYWATNĄ KONWERSACJĘ
  // ===========================================

  const startPrivateConversation = async (uzytkownik: UzytkownikDoKonwersacji) => {
    setLoading(true);
    try {
      // Stwórz lub pobierz istniejący prywatny kanał
      const res = await fetch('/api/kanaly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          typ: 'prywatny',
          odbiorcaId: uzytkownik.kontoId,
        }),
      });

      if (res.ok) {
        const kanal = await res.json();
        
        // Otwórz kanał
        const nowyKanal: Kanal = {
          id: kanal.id,
          nazwa: `${uzytkownik.imie} ${uzytkownik.nazwisko}`,
          typ: 'prywatny',
          tylkoOdczyt: false,
          liczbaWiadomosci: kanal.liczbaWiadomosci,
          liczbaCzlonkow: kanal.liczbaCzlonkow,
          nieprzeczytane: 0,
          wyciszony: false,
          createdAt: kanal.createdAt,
          updatedAt: kanal.updatedAt,
        };

        setActiveKanal(nowyKanal);
        setActiveView('chat');
        fetchWiadomosci(kanal.id);
        
        // Odśwież listę kanałów
        fetchKanaly();
      }
    } catch (error) {
      console.error('Błąd rozpoczynania konwersacji:', error);
    } finally {
      setLoading(false);
    }
  };

  // ===========================================
  // ZAŁĄCZNIKI
  // ===========================================

  const fetchDokumenty = useCallback(async () => {
    setLoadingDokumenty(true);
    try {
      const res = await fetch('/api/dokumenty?limit=50');
      if (res.ok) {
        const data = await res.json();
        setAvailableDokumenty(data.dokumenty || data || []);
      }
    } catch (error) {
      console.error('Błąd pobierania dokumentów:', error);
    } finally {
      setLoadingDokumenty(false);
    }
  }, []);

  const openAttachmentModal = () => {
    setShowAttachmentModal(true);
    if (availableDokumenty.length === 0) {
      fetchDokumenty();
    }
  };

  const handleSelectAttachment = (doc: any) => {
    const isSelected = selectedAttachments.some(a => a.id === doc.id);
    if (isSelected) {
      setSelectedAttachments(prev => prev.filter(a => a.id !== doc.id));
    } else {
      setSelectedAttachments(prev => [...prev, {
        id: doc.id,
        nazwa: doc.nazwa || doc.nazwaPliku,
        typ: doc.mimeType || 'application/octet-stream'
      }]);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Dodaj jako tymczasowy załącznik (w rzeczywistości należałoby uploadować plik)
    setSelectedAttachments(prev => [...prev, {
      id: `temp-${Date.now()}`,
      nazwa: file.name,
      typ: file.type
    }]);
  };

  const removeAttachment = (id: string) => {
    setSelectedAttachments(prev => prev.filter(a => a.id !== id));
  };

  // ===========================================
  // AKCJE MENU CZATU
  // ===========================================

  const handleMuteChannel = async () => {
    if (!activeKanal) return;
    // TODO: Implementacja wyciszenia kanału
    setShowChatMenu(false);
    console.log('Wycisz kanał:', activeKanal.id);
  };

  const handleLeaveChannel = async () => {
    if (!activeKanal) return;
    // TODO: Implementacja opuszczenia kanału
    setShowChatMenu(false);
    console.log('Opuść kanał:', activeKanal.id);
  };

  const handleDeleteConversation = async () => {
    if (!activeKanal) return;
    if (!confirm('Czy na pewno chcesz usunąć tę konwersację?')) return;
    // TODO: Implementacja usunięcia konwersacji
    setShowChatMenu(false);
    setActiveView('kanaly');
    setActiveKanal(null);
  };

  // ===========================================
  // WYŚLIJ WIADOMOŚĆ
  // ===========================================

  const sendMessage = async () => {
    if (!messageInput.trim() || !activeKanal || sending) return;

    setSending(true);
    try {
      const res = await fetch('/api/wiadomosci', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kanalId: activeKanal.id,
          tresc: messageInput.trim(),
          odpowiedzNaId: replyingTo?.id,
        }),
      });

      if (res.ok) {
        const nowaWiadomosc = await res.json();
        setWiadomosci(prev => [...prev, nowaWiadomosc]);
        setMessageInput('');
        setReplyingTo(null);
        inputRef.current?.focus();
      }
    } catch (error) {
      console.error('Błąd wysyłania:', error);
    } finally {
      setSending(false);
    }
  };

  // ===========================================
  // REAKCJE
  // ===========================================

  const toggleReakcja = async (wiadomoscId: string, emotikon: string) => {
    // Optymistyczna aktualizacja
    setWiadomosci(prev => prev.map(w => {
      if (w.id !== wiadomoscId) return w;
      const reakcje = { ...w.reakcje };
      const userIds = reakcje[emotikon] || [];
      // TODO: pobierz aktualne kontoId z sesji
      const myId = 'current-user-id';
      if (userIds.includes(myId)) {
        reakcje[emotikon] = userIds.filter(id => id !== myId);
        if (reakcje[emotikon].length === 0) delete reakcje[emotikon];
      } else {
        reakcje[emotikon] = [...userIds, myId];
      }
      return { ...w, reakcje };
    }));

    // TODO: Zapisz na serwerze
  };

  // ===========================================
  // POTWIERDŹ ALERT
  // ===========================================

  const confirmAlert = async (alertId: string, akcja: 'przeczytaj' | 'potwierdz') => {
    try {
      await fetch(`/api/alerty/${alertId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ akcja }),
      });
      
      setAlerty(prev => prev.map(a => 
        a.id === alertId 
          ? { ...a, przeczytany: true, potwierdzony: akcja === 'potwierdz' }
          : a
      ));
    } catch (error) {
      console.error('Błąd potwierdzania alertu:', error);
    }
  };

  // ===========================================
  // RENDER
  // ===========================================

  // Ikona poziome alertu
  const getAlertIcon = (poziom: PoziomAlertu) => {
    switch (poziom) {
      case 'info': return <Info className="w-5 h-5 text-blue-500" />;
      case 'ostrzezenie': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'blad': return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'krytyczny': return <XCircle className="w-5 h-5 text-red-600" />;
    }
  };

  const getAlertBg = (poziom: PoziomAlertu) => {
    switch (poziom) {
      case 'info': return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800';
      case 'ostrzezenie': return 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800';
      case 'blad': return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
      case 'krytyczny': return 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700';
    }
  };

  // Ikona kanału
  const getKanalIcon = (typ: TypKanalu, tylkoOdczyt: boolean) => {
    if (tylkoOdczyt) return <Lock className="w-4 h-4" />;
    switch (typ) {
      case 'ogolny': return <Hash className="w-4 h-4" />;
      case 'zespolowy': return <Users className="w-4 h-4" />;
      case 'prywatny': return <User className="w-4 h-4" />;
      case 'grupowy': return <Users className="w-4 h-4" />;
    }
  };

  // Formatowanie daty
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'teraz';
    if (diffMins < 60) return `${diffMins} min`;
    if (diffHours < 24) return date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    if (diffDays < 7) return date.toLocaleDateString('pl-PL', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' });
  };

  // Nazwa autora
  const getAutorName = (autor: Autor) => {
    if (autor.uzytkownik?.imie) {
      return autor.uzytkownik.nazwisko 
        ? `${autor.uzytkownik.imie} ${autor.uzytkownik.nazwisko}`
        : autor.uzytkownik.imie;
    }
    return autor.email.split('@')[0];
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all z-50 ${
          isOpen 
            ? 'bg-slate-600 hover:bg-slate-700' 
            : 'bg-blue-600 hover:bg-blue-700'
        }`}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <>
            <MessageCircle className="w-6 h-6 text-white" />
            {(totalUnread + unreadAlerts) > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                {totalUnread + unreadAlerts > 99 ? '99+' : totalUnread + unreadAlerts}
              </span>
            )}
          </>
        )}
      </button>

      {/* Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[600px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-200 dark:border-gray-700">
          
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4">
            <div className="flex items-center justify-between">
              {activeView === 'chat' && activeKanal ? (
                <>
                  <button 
                    onClick={() => { setActiveView('kanaly'); setActiveKanal(null); }}
                    className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="flex-1 ml-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      {getKanalIcon(activeKanal.typ, activeKanal.tylkoOdczyt)}
                      {activeKanal.nazwa}
                    </h3>
                    <p className="text-xs text-blue-100">
                      {activeKanal.liczbaCzlonkow} członków • {activeKanal.liczbaWiadomosci} wiadomości
                    </p>
                  </div>
                  <div className="relative">
                    <button 
                      onClick={() => setShowChatMenu(!showChatMenu)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <MoreVertical className="w-5 h-5" />
                    </button>
                    
                    {/* Menu dropdown */}
                    {showChatMenu && (
                      <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-1 z-50">
                        <button
                          onClick={handleMuteChannel}
                          className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                        >
                          <BellOff className="w-4 h-4" />
                          {activeKanal.wyciszony ? 'Włącz powiadomienia' : 'Wycisz konwersację'}
                        </button>
                        <button
                          onClick={() => {
                            setShowChatMenu(false);
                            fetchWiadomosci(activeKanal.id);
                          }}
                          className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
                        >
                          <Search className="w-4 h-4" />
                          Szukaj w konwersacji
                        </button>
                        {activeKanal.typ === 'prywatny' && (
                          <button
                            onClick={handleDeleteConversation}
                            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Usuń konwersację
                          </button>
                        )}
                        {activeKanal.typ !== 'prywatny' && activeKanal.typ !== 'ogolny' && (
                          <button
                            onClick={handleLeaveChannel}
                            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                          >
                            <X className="w-4 h-4" />
                            Opuść kanał
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h3 className="font-semibold text-lg">Wiadomości</h3>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => setActiveView('kanaly')}
                      className={`p-2 rounded-lg transition-colors ${
                        activeView === 'kanaly' ? 'bg-white/20' : 'hover:bg-white/10'
                      }`}
                      title="Kanały"
                    >
                      <Hash className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setActiveView('uzytkownicy')}
                      className={`p-2 rounded-lg transition-colors ${
                        activeView === 'uzytkownicy' ? 'bg-white/20' : 'hover:bg-white/10'
                      }`}
                      title="Użytkownicy"
                    >
                      <Users className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setActiveView('alerty')}
                      className={`p-2 rounded-lg transition-colors relative ${
                        activeView === 'alerty' ? 'bg-white/20' : 'hover:bg-white/10'
                      }`}
                      title="Alerty"
                    >
                      <Bell className="w-5 h-5" />
                      {unreadAlerts > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-[10px] rounded-full flex items-center justify-center">
                          {unreadAlerts}
                        </span>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex flex-col">
            
            {/* Widok kanałów */}
            {activeView === 'kanaly' && (
              <div className="flex-1 overflow-y-auto">
                {/* Search */}
                <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Szukaj konwersacji..."
                      className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-700 border-0 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Lista kanałów */}
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                  {kanaly.length === 0 ? (
                    <div className="p-8 text-center text-slate-400">
                      <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Brak kanałów</p>
                    </div>
                  ) : (
                    kanaly.map(kanal => (
                      <button
                        key={kanal.id}
                        onClick={() => openKanal(kanal)}
                        className="w-full p-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-left"
                      >
                        {/* Ikona */}
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          kanal.kolor ? '' : 'bg-slate-200 dark:bg-slate-600'
                        }`} style={kanal.kolor ? { backgroundColor: kanal.kolor } : {}}>
                          {kanal.ikona || getKanalIcon(kanal.typ, kanal.tylkoOdczyt)}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className={`font-medium truncate ${
                              kanal.nieprzeczytane > 0 ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'
                            }`}>
                              {kanal.nazwa}
                            </span>
                            {kanal.ostatniaWiadomosc && (
                              <span className="text-xs text-slate-400">
                                {formatTime(kanal.ostatniaWiadomosc.createdAt)}
                              </span>
                            )}
                          </div>
                          {kanal.ostatniaWiadomosc && (
                            <p className="text-sm text-slate-500 truncate">
                              {getAutorName(kanal.ostatniaWiadomosc.autor)}: {kanal.ostatniaWiadomosc.tresc}
                            </p>
                          )}
                        </div>

                        {/* Badge nieprzeczytanych */}
                        {kanal.nieprzeczytane > 0 && (
                          <span className="w-5 h-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center">
                            {kanal.nieprzeczytane > 9 ? '9+' : kanal.nieprzeczytane}
                          </span>
                        )}

                        {/* Wyciszony */}
                        {kanal.wyciszony && (
                          <BellOff className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Widok użytkowników */}
            {activeView === 'uzytkownicy' && (
              <div className="flex-1 overflow-y-auto">
                {/* Search */}
                <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Szukaj użytkownika..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-700 border-0 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Lista użytkowników */}
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                    </div>
                  ) : filteredUzytkownicy.length === 0 ? (
                    <div className="p-8 text-center text-slate-400">
                      <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>{searchQuery ? 'Nie znaleziono użytkowników' : 'Brak użytkowników'}</p>
                    </div>
                  ) : (
                    filteredUzytkownicy.map((user) => (
                      <button
                        key={user.id}
                        onClick={() => startPrivateConversation(user)}
                        className="w-full p-3 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-left"
                      >
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-medium flex-shrink-0">
                          {user.imie.charAt(0)}{user.nazwisko.charAt(0)}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900 dark:text-white">
                              {user.imie} {user.nazwisko}
                            </span>
                            {/* Badge roli */}
                            <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded ${
                              user.rola === 'admin' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                              user.rola === 'manager' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                              user.rola === 'audytor' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                              'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                            }`}>
                              {user.rola}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {user.stanowisko && (
                              <p className="text-sm text-slate-500 truncate">
                                {user.stanowisko}
                              </p>
                            )}
                            <p className="text-xs text-slate-400 truncate">
                              {user.email}
                            </p>
                          </div>
                        </div>

                        {/* Ikona/info o konwersacji */}
                        <div className="flex-shrink-0">
                          {user.istniejacyKanalId ? (
                            <div className="flex items-center gap-1 text-blue-500">
                              <MessageCircle className="w-4 h-4" />
                              {user.liczbaWiadomosci > 0 && (
                                <span className="text-xs">{user.liczbaWiadomosci}</span>
                              )}
                            </div>
                          ) : (
                            <Mail className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Widok czatu */}
            {activeView === 'chat' && activeKanal && (
              <>
                {/* Wiadomości */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                    </div>
                  ) : wiadomosci.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                      <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>Brak wiadomości</p>
                      <p className="text-sm">Napisz pierwszą wiadomość!</p>
                    </div>
                  ) : (
                    wiadomosci.map((msg, idx) => {
                      const prevMsg = idx > 0 ? wiadomosci[idx - 1] : null;
                      const sameAuthor = prevMsg?.autor.id === msg.autor.id;
                      const timeDiff = prevMsg 
                        ? (new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime()) / 60000
                        : Infinity;
                      const showAuthor = !sameAuthor || timeDiff > 5;

                      return (
                        <div key={msg.id} className={`group ${showAuthor ? 'mt-4' : 'mt-1'}`}>
                          {/* Odpowiedź na */}
                          {msg.odpowiedzNa && (
                            <div className="flex items-center gap-2 ml-10 mb-1 text-xs text-slate-400">
                              <Reply className="w-3 h-3" />
                              <span className="font-medium">
                                {msg.odpowiedzNa.autor.uzytkownik?.imie || msg.odpowiedzNa.autor.email}
                              </span>
                              <span className="truncate max-w-[200px]">{msg.odpowiedzNa.tresc}</span>
                            </div>
                          )}

                          <div className="flex items-start gap-3">
                            {/* Avatar */}
                            {showAuthor ? (
                              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-400 text-sm font-medium flex-shrink-0">
                                {getAutorName(msg.autor).charAt(0).toUpperCase()}
                              </div>
                            ) : (
                              <div className="w-8 flex-shrink-0" />
                            )}

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              {showAuthor && (
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium text-sm text-slate-800 dark:text-white">
                                    {getAutorName(msg.autor)}
                                  </span>
                                  <span className="text-xs text-slate-400">
                                    {formatTime(msg.createdAt)}
                                  </span>
                                  {msg.priorytet === 'pilny' && (
                                    <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-xs rounded">
                                      Pilne
                                    </span>
                                  )}
                                  {msg.przypieta && (
                                    <Pin className="w-3 h-3 text-amber-500" />
                                  )}
                                </div>
                              )}

                              {/* Treść */}
                              <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words">
                                {msg.tresc}
                              </p>

                              {/* Załączniki */}
                              {msg.zalaczniki.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {msg.zalaczniki.map(z => (
                                    <div 
                                      key={z.id}
                                      className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-700 rounded-lg text-sm"
                                    >
                                      {z.mimeType.startsWith('image/') ? (
                                        <Image className="w-4 h-4 text-green-500" />
                                      ) : (
                                        <FileText className="w-4 h-4 text-blue-500" />
                                      )}
                                      <span className="truncate max-w-[120px]">{z.nazwa}</span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Reakcje */}
                              {msg.reakcje && Object.keys(msg.reakcje).length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {Object.entries(msg.reakcje).map(([emotikon, users]) => (
                                    <button
                                      key={emotikon}
                                      onClick={() => toggleReakcja(msg.id, emotikon)}
                                      className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full text-sm flex items-center gap-1 transition-colors"
                                    >
                                      <span>{emotikon}</span>
                                      <span className="text-xs text-slate-500">{(users as string[]).length}</span>
                                    </button>
                                  ))}
                                </div>
                              )}

                              {/* Liczba odpowiedzi (wątek) */}
                              {msg.liczbaOdpowiedzi > 0 && (
                                <button className="mt-1 text-xs text-blue-600 hover:underline">
                                  {msg.liczbaOdpowiedzi} odpowiedzi
                                </button>
                              )}
                            </div>

                            {/* Akcje hover */}
                            <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                              <button 
                                onClick={() => setShowEmojis(!showEmojis)}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                              >
                                <Smile className="w-4 h-4 text-slate-400" />
                              </button>
                              <button 
                                onClick={() => setReplyingTo(msg)}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                              >
                                <Reply className="w-4 h-4 text-slate-400" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-3 border-t border-gray-200 dark:border-gray-700">
                  {/* Reply preview */}
                  {replyingTo && (
                    <div className="flex items-center justify-between mb-2 px-3 py-2 bg-slate-100 dark:bg-slate-700 rounded-lg text-sm">
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <Reply className="w-4 h-4" />
                        <span>Odpowiedź do</span>
                        <span className="font-medium">{getAutorName(replyingTo.autor)}</span>
                      </div>
                      <button 
                        onClick={() => setReplyingTo(null)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Wybrane załączniki */}
                  {selectedAttachments.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-2">
                      {selectedAttachments.map(att => (
                        <div 
                          key={att.id}
                          className="flex items-center gap-2 px-2 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg text-sm"
                        >
                          <FileText className="w-4 h-4" />
                          <span className="truncate max-w-[120px]">{att.nazwa}</span>
                          <button 
                            onClick={() => removeAttachment(att.id)}
                            className="text-blue-500 hover:text-blue-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <button 
                      onClick={openAttachmentModal}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                      title="Dodaj załącznik"
                    >
                      <Paperclip className="w-5 h-5 text-slate-400" />
                    </button>
                    
                    <div className="flex-1 relative">
                      <textarea
                        ref={inputRef}
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            sendMessage();
                          }
                        }}
                        placeholder="Napisz wiadomość..."
                        rows={1}
                        className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 border-0 rounded-xl text-sm resize-none focus:ring-2 focus:ring-blue-500 max-h-32"
                        disabled={activeKanal.tylkoOdczyt}
                      />
                    </div>

                    <button 
                      onClick={() => setShowEmojis(!showEmojis)}
                      className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      <Smile className="w-5 h-5 text-slate-400" />
                    </button>

                    <button
                      onClick={sendMessage}
                      disabled={!messageInput.trim() || sending || activeKanal.tylkoOdczyt}
                      className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {sending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </button>
                  </div>

                  {/* Emoji picker */}
                  {showEmojis && (
                    <div className="mt-2 p-2 bg-slate-100 dark:bg-slate-700 rounded-lg flex flex-wrap gap-1">
                      {EMOTIKONY.map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => {
                            setMessageInput(prev => prev + emoji);
                            setShowEmojis(false);
                            inputRef.current?.focus();
                          }}
                          className="p-2 hover:bg-white dark:hover:bg-slate-600 rounded-lg text-lg transition-colors"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Widok alertów */}
            {activeView === 'alerty' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {alerty.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Brak alertów</p>
                  </div>
                ) : (
                  alerty.map(alert => (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-xl border ${getAlertBg(alert.poziom)} ${
                        alert.przeczytany ? 'opacity-75' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {getAlertIcon(alert.poziom)}
                        <div className="flex-1">
                          <h4 className="font-semibold text-slate-800 dark:text-white">
                            {alert.tytul}
                          </h4>
                          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                            {alert.tresc}
                          </p>
                          {alert.linkUrl && (
                            <a
                              href={alert.linkUrl}
                              className="text-sm text-blue-600 hover:underline mt-2 inline-block"
                            >
                              {alert.linkTekst || 'Zobacz więcej →'}
                            </a>
                          )}
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-xs text-slate-400">
                              {formatTime(alert.createdAt)}
                              {alert.autor && ` • ${getAutorName(alert.autor)}`}
                            </span>
                            {!alert.przeczytany && (
                              <button
                                onClick={() => confirmAlert(alert.id, alert.wymagaPotwierdzenia ? 'potwierdz' : 'przeczytaj')}
                                className="text-xs px-3 py-1 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-lg transition-colors"
                              >
                                {alert.wymagaPotwierdzenia ? 'Rozumiem' : 'Oznacz jako przeczytane'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}

                {/* Przycisk powrotu */}
                <button
                  onClick={() => setActiveView('kanaly')}
                  className="w-full mt-4 py-2 text-sm text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                >
                  ← Wróć do kanałów
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal załączników */}
      {showAttachmentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-96 max-h-[500px] flex flex-col shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-lg">Dodaj załącznik</h3>
              <button 
                onClick={() => setShowAttachmentModal(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Opcje */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <Upload className="w-5 h-5 text-blue-600" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Prześlij plik</p>
                  <p className="text-sm text-slate-500">Z komputera</p>
                </div>
              </button>
            </div>

            {/* Lista dokumentów z bazy */}
            <div className="flex-1 overflow-y-auto p-2">
              <p className="px-2 py-1 text-xs font-medium text-slate-500 uppercase">
                Dokumenty z bazy
              </p>
              {loadingDokumenty ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                </div>
              ) : availableDokumenty.length === 0 ? (
                <p className="text-center py-8 text-slate-400 text-sm">
                  Brak dokumentów w bazie
                </p>
              ) : (
                <div className="space-y-1">
                  {availableDokumenty.map(doc => {
                    const isSelected = selectedAttachments.some(a => a.id === doc.id);
                    return (
                      <button
                        key={doc.id}
                        onClick={() => handleSelectAttachment(doc)}
                        className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors ${
                          isSelected 
                            ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700' 
                            : 'hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          isSelected ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-600'
                        }`}>
                          {isSelected ? (
                            <Check className="w-4 h-4" />
                          ) : doc.mimeType?.startsWith('image/') ? (
                            <Image className="w-4 h-4 text-slate-400" />
                          ) : (
                            <FileText className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="font-medium text-sm truncate">
                            {doc.nazwa || doc.nazwaPliku}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {doc.kategoria} • {(doc.rozmiar / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-2">
              <button
                onClick={() => setShowAttachmentModal(false)}
                className="flex-1 py-2 px-4 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Anuluj
              </button>
              <button
                onClick={() => setShowAttachmentModal(false)}
                disabled={selectedAttachments.length === 0}
                className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Dodaj ({selectedAttachments.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kliknięcie poza menu zamyka menu */}
      {showChatMenu && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setShowChatMenu(false)}
        />
      )}
    </>
  );
}

export default MessagingSystem;
