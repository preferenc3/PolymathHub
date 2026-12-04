begin;

alter table polymath_private.catalog_items
  drop constraint catalog_items_kind_check,
  add constraint catalog_items_kind_check check (kind in ('domain','topic','lesson','question')),
  add column discipline text not null default '' check (length(discipline) <= 80);

update polymath_private.catalog_items set discipline = case
  when id = '00000000-0000-4000-8000-000000000002' then 'Limbi Străine & Comunicare'
  else 'Informatică și Programare' end
where kind = 'domain';

-- Refresh the view projection so public catalog responses include the new column.
create or replace view polymath_private.visible_catalog as
with recursive visible as (
  select i.* from polymath_private.catalog_items i where parent is null and published
  union all
  select i.* from polymath_private.catalog_items i join visible v on i.parent = v.id where i.published
)
select * from visible;

create or replace function public.polymath_catalog_save(p_item jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  item_id uuid := (p_item->>'id')::uuid;
  parent_id uuid := (p_item->>'parent')::uuid;
  item_kind text := p_item->>'kind';
  item_discipline text := case when item_kind = 'domain' then
    coalesce(nullif(trim(p_item->>'discipline'),''),'Informatică și Programare') else '' end;
  item_title text := trim(p_item->>'title');
  item_body text := trim(coalesce(p_item->>'body',''));
  item_example text := trim(coalesce(p_item->>'example',''));
  item_answer text := trim(coalesce(p_item->>'answer',''));
  is_published boolean := (p_item->>'published')::boolean;
begin
  if coalesce((public.polymath_admin_accounts(1,'',true)->>'allowed')::boolean,false) is not true then
    raise insufficient_privilege;
  end if;
  if item_kind <> 'domain' and not exists (
    select 1 from polymath_private.catalog_items where id = parent_id and (
      (item_kind = 'topic' and kind = 'domain') or
      (item_kind = 'lesson' and kind = 'topic') or
      (item_kind = 'question' and kind in ('topic','lesson'))
    )
  ) then raise exception 'Invalid parent'; end if;
  if item_id is null then
    insert into polymath_private.catalog_items(kind,parent,title,body,example,answer,published,discipline)
    values(item_kind,parent_id,item_title,item_body,item_example,item_answer,is_published,item_discipline) returning id into item_id;
  else
    update polymath_private.catalog_items set title=item_title,body=item_body,example=item_example,
      answer=item_answer,discipline=item_discipline,published=is_published,revision=revision+1
      where id=item_id and id not in ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002') and kind=item_kind and parent is not distinct from parent_id and revision=(p_item->>'revision')::integer;
    if not found then return null; end if;
  end if;
  return item_id;
end $$;

-- Built-in content keeps its IDs and study progress when withdrawn.
create table polymath_private.catalog_hidden (
  key text primary key check (length(key) between 1 and 512 and key ~ '^(domain|topic|lesson):.+$')
);
alter table polymath_private.catalog_hidden enable row level security;
revoke all on polymath_private.catalog_hidden from public, anon, authenticated;

create function public.polymath_catalog_hidden()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(key order by key),'[]') from polymath_private.catalog_hidden
$$;

create function public.polymath_catalog_set_hidden(p_key text,p_hidden boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((public.polymath_admin_accounts(1,'',true)->>'allowed')::boolean,false) is not true then
    raise insufficient_privilege;
  end if;
  if p_hidden is null or p_key is null or length(p_key) > 512 or p_key !~ '^(domain|topic|lesson):.+$' then
    raise exception 'Invalid catalog visibility key';
  end if;
  if p_hidden then
    insert into polymath_private.catalog_hidden(key) values(p_key) on conflict do nothing;
  else
    delete from polymath_private.catalog_hidden where key = p_key;
  end if;
end $$;
revoke all on function public.polymath_catalog_hidden(), public.polymath_catalog_set_hidden(text,boolean) from public, anon, authenticated;
grant execute on function public.polymath_catalog_hidden() to anon, authenticated;
grant execute on function public.polymath_catalog_set_hidden(text,boolean) to authenticated;
commit;
