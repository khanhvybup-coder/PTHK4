(() => {
  'use strict';
  const nativeFetch=window.fetch.bind(window);
  let started=false,loading=false,user=null;
  const shell=document.querySelector('.app-shell');
  const page=document.getElementById('appLoginPage');
  const form=document.getElementById('appLoginForm');
  const error=document.getElementById('appLoginError');
  const submit=document.getElementById('appLoginSubmit');
  const username=document.getElementById('appLoginUsername');
  const password=document.getElementById('appLoginPassword');
  if(location.protocol==='file:'){
    error.textContent='Không mở trực tiếp file HTML. Hãy giải nén gói offline và chạy MO-UNG-DUNG.cmd.';
    submit.disabled=true;
    return;
  }
  function lock(message=''){
    document.documentElement.classList.add('app-login-locked');
    page.hidden=false;
    if(shell){shell.inert=true;shell.setAttribute('aria-hidden','true');}
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    window.KTHSWorkflow?.destroy?.();
    error.textContent=message;
    password.value='';
    user=null;
  }
  window.fetch=async (input,options={})=>{
    const response=await nativeFetch(input,options);
    try{
      const url=new URL(typeof input==='string'?input:input.url,location.href);
      if(url.origin===location.origin && url.pathname.startsWith('/api/') && response.status===401){
        const data=await response.clone().json().catch(()=>({}));
        if(data.error==='APP_LOGIN_REQUIRED')lock(data.message||'Phiên đã hết hạn. Vui lòng đăng nhập lại.');
      }
    }catch{}
    return response;
  };
  function sourceFrom(state){
    return {staff:state.staff||{},permissions:[],rooms:state.rooms||[],assets:state.inventory||[],summary:{}};
  }
  function loadScript(src){
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=`${src}?v=ui-refresh-4`;script.async=false;
      script.onload=resolve;script.onerror=()=>reject(Error('Không tải được '+src+'. Vui lòng tải lại trang.'));
      document.body.append(script);
    });
  }
  async function enter(session){
    user=session;
    if(started){location.reload();return;}
    const response=await nativeFetch('/api/state',{cache:'no-store',credentials:'same-origin'});
    const state=await response.json().catch(()=>({}));
    if(!response.ok){if(response.status===401)lock('Vui lòng đăng nhập lại.');throw Error(state.message||'Không tải được dữ liệu sau đăng nhập.');}
    if(!Array.isArray(state.loans)||!Array.isArray(state.rooms)||!Array.isArray(state.inventory))throw Error('Dữ liệu máy chủ không hợp lệ.');
    window.KTHS_SOURCE_DATA=sourceFrom(state);
    window.KTHS_INITIAL_STATE=state;
    started=true; // A partial script-load failure must reload, never install duplicate handlers.
    for(const file of ['campuses.js','action-access.js','app.js','workflow.js'])await loadScript(file);
    const logout=document.createElement('button');
    logout.className='app-logout-button';logout.type='button';
    logout.textContent='Đăng xuất';
    logout.setAttribute('aria-label','Đăng xuất '+session.username);
    logout.title=session.label+' ('+session.username+')';
    logout.onclick=async()=>{
      logout.disabled=true;
      try{
        const r=await nativeFetch('/api/app-logout',{method:'POST',credentials:'same-origin',headers:{'X-Kths-App-Request':'1'}});
        if(!r.ok)throw Error('Chưa đăng xuất được; vui lòng thử lại.');
        lock();location.reload();
      }catch(e){logout.disabled=false;window.alert(e.message);}
    };
    document.querySelector('.topbar-actions')?.append(logout);
    password.value='';
    page.hidden=true;document.documentElement.classList.remove('app-login-locked');
    if(shell){shell.inert=false;shell.removeAttribute('aria-hidden');}
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(loading||!form.reportValidity())return;
    loading=true;submit.disabled=true;error.textContent='';
    try{
      const r=await nativeFetch('/api/app-login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Kths-App-Request':'1'},body:JSON.stringify({username:username.value.trim(),password:password.value})});
      password.value='';
      const result=await r.json().catch(()=>({}));
      if(!r.ok)throw Error(result.message||'Không đăng nhập được.');
      await enter(result.user);
    }catch(e){lock(e.message);password.focus();}
    finally{loading=false;submit.disabled=false;}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='visible'||!started||!user)return;
    nativeFetch('/api/app-session',{cache:'no-store',credentials:'same-origin'}).then(r=>{if(r.status===401)lock('Phiên đã hết hạn. Vui lòng đăng nhập lại.');}).catch(()=>{});
  });
  lock();
  loading=true;
  submit.disabled=true;
  nativeFetch('/api/app-session',{cache:'no-store',credentials:'same-origin'})
    .then(async response=>{if(response.ok){const result=await response.json();await enter(result.user);}else if(response.status!==401)throw Error('Không kiểm tra được phiên đăng nhập.');})
    .catch(e=>lock(e.message)).finally(()=>{loading=false;submit.disabled=false;});
})();
