/* Fanfan mobile fixes. No photo leaves the browser during segmentation. */
const originalReadPhoto=readPhoto;
let photoMode='fast',backgroundModulePromise,photoTask=0;
let photoProgress={phase:'idle',owner:'',label:'',value:null};
function setPhotoProgress(phase,label,value=null){
  photoProgress={phase,label,value,owner:editMeal?.id||''};renderPhotoProgress();
}
function renderPhotoProgress(){
  const status=$('processing'),matches=photoProgress.owner===editMeal?.id&&photoProgress.phase!=='idle';
  if(status)status.innerHTML=matches?(()=>{const {phase,label,value}=photoProgress,percent=value===null?'':Math.round(value*100)+'%';return `<div class="photo-progress ${phase}" role="group" aria-label="照片处理进度"><div class="photo-progress-label"><span>${esc(label)}</span><strong>${percent}</strong></div><progress aria-label="${esc(label)}" max="1" ${value===null?'':`value="${value}"`}></progress><small>${phase==='download'?'此百分比仅表示当前资源文件的下载进度。':phase==='prepare'||phase==='inference'||phase==='outline'?'处理中，尚未完成。你可以继续填写下方内容。':phase==='done'?'处理已完成，可以保存这一顿。':'可以保存原图，或点击重新抠图重试。'}</small></div>`})():'';
  const zone=$('mealForm')?.querySelector('.upload-zone');zone?.querySelector('.cutout-preview')?.remove();
  if(zone&&matches&&photoProgress.phase==='done'&&photoMode!=='original'&&editMeal.photo?.thumb?.startsWith('data:image/png'))zone.insertAdjacentHTML('beforeend',`<img class="cutout-preview" src="${esc(editMeal.photo.thumb)}" alt="抠图贴纸描边预览">`);
}
function syncMealDraft(){
  const form=$('mealForm');if(!form||!editMeal)return;
  for(const name of ['name','date','time','type','note','category']){
    const field=form.elements.namedItem(name);if(field)editMeal[name]=field.value;
  }
  editMeal.favorite=!!form.elements.favorite?.checked;
}
const previousEditMeal=actions.editMeal;
actions.editMeal=key=>{previousEditMeal(key);const candidate=Object.values(data.candidates).find(c=>c.mealId===key);if(candidate){editMeal.category=candidate.category;const chooser=$('mealForm')?.elements.category;if(chooser)chooser.value=candidate.category;}};
$('app').addEventListener('input',syncMealDraft,true);
$('app').addEventListener('change',syncMealDraft,true);
const previousRender=render;
render=function(){
  syncMealDraft();previousRender();
  $('app').dataset.view=view;
  if(view==='calendar')$('app').style.setProperty('--calendar-rows',j.calendar(data,month,current).cells.length/7);
  if(view==='editor'){
    const zone=$('mealForm').querySelector('.upload-zone');
    zone.insertAdjacentHTML('afterend',`<div class="photo-storage-note">照片保存在本机数据库，按每月约 40 张贴纸预留一年的记录空间。</div><div class="photo-tools">${button('调整照片大小 / 位置','reframePhoto','','secondary')}${button('修整贴纸边缘','refineSticker','','secondary')}${editMeal.photo?button('重新抠图','recutPhoto','','secondary'):''}<label>抠图模式 <select id="photoMode"><option value="fast" ${photoMode==='fast'?'selected':''}>快速</option><option value="fine" ${photoMode==='fine'?'selected':''}>精细</option><option value="original" ${photoMode==='original'?'selected':''}>保留原图</option></select></label></div>`);
    if(photoPending){$('processing').textContent='图片正在处理中，可以先填写其他内容';$('mealForm').querySelector('.editor-save').disabled=true;}
    renderPhotoProgress();
  }
  if(view==='wall'){
    const board=$('board');
    board.insertAdjacentHTML('beforeend',`<svg width="0" height="0" aria-hidden="true" style="position:absolute;pointer-events:none"><defs><filter id="sticker-white-edge" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="edge"/><feFlood flood-color="white"/><feComposite in2="edge" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>`);
    const ratio=board.clientWidth/Math.max(1,board.clientHeight);
    board.querySelectorAll('[data-tile]').forEach((el,i)=>{const t=wallData().tiles[i];el.style.height=t.size*ratio+'%';el.style.top=t.y*(1-t.size*ratio/100)+'%';el.style.setProperty('--tile-angle',t.angle+'deg');el.style.transform=`rotate(${t.angle}deg)`;el.style.zIndex=t.z;});
    if(adjust&&selectedTile){const selected=board.querySelector(`[data-tile="${selectedTile}"]`);if(selected){selected.style.setProperty('z-index','1000','important');showResizeHandle(selected);}}
  }
};
$('app').addEventListener('change',e=>{if(e.target.id==='photoMode'){photoMode=e.target.value;renderPhotoProgress();}});
// A malformed pointer cancellation must never re-render a form while scrolling.
$('app').addEventListener('pointercancel',e=>{if(view==='editor'){e.stopImmediatePropagation();}},true);
// Preserve the latest form values before any action can replace its DOM.
$('app').addEventListener('click',syncMealDraft,true);

