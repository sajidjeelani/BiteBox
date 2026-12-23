import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const CITY_STORAGE_KEY = 'bitebox_selected_city';
const AREA_STORAGE_KEY = 'bitebox_selected_area';
const CUSTOM_LOC_STORAGE_KEY = 'bitebox_detected_location';

export const SUKKUR_AREAS = [
  { name: 'Military Road, Sukkur', lat: 27.7165, lng: 68.8421 },
  { name: 'Bunder Road, Sukkur', lat: 27.6982, lng: 68.8655 },
  { name: 'Barrage Road, Sukkur', lat: 27.6948, lng: 68.8473 },
  { name: 'Clock Tower, Sukkur', lat: 27.7031, lng: 68.8672 },
  { name: 'Station Road, Sukkur', lat: 27.7098, lng: 68.8591 },
  { name: 'Workshop Road, Sukkur', lat: 27.7012, lng: 68.8534 },
  { name: 'Minara Road, Sukkur', lat: 27.7066, lng: 68.8628 },
  { name: 'Cooperative Housing Society, Sukkur', lat: 27.7192, lng: 68.8385 },
  { name: 'Sukkur Township, Sukkur', lat: 27.7240, lng: 68.8310 },
  { name: 'Lab-e-Mehran, Sukkur', lat: 27.6975, lng: 68.8560 },
  { name: 'All Sukkur Areas', lat: 27.7052, lng: 68.8574 },
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestArea(lat, lng) {
  let nearest = SUKKUR_AREAS[0];
  let bestDist = Infinity;

  for (const area of SUKKUR_AREAS) {
    if (area.name === 'All Sukkur Areas') continue;
    const dist = haversineKm(lat, lng, area.lat, area.lng);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = area;
    }
  }

  return { area: nearest, distanceKm: bestDist };
}

export function useLocation() {
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(() => {
    try {
      const saved = localStorage.getItem(CITY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [detectedLocation, setDetectedLocation] = useState(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_LOC_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [selectedArea, setSelectedArea] = useState(() => {
    return localStorage.getItem(AREA_STORAGE_KEY) || SUKKUR_AREAS[0].name;
  });
  const [detecting, setDetecting] = useState(false);
  const [coords, setCoords] = useState(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_LOC_STORAGE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      return parsed?.latitude && parsed?.longitude
        ? { latitude: parsed.latitude, longitude: parsed.longitude }
        : null;
    } catch {
      return null;
    }
  });
  const [locationNotice, setLocationNotice] = useState('');

  const persistCity = (city) => {
    setSelectedCity(city);
    if (city) {
      localStorage.setItem(CITY_STORAGE_KEY, JSON.stringify(city));
    }
  };

  const selectArea = (areaName) => {
    setSelectedArea(areaName);
    localStorage.setItem(AREA_STORAGE_KEY, areaName);
    setLocationNotice('');
  };

  const fetchCities = useCallback(async () => {
    try {
      const res = await api.get('/cities', { params: { active_only: true } });
      const list = res.data?.data || [];
      setCities(list);
      if (!selectedCity && list.length > 0) {
        const defaultCity = list.find((c) => c.slug === 'sukkur') || list[0];
        persistCity(defaultCity);
      }
      return list;
    } catch {
      return [];
    }
  }, [selectedCity]);

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationNotice('Location detection is not supported in this browser. Showing Sukkur.');
      return;
    }
    setDetecting(true);
    setLocationNotice('Finding your current location...');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const roundedLat = Number(latitude.toFixed(5));
        const roundedLng = Number(longitude.toFixed(5));
        setCoords({ latitude: roundedLat, longitude: roundedLng });

        const { area, distanceKm } = findNearestArea(latitude, longitude);
        const areaShort = area.name.split(',')[0];
        const label =
          distanceKm <= 15 ? `Near ${areaShort}` : 'Current Location';

        const detected = {
          name: label,
          area: area.name,
          subtitle:
            distanceKm <= 15
              ? `${area.name} • Detected`
              : 'Current delivery location • Sukkur',
          latitude: roundedLat,
          longitude: roundedLng,
          distanceKm: Number(distanceKm.toFixed(1)),
          detectedAt: new Date().toISOString(),
        };

        setDetectedLocation(detected);
        localStorage.setItem(CUSTOM_LOC_STORAGE_KEY, JSON.stringify(detected));
        setSelectedArea(label);
        localStorage.setItem(AREA_STORAGE_KEY, label);

        try {
          const res = await api.get('/cities/detect', {
            params: { latitude: roundedLat, longitude: roundedLng },
          });
          if (res.data?.success && res.data.data) {
            persistCity(res.data.data);
          }
        } catch {
          // Keep active city fallback
        }

        setLocationNotice(
          distanceKm <= 15
            ? `Delivering to: ${area.name}`
            : 'Current location updated.'
        );
        setDetecting(false);
      },
      (err) => {
        setDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationNotice(
            'Location permission was blocked. Please allow location access in your browser bar or choose a Sukkur area.'
          );
        } else {
          setLocationNotice('Could not detect your location. Please select a Sukkur area.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  useEffect(() => {
    fetchCities();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectCityById = (cityId) => {
    const city = cities.find((c) => String(c.id) === String(cityId));
    if (city && city.is_active) {
      persistCity(city);
      setLocationNotice('');
      return true;
    }
    return false;
  };

  return {
    cities,
    areas: SUKKUR_AREAS.map((a) => a.name),
    detectedLocation,
    selectedCity,
    selectedArea,
    selectArea,
    coords,
    detecting,
    locationNotice,
    detectLocation,
    selectCityById,
    setLocationNotice,
  };
}
