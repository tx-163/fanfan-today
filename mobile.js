/* Mobile presentation layer. The journal and storage logic lives in the preview above. */
const asset=''
const customCategoryKey='fanfan-custom-categories-v1'
const categoryListKey='fanfan-category-list-v1'
try{
  const saved=JSON.parse(localStorage.getItem(categoryListKey)||'null')
  if(Array.isArray(saved)){const names=[...new Set(saved.filter(c=>typeof c==='string'&&c.trim()&&c!=='其他'))];j.categories.splice(0,j.categories.length,...names,'其他')}
  else for(const c of JSON.parse(localStorage.getItem(customCategoryKey)||'[]'))if(typeof c==='string'&&!j.categories.includes(c))j.categories.splice(j.categories.length-1,0,c)
}catch(_){}
const saveCategories=()=>localStorage.setItem(categoryListKey,JSON.stringify(j.categories))
const wallBackgroundKey='fanfan-wall-background-v1'
let customWallBackground='';try{customWallBackground=localStorage.getItem(wallBackgroundKey)||''}catch(_){}
let wallBackgroundCustom=!!customWallBackground&&localStorage.getItem('fanfan-wall-background-mode-v1')==='custom',backgroundChooser=false
const icon=(name)=>`<img class="nav-icon" src="${asset}${name}" alt="">`
Object.assign(titles,{calendar:'今天吃了什么？',wall:'贴纸墙',day:'当天记录',editor:'记录一顿',draw:'下一顿，吃什么？',result:'盲盒结果',candidates:'盲盒候选'})

function mobileNav(){
  if(view==='editor')return ''
  const items=[['calendar','日历','nav-calendar.svg'],['wall','贴纸墙','nav-macarons.svg'],['draw','盲盒','nav-gift.svg']]
  return '<nav class="bar" aria-label="底部导航">'+items.map(([name,label,pic])=>button(icon(pic)+label,name==='wall'?'wall':'tab',name==='wall'?month+'-01':name,(name===view||name==='draw'&&['result','candidates'].includes(view))?'on':'')).join('')+'</nav>'
}
function mobileHeading(){
  if(view==='calendar')return `<header class="head home-head"><button type="button" class="avatar" data-action="profileOpen" aria-label="设置头像和昵称" title="设置头像和昵称">${avatarData?`<img src="${esc(avatarData)}" alt="我的头像">`:'<span aria-hidden="true">●</span>'}</button><h1>${nickname?esc(nickname)+'，':''}今天吃什么？</h1></header>`
  if(view==='draw')return ''
  if(view==='editor')return '<header class="head editor-head">'+button('‹','back','','ghost')+'<h1>记录一顿</h1><span aria-hidden="true" class="editor-head-decor">🐾 ✦</span></header>'
  return '<header class="head">'+button('‹','back','','ghost')+'<h1>'+titles[view]+'</h1></header>'
}
const avatarKey='fanfan-avatar-v1'
let avatarData='';try{avatarData=localStorage.getItem(avatarKey)||''}catch(_){}
const nicknameKey='fanfan-nickname-v1'
let nickname='';try{nickname=(localStorage.getItem(nicknameKey)||'').trim().slice(0,16)}catch(_){}
let profileOpen=false
const profilePanel=()=>`<div class="profile-overlay" role="presentation"><section class="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profileTitle"><div class="profile-dialog-head"><h2 id="profileTitle">本机资料</h2>${button('×','profileClose','','profile-close')}</div><label class="profile-photo">${avatarData?`<img src="${esc(avatarData)}" alt="当前头像">`:'<span aria-hidden="true">●</span>'}<span>选择头像</span><input id="avatarUpload" type="file" accept="image/*" aria-label="选择头像"></label><label class="profile-name">昵称<input id="nicknameInput" type="text" maxlength="16" value="${esc(nickname)}" placeholder="输入你的昵称"></label><p>头像和昵称保存在当前浏览器。</p>${button('保存','profileSave','','primary full')}</section></div>`
actions.profileOpen=()=>{profileOpen=true;render();$('nicknameInput')?.focus()}
actions.profileClose=()=>{profileOpen=false;render()}
actions.profileSave=()=>{nickname=($('nicknameInput')?.value||'').trim().slice(0,16);localStorage.setItem(nicknameKey,nickname);profileOpen=false;render();toast('资料已保存')}
let lastMobileView=''
let animateWallEntry=false
render=function(){
  animateWallEntry=view==='wall'&&lastMobileView!=='wall'
  $('app').className=view==='calendar'?'calendar-page screen-enter':'screen-enter'
  $('app').innerHTML=mobileHeading()+screens[view]()+mobileNav()+(profileOpen?profilePanel():'')
  lastMobileView=view
  if(view==='wall'||view==='day')queueMicrotask(upgradeLegacyStickers)
}

