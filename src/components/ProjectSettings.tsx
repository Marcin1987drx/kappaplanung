'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store-db';
import { X, Plus, Trash2, FolderPlus, Layers, Edit2, Check, Clock, Upload, Image as ImageIcon, Paperclip, FileText } from 'lucide-react';
import { CzescProjektu, Projekt, Zalacznik } from '@/types';

interface ProjectSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

type CzescFormData = Omit<CzescProjektu, 'id'>;

const createEmptyPart = (): CzescFormData => ({
  nazwa: '',
  sapNumer: '',
  iloscAudyt: 0,
  czasAudyt: 0,
  iloscPrzyczepnosc: 0,
  czasPrzyczepnosc: 0,
  zalaczniki: [],
});

export function ProjectSettings({ isOpen, onClose }: ProjectSettingsProps) {
  const { projekty, dodajProjekt, usunProjekt, edytujProjekt } = useStore();
  
  // Stan formularza nowego projektu
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [nazwa, setNazwa] = useState('');
  const [klient, setKlient] = useState('');
  const [noweCzesci, setNoweCzesci] = useState<CzescFormData[]>([createEmptyPart()]);

  if (!isOpen) return null;

  const handleEditClick = (projekt: Projekt) => {
    setEditingId(projekt.id);
    setNazwa(projekt.nazwa);
    setKlient(projekt.klient);
    // Mapowanie części
    const loadedParts: CzescFormData[] = projekt.czesci.map(c => ({ 
        nazwa: c.nazwa,
        sapNumer: c.sapNumer || '',
        iloscAudyt: c.iloscAudyt || 0,
        czasAudyt: c.czasAudyt || 0,
        iloscPrzyczepnosc: c.iloscPrzyczepnosc || 0,
        czasPrzyczepnosc: c.czasPrzyczepnosc || 0,
        zdjecie: c.zdjecie,
        zalaczniki: c.zalaczniki || [],
    }));
    setNoweCzesci(loadedParts.length ? loadedParts : [createEmptyPart()]);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setNazwa('');
    setKlient('');
    setNoweCzesci([createEmptyPart()]);
  }; 


  const handleAddPartField = () => {
    setNoweCzesci([...noweCzesci, createEmptyPart()]);
  };

  const handlePartChange = (index: number, field: keyof CzescFormData, value: string | number) => {
    const updated = [...noweCzesci];
    updated[index] = { ...updated[index], [field]: value };
    setNoweCzesci(updated);
  };

  // Obsługa dodawania zdjęcia
  const handleImageUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        if (file.size > 500000) { // Limit ok 500kb
            alert("Zdjęcie jest za duże. Proszę użyć mniejszego pliku (max 500KB).");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            const updated = [...noweCzesci];
            updated[index] = { ...updated[index], zdjecie: reader.result as string };
            setNoweCzesci(updated);
        };
        reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = (index: number) => {
    const updated = [...noweCzesci];
    delete updated[index].zdjecie;
    setNoweCzesci(updated);
  };

  const handleRemovePartField = (index: number) => {
    const updated = noweCzesci.filter((_, i) => i !== index);
    setNoweCzesci(updated.length ? updated : [createEmptyPart()]);
  };

  // Obsługa załączników
  const handleAttachmentUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    if (file.size > 5000000) { // Limit 5MB
      alert("Plik jest za duży. Maksymalny rozmiar to 5MB.");
      return;
    }
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const newZalacznik: Zalacznik = {
        id: Math.random().toString(36).substr(2, 9),
        nazwa: file.name,
        typ: file.type,
        data: reader.result as string,
        rozmiar: file.size,
      };
      const updated = [...noweCzesci];
      const currentZalaczniki = updated[index].zalaczniki || [];
      updated[index] = { ...updated[index], zalaczniki: [...currentZalaczniki, newZalacznik] };
      setNoweCzesci(updated);
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // Reset input
  };

  const handleRemoveAttachment = (partIndex: number, attachmentId: string) => {
    const updated = [...noweCzesci];
    updated[partIndex] = {
      ...updated[partIndex],
      zalaczniki: (updated[partIndex].zalaczniki || []).filter(z => z.id !== attachmentId),
    };
    setNoweCzesci(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nazwa.trim() || !klient.trim()) return;

    // Generowanie ID dla części
    const czesciZId = noweCzesci
      .filter(p => p.nazwa.trim() !== '') 
      .map(p => ({ ...p, id: Math.random().toString(36).substr(2, 9) }));

    const projectData = {
      nazwa,
      klient,
      status: 'planowany' as const,
      czesci: czesciZId,
    };

    if (editingId) {
      edytujProjekt(editingId, projectData);
      setEditingId(null);
    } else {
      dodajProjekt(projectData);
    }

    // Reset formularza
    setNazwa('');
    setKlient('');
    setNoweCzesci([createEmptyPart()]);
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-4xl bg-white rounded-xl shadow-2xl my-10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
             <FolderPlus className="w-6 h-6 text-blue-400" />
             <h2 className="text-xl font-bold">Baza Projektów</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          {/* Formularz dodawania projektu */}
          <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              {editingId ? <Edit2 className="w-5 h-5 text-orange-600" /> : <Plus className="w-5 h-5 text-blue-600" />}
              {editingId ? 'Edytuj Projekt' : 'Dodaj Nowy Projekt'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Kolumna A - Podstawowe dane */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nazwa Projektu / Numer *</label>
                    <input
                      required
                      type="text"
                      value={nazwa}
                      onChange={(e) => setNazwa(e.target.value)}
                      placeholder="np. P-2026-001 Audi Q7"
                      className="w-full px-4 py-2 rounded border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Klient *</label>
                    <input
                      required
                      type="text"
                      value={klient}
                      onChange={(e) => setKlient(e.target.value)}
                      placeholder="np. Volkswagen AG"
                      className="w-full px-4 py-2 rounded border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Kolumna B - Części */}
                <div className="bg-white p-4 rounded border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <label className="block text-sm font-bold text-gray-700">Części Projektu</label>
                    <button type="button" onClick={handleAddPartField} className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium">
                        <Plus className="w-3 h-3" /> Dodaj część
                    </button>
                  </div>
                  
                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                    {noweCzesci.map((czesc, idx) => (
                        <div key={idx} className="flex flex-col gap-3 p-4 border border-gray-200 rounded-lg bg-gray-50/50">
                            {/* Wiersz 1: Nazwa i SAP */}
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="text-[10px] text-gray-500 uppercase font-medium">Nazwa części</label>
                                    <input
                                        type="text"
                                        placeholder="np. Drzwi przednie"
                                        value={czesc.nazwa}
                                        onChange={(e) => handlePartChange(idx, 'nazwa', e.target.value)}
                                        className="w-full px-3 py-1.5 text-sm rounded border border-gray-300 focus:outline-none focus:border-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] text-gray-500 uppercase font-medium">SAP Numer</label>
                                    <input
                                        type="text"
                                        placeholder="np. 123456789"
                                        value={czesc.sapNumer || ''}
                                        onChange={(e) => handlePartChange(idx, 'sapNumer', e.target.value)}
                                        className="w-full px-3 py-1.5 text-sm rounded border border-gray-300 focus:outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>
                            
                            {/* Wiersz 2: Audyt */}
                            <div className="bg-blue-50 p-2 rounded border border-blue-100">
                                <label className="text-[10px] text-blue-700 uppercase font-bold mb-1 block">Audyt</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <input
                                            type="number"
                                            placeholder="Ilość szt."
                                            title="Ilość sztuk (Audyt)"
                                            min="0"
                                            value={czesc.iloscAudyt || ''}
                                            onChange={(e) => handlePartChange(idx, 'iloscAudyt', parseInt(e.target.value) || 0)}
                                            className="w-full px-3 py-1.5 text-sm rounded border border-blue-200 focus:outline-none focus:border-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <input
                                            type="number"
                                            placeholder="min/szt"
                                            title="Minuty na sztukę (Audyt)"
                                            min="0"
                                            value={czesc.czasAudyt || ''}
                                            onChange={(e) => handlePartChange(idx, 'czasAudyt', parseInt(e.target.value) || 0)}
                                            className="w-full px-3 py-1.5 text-sm rounded border border-blue-200 focus:outline-none focus:border-blue-500"
                                        />
                                    </div>
                                </div>
                                {czesc.iloscAudyt > 0 && czesc.czasAudyt > 0 && (
                                    <div className="text-[10px] text-blue-600 font-medium flex items-center gap-1 mt-1">
                                        <Clock className="w-3 h-3" />
                                        {czesc.iloscAudyt * czesc.czasAudyt} min ({Math.floor((czesc.iloscAudyt * czesc.czasAudyt) / 60)}h {(czesc.iloscAudyt * czesc.czasAudyt) % 60}m)
                                    </div>
                                )}
                            </div>
                            
                            {/* Wiersz 3: Przyczepność */}
                            <div className="bg-orange-50 p-2 rounded border border-orange-100">
                                <label className="text-[10px] text-orange-700 uppercase font-bold mb-1 block">Przyczepność</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <input
                                            type="number"
                                            placeholder="Ilość szt."
                                            title="Ilość sztuk (Przyczepność)"
                                            min="0"
                                            value={czesc.iloscPrzyczepnosc || ''}
                                            onChange={(e) => handlePartChange(idx, 'iloscPrzyczepnosc', parseInt(e.target.value) || 0)}
                                            className="w-full px-3 py-1.5 text-sm rounded border border-orange-200 focus:outline-none focus:border-orange-500"
                                        />
                                    </div>
                                    <div>
                                        <input
                                            type="number"
                                            placeholder="min/szt"
                                            title="Minuty na sztukę (Przyczepność)"
                                            min="0"
                                            value={czesc.czasPrzyczepnosc || ''}
                                            onChange={(e) => handlePartChange(idx, 'czasPrzyczepnosc', parseInt(e.target.value) || 0)}
                                            className="w-full px-3 py-1.5 text-sm rounded border border-orange-200 focus:outline-none focus:border-orange-500"
                                        />
                                    </div>
                                </div>
                                {czesc.iloscPrzyczepnosc > 0 && czesc.czasPrzyczepnosc > 0 && (
                                    <div className="text-[10px] text-orange-600 font-medium flex items-center gap-1 mt-1">
                                        <Clock className="w-3 h-3" />
                                        {czesc.iloscPrzyczepnosc * czesc.czasPrzyczepnosc} min ({Math.floor((czesc.iloscPrzyczepnosc * czesc.czasPrzyczepnosc) / 60)}h {(czesc.iloscPrzyczepnosc * czesc.czasPrzyczepnosc) % 60}m)
                                    </div>
                                )}
                            </div>
                            
                            {/* Wiersz 4: Zdjęcie i Załączniki */}
                            <div className="flex flex-wrap items-start gap-3 pt-2 border-t border-gray-200">
                                {/* Zdjęcie główne */}
                                <div>
                                    <label className="text-[10px] text-gray-500 uppercase font-medium block mb-1">Zdjęcie główne</label>
                                    {czesc.zdjecie ? (
                                        <div className="relative group">
                                            <img 
                                                src={czesc.zdjecie} 
                                                alt="Preview" 
                                                className="h-16 w-16 object-cover rounded border border-gray-300"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveImage(idx)}
                                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity transform hover:scale-110"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ) : (
                                        <label className="cursor-pointer flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded transition-colors border border-blue-200">
                                            <Upload className="w-3 h-3" />
                                            Dodaj
                                            <input 
                                                type="file" 
                                                accept="image/*" 
                                                onChange={(e) => handleImageUpload(idx, e)}
                                                className="hidden" 
                                            />
                                        </label>
                                    )}
                                </div>
                                
                                {/* Załączniki */}
                                <div className="flex-1">
                                    <label className="text-[10px] text-gray-500 uppercase font-medium block mb-1">Załączniki</label>
                                    <div className="flex flex-wrap gap-2">
                                        {(czesc.zalaczniki || []).map(z => (
                                            <div key={z.id} className="relative group flex items-center gap-1 bg-gray-100 px-2 py-1 rounded text-xs border border-gray-200">
                                                <FileText className="w-3 h-3 text-gray-500" />
                                                <span className="max-w-[100px] truncate" title={z.nazwa}>{z.nazwa}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveAttachment(idx, z.id)}
                                                    className="ml-1 text-gray-400 hover:text-red-500"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                        <label className="cursor-pointer flex items-center gap-1 text-xs text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded transition-colors border border-gray-200">
                                            <Paperclip className="w-3 h-3" />
                                            Dodaj
                                            <input 
                                                type="file" 
                                                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                                                onChange={(e) => handleAttachmentUpload(idx, e)}
                                                className="hidden" 
                                            />
                                        </label>
                                    </div>
                                    <span className="text-[10px] text-gray-400 mt-1 block">PDF, DOC, XLS, obrazy (max 5MB)</span>
                                </div>
                                
                                {/* Usuń część */}
                                {noweCzesci.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => handleRemovePartField(idx)}
                                        className="text-gray-400 hover:text-red-500 p-2 self-start"
                                        title="Usuń część"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200 flex gap-3">
                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-lg font-bold transition-all flex justify-center items-center gap-2"
                  >
                    <X className="w-5 h-5" /> Anuluj
                  </button>
                )}
                <button
                    type="submit"
                    className={`flex-1 ${editingId ? 'bg-orange-600 hover:bg-orange-700' : 'bg-slate-900 hover:bg-slate-800'} text-white py-3 rounded-lg font-bold transition-all shadow-lg hover:shadow-xl flex justify-center items-center gap-2`}
                >
                    {editingId ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                    {editingId ? 'Zapisz Zmiany' : 'Utwórz Projekt'}
                </button>
              </div>
            </form>
          </div>

          {/* Lista Projektów */}
          <div>
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              Istniejące Projekty ({projekty.length})
            </h3>

            {projekty.length === 0 ? (
                <div className="text-center py-10 bg-white border border-dashed border-gray-300 rounded-lg text-gray-500">
                    Brak projektów. Dodaj pierwszy powyżej.
                </div>
            ) : (
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
                    <table className="w-full text-left text-sm text-gray-600">
                        <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-500">
                            <tr>
                                <th className="px-6 py-3">Nazwa / Klient</th> 
                                <th className="px-6 py-3">Status</th>
                                <th className="px-6 py-3">Części</th>
                                <th className="px-6 py-3 text-right">Akcje</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {projekty.map((p) => (
                                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-gray-900">{p.nazwa}</div>
                                        <div className="text-xs text-gray-500">{p.klient}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium border
                                            ${p.status === 'planowany' ? 'bg-blue-50 text-blue-700 border-blue-200' : ''}
                                            ${p.status === 'w_trakcie' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : ''}
                                            ${p.status === 'zakonczony' ? 'bg-green-50 text-green-700 border-green-200' : ''}
                                        `}>
                                            {p.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {p.czesci.length > 0 ? (
                                            <div className="space-y-2">
                                                {p.czesci.map(c => (
                                                    <div key={c.id} className="text-xs">
                                                        <div className="flex items-center gap-2">
                                                            {c.zdjecie ? (
                                                                <img src={c.zdjecie} alt="" className="w-8 h-8 rounded object-cover border border-gray-200" />
                                                            ) : (
                                                                <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-400">
                                                                    <ImageIcon className="w-4 h-4" />
                                                                </div>
                                                            )}
                                                            <div>
                                                                <span className="font-medium">{c.nazwa}</span>
                                                                {c.sapNumer && <span className="text-gray-400 ml-1">({c.sapNumer})</span>}
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-2 mt-1 ml-10">
                                                            {(c.iloscAudyt > 0 || c.czasAudyt > 0) && (
                                                                <span className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[10px]">
                                                                    A: {c.iloscAudyt}szt × {c.czasAudyt}min
                                                                </span>
                                                            )}
                                                            {(c.iloscPrzyczepnosc > 0 || c.czasPrzyczepnosc > 0) && (
                                                                <span className="text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded text-[10px]">
                                                                    P: {c.iloscPrzyczepnosc}szt × {c.czasPrzyczepnosc}min
                                                                </span>
                                                            )}
                                                            {(c.zalaczniki?.length || 0) > 0 && (
                                                                <span className="text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded text-[10px]">
                                                                    <Paperclip className="w-2 h-2 inline mr-0.5" />{c.zalaczniki?.length}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-gray-400 italic">Brak części</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right flex items-center justify-end gap-2">
                                        <button 
                                            onClick={() => handleEditClick(p)}
                                            className="text-blue-500 hover:text-blue-700 p-2 hover:bg-blue-50 rounded transition-colors"
                                            title="Edytuj projekt"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button 
                                            onClick={() => usunProjekt(p.id)}
                                            className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded transition-colors"
                                            title="Usuń projekt"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
