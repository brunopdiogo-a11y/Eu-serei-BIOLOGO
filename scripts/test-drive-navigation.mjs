import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const values=new Map();
globalThis.localStorage={get length(){return values.size},key:i=>[...values.keys()][i],getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
let requests=0,prompt;
globalThis.window={google:{accounts:{oauth2:{initTokenClient:config=>({requestAccessToken:opts=>{requests++;prompt=opts.prompt;config.callback({access_token:'fake-token',expires_in:3600})}})}}}};
const drive=await import('../www/js/google-drive-sync.js');
let remote=null,modified=0,rejected=false,onUpload=null;
globalThis.fetch=async(url,options)=>{
 assert.equal(options.headers.get('Authorization'),'Bearer fake-token');
 const u=new URL(url),respond=(data,status=200)=>new Response(JSON.stringify(data),{status});
 if(rejected)return respond({},401);
 if(u.pathname.includes('/upload/')){
  remote=options.method==='POST'?JSON.parse(options.body.split('\r\n\r\n')[2].split('\r\n--')[0]):JSON.parse(options.body);
  modified++;onUpload?.();return respond({id:'state'});
 }
 if(u.searchParams.get('alt')==='media')return respond(remote);
 return respond({files:remote?[{id:'state',name:'EU_SEREI_BIOLOGO_state_v1.json',modifiedTime:String(modified)}]:[]});
};
const id='test.apps.googleusercontent.com',key='eu-serei-biologo-course-progress:propagacao-vegetativa';
test('token stay in memory; no forced consent; merge progress and protect local edits',async()=>{
 await drive.connectDrive(id);assert.equal(prompt,'');assert.equal(requests,1);
 await drive.connectDrive(id);assert.equal(requests,1);
 assert.equal(drive.connected(),true);
 localStorage.setItem(key,JSON.stringify({complete:{s1:'2026-12-23'},notes:[{id:'n1',text:'nota'}],reviewQueue:[{id:'r1'}]}));
 await drive.syncDrive();
 assert.equal(remote.courseProgress['propagacao-vegetativa'].notes[0].text,'nota');
 assert.equal(remote.courseProgress['propagacao-vegetativa'].reviewQueue[0].id,'r1');
 const next={complete:{s1:'2026-12-23',s2:'2026-12-24'},notes:[{id:'n1',text:'nota atualizada',updatedAt:'2026-12-24'}]};
 onUpload=()=>localStorage.setItem(key,JSON.stringify(next));
 await assert.rejects(drive.syncDrive(),/Dados locais mudaram/);
 assert.deepEqual(JSON.parse(localStorage.getItem(key)),next);
 onUpload=null;await drive.syncDrive();
 assert.equal(remote.courseProgress['propagacao-vegetativa'].notes[0].text,'nota atualizada');
 await assert.rejects(drive.syncDrive({canApply:()=>false}),/adiada/);
 assert.equal(drive.connected(),true);
 rejected=true;await assert.rejects(drive.syncDrive(),/expirada/);
 assert.equal(drive.connected(),false);
 assert.equal(JSON.parse(localStorage.getItem(key)).notes[0].text,'nota atualizada');
 rejected=false;await drive.connectDrive(id);assert.equal(requests,2);
 assert.equal([...values.values()].some(x=>x.includes('fake-token')),false);
 drive.disconnectDrive();assert.equal(drive.connected(),false);
});
test('course navigation retains host and validates return source and origin',()=>{
 const app=readFileSync(new URL('../www/js/app.js',import.meta.url),'utf8');
 const code=app.slice(app.indexOf('let activeReader=null;'),app.indexOf('/* Entrada inteligente:'));
 const nav={},shell={},body={style:{overflow:''},append(frame){this.frame=frame;}};
 const detail={classList:{add(){}}},card={focus(){}};
 let returned=0,syncs=0,listener;
 const loc=new URL('https://example.com/app/index.html');
 const context=vm.createContext({URL,location:loc,courses:[{id:'a'},{id:'b'}],course:id=>({title:id}),
 nativeGoogleDrive:false,timerRunning:false,autoTimer:null,clearTimeout(){},closeFloatingNotes(){},
 document:{body,activeElement:null,querySelector:s=>s==='.app'?shell:nav,createElement:()=>({style:{},contentWindow:{},focus(){},remove(){body.frame=null;}})},
 window:{addEventListener:(type,fn)=>{listener=fn}},readState:()=>({}),state:{},navigate:view=>{assert.equal(view,'courses');returned++},
 $:id=>id==='course-detail'?detail:{querySelector:()=>card},refreshCourseMaterial:null,scheduleCloudSync:()=>syncs++});
 vm.runInContext(code,context);
 for(const id of ['a','b']){
  vm.runInContext('openCourseReader('+JSON.stringify(id)+')',context);
  assert.equal(shell.inert,true);assert.equal(nav.inert,true);
  assert.equal(new URL(body.frame.src).searchParams.get('course'),id);
  assert.equal(new URL(body.frame.src).searchParams.get('embedded'),'1');
  listener({source:{},origin:loc.origin,data:{type:'eusereibiologo:return-courses'}});assert(body.frame);
  const source=body.frame.contentWindow;
  listener({source,origin:'https://other.example',data:{type:'eusereibiologo:return-courses'}});assert(body.frame);
  listener({source,origin:loc.origin,data:{type:'eusereibiologo:return-courses'}});
  assert.equal(body.frame,null);assert.equal(shell.inert,false);assert.equal(nav.inert,false);
 }
 assert.equal(returned,2);assert.equal(syncs,2);assert.equal(loc.href,'https://example.com/app/index.html');
 const reader=readFileSync(new URL('../www/ecologia-privada.html',import.meta.url),'utf8');
 assert.match(reader,/pause\(\);[\s\S]*?parent.postMessage\(\{type:'eusereibiologo:return-courses'\}/);
 assert.match(reader,/\$\('return-courses'\)\.addEventListener\('click',leaveReader\)/);
 assert.match(reader,/\$\('close-session'\)\.onclick=leaveReader/);
 context.nativeGoogleDrive=true;
 vm.runInContext("openCourseReader('a')",context);
 assert.equal(new URL(loc.href).searchParams.get('course'),'a');assert.equal(body.frame,null);
});