screens.calendar=function(){
  const m=j.calendar(data,month,current)
  const cells=m.cells.map(c=>c.n?`<button class="cell ${c.current?'today':''} ${c.count?'has-meal':''}" aria-label="${c.key}，${c.count}条记录" data-action="day" data-value="${c.key}"><span>${c.n}</span>${c.photos.map(p=>img(p,'饭菜贴纸')).join('')}${c.more?'<b>+'+c.more+'</b>':''}</button>`:'<div class="cell"></div>').join('')
  return `<section class="paper notebook"><div class="rings">${'<i></i>'.repeat(11)}</div><div class="month-row">${button('‹','month',-1)}<h2>${month.replace('-', '年')}月</h2>${button('›','month',1)}</div><img class="calendar-watermark" src="${asset}cat-chef-egg-tart.png" alt=""><div class="grid week">${[...'一二三四五六日'].map(d=>'<span>'+d+'</span>').join('')}</div><div class="grid">${cells}</div></section><div class="stats-row"><div class="stat-pill brown"><span>本月记录<small>monthly</small></span><span class="stat-emoji" aria-hidden="true">🥯</span><strong>${m.checkins}<em>天</em></strong></div><div class="stat-pill peach"><span>连续打卡<small>streak</small></span><span class="stat-emoji" aria-hidden="true">🍦</span><strong>${m.streak}<em>天</em></strong></div><div class="stat-pill cream"><span>收集贴纸<small>stickers</small></span><span class="stat-emoji" aria-hidden="true">⭐</span><strong>${m.stickers}<em>张</em></strong></div></div><button class="home-banner" data-action="add" data-value="${current}" aria-label="记录一顿"><img src="${asset}banner-redrawn-hd.png" alt="人生苦短，再来一碗。记录一顿"></button>${!m.stickers?button('填入示例记录','demo','','ghost demo-link'):''}`
}

screens.day=function(){
  const meals=j.mealsFor(data,day)
  const cards=meals.map((m,i)=>`<article class="day-card"><div class="day-photo">${img(m.photo.full,m.name,'day-photo-main')}${img(m.photo.thumb||m.photo.full,m.name+'贴纸','day-photo-sticker')}</div><div class="day-card-body"><div class="day-meal-meta">${esc(m.type)} · ${esc(m.time)}</div><h2>${esc(m.name)}</h2>${m.note?note(m.note):'<p class="day-empty-note">这一顿的小记</p>'}<div class="day-card-footer">${button('编辑','editMeal',m.id,'ghost')}<span>${i+1} / ${meals.length}</span></div></div></article>`).join('')
  return `<div class="day-intro"><h2>${Number(day.slice(5,7))}月${Number(day.slice(8,10))}日</h2><p>${meals.length?'这一天记录了 '+meals.length+' 顿':'这一天还没有记录'}</p></div>${meals.length?`<div class="day-carousel" id="dayCarousel" aria-label="当天每顿饭，左右滑动查看">${cards}</div>${meals.length>1?`<div class="day-pager">${button('‹','daySlide',-1,'ghost')}<span id="dayIndex">1 / ${meals.length}</span>${button('›','daySlide',1,'ghost')}</div>`:''}`:'<section class="paper empty">记下一顿喜欢的饭吧。</section>'}${button('＋ 再记一顿','add',day,'primary full day-add')}`
}
actions.daySlide=direction=>{const rail=$('dayCarousel');if(!rail)return;rail.scrollBy({left:Number(direction)*(rail.querySelector('.day-card').getBoundingClientRect().width+14),behavior:'smooth'})}
$('app').addEventListener('scroll',e=>{if(e.target.id!=='dayCarousel')return;const rail=e.target,card=rail.querySelector('.day-card');if(!card)return;const index=Math.min(rail.children.length,Math.max(1,Math.round(rail.scrollLeft/(card.getBoundingClientRect().width+14))+1));const label=$('dayIndex');if(label)label.textContent=index+' / '+rail.children.length},true)

