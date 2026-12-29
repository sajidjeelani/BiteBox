# BiteBox Delivery Rider App (React Native + Expo)

Standalone mobile app for **BiteBox** delivery riders, built with **React Native** and **Expo SDK 51** with explicit **Android 6.0 (API 23+)** support.

## Android 6.0+ Compatibility
- `app.json` configures `expo-build-properties` with `"minSdkVersion": 23` (Android 6.0 Marshmallow), `"compileSdkVersion": 34`, and `"targetSdkVersion": 34`.
- Uses lightweight native components (`AsyncStorage`, `expo-image-picker`, `@expo/vector-icons`, React Navigation bottom tabs) compatible with older Android devices.

## Features Included
- **Bilingual Support**: Default **Roman Urdu (`UR`)** and toggleable **English (`EN`)**, persisted locally.
- **Strict Rider Login**: Only accounts with `role === 'rider'` can sign in.
- **Editable Server API URL**: Tap **Configure Server API URL** on the Login screen to point to your Laravel backend from a physical Android phone over Wi-Fi or emulator.
- **Dashboard**: Total Earning, Cash in Hand, Delivered Today, Active Orders, My Rating, Assigned Package, and Daily (14d) / Monthly (6m) earning bar chart with amounts shown above every bar.
- **Active Deliveries & Order History**: Status workflow (`At Restaurant` → `Leaving Restaurant` → `Mark Delivered`), Order `#` Quick-View Modal, and automatic hiding of **Call Customer** for delivered/cancelled orders.
- **Payments & QR**: Manage EasyPaisa, JazzCash, Bank Transfer details, upload scannable QR code images, and see Admin Direct Payment status.
- **Profile & Reviews**: Edit Name & Email only, view locked vehicle/document fields, submit Change Requests to Super Admin, view customer reviews, and Sign Out.

## Quick Start
```powershell
cd G:\BiteBox\rider-app
npm install
npx expo start
```

- Scan the QR code with **Expo Go** on Android, or press `a` for an Android Emulator.
- Ensure your Laravel backend is running with `--host=0.0.0.0` so phones on the same Wi-Fi network can reach it:
  ```powershell
  cd G:\BiteBox\backend
  php artisan serve --host=0.0.0.0 --port=8000
  ```
- When ready to build an installable APK for Android 6.0+:
  ```powershell
  npx expo prebuild --platform android
  ```
