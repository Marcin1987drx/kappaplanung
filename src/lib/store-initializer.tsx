'use client';

import { useEffect, useState, useCallback } from 'react';
import { useStore } from './store-db';

/**
 * Hook do inicjalizacji store'a z danymi z bazy danych.
 * Nie blokuje renderowania - dane ładują się w tle.
 */
export function useInitializeStore() {
  const initialize = useStore((state) => state.initialize);
  const isInitialized = useStore((state) => state.isInitialized);
  const isLoading = useStore((state) => state.isLoading);
  const error = useStore((state) => state.error);
  const clearError = useStore((state) => state.clearError);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 2; // Zmniejszone z 3

  const retryInitialize = useCallback(async () => {
    clearError();
    setRetryCount(prev => prev + 1);
    await initialize();
  }, [clearError, initialize]);

  useEffect(() => {
    if (!isInitialized && !isLoading && !error) {
      initialize();
    }
  }, [initialize, isInitialized, isLoading, error]);

  return { isInitialized, isLoading, error, retryInitialize, retryCount, maxRetries };
}

/**
 * Provider component - NIE BLOKUJE renderowania!
 * Pokazuje children od razu, dane ładują się w tle.
 */
export function StoreInitializer({ children }: { children: React.ReactNode }) {
  const { isInitialized, isLoading, error, retryInitialize, retryCount, maxRetries } = useInitializeStore();

  // Pokazuj dzieci od razu - nie blokuj na ładowaniu
  return (
    <>
      {/* Małe powiadomienie o ładowaniu w rogu */}
      {isLoading && (
        <div className="fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 z-50">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
          <span className="text-sm">Ładowanie danych...</span>
        </div>
      )}
      
      {/* Błąd - ale nie blokuj */}
      {error && retryCount >= maxRetries && (
        <div className="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-3 rounded-lg shadow-lg z-50 max-w-sm">
          <p className="text-sm font-medium">Błąd ładowania danych</p>
          <p className="text-xs opacity-80 mt-1">{error}</p>
          <button 
            onClick={() => retryInitialize()}
            className="mt-2 text-xs underline hover:no-underline"
          >
            Spróbuj ponownie
          </button>
        </div>
      )}
      
      {children}
    </>
  );
}

