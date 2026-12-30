import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';

export default function Footer({ location }) {
  const { settings, formatPrice } = useSettings();
  const { t } = useLanguage();
  const cityName = location?.selectedCity?.name || 'Sukkur';
  const defaultFee = Number(location?.selectedCity?.default_delivery_fee || 90);
  const companyName = settings.company_name || 'BiteBox';

  return (
    <footer className="bg-slate-950 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              {settings.company_logo_url ? (
                <img
                  src={settings.company_logo_url}
                  alt={companyName}
                  className="h-9 max-w-[140px] rounded-lg bg-white object-contain px-2 py-1"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-base font-extrabold text-white">
                  {companyName.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-xl font-extrabold tracking-tight text-white">
                {companyName}
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {settings.company_tagline || `${cityName} • 0% Commission`} — {t('val_zero_markup_sub')}.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              {t('footer_cod_badge')}
            </div>
          </div>

          {/* Column 2: Coverage Zones */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {cityName} {t('coverage_zones')}
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>Military Road ({formatPrice(defaultFee)} {t('delivery_word')})</li>
              <li>Barrage Road &amp; Workshop Road</li>
              <li>Bunder Road &amp; Clock Tower</li>
              <li>Station Road &amp; Minara Road</li>
              <li>Central &amp; Cooperative Housing Areas</li>
            </ul>
          </div>

          {/* Column 3: Grow With Us */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {t('grow_with_us')}
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/login" className="font-semibold text-slate-200 hover:text-orange-400">
                  {t('register_restaurant')}
                </Link>
              </li>
              <li>
                <Link to="/become-a-rider" className="font-semibold text-slate-200 hover:text-orange-400">
                  {t('become_rider')} ({cityName})
                </Link>
              </li>
              <li>
                <Link to="/referral-program" className="font-semibold text-orange-400 hover:text-orange-300">
                  Referral Program
                </Link>
              </li>
              <li>{t('vendor_plans')}</li>
              <li>{t('order_protection')}</li>
            </ul>
          </div>

          {/* Column 4: Legal & Support */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {t('legal_support')}
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>{t('privacy_policy')}</li>
              <li>{t('terms_conditions')} ({cityName})</li>
              <li>{t('refund_policy')}</li>
              {settings.company_phone && (
                <li className="pt-1 text-slate-300">{t('support_label')} {settings.company_phone}</li>
              )}
              {settings.company_email && (
                <li className="text-slate-300">{t('email')}: {settings.company_email}</li>
              )}
              {settings.company_address && (
                <li>{t('office_label')} {settings.company_address}</li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>{settings.copyright_text || `© 2026 ${companyName}.`}</p>
          <p>{t('footer_links_line')}</p>
        </div>
      </div>
    </footer>
  );
}
