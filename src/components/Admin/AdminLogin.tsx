import { useRef, useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Loader2 } from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';
import { WEDDING_CONFIG } from '../../config/weddingConfig';
import { scrollToFirstError, validateEmail } from '../../utils/formValidation';
import { OliveSprigMark } from '../GreekOrnament';

export default function AdminLogin() {
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const errors: Record<string, string> = {};
    const emailErr = validateEmail(email, true);
    if (emailErr) errors.email = emailErr;
    if (!password.trim()) {
      errors.password = 'Inserisci la password.';
    } else if (password.length < 6) {
      errors.password = 'La password deve avere almeno 6 caratteri.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      scrollToFirstError(formRef.current);
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError('Credenziali non corrette. Verifica email e password e riprova.');
      scrollToFirstError(formRef.current?.parentElement || document);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setError('Accesso con Google non completato. Riprova o usa email e password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#10324E] text-[#1F1B14] flex flex-col justify-center items-center px-6 py-12">
      <div className="w-full max-w-md bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-[#194B73] text-center px-8 py-7 border-b-2 border-[#C48F1A]">
          <OliveSprigMark className="w-14 h-5 text-[#F3D27A] mx-auto mb-3" />
          <p className="font-classical text-[11px] font-semibold tracking-[0.22em] uppercase text-[#F3D27A]">
            Area Riservata
          </p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl text-white">
            Dashboard Sposi
          </h1>
          <p className="mt-1.5 text-xs text-[#F8F2E4]/90">
            {WEDDING_CONFIG.titoloCoppia} · {WEDDING_CONFIG.dataTesto}
          </p>
        </div>

        <div className="p-8 sm:p-9">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#F9EBE8] border border-[#9E2118] text-[#9E2118] text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form ref={formRef} onSubmit={handleEmailLogin} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#10324E] mb-1.5"
              >
                Email *
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                className={`w-full px-3.5 py-2.5 rounded-2xl bg-white border text-sm focus:outline-none ${
                  fieldErrors.email
                    ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                    : 'border-[#CDB88E] focus:border-[#194B73]'
                }`}
              />
              {fieldErrors.email && (
                <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#10324E] mb-1.5"
              >
                Password *
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                className={`w-full px-3.5 py-2.5 rounded-2xl bg-white border text-sm focus:outline-none ${
                  fieldErrors.password
                    ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                    : 'border-[#CDB88E] focus:border-[#194B73]'
                }`}
              />
              {fieldErrors.password && (
                <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#2E4420] hover:bg-[#213217] disabled:opacity-70 text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{loading ? 'Accesso in corso...' : 'Accedi'}</span>
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-[#4E4536]">
            <div className="flex-1 h-px bg-[#CDB88E]" />
            <span>oppure</span>
            <div className="flex-1 h-px bg-[#CDB88E]" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#C48F1A] hover:bg-[#F3D27A] disabled:opacity-70 text-[#10324E] text-sm font-bold transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? 'Attendi...' : 'Continua con Google'}</span>
          </button>

          <div className="mt-7 pt-5 border-t border-[#CDB88E] text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#194B73] hover:text-[#10324E] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Torna al sito del matrimonio</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
