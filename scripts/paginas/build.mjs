// Mete en cada página (y en el README) las cifras del último informe.
//
// Las páginas no hacen fetch de sus datos: van dentro del HTML, así cargan igual de rápido en un
// celular. Cada una trae un bloque `const D = /*datos*/{...}/*fin*/;` en su lógica y textos marcados
// con data-n="clave" (el texto del elemento se reemplaza) o data-n-content="... {clave} ..." (para
// <meta>). Este script los rellena con lo que exportó el pipeline. Corre en `make export`.
//
//   node scripts/paginas/build.mjs           reescribe las páginas
//   node scripts/paginas/build.mjs --check   falla si alguna página no está al día (para CI)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, cargar, nf, nf1, mill, corteTexto } from './base.mjs';
import analisis from './analisis.mjs';
import control from './control.mjs';
import metodo from './metodo.mjs';
import mapa from './mapa.mjs';
import comparar from './comparar.mjs';
import simulador from './simulador.mjs';

const PAGINAS = { analisis, control, metodo, mapa, comparar, simulador };

const datos = cargar();
const { resumen, meta } = datos;
const comunes = {
  obras: nf.format(resumen.obras),
  casi: nf.format(resumen.obras_casi_terminadas),
  casi_saldo: nf.format(Math.round(mill(resumen.saldo_casi_terminadas))),
  sin_monto: nf.format(datos.obras.filter((o) => !o.costo && !o.saldo).length),
  sin_url: nf.format(datos.control.filter((c) => !c.url).length),
  servicios: nf.format(resumen.servicios_control || 0),
  obras_ctrl: nf.format(resumen.obras_con_control || 0),
  saldo_m: nf.format(Math.round(mill(resumen.saldo_por_ejecutar))),
  saldo_mil: nf1.format(mill(resumen.saldo_por_ejecutar) / 1000),
  corte: corteTexto(meta.corte),
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => esc(s).replace(/"/g, '&quot;');

const check = process.argv.includes('--check');
let desfasadas = 0;
// Páginas con lógica propia (bloque D) y archivos que solo llevan cifras sueltas.
const ARCHIVOS = [
  ...Object.entries(PAGINAS).map(([n, calcular]) => [`web/${n}.html`, calcular]),
  ['web/index.html', null],
  ['README.md', null],
];
for (const [archivo, calcular] of ARCHIVOS) {
  const ruta = join(ROOT, archivo);
  const antes = readFileSync(ruta, 'utf8');
  const D = calcular ? calcular(datos) : {};
  const txt = { ...comunes, ...(D.txt || {}) };
  const valor = (k) => {
    if (!(k in txt)) throw new Error(`${archivo}: no hay valor para "${k}"`);
    return txt[k];
  };
  let html = antes;
  if (calcular) {
    let n = 0;
    html = html.replace(/const D = \/\*datos\*\/[\s\S]*?\/\*fin\*\/;/, () => { n++; return `const D = /*datos*/${JSON.stringify(D).replace(/<\//g, '<\\/')}/*fin*/;`; });
    if (n !== 1) throw new Error(`${archivo}: falta el bloque const D = /*datos*/.../*fin*/;`);
  }
  // <tag ... data-n="clave" ...>texto</tag>  (el elemento no puede tener otro <tag> igual adentro)
  html = html.replace(/(<([a-z0-9]+)\b[^>]*?\sdata-n="([\w-]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (m, ab, tag, k, _t, ci) => ab + esc(valor(k)) + ci);
  // <meta ... data-n-content="Las {obras} obras..." content="...">
  html = html.replace(/<[^>]*\sdata-n-content="([^"]*)"[^>]*>/g, (tag, tpl) => {
    const c = tpl.replace(/\{([\w-]+)\}/g, (m, k) => valor(k));
    return tag.replace(/\scontent="[^"]*"/, ` content="${escAttr(c)}"`);
  });
  // Markdown: <!--n:clave-->texto<!--/n-->
  html = html.replace(/(<!--n:([\w-]+)-->)([\s\S]*?)(<!--\/n-->)/g, (m, ab, k, _t, ci) => ab + valor(k) + ci);
  if (html !== antes) {
    desfasadas++;
    if (check) console.error(`${archivo} no está al día con web/data`);
    else writeFileSync(ruta, html);
  }
  console.log(`${archivo} ${html === antes ? 'sin cambios' : check ? 'DESFASADO' : 'actualizado'}`);
}
if (check && desfasadas) process.exit(1);
