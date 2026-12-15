-- Servicios de control con la ubicación y el nombre de la obra a la que se refieren.
-- Una base puede traer dos obras con el mismo código Infobras (la de setiembre 2026 trae 2).
-- El cruce se hace contra una sola obra por código, la de mayor saldo, para no duplicar servicios.
with obra_por_codigo as (
    select *
    from {{ ref('fct_obras') }}
    where codigo_infobras is not null
    qualify row_number() over (partition by codigo_infobras order by saldo_por_ejecutar desc nulls last, obra_sk) = 1
)

select
    c.control_sk,
    c.codigo_infobras,
    o.obra_sk,
    o.nombre_obra,
    o.ubigeo_departamento,
    o.departamento,
    c.tipo_control,
    c.tipo_accion,
    c.entidad_auditada,
    c.anio_emision,
    c.tipo_organo,
    c.organo_auditor,
    c.servicio,
    c.estado,
    c.numero_informe,
    c.titulo_informe,
    c.url_informe,
    c.url_resumen
from {{ ref('stg_control') }} c
left join obra_por_codigo o on o.codigo_infobras = c.codigo_infobras
