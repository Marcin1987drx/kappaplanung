'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/AppLayout';
import { 
  Key, Eye, EyeOff, Save, Loader2, AlertCircle, CheckCircle, ArrowLeft
} from 'lucide-react';
import Link from 'next/link';

export default function ZmienHasloPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [formData, setFormData] = useState({
    obecneHaslo: '',
    noweHaslo: '',
    potwierdzHaslo: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    obecne: false,
    nowe: false,
    potwierdz: false,
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (status === 'loading') {
    return (
      <AppLayout title="Zmień hasło">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </AppLayout>
    );
  }

  if (status === 'unauthenticated') {
    router.push('/auth/logowanie');
    return null;
  }

  const validatePassword = (password: string) => {
    const requirements = [
      { test: password.length >= 8, label: 'Co najmniej 8 znaków' },
      { test: /[A-Z]/.test(password), label: 'Wielka litera' },
      { test: /[a-z]/.test(password), label: 'Mała litera' },
      { test: /[0-9]/.test(password), label: 'Cyfra' },
      { test: /[!@#$%^&*]/.test(password), label: 'Znak specjalny (!@#$%^&*)' },
    ];
    return requirements;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (formData.noweHaslo !== formData.potwierdzHaslo) {
      setMessage({ type: 'error', text: 'Hasła nie są identyczne' });
      return;
    }

    const requirements = validatePassword(formData.noweHaslo);
    const allPassed = requirements.every(r => r.test);
    if (!allPassed) {
      setMessage({ type: 'error', text: 'Hasło nie spełnia wymagań bezpieczeństwa' });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/profil/haslo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          obecneHaslo: formData.obecneHaslo,
          noweHaslo: formData.noweHaslo,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Błąd zmiany hasła');
      }

      setMessage({ type: 'success', text: 'Hasło zostało zmienione' });
      setFormData({ obecneHaslo: '', noweHaslo: '', potwierdzHaslo: '' });
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Wystąpił błąd' 
      });
    } finally {
      setLoading(false);
    }
  };

  const passwordRequirements = validatePassword(formData.noweHaslo);

  return (
    <AppLayout title="Zmień hasło">
      <div className="max-w-lg mx-auto">
        <Link 
          href="/profil"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Powrót do profilu
        </Link>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Key className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Zmiana hasła</h2>
              <p className="text-sm text-gray-500">Ustaw nowe hasło do konta</p>
            </div>
          </div>

          {message && (
            <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
              message.type === 'success' 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-red-50 border border-red-200'
            }`}>
              {message.type === 'success' 
                ? <CheckCircle className="w-5 h-5 text-green-600" />
                : <AlertCircle className="w-5 h-5 text-red-600" />
              }
              <span className={message.type === 'success' ? 'text-green-700' : 'text-red-700'}>
                {message.text}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Obecne hasło
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPasswords.obecne ? 'text' : 'password'}
                  value={formData.obecneHaslo}
                  onChange={(e) => setFormData({ ...formData, obecneHaslo: e.target.value })}
                  className="w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, obecne: !showPasswords.obecne })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.obecne ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Nowe hasło
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPasswords.nowe ? 'text' : 'password'}
                  value={formData.noweHaslo}
                  onChange={(e) => setFormData({ ...formData, noweHaslo: e.target.value })}
                  className="w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, nowe: !showPasswords.nowe })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.nowe ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              
              {/* Password requirements */}
              {formData.noweHaslo && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs font-medium text-gray-600 mb-2">Wymagania hasła:</p>
                  <div className="grid grid-cols-2 gap-1">
                    {passwordRequirements.map((req, i) => (
                      <div key={i} className={`flex items-center gap-1.5 text-xs ${req.test ? 'text-green-600' : 'text-gray-400'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${req.test ? 'bg-green-500' : 'bg-gray-300'}`} />
                        {req.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Potwierdź nowe hasło
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPasswords.potwierdz ? 'text' : 'password'}
                  value={formData.potwierdzHaslo}
                  onChange={(e) => setFormData({ ...formData, potwierdzHaslo: e.target.value })}
                  className={`w-full pl-10 pr-12 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    formData.potwierdzHaslo && formData.noweHaslo !== formData.potwierdzHaslo
                      ? 'border-red-300 bg-red-50'
                      : 'border-gray-300'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, potwierdz: !showPasswords.potwierdz })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.potwierdz ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {formData.potwierdzHaslo && formData.noweHaslo !== formData.potwierdzHaslo && (
                <p className="mt-1 text-xs text-red-600">Hasła nie są identyczne</p>
              )}
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium rounded-lg transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Zapisywanie...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Zmień hasło
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
