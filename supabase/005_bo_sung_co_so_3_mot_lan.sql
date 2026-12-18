-- ONE STEP: add the three CS3 rooms + eight equipment types to the existing main state.
-- Back up kths_app_state/main first. No DELETE/TRUNCATE, no reset, no replacement of old state.
-- Existing matching CS3 records are retained, including quantities/status edits.
-- The transaction rolls back on ID/name/room conflicts. Safe to run again without duplicate imports.
begin;
do $cs3_one_step$
declare
  original public.kths_app_state%rowtype;
  doc jsonb;
  addition jsonb;
  existing jsonb;
  new_rooms jsonb := '[{"id":"cs3-room-1","name":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","function":"Thực hành khám nghiệm hiện trường","capacity":30,"operationalStatus":"Tốt","custom":false},{"id":"cs3-room-2","name":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","function":"Phòng thực hành giám định kỹ thuật hình sự","capacity":30,"operationalStatus":"Tốt","custom":false},{"id":"cs3-room-3","name":"Phòng 3 - Cơ sở 3","campus":"Cơ sở 3","function":"Thực hành kỹ thuật phòng, chống tội phạm","capacity":30,"operationalStatus":"Tốt","custom":false}]'::jsonb;
  new_assets jsonb := '[{"id":"CS3-2026-001","name":"Đèn KNHT","model":"NightSearcher - Xuất xứ: Trung Quốc","room":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Chờ xác nhận","category":"Khám nghiệm hiện trường","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 8\nĐánh giá gốc: Khá\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nSerial: JK345663\nNguồn hình thành: Học viện; năm trang bị: 2022\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Bùi Văn Hoàn\nTổ Khám nghiệm hiện trường quản lý"},{"id":"CS3-2026-002","name":"Máy chiếu vật thể","model":"AverVision F50-8M - Xuất xứ: Trung Quốc","room":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","qty":1,"status":"Chờ xác nhận","category":"Khám nghiệm hiện trường","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 9\nĐánh giá gốc: TB\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nSerial: H78392748\nNguồn hình thành: Tự trang cấp; năm trang bị: 2017\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Bùi Văn Hoàn\nTổ Khám nghiệm hiện trường quản lý"},{"id":"CS3-2026-003","name":"Valy KNHT","model":"Xuất xứ: Trung Quốc","room":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","qty":3,"status":"Chờ xác nhận","category":"Khám nghiệm hiện trường","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 10\nĐánh giá gốc: Kém\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nModel chưa được kê khai trong Excel.\nNguồn hình thành: Học viện; năm trang bị: 2019\nĐơn vị tính: Cái; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Dùng chung\nTổ Khám nghiệm hiện trường quản lý"},{"id":"CS3-2026-004","name":"Máy VSC 40HD + máy tính để bàn Dell","model":"VSC 40HD - Xuất xứ: Anh","room":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Chờ xác nhận","category":"Giám định kỹ thuật hình sự","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 13\nĐánh giá gốc: Không SD được\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nĐề xuất thanh lý trong Excel; chưa phải quyết định thanh lý.\nSerial: HD1235990\nNguồn hình thành: Học viện; năm trang bị: 2018\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Nguyễn Thị Yến\nTổ Giám định kỹ thuật hình sự quản lý"},{"id":"CS3-2026-005","name":"Tủ xấy cho Ninhydrin, DFO","model":"DFC100A - Xuất xứ: Mỹ","room":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Tốt","category":"Giám định kỹ thuật hình sự","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 14\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Trần Quyết\nTổ Giám định kỹ thuật hình sự quản lý"},{"id":"CS3-2026-006","name":"Bộ xông iot","model":"FUM250 - Xuất xứ: Mỹ","room":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Tốt","category":"Giám định kỹ thuật hình sự","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 15\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Trần Quyết\nTổ Giám định kỹ thuật hình sự quản lý"},{"id":"CS3-2026-007","name":"Hệ thống nâng cao chất lượng hình ảnh video","model":"TS 64 - Xuất xứ: Anh","room":"Phòng 3 - Cơ sở 3","campus":"Cơ sở 3","qty":1,"status":"Tốt","category":"Phương tiện kỹ thuật phòng, chống tội phạm","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 18\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: HT; loại tài sản: Tài sản đặc biệt\nCán bộ quản lý theo Excel: Lê Văn Tùng\nTổ Kỹ thuật phòng, chống tội phạm quản lý"},{"id":"CS3-2026-008","name":"Máy tính xách tay kèm theo hệ thống nâng cao chất lượng hình ảnh video","model":"AORUS 16X (X6LAG) - Xuất xứ: Đài Loan","room":"Phòng 3 - Cơ sở 3","campus":"Cơ sở 3","qty":1,"status":"Tốt","category":"Phương tiện kỹ thuật phòng, chống tội phạm","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 19\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: Chiếc; loại tài sản: Tài sản đặc biệt\nCán bộ quản lý theo Excel: Lê Văn Tùng\nTổ Kỹ thuật phòng, chống tội phạm quản lý"}]'::jsonb;
