// Lectura de los datos exportados por el pipeline y utilidades comunes para las páginas.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const leer = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const filas = ({ cols, rows }) => rows.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i]])));

export function cargar() {
  const obras = filas(leer('web/data/obras.json'));
  let control = [];
  try { control = filas(leer('web/data/control.json')); } catch { /* base de control opcional */ }
  return { obras, control, resumen: leer('web/data/resumen.json'), meta: leer('web/data/meta.json') };
}

// ---- números ----
export const r1 = (x) => Math.round(x * 10 + 1e-9) / 10;
export const mill = (soles) => r1((soles || 0) / 1e6);            // millones con un decimal
export const nf = new Intl.NumberFormat('en-US');                  // 2,262 (así se escribe en todo el sitio)
export const nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
export const pct = (a, b) => (b ? r1((a / b) * 100) : 0);
export const suma = (xs, f) => xs.reduce((s, x) => s + (f(x) || 0), 0);
export const contar = (xs, clave) => {
  const m = new Map();
  for (const x of xs) { const k = clave(x); if (k == null) continue; m.set(k, (m.get(k) || 0) + 1); }
  return m;
};
export function agrupar(xs, clave) {
  const m = new Map();
  for (const x of xs) { const k = clave(x); if (k == null) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
  return m;
}
export const mediana = (xs) => {
  const v = xs.filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

// "S/ 15.5 mil millones" / "S/ 968 millones" a partir de millones
export const milesM = (m, largo = false) =>
  m >= 1000 ? `S/ ${nf1.format(m / 1000)} mil ${largo ? 'millones' : 'M'}` : `S/ ${nf.format(Math.round(m))} ${largo ? 'millones' : 'M'}`;

// Proporción en palabras para los titulares: 0.68 -> "dos de cada tres"
export function proporcion(p) {
  const tabla = [[1 / 2, 'la mitad'], [2 / 3, 'dos de cada tres'], [1 / 3, 'una de cada tres'], [3 / 4, 'tres de cada cuatro'],
    [1 / 4, 'una de cada cuatro'], [1 / 5, 'una de cada cinco'], [4 / 5, 'cuatro de cada cinco']];
  let mejor = null;
  for (const [v, t] of tabla) if (Math.abs(p - v) < 0.04 && (!mejor || Math.abs(p - v) < Math.abs(p - mejor[0]))) mejor = [v, t];
  if (mejor) return mejor[1];
  const n = Math.round(p * 10);
  const pal = ['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
  return `${pal[n]} de cada diez`;
}
// Parte del total en palabras: "más de la mitad", "más de un tercio", ...
export function parteDe(p) {
  if (p > 0.5) return 'más de la mitad';
  if (p > 1 / 3) return 'más de un tercio';
  if (p > 0.25) return 'más de la cuarta parte';
  return `el ${nf1.format(p * 100)}%`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
export const corteTexto = (corte) => { const [y, m] = corte.split('-').map(Number); return `${MESES[m - 1]} de ${y}`; };

// Nombres cortos escritos a mano para las obras y entidades que salen en titulares y tarjetas.
// Si una obra nueva no está en la lista, se usa un recorte automático del nombre oficial.
const CORTOS = leer('scripts/paginas/nombres_cortos.json');
// Montos en millones como los escriben las tarjetas: "S/ 1.3 mil M", "S/ 365.2 M", "S/ 28.8 M"
export const monto = (m) => (m >= 1000 ? `S/ ${nf1.format(m / 1000)} mil M` : `S/ ${nf1.format(m)} M`);
// Lo que le falta a una obra, en soles: "S/ 350 mil", "S/ 73 M", "S/ 1.3 mil M"
export const falta = (soles) => (soles < 1e6 ? `S/ ${nf.format(Math.round(soles / 1e3))} mil` : monto(mill(soles)));
export const NIVEL = { Nacional: 'Gobierno nacional', Regional: 'Gobierno regional', Local: 'Gobierno local' };
export const etiqueta = (grupo, v) => (CORTOS[grupo] && CORTOS[grupo][v]) || v;

// Las bases vienen casi todas en MAYÚSCULAS. Se pasan a oración, salvo siglas conocidas y números romanos.
const SIGLAS = new Set(['PNP', 'DIRANDRO', 'EPS', 'SEDAPAL', 'MINSA', 'MTC', 'IE', 'I.E.', 'II.EE.', 'EE.SS.', 'SA', 'S.A.', 'SAC', 'S.A.C.', 'SEAL', 'EPSEL', 'CORPAC', 'PRONIED', 'ESSALUD', 'KV', 'PTAR', 'UGEL']);
const ROMANO = /^(I{1,3}|IV|VI{0,3}|IX|XI{0,3}|XIV|XV)$/;
const mayusculas = (s) => { const l = s.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, ''); return l && l.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length / l.length > 0.6; };
const sigla = (w) => { const b = w.replace(/^[("'¿]+|[,.;:)"'-]+$/g, ''); return SIGLAS.has(b) || ROMANO.test(b); };
export function oracion(s) {
  const t = s.replace(/\s+/g, ' ').trim();
  const o = mayusculas(t) ? t.split(' ').map((w) => (sigla(w) ? w : w.toLowerCase())).join(' ') : t;
  return o.charAt(0).toUpperCase() + o.slice(1);
}
// "GOBIERNO REGIONAL AREQUIPA" -> "Gobierno Regional Arequipa"
const MENORES = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a', 'para', 'por']);
export const titulo = (s) => s.toLowerCase().split(' ').map((w, i) => {
  const o = s.split(' ')[i];
  if (sigla(o)) return o;
  return i && MENORES.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1);
}).join(' ');
export function nombreObra(o, max = 70) {
  if (CORTOS.obras[o.id]) return CORTOS.obras[o.id];
  let s = oracion(o.nombre).replace(/[.;]+$/, '');
  if (s.length > max) s = s.slice(0, s.lastIndexOf(' ', max)).replace(/[,;:-]?\s+(de|del|en|y|la|el|los|las|a|para)$/i, '').replace(/[,;:-]+$/, '') + '…';
  return s;
}
// Nombre más corto todavía, para los puntos grandes y la cinta del simulador.
export const nombreCorto = (o) => CORTOS.obras_corto?.[o.id] || nombreObra(o, 55);
export const nombreEntidad = (e) => CORTOS.entidades[e] || titulo(e);
export const sitio = (v) => (v && CORTOS.lugares[v]) || v;
export const lugar = (o, partes = ['dist', 'prov', 'dep']) => partes.map((k) => sitio(o[k])).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ');
