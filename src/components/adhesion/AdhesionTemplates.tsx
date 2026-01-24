'use client';

import { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  ChevronDown,
  ChevronRight,
  Settings,
  Layers,
  Target
} from 'lucide-react';

interface PunktPomiarowy {
  id?: string;
  nazwa: string;
  opis?: string;
  kolejnosc: number;
  pozycjaX?: number;
  pozycjaY?: number;
}

interface Szablon {
  id: string;
  nazwa: string;
  sapNumer: string | null;
  material: string;
  strona: string | null;
  tolerancjaGraniczna: number;
  tolerancjaOstrzegawcza: number;
  jednostka: string;
  opis: string | null;
  zdjecie: string | null;
  aktywny: boolean;
  projektId: string | null;
  punktyPomiarowe: PunktPomiarowy[];
  _count?: {
    testyPrzyczepnosci: number;
  };
}

const MATERIALY = [
  { value: 'skora', label: 'Skóra' },
  { value: 'folia', label: 'Folia' },
  { value: 'tkanina', label: 'Tkanina' },
  { value: 'plastik', label: 'Plastik' },
  { value: 'metal', label: 'Metal' },
  { value: 'guma', label: 'Guma' },
  { value: 'kompozyt', label: 'Kompozyt' },
  { value: 'inne', label: 'Inne' }
];

const STRONY = [
  { value: null, label: 'Nie dotyczy' },
  { value: 'lewa', label: 'Lewa' },
  { value: 'prawa', label: 'Prawa' },
  { value: 'srodek', label: 'Środek' },
  { value: 'gora', label: 'Góra' },
  { value: 'dol', label: 'Dół' }
];

