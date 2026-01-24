'use client';

import { useState } from 'react';
import { Projekt, CzescProjektu } from '@/types';
import {
  Plus,
  Edit2,
  Trash2,
  Image as ImageIcon,
  Box,
  Save,
  X,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useStore } from '@/lib/store-db';
import { DocumentManager } from './DocumentManager';

interface PartsManagerProps {
  projekt: Projekt;
  onUpdate: (projekt: Projekt) => void;
}

export function PartsManager({ projekt, onUpdate }: PartsManagerProps) {
  const [expandedPart, setExpandedPart] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPart, setEditingPart] = useState<string | null>(null);
  const [newPart, setNewPart] = useState({
    nazwa: '',
    sapNumer: '',
    iloscAudyt: 0,
    czasAudyt: 0,
    iloscPrzyczepnosc: 0,
    czasPrzyczepnosc: 0,
  });

  const handleAddPart = async () => {
    try {
      const res = await fetch(`/api/projekty/${projekt.id}/czesci`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPart),
      });
      const addedPart = await res.json();
      
      onUpdate({
        ...projekt,
        czesci: [...(projekt.czesci || []), addedPart],
      });
      
      setNewPart({
        nazwa: '',
        sapNumer: '',
        iloscAudyt: 0,
        czasAudyt: 0,
        iloscPrzyczepnosc: 0,
        czasPrzyczepnosc: 0,
      });
      setShowAddForm(false);
    } catch (error) {
      console.error('Błąd dodawania części:', error);
    }
  };

  const handleDeletePart = async (czescId: string) => {
    if (!confirm('Czy na pewno chcesz usunąć tę część?')) return;

    try {
      await fetch(`/api/projekty/${projekt.id}/czesci?czescId=${czescId}`, {
        method: 'DELETE',
      });
      
      onUpdate({
        ...projekt,
        czesci: projekt.czesci?.filter((c) => c.id !== czescId) || [],
      });
    } catch (error) {
      console.error('Błąd usuwania części:', error);
    }
  };

  const handleUpdatePart = async (czescId: string, data: Partial<CzescProjektu>) => {
    try {
      const res = await fetch(`/api/projekty/${projekt.id}/czesci?czescId=${czescId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const updatedPart = await res.json();
      
      onUpdate({
        ...projekt,
        czesci: projekt.czesci?.map((c) => (c.id === czescId ? { ...c, ...updatedPart } : c)) || [],
      });
      setEditingPart(null);
    } catch (error) {
      console.error('Błąd aktualizacji części:', error);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          Części projektu ({projekt.czesci?.length || 0})
        </h3>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Dodaj część
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium mb-4">Nowa część</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nazwa
              </label>
              <input
                type="text"
                value={newPart.nazwa}
                onChange={(e) => setNewPart({ ...newPart, nazwa: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Nazwa części"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Numer SAP
              </label>
              <input
                type="text"
                value={newPart.sapNumer}
                onChange={(e) => setNewPart({ ...newPart, sapNumer: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="SAP123456"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ilość audytów
              </label>
              <input
                type="number"
                value={newPart.iloscAudyt}
                onChange={(e) => setNewPart({ ...newPart, iloscAudyt: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Czas audytu (min/szt)
              </label>
              <input
                type="number"
                value={newPart.czasAudyt}
                onChange={(e) => setNewPart({ ...newPart, czasAudyt: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ilość przyczepności
              </label>
              <input
                type="number"
                value={newPart.iloscPrzyczepnosc}
                onChange={(e) => setNewPart({ ...newPart, iloscPrzyczepnosc: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Czas przyczepności (min/szt)
              </label>
              <input
                type="number"
                value={newPart.czasPrzyczepnosc}
                onChange={(e) => setNewPart({ ...newPart, czasPrzyczepnosc: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Anuluj
            </button>
            <button
              onClick={handleAddPart}
              disabled={!newPart.nazwa}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              Dodaj
            </button>
          </div>
        </div>
      )}

      {/* Parts List */}
      {!projekt.czesci || projekt.czesci.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Box className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Brak części w projekcie</p>
          <p className="text-sm">Dodaj pierwszą część klikając przycisk powyżej</p>
        </div>
      ) : (
        <div className="space-y-3">
          {projekt.czesci.map((czesc) => (
            <div
              key={czesc.id}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden"
            >
              {/* Part Header */}
              <div
                className="flex items-center gap-4 p-4 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpandedPart(expandedPart === czesc.id ? null : czesc.id)}
              >
                {czesc.zdjecie ? (
                  <img
                    src={czesc.zdjecie}
                    alt={czesc.nazwa}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                    <ImageIcon className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900">{czesc.nazwa}</h4>
                  {czesc.sapNumer && (
                    <p className="text-sm text-gray-500">SAP: {czesc.sapNumer}</p>
                  )}
                  <div className="flex gap-4 mt-1 text-sm text-gray-500">
                    <span>Audyty: {czesc.iloscAudyt || 0}</span>
                    <span>Przyczepność: {czesc.iloscPrzyczepnosc || 0}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingPart(czesc.id);
                    }}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePart(czesc.id);
                    }}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {expandedPart === czesc.id ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>
              </div>

              {/* Expanded Content */}
              {expandedPart === czesc.id && (
                <div className="border-t border-gray-200 p-4 bg-gray-50">
                  <div className="mb-4">
                    <h5 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Dokumenty części
                    </h5>
                    <DocumentManager czescId={czesc.id} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editingPart && (
        <EditPartModal
          czesc={projekt.czesci?.find((c) => c.id === editingPart)!}
          onSave={(data) => handleUpdatePart(editingPart, data)}
          onClose={() => setEditingPart(null)}
        />
      )}
    </div>
  );
}

// Edit Part Modal
function EditPartModal({
  czesc,
  onSave,
  onClose,
}: {
  czesc: CzescProjektu;
  onSave: (data: Partial<CzescProjektu>) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    nazwa: czesc.nazwa,
    sapNumer: czesc.sapNumer || '',
    iloscAudyt: czesc.iloscAudyt || 0,
    czasAudyt: czesc.czasAudyt || 0,
    iloscPrzyczepnosc: czesc.iloscPrzyczepnosc || 0,
    czasPrzyczepnosc: czesc.czasPrzyczepnosc || 0,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-medium">Edytuj część</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nazwa
              </label>
              <input
                type="text"
                value={form.nazwa}
                onChange={(e) => setForm({ ...form, nazwa: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Numer SAP
              </label>
              <input
                type="text"
                value={form.sapNumer}
                onChange={(e) => setForm({ ...form, sapNumer: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ilość audytów
              </label>
              <input
                type="number"
                value={form.iloscAudyt}
                onChange={(e) => setForm({ ...form, iloscAudyt: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Czas audytu (min/szt)
              </label>
              <input
                type="number"
                value={form.czasAudyt}
                onChange={(e) => setForm({ ...form, czasAudyt: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ilość przyczepności
              </label>
              <input
                type="number"
                value={form.iloscPrzyczepnosc}
                onChange={(e) => setForm({ ...form, iloscPrzyczepnosc: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Czas przyczepności (min/szt)
              </label>
              <input
                type="number"
                value={form.czasPrzyczepnosc}
                onChange={(e) => setForm({ ...form, czasPrzyczepnosc: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                min={0}
              />
            </div>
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
            onClick={() => onSave(form)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Zapisz
          </button>
        </div>
      </div>
    </div>
  );
}
