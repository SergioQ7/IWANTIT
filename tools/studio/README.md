# Estudio 3D (renders de perfumes)

Genera las fotos de producto, la secuencia que se reproduce con el scroll y el video del inicio,
renderizando escenas de Three.js en Chromium sin pantalla.

```bash
cd tools/studio
npm init -y >/dev/null && npm i three@0.187.0 playwright
python3 -m http.server 8765 --bind 127.0.0.1 &      # sirve studio.html
mkdir -p out/seq out/hero
# Foto de producto (botellas: noir, ambar, rose, oud, azur, blanc)
node render.cjs "mode=product&bottle=noir&w=1200&h=1500&angle=-0.45" out/prod_noir
node render.cjs "mode=product&bottle=noir&w=1200&h=1500&angle=0.55&close=1" out/prod_noir_alt
# Secuencia del scroll (144 cuadros) y video del inicio (192 cuadros)
node render.cjs "mode=seq&w=1600&h=900" out/seq/f 144
node render.cjs "mode=hero&w=1600&h=900" out/hero/f 192
# Video: ffmpeg -framerate 24 -i out/hero/f_%04d.png -frames:v 191 -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart -an hero.mp4
```

Luego se convierten a WEBP (ver `assets/img/products` y `assets/seq`).
Cuando tengas fotos reales de tus productos, solo reemplaza los archivos con el mismo nombre.