function loadBackgroundModule(){
  if(!backgroundModulePromise)backgroundModulePromise=import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm').catch(()=>import('https://esm.sh/@imgly/background-removal@1.7.0')).catch(error=>{backgroundModulePromise=null;throw error;});
  return backgroundModulePromise;
}
function cutoutConfig(){return {model:photoMode==='fine'?'isnet_fp16':'isnet_quint8',device:'cpu',proxyToWorker:true,output:{format:'image/png'},progress:(key,n,total)=>{if(key.startsWith('fetch:'))setPhotoProgress('download','正在下载抠图资源',total>0?Math.max(0,Math.min(1,n/total)):null);else setPhotoProgress('inference','正在识别并抠出主体');}};}
function cleanForegroundAlpha(pixels,width,height){
  const count=width*height,labels=new Int32Array(count),queue=new Int32Array(count),areas=[0];
  let label=0,largest=0;
  for(let i=0;i<count;i++){
    if(labels[i]||pixels[i*4+3]<96)continue;
    label++;let head=0,tail=1;queue[0]=i;labels[i]=label;
    while(head<tail){const p=queue[head++],x=p%width;for(const n of [x>0?p-1:-1,x<width-1?p+1:-1,p-width,p+width])if(n>=0&&n<count&&!labels[n]&&pixels[n*4+3]>=96){labels[n]=label;queue[tail++]=n;}}
    areas[label]=tail;largest=Math.max(largest,tail);
  }
  if(!largest)return;
  let keep=new Uint8Array(count);
  for(let i=0;i<count;i++)if(labels[i]&&areas[labels[i]]>=Math.max(2,largest*.025))keep[i]=1;
  // Retain a soft three-pixel fringe around meaningful foreground components.
  for(let pass=0;pass<3;pass++){const next=keep.slice();for(let i=0;i<count;i++)if(keep[i]){if(i%width)next[i-1]=1;if(i%width<width-1)next[i+1]=1;if(i>=width)next[i-width]=1;if(i<count-width)next[i+width]=1;}keep=next;}
  for(let i=0;i<count;i++){const a=pixels[i*4+3];pixels[i*4+3]=keep[i]?Math.round(Math.max(0,a-24)*255/231):0;}
}
async function stickerFromImage(image,denoise=false){
  const c=document.createElement('canvas'),max=720,fit=Math.min(1,max/Math.max(image.width,image.height));
  c.width=Math.max(1,Math.round(image.width*fit));c.height=Math.max(1,Math.round(image.height*fit));
  let ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,c.width,c.height);
  const imageData=ctx.getImageData(0,0,c.width,c.height),pixels=imageData.data;
  if(denoise){cleanForegroundAlpha(pixels,c.width,c.height);ctx.putImageData(imageData,0,0);}
  let x0=c.width,y0=c.height,x1=-1,y1=-1;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(pixels[(y*c.width+x)*4+3]>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  if(x1<x0)throw Error('没有识别到主体，请重新框选或使用边缘修整');
  const w=x1-x0+1,h=y1-y0+1,size=480,pad=16,scale=(size-pad*2)/Math.max(w,h);
  const mask=document.createElement('canvas');mask.width=mask.height=size;
  const m=mask.getContext('2d');m.drawImage(c,x0,y0,w,h,(size-w*scale)/2,(size-h*scale)/2,w*scale,h*scale);
  const out=document.createElement('canvas');out.width=out.height=size;ctx=out.getContext('2d');
  // Bounded canvas draws replace millions of per-pixel neighbour scans.
  for(let a=0;a<24;a++){const r=a*Math.PI/12;ctx.drawImage(mask,Math.cos(r)*9,Math.sin(r)*9);}
  ctx.globalCompositeOperation='source-in';ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);ctx.globalCompositeOperation='source-over';ctx.drawImage(mask,0,0);
  return out.toDataURL('image/png');
}
async function removeAndOutline(file){
  const mod=await loadBackgroundModule();setPhotoProgress('inference','正在识别并抠出主体');
  const blob=await (mod.removeBackground||mod.default)(file,cutoutConfig());
  setPhotoProgress('outline','正在清理边缘并生成贴纸');
  const bitmap=await createImageBitmap(blob);try{return await stickerFromImage(bitmap,true);}finally{bitmap.close();}
}
readPhoto=async function(file){
  const task=++photoTask;setPhotoProgress('prepare','正在准备照片与抠图引擎');
  const original=await originalReadPhoto(file);
  if(photoMode==='original'){setPhotoProgress('done','照片已就绪（保留原图）',1);return original;}
  try{
    const cutout=await removeAndOutline(file);
    if(cutout.length>1000000)throw Error('贴纸体积过大');
    setPhotoProgress('done','抠图完成',1);
    return {...original,thumb:cutout};
  }catch(error){setPhotoProgress('warning','抠图未完成，已保留原图');toast('自动抠图未完成，已保留照片；可重试或手动修整贴纸');return original;}
  finally{if(task===photoTask)renderPhotoProgress();}
};
actions.reframePhoto=async()=>{
  if(!editMeal.photo){$('mealPhoto').click();return;}
  syncMealDraft();const draft=editMeal,im=new Image();im.src=draft.photo.full;await im.decode();
  try{const blob=await showCropDialog(im,{title:'调整照片大小和位置',hint:'拖动照片改变位置，滑动缩放条改变大小'});const next=await originalReadPhoto(blob);if(editMeal===draft){draft.photo={...draft.photo,full:next.full};render();}}
  catch(error){if(error!=='cancel')toast(error.message);}
};
actions.recutPhoto=async()=>{
  if(!editMeal.photo){$('mealPhoto').click();return;}
  syncMealDraft();const draft=editMeal;
  const task=(async()=>{const blob=await (await fetch(draft.photo.full)).blob();return readPhoto(blob);})();
  photoPending=task;render();
  try{draft.photo=await task;}finally{if(photoPending===task)photoPending=null;if(view==='editor'&&draft===editMeal)render();}
};
// Keep crop focus and exported content separate; allow zooming out to keep the full subject.
const previousCrop=showCropDialog;
showCropDialog=function(image,options={}){
  const promise=previousCrop(image,options),overlay=document.querySelector('.crop-overlay:last-child');
  if(overlay){const range=overlay.querySelector('input[type=range]');range.min='.3';range.max='5';}
  return promise;
};
actions.refineSticker=async()=>{
  if(!editMeal.photo){toast('先上传一张照片');return;}
  syncMealDraft();const draft=editMeal;
  const overlay=document.createElement('div');overlay.className='crop-overlay';
  overlay.innerHTML=`<section class="crop-dialog"><h2>修整贴纸边缘</h2><p>擦掉多余背景，或恢复误删的主体。双指操作不改变画笔。</p><canvas width="640" height="640" class="mask-canvas"></canvas><div class="mask-tools"><button type="button" data-mask="erase">擦除</button><button type="button" data-mask="restore">恢复</button><button type="button" data-mask="undo">撤销</button><label>画笔<input type="range" min="4" max="70" value="20"></label></div><div class="crop-actions"><button type="button" data-mask="cancel">取消</button><button type="button" class="primary" data-mask="save">保存贴纸</button></div></section>`;
  document.body.appendChild(overlay);
  const canvas=overlay.querySelector('canvas'),ctx=canvas.getContext('2d'),source=document.createElement('canvas');source.width=source.height=640;
  const im=new Image();im.src=draft.photo.thumb||draft.photo.full;await im.decode();
  const fit=Math.min(600/im.width,600/im.height);source.getContext('2d').drawImage(im,(640-im.width*fit)/2,(640-im.height*fit)/2,im.width*fit,im.height*fit);ctx.drawImage(source,0,0);
  let mode='erase',painting=false,undo=[];
  function paint(e){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*640/r.height;ctx.save();ctx.beginPath();ctx.arc(x,y,Number(overlay.querySelector('input').value),0,Math.PI*2);ctx.clip();if(mode==='erase')ctx.clearRect(0,0,640,640);else{ctx.clearRect(0,0,640,640);ctx.drawImage(source,0,0);}ctx.restore();}
  canvas.onpointerdown=e=>{if(!e.isPrimary)return;undo.push(ctx.getImageData(0,0,640,640));if(undo.length>8)undo.shift();painting=true;canvas.setPointerCapture(e.pointerId);paint(e);};
  canvas.onpointermove=e=>{if(painting&&e.isPrimary)paint(e);};canvas.onpointerup=canvas.onpointercancel=()=>painting=false;
  overlay.onclick=async e=>{const action=e.target.dataset.mask;if(!action)return;if(action==='cancel')overlay.remove();else if(action==='save'){try{draft.photo.thumb=await stickerFromImage(canvas);overlay.remove();render();}catch(error){toast(error.message);}}else if(action==='undo'){if(undo.length)ctx.putImageData(undo.pop(),0,0);}else{mode=action;overlay.querySelectorAll('[data-mask=erase],[data-mask=restore]').forEach(b=>b.classList.toggle('on',b.dataset.mask===mode));}};
};

