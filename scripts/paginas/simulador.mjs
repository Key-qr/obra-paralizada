// Datos de simulador.html (la portada de las páginas): el simulador de presupuesto, la ciudad de
// las obras y el país de puntos.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mill, nf, nombreCorto, sitio, corteTexto } from './base.mjs';
import mapa from './mapa.mjs';
import { CUADROS } from './control.mjs';

export default function simulador(datos) {
  const { obras, resumen, meta } = datos;
  const m = mapa(datos);
  // Los mismos montos que ve la página en obras_por_depto.json, para que el simulador y los puntos cuadren.
  const obr = JSON.parse(readFileSync(join(ROOT, 'web/data/obras_por_depto.json'), 'utf8'));
  const conSaldo = [];
  for (const u of Object.keys(obr)) for (const o of obr[u]) if (o[5] > 0) conSaldo.push({ u, s: o[5] });
  conSaldo.sort((a, b) => a.s - b.s);
  const total = conSaldo.reduce((s, a) => s + a.s, 0);

  const DEPS = CUADROS.map((c) => [...c, conSaldo.filter((a) => a.u === c[0]).length]);
  const casi = mill(resumen.saldo_casi_terminadas), pim = mill(resumen.pim_total);
  const fijos = [0, 10, 25, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 4000, 5000, 7500, 10000, 15000, 20000].filter((b) => b < total);
  const presupuestos = [...new Set([...fijos, Math.round(casi), Math.round(pim)])].sort((a, b) => a - b);
  const paso = (B) => {
    let n = 0, gasto = 0;
    const por = {};
    for (const a of conSaldo) { if (gasto + a.s > B + 1e-9) break; gasto += a.s; n++; por[a.u] = (por[a.u] || 0) + 1; }
    return [B, n, Math.round(gasto * 10) / 10, DEPS.map((d) => por[d[0]] || 0)];
  };
  const STEPS = [...presupuestos.map(paso), (() => { const s = paso(total + 1); s[0] = Math.round(total); s[2] = Math.round(total * 10) / 10; return s; })()];
  const idx = (b) => STEPS.findIndex((s) => s[0] === b);
  const PRE = [[idx(Math.round(casi)), 'Lo que falta a las casi terminadas'], [idx(Math.round(pim)), 'El PIM de todas este año'], [idx(1000), 'S/ 1,000 millones'], [STEPS.length - 1, 'Todo']].filter((p) => p[0] >= 0);

  const DEPD = Object.fromEntries(m.DEP.map((d) => [d[0], [d[1], d[2], d[3], d[6]]]));
  const top = [...obras].sort((a, b) => b.saldo - a.saldo);
  const OBR = m.DOTS.slice(0, 60).map((d) => {
    const o = top.find((x) => x.u_dep === d[2] && mill(x.saldo) === d[4] && x.avance === d[5]);
    return [d[0], d[1], d[2], o ? nombreCorto(o) : d[3], d[4], d[5], sitio(d[6])];
  });
  const TICK = top.slice(0, 12).map((o) => [nombreCorto(o), mill(o.saldo), o.dep]);
  const depTop = m.DEP[0];
  const T = resumen.obras;
  return {
    STEPS, PRE, inicio: idx(Math.round(casi)), DEPS, DEPD, OBR, TICK,
    total: { obras: T, saldo: Math.round(mill(resumen.saldo_por_ejecutar)), conSaldo: conSaldo.length, sinSaldo: T - conSaldo.length, ctrlObra: Math.round(((resumen.servicios_control || 0) / T) * 10) / 10 },
    txt: {
      n_obr: String(OBR.length),
      corte_mayus: `INFORME A ${corteTexto(meta.corte).toUpperCase()}`,
      mitad: nf.format(resumen.obras_mitad_o_mas),
      sin_pim: nf.format(T - resumen.obras_con_pim),
      dep_top: `S/ ${nf.format(Math.round(depTop[3]))} M en ${depTop[1]}`,
      tests: meta.dbt?.tests ? `PASS=${meta.dbt.tests.pass} · ${(meta.dbt.tests.error || 0) + (meta.dbt.tests.fail || 0)} errores` : 'PASS · 0 errores',
    },
  };
}
