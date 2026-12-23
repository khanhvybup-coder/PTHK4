(() => {
  'use strict';
  window.KTHS_ACTION_MODE=true;
  const managers={'Cơ sở 3':'Cao Duy Học','Cơ sở 4':'Trần Xuân Huấn'};
  const approvers={'Cơ sở 3':{id:'tien',name:'Đỗ Trung Tiến'},'Cơ sở 4':{id:'cong',name:'Lê Văn Công'}};
  const grants=new Map();
  let activeGrant=null;
  let promptBusy=false;
  let state={rooms:[],inventory:[],loans:[]};
  const campusOf=r=>window.KTHSCampuses.campusOf(r);
  const roomCampus=name=>campusOf(state.rooms.find(r=>r.name===name)||{name});
  const assetCampus=asset=>campusOf(state.rooms.find(r=>r.name===asset?.room)||asset);
  function loanCampus(loan){
    if(loan?.campus)return loan.campus;
    const first=(loan?.equipment||[])[0];
    const asset=state.inventory.find(a=>a.id===first?.assetId);
    return asset?assetCampus(asset):roomCampus(loan?.room);
  }
  window.addEventListener('kths:workflowstate',()=>{
    document.querySelectorAll('.room-row-editing .room-campus-select').forEach(select=>{if(activeGrant?.kind==='manager')select.disabled=true;});
  });
  function key(kind,campus='',purpose='',loanId=''){return [kind,campus,purpose,loanId].join('|');}
  function dialog(spec){
    if(promptBusy)return Promise.resolve(null);
    promptBusy=true;
    return new Promise(resolve=>{
      const d=document.createElement('dialog');
      d.className='action-auth-dialog';
      d.innerHTML='<form><header><h2></h2><button type="button" class="action-auth-close" aria-label="Đóng">×</button></header><p class="action-auth-hint"></p><label class="action-auth-campus">Cơ sở<select required><option value="">Chọn cơ sở</option><option>Cơ sở 3</option><option>Cơ sở 4</option></select></label><label class="action-auth-name">Họ và tên người quản lý<input type="text" maxlength="200" autocomplete="off" required placeholder="Nhập họ và tên đầy đủ"></label><label>Mật khẩu<input class="action-auth-password" type="password" maxlength="200" autocomplete="off" required></label><p class="action-auth-error" role="alert"></p><footer><button type="button" class="action-auth-cancel">Hủy</button><button type="submit">Xác nhận</button></footer></form>';
      d.querySelector('h2').textContent=spec.kind==='approver'?'Xác thực cho ý kiến':spec.kind==='manager'?'Xác thực quản lý cơ sở':spec.purpose==='submit'?'Mở phiếu mượn phương tiện':'Xác thực trả phương tiện';
      const campus=d.querySelector('select');
      const name=d.querySelector('.action-auth-name input');
      const password=d.querySelector('.action-auth-password');
      if(spec.kind==='borrower'){
        d.querySelector('.action-auth-campus').hidden=true;campus.required=false;
        d.querySelector('.action-auth-name').hidden=true;name.required=false;
        password.maxLength=4;password.inputMode='numeric';password.pattern='[0-9]{4}';
        d.querySelector('.action-auth-hint').textContent=spec.purpose==='request_return'?'Nhập mật khẩu đã tạo khi mở phiếu mượn này.':'Mật khẩu này sẽ gắn với phiếu và dùng khi trả phương tiện.';
      }else{
        campus.value=spec.campus||'';
        if(spec.campus)campus.disabled=true;
        const isApprover=spec.kind==='approver';
        const fillDeclaredName=()=>{
          name.value=isApprover?(approvers[campus.value]?.name||''):(managers[campus.value]||'');
          name.readOnly=true;
          name.setAttribute('aria-readonly','true');
        };
        if(isApprover){
          const label=d.querySelector('.action-auth-name');
          if(label.firstChild?.nodeType===3)label.firstChild.textContent='Họ và tên người cho ý kiến';
        }
        const hint=()=>{fillDeclaredName();d.querySelector('.action-auth-hint').textContent=campus.value?campus.value+' — '+(isApprover?'người cho ý kiến: '+approvers[campus.value]?.name:'quản lý: '+managers[campus.value]):'Chọn cơ sở để điền sẵn họ tên cán bộ.';};
        campus.addEventListener('change',hint);hint();
      }
      function finish(value){promptBusy=false;d.close();d.remove();resolve(value);}
      d.querySelector('.action-auth-close').onclick=()=>finish(null);
      d.querySelector('.action-auth-cancel').onclick=()=>finish(null);
      d.addEventListener('cancel',e=>{e.preventDefault();finish(null);});
      d.addEventListener('click',e=>{if(e.target===d)finish(null);});
      d.querySelector('form').onsubmit=async e=>{
        e.preventDefault();
        if(!d.querySelector('form').reportValidity())return;
        const submit=d.querySelector('[type=submit]');submit.disabled=true;
        try{
          const r=await fetch('/api/action-unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:spec.kind,campus:campus.value,name:name.value,password:password.value,purpose:spec.purpose,loanId:spec.loanId||''})});
          password.value='';
          const result=await r.json();
          if(!r.ok)throw Error(result.message||'Không xác thực được.');
          const grant={...result.principal,token:result.token};
          grants.set(key(grant.kind,grant.campus,grant.purpose,grant.loanId),grant);
          activeGrant=grant;finish(grant);
        }catch(error){d.querySelector('.action-auth-error').textContent=error.message;submit.disabled=false;password.focus();}
      };
      document.body.append(d);d.showModal();(spec.kind==='borrower'?password:name).focus();
    });
  }
  async function ensure(spec,{force=false}={}){
    const stored=grants.get(key(spec.kind,spec.campus,spec.purpose,spec.loanId));
    if(!force&&stored&&stored.exp>Date.now()+3000){activeGrant=stored;return stored;}
    return dialog(spec);
  }
  function specFor(type,{loan,payload={}}={}){
    if(type==='submit')return {kind:'borrower',purpose:'submit'};
    if(type==='request_return')return {kind:'borrower',purpose:'request_return',loanId:loan?.id};
    if(type==='leader_opinion')return {kind:'approver',campus:loanCampus(loan),loanId:loan?.id};
    let campus=loan?loanCampus(loan):payload.campus;
    if(type.includes('room')){
      campus=state.rooms.find(r=>r.id===(payload.roomId||payload.id))?.campus||campus;
    }else if(type.includes('equipment')){
      const asset=state.inventory.find(a=>a.id===(payload.assetId||payload.id));
      const room=payload.room||payload.rows?.[0]?.room||asset?.room;
      if(room)campus=roomCampus(room);
    }
    if(!campus && activeGrant?.kind==='manager')campus=activeGrant.campus;
    return {kind:'manager',campus};
  }
  window.KTHSAccess={
    ensure,loanCampus,approverFor:(campus)=>approvers[campus],
    managerCampus:()=>activeGrant?.kind==='manager'?activeGrant.campus:null,
    prepareCommand:async(type,options)=>{
      const spec=specFor(type,options);
      const grant=await ensure(spec);
      if(!grant)throw Error('Đã hủy xác thực.');
      if(type==='submit')options.payload.returnPinHash=grant.returnPinHash;
      return {'X-Kths-Action-Token':grant.token};
    },
    getAuthHeaders:()=>activeGrant?{'X-Kths-Action-Token':activeGrant.token}:{},
    resetBorrowForm(){
      const form=document.getElementById('borrowForm');form?.reset();
      for(const id of ['externalBorrowerName','externalOrganization','borrowRoom','borrowPurpose','borrowDate','expectedReturnDate','borrowEquipmentCampus']){
        const node=document.getElementById(id);if(node)node.value='';
      }
      for(const id of ['externalBorrowerName','externalOrganization','borrowDate','expectedReturnDate','borrowEquipmentCampus']){const n=document.getElementById(id);if(n)n.required=true;}
      const campus=document.getElementById('borrowEquipmentCampus');
      if(campus?.options[0])campus.options[0].textContent='Chọn cơ sở cấp phương tiện';
      window.KTHSCampuses.paintAll();
    }
  };
  const replay=new WeakSet();
  document.addEventListener('click',e=>{
    const button=e.target.closest('#addRoom,#addEquipment,.room-edit-button,.room-delete-button,.equipment-edit,.equipment-delete');
    if(!button)return;
    if(replay.has(button)){replay.delete(button);return;}
    e.preventDefault();e.stopImmediatePropagation();
    const row=button.closest('[data-room-id],[data-equipment-id]');
    const room=state.rooms.find(r=>r.id===row?.dataset.roomId);
    const asset=state.inventory.find(a=>a.id===row?.dataset.equipmentId);
    const filter=document.getElementById(button.id==='addRoom'?'roomBuilding':'equipmentCampus')?.value;
    const campus=room?campusOf(room):asset?assetCampus(asset):filter||'';
    ensure({kind:'manager',campus},{force:true}).then(grant=>{
      if(!grant)return;
      const selector=document.getElementById(button.id==='addRoom'?'roomBuilding':'equipmentCampus');
      if(selector&&button.id.startsWith('add')){selector.value=grant.campus;selector.dispatchEvent(new Event('change',{bubbles:true}));}
      replay.add(button);button.click();
      document.querySelectorAll('.room-row-editing .room-campus-select').forEach(select=>{select.value=grant.campus;select.disabled=true;});
    }).catch(error=>{const toast=document.getElementById('toast');if(toast){toast.textContent=error.message;toast.classList.add('show');}});
  },true);
  window.addEventListener('kths:workflowstate',e=>{state=e.detail?.state||state;});
  // No account, password menu, or stored login is used by this action-based mode.
  const style=document.createElement('style');
  style.textContent='#passwordTopButton,#topProfileButton,#topProfileMenu,#profileButton,#profileMenu,.sidebar-user,.sidebar-profile{display:none!important}.action-auth-dialog{width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;border:0;border-radius:10px;padding:20px;color:#20384b}.action-auth-dialog::backdrop{background:#123a4d80}.action-auth-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px}.action-auth-dialog h2{font-size:20px;margin:0}.action-auth-dialog label{display:grid;gap:7px;margin:14px 0;font-size:14px}.action-auth-dialog label[hidden]{display:none}.action-auth-dialog input,.action-auth-dialog select{width:100%;padding:10px;border:1px solid #bdcdd6;border-radius:5px;font:inherit;font-size:16px;box-sizing:border-box}.action-auth-dialog button{padding:10px 14px;border:1px solid #bdcdd6;border-radius:5px;background:#fff;cursor:pointer}.action-auth-dialog [type=submit]{background:#0b5558;color:#fff}.action-auth-dialog footer{display:flex;justify-content:flex-end;gap:10px}.action-auth-error{color:#b42318;font-size:13px}.action-auth-hint{font-size:13px;line-height:1.5;color:#536779}';
  document.head.append(style);
})();
