The ZIP includes the Flutter source and Android manifest, but not the generated Gradle wrapper/platform boilerplate.
From the `mobile` directory run:
```bash
flutter create --platforms=android .
flutter pub get
```
Then confirm `android/app/src/main/AndroidManifest.xml` includes INTERNET permission and `android:usesCleartextTraffic="true"` for local HTTP development. If Flutter regenerated that file, add those two settings. For production, use HTTPS and remove cleartext traffic.
