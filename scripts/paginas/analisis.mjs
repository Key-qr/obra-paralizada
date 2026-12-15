// Datos de analisis.html: causas, avance, tipos de obra, año de inicio, nivel de gobierno y destacados.
import { mill, suma, agrupar, contar, mediana, r1, pct, nf, nf1, monto, milesM, proporcion, parteDe, nombreObra, nombreEntidad, lugar, sitio, etiqueta, NIVEL } from './base.mjs';

export default function analisis({ obras, meta }) {
  const saldoM = (xs) => mill(suma(xs, (o) => o.saldo));
  const total = { obras: obras.length, saldo: saldoM(obras) };
  const porSaldo = (a, b) => b[2] - a[2];

  const causas = [...agrupar(obras, (o) => o.causal)].map(([k, xs]) => [etiqueta('causas', k), xs.length, saldoM(xs)]).sort(porSaldo).slice(0, 12);
  const tipos = [...agrupar(obras, (o) => o.tipo2)].map(([k, xs]) => [etiqueta('tipos', k), xs.length, saldoM(xs), r1(mediana(xs.map((o) => o.avance)))])
    .sort(porSaldo).slice(0, 10);
  const anios = [...agrupar(obras, (o) => o.ini)].sort((a, b) => a[0] - b[0]).map(([y, xs]) => [y, xs.length, saldoM(xs)]);
  const av = Array(10).fill(0);
  obras.forEach((o) => { if (o.avance != null) av[Math.min(9, Math.floor(o.avance / 10))]++; });
  const th = [];
  for (let t = 0; t <= 100; t += 5) { const xs = obras.filter((o) => o.avance != null && o.avance >= t); th.push([t, xs.length, saldoM(xs)]); }

  // Quiz: la causa con más dinero detenido contra las otras grandes.
  const porObras = [...causas].sort((a, b) => b[1] - a[1]);
  const right = causas[0];
  const opts = [...new Map([...causas.slice(0, 3), porObras[0]].map((c) => [c[0], c])).values()]
    .sort((a, b) => b[1] - a[1]).map((c) => c[0]);

  const anioCorte = Number(meta.corte.slice(0, 4));
  const hotY = anios.reduce((m, y) => (y[1] > m[1] ? y : m), anios[0])[0];

  // Nivel de gobierno: % de obras y % del dinero pendiente.
  const niveles = [['Local', 'Municipalidades'], ['Regional', 'Gobiernos regionales'], ['Nacional', 'Gobierno nacional']];
  const gob = niveles.map(([k, n]) => { const xs = obras.filter((o) => o.nivel === k); return { n, o: pct(xs.length, total.obras), s: pct(saldoM(xs), total.saldo) }; });
  gob.forEach((g) => { g.ol = `${nf1.format(g.o)}%`; g.sl = `${nf1.format(g.s)}%`; });
  const masObras = [...gob].sort((a, b) => b.o - a.o)[0];
  const masDinero = [...gob].sort((a, b) => b.s - a.s)[0];
  const sujeto = (g) => (g.n === 'Gobierno nacional' ? 'el Gobierno nacional' : `los ${g.n.toLowerCase()}`).replace('los municipalidades', 'las municipalidades');
  const tiene = (g) => (g.n === 'Gobierno nacional' ? 'tiene' : 'tienen');
  const gobTitulo = masObras === masDinero
    ? `${cap(sujeto(masObras))} ${tiene(masObras)} ${proporcion(masObras.o / 100)} obras y el ${nf.format(Math.round(masDinero.s))}% del dinero`
    : `${cap(sujeto(masObras))} ${tiene(masObras)} ${proporcion(masObras.o / 100)} obras, pero ${sujeto(masDinero)} ${tiene(masDinero)} el ${nf.format(Math.round(masDinero.s))}% del dinero`;

  // Destacados
  const max = (xs, f) => xs.reduce((m, x) => (f(x) > f(m) ? x : m), xs[0]);
  const oSaldo = max(obras, (o) => o.saldo || 0);
  const oVieja = [...obras].filter((o) => o.ini).sort((a, b) => a.ini - b.ini || b.saldo - a.saldo)[0];
  const oCasi = [...obras].filter((o) => o.avance != null && o.avance < 100).sort((a, b) => b.avance - a.avance || b.saldo - a.saldo)[0];
  const [entN, entC] = [...contar(obras, (o) => o.entidad)].sort((a, b) => b[1] - a[1])[0];
  const ent = obras.find((o) => o.entidad === entN);
  const [distU, distC] = [...contar(obras, (o) => o.u_dist)].sort((a, b) => b[1] - a[1])[0];
  const dist = obras.find((o) => o.u_dist === distU);
  const oCtrl = max(obras, (o) => o.nctrl || 0);
  const oPim = max(obras, (o) => o.pim || 0);
  const oSin = max(obras.filter((o) => !o.nctrl), (o) => o.saldo || 0);
  const deps = [...agrupar(obras, (o) => o.dep)].map(([k, xs]) => [k, xs.length, saldoM(xs)]).sort(porSaldo)[0];
  const rec = [
    { k: 'La obra con más dinero pendiente', v: monto(mill(oSaldo.saldo)), n: nombreObra(oSaldo), s: lugar(oSaldo, ['dist', 'dep']) },
    { k: 'La obra de mayor antigüedad', v: `Empezó en ${oVieja.ini}`, n: nombreObra(oVieja), s: `${lugar(oVieja)}. Avance ${nf1.format(oVieja.avance)}%` },
    { k: 'Se paralizó casi terminada', v: `${nf1.format(oCasi.avance)}%`, n: nombreObra(oCasi), s: `${lugar(oCasi)}. Le falta ${monto(mill(oCasi.saldo))}` },
    { k: 'La entidad con más obras paralizadas', v: `${entC} obras`, n: nombreEntidad(entN), s: NIVEL[ent.nivel] || ent.nivel },
    { k: 'El distrito con más obras paralizadas', v: `${distC} obras`, n: sitio(dist.dist), s: lugar(dist, ['prov', 'dep']) },
    { k: 'La obra con más servicios de control', v: `${oCtrl.nctrl} controles`, n: nombreObra(oCtrl), s: lugar(oCtrl) },
    { k: 'La que más presupuesto tiene este año', v: monto(mill(oPim.pim)), n: nombreObra(oPim), s: lugar(oPim, ['dist', 'dep']) },
    { k: 'Mayor monto pendiente sin control', v: monto(mill(oSin.saldo)), n: nombreObra(oSin), s: `${lugar(oSin, ['dist', 'dep'])}. Avance ${nf1.format(oSin.avance)}%` },
    { k: 'El departamento con más dinero paralizado', v: monto(deps[2]), n: deps[0], s: `${deps[1]} obras` },
  ];

  const frecuente = porObras[0];
  const causasNota = frecuente[0] === right[0]
    ? `Causa declarada por la entidad ante la Contraloría. ${right[0]} es la causa más frecuente (${nf.format(right[1])} obras) y también la que tiene más dinero detenido.`
    : `Causa declarada por la entidad ante la Contraloría. Por número de obras, la causa más frecuente es ${articulo(frecuente[0])} (${nf.format(frecuente[1])}); por monto, ${articulo(right[0])}: son menos obras, pero mucho más grandes.`;

  return {
    total, causas, tipos, anios, av, th, opts, hotY, gob, rec,
    right: { c: right[0], n: right[1], titulo: `${cap(articulo(right[0]))} frena ${milesM(right[2], true)}`, monto: milesM(right[2], true), parte: parteDe(right[2] / total.saldo) },
    txt: {
      causas_nota: causasNota,
      mediana_ini: String(mediana(obras.map((o) => o.ini))),
      diez_anios: nf.format(obras.filter((o) => o.ini && o.ini <= anioCorte - 10).length),
      gob_titulo: gobTitulo,
    },
  };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// "Falta de recursos financieros y liquidez" -> "la falta de recursos"
const CORTA = { 'Falta de recursos financieros y liquidez': 'la falta de recursos', 'Incumplimiento de contrato': 'el incumplimiento de contrato' };
function articulo(c) {
  if (CORTA[c]) return CORTA[c];
  const f = /^(falta|deficiencia|disponibilidad|interferencia|discrepancias|controversias)/i.test(c) ? 'la' : /s\b/.test(c.split(' ')[0]) ? 'los' : 'el';
  return `${/^discrepancias|^interferencias|^eventos|^conflictos/i.test(c) ? (/^(discrepancias|interferencias)/i.test(c) ? 'las' : 'los') : f} ${c.charAt(0).toLowerCase()}${c.slice(1)}`;
}
