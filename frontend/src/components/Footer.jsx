import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';

export default function Footer({ location }) {
  const { settings, formatPrice } = useSettings();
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
              {settings.company_tagline || `${cityName}'s 0% Commission food delivery platform`} — connecting local kitchens
              directly with hungry customers at exact dine-in menu prices.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              COD &amp; Regulated Payments Ready
            </div>
          </div>

          {/* Column 2: Coverage Zones */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {cityName} Coverage Zones
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>Military Road ({formatPrice(defaultFee)} Delivery)</li>
              <li>Barrage Road &amp; Workshop Road</li>
              <li>Bunder Road &amp; Clock Tower</li>
              <li>Station Road &amp; Minara Road</li>
              <li>Central &amp; Cooperative Housing Areas</li>
            </ul>
          </div>

          {/* Column 3: Grow With Us */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Grow With Us
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/login" className="font-semibold text-slate-200 hover:text-orange-400">
                  Register Your Restaurant (0% Commission)
                </Link>
              </li>
              <li>
                <Link to="/become-a-rider" className="font-semibold text-slate-200 hover:text-orange-400">
                  Become a {companyName} Rider ({cityName})
                </Link>
              </li>
              <li>Vendor Subscription Plans</li>
              <li>Order Protection &amp; Verification</li>
            </ul>
          </div>

          {/* Column 4: Legal & Support */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Legal &amp; Support
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>Privacy &amp; Data Protection Policy</li>
              <li>Terms &amp; Conditions ({cityName} Jurisdiction)</li>
              <li>Refund &amp; Cancellation Policy</li>
              {settings.company_phone && (
                <li className="pt-1 text-slate-300">Support: {settings.company_phone}</li>
              )}
              {settings.company_email && (
                <li className="text-slate-300">Email: {settings.company_email}</li>
              )}
              {settings.company_address && (
                <li>Office: {settings.company_address}</li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>{settings.copyright_text || `© 2026 ${companyName}. All rights reserved.`}</p>
          <p>Privacy &bull; Terms &bull; Refunds &bull; Rider Rules</p>
        </div>
      </div>
    </footer>
  );
}
