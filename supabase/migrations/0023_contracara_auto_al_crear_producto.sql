-- Cada producto nuevo nace con su contracara (vacía), cargue quien lo cargue (panel o script).
-- Ojo en cargas masivas: como la fila ya existe, completar la contracara es un UPSERT
-- (on conflict (product_id) do update ...), no "do nothing".
create or replace function public.crear_contracara_vacia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.product_sourcing (product_id) values (new.id) on conflict (product_id) do nothing;
  return new;
end $$;
revoke all on function public.crear_contracara_vacia() from public, anon, authenticated;

drop trigger if exists productos_crean_contracara on public.products;
create trigger productos_crean_contracara after insert on public.products
for each row execute function public.crear_contracara_vacia();

-- Los productos que ya existen y no tenían contracara reciben una vacía.
insert into public.product_sourcing (product_id)
select p.id from public.products p
where not exists (select 1 from public.product_sourcing s where s.product_id = p.id)
on conflict (product_id) do nothing;
