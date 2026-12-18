-- Run after backing up the live main row in kths_app_state.
-- Adds campus labels and 3 rooms only; does not import pending CS3 equipment.
-- Preserves all existing rooms, IDs, loans, counters, events and equipment quantities.
begin;
do $$
declare
  current_row public.kths_app_state%rowtype;
  doc jsonb;
  room jsonb;
  additions jsonb := '[
    {"id":"cs3-room-1","name":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","function":"Thực hành khám nghiệm hiện trường","capacity":30,"operationalStatus":"Tốt","custom":false},
    {"id":"cs3-room-2","name":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","function":"Thực hành giám định KTHS","capacity":30,"operationalStatus":"Tốt","custom":false},
    {"id":"cs3-room-3","name":"Phòng 3 - Cơ sở 3","campus":"Cơ sở 3","function":"Thực hành kỹ thuật phòng, chống tội phạm","capacity":30,"operationalStatus":"Tốt","custom":false}
  ]'::jsonb;
begin
  select * into current_row from public.kths_app_state where id = 'main' for update;
  if not found then raise exception 'Chưa có dữ liệu main. Hãy mở ứng dụng để khởi tạo trước.'; end if;
  doc := current_row.document;
  if jsonb_typeof(doc->'rooms') is distinct from 'array'
     or jsonb_typeof(doc->'inventory') is distinct from 'array' then
    raise exception 'Cấu trúc dữ liệu không hợp lệ; không thay đổi.';
  end if;
  doc := jsonb_set(doc, '{rooms}', coalesce((
    select jsonb_agg(case when item->>'campus' in ('Cơ sở 3','Cơ sở 4') then item
      else item || jsonb_build_object('campus',case when item->>'name' like '%Cơ sở 3%' then 'Cơ sở 3' else 'Cơ sở 4' end) end order by n)
    from jsonb_array_elements(doc->'rooms') with ordinality as r(item,n)
  ), '[]'::jsonb));
  for room in select value from jsonb_array_elements(additions) loop
    if exists (select 1 from jsonb_array_elements(doc->'rooms') r
      where r->>'id'=room->>'id' and r->>'name'<>room->>'name') then
      raise exception 'Mã phòng % bị trùng. Không thay đổi.', room->>'id';
    end if;
    if not exists (select 1 from jsonb_array_elements(doc->'rooms') r
      where r->>'id'=room->>'id' or r->>'name'=room->>'name') then
      doc := jsonb_set(doc, '{rooms}', (doc->'rooms') || jsonb_build_array(room));
    end if;
  end loop;
  doc := jsonb_set(doc, '{inventory}', coalesce((
    select jsonb_agg(item || jsonb_build_object('campus',coalesce(
      (select r->>'campus' from jsonb_array_elements(doc->'rooms') r where r->>'name'=item->>'room' limit 1),
      case when item->>'campus' in ('Cơ sở 3','Cơ sở 4') then item->>'campus' else 'Cơ sở 4' end
    )) order by n)
    from jsonb_array_elements(doc->'inventory') with ordinality as a(item,n)
  ), '[]'::jsonb));
  if doc is distinct from current_row.document then
    doc := doc || jsonb_build_object('version',current_row.version+1,'updatedAt',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
    update public.kths_app_state set document=doc, version=current_row.version+1, updated_at=now() where id='main';
  end if;
end $$;
commit;
select r->>'campus' as campus, count(*) as rooms
from public.kths_app_state, jsonb_array_elements(document->'rooms') r
where id='main' group by r->>'campus';
