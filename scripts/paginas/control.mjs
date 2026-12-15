// Datos de control.html: los servicios de control (Anexo N.° 02) cruzados con las obras.
import { mill, suma, agrupar, contar, mediana, pct, nf, nf1, monto, falta, nombreObra, nombreEntidad, etiqueta } from './base.mjs';

// Posición de cada departamento en el mapa de cuadros: [ubigeo, nombre, abreviatura, columna, fila]
export const CUADROS = [["24","Tumbes","TUM",0,0],["20","Piura","PIU",0,1],["06","Cajamarca","CAJ",1,1],["01","Amazonas","AMA",2,1],["16","Loreto","LOR",3,1],["14","Lambayeque","LAM",0,2],["13","La Libertad","LIB",1,2],["22","San Martín","SMA",2,2],["25","Ucayali","UCA",3,2],["02","Áncash","ANC",1,3],["10","Huánuco","HUC",2,3],["19","Pasco","PAS",3,3],["07","Callao","CAL",0,4],["15","Lima","LIM",1,4],["12","Junín","JUN",2,4],["08","Cusco","CUS",3,4],["17","Madre de Dios","MDD",4,4],["11","Ica","ICA",1,5],["09","Huancavelica","HVC",2,5],["03","Apurímac","APU",3,5],["21","Puno","PUN",4,5],["05","Ayacucho","AYA",2,6],["04","Arequipa","ARE",3,6],["18","Moquegua","MOQ",4,6],["23","Tacna","TAC",4,7]];
// Las cinco acciones de la matriz año por tipo de acción.
const MATRIZ = ['Control concurrente', 'Orientación de oficio', 'Visita de control', 'Acción simultánea', 'Control preventivo a las obras públicas paralizadas'];
const ACCION = { 'Control preventivo a las obras públicas paralizadas': 'Control preventivo a obras paralizadas' };
// Cómo se nombra cada causa dentro de una oración.
const FRASE = {
  'Discrepancias, controversias y arbitraje': 'las obras en arbitraje',
  'Falta de recursos financieros y liquidez': 'las paralizadas por falta de presupuesto',
  'Incumplimiento de contrato': 'las paralizadas por incumplimiento de contrato',
  'Disponibilidad de terreno': 'las que esperan la disponibilidad del terreno',
  'Deficiencia en el expediente técnico': 'las que tienen un expediente técnico deficiente',
};

