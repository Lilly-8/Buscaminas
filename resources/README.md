# Recursos para el APK (Capacitor)

`icon.svg` (1024×1024) y `splash.svg` (2732×2732) son las fuentes del icono
y la pantalla de carga de la app.

`@capacitor/assets` necesita PNG, así que primero hay que exportarlos:

1. Convierte los SVG a PNG manteniendo el tamaño del lienzo
   (con Inkscape: `inkscape icon.svg -o icon.png -w 1024 -h 1024`,
   o con cualquier conversor online). Guarda:
   - `resources/icon.png` (1024×1024)
   - `resources/splash.png` y `resources/splash-dark.png` (2732×2732)

2. Con Capacitor ya inicializado en el proyecto:

   ```
   pnpm add -D @capacitor/assets
   npx capacitor-assets generate --android
   ```

   Esto genera todos los tamaños de icono (adaptive icons incluidos)
   y splash screens dentro de `android/`.

3. Reconstruye y sincroniza: `pnpm build && npx cap sync`.
