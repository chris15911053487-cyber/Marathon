// Homepage guide. All answers come from the local demonstration data.
function setupAssistant(){
 const fab=$('#guideFab'),app=$('#app')
 let start,dragged=false,side='right',y
 function fit(){
  const limit=main.clientHeight-fab.offsetHeight-6
  fab.style.top=Math.max(6,Math.min(y??(limit-8),limit))+'px'
  fab.style.left=(side==='left'?8:app.clientWidth-fab.offsetWidth-8)+'px'
 }
 fab.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  start={x:e.clientX,y:e.clientY,top:fab.offsetTop,left:fab.offsetLeft}
  dragged=false
  fab.setPointerCapture(e.pointerId)
 }
 fab.onpointermove=e=>{
  if(!start||!fab.hasPointerCapture(e.pointerId))return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  if(!dragged&&Math.hypot(dx,dy)<6)return
  dragged=true
  y=start.top+dy
  const left=Math.max(8,Math.min(start.left+dx,app.clientWidth-fab.offsetWidth-8))
  side=left+fab.offsetWidth/2<app.clientWidth/2?'left':'right'
  fit()
  fab.style.left=left+'px'
 }
 fab.onlostpointercapture=()=>{start=null;fit()}
 fab.onclick=e=>{if(!dragged||!e.detail)openAssistant()}
 function update(){
  const form=$('.home-ask')
  fab.hidden=!form||form.getBoundingClientRect().top>=main.getBoundingClientRect().top
  if(!fab.hidden&&!start)fit()
 }
 main.addEventListener('scroll',update,{passive:true})
 new ResizeObserver(update).observe(main)
 return update
}
const guideHistory=[]
function guideReply(q){
 const spot=places.find(p=>q.includes(p.name))
 if(spot)return [spot.story||spot.name,'在地图上看',()=>{place=places.indexOf(spot);filter=0;go(2)}]
 const stop=stops.find(p=>q.includes(p.name))
 if(stop)return [stop.t,'去绘本看看',()=>{go(1);jump(chapters.findIndex(c=>c.stops.includes(stop.id)))}]
 const co=D.companies.find(c=>q.includes(c.name)||c.keys.some(k=>k.length>=2&&q.includes(k)))
 if(co)return [co.intro,'打开产业星图',()=>go(3)]
 if(/路线|起点|终点|公里|马拉松|出发|赛道/.test(q))return ['光谷马拉松全程 42.195 公里。'+D.race.route+'。','查看赛道示意',()=>{go(2);if(streetMap)overview()}]
 if(/全景|实景|华科|画中游/.test(q))return ['跟我到华中科技大学这一站，可以读校园故事，也能进入武汉人才会客厅的 360° 全景。','去画中游',()=>{go(1);demoTour()}]
 if(/去哪|哪里玩|推荐|逛|打卡|附近|好玩|漫游/.test(q))return ['想慢慢逛，可以从光谷图书馆开始，再去光谷中央生态大走廊散步。点开地图上的地标，还能收集印章。','去光谷漫游',()=>{place=5;filter=0;go(2)}]
 if(/产业|企业|芯片|科技|星图/.test(q))return ['光谷的六个产业方向包括'+D.cats.map(c=>c.name).join('、')+'。点亮星图上的产业星球，就能看企业故事。','探索产业星图',()=>go(3)]
 if(/光谷|历史|光纤|绘本|追光/.test(q))return ['光谷因光电子信息产业而得名。1976 年，赵梓森团队在武汉南望山下拉出了中国第一根石英光纤。长卷里的故事就从这里开始。','从序章读起',()=>{go(1);jump(0)}]
 return ['我的本地资料里还没有这个问题的答案。试试问“光谷为什么叫光谷？”或输入一个地标名称。']
}
function openAssistant(question){
 sheet(`<section class="guide-chat">
 <header><img src="assets/guide-wave.svg" alt=""><div><b>追光仔</b><small>光谷向导 · 本地问答演示</small></div></header>
 <div class="guide-log" role="log" aria-live="polite"><p>你好，我是追光仔！想听光谷的故事，还是找个地方逛逛？</p></div>
 <div class="guide-prompts">${['光谷为什么叫光谷？','附近去哪逛？','马拉松从哪出发？','想看全景'].map(q=>`<button>${q}</button>`).join('')}</div>
 <form><input type="text" maxlength="120" placeholder="问问光谷、地标或赛道…" aria-label="向追光仔提问"><button>发送</button></form></section>`)
 const log=$('.guide-log'),form=$('.guide-chat form'),field=form.querySelector('input')
 function show(q){
  const [text,label,fn]=guideReply(q)
  const ask=document.createElement('p'),reply=document.createElement('p')
  ask.className='user';ask.textContent=q;reply.textContent=text
  if(label){
   const link=document.createElement('button')
   link.textContent=label+' →';link.onclick=fn;reply.append(link)
  }
  log.append(ask,reply)
  log.scrollTop=log.scrollHeight
 }
 guideHistory.forEach(show)
 function send(q){
  if(!q)return
  guideHistory.push(q);if(guideHistory.length>20)guideHistory.shift()
  show(q)
 }
 if(question)send(question)
 form.onsubmit=e=>{e.preventDefault();send(field.value.trim());field.value=''}
 document.querySelectorAll('.guide-prompts button').forEach(b=>b.onclick=()=>send(b.textContent))
}

