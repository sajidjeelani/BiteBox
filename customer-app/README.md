# BiteBox Customer App (Android & iOS)

React Native + Expo SDK 51 mobile app for BiteBox customers (`minSdkVersion: 23`, Android 6.0+ & iOS).

## Features
- Guest browsing of restaurants, categories, and menus (Sukkur, Pakistan)
- Restaurant detail page with option groups (sizes/add-ons) and quick **Report** button
- Persistent Cart (`AsyncStorage`) & Checkout with saved or new delivery addresses and payment methods (`cod`, `easypaisa`, `jazzcash`, `card`)
- Live Order tracking with 6-step progress bar, **Expected Arrival: in N minutes**, pulsing **Live GPS** badge, and `Picked Up` status
- Post-delivery **Rate Order** modal (Food, Restaurant, Rider)
- Universal **Reports & Support** submission & admin reply tracking
- Default Roman Urdu (`ur`) with English (`en`) toggle

## Run Locally
```powershell
cd G:\BiteBox\customer-app
npm install
npx expo start --clear
```

For physical phone testing on Wi-Fi, run the Laravel backend with:
```powershell
cd G:\BiteBox\backend
php artisan serve --host=0.0.0.0 --port=8000
```
Then open **Account → Sign In → Server API URL Settings** and enter your PC's local Wi-Fi IP (`http://<your-pc-ip>:8000/api/v1`).
