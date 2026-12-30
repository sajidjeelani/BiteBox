import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../services/api';

export default function ReferralRedirectPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) return;
    api
      .get(`/referrals/resolve/${encodeURIComponent(code)}`)
      .then((res) => {
        const d = res.data?.data;
        if (d?.code) {
          try {
            localStorage.setItem('bitebox_referral_code', d.code);
            localStorage.setItem('bitebox_referral_type', d.type);
          } catch {}
        }
        navigate(d?.redirect_path || `/login?mode=register&ref=${encodeURIComponent(code)}`, { replace: true });
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'This referral link is invalid or currently paused.');
      });
  }, [code, navigate]);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      {error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">Referral Link Unavailable</h1>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white"
          >
            Back to BiteBox
          </Link>
        </div>
      ) : (
        <p className="text-sm font-semibold text-slate-600">Validating referral code {code}...</p>
      )}
    </div>
  );
}
