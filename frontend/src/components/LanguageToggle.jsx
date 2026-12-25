import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggle({ compact = false }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold"
      role="group"
      aria-label="Language Switcher"
    >
      {!compact && <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-500" />}
      <button
        type="button"
        onClick={() => setLang('ur')}
        className={`rounded-full px-2.5 py-1 transition ${
          lang === 'ur'
            ? 'bg-orange-500 text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        {compact ? 'UR' : 'Roman Urdu'}
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded-full px-2.5 py-1 transition ${
          lang === 'en'
            ? 'bg-slate-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
}
