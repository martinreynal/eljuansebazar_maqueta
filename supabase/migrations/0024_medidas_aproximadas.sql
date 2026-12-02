-- Medidas aproximadas: las de referencia (proveedor por tipo y estilo) se marcan para mostrarse como «a confirmar»
alter table public.products add column if not exists dimensions_approx boolean not null default false;
comment on column public.products.dimensions_approx is 'true = medidas aproximadas de referencia, a confirmar (se muestra en la ficha).';