export default function control({ obras, control: ctrl }) {
  const O = new Map(obras.map((o) => [String(o.id), o]));
  const revisadas = obras.filter((o) => o.nctrl > 0);
  const sin = obras.filter((o) => !o.nctrl);

  const deps = CUADROS.map(([u, ...resto]) => {
    const os = obras.filter((o) => o.u_dep === u);
    const sv = ctrl.filter((c) => O.get(String(c.id))?.u_dep === u).length;
    return [u, ...resto, sv, os.length, os.filter((o) => o.nctrl > 0).length];
  });

  const acc = [...contar(ctrl, (c) => c.accion)].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => [ACCION[k] || k, n]);
  const anios = [...new Set(ctrl.map((c) => c.anio).filter(Boolean))].sort((a, b) => a - b);
  const oci = (c) => /institucional/i.test(c.organo_tipo || '');
  const years = anios.map((y) => { const xs = ctrl.filter((c) => c.anio === y); const a = xs.filter(oci).length; return [y, xs.length, a, xs.length - a]; });
  const mat = MATRIZ.map((k) => anios.map((y) => ctrl.filter((c) => c.accion === k && c.anio === y).length));

  const gaps = new Map(), gv = [];
  for (const c of ctrl) {
    const o = O.get(String(c.id));
    if (!o || !o.ini || !c.anio) continue;
    gv.push(c.anio - o.ini);
    const g = Math.max(-3, Math.min(15, c.anio - o.ini));
    gaps.set(g, (gaps.get(g) || 0) + 1);
  }
  const gap = [...gaps].sort((a, b) => a[0] - b[0]);

  const tramos = [[0, '0'], [1, '1'], [2, '2'], [5, '3-5'], [10, '6-10'], [20, '11-20'], [Infinity, '21+']];
  const hist = tramos.map(([hasta, l], i) => [obras.filter((o) => { const n = o.nctrl || 0; return n <= hasta && n > (i ? tramos[i - 1][0] : -1); }).length, l]);

  const cortes = [[1e6, 'Menos de S/ 1 M'], [5e6, 'S/ 1-5 M'], [2e7, 'S/ 5-20 M'], [1e8, 'S/ 20-100 M'], [Infinity, 'Más de S/ 100 M']];
  const sizes = cortes.map(([hasta, l], i) => {
    const xs = obras.filter((o) => (o.saldo || 0) < hasta && (o.saldo || 0) >= (i ? cortes[i - 1][0] : -Infinity));
    return [l, xs.length, pct(xs.filter((o) => o.nctrl > 0).length, xs.length)];
  });

  const causas = [...agrupar(obras, (o) => o.causal)].filter(([k, xs]) => xs.length >= 40 && k !== 'Otros')
    .map(([k, xs]) => [k, pct(xs.filter((o) => o.nctrl > 0).length, xs.length)]).sort((a, b) => b[1] - a[1]);
  const masComun = [...agrupar(obras, (o) => o.causal)].sort((a, b) => b[1].length - a[1].length)[0][0];
  const frase = (k) => FRASE[k] || `las paralizadas por "${k.toLowerCase()}"`;
  const cTop = causas[0], cComun = causas.find((c) => c[0] === masComun);
  const causasNota = cTop[0] === masComun
    ? `${cap(frase(cTop[0]))}, la causa más común, son también las más revisadas (${Math.round(cTop[1])}%).`
    : `${cap(frase(cTop[0]))} son las más revisadas (${Math.round(cTop[1])}%); ${frase(masComun)}, la causa más común, llegan al ${Math.round(cComun[1])}%.`;

  const ent = [...contar(ctrl, (c) => c.entidad)].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => [nombreEntidad(k), n]);

  const med = (xs, f) => mediana(xs.map(f));
  const p = (xs, f) => pct(xs.filter(f).length, xs.length);
  const r2 = (x) => Math.round(x * 100) / 100;
  const mir = [
    ['Avance mediano', med(revisadas, (o) => o.avance), med(sin, (o) => o.avance), '%'],
    ['Costo mediano', r2(med(revisadas, (o) => o.costo / 1e6)), r2(med(sin, (o) => o.costo / 1e6)), 'M'],
    ['Lo que les falta (mediana)', r2(med(revisadas, (o) => o.saldo / 1e6)), r2(med(sin, (o) => o.saldo / 1e6)), 'M'],
    ['Al 90% o más', p(revisadas, (o) => o.avance >= 90), p(sin, (o) => o.avance >= 90), '%'],
    ['Con presupuesto este año', p(revisadas, (o) => o.con_pim), p(sin, (o) => o.con_pim), '%'],
    ['En la lista priorizada', p(revisadas, (o) => o.prior), p(sin, (o) => o.prior), '%'],
  ];

  const masRev = [...obras].sort((a, b) => (b.nctrl || 0) - (a.nctrl || 0)).slice(0, 5)
    .map((o) => [nombreObra(o), o.nctrl, `${o.dep} · falta ${falta(o.saldo)}`]);
  const sinCtrl = [...sin].sort((a, b) => b.saldo - a.saldo).slice(0, 5)
    .map((o) => [nombreObra(o), monto(mill(o.saldo)), `${o.dep} · ${nf1.format(o.avance)}% de avance`]);

  const tipos = contar(ctrl, (c) => c.tipo);
  const tot = ctrl.length;
  const pano = ['Control simultáneo', 'Control posterior', 'Control previo'].map((k, i) => {
    const n = tipos.get(k) || 0;
    return { n: nf.format(n), l: ['Simultáneo', 'Posterior', 'Previo'][i], g: Math.max(n, Math.round(tot * 0.087)), p: `${k.replace('Control ', '').replace(/^./, (c) => c.toUpperCase())}: ${nf.format(n)} servicios, ${nf1.format((n / tot) * 100)}%${i ? '' : ' del total'}` };
  });

  return {
    deps, acc, years, mat, matN: MATRIZ.map((k) => ACCION[k] || k), gap, gapMed: mediana(gv), hist, sizes,
    causas: causas.map(([k, v]) => [etiqueta('causas', k), v]), ent, mir, masRev, sinCtrl, pano,
    c: [tot, revisadas.length, sin.length, ctrl.filter((c) => c.url).length],
    txt: {
      pct_simultaneo: `${Math.round(((tipos.get('Control simultáneo') || 0) / tot) * 100)}%`,
      mas_20: nf.format(hist[6][0]),
      sin_ctrl: nf.format(sin.length),
      causas_nota: causasNota,
    },
  };
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
