// Datos de metodo.html: la consola de ejemplo muestra la corrida real del último informe.
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, nf, corteTexto } from './base.mjs';

export default function metodo({ resumen, meta }) {
  const kb = (f) => { try { return nf.format(Math.round(statSync(join(ROOT, 'web/data', f)).size / 1024)); } catch { return '?'; } };
  const [y, m] = meta.corte.split('-').map(Number);
  const pim = Object.entries(meta.columnas || {}).find(([, v]) => v === 'pim_anual');
  const modelos = Object.fromEntries((meta.dbt?.modelos || []).map((x) => [x.nombre, x.segundos]));
  const t = meta.dbt?.tests || {};
  return {
    corte: meta.corte,
    fecha: `${meta.corte}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`,
    a1: meta.archivo || `anexo01_${meta.corte}.xlsx`,
    a2: meta.control?.archivo || `anexo02_${meta.corte}.xlsx`,
    sha: (meta.sha256 || '').slice(0, 16),
    hoja: meta.hoja || 'Data',
    fila: (meta.fila_cabecera || 0) + 1,
    pim: (pim ? pim[0] : `PIM ${y}`).replace(/\s+/g, ' '),
    obras: nf.format(resumen.obras),
    servicios: nf.format(resumen.servicios_control || 0),
    geo: nf.format(resumen.geo_distrito || 0),
    kbObras: kb('obras.json'), kbControl: kb('control.json'),
    seg: ['stg_obras', 'stg_control', 'int_obras_geo', 'fct_obras', 'fct_control', 'agg_resumen'].map((k) => (modelos[k] ?? 0).toFixed(2)),
    tests: `PASS=${t.pass ?? 0} WARN=${t.warn ?? 0} ERROR=${(t.error ?? 0) + (t.fail ?? 0)}`,
    txt: { corte_base: corteTexto(meta.corte) },
  };
}
