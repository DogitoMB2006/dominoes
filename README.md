# Capicúa

## APK Android

En Windows, instala Node.js 22 o posterior, JDK 21 y Android SDK Platform 36 con Build-Tools 36.0.0. Define `JAVA_HOME` con la ruta del JDK. Si el SDK está fuera de la ruta estándar de Android Studio, define `ANDROID_HOME`.

Instala las dependencias con `npm ci` y configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env.local`. Define `VITE_PUBLIC_APP_URL` con el dominio HTTPS del juego para compartir enlaces desde Android. Sin dominio configurado, la app comparte el código de mesa.

```powershell
npm run android:apk
```

El comando genera y verifica la firma del APK. Cada compilación correcta reemplaza `artifacts/android/Capicua.apk`. La clave de prueba se conserva en `%USERPROFILE%\.android\capicua-preview`. Mantén esa carpeta para instalar nuevas compilaciones sobre la anterior.

Para una nueva versión, actualiza `version` en `package.json` y aumenta `versionCode` en `android/app/build.gradle`. El APK usa firma local de prueba.
