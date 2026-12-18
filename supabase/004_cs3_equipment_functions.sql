-- Backup kths_app_state/main, run 003_campuses_cs3.sql first, then this file.
-- Adds 8 equipment types / 14 units once; preserves existing inventory, loans and counters.
-- Four source assessments need review; Chờ xác nhận is not lendable.
begin;
do $cs3_inventory_migration$
declare
  current_row public.kths_app_state%rowtype;
  doc jsonb;
  item jsonb;
  additions jsonb := '[{"id":"CS3-2026-001","name":"Đèn KNHT","model":"NightSearcher - Xuất xứ: Trung Quốc","room":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Chờ xác nhận","category":"Khám nghiệm hiện trường","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 8\nĐánh giá gốc: Khá\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nSerial: JK345663\nNguồn hình thành: Học viện; năm trang bị: 2022\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Bùi Văn Hoàn\nTổ Khám nghiệm hiện trường quản lý"},{"id":"CS3-2026-002","name":"Máy chiếu vật thể","model":"AverVision F50-8M - Xuất xứ: Trung Quốc","room":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","qty":1,"status":"Chờ xác nhận","category":"Khám nghiệm hiện trường","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 9\nĐánh giá gốc: TB\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nSerial: H78392748\nNguồn hình thành: Tự trang cấp; năm trang bị: 2017\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Bùi Văn Hoàn\nTổ Khám nghiệm hiện trường quản lý"},{"id":"CS3-2026-003","name":"Valy KNHT","model":"Xuất xứ: Trung Quốc","room":"Phòng 1 - Cơ sở 3","campus":"Cơ sở 3","qty":3,"status":"Chờ xác nhận","category":"Khám nghiệm hiện trường","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 10\nĐánh giá gốc: Kém\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nModel chưa được kê khai trong Excel.\nNguồn hình thành: Học viện; năm trang bị: 2019\nĐơn vị tính: Cái; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Dùng chung\nTổ Khám nghiệm hiện trường quản lý"},{"id":"CS3-2026-004","name":"Máy VSC 40HD + máy tính để bàn Dell","model":"VSC 40HD - Xuất xứ: Anh","room":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Chờ xác nhận","category":"Giám định kỹ thuật hình sự","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 13\nĐánh giá gốc: Không SD được\nChưa được xác nhận trạng thái trong app; chưa cho mượn.\nĐề xuất thanh lý trong Excel; chưa phải quyết định thanh lý.\nSerial: HD1235990\nNguồn hình thành: Học viện; năm trang bị: 2018\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Nguyễn Thị Yến\nTổ Giám định kỹ thuật hình sự quản lý"},{"id":"CS3-2026-005","name":"Tủ xấy cho Ninhydrin, DFO","model":"DFC100A - Xuất xứ: Mỹ","room":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Tốt","category":"Giám định kỹ thuật hình sự","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 14\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Trần Quyết\nTổ Giám định kỹ thuật hình sự quản lý"},{"id":"CS3-2026-006","name":"Bộ xông iot","model":"FUM250 - Xuất xứ: Mỹ","room":"Phòng 2 - Cơ sở 3","campus":"Cơ sở 3","qty":2,"status":"Tốt","category":"Giám định kỹ thuật hình sự","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 15\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: Bộ; loại tài sản: Chuyên dùng\nCán bộ quản lý theo Excel: Trần Quyết\nTổ Giám định kỹ thuật hình sự quản lý"},{"id":"CS3-2026-007","name":"Hệ thống nâng cao chất lượng hình ảnh video","model":"TS 64 - Xuất xứ: Anh","room":"Phòng 3 - Cơ sở 3","campus":"Cơ sở 3","qty":1,"status":"Tốt","category":"Phương tiện kỹ thuật phòng, chống tội phạm","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 18\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: HT; loại tài sản: Tài sản đặc biệt\nCán bộ quản lý theo Excel: Lê Văn Tùng\nTổ Kỹ thuật phòng, chống tội phạm quản lý"},{"id":"CS3-2026-008","name":"Máy tính xách tay kèm theo hệ thống nâng cao chất lượng hình ảnh video","model":"AORUS 16X (X6LAG) - Xuất xứ: Đài Loan","room":"Phòng 3 - Cơ sở 3","campus":"Cơ sở 3","qty":1,"status":"Tốt","category":"Phương tiện kỹ thuật phòng, chống tội phạm","custom":false,"note":"Nguồn: Thông kê phương tiện thực hành Khoa KTHS cơ sở chính 2026.xlsx; Sheet1 dòng 19\nĐánh giá gốc: Tốt\nNguồn hình thành: Đề án 29; năm trang bị: 2026\nĐơn vị tính: Chiếc; loại tài sản: Tài sản đặc biệt\nCán bộ quản lý theo Excel: Lê Văn Tùng\nTổ Kỹ thuật phòng, chống tội phạm quản lý"}]'::jsonb;
  room_count integer;