export function AdhesionTemplates() {
  const [szablony, setSzablony] = useState<Szablon[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState({
    nazwa: '',
    sapNumer: '',
    material: 'inne',
    strona: null as string | null,
    tolerancjaGraniczna: 5,
    tolerancjaOstrzegawcza: 7,
    jednostka: 'N',
    opis: '',
    punktyPomiarowe: [{ nazwa: 'P1', opis: '', kolejnosc: 0 }] as PunktPomiarowy[]
  });

  useEffect(() => {
    fetchSzablony();
  }, []);

  const fetchSzablony = async () => {
    try {
      const res = await fetch('/api/przyczepnosc/szablony');
      if (res.ok) {
        const data = await res.json();
        setSzablony(data);
      }
    } catch (err) {
      console.error('Błąd:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingId 
        ? `/api/przyczepnosc/szablony/${editingId}`
        : '/api/przyczepnosc/szablony';
      
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        await fetchSzablony();
        resetForm();
      }
    } catch (err) {
      console.error('Błąd:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć ten szablon?')) return;
    
    try {
      const res = await fetch(`/api/przyczepnosc/szablony/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchSzablony();
      }
    } catch (err) {
      console.error('Błąd:', err);
    }
  };

  const handleEdit = (szablon: Szablon) => {
    setFormData({
      nazwa: szablon.nazwa,
      sapNumer: szablon.sapNumer || '',
      material: szablon.material,
      strona: szablon.strona,
      tolerancjaGraniczna: szablon.tolerancjaGraniczna,
      tolerancjaOstrzegawcza: szablon.tolerancjaOstrzegawcza,
      jednostka: szablon.jednostka,
      opis: szablon.opis || '',
      punktyPomiarowe: szablon.punktyPomiarowe.length > 0 
        ? szablon.punktyPomiarowe 
        : [{ nazwa: 'P1', opis: '', kolejnosc: 0 }]
    });
    setEditingId(szablon.id);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      nazwa: '',
      sapNumer: '',
      material: 'inne',
      strona: null,
      tolerancjaGraniczna: 5,
      tolerancjaOstrzegawcza: 7,
      jednostka: 'N',
      opis: '',
      punktyPomiarowe: [{ nazwa: 'P1', opis: '', kolejnosc: 0 }]
    });
    setEditingId(null);
    setShowForm(false);
  };

  const addPunkt = () => {
    setFormData(prev => ({
      ...prev,
      punktyPomiarowe: [
        ...prev.punktyPomiarowe,
        { 
          nazwa: `P${prev.punktyPomiarowe.length + 1}`, 
          opis: '', 
          kolejnosc: prev.punktyPomiarowe.length 
        }
      ]
    }));
  };

  const removePunkt = (index: number) => {
    if (formData.punktyPomiarowe.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      punktyPomiarowe: prev.punktyPomiarowe.filter((_, i) => i !== index)
    }));
  };

  const updatePunkt = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      punktyPomiarowe: prev.punktyPomiarowe.map((p, i) => 
        i === index ? { ...p, [field]: value } : p
      )
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Szablony Części</h2>
          <p className="text-sm text-gray-500 mt-1">
            Definiuj części z punktami pomiarowymi i tolerancjami
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nowy szablon
        </button>
      </div>

      {/* Formularz */}
      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">
              {editingId ? 'Edytuj szablon' : 'Nowy szablon części'}
            </h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Podstawowe dane */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nazwa części *
                </label>
                <input
                  type="text"
                  value={formData.nazwa}
                  onChange={(e) => setFormData(prev => ({ ...prev, nazwa: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Numer SAP
                </label>
                <input
                  type="text"
                  value={formData.sapNumer}
                  onChange={(e) => setFormData(prev => ({ ...prev, sapNumer: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Materiał
                </label>
                <select
                  value={formData.material}
                  onChange={(e) => setFormData(prev => ({ ...prev, material: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  {MATERIALY.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Strona
                </label>
                <select
                  value={formData.strona || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, strona: e.target.value || null }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  {STRONY.map(s => (
                    <option key={s.value || 'null'} value={s.value || ''}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tolerancja graniczna (min) *
                </label>
                <div className="flex">
                  <input
                    type="number"
                    step="0.1"
                    value={formData.tolerancjaGraniczna}
                    onChange={(e) => setFormData(prev => ({ ...prev, tolerancjaGraniczna: parseFloat(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    required
                  />
                  <span className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-300 rounded-r-lg text-gray-500">
                    {formData.jednostka}
                  </span>
                </div>
                <p className="text-xs text-red-500 mt-1">Poniżej = NOK</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tolerancja ostrzegawcza *
                </label>
                <div className="flex">
                  <input
                    type="number"
                    step="0.1"
                    value={formData.tolerancjaOstrzegawcza}
                    onChange={(e) => setFormData(prev => ({ ...prev, tolerancjaOstrzegawcza: parseFloat(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    required
                  />
                  <span className="px-3 py-2 bg-gray-100 border border-l-0 border-gray-300 rounded-r-lg text-gray-500">
                    {formData.jednostka}
                  </span>
                </div>
                <p className="text-xs text-yellow-600 mt-1">Poniżej = Ostrzeżenie</p>
              </div>
            </div>

            {/* Opis */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Opis / Notatki
              </label>
              <textarea
                value={formData.opis}
                onChange={(e) => setFormData(prev => ({ ...prev, opis: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* Punkty pomiarowe */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Punkty pomiarowe ({formData.punktyPomiarowe.length})
                </label>
                <button
                  type="button"
                  onClick={addPunkt}
                  className="flex items-center gap-1 px-3 py-1 text-sm text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Dodaj punkt
                </button>
              </div>
              
              <div className="space-y-2">
                {formData.punktyPomiarowe.map((punkt, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-8 h-8 flex items-center justify-center bg-purple-100 text-purple-600 rounded-full text-sm font-medium">
                      {index + 1}
                    </div>
                    <input
                      type="text"
                      value={punkt.nazwa}
                      onChange={(e) => updatePunkt(index, 'nazwa', e.target.value)}
                      placeholder="Nazwa punktu"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <input
                      type="text"
                      value={punkt.opis || ''}
                      onChange={(e) => updatePunkt(index, 'opis', e.target.value)}
                      placeholder="Opis (opcjonalnie)"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => removePunkt(index)}
                      disabled={formData.punktyPomiarowe.length <= 1}
                      className="p-2 text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Przyciski */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Anuluj
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Save className="w-4 h-4" />
                {editingId ? 'Zapisz zmiany' : 'Utwórz szablon'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista szablonów */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {szablony.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Brak szablonów części</p>
            <p className="text-sm mt-2">Utwórz pierwszy szablon, aby rozpocząć</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {szablony.map(szablon => (
              <div key={szablon.id} className="hover:bg-gray-50">
                {/* Nagłówek */}
                <div 
                  className="flex items-center justify-between p-4 cursor-pointer"
                  onClick={() => setExpandedId(expandedId === szablon.id ? null : szablon.id)}
                >
                  <div className="flex items-center gap-4">
                    <button className="text-gray-400">
                      {expandedId === szablon.id ? (
                        <ChevronDown className="w-5 h-5" />
                      ) : (
                        <ChevronRight className="w-5 h-5" />
                      )}
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-gray-900">{szablon.nazwa}</h4>
                        {szablon.sapNumer && (
                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                            {szablon.sapNumer}
                          </span>
                        )}
                        {!szablon.aktywny && (
                          <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded">
                            Nieaktywny
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                        <span className="capitalize">{szablon.material}</span>
                        {szablon.strona && <span>• {szablon.strona}</span>}
                        <span>• {szablon.punktyPomiarowe.length} punktów</span>
                        {szablon._count && (
                          <span>• {szablon._count.testyPrzyczepnosci} testów</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Tolerancje */}
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-red-500">≥{szablon.tolerancjaGraniczna}</span>
                      <span className="text-yellow-500">≥{szablon.tolerancjaOstrzegawcza}</span>
                      <span className="text-gray-400">{szablon.jednostka}</span>
                    </div>

                    {/* Akcje */}
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleEdit(szablon)}
                        className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        title="Edytuj"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(szablon.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Usuń"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Rozwinięte szczegóły */}
                {expandedId === szablon.id && (
                  <div className="px-4 pb-4 pl-14">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h5 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                        <Target className="w-4 h-4" />
                        Punkty pomiarowe
                      </h5>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {szablon.punktyPomiarowe.map((punkt, idx) => (
                          <div 
                            key={punkt.id || idx}
                            className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-gray-200"
                          >
                            <div className="w-6 h-6 flex items-center justify-center bg-purple-100 text-purple-600 rounded-full text-xs font-medium">
                              {idx + 1}
                            </div>
                            <div>
                              <div className="text-sm font-medium">{punkt.nazwa}</div>
                              {punkt.opis && (
                                <div className="text-xs text-gray-500">{punkt.opis}</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Info o tolerancjach */}
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-center gap-6 text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                            <span>OK: ≥ {szablon.tolerancjaOstrzegawcza} {szablon.jednostka}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                            <span>Ostrzeżenie: {szablon.tolerancjaGraniczna} - {szablon.tolerancjaOstrzegawcza} {szablon.jednostka}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                            <span>NOK: &lt; {szablon.tolerancjaGraniczna} {szablon.jednostka}</span>
                          </div>
                        </div>
                      </div>

                      {szablon.opis && (
                        <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600">
                          {szablon.opis}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
