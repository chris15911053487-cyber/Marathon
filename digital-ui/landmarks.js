// The illustrated point stays fixed. Only its caption moves near an edge.
const landmarkTypes = [
 ['#1764d9','M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2L14 10V3M8 14h8','magnet yofc iir biolake patent jfs robot hgtech ymtc compute seed'],
 ['#df631c','M3 20h18M5 17V8l7-5 7 5v9M9 20v-7h6v7','square belt eaststation media corridor ftz gov tower beidou zhiyuan lotus'],
 ['#008665','M5 19Q1 6 20 4q2 18-15 15ZM3 22l12-12','maanshan tennis erfei finish'],
 ['#7952cf','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14','intro hust tongji culture school expo']
]
const shortTitles={
 square:'光谷广场 · 星河',corridor:'光谷光子号空轨',expo:'科技馆与会展中心',
 compute:'人工智能与超算中心',lotus:'马蹄莲',finish:'42.195 公里 · 终点'
}
function landmark(p,i){
 const [tone,path]=landmarkTypes.find(t=>t[2].split(' ').includes(p.id))
 return `<button class="dot" aria-label="${p.name}" style="--tone:${tone};left:${p.r[0]*100}%;top:${p.r[1]*100}%" onclick="detail(${i})">
 <span class="caption"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${shortTitles[p.id]||p.name}<span class="hint" aria-hidden="true"></span></span></button>`
}
function layoutLandmarks(){
 const v=$('.viewer')
 if(!v)return
 const width=v.clientWidth, height=v.clientHeight, scroll=v.scrollLeft, length=$('.strip').offsetWidth
 const taken=[[width-60,0,width,57]]
 const invite=$('.invite')
 if(invite)taken.push([0,invite.offsetTop,width,height])
 const nodes=v.querySelectorAll('.dot')
 const items=stops.map((p,i)=>({i,x:p.r[0]*length-scroll,y:p.r[1]*height})).filter(a=>a.x>=0&&a.x<=width).sort((a,b)=>a.y-b.y)
 const visible=new Set(items.map(a=>a.i))
 nodes.forEach((node,i)=>{node.hidden=!visible.has(i);node.classList.toggle('seen',read.has(i))})
 const sizes=items.map(({i})=>nodes[i].firstElementChild.offsetWidth)
 items.forEach(({i,x,y},n)=>{
  const w=sizes[n],h=34
  const left=Math.max(7,Math.min(width-w-7,x-w/2,y<110?width-w-69:width))
  const possible=[-54,-49,20,-96,62,-138,104]
  const dy=possible.find(d=>y+d>=5&&y+d+h<=height-5&&!taken.some(([l,t,r,b])=>left<r+4&&left+w>l-4&&y+d<b+5&&y+d+h>t-5))
  const btn=nodes[i]
  btn.firstElementChild.hidden=dy===undefined
  if(dy===undefined)return
  taken.push([left,y+dy,left+w,y+dy+h])
  btn.style.setProperty('--dx',left-x+'px')
  btn.style.setProperty('--dy',dy+'px')
  btn.style.setProperty('--stem',(dy<0?-dy-h:dy)+'px')
  btn.classList.toggle('below',dy>0)
 })
}
window.addEventListener('resize',layoutLandmarks)
