'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store-db';
import { Projekt } from '@/types';
import { AppLayout } from '@/components/AppLayout';
import {
  FolderOpen,
  Plus,
  Search,
  ChevronRight,
  Building2,
} from 'lucide-react';
import { ProjectDetails } from '@/components/projects';

export default function ProjektyPage() {
  const { projekty, isLoading, isInitialized, initialize } = useStore();
  const [selectedProject, setSelectedProject] = useState<Projekt | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);

  useEffect(() => {
    if (!isInitialized) {
      initialize();
    }
  }, [isInitialized, initialize]);

  // Filtrowanie projektów
  const filteredProjects = projekty.filter((p) => {
    const matchesSearch =
      p.nazwa.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.klient.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'planowany':
        return 'Planowany';
      case 'w_trakcie':
        return 'W trakcie';
      case 'zakonczony':
        return 'Zakończony';
      case 'postoj':
        return 'Postój';
      default:
        return status;
    }
  };

  if (isLoading && !isInitialized) {
    return (
      <AppLayout title="Projekty">
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Ładowanie projektów...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Projekty">
      <div className="h-full flex flex-col">
        {/* Toolbar */}
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Szukaj projektów..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="all">Wszystkie statusy</option>
              <option value="planowany">Planowane</option>
              <option value="w_trakcie">W trakcie</option>
              <option value="zakonczony">Zakończone</option>
              <option value="postoj">Postój</option>
            </select>
            <button
              onClick={() => setShowNewProjectModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              <Plus className="w-4 h-4" />
              Nowy projekt
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Project List */}
          <div className="w-80 border-r border-gray-200 bg-white overflow-y-auto flex-shrink-0">
            <div className="p-3 border-b border-gray-100 bg-gray-50">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {filteredProjects.length} projektów
              </span>
            </div>
            {filteredProjects.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <FolderOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Brak projektów</p>
                {searchQuery && (
                  <p className="text-sm mt-1">Spróbuj zmienić kryteria wyszukiwania</p>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredProjects.map((projekt) => (
                  <button
                    key={projekt.id}
                    onClick={() => setSelectedProject(projekt)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedProject?.id === projekt.id ? 'bg-blue-50 border-r-2 border-blue-600' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">
                          {projekt.nazwa}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <Building2 className="w-3 h-3 text-gray-400" />
                          <span className="text-sm text-gray-500 truncate">
                            {projekt.klient}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <span
                            className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(
                              projekt.status
                            )}`}
                          >
                            {getStatusLabel(projekt.status)}
                          </span>
                          {projekt.czesci && projekt.czesci.length > 0 && (
                            <span className="text-xs text-gray-400">
                              {projekt.czesci.length} części
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Project Details */}
          <div className="flex-1 overflow-y-auto bg-gray-50">
            {selectedProject ? (
              <ProjectDetails
                projekt={selectedProject}
                onUpdate={(updated: Projekt) => setSelectedProject(updated)}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <FolderOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg">Wybierz projekt z listy</p>
                  <p className="text-sm mt-1">
                    lub utwórz nowy klikając przycisk "Nowy projekt"
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