const formIcon={
  food:'<svg viewBox="0 0 24 24"><path d="M4 13h16l-2 7H6l-2-7ZM8 10c-2-2 2-3 0-5m4 5c-2-2 2-4 0-7m4 7c-2-2 2-3 0-5"/></svg>',
  date:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18"/></svg>',
  meal:'<svg viewBox="0 0 24 24"><path d="M5 2v9m3-9v9M2 2v6c0 3 2 4 4 4v10m11-20c-2 2-3 5-3 9v2h5V2Zm0 11v9"/></svg>',
  note:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="15" height="18" rx="2"/><path d="M7 8h7M7 12h7m-7 4h4m6 1 5-5-2-2-5 5-1 3Z"/></svg>',
  gift:'<svg viewBox="0 0 24 24"><rect x="3" y="10" width="18" height="11" rx="2"/><path d="M2 7h20v4H2zm10 0v14M12 7C5 7 7 1 11 4l1 3Zm0 0c7 0 5-6 1-3l-1 3Z"/></svg>'
}
screens.editor=function(){
  const m=editMeal
  const mealChoices=j.mealTypes.map(type=>`<label class="meal-choice"><input type="radio" name="type" value="${type}" ${m.type===type?'checked':''}><span>${type}</span></label>`).join('')
  return `<form id="mealForm"><label class="upload-zone"><div id="imagePreview">${m.photo?img(m.photo.full,m.name):'<div class="placeholder"><img src="'+asset+'cat-chef-egg-tart.png" alt=""><b>拍下这一顿</b><small>上传后调整成 4:3</small></div>'}</div><img class="editor-photo-cat" src="${asset}cat-chef-egg-tart.png" alt=""><span class="photo-change">▣ 更换照片</span><input id="mealPhoto" type="file" accept="image/*" aria-label="上传饭菜照片并裁剪成4比3"></label><div id="processing" class="processing" role="status"></div><section class="paper form-list"><div class="form-row"><span class="form-symbol">${formIcon.food}</span><label>吃了什么${input('name',m.name)}</label></div><div class="form-row"><span class="form-symbol">${formIcon.date}</span><div class="row split"><label>日期${input('date',m.date,'date')}</label><label>时间${input('time',m.time,'time')}</label></div></div><div class="form-row"><span class="form-symbol">${formIcon.meal}</span><div class="meal-field"><div class="field-title">餐次</div><div class="meal-choices">${mealChoices}</div></div></div><div class="form-row"><span class="form-symbol">${formIcon.note}</span><label>这一顿的小记<textarea name="note" maxlength="300" placeholder="这一顿有什么想记下的？">${esc(m.note)}</textarea></label></div><div class="form-row"><span class="form-symbol">${formIcon.gift}</span><div class="candidate-fields"><label class="favorite-toggle"><span>加入吃什么盲盒</span><input name="favorite" type="checkbox" ${Object.values(data.candidates).some(c=>c.mealId===m.id)?'checked':''}><i aria-hidden="true"></i></label><label>候选分类${select('category',j.categories,'其他')}</label><div class="category-add"><input id="categoryName" maxlength="12" placeholder="输入新分类" aria-label="新分类名称">${button('＋ 添加','addCategory','','secondary')}</div></div></div></section><button class="primary full editor-save">保存这一顿</button></form>${data.meals[m.id]?button('删除这顿饭','deleteMeal',m.id,'ghost full'):''}`
}

screens.draw=function(){
  const count=j.candidates(data,category,true)
  const icons={'':'▦','粥':'🥣','面':'🍜','水饺':'🥟','米饭':'🍚','粉类':'🍝','包子／饼':'🥯','甜点':'🧁','饮品':'🧋','其他':'✦'}
  return `<div class="draw-intro"><h2>吃什么盲盒</h2><h1>下一顿，吃什么？</h1></div><div class="draw-hero"><img class="gift-cat-art" src="${asset}gift-cat-v2.png" alt="礼盒和厨师猫"><img class="draw-float food-left" src="${asset}icon-mystery-burger.png" alt=""><span class="draw-float food-right">🥧</span><span class="draw-float food-low">🍜</span></div><div class="draw-filter">${['',...j.categories].map(c=>button(`<span aria-hidden="true">${icons[c]||'✦'}</span>${c||'全部'}`,'category',c,'pill '+(c===category?'on':''))).join('')}</div><div class="draw-count">已有 <strong>${count.length}</strong> 道候选 <span>│</span> ${button('管理候选 ›','manage',category,'ghost')}</div>${count.length?button('开盲盒','open','','primary full draw-open'):button('添加候选','manage',category,'primary full draw-open')}`
}

screens.result=function(){
  if(!result)return '<section class="paper empty">先去打开一个盲盒吧。</section>'
  return `<section class="paper result-card"><div class="result-hero">${result.photo?img(result.photo.full,result.name,'result-photo'):`<img class="result-photo" src="${asset}cat-noodles.png" alt="饭饭推荐">`}<img class="result-cat" src="${asset}cat-chef-egg-tart.png" alt="厨师猫"><span class="result-spark one">⭐</span><span class="result-spark two">⭐</span></div><div class="result-body"><h2 class="result-title">今天吃${esc(result.name)}</h2><div class="result-sub">${esc(result.category)} · 下一顿灵感</div><div class="result-last">${result.lastDate?'上次记录：'+esc(result.lastDate):'第一次吃这道美味'}</div></div></section><div class="result-actions">${button('再抽一次','reroll','','secondary')}${button(result.chosen?'去记录这顿':'就吃这个',result.chosen?'recordResult':'choose','','primary')}</div><div class="draw-count">${result.remaining?'还剩 '+result.remaining+' 道可以抽':'本轮已抽完'}</div>`
}

