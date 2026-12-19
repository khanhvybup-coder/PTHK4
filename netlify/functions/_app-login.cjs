'use strict';
const crypto=require('node:crypto');
const ACCOUNTS={
  usernv5:{label:'Khoa KTHS',env:'KTHS_USERNV5_PASSWORD',defaultHash:'56a3a46a3ba4fb713fd3e4cfa51a5748abf2c2662fefb0b5a863fdef34572255'},
  userkhac:{label:'Đơn vị khác',env:'KTHS_USERKHAC_PASSWORD',defaultHash:'07625cda1ed6dad6aa4cf70c899207812c2b8bc99e2f0774bc321e9b6573113c'}
};
function createAppLogin({ApiError,secret,secure=false,now=()=>Date.now()}){
  const key=secret||crypto.randomBytes(32).toString('hex');
  const cookieName=secure?'__Host-kths_app4':'kths_app4_local_'+crypto.createHash('sha256').update(key).digest('hex').slice(0,12);
  const ttl=8*60*60*1000;
  const attempts=new Map();
  const fail=(test,status,code,message)=>{if(test)throw new ApiError(status,code,message);};
  const hash=s=>crypto.createHash('sha256').update(String(s)).digest('hex');
  const same=(a,b)=>crypto.timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)));
  const passwordHash=user=>process.env[ACCOUNTS[user].env]?hash(process.env[ACCOUNTS[user].env]):ACCOUNTS[user].defaultHash;
  const sign=value=>crypto.createHmac('sha256',key).update('app4-login:'+value).digest('base64url');
  const cookie=(value,seconds)=>cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+seconds+(secure?'; Secure':'');
  const publicUser=user=>({username:user,label:ACCOUNTS[user].label});
  function requireSession(headers={}){
    const raw=String(headers.cookie||headers.Cookie||'');
    let token=raw.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
    const [body,signature,extra]=token.split('.');
    fail(!body||!signature||extra||token.length>4096||!same(signature,sign(body)),401,'APP_LOGIN_REQUIRED','Vui lòng đăng nhập để vào web app4.');
    let claim;
    try{claim=JSON.parse(Buffer.from(body,'base64url').toString('utf8'));}catch{throw new ApiError(401,'APP_LOGIN_REQUIRED','Phiên đăng nhập không hợp lệ.');}
    fail(!Object.hasOwn(ACCOUNTS,claim.user)||!Number.isFinite(claim.exp)||claim.exp<=now()||claim.exp>now()+ttl+60000,401,'APP_LOGIN_REQUIRED','Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    fail(!same(claim.credential||'',sign(claim.user+':'+passwordHash(claim.user))),401,'APP_LOGIN_REQUIRED','Thông tin đăng nhập đã thay đổi. Vui lòng đăng nhập lại.');
    return {...publicUser(claim.user),expiresAt:claim.exp};
  }
  function login(input,client='local'){
    const time=now();
    for(const [id,value] of attempts)if(value.until<=time)attempts.delete(id);
    const id=String(client).slice(0,200);
    const existing=attempts.get(id)||{count:0,until:time+5*60*1000};
    fail(existing.count>=8||attempts.size>10000,429,'APP_LOGIN_RATE_LIMIT','Đã nhập sai nhiều lần. Vui lòng đợi 5 phút.');
    const user=typeof input?.username==='string'?input.username.trim().toLowerCase():'';
    const pass=typeof input?.password==='string'?input.password:'';
    const valid=Object.hasOwn(ACCOUNTS,user)&&user.length<=60&&pass.length<=200&&same(hash(pass),passwordHash(user));
    if(!valid){existing.count++;attempts.set(id,existing);throw new ApiError(401,'APP_LOGIN_FAILED','Tên đăng nhập hoặc mật khẩu không đúng.');}
    attempts.delete(id);
    const exp=time+ttl;
    const body=Buffer.from(JSON.stringify({user,exp,credential:sign(user+':'+passwordHash(user)),nonce:crypto.randomBytes(16).toString('hex')})).toString('base64url');
    return {user:{...publicUser(user),expiresAt:exp},cookie:cookie(body+'.'+sign(body),ttl/1000)};
  }
  function checkMutation(headers={},expectedOrigin=''){
    fail(String(headers['x-kths-app-request']||headers['X-Kths-App-Request']||'')!=='1',403,'APP_ORIGIN_REQUIRED','Yêu cầu đăng nhập không hợp lệ.');
    const origin=String(headers.origin||headers.Origin||'');
    if(origin)fail(!expectedOrigin||origin!==expectedOrigin,403,'APP_ORIGIN_DENIED','Yêu cầu từ nguồn không được phép.');
  }
  return {login,requireSession,checkMutation,clearCookie:()=>cookie('',0)};
}
module.exports={createAppLogin};
