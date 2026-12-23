'use strict';
const crypto = require('node:crypto');
const MANAGERS = {'Cơ sở 3':{id:'hoc',name:'Cao Duy Học'},'Cơ sở 4':{id:'huan',name:'Trần Xuân Huấn'}};
const APPROVERS = {'Cơ sở 3':{id:'tien',name:'Đỗ Trung Tiến'},'Cơ sở 4':{id:'cong',name:'Lê Văn Công'}};
const MANAGER_COMMANDS=new Set(['create_room','update_room','delete_room','create_equipment','update_equipment','delete_equipment','import_equipment','request_leader','manager_decide','confirm_handoff','confirm_return']);
const campusOf=(item)=>['Cơ sở 3','Cơ sở 4'].includes(item?.campus)?item.campus:/Cơ sở 3/i.test(item?.room||item?.name||'')?'Cơ sở 3':'Cơ sở 4';
function createActionAccess({ApiError,executeCommand,secret}) {
  const signingKey=secret || crypto.randomBytes(32).toString('hex');
  const returnPinSecret=process.env.KTHS_RETURN_PIN_SECRET||process.env.KTHS_ACTION_SECRET||process.env.SUPABASE_SERVICE_ROLE_KEY||'kths-return-pin-development-key';
  const attempts=new Map();
  const fail=(condition,status,code,message)=>{if(condition)throw new ApiError(status,code,message);};
  const equal=(a,b)=>crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(),crypto.createHash('sha256').update(String(b)).digest());
  function verify(headers={}) {
    const token=String(headers['x-kths-action-token']||headers['X-Kths-Action-Token']||'');
    fail(token.length>4096,401,'ACTION_AUTH_REQUIRED','Vui lòng xác thực thao tác.');
    const [body,signature,extra]=token.split('.');
    fail(!body||!signature||extra,401,'ACTION_AUTH_REQUIRED','Vui lòng xác thực thao tác.');
    fail(!equal(signature,crypto.createHmac('sha256',signingKey).update(body).digest('base64url')),401,'ACTION_AUTH_INVALID','Xác thực thao tác không hợp lệ.');
    let principal;
    try{principal=JSON.parse(Buffer.from(body,'base64url').toString());}catch{throw new ApiError(401,'ACTION_AUTH_INVALID','Xác thực không hợp lệ.');}
    fail(!Number.isFinite(principal.exp)||principal.exp<Date.now(),401,'ACTION_AUTH_EXPIRED','Xác thực đã hết hạn; vui lòng nhập lại.');
    fail(!['manager','approver','borrower'].includes(principal.kind),401,'ACTION_AUTH_INVALID','Xác thực không hợp lệ.');
    return principal;
  }
  function unlock(input,client='local',state=null) {
    const now=Date.now();
    for(const [key,value] of attempts)if(value.until<now)attempts.delete(key);
    fail(attempts.size>10000,429,'TRY_LATER','Vui lòng thử lại sau.');
    const key=String(client).slice(0,200);
    const attempt=attempts.get(key)||{count:0,until:now+300000};
    fail(attempt.count>=8,429,'RATE_LIMITED','Bạn nhập sai nhiều lần; vui lòng đợi 5 phút.');
    attempt.count++;attempts.set(key,attempt);
    fail(!input||!['manager','approver','borrower'].includes(input.kind),400,'VALIDATION_ERROR','Loại thao tác không hợp lệ.');
    let principal={kind:input.kind,exp:now+600000};
    if(input.kind==='manager'||input.kind==='approver'){
      const manager=(input.kind==='manager'?MANAGERS:APPROVERS)[input.campus];
      const name=String(input.name||'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('vi');
      const password=input.kind==='manager'?(process.env.KTHS_MANAGER_ACTION_PASSWORD||'3103'):(process.env.KTHS_APPROVER_ACTION_PASSWORD||'0112');
      fail(!manager||name!==manager.name.toLocaleLowerCase('vi')||!equal(input.password,password),403,'ACTION_ACCESS_DENIED','Họ tên, cơ sở hoặc mật khẩu không đúng.');
      principal={...principal,campus:input.campus,actorKey:manager.id,name:manager.name};
      if(input.kind==='approver'){
        fail(typeof input.loanId!=='string'||!input.loanId.trim()||input.loanId.length>100,400,'VALIDATION_ERROR','Cần chọn đúng phiếu được xin ý kiến.');
        principal.loanId=input.loanId.trim();
      }
    }else{
      fail(!['submit','request_return'].includes(input.purpose),400,'VALIDATION_ERROR','Mục đích xác thực không hợp lệ.');
      if(input.purpose==='submit')fail(typeof input.password!=='string'||!/^[0-9]{4}$/.test(input.password),400,'VALIDATION_ERROR','Mật khẩu trả phương tiện phải gồm đúng 4 chữ số.');
      if(input.purpose==='request_return'){
        const loan=state?.loans?.find(item=>item.id===String(input.loanId||''));
        const supplied=crypto.createHmac('sha256',returnPinSecret).update(String(input.password||'')).digest();
        const expected=Buffer.from(String(loan?.returnPinHash||''),'hex');
        fail(!loan||!loan.returnPinHash||!crypto.timingSafeEqual(supplied,expected),403,'ACTION_ACCESS_DENIED','Mật khẩu trả phương tiện không đúng với phiếu này.');
      }
      principal={...principal,purpose:input.purpose,loanId:String(input.loanId||'').slice(0,100),...(input.purpose==='submit'?{returnPinHash:crypto.createHmac('sha256',returnPinSecret).update(input.password).digest('hex')}:{})};
    }
    attempts.delete(key);
    const body=Buffer.from(JSON.stringify(principal)).toString('base64url');
    const token=body+'.'+crypto.createHmac('sha256',signingKey).update(body).digest('base64url');
    return {ok:true,token,principal};
  }
  const lookupRoom=(state,name)=>state.rooms?.find(r=>r.name===name);
  function roomCampus(state,name) {return name&&name!=='Khác'?campusOf(lookupRoom(state,name)||{name}):null;}
  function equipmentCampuses(state,items) {
    return (items||[]).map(item=>{
      const asset=state.inventory.find(a=>a.id===(item.assetId||item.id));
      fail(!asset,400,'EQUIPMENT_NOT_FOUND','Phương tiện không còn trong danh mục.');
      return campusOf(lookupRoom(state,asset.room)||asset);
    });
  }
  function loanCampuses(state,loan) {
    return [...new Set([
      loan.campus,roomCampus(state,loan.room),roomCampus(state,loan.handoff?.room),
      ...equipmentCampuses(state,loan.handoff?.equipment||loan.equipment)
    ].filter(Boolean))];
  }
  function prepare(state,input,principal) {
    fail(!principal,401,'ACTION_AUTH_REQUIRED','Vui lòng xác thực thao tác.');
    const command=JSON.parse(JSON.stringify(input||{}));
    const payload=command.payload||{};
    command.payload=payload;
    delete command.actorId;
    delete command.actionAuthorization;
    delete command.commandHash;
    const type=command.type;
    const loan=state.loans.find(l=>l.id===(command.loanId||payload.loanId));
    if(type==='submit'){
      fail(principal.kind!=='borrower'||principal.purpose!=='submit',403,'ACTION_FORBIDDEN','Cần xác thực mượn phương tiện để gửi phiếu.');
      fail(!/^[a-f0-9]{64}$/.test(String(principal.returnPinHash||'')),403,'ACTION_FORBIDDEN','Mật khẩu trả phương tiện chưa được xác thực.');
      payload.returnPinHash=principal.returnPinHash;
      for(const key of ['externalBorrowerName','externalOrganization','room','purpose','borrowDate','expectedReturnDate','campus']){
        fail(typeof payload[key]!=='string'||!payload[key].trim(),400,'REQUIRED_FIELD','Vui lòng khai báo đầy đủ người mượn, đơn vị, phòng, mục đích, ngày và cơ sở.');
      }
      fail(!MANAGERS[payload.campus],400,'INVALID_CAMPUS','Vui lòng chọn cơ sở cấp phương tiện.');
      fail(!Array.isArray(payload.equipment)||!payload.equipment.length,400,'REQUIRED_FIELD','Vui lòng chọn phương tiện và số lượng.');
      const campuses=[roomCampus(state,payload.room),...equipmentCampuses(state,payload.equipment)].filter(Boolean);
      fail(campuses.some(c=>c!==payload.campus),403,'CAMPUS_MISMATCH','Phòng và phương tiện phải thuộc cùng cơ sở đã chọn. Hãy tạo phiếu riêng cho từng cơ sở.');
      fail(payload.room!=='Khác'&&!lookupRoom(state,payload.room),400,'ROOM_NOT_FOUND','Phòng không có trong danh mục.');
      command.actorKey='external';payload.borrowerId='external';delete payload.borrowerKey;
    }else if(type==='request_return'){
      fail(principal.kind!=='borrower'||principal.purpose!=='request_return'||principal.loanId!==loan?.id,403,'ACTION_FORBIDDEN','Cần xác thực trả cho đúng phiếu.');
      fail(!loan,404,'LOAN_NOT_FOUND','Không tìm thấy phiếu.');
      command.actorKey=loan.borrowerId||loan.borrowerKey;
    }else if(type==='leader_opinion'){
      fail(!loan,404,'LOAN_NOT_FOUND','Không tìm thấy phiếu.');
      const campuses=loanCampuses(state,loan);
      fail(principal.kind!=='approver'||APPROVERS[principal.campus]?.id!==principal.actorKey||principal.loanId!==loan.id,403,'ACTION_FORBIDDEN','Cần đúng người cho ý kiến và đúng phiếu đã xác thực.');
      fail(campuses.length!==1||campuses[0]!==principal.campus,403,'CAMPUS_FORBIDDEN','Chỉ được cho ý kiến phiếu của đúng cơ sở.');
      const replay=state.events.some(e=>e.commandId===command.commandId && e.type==='leader_opinion' && e.actorId===principal.actorKey && e.loanId===loan.id);
      fail(loan.status!=='pending_leader'&&!replay,409,'OPINION_NOT_REQUESTED','Phiếu chưa được quản lý gửi xin ý kiến hoặc đã được xử lý.');
      fail((loan.requestedLeaderId||loan.requestedLeaderKey)!==principal.actorKey,403,'NOT_ASSIGNED_APPROVER','Bạn chưa được quản lý chỉ định cho ý kiến phiếu này.');
      command.actorKey=principal.actorKey;
    }else{
      fail(!MANAGER_COMMANDS.has(type),403,'ACTION_FORBIDDEN','Thao tác không thuộc quy trình quản lý cơ sở.');
      fail(principal.kind!=='manager'||MANAGERS[principal.campus]?.id!==principal.actorKey,403,'ACTION_FORBIDDEN','Cần xác thực quản lý cơ sở.');
      let targets=[];
      if(type.endsWith('_room')){
        if(type!=='create_room'){
          const current=state.rooms.find(r=>r.id===(payload.roomId||payload.id));
          fail(!current,404,'ROOM_NOT_FOUND','Không tìm thấy phòng.');
          targets.push(campusOf(current));
        }
        if(type!=='delete_room'){
          fail(!MANAGERS[payload.campus],400,'INVALID_CAMPUS','Vui lòng chọn cơ sở.');
          fail(state.rooms.some(r=>r.name===String(payload.name||'').trim() && r.id!==(payload.roomId||payload.id)),409,'ROOM_NAME_CONFLICT','Tên phòng đã có trong danh mục; vui lòng chọn tên khác.');
          targets.push(payload.campus);
        }
      }else if(['create_equipment','update_equipment','delete_equipment','import_equipment'].includes(type)){
        if(['update_equipment','delete_equipment'].includes(type)){
          const asset=state.inventory.find(a=>a.id===(payload.assetId||payload.id));
          fail(!asset,404,'EQUIPMENT_NOT_FOUND','Không tìm thấy phương tiện.');
          targets.push(campusOf(lookupRoom(state,asset.room)||asset));
        }
        if(type!=='delete_equipment'){
          const rows=type==='import_equipment'?payload.rows:[payload];
          fail(!Array.isArray(rows)||!rows.length,400,'VALIDATION_ERROR','Danh sách phương tiện trống.');
          for(const row of rows){
            const existing=state.inventory.find(a=>a.id===(payload.assetId||payload.id));
            const room=lookupRoom(state,row.room||existing?.room);
            fail(!room,400,'ROOM_NOT_FOUND','Cần chọn phòng có trong danh mục.');
            targets.push(campusOf(room));
            row.campus=campusOf(room);
          }
        }
      }else{
        fail(!loan,404,'LOAN_NOT_FOUND','Không tìm thấy phiếu.');
        targets=loanCampuses(state,loan);
        if(payload.room) targets.push(roomCampus(state,payload.room));
        if(payload.equipment)targets.push(...equipmentCampuses(state,payload.equipment));
        if(type==='confirm_handoff' && payload.room && payload.room!=='Khác')fail(!lookupRoom(state,payload.room),400,'ROOM_NOT_FOUND','Phòng không có trong danh mục.');
      }
      fail(!targets.filter(Boolean).length||targets.filter(Boolean).some(c=>c!==principal.campus),403,'CAMPUS_FORBIDDEN','Quản lý chỉ được thao tác dữ liệu của cơ sở mình. Phiếu cũ gồm nhiều cơ sở cần được đối chiếu riêng.');
      if(type==='request_leader'){
        const assigned=APPROVERS[principal.campus];
        fail((payload.leaderId&&payload.leaderId!==assigned.id)||(payload.leaderKey&&payload.leaderKey!==assigned.id),403,'WRONG_APPROVER','Cơ sở 3 chỉ xin ý kiến Đỗ Trung Tiến; Cơ sở 4 chỉ xin ý kiến Lê Văn Công.');
        payload.leaderId=assigned.id;delete payload.leaderKey;
      }
      if(type==='manager_decide')fail(loan.status==='pending_leader',409,'AWAITING_LEADER_OPINION','Đã xin ý kiến; cần chờ ý kiến trả về trước khi quyết định cuối.');
      command.actorKey=principal.actorKey;
    }
    return command;
  }
  function execute(state,input,principal) {
    const command=prepare(state,input,principal);
    const result=executeCommand(state,command);
    if(!result.duplicate){
      const event=result.state.events.find(e=>e.id===result.event?.id);
      const extra={authorization:'action_password',declaredManager:principal.kind==='manager'?principal.name:null,...(principal.kind==='approver'?{declaredApprover:principal.name}:{}),campus:principal.campus||command.payload.campus||null};
      if(event){event.details={...event.details,...extra};if(command.type==='submit')event.actorName=command.payload.externalBorrowerName;result.event=JSON.parse(JSON.stringify(event));}
      if(result.loan&&command.type==='submit'){
        const saved=result.state.loans.find(l=>l.id===result.loan.id);
        saved.campus=command.payload.campus;
        result.loan=JSON.parse(JSON.stringify(saved));
      }
    }
    return result;
  }
  return {unlock,verify,prepare,execute,loanCampuses};
}
module.exports={createActionAccess,MANAGERS,APPROVERS,campusOf};