const oldCandidateList=screens.candidates
screens.candidates=function(){
  if(editCandidate)return oldCandidateList().replace('<form id="candidateForm">','<form id="candidateForm" class="form-list">')
  const list=j.candidates(data,candidateFilter,false)
  return `<div class="page-intro"><div class="sub">把想吃的都装进来</div></div><div class="filter-row category-filter" style="margin-bottom:16px">${['',...j.categories].map(c=>`<span class="category-chip">${button(c||'全部','candidateFilter',c,'pill '+(c===candidateFilter?'on':''))}${c&&c!=='其他'?button('×','removeCategory',c,'category-remove'):''}</span>`).join('')}</div><div class="category-add"><input id="categoryName" maxlength="12" placeholder="新增自己的分类" aria-label="新分类名称">${button('＋ 添加分类','addCategory','','secondary')}</div><section class="paper">${list.length?list.map(c=>`<div class="candidate-row">${c.photo?img(c.photo.full,c.name):'<span>◌</span>'}<div class="info"><b>${esc(c.name)}</b><small>${esc(c.category)} · ${c.enabled?'可抽':'已暂停'}</small></div>${button('编辑','editCandidate',c.id,'ghost')}</div>`).join(''):'<div class="empty">这一类还没有候选。</div>'}</section><div class="draw-count">共 ${list.length} 道候选</div>${button('＋ 添加候选','addCandidate','','primary full')}`
}
actions.addCategory=()=>{
  const name=$('categoryName')?.value.trim()
  if(!name){toast('请填写分类名称');return}
  if(j.categories.includes(name)){toast('这个分类已经有了');return}
  j.categories.splice(j.categories.length-1,0,name)
  saveCategories()
  if(view==='editor'){
    const chooser=$('mealForm')?.querySelector('select[name="category"]')
    if(chooser){const option=new Option(name,name,true,true);chooser.add(option,chooser.options.length-1)}
    $('categoryName').value=''
  }else{candidateFilter=name;render()}
  toast('分类已添加')
}
actions.removeCategory=name=>{
  if(!name||name==='其他'||!j.categories.includes(name))return
  const used=Object.values(data.candidates).filter(c=>c.category===name)
  if(!confirm(`删除“${name}”分类？${used.length?`其中 ${used.length} 道候选会移到“其他”。`:''}`))return
  for(const c of used)edit('saveCandidate',{...c,category:'其他'})
  j.categories.splice(j.categories.indexOf(name),1);saveCategories()
  if(candidateFilter===name)candidateFilter=''
  if(category===name)category=''
  render();toast('分类已删除')
}

