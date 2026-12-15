// Datos de comparar.html: lo mismo que el mapa por departamento, más causas y la curva por año de inicio.
import mapa from './mapa.mjs';

// Mismo orden que scripts/build_puntos.mjs (índice de causa 0-5 de cada punto).
const CAUSAS = ['Incumplimiento de contrato', 'Falta de recursos financieros y liquidez', 'Discrepancias, controversias y arbitraje', 'Deficiencia en el expediente técnico', 'Abandono de obra'];

export default function comparar(datos) {
  const m = mapa(datos);
  const { obras } = datos;
  const CUM = {}, PROF = {};
  for (const d of m.DEP) {
    const u = d[0];
    const xs = obras.filter((o) => o.u_dep === u);
    CUM[u] = m.CUM[u][0];
    PROF[u] = [[...CAUSAS.map((c) => xs.filter((o) => o.causal === c).length), xs.filter((o) => !CAUSAS.includes(o.causal)).length], ...m.PROF[u]];
  }
  // Cinco marcas en el eje de años: cada cinco desde la más antigua y la última en el año del corte.
  const ticks = m.y1 - m.y0 >= 17 ? [0, 5, 10, 15].map((k) => m.y0 + k).concat(m.y1) : [0, 1, 2, 3, 4].map((i) => Math.round(m.y0 + ((m.y1 - m.y0) * i) / 4));
  return {
    DEP: m.DEP.map((d) => d.slice(0, 9)), CUM, PROF, y0: m.y0, y1: m.y1, ticks,
    txt: Object.fromEntries(ticks.map((t, i) => [`t${i}`, String(t)])),
  };
}
