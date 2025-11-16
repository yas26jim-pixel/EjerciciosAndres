
EjerciciosAndresDefinitivoCompleto - Instrucciones
=================================================

Archivos listos en dist/ para desplegar como PWA y generar APK mediante PWABuilder.

1) Spotify integration (PKCE):
 - Registra tu app en https://developer.spotify.com/dashboard
 - Añade Redirect URI (ej: https://tu-dominio.netlify.app/)
 - Copia Client ID y pega en dist/config.js (SPOTIFY_CLIENT_ID)
 - Ajusta REDIRECT_URI en dist/config.js para que coincida

2) Reemplaza videos:
 - Sustituye archivos en dist/videos/ por tus MP4 con los mismos nombres o actualiza app_full.js

3) Deploy & APK:
 - Sube la carpeta dist/ o el ZIP al hosting (Netlify, Vercel, GitHub Pages + proxy) o sube el ZIP a PWABuilder.
 - En PWABuilder genera el APK y prueba en tu móvil.

Notas:
 - Para control de reproducción con la API de Spotify necesitas cuenta Premium y un dispositivo activo.
 - PKCE usado permite flujo seguro sin client secret.
 - Tokens se guardan en localStorage; considera un backend para mayor seguridad.