const oldWallData=wallData
const scaleKey='fanfan-sticker-scale-v1'
let scales={};try{scales=JSON.parse(localStorage.getItem(scaleKey))||{}}catch(_){}
let selectedTile=''
wallData=function(){
  const p=oldWallData()
  p.tiles=p.tiles.map(t=>({...t,size:scales[t.m.id]||t.size}))
  return p
}
const wallIcons={
  background:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 6-5 4 3 4-5 4 5"/></svg>',
  adjust:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 9 9-6 9 6-9 6Z"/><path d="m3 14 9 6 9-6M3 18l9 5 9-5"/></svg>',
  shake:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="3" transform="rotate(13 12 12)"/><path d="M2 7q-2 5 0 10m20-10q2 5 0 10"/></svg>',
  save:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v13m-5-5 5 5 5-5M3 17v4h18v-4"/></svg>'
}
const wallAction=(icon,label,action,primary=false)=>`<button type="button" class="${primary?'primary':''}" data-action="${action}">${wallIcons[icon]}<span>${label}</span></button>`
screens.wall=function(){
  const p=wallData()
  const tiles=p.tiles.map((t,i)=>`<img data-tile="${t.m.id}" src="${esc(t.m.photo.thumb)}" alt="${esc(t.m.name)}" style="width:${t.size}%;height:${t.size/1.4}%;left:${t.x*(1-t.size/100)}%;top:${t.y*(1-t.size/140)}%;animation-delay:${i*70}ms;${selectedTile===t.m.id?'z-index:2':''}">`).join('')
  const boardColor=p.layout.background===0?'#fff':j.backgrounds[p.layout.background]
  const boardStyle=wallBackgroundCustom&&customWallBackground?`background-color:${boardColor};background-image:url('${customWallBackground}');background-size:cover;background-position:center`:`background:${boardColor}`
  const periodLabel=wallType==='year'?p.start.slice(0,4)+'年':p.start.slice(0,7).replace('-','年')+'月'
  return `<div class="wall-heading"><div class="wall-month">${button('‹','wallMove',-1,'ghost')}<b>${periodLabel}</b>${button('›','wallMove',1,'ghost')}</div><div class="period-switch">${button('本周','wallType','week',wallType==='week'?'on':'')}${button('本月','wallType','month',wallType==='month'?'on':'')}${button('本年','wallType','year',wallType==='year'?'on':'')}</div></div><div class="wall-decor" aria-hidden="true"><span>✦</span><span>🐾</span></div><div id="board" class="wall-board ${adjust?'editing':''} ${animateWallEntry?'entering':''}" style="${boardStyle}">${wallBackgroundCustom&&customWallBackground?'':`<img class="wall-mascot" src="${asset}cat-taro.png" alt="">`}${tiles||'<div class="empty">这个时段还没有贴纸，记录一顿后就会出现在这里。</div>'}<div id="wallProcessing" class="wall-processing" role="status" hidden>正在为旧照片制作贴纸…</div></div><div class="wall-actions">${wallAction('background','换背景','background')}${wallAction('adjust',adjust?'完成调整':'调整贴纸','adjust')}${wallAction('shake','摇一摇','shake')}${wallAction('save','保存图片','exportWall',true)}</div>${backgroundChooser?`<div class="background-chooser"><span>选择背景</span>${j.backgrounds.map((color,i)=>`<button type="button" data-action="wallPreset" data-value="${i}" style="background:${color}" aria-label="预设背景${i+1}"></button>`).join('')}<label class="background-upload">＋ 上传图片<input id="wallBackgroundUpload" type="file" accept="image/*"></label></div>`:''}${p.pages>1?`<div class="actions">${button('上一页','wallPage',-1)}<small>${wallPage+1} / ${p.pages}</small>${button('下一页','wallPage',1)}</div>`:''}${adjust?'<p class="muted" style="font-size:12px">拖动贴纸移动；点选后拖动右下角圆点缩放。</p>':''}`
}
actions.wallType=type=>{const selected=wallDate;wallType=type;wallDate=type==='week'?selected:type==='year'?selected.slice(0,4)+'-01-01':selected.slice(0,7)+'-01';wallPage=0;render()}
actions.background=()=>{backgroundChooser=!backgroundChooser;render()}
actions.wallPreset=value=>{const p=wallData();wallBackgroundCustom=false;localStorage.setItem('fanfan-wall-background-mode-v1','preset');backgroundChooser=false;setLayout(p,l=>{l.background=Number(value)})}
let upgradingLegacy=false
const legacyFailed=new Set()
async function upgradeLegacyStickers(){
  if(upgradingLegacy||!['wall','day'].includes(view))return
  const shown=view==='wall'?wallData().tiles.map(t=>t.m):j.mealsFor(data,day)
  const old=shown.filter(m=>m.photo?.thumb?.startsWith('data:image/jpeg')&&!legacyFailed.has(m.id))
  if(!old.length)return
  upgradingLegacy=true
  const indicator=$('wallProcessing');if(indicator)indicator.hidden=false
  let changed=false
  try{
    for(const meal of old){
      try{
        const blob=await (await fetch(meal.photo.full)).blob()
        const cutout=await removeAndOutline(blob)
        if(cutout.length>1000000)throw Error('贴纸图片过大')
        edit('saveMeal',{...meal,photo:{...meal.photo,thumb:cutout}})
        changed=true
      }catch(error){legacyFailed.add(meal.id);toast('旧照片抠图失败，请检查网络后重新上传')}
    }
  }finally{upgradingLegacy=false;if(['wall','day'].includes(view)&&changed)render();else if(indicator)indicator.hidden=true}
}
actions.exportWall=async()=>{
  const p=wallData(),canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1512
  const ctx=canvas.getContext('2d');ctx.fillStyle=p.layout.background===0?'#fff':j.backgrounds[p.layout.background];ctx.fillRect(0,0,1080,1512)
  if(wallBackgroundCustom&&customWallBackground){const background=new Image();background.src=customWallBackground;await background.decode();const scale=Math.max(1080/background.width,1512/background.height),w=background.width*scale,h=background.height*scale;ctx.drawImage(background,(1080-w)/2,(1512-h)/2,w,h)}
  for(const t of p.tiles){
    const im=new Image();im.src=t.m.photo.thumb;await im.decode()
    const side=t.size/100*1080,x=t.x/100*(1080-side),y=t.y/100*(1512-side)
    const fit=Math.min(side/im.width,side/im.height),w=im.width*fit,h=im.height*fit
    ctx.drawImage(im,x+(side-w)/2,y+(side-h)/2,w,h)
  }
  const link=document.createElement('a');link.download='饭饭贴纸墙.png';link.href=canvas.toDataURL('image/png');link.click()
}
function playWallShake(){
  const board=$('board');if(!board)return
  board.classList.remove('shaking');void board.offsetWidth;board.classList.add('shaking')
}
actions.shake=async()=>{
  if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'){
    try{const granted=await DeviceMotionEvent.requestPermission();if(granted!=='granted')toast('未获得运动传感器权限')}catch(_){toast('未获得运动传感器权限')}
  }
  playWallShake()
  toast('摇动手机，贴纸会跟着摆动')
}
let lastShake=0
window.addEventListener('devicemotion',e=>{
  if(view!=='wall')return
  const a=e.accelerationIncludingGravity||e.acceleration
  if(!a)return
  const force=Math.hypot(a.x||0,a.y||0,a.z||0)
  if(force>22&&Date.now()-lastShake>800){lastShake=Date.now();playWallShake()}
})
$('app').addEventListener('click',e=>{
  const tile=e.target.closest('[data-tile]')
  if(view==='wall'&&adjust&&tile)showResizeHandle(tile)
})
$('app').addEventListener('change',async e=>{
  if(e.target.id!=='wallBackgroundUpload')return
  const file=e.target.files?.[0];if(!file)return
  if(!file.type.startsWith('image/')){toast('请选择图片文件');return}
  const url=URL.createObjectURL(file)
  try{const im=new Image();im.src=url;await im.decode();const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1008;const ctx=canvas.getContext('2d');const scale=Math.max(canvas.width/im.width,canvas.height/im.height),w=im.width*scale,h=im.height*scale;ctx.drawImage(im,(canvas.width-w)/2,(canvas.height-h)/2,w,h);customWallBackground=canvas.toDataURL('image/jpeg',.76);localStorage.setItem(wallBackgroundKey,customWallBackground);localStorage.setItem('fanfan-wall-background-mode-v1','custom');wallBackgroundCustom=true;backgroundChooser=false;render();toast('背景已更新')}
  catch(error){toast('背景图片保存失败，请换一张')}
  finally{URL.revokeObjectURL(url)}
})
$('app').addEventListener('change',async e=>{
  if(e.target.id!=='avatarUpload')return
  const file=e.target.files?.[0];if(!file)return
  const pendingName=$('nicknameInput')?.value
  if(!file.type.startsWith('image/')){toast('请选择图片文件');return}
  const url=URL.createObjectURL(file)
  try{
    const im=new Image();im.src=url;await im.decode()
    const cropped=await showCropDialog(im,{width:480,height:480,title:'调整头像',hint:'拖动照片、缩放画面，头像固定为 1:1 正方形'})
    const bitmap=await createImageBitmap(cropped)
    const c=document.createElement('canvas');c.width=c.height=240
    c.getContext('2d').drawImage(bitmap,0,0,240,240);bitmap.close()
    const nextAvatar=c.toDataURL('image/jpeg',.88)
    localStorage.setItem(avatarKey,nextAvatar)
    avatarData=nextAvatar
    render()
    if(pendingName!==undefined&&$('nicknameInput'))$('nicknameInput').value=pendingName
  }catch(error){if(error!=='cancel')toast('头像保存失败，请换一张图片')}
  finally{URL.revokeObjectURL(url)}
})
$('app').addEventListener('change',async e=>{
  if(e.target.id!=='mealPhoto')return
  const file=e.target.files?.[0];if(!file)return
  if(!file.type.startsWith('image/')){toast('请选择图片文件');return}
  const field=e.target,save=$('mealForm')?.querySelector('.editor-save')
  if(save)save.disabled=true
  const objectUrl=URL.createObjectURL(file)
  try{
    const image=new Image();image.src=objectUrl;await image.decode()
    await Promise.resolve(file)
      .then(async cropped=>{
        const task=readPhoto(cropped);photoPending=task
        try{
          const photo=await task
          editMeal.photo=photo
          if($('imagePreview'))$('imagePreview').innerHTML=img(photo.full,'4:3照片预览','pic')
        }finally{if(photoPending===task)photoPending=null}
      })
  }catch(error){if(error!=='cancel')toast(error.message||'照片处理失败，请重试')}
  finally{URL.revokeObjectURL(objectUrl);field.value='';if(save)save.disabled=false}
})
function showCropDialog(image,options={}){
  return new Promise((resolve,reject)=>{
    const W=options.width||800,H=options.height||600
    const overlay=document.createElement('div');overlay.className='crop-overlay'
    overlay.innerHTML='<div class="crop-dialog" role="dialog" aria-modal="true" aria-labelledby="cropTitle"><div class="crop-header"><h2 id="cropTitle">裁剪为 4:3</h2><p>拖动照片，选择要保留的画面</p></div><canvas class="crop-canvas" width="800" height="600" aria-label="4比3照片裁剪预览"></canvas><label class="crop-zoom">缩放 <input type="range" min="1" max="2.5" step="0.01" value="1" aria-label="缩放照片"></label><div class="crop-actions"><button type="button" class="crop-cancel">取消</button><button type="button" class="primary crop-confirm">使用这张照片</button></div></div>'
    document.body.appendChild(overlay)
    const canvas=overlay.querySelector('canvas'),ctx=canvas.getContext('2d'),zoomInput=overlay.querySelector('input')
    canvas.width=W;canvas.height=H
    canvas.style.aspectRatio=W+'/'+H
    canvas.style.height='auto'
    canvas.setAttribute('aria-label',W===H?'1比1头像裁剪预览':'4比3照片裁剪预览')
    overlay.querySelector('h2').textContent=options.title||'裁剪为 4:3'
    overlay.querySelector('.crop-header p').textContent=options.hint||'拖动照片，选择要保留的画面'
    const previousFocus=document.activeElement
    overlay.querySelector('.crop-confirm').focus()
    let offsetX=0,offsetY=0,dragStart=null
    function paint(){
      const zoom=Number(zoomInput.value),base=Math.max(W/image.width,H/image.height),w=image.width*base*zoom,h=image.height*base*zoom
      offsetX=Math.max((W-w)/2,Math.min((w-W)/2,offsetX));offsetY=Math.max((H-h)/2,Math.min((h-H)/2,offsetY))
      ctx.clearRect(0,0,W,H);ctx.drawImage(image,(W-w)/2+offsetX,(H-h)/2+offsetY,w,h)
      ctx.strokeStyle='#fff9';ctx.lineWidth=2;ctx.strokeRect(W/3,0,W/3,H);ctx.strokeRect(0,H/3,W,H/3)
    }
    function finish(value,error){overlay.remove();document.removeEventListener('keydown',onKey);previousFocus?.focus();error?reject(error):resolve(value)}
    function onKey(e){if(e.key==='Escape')finish(null,'cancel')}
    document.addEventListener('keydown',onKey)
    canvas.addEventListener('pointerdown',e=>{dragStart={x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY};canvas.setPointerCapture(e.pointerId)})
    canvas.addEventListener('pointermove',e=>{if(!dragStart)return;const r=canvas.getBoundingClientRect();offsetX=dragStart.ox+(e.clientX-dragStart.x)*W/r.width;offsetY=dragStart.oy+(e.clientY-dragStart.y)*H/r.height;paint()})
    canvas.addEventListener('pointerup',()=>{dragStart=null});canvas.addEventListener('pointercancel',()=>{dragStart=null})
    zoomInput.addEventListener('input',paint)
    overlay.querySelector('.crop-cancel').addEventListener('click',()=>finish(null,'cancel'))
    overlay.querySelector('.crop-confirm').addEventListener('click',()=>{
      const clean=document.createElement('canvas');clean.width=W;clean.height=H
      const zoom=Number(zoomInput.value),base=Math.max(W/image.width,H/image.height),w=image.width*base*zoom,h=image.height*base*zoom
      clean.getContext('2d').drawImage(image,(W-w)/2+offsetX,(H-h)/2+offsetY,w,h)
      clean.toBlob(blob=>blob?finish(blob):finish(null,Error('裁剪失败，请重试')),'image/jpeg',.9)
    })
    paint()
  })
}
function showResizeHandle(tile){
  selectedTile=tile.dataset.tile
  const board=$('board');if(!board)return
  board.querySelector('.resize-handle')?.remove()
  board.querySelectorAll('[data-tile]').forEach(el=>el.classList.toggle('selected',el===tile))
  const h=document.createElement('button');h.type='button';h.className='resize-handle';h.setAttribute('aria-label','拖动调整贴纸大小')
  board.appendChild(h);placeResizeHandle(tile,h)
}
function placeResizeHandle(tile,h){
  const board=$('board'),r=tile.getBoundingClientRect(),b=board.getBoundingClientRect()
  h.style.left=(r.right-b.left-12)+'px';h.style.top=(r.bottom-b.top-12)+'px'
}
let resizing=null
$('app').addEventListener('pointerdown',e=>{
  if(view!=='wall'||!adjust)return
  if(e.target.classList.contains('resize-handle')){
    const tile=$('board').querySelector(`[data-tile="${selectedTile}"]`)
    if(!tile)return
    const board=$('board').getBoundingClientRect(),r=tile.getBoundingClientRect()
    resizing={id:selectedTile,tile,handle:e.target,board,left:r.left-board.left,top:r.top-board.top,start:e.clientX,size:tile.offsetWidth}
    e.target.setPointerCapture(e.pointerId);e.preventDefault()
  }else if(e.target.dataset.tile){showResizeHandle(e.target)}
})
$('app').addEventListener('pointermove',e=>{
  if(!resizing)return
  const d=resizing,limit=Math.min(d.board.width-d.left,d.board.height-d.top,d.board.width*.48)
  const size=Math.max(d.board.width*.12,Math.min(limit,d.size+e.clientX-d.start))
  d.tile.style.width=size+'px';d.tile.style.height=size+'px';placeResizeHandle(d.tile,d.handle)
  d.newSize=size
})
$('app').addEventListener('pointermove',()=>{
  if(view==='wall'&&adjust&&drag&&selectedTile){
    const tile=$('board')?.querySelector(`[data-tile="${selectedTile}"]`),h=$('board')?.querySelector('.resize-handle')
    if(tile&&h)placeResizeHandle(tile,h)
  }
})
$('app').addEventListener('pointerup',()=>{
  const d=resizing;resizing=null;if(!d?.newSize)return
  const size=Math.round(d.newSize/d.board.width*100)
  scales[d.id]=size;localStorage.setItem(scaleKey,JSON.stringify(scales))
  const p=wallData(),layout=structuredClone(p.layout),clamp=n=>Math.max(0,Math.min(100,n))
  layout.positions[d.id]={x:clamp(d.left/(d.board.width-d.newSize)*100),y:clamp(d.top/(d.board.height-d.newSize)*100)}
  edit('saveCollage',{key:p.key,...layout});render()
  const tile=$('board')?.querySelector(`[data-tile="${d.id}"]`);if(tile)showResizeHandle(tile)
})
$('app').addEventListener('pointerup',()=>{
  if(view==='wall'&&adjust&&selectedTile){
    const tile=$('board')?.querySelector(`[data-tile="${selectedTile}"]`)
    if(tile)showResizeHandle(tile)
  }
})
$('app').addEventListener('pointercancel',()=>{resizing=null})

