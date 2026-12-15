// Datos de mapa.html: indicadores por departamento y nivel de gobierno, línea de tiempo por año de
// inicio y las obras más grandes ubicadas en su distrito.
import { mill, suma, contar, mediana, r1, nombreObra, oracion, etiqueta, sitio } from './base.mjs';
import { centroDistrito } from './plano.mjs';
import { CUADROS } from './control.mjs';

export const DEPS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25'];
const NIV = { Local: 'L', Regional: 'R', Nacional: 'N' };
export const tiposTop = (obras) => [...contar(obras, (o) => o.tipo2)].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
// Recorte "a la letra" que usan los puntos del mapa: en oración y hasta 95 caracteres.
export const recorte = (s) => { const o = oracion(s); return o.length > 95 ? `${o.slice(0, 93)}…` : o; };

export function porDepartamento(obras, ctrlPorObra) {
  const saldoM = (xs) => mill(suma(xs, (o) => o.saldo));
  // Los 25 siempre, aunque alguno no tenga obras en un informe: los mapas los dibujan a todos.
  const nombres = { ...Object.fromEntries(CUADROS.map((c) => [c[0], c[1]])), ...Object.fromEntries(obras.map((o) => [o.u_dep, o.dep])) };
  return DEPS.map((u) => {
    const xs = obras.filter((o) => o.u_dep === u);
    const top = [...xs].sort((a, b) => b.saldo - a.saldo).slice(0, 3).map((o) => [nombreObra(o, 90), mill(o.saldo), o.avance, sitio(o.dist || o.prov || '')]);
    return [u, nombres[u], xs.length, saldoM(xs), mill(suma(xs, (o) => o.costo)), r1(mediana(xs.map((o) => o.avance))),
      suma(xs, (o) => ctrlPorObra(o)), xs.filter((o) => o.con_pim).length, xs.filter((o) => o.avance >= 90).length, top];
  }).sort((a, b) => b[3] - a[3]);
}

export default function mapa({ obras, control, resumen, meta }) {
  const nctrl = (o) => o.nctrl || 0;
  const DEP = porDepartamento(obras, nctrl);
  const NIVD = {}, CAU = {}, CUM = {}, PROF = {};
  const anioCorte = Number(meta.corte.slice(0, 4));
  const y0 = Math.min(...obras.map((o) => o.ini).filter(Boolean));
  const tipos = tiposTop(obras);
  for (const [u] of DEP) {
    const xs = obras.filter((o) => o.u_dep === u);
    NIVD[u] = {};
    for (const [k, c] of Object.entries(NIV)) {
      const ys = xs.filter((o) => o.nivel === k);
      if (ys.length) NIVD[u][c] = [ys.length, mill(suma(ys, (o) => o.saldo)), suma(ys, nctrl), ys.filter((o) => o.con_pim).length];
    }
    CAU[u] = [...contar(xs, (o) => o.causal)].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => [etiqueta('causas', k), n]);
    const anios = [];
    for (let y = y0; y <= anioCorte; y++) anios.push(y);
    CUM[u] = [anios.map((y) => xs.filter((o) => o.ini && o.ini <= y).length), anios.map((y) => mill(suma(xs.filter((o) => o.ini && o.ini <= y), (o) => o.saldo)))];
    PROF[u] = [[...tipos.map((t) => xs.filter((o) => o.tipo2 === t).length), xs.filter((o) => !tipos.includes(o.tipo2)).length],
      ['Local', 'Regional', 'Nacional'].map((k) => xs.filter((o) => o.nivel === k).length)];
  }
  const DOTS = [];
  for (const o of [...obras].sort((a, b) => b.saldo - a.saldo)) {
    if (DOTS.length >= 90) break;
    const c = o.geo === 'dep_prov_dist' && centroDistrito(o.u_dist);
    if (!c) continue;
    DOTS.push([Math.round(c[0]), Math.round(c[1]), o.u_dep, recorte(o.nombre), mill(o.saldo), o.avance, o.dist, NIV[o.nivel] || o.nivel, nctrl(o)]);
  }
  const T = resumen.obras;
  // Escalas del gráfico de burbujas, redondeadas hacia afuera para que entren todos los departamentos.
  const maxObras = Math.max(...DEP.map((d) => d[2]));
  const saldos = DEP.map((d) => d[3]).filter((v) => v > 0);
  return {
    DEP, NIV: NIVD, CAU, CUM, PROF, DOTS, tipos: [...tipos, 'Otros tipos'],
    y0, y1: anioCorte,
    sinAnio: obras.filter((o) => !o.ini).length,
    nat: [r1(mediana(obras.map((o) => o.avance))), r1(mill(resumen.saldo_por_ejecutar) / T), (resumen.servicios_control || 0) / T, (resumen.obras_con_pim / T) * 100, (resumen.obras_casi_terminadas / T) * 100],
    esc: { obras: Math.ceil((maxObras + 10) / 20) * 20, lgMin: Math.min(80, Math.floor(Math.min(...saldos))), lgMax: Math.max(9000, Math.ceil(Math.max(...saldos) * 1.15)), ctrl: Math.max(...DEP.map((d) => d[6])) },
  };
}
