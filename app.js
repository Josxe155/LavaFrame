'use strict';
const MAX_PIXELS=16000000, MAX_EDGE=8000;
const DEFAULTS={rotation:0,flipX:false,flipY:false,left:0,right:0,top:0,bottom:0,brightness:100,contrast:100,saturation:100,grayscale:0,sepia:0};
function clamp(value,min,max){const n=Number(value);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):min;}
function cropRect(w,h,s){
 const l=clamp(s.left,0,90),r=clamp(s.right,0,90-l),t=clamp(s.top,0,90),b=clamp(s.bottom,0,90-t);
 const x=Math.min(w-1,Math.round(w*l/100)),y=Math.min(h-1,Math.round(h*t/100));
 return {x,y,w:Math.max(1,Math.min(w-x,Math.round(w*(100-l-r)/100))),h:Math.max(1,Math.min(h-y,Math.round(h*(100-t-b)/100)))};
}
function rotateDimensions(w,h,rotation){return ((rotation%180)+180)%180===90?{w:h,h:w}:{w,h};}
function fitSize(w,h,maxEdge=MAX_EDGE,maxPixels=MAX_PIXELS){
 w=Math.max(1,Math.round(Number(w)||1));h=Math.max(1,Math.round(Number(h)||1));
 const scale=Math.min(1,maxEdge/w,maxEdge/h,Math.sqrt(maxPixels/(w*h)));
 return {w:Math.max(1,Math.floor(w*scale)),h:Math.max(1,Math.floor(h*scale))};
}
function fileName(name,format){let base=name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_').trim()||'imagen';return base+'-lavaframe.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[format]||'png');}
if(typeof module!=='undefined')module.exports={clamp,cropRect,rotateDimensions,fitSize,fileName};
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 const el={file:$('file'),drop:$('dropzone'),canvas:$('preview'),empty:$('placeholder'),status:$('status'),tools:$('tools'),open:$('open'),export:$('export'),reset:$('reset'),compare:$('compare'),width:$('width'),height:$('height'),lock:$('lock'),format:$('format'),quality:$('quality')};
 let source=null, name='', state={...DEFAULTS}, size={w:1,h:1}, compare=false, pending=0, version=0, busy=false, frame=0;
 const rangeIds=['brightness','contrast','saturation','grayscale','sepia'];
 const cropIds=['left','right','top','bottom'];
 const notify=s=>{el.status.textContent=s;};
 const readSize=()=>source?rotateDimensions(cropRect(source.width,source.height,state).w,cropRect(source.width,source.height,state).h,state.rotation):{w:1,h:1};
 function syncSize(next){size=fitSize(next.w,next.h);el.width.value=size.w;el.height.value=size.h;$('dimensions').textContent=size.w+' × '+size.h+' px';}
 function syncControls(){
  for(const id of cropIds)$(id).value=state[id];
  for(const id of rangeIds){$(id).value=state[id];$(id+'-value').textContent=state[id]+'%';}
  $('flip-x').setAttribute('aria-pressed',String(state.flipX));$('flip-y').setAttribute('aria-pressed',String(state.flipY));
 }
 function render(target,w,h,s,original=false,format='image/png'){
  target.width=w;target.height=h;
  const c=target.getContext('2d',{alpha:format!=='image/jpeg'});
  if(!c) throw new Error('Tu navegador no admite el lienzo de edición.');
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(format==='image/jpeg'){c.fillStyle='#fff';c.fillRect(0,0,w,h);}
  if(original){c.drawImage(source,0,0,w,h);return;}
  const rect=cropRect(source.width,source.height,s);
  c.save();c.translate(w/2,h/2);c.scale(s.flipX?-1:1,s.flipY?-1:1);c.rotate(s.rotation*Math.PI/180);
  const dims=rotateDimensions(w,h,s.rotation);
  c.filter='brightness('+s.brightness+'%) contrast('+s.contrast+'%) saturate('+s.saturation+'%) grayscale('+s.grayscale+'%) sepia('+s.sepia+'%)';
  c.drawImage(source,rect.x,rect.y,rect.w,rect.h,-dims.w/2,-dims.h/2,dims.w,dims.h);c.restore();
 }
 function preview(){
  if(!source)return;
  cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
   const display=compare?fitSize(source.width,source.height,1800,2000000):fitSize(size.w,size.h,1800,2000000);
   try{render(el.canvas,display.w,display.h,state,compare);}catch(e){notify(e.message);}
  });
 }
 function changed(geometry=false){if(!source)return;version++;compare=false;el.compare.textContent='Ver original';if(geometry)syncSize(readSize());$('estimate').textContent='El tamaño final se calcula al exportar.';preview();}
 function reset(){
  if(!source)return;state={...DEFAULTS};el.lock.checked=true;el.format.value='image/jpeg';el.quality.value=85;formatChanged();syncControls();changed(true);notify('Ajustes restablecidos.');
 }
 async function load(file){
  if(!file)return;
  if(!['image/jpeg','image/png','image/webp','image/gif','image/bmp','image/x-ms-bmp'].includes(file.type)){notify('Selecciona una imagen JPEG, PNG, WebP, GIF o BMP.');return;}
  if(file.size>40*1024*1024){notify('La imagen supera 40 MB. Elige una más pequeña.');return;}
  const id=++pending, url=URL.createObjectURL(file), img=new Image();
  notify('Abriendo imagen…');
  try {
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('No se pudo leer esa imagen.'));img.src=url;});
   if(id!==pending)return;
   if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>36000000)throw Error('La imagen excede 36 megapíxeles. Prueba una de menor tamaño.');
   const snap=document.createElement('canvas');snap.width=img.naturalWidth;snap.height=img.naturalHeight;
   const ctx=snap.getContext('2d');if(!ctx)throw Error('Lienzo no disponible.');ctx.drawImage(img,0,0);
   if(source){source.width=1;source.height=1;}source=snap;name=file.name;state={...DEFAULTS};compare=false;version++;
   el.tools.disabled=false;el.export.disabled=busy;el.reset.disabled=false;el.compare.disabled=false;el.compare.textContent='Ver original';
   el.drop.classList.add('loaded');el.drop.removeAttribute('role');el.drop.removeAttribute('tabindex');el.empty.hidden=true;el.canvas.hidden=false;
   $('filename').textContent=name;el.format.value=file.type==='image/png'?'image/png':'image/jpeg';el.quality.value=85;el.lock.checked=true;formatChanged();syncControls();syncSize(readSize());preview();
   notify(file.type==='image/gif'?'GIF abierto como imagen estática.':'Imagen lista. Ningún archivo fue subido.');
  }catch(e){if(id===pending)notify(e.message);}finally{URL.revokeObjectURL(url);el.file.value='';}
 }
 function formatChanged(){const quality=el.format.value!=='image/png';$('quality-row').hidden=!quality;$('quality-value').textContent=el.quality.value+'%';}
 function resize(axis){
  if(!source)return;const v=clamp(el[axis==='w'?'width':'height'].value,1,MAX_EDGE), natural=readSize();
  let w=size.w,h=size.h;if(axis==='w'){w=v;if(el.lock.checked)h=w*natural.h/natural.w;}else{h=v;if(el.lock.checked)w=h*natural.w/natural.h;}
  syncSize({w,h});changed();
 }
 function open(){el.file.click();}
 el.open.addEventListener('click',open);
 el.file.addEventListener('change',()=>load(el.file.files[0]));
 el.drop.addEventListener('click',()=>{if(!source)open();});
 el.drop.addEventListener('keydown',e=>{if(!source&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open();}});
 for(const event of ['dragenter','dragover'])el.drop.addEventListener(event,e=>{e.preventDefault();el.drop.classList.add('dragging');});
 for(const event of ['dragleave','drop'])el.drop.addEventListener(event,e=>{e.preventDefault();el.drop.classList.remove('dragging');});
 el.drop.addEventListener('drop',e=>load(e.dataTransfer.files[0]));
 el.reset.addEventListener('click',reset);
 el.compare.addEventListener('click',()=>{if(!source)return;compare=!compare;el.compare.textContent=compare?'Ver edición':'Ver original';preview();});
 for(const [id,amount] of [['rotate-left',-90],['rotate-right',90]])$(id).addEventListener('click',()=>{state.rotation=(state.rotation+amount+360)%360;changed(true);});
 for(const [id,key] of [['flip-x','flipX'],['flip-y','flipY']])$(id).addEventListener('click',()=>{state[key]=!state[key];syncControls();changed();});
 for(const id of cropIds)$(id).addEventListener('change',()=>{
  const opposite={left:'right',right:'left',top:'bottom',bottom:'top'}[id];state[id]=Math.round(clamp($(id).value,0,90-state[opposite]));syncControls();changed(true);
 });
 for(const id of rangeIds)$(id).addEventListener('input',()=>{state[id]=Number($(id).value);$(id+'-value').textContent=state[id]+'%';changed();});
 el.width.addEventListener('change',()=>resize('w'));el.height.addEventListener('change',()=>resize('h'));
 el.lock.addEventListener('change',()=>{if(el.lock.checked)resize('w');});
 for(const e of [el.format,el.quality])e.addEventListener('input',()=>{formatChanged();changed();});
 el.export.addEventListener('click',async()=>{
  if(!source||busy)return;
  const request=version, output=document.createElement('canvas'), format=el.format.value, exportName=fileName(name,format);
  busy=true;el.export.disabled=true;el.export.textContent='Exportando…';
  try{
   render(output,size.w,size.h,state,false,format);
   const blob=await new Promise((resolve,reject)=>output.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar.')),format,Number(el.quality.value)/100));
   if(blob.type!==format)throw Error('Formato no compatible: selecciona PNG o JPEG.');
   const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=exportName;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
   if(request===version){$('estimate').textContent='Archivo final: '+(blob.size/1024).toLocaleString('es',{maximumFractionDigits:1})+' KB';}
   notify('Imagen exportada: '+exportName);
  }catch(e){notify(e.message||'No se pudo exportar la imagen.');}
  finally{output.width=1;output.height=1;busy=false;el.export.textContent='Exportar';el.export.disabled=!source;}
 });
}
