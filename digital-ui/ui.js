const D=window.DGG,$=s=>document.querySelector(s),main=$('main'),modal=$('dialog')
const paths=[
'M3 10 12 3l9 7v10H15v-6H9v6H3Z',
'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 8l-3 5-5 3 3-5Z',
'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9M19 2v6m-3-3h6',
'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
'M3 12h17m-6-6 6 6-6 6','M5 5l14 14M5 19 19 5','M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6']
const icon=i=>`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`
const pet=n=>GGM_MASCOT.html('wave',n).outerHTML
const places=D.pois.filter(p=>p.img),art=p=>`<img alt="" src="assets/landmark/${p.img}.png">`
let chapter=0,place=5,filter=0
const read=new Set(),checked=new Set()
function sheet(content){
 $('article').innerHTML='<button class="close" aria-label="关闭" onclick="modal.close()">'+icon(6)+'</button>'+content
 modal.showModal();modal.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
function home(){
 main.innerHTML=`<section class="hero" onclick="openScroll()">
 <div class="sun"></div><h1>数字光谷</h1><div class="sub">一路向东，追光五十年</div>
 <div class="skyline" role="img" aria-label="光谷马拉松终点，武汉新能源研究院马蹄莲"></div><button class="primary start">开启追光之旅 ${icon(5)}</button></section>
 ${bookHTML()}
 <section class="pad" id="homeAssistant">${guidePanel()}</section>`
 bindGuidePanel()
 $('#book input').oninput=openScroll
}
const chapters=D.chapters, stops=D.stops
const first=c=>stops.find(p=>p.id===c.stops[0]).r[0]
const panorama='https://www.720yun.com/vr/e7ajeztnev7'
// 首页上方先显示马蹄莲主图，点进去换成绘本长卷并从头开始；go(1) 等于回首页并打开长卷
function openScroll(){
 if(!$('.hero'))return
 clearInterval(promptTimer)
 $('.hero').remove()
 $('#homeAssistant').remove()
 $('#book').classList.remove('closed')
 $('#book').insertAdjacentHTML('beforeend',`<section class="journey-stories">
  <header><h2>光谷故事</h2><button onclick="storyArchive()">追光档案　›</button></header>
  <button class="current-story" onclick="detail(Number(this.dataset.stop))"></button>
  <div class="story-steps"><button onclick="stepStory(-1)">‹ 上一站</button><small></small><button onclick="stepStory(1)">下一站 ›</button></div>
 </section>`)
 chapter=0;initBook();main.scrollTop=0;fitGuide()
}
function bookHTML(){
 return `<section id="book" class="closed"><header class="title"><h2>数字绘本</h2><button class="tour-mode" onclick="demoTour()">画中游 · 华科</button><button onclick="contents()">章节目录 ☰</button></header><div class="scene"><div class="viewer"><div class="strip"><img style="aspect-ratio:${D.scroll.w}/${D.scroll.h}" draggable="false" src="${D.scroll.src}" alt="光谷马拉松手绘长卷">${stops.map(landmark).join('')}</div></div><div id="tour"></div><button class="expand" aria-label="切换全屏" onclick="expandBook()">${icon(7)}</button></div>
 <div class="pad"><input aria-label="移动长卷" type="range" min="0" max="1000" value="0"><header><small>起点 · 华中科技大学</small><small id="km">0.000 / 42.195 KM</small></header></div></section>`
}
function initBook(){
 const v=$('.viewer'),range=$('#book input')
 range.oninput=()=>v.scrollLeft=range.value/1000*(v.scrollWidth-v.clientWidth)
 v.onscroll=syncBook
 dismissed=false;lastVisible=false;jump(chapter);drag(v);tourVisibility()
}
function drag(v){
 let x,left
 v.onpointerdown=e=>{if(e.pointerType==='mouse'){x=e.clientX;left=v.scrollLeft}}
 v.onpointermove=e=>{if(x!=null&&e.buttons&&Math.abs(x-e.clientX)>4){v.setPointerCapture(e.pointerId);v.scrollLeft=left+x-e.clientX}}
 v.onpointerup=()=>x=null
}
function expandBook(){
 const v=$('.viewer'),mid=(v.scrollLeft+v.clientWidth/2)/v.scrollWidth
 main.classList.toggle('full')
 v.scrollLeft=mid*v.scrollWidth-v.clientWidth/2
 syncBook()
}
function jump(i){
 if($('.hero'))openScroll()
 if($(".real"))handDrawn()
 modal.close();const v=$('.viewer')
 v.scrollLeft=i?first(chapters[i])*v.scrollWidth-v.clientWidth*.5:0
 syncBook()
}
function syncBook(){
 const v=$('.viewer');if(!v)return
 const f=(v.scrollLeft+v.clientWidth*.5)/v.scrollWidth
 chapter=Math.max(0,chapters.findLastIndex(c=>first(c)<=(v.scrollLeft+v.clientWidth*.5+1)/v.scrollWidth))
 $('#book input').value=1000*v.scrollLeft/(v.scrollWidth-v.clientWidth)
 const points=[[0,0],...D.scroll.kms,[42.195,1]]
 const j=points.findIndex(a=>a[1]>=f),[a,b]=points[j-1],[c,d]=points[j]
 $('#km').textContent=(v.scrollLeft>=v.scrollWidth-v.clientWidth-1?42.195:a+(c-a)*(f-b)/(d-b)).toFixed(3)+' / 42.195 KM'
 tourVisibility()
 layoutLandmarks()
 const nearest=trail.slice(0,-1).reduce((a,b)=>Math.abs(stops[b].r[0]-f)<Math.abs(stops[a].r[0]-f)?b:a)
 showStory(v.scrollLeft===0?0:v.scrollLeft>=v.scrollWidth-v.clientWidth-1?stops.length-1:nearest)
}
const trail=stops.map((_,i)=>i).sort((a,b)=>stops[a].r[0]-stops[b].r[0])
function showStory(i){
 const card=$('.current-story')
 if(!card||card.dataset.stop===String(i))return
 const p=stops[i],n=trail.indexOf(i)
 card.dataset.stop=i
 const thumb=i===0?'<img src="assets/history/1976.jpg" alt="">':`<span class="story-art" style="background-position:${100*(p.r[0]-.03)/.94}% center"></span>`
 card.innerHTML=`${thumb}<span><strong>${p.name}</strong><span class="excerpt">${p.t}</span></span>`
 const steps=$('.story-steps')
 steps.firstElementChild.disabled=n===0
 steps.lastElementChild.disabled=n===trail.length-1
 steps.querySelector('small').textContent=(n+1)+' / '+trail.length
 $('#book .pad small').textContent=p.seg
}
function stepStory(direction){
 const i=trail[trail.indexOf(Number($('.current-story').dataset.stop))+direction]
 if(i===undefined)return
 const v=$('.viewer')
 const end=v.scrollWidth-v.clientWidth
 v.scrollLeft=i===stops.length-1?end:Math.min(end-3,stops[i].r[0]*v.scrollWidth-v.clientWidth/2)
 syncBook()
}
function storyArchive(){
 sheet('<h2>追光档案</h2>'+D.stories.map((s,i)=>`<button class="row" onclick="story(${i})"><img src="assets/history/${s.img}.jpg" alt="" width="64" height="44" style="object-fit:cover;border-radius:9px">${s.title}${icon(5)}</button>`).join(''))
}
function story(i){
 const s=D.stories[i]
 sheet(`<img class="cover" src="assets/history/${s.img}.jpg"><small>追光档案 / ${s.year}</small><h2>${s.title}</h2><p>${D.cats.find(c=>c.id===s.cat).story}</p>${D.nodes.filter(n=>n.y===s.year).map(n=>'<p>'+n.t+'</p>').join('')}<button class="row" onclick="storyArchive()">‹ 返回追光档案</button>`)
}
function contents(){sheet('<h2>长卷目录</h2>'+chapters.map((c,i)=>`<button class="row" onclick="jump(${i})">${c.no} · ${c.title}${icon(5)}</button>`).join(''))}
function detail(i){showStory(i);if(i===campus)return visitCampus();read.add(i);layoutLandmarks();sheet(`<small>地标 ${i+1} / 32 · ${stops[i].seg}</small><h2>${stops[i].name}</h2><p>${stops[i].t}</p><button class="primary" onclick="modal.close()">继续阅读 →</button>`)}
const campus=stops.findIndex(p=>p.id==='hust')
const guided=true
let lastVisible=false, dismissed=false
function demoTour(){
 dismissed=false;lastVisible=false
 jump(chapters.findIndex(c=>c.stops.includes('hust')))
 visitCampus()
}
function tourVisibility(){
 const host=$('#tour'),v=$('.viewer')
 if(!host||!v||$('.real'))return
 const x=stops[campus].r[0]*v.scrollWidth-v.scrollLeft
 const visible=x>0&&x<v.clientWidth
 if(visible===lastVisible&&host.childElementCount)return
 lastVisible=visible
 if(!visible){dismissed=false;host.innerHTML='';return}
 drawTour()
}
function drawTour(){
 $('#tour').innerHTML=guided&&!dismissed?`
 <aside class="invite" aria-label="追光仔的全景邀请">
  <button class="quiet" aria-label="收起邀请" onclick="dismissed=true;drawTour();layoutLandmarks()">${icon(6)}</button>
  <img src="assets/guide-wave.svg" alt="追光仔挥手">
  <b>一起逛逛武汉人才会客厅？</b>
  <div class="invite-actions">
   <button onclick="realTour()">看 360° 全景</button>
   <button onclick="campusCard()">读华科故事</button>
  </div>
 </aside>`:
 `<div class="switcher"><span>手绘</span><button onclick="realTour()">实景</button></div>`
}
function visitCampus(){
 if(!lastVisible)jump(chapters.findIndex(c=>c.stops.includes('hust')))
 if(guided){dismissed=false;drawTour();$('.scene').scrollIntoView({block:'nearest'})}
 else campusCard()
}
function campusCard(){
 read.add(campus);syncBook()
 sheet(`<small>画中游　 /　 0 KM · 马拉松起点</small><h2>华中科技大学</h2>
 <button class="campus-cover" onclick="realTour()">
 <span>360°　进入实景 →</span><b>武汉人才会客厅</b></button>
 <div class="credit">手绘封面 · 720 云全景由第三方提供，限时观看</div>
 <p>${stops[campus].t}</p><button class="row" onclick="modal.close()">回到手绘长卷 ${icon(5)}</button>`)
}
function realTour(){
 modal.close()
 $('#tour').innerHTML=`<section class="real"><header><button onclick="handDrawn()">‹ 返回手绘</button><b>武汉人才会客厅</b><a href="${panorama}" target="_blank" rel="noopener">新窗口 ↗</a></header>
 <iframe title="武汉人才会客厅 720 云全景" src="${panorama}" allow="fullscreen; gyroscope; accelerometer" allowfullscreen></iframe>
 <small>720 云限时观看 · 无法加载时请点「新窗口」</small></section>`
 $('.scene').scrollIntoView({block:'nearest'})
}
function handDrawn(){
 dismissed=true;$('#tour').innerHTML='';lastVisible=false;tourVisibility()
}

function roam(){
 const p=places[place],list=places.filter(x=>!filter||x.kind===D.kinds[filter-1].id)
 const top=`<div class="floating"><header><h2>光谷漫游</h2><button onclick="choose()">全部地点 ☰</button></header><div class="chips">${['全部','产业','文化','休闲'].map((s,i)=>`<button class="${i===filter?'active':''}" onclick="filter=${i};place=filter?places.findIndex(x=>x.kind===D.kinds[filter-1].id):5;roam()">${s}</button>`).join('')}</div></div>`
 const dock=`<section class="dock"><button class="grip" aria-expanded="false">上拉详情 ⌃</button><header><small>${topics[p.id]} · ${p.km} KM（示意）</small><button onclick="place=${places.indexOf(list[(list.indexOf(p)+1)%list.length])};roam()">${list.length>1?'下一站 →':''}</button></header>${art(p)}<h2>${p.name}</h2><a class="find" target="_blank" rel="noopener" href="https://uri.amap.com/search?keyword=${encodeURIComponent(p.name)}&city=武汉&view=map">高德地图 ↗</a><p>${p.story||'沿着光谷马拉松赛道，探索这座城市。'}</p><button class="tour360" onclick="tour360()">360°　武汉人才会客厅 ↗</button><button class="primary" onclick="checked.add(place);roam();stamp(place)">${checked.has(place)?'查看印章':'模拟打卡 · 收集印章'}</button></section>`
 if(layerMode==='paper'){
 main.innerHTML=top+` <div class="map"><div class="paper"><img style="aspect-ratio:2095/609" draggable="false" src="assets/map.jpg" alt="光谷休闲指南图">${list.map(x=>`<button class="pin ${p===x?'selected':''}" onclick="place=${places.indexOf(x)};roam()" style="left:${x.xy[0]/16}%;top:${x.xy[1]/4.65}%">${x.name}</button>`).join('')}</div></div>
<button class="backmap" onclick="layerMode='street';roam()">返回街道地图</button>`+dock
 bindDock();const m=$('.map');drag(m);m.scrollLeft=p.xy[0]/1600*m.scrollWidth-m.clientWidth/2
 m.scrollTop=p.xy[1]/465*m.scrollHeight-m.clientHeight*.53
 return
 }
 if(!streetMap){
 main.innerHTML=top+`<div class="mapbox"><div class="street" aria-label="光谷地图"></div>
 <div class="layers"><span class="active">街道</span><button onclick="showPaper()">手绘</button></div>
 <button class="overview" onclick="overview()">看全线</button><button class="locate" aria-label="回到模拟位置" onclick="centerHere()">${icon(2)}</button><small class="map-note">赛道及位置示意</small></div>`+dock
 }else{
 $('.floating').outerHTML=top
 $('.dock').outerHTML=dock
 }
 bindDock();streetView(list,p)

}
function choose(){sheet('<h2>选择地标</h2>'+places.map((p,i)=>`<button class="row" onclick="place=${i};filter=0;modal.close();roam()">${p.name}${icon(5)}</button>`).join(''))}
function stamp(i){sheet(`<div class="stamp">${art(places[i])}</div><h2>${places[i].name}</h2><p>${checked.has(i)?'已收录到你的数字护照':'到访这个地标，收集专属印章。'}</p><button class="primary" onclick="place=${i};filter=0;go(${checked.has(i)?4:2})">${checked.has(i)?'查看护照':'前往地图'} →</button>`)}
function passport(){return `<div class="passport"><header>OPTICS VALLEY <span>✦ 2026</span></header>${pet(105)}<h2>光谷数字护照</h2>追光探索者 · 武汉<div>已读 ${read.size} 个地标　 /　 收集 ${checked.size} 枚印章</div></div>`}
function poster(){sheet(`<div class="poster"><small>武汉 · 1976 — 2026</small><h1>我的光谷故事</h1><div class="skyline"></div>${passport()}</div>`)}
function me(){
 main.innerHTML=`<header class="title"><h2>我的光谷</h2><small>个人纪念册</small></header><div class="pad">${passport()}<button class="row" onclick="poster()">预览我的纪念海报 ${icon(5)}</button><header><h2>城市印章</h2><small>${checked.size} / ${places.length}</small></header><div class="album">${places.map((p,i)=>`<button onclick="stamp(${i})"><div class="stamp ${checked.has(i)?'':'locked'}">${art(p)}</div>${p.name}</button>`).join('')}</div></div>`
}
function go(i,topic){
 if(i===1){go(0);openScroll();return}
 $('#guideFab').hidden=true
 clearInterval(promptTimer)
 disposeMap()
 if(main.classList.contains("page3"))star.leave?.()
 modal.close();main.className='page'+i;main.scrollTop=0
 $('nav').innerHTML=[0,2,3,4].map(j=>`<button class="${i===j?'active':''}" onclick="go(${j})">${icon(j)}${['首页','','漫游','星图','我的'][j]}</button>`).join('')
 ;[home,,roam,star,me][i](topic)
}
const fitGuide=setupAssistant()
go(0)
