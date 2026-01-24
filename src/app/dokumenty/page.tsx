'use client';

import { AppLayout } from '@/components/AppLayout';
import { DocumentManager } from '@/components/projects/DocumentManager';

export default function DokumentyPage() {
  return (
    <AppLayout title="Dokumenty">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Wszystkie Dokumenty</h1>
          <p className="text-gray-500 mt-1">
            Zarządzaj dokumentami projektów - przeglądaj, wyszukuj, analizuj
          </p>
        </div>

        {/* Nowy komponent z wszystkimi funkcjami */}
        <DocumentManager />
      </div>
    </AppLayout>
  );
}