actions.pickMonth=()=>{
  const overlay=document.createElement('div');overlay.className='crop-overlay';overlay.innerHTML=`<section class="crop-dialog"><h2>选择年月</h2><label>年月<input type="month" value="${month}" aria-label="选择年月"></label><div class="crop-actions"><button type="button">取消</button><button type="button" class="primary">确定</button></div></section>`;document.body.appendChild(overlay);
  const buttons=overlay.querySelectorAll('button');buttons[0].onclick=()=>overlay.remove();buttons[1].onclick=()=>{const value=overlay.querySelector('input').value;if(/^\d{4}-\d{2}$/.test(value)){month=value;overlay.remove();render();}};
};

// Stable pseudo-random scatter, so repainting never rearranges saved positions.
function tileSeed(key){let n=2166136261;for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619);return (n>>>0)/4294967296;}
wallData=function(){
  const p=j.period(data,wallType,wallDate),visible=p.photos.filter(m=>!p.layout.hidden[m.id]);
  const pages=Math.max(1,Math.ceil(visible.length/24));wallPage=Math.max(0,Math.min(wallPage,pages-1));
  const tiles=visible.slice(wallPage*24,wallPage*24+24).map((m,i)=>{
    const seed=tileSeed(m.id+p.key),size=scales[m.id]||(visible.length>12?17:23)+seed*7;
    const position=p.layout.positions[m.id]||{x:8+tileSeed(m.id+'x')*84,y:8+tileSeed(m.id+'y')*80};
    return {m,size,...position,angle:-18+seed*36,z:1+Math.floor(tileSeed(m.id+'z')*24)};
  });return {...p,pages,tiles};
};
// All wall gestures use the board's actual dimensions, including landscape boards.
let wallGesture=null,wallTop=100;
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])$('app').addEventListener(type,e=>{
  if(view!=='wall'||!adjust)return;
  const tile=e.target.closest('[data-tile]'),handle=e.target.closest('.resize-handle');
  if(type==='pointerdown'){
    if(!tile&&!handle)return;e.stopImmediatePropagation();const el=tile||$('board').querySelector(`[data-tile="${selectedTile}"]`);if(!el)return;
    if(!handle)showResizeHandle(el);el.style.setProperty('z-index',++wallTop,'important');const board=$('board').getBoundingClientRect();
    // offsetLeft is unaffected by rotation; rects would cause a jump on first drag.
    wallGesture={el,id:el.dataset.tile,handle:!!handle,x:e.clientX,y:e.clientY,left:el.offsetLeft,top:el.offsetTop,width:el.offsetWidth,height:el.offsetHeight,board,p:wallData()};e.target.setPointerCapture(e.pointerId);e.preventDefault();
  }else if(wallGesture){
    e.stopImmediatePropagation();const g=wallGesture,dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(type==='pointermove'){
      if(g.handle){const width=Math.max(g.board.width*.12,Math.min(g.board.width*.6,g.width+dx));g.el.style.width=width+'px';g.el.style.height=width+'px';}
      else{g.el.style.left=Math.max(0,Math.min(g.board.width-g.el.offsetWidth,g.left+dx))+'px';g.el.style.top=Math.max(0,Math.min(g.board.height-g.el.offsetHeight,g.top+dy))+'px';}
      const h=$('board').querySelector('.resize-handle');if(h)placeResizeHandle(g.el,h);
    }else{
      wallGesture=null;const x=Math.max(0,Math.min(100,g.el.offsetLeft/Math.max(1,g.board.width-g.el.offsetWidth)*100)),y=Math.max(0,Math.min(100,g.el.offsetTop/Math.max(1,g.board.height-g.el.offsetHeight)*100));
      scales[g.id]=g.el.offsetWidth/g.board.width*100;localStorage.setItem(scaleKey,JSON.stringify(scales));
      try{setLayout(g.p,l=>{l.positions[g.id]={x,y};});}catch(error){toast(error.message);}
    }
  }
},true);