begin
  select * into original from public.kths_app_state where id='main' for update;
  if not found then raise exception 'Không có dòng main trong kths_app_state. Không thay đổi dữ liệu.'; end if;
  doc:=original.document;
  if jsonb_typeof(doc->'rooms') is distinct from 'array'
     or jsonb_typeof(doc->'inventory') is distinct from 'array'
     or jsonb_typeof(doc->'loans') is distinct from 'array' then
    raise exception 'Dữ liệu không đúng cấu trúc; không cập nhật.';
  end if;
  doc:=jsonb_set(doc,'{rooms}',coalesce((
    select jsonb_agg(item || jsonb_build_object(
      'campus',case when item->>'campus' in ('Cơ sở 3','Cơ sở 4') then item->>'campus'
                    when item->>'name' like '%Cơ sở 3%' then 'Cơ sở 3' else 'Cơ sở 4' end,
      'function',case item->>'function'
        when 'Trung tâm KTPCTP' then 'Phòng thực hành kỹ thuật phòng, chống tội phạm'
        when 'Thực hành giám định KTHS' then 'Phòng thực hành giám định kỹ thuật hình sự'
        when 'Thực hành KNHT' then 'Thực hành khám nghiệm hiện trường'
        else coalesce(item->>'function','') end
    ) order by n)
    from jsonb_array_elements(doc->'rooms') with ordinality as records(item,n)
  ),'[]'::jsonb));
  for addition in select value from jsonb_array_elements(new_rooms) loop
    if exists(select 1 from jsonb_array_elements(doc->'rooms') r
      where r->>'id'=addition->>'id' and r->>'name' is distinct from addition->>'name') then
      raise exception 'Xung đột mã phòng %; toàn bộ giao dịch được hủy.',addition->>'id';
    end if;
    if exists(select 1 from jsonb_array_elements(doc->'rooms') r
      where r->>'name'=addition->>'name' and r->>'campus' is distinct from 'Cơ sở 3') then
      raise exception 'Phòng % đang được gắn với cơ sở khác; cần đối chiếu.',addition->>'name';
    end if;
    if not exists(select 1 from jsonb_array_elements(doc->'rooms') r where r->>'id'=addition->>'id' or r->>'name'=addition->>'name') then
      doc:=jsonb_set(doc,'{rooms}',(doc->'rooms')||jsonb_build_array(addition));
    end if;
  end loop;
  doc:=jsonb_set(doc,'{inventory}',coalesce((
    select jsonb_agg(item || jsonb_build_object('campus',coalesce(
      (select r->>'campus' from jsonb_array_elements(doc->'rooms') r where r->>'name'=item->>'room' limit 1),
      case when item->>'campus' in ('Cơ sở 3','Cơ sở 4') then item->>'campus'
           when item->>'room' like '%Cơ sở 3%' then 'Cơ sở 3' else 'Cơ sở 4' end
    )) order by n)
    from jsonb_array_elements(doc->'inventory') with ordinality as records(item,n)
  ),'[]'::jsonb));
  for addition in select value from jsonb_array_elements(new_assets) loop
    select a into existing from jsonb_array_elements(doc->'inventory') a where a->>'id'=addition->>'id' limit 1;
    if found then
      if existing->>'name' is distinct from addition->>'name' or existing->>'room' is distinct from addition->>'room' then
        raise exception 'Xung đột mã phương tiện %; toàn bộ giao dịch được hủy.',addition->>'id';
      end if;
    elsif not exists(select 1 from jsonb_array_elements(doc->'inventory') a where
      a->>'name'=addition->>'name' and a->>'model'=addition->>'model' and a->>'room'=addition->>'room') then
      doc:=jsonb_set(doc,'{inventory}',(doc->'inventory')||jsonb_build_array(addition));
    end if;
  end loop;
  if doc is distinct from original.document then
    doc:=doc || jsonb_build_object('version',original.version+1,'updatedAt',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
    update public.kths_app_state set document=doc,version=original.version+1,updated_at=now() where id='main';
  end if;
end $cs3_one_step$;
commit;
-- Expected after importing the unchanged original catalog: CS3=3 rooms,8 types,14 units; CS4=5,72,178.
select campus,
  (select count(*) from jsonb_array_elements(s.document->'rooms') r where r->>'campus'=campus) as rooms,
  (select count(*) from jsonb_array_elements(s.document->'inventory') a where a->>'campus'=campus) as equipment_types,
  (select coalesce(sum((a->>'qty')::integer),0) from jsonb_array_elements(s.document->'inventory') a where a->>'campus'=campus) as quantity
from public.kths_app_state s cross join (values('Cơ sở 3'),('Cơ sở 4')) as campuses(campus)
where s.id='main';
