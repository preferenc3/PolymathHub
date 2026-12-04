begin;

alter table polymath_private.catalog_items
  drop constraint catalog_items_kind_check,
  add constraint catalog_items_kind_check check (kind in ('domain','topic','lesson','lab','question')),
  add column illustration text not null default '' check (illustration in ('','computing','languages','database','counting'));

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
  item_illustration text := coalesce(p_item->>'illustration','');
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
      (item_kind = 'lab' and kind in ('domain','topic')) or
      (item_kind = 'question' and kind in ('topic','lesson','lab'))
    )
  ) then raise exception 'Invalid parent'; end if;
  if item_id is null then
    insert into polymath_private.catalog_items(kind,parent,title,body,example,answer,published,discipline,illustration)
    values(item_kind,parent_id,item_title,item_body,item_example,item_answer,is_published,item_discipline,item_illustration) returning id into item_id;
  else
    update polymath_private.catalog_items set title=item_title,body=item_body,example=item_example,
      answer=item_answer,discipline=item_discipline,illustration=item_illustration,published=is_published,revision=revision+1
      where id=item_id and id not in ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002') and kind=item_kind and parent is not distinct from parent_id and revision=(p_item->>'revision')::integer;
    if not found then return null; end if;
  end if;
  return item_id;
end $$;

-- Presentation keys contain public display settings only.
create table polymath_private.catalog_preferences (
  key text primary key check (length(key) between 1 and 512),
  value jsonb not null,
  revision integer not null default 1
);
alter table polymath_private.catalog_preferences enable row level security;
revoke all on polymath_private.catalog_preferences from public, anon, authenticated;

create function public.polymath_catalog_preferences()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(key, jsonb_build_object('value',value,'revision',revision)),'{}')
  from polymath_private.catalog_preferences
$$;

create function public.polymath_catalog_prefer(p_key text,p_value jsonb,p_revision integer)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((public.polymath_admin_accounts(1,'',true)->>'allowed')::boolean,false) is not true then
    raise insufficient_privilege;
  end if;
  if p_key is null or length(p_key) > 512 or p_revision is null or p_revision < 0 or p_value is null then
    raise exception 'Invalid catalog preference';
  end if;
  if p_key like 'order:%' then
    if jsonb_typeof(p_value) <> 'array' or jsonb_array_length(p_value) > 600 or exists (
      select 1 from jsonb_array_elements(p_value) entry
      where jsonb_typeof(entry) <> 'string' or length(entry #>> '{}') > 128
    ) then raise exception 'Invalid catalog order'; end if;
  elsif p_key = 'appearance' then
    if jsonb_typeof(p_value) <> 'object' or coalesce(p_value->>'palette','') not in ('','forest','plum','ocean','clay')
      or coalesce(p_value->>'illustration','') not in ('','computing','languages','database','counting')
      or length(coalesce(p_value->>'image','')) > 420000
      or (coalesce(p_value->>'image','') <> '' and p_value->>'image' !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$')
      or p_value - array['palette','illustration','image'] <> '{}'::jsonb
    then raise exception 'Invalid catalog appearance'; end if;
  else
    raise exception 'Unknown catalog preference';
  end if;
  if p_revision = 0 then
    insert into polymath_private.catalog_preferences(key,value) values (p_key,p_value) on conflict do nothing;
  else
    update polymath_private.catalog_preferences set value=p_value,revision=revision+1
    where key=p_key and revision=p_revision;
  end if;
  return found;
end $$;
revoke all on function public.polymath_catalog_preferences(),public.polymath_catalog_prefer(text,jsonb,integer) from public, anon, authenticated;
grant execute on function public.polymath_catalog_preferences() to anon, authenticated;
grant execute on function public.polymath_catalog_prefer(text,jsonb,integer) to authenticated;
commit;
