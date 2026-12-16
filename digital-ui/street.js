// WGS84 neighborhood references for this demo only, never used for routing.
const areas={
 valley:[30.50833,114.39056],light:[30.478,114.429],robot:[30.484,114.436],
 net:[30.49,114.523],green:[30.4909,114.491],book:[30.4917,114.48638],
 device:[30.492,114.517],chip:[30.507,114.536],screen:[30.466,114.551],
 car:[30.485,114.547],bio:[30.49,114.476]
}
let streetMap,markers,leaders,layerMode='street',sizeWatcher
const demoPosition=[30.4874,114.4809]
function disposeMap(){
 sizeWatcher?.disconnect()
 streetMap?.remove()
 streetMap=null
}
function showPaper(){layerMode='paper';disposeMap();roam()}
function centerHere(){
 streetMap.setView(demoPosition,15)
 toastPosition()
}
function toastPosition(){
 const note=$('.map-note')
 note.textContent='追光仔 · 模拟位置'
 setTimeout(()=>{if(note.isConnected)note.textContent='赛道及位置示意'},2000)
}
function overview(){
 streetMap.fitBounds(places.map(x=>areas[x.id]),{padding:[24,60]})
}
// Illustrative route, not a GPX track.
function course(map){
 const pts=[[30.508,114.411],areas.valley,[30.504,114.393],[30.49,114.401],areas.light,areas.robot,
 [30.485,114.459],areas.bio,[30.491,114.481],areas.book,[30.492,114.491],[30.483,114.491],
 [30.483,114.495],[30.492,114.495],areas.device,areas.net,areas.chip,[30.505,114.548],areas.car,areas.screen,[30.468,114.559],[30.483,114.563]]
 const opts={interactive:false,noClip:true,weight:10,color:'#fff'}
 L.polyline(pts,opts).addTo(map)
 const path=L.polyline(pts,{...opts,weight:6}).addTo(map).getElement()
 const gradient=document.createElementNS('http://www.w3.org/2000/svg','linearGradient')
 gradient.id='course-gradient'
 gradient.innerHTML='<stop stop-color="#f87639"/><stop offset="48%" stop-color="#f5b433"/><stop offset="100%" stop-color="#07aa84"/>'
 path.ownerSVGElement.prepend(gradient)
 path.setAttribute('stroke','url(#course-gradient)')
}
function streetView(list,p){
 if(!streetMap){
  const bounds=L.latLngBounds(L.CRS.EPSG3857.pointToLatLng(L.point(6698,3365).multiplyBy(256),13),L.CRS.EPSG3857.pointToLatLng(L.point(6704,3369).multiplyBy(256),13))
  streetMap=L.map($('.street'),{maxBounds:bounds,maxBoundsViscosity:1,zoomAnimation:false,zoomControl:false,zoomSnap:0.25,minZoom:11,maxZoom:16,attributionControl:false}).setView(areas[p.id],14)
  L.control.attribution({prefix:false}).addTo(streetMap)
  L.tileLayer('assets/streets/{x}-{y}.svg',{bounds,tileSize:1024,noWrap:true,maxNativeZoom:15,minNativeZoom:15,
   attribution:'<a href="https://openfreemap.org/" target="_blank">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'}).addTo(streetMap)
  L.control.zoom({position:'bottomright'}).addTo(streetMap)
  streetMap.on('zoomend',()=>$('.street').classList.toggle('far',streetMap.getZoom()<=12.5))
  streetMap.on('moveend resize zoomend',arrangeLabels)
  course(streetMap)
  leaders=L.layerGroup().addTo(streetMap)
  markers=L.layerGroup().addTo(streetMap)
  L.marker(demoPosition,{title:'追光仔 · 模拟位置',icon:L.divIcon({className:'my-location',iconSize:[44,44],html:pet(44)})}).on('click',centerHere).addTo(streetMap)
  sizeWatcher=new ResizeObserver(()=>streetMap?.invalidateSize({pan:true,animate:false}))
  sizeWatcher.observe($('.street'))
 }else streetMap.setView(areas[p.id],Math.max(14,streetMap.getZoom()),{animate:false})
 markers.clearLayers()
 for(const point of list){
  const selected=point===p
  const icon=L.divIcon({className:'map-art'+(selected?' focused':''),iconSize:[60,54],iconAnchor:[30,53],
   html:`<span class="anchor-dot"></span><span class="map-tag">${art(point)}<b><span>${point.name}</span><small>${topics[point.id]}</small></b></span>`})
  const marker=L.marker(areas[point.id],{icon,title:point.name,zIndexOffset:selected?1000:0})
  marker.on('click',()=>{place=places.indexOf(point);roam();if(selected)toggleDock(true)}).addTo(markers)
  marker.getElement().setAttribute('aria-label',point.name)
 }
 arrangeLabels()
}
function toggleDock(open){
 const dock=$('.dock')
 dock.classList.toggle('expanded',open)
 $('.grip').setAttribute('aria-expanded',open)
 $('.grip').textContent=open?'收起详情 ⌄':'上拉详情 ⌃'
}
function bindDock(){
 const grip=$('.grip')
 let start
 grip.onpointerdown=e=>{start=e.clientY;grip.setPointerCapture(e.pointerId)}
 grip.onpointerup=e=>{if(Math.abs(e.clientY-start)>8)toggleDock(e.clientY<start)}
 grip.onclick=e=>{if(!e.detail||Math.abs(e.clientY-start)<=8)toggleDock(!$('.dock').classList.contains('expanded'))}
}
function tour360(){
 sheet(`<small>720 云 · 限时观看</small><h2>武汉人才会客厅</h2><iframe class="roam360" title="武汉人才会客厅全景" src="https://www.720yun.com/vr/e7ajeztnev7" allowfullscreen></iframe><a class="find" target="_blank" rel="noopener" href="https://www.720yun.com/vr/e7ajeztnev7">新窗口打开 ↗</a>`)
 modal.addEventListener('close',()=>$('.roam360')?.remove(),{once:true})
}

