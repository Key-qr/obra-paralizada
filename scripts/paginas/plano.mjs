// El plano de 420 x 615 px donde están dibujados los mapas SVG de las páginas (la misma proyección
// que usa scripts/build_puntos.mjs): equirectangular con corrección por latitud.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './base.mjs';
import { puntoInterior } from '../../web/interior.js';

const topo = createRequire(import.meta.url)('topojson-client');
const capa = (n) => { const t = JSON.parse(readFileSync(join(ROOT, `web/data/geo/${n}.json`), 'utf8')); return topo.feature(t, t.objects[Object.keys(t.objects)[0]]); };

let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
const recorrer = (c, f) => (typeof c[0] === 'number' ? f(c) : c.forEach((k) => recorrer(k, f)));
capa('departamentos').features.forEach((f) => recorrer(f.geometry.coordinates, ([x, y]) => {
  x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
}));
const k = Math.cos(((y0 + y1) / 2) * Math.PI / 180), sc = 420 / ((x1 - x0) * k);
export const P = ([x, y]) => [(x - x0) * k * sc, (y1 - y) * sc];

let centros = null;
// Punto dentro de cada distrito, en el plano.
export function centroDistrito(ubigeo) {
  if (!centros) {
    centros = {};
    capa('distritos').features.forEach((f) => { const z = f.geometry && puntoInterior(f.geometry); if (z) centros[f.properties.ubigeo] = P(z.c); });
  }
  return centros[ubigeo];
}
