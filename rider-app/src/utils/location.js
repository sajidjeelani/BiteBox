import * as Location from 'expo-location';
import api from '../config/api';

let cachedPermission = null;

export async function requestLocationPermissionAsync() {
  try {
    const { status: existing } = await Location.getForegroundPermissionsAsync();
    if (existing === 'granted') {
      cachedPermission = 'granted';
      return true;
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    cachedPermission = status;
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function sendCurrentLocationToServer() {
  try {
    const granted =
      cachedPermission === 'granted' ? true : await requestLocationPermissionAsync();
    if (!granted) return false;

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = pos?.coords || {};
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return false;
    }

    await api.post('/driver/location', { latitude, longitude });
    return true;
  } catch {
    return false;
  }
}
