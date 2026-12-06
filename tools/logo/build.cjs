/* Construye los archivos del logo a partir de tools/logo/parts.json (salida de trace_logo.py):
 *   assets/img/brand/logo.svg      logo completo (bolsa, I WANT IT, Lo quieres? Lo tienes, barra)
 *   assets/img/brand/logo-h.svg    versión horizontal para el encabezado (bolsa + I WANT IT)
 *   assets/img/brand/bag.svg       solo la bolsa
 *   assets/img/brand/wordmark.svg  solo I WANT IT
 *   favicon.svg, favicon.ico, apple-touch-icon.png, assets/img/brand/icon-192.png, icon-512.png, og.jpg
 *   index.html                     logo animado de la pantalla de carga (entre <!--logo:preloader--> y <!--/logo:preloader-->)
 * Uso: node tools/logo/build.cjs   (usa el Chromium de Playwright para rasterizar)
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const P = JSON.parse(fs.readFileSync(path.join(__dirname, 'parts.json'), 'utf8'));
const M = P.transform;               // trazos de potrace -> píxeles del recorte
const K = 16;                        // unidades de potrace por píxel del recorte
const BRAND = path.join(ROOT, 'assets/img/brand');

// Degradados medidos sobre el logo original (dorado metálico: oscuro - brillante - oscuro)
const GRAD = {
  text: { x1: 13.9, x2: 332.8, stops: [[0, '#8f6634'], [0.15, '#b39459'], [0.3, '#d4c17e'], [0.4, '#ebdc97'], [0.475, '#f8f0a3'], [0.55, '#edde9a'], [0.65, '#d6c382'], [0.8, '#b4945b'], [0.95, '#936a38'], [1, '#8c6331']] },
  tag: { x1: 45.7, x2: 300.8, stops: [[0, '#8c7350'], [0.2, '#ab9563'], [0.45, '#e3d8a6'], [0.56, '#e0d4a1'], [0.8, '#ad9763'], [1, '#88704e']] },
  bag: { x1: 94, x2: 253, stops: [[0, '#e4d491'], [0.35, '#d8c785'], [0.6, '#ebdf9c'], [0.73, '#e0d290'], [0.79, '#b39260'], [0.86, '#9f7a49'], [1, '#8f6c3f']] },
};
function grad(id, g) {
  return '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + Math.round(g.x1 * K) + '" y1="0" x2="' + Math.round(g.x2 * K) + '" y2="0">' +
    g.stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>';
}
function paths(part, attrs) {
  return P.parts[part].paths.map(function (d) { return '<path' + (attrs || '') + ' d="' + d + '"/>'; }).join('');
}
function group(part, fill, extra) {
  return '<g transform="' + M + '" fill="' + fill + '"' + (extra || '') + '>' + paths(part) + '</g>';
}
const svgOpen = function (vb, extra) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(r).join(' ') + '"' + (extra || '') + '>'; };
function r(n) { return Math.round(n * 100) / 100; }

(async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // 1) Medir cada parte (cajas exactas en píxeles del recorte)
  await page.setContent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + P.viewBox.join(' ') + '">' +
    Object.keys(P.parts).map(function (k) { return '<g id="m-' + k + '">' + group(k, '#000') + '</g>'; }).join('') + '</svg>');
  const box = await page.evaluate(function (keys) {
    const o = {};
    keys.forEach(function (k) { const b = document.getElementById('m-' + k).getBBox(); o[k] = { x: b.x, y: b.y, w: b.width, h: b.height }; });
    return o;
  }, Object.keys(P.parts));
  console.log('cajas', box);

  const defs = '<defs>' + grad('gt', GRAD.text) + grad('gg', GRAD.tag) + grad('gb', GRAD.bag) + '</defs>';
  const all = group('bag', 'url(#gb)') + group('word', 'url(#gt)') + group('tag', 'url(#gg)') + group('bar', 'url(#gt)');

  // 2) Logo completo (apilado)
  const pad = 2;
  const x0 = Math.min(box.word.x, box.bar.x) - pad, y0 = box.bag.y - pad;
  const x1 = Math.max(box.word.x + box.word.w, box.bar.x + box.bar.w) + pad, y1 = box.bar.y + box.bar.h + pad;
  const stackVB = [x0, y0, x1 - x0, y1 - y0];
  const logoSVG = svgOpen(stackVB, ' role="img" aria-label="I WANT IT · Lo quieres? Lo tienes"') + defs + all + '</svg>\n';
  fs.writeFileSync(path.join(BRAND, 'logo.svg'), logoSVG);

  // 3) Horizontal: bolsa a la izquierda, I WANT IT a la derecha (centrado vertical)
  const bagH = box.word.h * 1.78, s = bagH / box.bag.h, gap = box.word.h * 0.42;
  const bagW = box.bag.w * s;
  const wordX = bagW + gap, wordY = (bagH - box.word.h) / 2;
  const hW = wordX + box.word.w, hH = bagH;
  const logoH = svgOpen([-1, -1, hW + 2, hH + 2], ' role="img" aria-label="I WANT IT"') + defs +
    '<g transform="translate(' + r(-box.bag.x * s) + ' ' + r(-box.bag.y * s) + ') scale(' + r(s * 1000) / 1000 + ')">' + group('bag', 'url(#gb)', ' stroke="url(#gb)" stroke-width="22" stroke-linejoin="round"') + '</g>' +
    '<g transform="translate(' + r(wordX - box.word.x) + ' ' + r(wordY - box.word.y) + ')">' + group('word', 'url(#gt)') + '</g></svg>\n';
  fs.writeFileSync(path.join(BRAND, 'logo-h.svg'), logoH);
  console.log('logo-h', r(hW + 2), 'x', r(hH + 2));

  // 4) Solo la bolsa
  const bagVB = [box.bag.x - 2, box.bag.y - 2, box.bag.w + 4, box.bag.h + 4];
  fs.writeFileSync(path.join(BRAND, 'bag.svg'), svgOpen(bagVB, ' role="img" aria-label="I WANT IT"') + '<defs>' + grad('gb', GRAD.bag) + '</defs>' + group('bag', 'url(#gb)') + '</svg>\n');

  // 4b) Solo "I WANT IT" (se usa como máscara en el pie de página)
  fs.writeFileSync(path.join(BRAND, 'wordmark.svg'), svgOpen([box.word.x, box.word.y, box.word.w, box.word.h], ' role="img" aria-label="I WANT IT"') + '<defs>' + grad('gt', GRAD.text) + '</defs>' + group('word', 'url(#gt)') + '</svg>\n');

  // 5) Favicon: bolsa engrosada (para que se lea a 16-32 px) sobre fondo negro redondeado
  function iconSVG(size, radius, scaleBag, strokeUnits) {
    const sb = (size * scaleBag) / box.bag.h;
    const tx = size / 2 - (box.bag.x + box.bag.w / 2) * sb, ty = size / 2 - (box.bag.y + box.bag.h / 2) * sb;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '"><defs>' + grad('gb', GRAD.bag) + '</defs>' +
      '<rect width="' + size + '" height="' + size + '" rx="' + radius + '" fill="#0b0a08"/>' +
      '<g transform="translate(' + r(tx) + ' ' + r(ty) + ') scale(' + r(sb * 10000) / 10000 + ')">' +
      group('bag', 'url(#gb)', ' stroke="url(#gb)" stroke-width="' + strokeUnits + '" stroke-linejoin="round"') + '</g></svg>';
  }
  fs.writeFileSync(path.join(ROOT, 'favicon.svg'), iconSVG(64, 14, 0.74, 150) + '\n');

  async function shot(html, w, h, file, type) {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent('<html><body style="margin:0;width:' + w + 'px;height:' + h + 'px;overflow:hidden">' + html + '</body></html>');
    await page.screenshot({ path: file, type: type || 'png', quality: type === 'jpeg' ? 88 : undefined, omitBackground: false });
  }
  const sq = function (size, radius, scaleBag, stroke) { return iconSVG(size, radius, scaleBag, stroke).replace('<svg ', '<svg width="' + size + '" height="' + size + '" style="display:block" '); };
  await shot(sq(512, 0, 0.6, 40), 512, 512, path.join(BRAND, 'icon-512.png'));
  await shot(sq(192, 0, 0.6, 60), 192, 192, path.join(BRAND, 'icon-192.png'));
  await shot(sq(180, 0, 0.62, 60), 180, 180, path.join(ROOT, 'apple-touch-icon.png'));
  const tmpIco = path.join(__dirname, '.ico-src.png');
  await shot(sq(256, 56, 0.74, 150), 256, 256, tmpIco);
  execFileSync('python3', ['-c', 'from PIL import Image; im=Image.open("' + tmpIco + '").convert("RGBA"); im.save("' + path.join(ROOT, 'favicon.ico') + '", sizes=[(16,16),(32,32),(48,48)])']);
  fs.unlinkSync(tmpIco);

  // 6) Imagen para compartir en redes (1200×630)
  const ogLogo = logoSVG.replace('<svg ', '<svg height="460" style="display:block" ');
  await shot('<div style="width:1200px;height:630px;display:grid;place-items:center;background:radial-gradient(ellipse 70% 80% at 50% 45%,#1f1c17 0%,#0b0a08 72%)">' + ogLogo + '</div>', 1200, 630, path.join(BRAND, 'og.jpg'), 'jpeg');

  // 7) Logo animado de la pantalla de carga (index.html)
  const pl = '<svg class="preloader__logo" viewBox="' + stackVB.map(r).join(' ') + '" aria-hidden="true" focusable="false">' +
    '<defs>' + grad('plt', GRAD.text) + grad('plg', GRAD.tag) + grad('plb', GRAD.bag) +
    '<clipPath id="plWordClip"><rect x="' + r(box.word.x - 4) + '" y="' + r(box.word.y - 2) + '" width="' + r(box.word.w + 8) + '" height="' + r(box.word.h + 4) + '"/></clipPath></defs>' +
    '<g class="pl-bag"><g transform="' + M + '">' + paths('bag', ' pathLength="1" fill="url(#plb)" stroke="url(#plb)" stroke-width="18"') + '</g></g>' +
    '<g clip-path="url(#plWordClip)"><g transform="' + M + '" fill="url(#plt)">' + paths('word', ' class="pl-letter"') + '</g></g>' +
    '<g class="pl-tag"><g transform="' + M + '" fill="url(#plg)">' + paths('tag') + '</g></g>' +
    '<g class="pl-track" opacity=".18"><g transform="' + M + '" fill="url(#plt)">' + paths('bar') + '</g></g>' +
    '<g class="pl-fill"><g transform="' + M + '" fill="url(#plt)">' + paths('bar') + '</g></g>' +
    '</svg>';
  const idxPath = path.join(ROOT, 'index.html');
  const idx = fs.readFileSync(idxPath, 'utf8');
  const re = /<!--logo:preloader-->[\s\S]*?<!--\/logo:preloader-->/;
  if (!re.test(idx)) throw new Error('index.html: faltan los marcadores <!--logo:preloader-->');
  fs.writeFileSync(idxPath, idx.replace(re, '<!--logo:preloader-->' + pl + '<!--/logo:preloader-->'));

  await browser.close();
  console.log('listo');
})().catch(function (e) { console.error(e); process.exit(1); });
