import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import api from '../config/api';

// Show banner, sound, and badge even when the app is open in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function ensureOrderNotificationChannel() {
  if (Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync('orders', {
      name: 'New Order Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 300, 150, 300],
      lightColor: '#f97316',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  } catch {
    // ignore on older OS quirks
  }
}

export async function registerForPushNotificationsAsync() {
  await ensureOrderNotificationChannel();

  if (!Device.isDevice) {
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    if (!projectId) {
      // Avoid SDK 49+ deprecation warning when EAS projectId is not yet configured in app.json
      return null;
    }

    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    return tokenRes?.data || null;
  } catch {
    return null;
  }
}

export async function syncPushTokenWithServer(token) {
  if (!token) return false;
  try {
    await api.post('/driver/push-token', { expo_push_token: token });
    return true;
  } catch {
    return false;
  }
}

export async function clearPushTokenOnServer() {
  try {
    await api.post('/driver/push-token', { expo_push_token: null });
  } catch {
    // ignore on logout
  }
}
