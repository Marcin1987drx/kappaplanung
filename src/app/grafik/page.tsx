'use client';

import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import WeeklySchedule from '@/components/WeeklySchedule';
import { AppLayout } from '@/components/AppLayout';
import { Calendar } from 'lucide-react';

export default function GrafikPage() {
  const { data: session, status } = useSession();

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!session) {
    redirect('/auth/logowanie');
  }

  const czyAdmin = (session.user as any)?.rola === 'admin' || (session.user as any)?.rola === 'manager';

  return (
    <AppLayout title="Mój Grafik">
      <div className="h-[calc(100vh-64px)] flex flex-col">
        {/* Nagłówek strony */}
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <Calendar className="w-7 h-7 text-blue-600" />
                Mój Grafik Tygodniowy
              </h1>
              <p className="text-gray-500 mt-1">
                Planuj swoje checklisty i audyty na każdy dzień tygodnia
              </p>
            </div>
          </div>
        </div>

        {/* Grafik */}
        <div className="flex-1 overflow-hidden">
          <WeeklySchedule 
            uzytkownikId={(session.user as any)?.id} 
            czyAdmin={czyAdmin}
          />
        </div>
      </div>
    </AppLayout>
  );
}
