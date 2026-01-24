'use client';

import { useSearchParams } from 'next/navigation';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

function ErrorContent() {
  const searchParams = useSearchParams();
  const message = searchParams.get('message') || 'Wystąpił nieoczekiwany błąd';
  const error = searchParams.get('error');

  const getErrorMessage = () => {
    if (message) return message;
    
    switch (error) {
      case 'Configuration':
        return 'Błąd konfiguracji serwera';
      case 'AccessDenied':
        return 'Brak dostępu';
      case 'Verification':
        return 'Link weryfikacyjny wygasł lub jest nieprawidłowy';
      default:
        return 'Wystąpił nieoczekiwany błąd podczas logowania';
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full mb-4">
        <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
      </div>
      
      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
        Błąd autentykacji
      </h2>
      
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        {getErrorMessage()}
      </p>

      <Link
        href="/auth/logowanie"
        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Wróć do logowania
      </Link>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <div className="max-w-md w-full">
        <Suspense fallback={<div className="text-center">Ładowanie...</div>}>
          <ErrorContent />
        </Suspense>
      </div>
    </div>
  );
}