begin
  select * into current_row from public.kths_app_state where id='main' for update;
  if not found then raise exception 'Không có dữ liệu main.'; end if;
  doc := current_row.document;
  if jsonb_typeof(doc->'rooms') is distinct from 'array' or jsonb_typeof(doc->'inventory') is distinct from 'array' then
    raise exception 'Cấu trúc dữ liệu không hợp lệ.';
  end if;
  select count(distinct r->>'name') into room_count from jsonb_array_elements(doc->'rooms') r
    where r->>'name' in ('Phòng 1 - Cơ sở 3','Phòng 2 - Cơ sở 3','Phòng 3 - Cơ sở 3') and r->>'campus'='Cơ sở 3';
  if room_count<>3 then raise exception 'Cần chạy 003_campuses_cs3.sql để bổ sung ba phòng trước.'; end if;
  doc := jsonb_set(doc,'{rooms}',coalesce((
    select jsonb_agg(case r->>'function'
      when 'Trung tâm KTPCTP' then jsonb_set(r,'{function}','"Phòng thực hành kỹ thuật phòng, chống tội phạm"'::jsonb)
      when 'Thực hành giám định KTHS' then jsonb_set(r,'{function}','"Phòng thực hành giám định kỹ thuật hình sự"'::jsonb)
      when 'Thực hành KNHT' then jsonb_set(r,'{function}','"Thực hành khám nghiệm hiện trường"'::jsonb)
      else r end order by n)
    from jsonb_array_elements(doc->'rooms') with ordinality as rooms(r,n)
  ),'[]'::jsonb));
  for item in select value from jsonb_array_elements(additions) loop
    if exists(select 1 from jsonb_array_elements(doc->'inventory') a where a->>'id'=item->>'id'
      and (a->>'name'<>item->>'name' or a->>'room'<>item->>'room')) then
      raise exception 'Trùng mã phương tiện %; không thay đổi dữ liệu.', item->>'id';
    end if;
    if not exists(select 1 from jsonb_array_elements(doc->'inventory') a
      where a->>'id'=item->>'id' or (a->>'name'=item->>'name' and a->>'model'=item->>'model' and a->>'room'=item->>'room')) then
      doc := jsonb_set(doc,'{inventory}',(doc->'inventory')||jsonb_build_array(item));
    end if;
  end loop;
  if doc is distinct from current_row.document then
    doc := doc || jsonb_build_object('version',current_row.version+1,'updatedAt',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
    update public.kths_app_state set document=doc,version=current_row.version+1,updated_at=now() where id='main';
  end if;
end $cs3_inventory_migration$;
commit;
select a->>'campus' as campus,count(*) as equipment_types,sum((a->>'qty')::integer) as quantity
from public.kths_app_state,jsonb_array_elements(document->'inventory') a where id='main' group by a->>'campus';