let promptTimer
function guidePanel(){
 return `<section class="home-guide" aria-label="追光仔智能向导">
  <button class="guide-welcome" onclick="openAssistant()" aria-haspopup="dialog">
   <img src="assets/guide-wave.svg" alt="">
   <span><strong>你好，我是追光仔</strong><small>今天想去哪里，还是想听个光谷故事？</small></span>
  </button>
  <form class="home-ask">
   <input type="text" maxlength="120" enterkeyhint="send" aria-label="向追光仔提问">
   <button aria-label="发送问题">${icon(5)}</button>
  </form>
  <div class="guide-options">
   <button class="walk" onclick="explorePark()"><strong>光谷漫游 <span>›</span></strong><small>带我去绿道走走</small><img src="assets/landmark/park.png" alt=""></button>
   <button class="industry" onclick="go(3,'opto')"><strong>产业星图 <span>›</span></strong><small>一根光纤如何改变光谷？</small>
    <svg width="118" height="48" viewBox="0 0 118 48" aria-hidden="true">
     <path d="M4 33 36 17 63 28 86 9 107 21M63 28 92 41M36 17 20 5" fill="none" stroke="#9ccfff"/>
     <g fill="#92e6ff"><circle cx="4" cy="33" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="36" cy="17" r="5"/><circle cx="63" cy="28" r="10" fill="#ffca5d"/><circle cx="86" cy="9" r="5" fill="#bcabff"/><circle cx="107" cy="21" r="2"/><circle cx="92" cy="41" r="3"/></g>
    </svg>
   </button>
  </div>
 </section>`
}
function explorePark(){
 place=places.findIndex(p=>p.id==='green')
 filter=0
 go(2)
}
function bindGuidePanel(){
 const form=$('.home-ask'),field=form.querySelector('input')
 const suggestions=['光谷为什么叫光谷？','马拉松从哪里出发？','中国第一根光纤诞生在哪？','光谷有哪些产业？']
 let index=0
 function prompt(){field.placeholder='问我「'+suggestions[index]+'」'}
 prompt()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  promptTimer=setInterval(()=>{
   if(field.value||form.matches(':focus-within')||modal.open||document.hidden)return
   index=(index+1)%suggestions.length
   prompt()
  },5500)
 }
 form.onsubmit=e=>{
  e.preventDefault()
  openAssistant(field.value.trim()||suggestions[index])
  field.value=''
 }
 fitGuide()
}
function storyShelf(){
 const date=new Date()
 const today=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)%D.stories.length
 const stories=[today,...D.stories.map((_,i)=>i).filter(i=>i!==today)]
 return `<section class="story-shelf"><header><h2>光谷故事</h2><small>追光仔 · 今日推荐</small></header>
 ${stories.map((i,n)=>{
  const s=D.stories[i]
  return `<button class="${n?'story-link':'story-pick'}" onclick="story(${i})"><img src="assets/history/${s.img}.jpg" alt=""><span><small>${s.year} · ${D.cats.find(c=>c.id===s.cat).name}</small><strong>${s.title}</strong>${n?'':'<span>'+s.sub+'</span>'}</span>${icon(5)}</button>`
 }).join('')}</section>`
}
