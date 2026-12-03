/* Biblioteca privada: versões imutáveis no appDataFolder, separadas do progresso.
   Nunca publica materiais no GitHub nem apaga versões remotas. */
import {courses} from './data.js';
import {readCourse,saveCourse,hashCourse,revisionOf,markCourseSynced} from './private-library.js';
const BASE='https://www.googleapis.com/drive/v3/files';
const UPLOAD='https://www.googleapis.com/upload/drive/v3/files';
const PREFIX='EU_SEREI_BIOLOGO_course_v1_';
const filename=id=>PREFIX+id+'.html';
export function decide(local,latest,versions){
 if(!local)return latest?'download':'none';
 if(!latest)return 'upload';
 if(local.hash===latest.hash)return 'mark';
 if(local.pendingUpload)return 'upload';
 if(versions.some(v=>v.hash===local.hash))return 'download';
 return 'conflict';
}
async function list(request){
 const files=[];let page='';
 do{
  const params=new URLSearchParams({spaces:'appDataFolder',q:"name contains '"+PREFIX+"' and trashed = false",fields:'nextPageToken,files(id,name,createdTime,appProperties)',pageSize:'100'});
  if(page)params.set('pageToken',page);
  const data=await (await request(BASE+'?'+params)).json();
  files.push(...(data.files||[]));page=data.nextPageToken||'';
 }while(page);
 return files;
}
function versionsFor(files,id){
 return files.filter(f=>f.name===filename(id)&&f.appProperties?.courseId===id&&/^[a-f0-9]{64}$/.test(f.appProperties?.hash||''))
  .map(f=>({...f,hash:f.appProperties.hash}))
  .sort((a,b)=>String(b.createdTime||'').localeCompare(String(a.createdTime||''))||String(b.id).localeCompare(String(a.id)));
}
async function upload(request,id,entry,hash){
 const boundary='----biologo'+crypto.randomUUID().replace(/-/g,'');
 const metadata=JSON.stringify({name:filename(id),mimeType:'text/html',parents:['appDataFolder'],appProperties:{courseId:id,hash}});
 const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+metadata+'\r\n--'+boundary+'\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n',entry.html,'\r\n--'+boundary+'--\r\n']);
 await request(UPLOAD+'?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
}
async function download(request,course,version,local){
 const html=await (await request(BASE+'/'+encodeURIComponent(version.id)+'?alt=media')).text();
 const file=new File([html],course.id+'.html',{type:'text/html'});
 await saveCourse(course.id,file,{cloudHash:version.hash,expectedRevision:revisionOf(local)});
}
export async function syncPrivateLibrary(request,{onStatus=()=>{}}={}){
 const files=await list(request),result={uploaded:0,downloaded:0,available:0,errors:[]};
 for(const course of courses){
  try{
   const entry=await readCourse(course.id);
   const local=entry?{...entry,hash:entry.hash||await hashCourse(entry.html)}:null;
   const versions=versionsFor(files,course.id),latest=versions[0];
   const action=decide(local,latest,versions);
   if(action==='conflict')throw Error('Existe uma versão diferente no Drive. Reimporte o HTML desejado para enviá-lo como nova versão, ou remova apenas a cópia local para baixar a versão da nuvem.');
   if(action==='upload'){
    onStatus('Enviando '+course.title+'…');
    await upload(request,course.id,local,local.hash);
    await markCourseSynced(course.id,entry,local.hash);result.uploaded++;
   }else if(action==='download'){
    onStatus('Baixando '+course.title+'…');
    await download(request,course,latest,entry);result.downloaded++;
   }else if(action==='mark')await markCourseSynced(course.id,entry,local.hash);
   if(action!=='none')result.available++;
  }catch(error){result.errors.push(course.title+': '+(error?.message||String(error)));}
 }
 return result;
}
