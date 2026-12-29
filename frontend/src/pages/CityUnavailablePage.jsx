import { MapPinOff, MapPin, LocateFixed, ArrowRight } from 'lucide-react';

export default function CityUnavailablePage({
  cities = [],
  message = 'Our services is not available in your city yet.',
  onSelectCity,
  onRetryLocation,
  detecting = false,
}) {
  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm text-center">
        <div className="bg-slate-900 px-6 py-10 text-white">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500 shadow-lg shadow-orange-500/30">
            <MapPinOff className="h-8 w-8 text-white" />
          </div>
          <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold tracking-tight">
            {message}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
            We are expanding rapidly across Pakistan. In the meantime, you can explore restaurants
            in our currently active cities below.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {cities.length > 0 && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                Available BiteBox Cities
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                {cities.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onSelectCity && onSelectCity(city.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-500 hover:text-white hover:border-orange-500"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{city.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={detecting}
              onClick={() => onRetryLocation && onRetryLocation()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <LocateFixed className={`h-4 w-4 text-orange-500 ${detecting ? 'animate-spin' : ''}`} />
              <span>{detecting ? 'Checking location...' : 'Check My Location Again'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
