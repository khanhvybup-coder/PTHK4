(function () {
  'use strict';
  const values = ['Cơ sở 3', 'Cơ sở 4'];
  function campusOf(record) {
    if (values.includes(record?.campus)) return record.campus;
    return /Cơ sở 3/i.test(String(record?.room || record?.name || '')) ? values[0] : values[1];
  }
  function options(selected = '') {
    return values.map((value) => `<option${value === selected ? ' selected' : ''}>${value}</option>`).join('');
  }
  function roomFunction(value) {
    const text = String(value || '').trim();
    const aliases = {
      'Trung tâm KTPCTP': 'Phòng thực hành kỹ thuật phòng, chống tội phạm',
      'Thực hành giám định KTHS': 'Phòng thực hành giám định kỹ thuật hình sự',
      'Thực hành KNHT': 'Thực hành khám nghiệm hiện trường'
    };
    return aliases[text] || text;
  }
  function paintAll() {
    document.querySelectorAll('#overviewCampus, #equipmentCampus, #borrowEquipmentCampus, #roomBuilding, .room-campus-select').forEach((select) => {
      select.dataset.campus = select.value === 'Cơ sở 3' ? 'cs3' : select.value === 'Cơ sở 4' ? 'cs4' : 'all';
    });
  }
  window.KTHSCampuses = { values, campusOf, options, roomFunction, paintAll };
  document.addEventListener('change', (event) => {
    if (event.target.matches?.('#overviewCampus, #equipmentCampus, #borrowEquipmentCampus, #roomBuilding, .room-campus-select')) paintAll();
  });
  function selector(id, label) {
    const field = document.createElement('label');
    field.className = 'campus-field';
    const caption = document.createElement('span');
    caption.textContent = label;
    const select = document.createElement('select');
    select.id = id;
    select.setAttribute('aria-label', label);
    select.innerHTML = '<option value="">Tất cả cơ sở</option>' + options();
    select.addEventListener('change', () => window.dispatchEvent(new CustomEvent('kths:campusfilter', { detail: { id } })));
    field.append(caption, select);
    return field;
  }
  document.getElementById('overviewView')?.prepend(selector('overviewCampus', 'Thống kê theo cơ sở'));
  const buildLabel=document.createElement('div');
  buildLabel.className='kths-build-label';
  buildLabel.textContent='BẢN CS3/CS4 · XÁC THỰC THEO THAO TÁC · 8 PHÒNG · DỮ LIỆU KHỞI TẠO 192 ĐƠN VỊ';
  buildLabel.title='Giao diện tách Cơ sở 3/Cơ sở 4; bốn loại phương tiện Cơ sở 3 chờ xác nhận.';
  document.querySelector('main')?.prepend(buildLabel);
  document.querySelector('.equipment-filters')?.prepend(selector('equipmentCampus', 'Cơ sở phương tiện'));
  document.getElementById('borrowEquipmentGroups')?.before(selector('borrowEquipmentCampus', 'Cơ sở cấp phương tiện'));
  const style = document.createElement('style');
  style.textContent = '.campus-field{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px;color:#40566b;font-size:13px}.campus-field select{min-width:145px;max-width:100%;height:38px;border:1px solid #dfe7ec;border-radius:6px;padding:0 10px;background:#fff;color:#20384b;font:inherit}.equipment-filters .campus-field{margin:0}.equipment-filters .campus-field>span{display:none}.equipment-filters{grid-template-columns:repeat(5,minmax(125px,1fr))!important}.room-campus-label{display:block;color:#718091;font-size:12px;margin-top:5px}.room-campus-select{max-width:100%;margin-top:5px}.campus-notice{margin:0 0 12px;color:#526a7c;font-size:13px}@media(max-width:900px){.equipment-filters{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:480px){.campus-field select{font-size:16px}.equipment-filters{grid-template-columns:1fr!important}}';
  document.head.append(style);
  style.textContent += '.kths-build-label{padding:6px 14px;background:#fff7df;border-bottom:1px solid #edcf7b;color:#754600;font-size:11px;font-weight:750;letter-spacing:.2px;line-height:1.4}.kths-build-label:empty{display:none}';
  style.textContent += `
    #overviewCampus,#equipmentCampus,#borrowEquipmentCampus,#roomBuilding,.room-campus-select { border-width:2px; font-weight:700; background-color:#eef2f6; color:#334155; }
    select[data-campus="cs3"] { border-color:#2563eb!important; background-color:#eff6ff!important; color:#1e40af!important; }
    select[data-campus="cs4"] { border-color:#059669!important; background-color:#ecfdf5!important; color:#065f46!important; }
    select[data-campus]:focus-visible { outline:3px solid #f59e0b; outline-offset:2px; }
    #overviewCampus3Section .overview-campus-heading { color:#1e40af; border-color:#2563eb; background:#eff6ff; border-radius:5px; padding:8px 12px; }
    #overviewCampus4Section .overview-campus-heading { color:#065f46; border-color:#059669; background:#ecfdf5; border-radius:5px; padding:8px 12px; }
    .room-campus-panel[data-campus="cs3"] .room-campus-heading { color:#1e40af; }
    .room-campus-panel[data-campus="cs4"] .room-campus-heading { color:#065f46; }
  `;
  paintAll();
})();
