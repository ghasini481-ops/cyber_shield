# CyberShield Mobile - Role Based Update

This update adds role-based mobile workspaces for Admin, Investigator and Citizen.

## Included screens
- Dashboard with role-specific summary cards and recent reports
- Reports with status filter, search and report details
- Citizen report submission
- Investigator/admin status updates, private notes and public progress updates
- Admin Manage Users, Create Investigator and activate/deactivate accounts
- Admin report assignment to an active investigator
- Phishing URL Checker
- Crypto Wallet Tracker (Ethereum/Bitcoin)
- Cybercrime Map / location overview and category summary
- In-app Notifications and Profile

## Apply this update to your existing project
1. Extract the ZIP.
2. Open your existing `CyberShield/mobile` folder.
3. Copy the extracted `CyberShield/mobile/lib` folder over your existing `mobile/lib` folder.
4. Replace `mobile/pubspec.yaml` only if needed; the dependencies are compatible with the original project.
5. Keep your existing generated `mobile/android` Gradle files. Do not delete the Android platform folder.
6. Ensure `mobile/android/app/src/main/AndroidManifest.xml` has INTERNET permission and `android:usesCleartextTraffic="true"` for local HTTP testing.
7. Open a terminal in `CyberShield/mobile` and run:

```bash
flutter pub get
flutter analyze
flutter run
```

## Backend URL
`lib/config.dart` currently points to:

`http://10.0.2.2:5001/api`

This is for the Android Studio emulator when the backend runs on port 5001 on the same computer.
For a physical Android phone, replace `10.0.2.2` with your computer's LAN IPv4 address (both devices must be on the same Wi-Fi network).

## Important integration notes
- The app uses the existing CyberShield API and role-based JWT login.
- Notifications and public updates expect the newer report notification/update endpoints already added to the backend.
- Cybercrime Map currently shows reports that contain location fields plus category analytics. A tile-based interactive map needs a configured map provider/API key.
- Run `flutter analyze` and test all three roles against the currently running backend before evaluation. This package was prepared from the previously shared project archive; the latest local backend/web changes were not included in that archive.
