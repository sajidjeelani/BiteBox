# BiteBox Restaurant App (Android & iOS)

React Native + **Expo SDK 51** app for BiteBox restaurants (`minSdkVersion: 23` — Android 6.0+ and iOS).

## Quick Start

```powershell
cd G:\BiteBox\restaurant-app
npm install
npx expo start --clear
```

1. Scan the QR code with **Expo Go** on Android or iOS.
2. Start your Laravel backend reachable from your phone:
   ```powershell
   cd G:\BiteBox\backend
   php artisan serve --host=0.0.0.0 --port=8000
   ```
3. On the Restaurant App login screen, tap **Configure Server API URL** and set `http://<your-pc-lan-ip>:8000/api/v1`.
4. Sign in with any registered **Vendor / Restaurant** account (e.g. `bundergrill@bitebox.pk` / `Password123!`).

## Features
- **Dashboard:** Today/Total earnings, active orders, delivered count, and Daily/Weekly/Monthly earnings chart (newest date first).
- **Orders:** Filter by Active / All / Delivered / Cancelled, tap order number for Quick-View items modal, and update status (`Confirm`, `Preparing`, `Ready`, `Cancel`).
- **Menu:** View all dishes and toggle availability ON/OFF instantly.
- **Payments & QR:** Manage COD, EasyPaisa, JazzCash, Bank Transfer, and upload scannable QR images.
- **Settings & Reports:** Restaurant summary, Open/Closed header toggle, Roman Urdu / English toggle, and in-app **Reports & Support**.