let motionFrame=0,motionBodies=[],motionLast=0,motionUntil=0,tiltX=0,tiltY=0,lastImpact=0;
function collisionFeedback(speed){
  const now=performance.now();if(now-lastImpact<65||speed<25)return;lastImpact=now;
  navigator.vibrate?.(Math.min(22,Math.round(speed/12)));
}
function updateWallTilt(gamma,beta){
  // Apply every sensor sample directly, with stronger acceleration to reduce initial lag.
  tiltX=Math.max(-40,Math.min(40,gamma))*28;
  tiltY=Math.max(-35,Math.min(35,beta-25))*24;
  startWallMotion();
}
function startWallMotion(kick=false){
  const board=$('board');if(!board||adjust||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(motionBodies.some(b=>!b.el.isConnected))motionBodies=[];
  if(!motionBodies.length)motionBodies=[...board.querySelectorAll('[data-tile]')].map(el=>({el,x:el.offsetLeft,y:el.offsetTop,vx:0,vy:0,w:el.offsetWidth,h:el.offsetHeight}));
  for(const b of motionBodies)if(kick){b.vx+=(Math.random()-.5)*650;b.vy-=150+Math.random()*300;}
  motionUntil=performance.now()+(kick?4200:1800);
  if(!motionFrame){motionLast=performance.now();motionFrame=requestAnimationFrame(stepWallMotion);}
}
function stepWallMotion(now){
  motionFrame=0;const board=$('board');if(view!=='wall'||adjust||!board){motionBodies=[];return;}
  const dt=Math.min(.032,(now-motionLast)/1000);motionLast=now;
  motionBodies=motionBodies.filter(b=>b.el.isConnected);
  for(const b of motionBodies){b.vx=(b.vx+tiltX*dt)*.986;b.vy=(b.vy+(90+tiltY)*dt)*.986;b.x+=b.vx*dt;b.y+=b.vy*dt;
    for(const axis of ['x','y']){const v=axis==='x'?'vx':'vy',limit=Math.max(0,(axis==='x'?board.clientWidth-b.w:board.clientHeight-b.h));if(b[axis]<0||b[axis]>limit){collisionFeedback(Math.abs(b[v]));b[axis]=Math.max(0,Math.min(limit,b[axis]));b[v]*=-.65;}}
  }
  for(let i=0;i<motionBodies.length;i++)for(let k=i+1;k<motionBodies.length;k++){const a=motionBodies[i],b=motionBodies[k],dx=b.x+b.w/2-a.x-a.w/2,dy=b.y+b.h/2-a.y-a.h/2,d=Math.hypot(dx,dy)||1,min=(a.w+b.w)*.27;if(d<min){const nx=dx/d,ny=dy/d,relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(relative<0){a.vx+=relative*nx*.7;a.vy+=relative*ny*.7;b.vx-=relative*nx*.7;b.vy-=relative*ny*.7;collisionFeedback(-relative);}const overlap=(min-d)/2;a.x-=nx*overlap;b.x+=nx*overlap;a.y-=ny*overlap;b.y+=ny*overlap;}}
  for(const b of motionBodies){b.el.style.left=Math.max(0,Math.min(board.clientWidth-b.w,b.x))+'px';b.el.style.top=Math.max(0,Math.min(board.clientHeight-b.h,b.y))+'px';b.el.style.transform=`rotate(${Math.max(-25,Math.min(25,b.vx/12))}deg)`;}
  if(now<motionUntil)motionFrame=requestAnimationFrame(stepWallMotion);else motionBodies=[];
}
playWallShake=()=>startWallMotion(true);
actions.shake=async()=>{
  try{
    for(const Sensor of [window.DeviceMotionEvent,window.DeviceOrientationEvent])if(typeof Sensor?.requestPermission==='function'){const permission=await Sensor.requestPermission();if(permission!=='granted')toast('未获得传感器权限，仍可点按钮摇动');}
  }catch(error){toast('传感器不可用，仍可点按钮摇动');}
  startWallMotion(true);
};
window.addEventListener('deviceorientation',e=>{if(view!=='wall'||e.gamma==null)return;if(e.beta==null)return;const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;updateWallTilt(e.gamma*Math.cos(angle)+(e.beta-25)*Math.sin(angle),25+(e.beta-25)*Math.cos(angle)-e.gamma*Math.sin(angle));});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(motionFrame);motionFrame=0;motionBodies=[];}});
initializePhotoStorage();
