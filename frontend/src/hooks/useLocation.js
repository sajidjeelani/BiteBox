import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const CITY_STORAGE_KEY = 'bitebox_selected_city';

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
  const [detecting, setDetecting] = useState(false);
  const [coords, setCoords] = useState(null);
  const [locationNotice, setLocationNotice] = useState('');

  const persistCity = (city) => {
    setSelectedCity(city);
    if (city) {
      localStorage.setItem(CITY_STORAGE_KEY, JSON.stringify(city));
    }
  };

  const fetchCities = useCallback(async () => {
    try {
      const res = await api.get('/cities');
      const list = res.data?.data || [];
      setCities(list);
      if (!selectedCity && list.length > 0) {
        const defaultCity = list.find((c) => c.is_active && c.slug === 'sukkur')
          || list.find((c) => c.is_active)
          || list[0];
        persistCity(defaultCity);
      }
      return list;
    } catch {
      return [];
    }
  }, [selectedCity]);

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationNotice('Geolocation is not supported in this browser. Defaulting to Sukkur.');
      return;
    }
    setDetecting(true);
    setLocationNotice('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCoords({ latitude, longitude });
        try {
          const res = await api.get('/cities/detect', {
            params: { latitude, longitude },
          });
          if (res.data?.success && res.data.data) {
            persistCity(res.data.data);
            setLocationNotice(`Detected city: ${res.data.data.name}`);
          }
        } catch {
          setLocationNotice('Could not detect city automatically. Using default city.');
        } finally {
          setDetecting(false);
        }
      },
      () => {
        setDetecting(false);
        setLocationNotice('Location permission skipped. Showing Sukkur.');
      },
      { timeout: 6000 }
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
    if (city && !city.is_active) {
      setLocationNotice(`${city.name} is launching soon! Stay tuned.`);
      return false;
    }
    return false;
  };

  return {
    cities,
    selectedCity,
    coords,
    detecting,
    locationNotice,
    detectLocation,
    selectCityById,
    setLocationNotice,
  };
}