async function removeAndOutline(file){
  const mod=await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm')
  const blob=await (mod.removeBackground||mod.default)(file,{model:'isnet'})
  const url=URL.createObjectURL(blob)
  try{
    const im=new Image();im.src=url;await im.decode()
    const side=520,scale=Math.min(1,(side-20)/Math.max(im.width,im.height))
    const w=Math.max(1,Math.round(im.width*scale)),h=Math.max(1,Math.round(im.height*scale))
    const c=document.createElement('canvas');c.width=w+20;c.height=h+20
    const x=c.getContext('2d');x.drawImage(im,10,10,w,h)
    const base=x.getImageData(0,0,c.width,c.height),out=x.createImageData(c.width,c.height)
    const a=base.data,b=out.data,W=c.width,H=c.height
    for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){
      const i=(y*W+xx)*4;if(a[i+3]>16)continue
      let edge=false
      for(let dy=-7;dy<=7&&!edge;dy++)for(let dx=-7;dx<=7;dx++){
        if(dx*dx+dy*dy>49)continue
        const nx=xx+dx,ny=y+dy
        if(nx>=0&&ny>=0&&nx<W&&ny<H&&a[(ny*W+nx)*4+3]>80){edge=true;break}
      }
      if(edge){b[i]=b[i+1]=b[i+2]=255;b[i+3]=255}
    }
    x.clearRect(0,0,W,H);x.putImageData(out,0,0);x.drawImage(im,10,10,w,h)
    return c.toDataURL('image/webp',.82)
  }finally{URL.revokeObjectURL(url)}
}
const originalReadPhoto=readPhoto
readPhoto=async function(file){
  const status=$('processing');if(status)status.textContent='正在自动抠出主体并添加白色描边…'
  try{
    const [original,cutout]=await Promise.all([originalReadPhoto(file),removeAndOutline(file)])
    if(cutout.length>1000000)throw Error('贴纸图片过大，请换一张更清晰简单的照片')
    return {full:original.full,thumb:cutout}
  }catch(error){
    throw Error('自动抠图未完成，请检查网络后重试。'+(error.message||''))
  }finally{if(status)status.textContent=''}
}
render()