const topics={valley:'城市地标',light:'激光科技',robot:'人形机器人',net:'人工智能',green:'骑行 · 露营',book:'城市阅读',device:'智能终端',chip:'半导体',screen:'显示技术',car:'智能出行',bio:'生命健康'}
// Position callouts in screen pixels while keeping each pin on its map coordinate.
function arrangeLabels(){
 if(!markers||!streetMap)return
 leaders.clearLayers()
 const {x:w,y:h}=streetMap.getSize()
 const far=streetMap.getZoom()<=12.5
 const occupied=[[0,0,160,81],[w-76,0,w,56],[0,h-88,60,h],[w-54,h-104,w,h]]
 const me=streetMap.latLngToContainerPoint(demoPosition)
 const mascotBox=[me.x-23,me.y-23,me.x+23,me.y+23]
 if(!far)occupied.push(mascotBox)
 const order=markers.getLayers().sort((a,b)=>b.options.zIndexOffset-a.options.zIndexOffset)
 for(const marker of order){
  const el=marker.getElement()
  if(!el)continue
  const tag=el.querySelector('.map-tag')
  const {x,y}=streetMap.latLngToContainerPoint(marker.getLatLng())
  const W=tag.offsetWidth,H=tag.offsetHeight
  tag.style.visibility='hidden'
  if(x<0||x>w||y<0||y>h)continue
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
  const selected=el.classList.contains('focused')
  let best,score=Infinity
  for(let i=0;i<=12;i++){
   for(const sign of [-1,1]){
    const top=clamp(y+(sign<0?-H:0)+sign*(16+i*18),7,h-H-20)
    for(const shift of [0,-32,32,-70,70,-110,110]){
     const left=clamp(x-W/2+shift,6,w-W-6)
     if(occupied.some(rect=>{
      const [l,t,r,b]=rect
      const pad=selected?0:4
      if(selected&&rect===mascotBox)return false
      return left<r+pad&&left+W>l-pad&&top<b+pad&&top+H>t-pad
     }))continue
     const cost=Math.hypot(left+W/2-x,top+H/2-y)+(sign>0?8:0)+(!far&&Math.abs(me.x-left-W/2)<W/2+20&&Math.abs(me.y-top-H/2)<H/2+20?65:0)
     if(cost<score){best=[left,top];score=cost}
    }
   }
  }
  if(!best||(!selected&&score>(far?202:162)))continue
  const [l,t]=best
  occupied.push([l,t,l+W,t+H])
  tag.style.left=30+l-x+'px';tag.style.top=53+t-y+'px'
  const dx=clamp(x,l+12,l+W-12)-x,dy=clamp(y,t+5,t+H-5)-y
  L.polyline([marker.getLatLng(),streetMap.containerPointToLatLng([x+dx,y+dy])],{interactive:false,color:selected?'#1463e6':'#506f90',weight:1.6}).addTo(leaders)
  tag.style.visibility='visible'
 }
}
