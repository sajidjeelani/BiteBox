import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getApiErrorMessage } from '../services/api';

export default function LoginPage({ location }) {
  const { login, register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  const refFromUrl = searchParams.get('ref') || '';
  const storedRef = (() => {
    try {
      return localStorage.getItem('bitebox_referral_code') || '';
    } catch {
      return '';
    }
  })();

  const [mode, setMode] = useState(
    searchParams.get('mode') === 'register' || refFromUrl ? 'register' : 'login'
  );
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    referral_code: (refFromUrl || storedRef).toUpperCase(),
    password: '',
    password_confirmation: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register({
          name: form.name,
          email: form.email,
          phone: form.phone || null,
          referral_code: form.referral_code?.trim().toUpperCase() || null,
          city_id: location.selectedCity?.id || null,
          password: form.password,
          password_confirmation: form.password_confirmation,
        });
        try {
          localStorage.removeItem('bitebox_referral_code');
          localStorage.removeItem('bitebox_referral_type');
        } catch {}
      }
      navigate(redirect);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCustomer = () => {
    setMode('login');
    setForm({
      ...form,
      email: 'customer@bitebox.pk',
      password: 'Password123!',
    });
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-10">
      <div className="w-full rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-sm">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? t('login_welcome') : t('create_account_title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t('login_subtitle')}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`rounded-lg py-2 transition ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            {t('sign_in')}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`rounded-lg py-2 transition ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            {t('register')}
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <input
                type="text"
                required
                placeholder={t('full_name')}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-orange-500"
              />
              <input
                type="text"
                placeholder={t('phone_optional')}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-orange-500"
              />
            </>
          )}

          <input
            type="email"
            required
            placeholder={t('email')}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-orange-500"
          />

          <input
            type="password"
            required
            minLength={8}
            placeholder={t('password')}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-orange-500"
          />

          {mode === 'register' && (
            <>
              <input
                type="password"
                required
                minLength={8}
                placeholder={t('confirm_password')}
                value={form.password_confirmation}
                onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-orange-500"
              />
              <input
                type="text"
                placeholder="Referral Code (optional)"
                value={form.referral_code}
                onChange={(e) => setForm({ ...form, referral_code: e.target.value.toUpperCase() })}
                className="w-full rounded-xl border border-dashed border-orange-300 bg-orange-50/40 px-4 py-2.5 font-mono text-sm uppercase outline-none focus:border-orange-500"
              />
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:bg-slate-300"
          >
            {submitting ? t('please_wait') : mode === 'login' ? t('sign_in') : t('create_account_btn')}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-5 rounded-xl bg-orange-50 p-3 text-center">
            <p className="text-xs text-slate-600">
              {t('demo_customer')} <strong>customer@bitebox.pk</strong> / <strong>Password123!</strong>
            </p>
            <button
              type="button"
              onClick={fillDemoCustomer}
              className="mt-1.5 text-xs font-bold text-orange-600 hover:underline"
            >
              {t('autofill_demo')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
