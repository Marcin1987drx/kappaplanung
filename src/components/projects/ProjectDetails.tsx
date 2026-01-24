'use client';

import { useState } from 'react';
import { Projekt } from '@/types';
import {
  FileText,
  Box,
  Clock,
  Settings,
  Building2,
  Calendar,
  Edit2,
  Trash2,
  Save,
  X,
  Plus,
  Image as ImageIcon,
} from 'lucide-react';
import { useStore } from '@/lib/store-db';
import { DocumentManager } from '@/components/projects/DocumentManager';
import { PartsManager } from '@/components/projects/PartsManager';

interface ProjectDetailsProps {
  projekt: Projekt;
  onUpdate: (projekt: Projekt) => void;
}

type TabType = 'overview' | 'parts' | 'documents' | 'history';

export function ProjectDetails({ projekt, onUpdate }: ProjectDetailsProps) {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    nazwa: projekt.nazwa,
    klient: projekt.klient,
    status: projekt.status,
    uwagi: projekt.uwagi || '',
  });
  const { edytujProjekt, usunProjekt } = useStore();

  const handleSave = async () => {
    await edytujProjekt(projekt.id, editForm);
    onUpdate({ ...projekt, ...editForm });
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (confirm('Czy na pewno chcesz usunąć ten projekt?')) {
      await usunProjekt(projekt.id);
      window.location.reload();
    }
  };

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Przegląd', icon: <FileText className="w-4 h-4" /> },
    { id: 'parts', label: 'Części', icon: <Box className="w-4 h-4" /> },
    { id: 'documents', label: 'Dokumenty', icon: <FileText className="w-4 h-4" /> },
    { id: 'history', label: 'Historia', icon: <Clock className="w-4 h-4" /> },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planowany':
        return 'bg-blue-100 text-blue-700';
      case 'w_trakcie':
        return 'bg-green-100 text-green-700';
      case 'zakonczony':
        return 'bg-gray-100 text-gray-700';
      case 'postoj':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Project Header */}
      <div className="p-6 border-b border-gray-200 bg-white">
        <div className="flex items-start justify-between">
          <div>
            {isEditing ? (
              <input
                type="text"
                value={editForm.nazwa}
                onChange={(e) => setEditForm({ ...editForm, nazwa: e.target.value })}
                className="text-2xl font-bold text-gray-900 border-b-2 border-blue-500 outline-none"
              />
            ) : (
              <h2 className="text-2xl font-bold text-gray-900">{projekt.nazwa}</h2>
            )}
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-2 text-gray-600">
                <Building2 className="w-4 h-4" />
                {isEditing ? (
                  <input
                    type="text"
                    value={editForm.klient}
                    onChange={(e) => setEditForm({ ...editForm, klient: e.target.value })}
                    className="border-b border-gray-300 outline-none focus:border-blue-500"
                  />
                ) : (
                  <span>{projekt.klient}</span>
                )}
              </div>
              {isEditing ? (
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  className="px-2 py-1 border border-gray-300 rounded"
                >
                  <option value="planowany">Planowany</option>
                  <option value="w_trakcie">W trakcie</option>
                  <option value="zakonczony">Zakończony</option>
                  <option value="postoj">Postój</option>
                </select>
              ) : (
                <span className={`px-2 py-1 text-sm font-medium rounded-full ${getStatusColor(projekt.status)}`}>
                  {projekt.status === 'w_trakcie' ? 'W trakcie' : projekt.status}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  <Save className="w-4 h-4" />
                  Zapisz
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="flex items-center gap-2 px-3 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  <X className="w-4 h-4" />
                  Anuluj
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  <Edit2 className="w-4 h-4" />
                  Edytuj
                </button>
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-6 border-b border-gray-200 -mb-px">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="text-sm text-gray-500">Części</div>
                <div className="text-2xl font-bold text-gray-900">
                  {projekt.czesci?.length || 0}
                </div>
              </div>
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="text-sm text-gray-500">Audyty</div>
                <div className="text-2xl font-bold text-gray-900">
                  {projekt.czesci?.reduce((sum, c) => sum + (c.iloscAudyt || 0), 0) || 0}
                </div>
              </div>
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="text-sm text-gray-500">Przyczepność</div>
                <div className="text-2xl font-bold text-gray-900">
                  {projekt.czesci?.reduce((sum, c) => sum + (c.iloscPrzyczepnosc || 0), 0) || 0}
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <h3 className="font-medium text-gray-900 mb-2">Uwagi</h3>
              {isEditing ? (
                <textarea
                  value={editForm.uwagi}
                  onChange={(e) => setEditForm({ ...editForm, uwagi: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg h-32"
                  placeholder="Dodaj uwagi do projektu..."
                />
              ) : (
                <p className="text-gray-600">
                  {projekt.uwagi || 'Brak uwag'}
                </p>
              )}
            </div>

            {/* Parts Preview */}
            {projekt.czesci && projekt.czesci.length > 0 && (
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-gray-900">Części projektu</h3>
                  <button
                    onClick={() => setActiveTab('parts')}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    Zobacz wszystkie →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {projekt.czesci.slice(0, 4).map((czesc) => (
                    <div
                      key={czesc.id}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                    >
                      {czesc.zdjecie ? (
                        <img
                          src={czesc.zdjecie}
                          alt={czesc.nazwa}
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-gray-900">{czesc.nazwa}</div>
                        {czesc.sapNumer && (
                          <div className="text-sm text-gray-500">SAP: {czesc.sapNumer}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'parts' && (
          <PartsManager projekt={projekt} onUpdate={onUpdate} />
        )}

        {activeTab === 'documents' && (
          <DocumentManager projektId={projekt.id} />
        )}

        {activeTab === 'history' && (
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <p className="text-gray-500 text-center">
              Historia zmian projektu (wkrótce)
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
