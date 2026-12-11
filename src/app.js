const $ = id => document.getElementById(id);
const glyphs = {
 chat:'M4 4h16v12H9l-5 4z M8 8h8 M8 12h5',compass:'M12 2a10 10 0 1 0 .01 0 M16 8l-2.5 5.5L8 16l2.5-5.5z',
 bell:'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4z M10 19a2 2 0 0 0 4 0 M12 2v2',
 sparkle:'m12 2 2.1 7.9L22 12l-7.9 2.1L12 22l-2.1-7.9L2 12l7.9-2.1z',send:'M12 19V5 M5 12l7-7 7 7',
 camera:'m2 8 13-4 5 6-13 4z M8 15v3H4 M2 16v5 M16 12l3 3 3-1-2-4',
 panorama:'M2 9q10-7 20 0v7q-10 7-20 0z M2 9q10 7 20 0 M9 9l3-2 3 2',
 play:'m8 5 11 7-11 7z',
 layers:'m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
 table:'M3 4h18v16H3z M3 9h18 M3 14h18 M9 9v11',
 full:'M9 3H3v6 M15 3h6v6 M21 15v6h-6 M3 15v6h6',chart:'M3 20h18 M5 16v-5h3v5z M11 16V4h3v12z M17 16V8h3v8z',
 pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0z M14.4 10a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0z',
 filter:'M3 6h18 M6 12h12 M9 18h6',search:'M16 16l5 5 M17.5 10.5a7 7 0 1 1-14 0a7 7 0 1 1 14 0z',
 x:'m6 6 12 12 M6 18 18 6',cube:'m3 7 9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10',flat:'m3 8 9-5 9 5-9 5z M3 13l9 5 9-5',
 target:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0z',
 plus:'M5 12h14 M12 5v14',minus:'M5 12h14',rotate:'M20 11a8 8 0 1 0-3 7 M20 4v7h-7',
 info:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0z M12 11v5 M12 7.5v.2',
 office:'M3 21h18 M5 21V7l10-4v18 M15 10l4 2v9 M8 9v1 M11 8v1 M8 13v1 M11 12v1 M8 17v1 M11 16v1',
 commercial:'M3 10l2-6h14l2 6 M3 10q2 4 5 0q2 4 4 0q2 4 4 0q3 4 5 0 M5 12v8h14v-8 M9 20v-5h5v5',
 housing:'m2 11 10-8 10 8 M5 10v11h14V10 M10 21v-7h4v7',store:'M3 20V8l9-5 9 5v12z M7 20v-8h10v8 M8 15h8 M8 17h8',
 left:'m14 5-7 7 7 7',right:'m10 5 7 7-7 7',folder:'M3 7V5h7l2 3h9v12H3z'
};
function icon(name){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[name]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const statusNames={leased:'已出租',own:'自用',vacant:'待出租'};
const categories={office:'办公',commercial:'商业',housing:'住宅',store:'仓储'};
// Building identities belong only to this demonstration dataset.
const assets=[
 {b:1611,name:'滨江商务中心',kind:'office',media:'camera',status:'own',area:7820,floors:12,location:'纳溪主城区 · 长江南岸',usage:['当前用途','集团办公']},
 {b:2150,name:'云溪商业楼',kind:'commercial',media:'camera',status:'leased',area:4032,floors:6,location:'纳溪主城区 · 两江交汇片区',usage:['租约到期','2028 年 6 月 30 日']},
 {b:2051,name:'永宁公寓',kind:'housing',media:'panorama',status:'leased',area:7270,floors:9,location:'纳溪主城区 · 永宁河东岸',usage:['租约到期','2027 年 12 月 31 日']},
 {b:1966,name:'金安综合楼',kind:'office',media:'panorama',status:'vacant',area:3280,floors:5,location:'纳溪主城区 · 金安路片区',usage:['可招商面积','2,460 ㎡']},
 {b:1595,name:'城东仓储用房',kind:'store',media:'camera',status:'own',area:1040,floors:2,location:'纳溪主城区 · 城东片区',usage:['当前用途','物资周转仓储']},
 {b:1985,name:'滨江沿街商铺',kind:'commercial',media:'panorama',status:'leased',area:2370,floors:3,location:'纳溪主城区 · 滨江片区',usage:['租约到期','2029 年 3 月 31 日']}
].map((a,i)=>({...a,i,id:'NX-'+String(i+1).padStart(3,'0')}));
const byBuilding=new Map(assets.map(a=>[a.b,a]));
const fmt=n=>n.toLocaleString('zh-CN');
const clamp=(x,min,max)=>Math.min(Math.max(x,min),max);
const readData=id=>JSON.parse($(id).textContent);
const landNames=readData('placesData');
const bg=new Image();
const satellite=new Image();
let imagery=false,twilight=false;
const canvas=$('scene'),ctx=canvas.getContext('2d'), map=$('map');
let cityView=null;
let viewPreset='street';
let orbitFrame=0,orbitTime=0;
function stopOrbit(){
 if(orbitFrame)cancelAnimationFrame(orbitFrame);orbitFrame=0;
 $('orbitView').setAttribute('aria-pressed','false');$('orbitView').querySelector('span').textContent='环绕';
}
function toggleOrbit(){
 if(orbitFrame){stopOrbit();return}
 if(!cityView||camera.pitch<.02)return;
 stopAnim();orbitTime=performance.now();
 $('orbitView').setAttribute('aria-pressed','true');$('orbitView').querySelector('span').textContent='暂停';
 function turn(now){
  const dt=now-orbitTime;
  if(dt>33){camera.a+=Math.min(dt,100)*.00013;orbitTime=now;invalidate()}
  orbitFrame=requestAnimationFrame(turn);
 }
 orbitFrame=requestAnimationFrame(turn);
}
const mapWidth=8800, lat0=28.774, lon0=105.370;
function lonlat(x,y){
 const longitude=lon0+x/(111319.4908*Math.cos(lat0*Math.PI/180));
 const latitude=180/Math.PI*Math.atan(Math.sinh(Math.asinh(Math.tan(lat0*Math.PI/180))-y/(6378137*Math.cos(lat0*Math.PI/180))));
 return [longitude,latitude];
}
function color(base,t){return 'rgb('+base.map(c=>Math.round(clamp(c+t,0,255))).join(',')+')'}
const buildings=readData('buildingsData').map(([p,sourceHeight],i)=>{
 let cx=0,cy=0,doubleArea=0;
 for(let j=0;j<p.length;j++){const v=p[j],w=p[(j+1)%p.length],c=v[0]*w[1]-w[0]*v[1];doubleArea+=c;cx+=(v[0]+w[0])*c;cy+=(v[1]+w[1])*c}
 if(Math.abs(doubleArea)<1){cx=p[0][0];cy=p[0][1]}else{cx/=3*doubleArea;cy/=3*doubleArea}
 if(doubleArea<0)p.reverse();
 const area=Math.abs(doubleArea/2),asset=byBuilding.get(i);
 const seed=((Math.imul(i+311,2654435761)>>>0)%337)/337;
 const floors=asset?asset.floors:Math.round(clamp(Math.sqrt(area)*.16+(seed-.31)*7+(seed>.89?8:0),1,20));
 const h=asset?floors*(asset.i===0?4.35:asset.kind==='store'?5:3.6)+2:(sourceHeight||floors*3.25+2.6);
 const tint=(seed-.48)*20;
 const roof=asset?[97,155,119]:[220,221,202];
 const wall=asset?[69,131,100]:[168,174,156];
 const b={p,i,x:cx,y:cy,area,h,seed,floors,asset,r:Math.max(...p.map(v=>Math.hypot(v[0]-cx,v[1]-cy))),roof:color(roof,tint),wall,tint};
 if(asset)asset.building=b;
 return b;
});
let W=1,H=1,dpr=1,hover=null,selected=null,frame=0,anim=0,homeScale=1;
let choices=assets.slice();
const camera={x:0,y:0,s:1,a:-.20,pitch:.91,lift:0,anchorX:.5,anchorY:.5};
const tilt3=.91,homeAngle=-.20;
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
function small(){return window.innerWidth<=760}
function calcHome(){
 const target={x:40,y:-218,a:homeAngle,pitch:cityView?.83:tilt3,lift:0,anchorX:.5,anchorY:.5};
 // Margin includes the width of the name tags at the two outermost sites.
 const sx=(W-(small()?68:150))/1690;
 const sy=(H-(small()?165:205))/800;
 homeScale=clamp(Math.min(sx,sy),.17,1.25);
 return {...target,s:homeScale};
}
const minZoom=()=>Math.max(.13,homeScale*.53);
const maxZoom=()=>cityView?12:Math.max(3.2,homeScale*6);
function constrain(){
 camera.s=clamp(camera.s,minZoom(),maxZoom());
 // Keep the finite geographic extract under every corner of the viewport.
 const cs=Math.abs(Math.cos(camera.a)),sn=Math.abs(Math.sin(camera.a));
 const u=W/(2*camera.s),v=H/(2*camera.s*Math.cos(camera.pitch));
 const mx=Math.max(0,mapWidth/2-u*cs-v*sn),my=Math.max(0,mapWidth/2-u*sn-v*cs);
 camera.x=clamp(camera.x,-mx,mx);camera.y=clamp(camera.y,-my,my);
}
function params(){return {c:Math.cos(camera.a),s:Math.sin(camera.a),k:camera.s,ys:Math.cos(camera.pitch),zs:Math.sin(camera.pitch)}}
function project(x,y,z=0,t=params()){if(cityView&&camera.pitch>.012)return cityView.toScreen(x,y,z);const dx=x-camera.x,dy=y-camera.y;return [W*.5+t.k*(t.c*dx-t.s*dy),H*.5+t.k*((t.s*dx+t.c*dy)*t.ys-z*t.zs)]}
function groundAt(px,py){if(cityView&&camera.pitch>.012){cityView.update();return cityView.fromScreen(px,py)}const t=params(),u=(px-W/2)/t.k,v=(py-H/2)/(t.k*t.ys);return [camera.x+t.c*u+t.s*v,camera.y-t.s*u+t.c*v]}
function stopAnim(){stopOrbit();if(anim)cancelAnimationFrame(anim);anim=0}
function fly(target,duration=330){
 stopAnim();
 const start={...camera},at=performance.now();
 function tick(now){
  const u=reduced.matches?1:Math.min(1,(now-at)/duration),ease=1-Math.pow(1-u,3);
  for(const k of Object.keys(target))camera[k]=start[k]+(target[k]-start[k])*ease;
  constrain();invalidate();anim=u<1?requestAnimationFrame(tick):0;
 }
 anim=requestAnimationFrame(tick);
}
function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
function path(points){
 ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
 for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
 ctx.closePath();
}
function face(points,fill,stroke='',width=.6){path(points);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(x,y,xx,yy,col,w){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
let hitShapes=[];
function drawBuilding(b,t){
 const a=choices.includes(b.asset)?b.asset:null,active=a&&a===selected,hi=a&&(active||hover===a);
 const g=b.p.map(([x,y])=>project(x,y,0,t));
 const ht=b.h*t.k*t.zs,top=g.map(([x,y])=>[x,y-ht]);
 const detailed=t.k>.33||a,edge=a?'#325e49':'rgba(93,107,86,.48)';
 for(let j=0;j<g.length;j++){
  const j2=(j+1)%g.length,p=g[j],q=g[j2],vx=q[0]-p[0],vy=q[1]-p[1];
  if(vx>=0||ht<.4)continue;
  const len=Math.hypot(vx,vy/t.ys);
  const light=clamp(-(vy/t.ys*.79+vx*.22)/Math.max(1,len),-1,1)*20;
  const wall=[p,q,top[j2],top[j]];
  face(wall,color(a?b.wall:[168,174,156],b.tint+light+(a?2:0)),detailed?edge:'',a?.8:.48);
  if(a)hitShapes.push([a,wall]);
  if(!detailed||len<7||ht<4)continue;
  const steps=Math.min(b.floors,20);
  ctx.beginPath();
  for(let f=1;f<steps;f++){
   const yoff=ht*f/steps;ctx.moveTo(p[0],p[1]-yoff);ctx.lineTo(q[0],q[1]-yoff);
  }
  ctx.strokeStyle=a?'rgba(223,240,211,.58)':'rgba(84,98,84,.30)';
  ctx.lineWidth=a?clamp(t.k*.95,.52,1.25):clamp(t.k*.8,.37,1.05);ctx.stroke();
  if((a||t.k>.85)&&len>12&&ht>7){
   const n=Math.min(30,Math.floor(len/(5.8*t.k)));
   ctx.beginPath();
   for(let v=1;v<n;v++){let u=v/n;const x=p[0]+vx*u,y=p[1]+vy*u;ctx.moveTo(x,y-ht+.5);ctx.lineTo(x,y-.3)}
   ctx.strokeStyle=a?'rgba(27,75,57,.37)':'rgba(108,119,103,.26)';ctx.lineWidth=Math.min(1.1,t.k*.8);ctx.stroke();
  }
 }
 const roofColor=b.asset&&!a?color([220,221,202],b.tint):b.roof;
 face(top,hi?'#a9d39c':roofColor,a?'#3d7755':'rgba(107,121,103,.65)',a?1.15:.53);
 if(a)hitShapes.push([a,top]);
 const cp=project(b.x,b.y,b.h,t);
 if(detailed&&b.area>270&&t.k>.34&&t.zs>.1){
  const shrink=a?.61:(b.seed>.48?.49:.76);
  const inset=top.map(p=>[cp[0]+(p[0]-cp[0])*shrink,cp[1]+(p[1]-cp[1])*shrink]);
  const roofTop=inset.map(p=>[p[0],p[1]-(a?2.2:1.15)*t.k*t.zs]);
  face(inset,a?'#508765':'#a8ae9c');
  face(roofTop,a?'#96bd92':color([214,215,196],b.tint),a?'#608c69':'rgba(152,161,144,.76)',.5);
 }
 if(active){path(top);ctx.lineWidth=2.1;ctx.strokeStyle='#f6f7bc';ctx.stroke()}
}
function renderPlaces(t){
 if(!$('showPlaces').checked)return;
 const waters=[['长　江',-670,-550,-.62],['永 宁 河',360,14,.46],['长　江',-165,-1840,-1.34]];
 const waterNames=new Set();
 for(const [name,x,y,ang] of waters){
  if(cityView&&viewPreset==='street')continue;
  const p=project(x,y,0,t);if(p[0]<15||p[0]>W-20||p[1]<40||p[1]>H-20)continue;
  if(waterNames.has(name))continue;waterNames.add(name);
  ctx.save();ctx.translate(...p);
  ctx.rotate(Math.atan2(Math.sin(ang+camera.a)*t.ys,Math.cos(ang+camera.a)));
  ctx.textAlign='center';ctx.font='600 '+clamp((name.includes('永')?16:29)*Math.pow(t.k,.28),10,28)+'px "Microsoft YaHei",sans-serif';
  ctx.lineWidth=2.3;ctx.strokeStyle='rgba(173,207,194,.64)';ctx.strokeText(name,0,0);
  ctx.fillStyle='rgba(32,87,88,.88)';ctx.fillText(name,0,0);ctx.restore();
 }
 let used=[];
 for(const [name,x,y] of landNames){
  const p=project(x,y,0,t);
  if(cityView&&viewPreset==='street'&&(Math.hypot(x-camera.x,y-camera.y)>420||p[1]<H*.32))continue;
  if(p[0]<25||p[0]>W-25||p[1]<40||p[1]>H-33)continue;
  if(used.some(q=>Math.abs(q[0]-p[0])<106&&Math.abs(q[1]-p[1])<48))continue;
  if(assets.some(a=>{const q=project(a.building.x,a.building.y,a.building.h,t);return Math.abs(q[0]-p[0])<70&&Math.abs(q[1]-16-p[1])<22}))continue;
  used.push(p);ctx.textAlign='center';ctx.font='10px "Microsoft YaHei",sans-serif';ctx.lineWidth=2.8;
  ctx.strokeStyle='#e4e7d8da';ctx.strokeText(name,...p);ctx.fillStyle='#66725c';ctx.fillText(name,...p);
 }
}
function positionUi(t){
 const primary=selected||assets[0];
 const pref=choices.slice().sort((a,b)=>Number(b===primary)-Number(a===primary));
 const occupied=[];
 for(const a of assets)a.marker.hidden=true;
 for(const a of pref){
  const b=a.building,p=project(b.x,b.y,b.h,t),el=a.marker;
  el.dataset.main=String(a===(selected||assets[0]));
  if(!$('showLabels').checked||p[0]<5||p[0]>W-5||p[1]<12||p[1]>H-15)continue;
  const hw=small()?69:84;
  const labelX=clamp(p[0],hw+3,W-hw-3);
  let stem=small()?12:((viewPreset==='street'&&(selected||assets[0])===a)?31:15);
  let rect;
  for(let attempt=0;attempt<4;attempt++){
   const labelHeight=viewPreset==='street'&&a===primary?(small()?43:53):29;
   rect={x:labelX-hw,y:p[1]-stem-labelHeight,w:2*hw,h:labelHeight+4};
   if(!occupied.some(q=>rect.x<q.x+q.w&&rect.x+rect.w>q.x&&rect.y<q.y+q.h&&rect.y+rect.h>q.y))break;
   stem+=23;
  }
  if(rect.y<1)continue;
  occupied.push(rect);el.hidden=false;
  el.style.left=labelX+'px';el.style.top=(p[1]-stem)+'px';el.style.setProperty('--stem',stem+'px');el.style.setProperty('--stem-x',(p[0]-labelX)+'px');
  el.classList.toggle('on',a===selected);el.firstElementChild.setAttribute('aria-pressed',String(a===selected));
 }
 if(selected&&!$('popup').hidden)$('popup').classList.toggle('mobilepop',small());
 $('needle').style.transform='rotate('+Math.atan2(t.s,t.c*t.ys)+'rad)';
 const len=[10,20,50,100,200,500,1000].filter(v=>v*t.k<83).pop()||10;
 $('scalebar').style.width=(len*t.k)+'px';$('scaleval').textContent=len+' m';
 const [lon,lat]=lonlat(camera.x,camera.y);
 $('coordinates').textContent=lon.toFixed(4)+'° E  /  '+lat.toFixed(4)+'° N';
 $('plus').disabled=camera.s>=maxZoom()-.001;$('minus').disabled=camera.s<=minZoom()+.001;
}
function draw(){
 frame=0;const t=params();ctx.setTransform(dpr,0,0,dpr,0,0);
 if(cityView&&camera.pitch>.012){
  $('world').hidden=false;ctx.clearRect(0,0,W,H);cityView.render();renderPlaces(t);positionUi(t);return;
 }
 $('world').hidden=true;ctx.fillStyle='#bac7ad';ctx.fillRect(0,0,W,H);
 const base=imagery?satellite:bg;
 if(base.complete&&base.naturalWidth){
  const res=mapWidth/base.naturalWidth,origin=project(-mapWidth/2,-mapWidth/2,0,t);
  ctx.save();ctx.transform(t.c*t.k*res,t.s*t.k*t.ys*res,-t.s*t.k*res,t.c*t.k*t.ys*res,...origin);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';ctx.drawImage(base,0,0);ctx.restore();
 }
 let visible=[];
 for(const b of buildings){
  if(!choices.includes(b.asset)&&!$('showBuildings').checked)continue;
  const p=project(b.x,b.y,0,t),r=b.r*t.k+3;
  if(p[0]+r<0||p[0]-r>W||p[1]+r<0||p[1]-r-b.h*t.k*t.zs>H)continue;
  visible.push([b,p[1]]);
 }
 // Drawing shadows first prevents overlaps from tinting adjacent roofs.
 if(t.zs>.05){
  ctx.fillStyle='rgba(45,65,48,.18)';ctx.beginPath();
  for(const [b] of visible){
   const xy=b.p.map(([x,y])=>project(x+b.h*.37*t.zs,y+b.h*.30*t.zs,0,t));
   ctx.moveTo(...xy[0]);for(let i=1;i<xy.length;i++)ctx.lineTo(...xy[i]);ctx.closePath();
  }
  ctx.fill();
 }
 hitShapes=[];
 visible.sort((a,b)=>a[1]-b[1]).forEach(([b])=>drawBuilding(b,t));
 renderPlaces(t);positionUi(t);
}
function resize(){
 const old=homeScale,ratio=camera.s/old,first=W===1;
 W=map.clientWidth;H=map.clientHeight;dpr=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 const home=calcHome();
 if(first)Object.assign(camera,cityView?nearView(assets[0],false):home);else if(viewPreset==='area')camera.s=homeScale*ratio;
 constrain();invalidate();
}
function statusDot(a){return '<span class="rowstatus '+a.status+'"><i class="dot"></i>'+statusNames[a.status]+'</span>'}
function filtered(q,s){q=q.trim().toLowerCase();return assets.filter(a=>(s==='all'||a.status===s)&&(a.name+a.id+categories[a.kind]).toLowerCase().includes(q))}
function optionText(){return '<option value="all">全部状态</option>'+Object.entries(statusNames).map(([s,n])=>'<option value="'+s+'">'+n+'</option>').join('')}
function renderList(){
 choices=filtered($('query').value,$('statusFilter').value);
 if(selected&&!choices.includes(selected))closePopup();
 $('listCount').textContent=String(choices.length).padStart(2,'0');
 $('assetList').innerHTML=choices.length?choices.map(a=>
  '<button class="asset-row '+(selected===a?'on':'')+'" data-id="'+a.i+'"><span class="type-icon '+a.kind+'">'+icon(a.kind)+'</span><span class="rowtext"><span class="rowtop"><strong>'+a.name+'</strong>'+statusDot(a)+'</span><span class="rowmeta"><code>'+a.id+'</code><i></i>'+categories[a.kind]+'<i></i>'+fmt(a.area)+' ㎡</span></span></button>'
 ).join(''):'<div class="empty">没有匹配的资产</div>';
 invalidate();
}
function selectAsset(a){
 closeDirectory();$('layers').hidden=true;$('layerbtn').setAttribute('aria-expanded','false');
 selected=a;renderList();fillPopup(a);$('popup').hidden=false;$('record-overview').focus({preventScroll:true});
 if(cityView&&$('view3').getAttribute('aria-pressed')==='true'){
  markPreset('street');fly(nearView(a,true),reduced.matches?0:650);return;
 }
 const s=clamp(Math.max(camera.s,homeScale*1.85,small()?.65:.91),minZoom(),maxZoom());
 const t=params(),px=small()?W*.53:W*.38,py=small()?H*.28:H*.50;
 const u=(px-W/2)/s,v=((py-H/2)/s+a.building.h*t.zs)/t.ys;
 fly({x:a.building.x-t.c*u-t.s*v,y:a.building.y+t.s*u-t.c*v,s},460);
}
function closePopup(restoreFocus=false){
 recordFloor=0;
 const prior=selected;selected=null;$('popup').hidden=true;
 document.querySelectorAll('.asset-row.on').forEach(el=>el.classList.remove('on'));
 if(restoreFocus&&prior){if(!prior.marker.hidden)prior.marker.firstElementChild.focus({preventScroll:true});else canvas.focus()}
 invalidate();
}
function clearFilter(){ $('query').value='';$('statusFilter').value='all';renderList() }
function markPreset(preset){
 viewPreset=preset;map.dataset.view=preset;
 $('streetView').setAttribute('aria-pressed',String(preset==='street'));$('areaView').setAttribute('aria-pressed',String(preset==='area'));
}
function nearView(a,detail){
 const b=a.building;
 const headings=[1.48,-1.84,2.82,1.86,2.48,-2.45];
 const s=small()?clamp(W*.36/Math.max(b.r*1.5,b.h),2.1,4.4):clamp(H*.4/Math.max(b.h,b.r*1.5),3.5,8.2);
 return {x:b.x,y:b.y,s,a:a.i===0&&!detail?1.85:headings[a.i],pitch:1.24,lift:b.h*.46,
  anchorX:small()?.51:(detail?clamp((W-395)/W*.53,.27,.41):.47),anchorY:small()?(detail?.30:.53):.57};
}
function resetHome(){closePopup();clearFilter();setView(true,false);markPreset('area');fly(calcHome(),480)}
function startNear(){closePopup();clearFilter();setView(true,false);markPreset('street');
 if(cityView)fly(nearView(assets[0],false),630);
 else {const b=assets[0].building;fly({x:b.x,y:b.y,s:Math.min(maxZoom(),3),pitch:tilt3},550)}
}
function setView(is3,move=true){
 $('view2').classList.toggle('active',!is3);$('view3').classList.toggle('active',is3);
 $('view2').setAttribute('aria-pressed',String(!is3));$('view3').setAttribute('aria-pressed',String(is3));
 $('orbitView').disabled=!cityView||!is3;$('lightMode').disabled=!cityView||!is3;
 if(move){
  if(!is3){markPreset('area');fly({...calcHome(),pitch:0,a:0},400)}
  else if(selected)selectAsset(selected);
  else resetHome();
 }
}
function renderTable(){
 const results=filtered($('tableQuery').value,$('tableStatus').value);
 $('tableBody').innerHTML=results.map(a=>'<tr><td><code>'+a.id+'</code></td><td><b>'+a.name+'</b></td><td>'+categories[a.kind]+'</td><td>'+fmt(a.area)+' ㎡</td><td>'+statusDot(a)+'</td><td><button data-id="'+a.i+'">'+icon('pin')+' 定位</button></td></tr>').join('')||'<tr><td colspan="6">没有匹配的资产</td></tr>';
 $('tablefoot').textContent='共 '+results.length+' 处 · 资产信息均为演示数据';
}
function closeDirectory(){ $('sidebar').classList.remove('reveal');$('backdrop').classList.remove('reveal');if(small())$('sidebar').inert=true }
function zoom(f,px=W/2,py=H/2){
 stopAnim();const loc=groundAt(px,py);camera.s=clamp(camera.s*f,minZoom(),maxZoom());const after=groundAt(px,py);
 camera.x+=loc[0]-after[0];camera.y+=loc[1]-after[1];constrain();invalidate();
}
function pan(dx,dy){const x=W*.5,y=H*.65,a=groundAt(x,y),b=groundAt(x+dx,y+dy);camera.x+=a[0]-b[0];camera.y+=a[1]-b[1];constrain();invalidate()}
function contains(points,x,y){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [xi,yi]=points[i],[xj,yj]=points[j];
  if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
 }
 return inside;
}
function hit(x,y){if(cityView&&camera.pitch>.012)return cityView.pick(x,y);for(let i=hitShapes.length-1;i>=0;i--){const [a,p]=hitShapes[i];if(choices.includes(a)&&contains(p,x,y))return a}return null}
const pointers=new Map();
let moved=false,down=null,pinch=0;
function pair(){const [a,b]=[...pointers.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
function local(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;stopAnim();const p=local(e);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);
 if(pointers.size===1){down=p;moved=false}else if(pointers.size===2){moved=true;pinch=pair().d}
 canvas.classList.add('drag');$('layers').hidden=true;$('layerbtn').setAttribute('aria-expanded','false');
});
canvas.addEventListener('pointermove',e=>{
 const p=local(e),prev=pointers.get(e.pointerId);
 if(!prev){const a=hit(p.x,p.y);if(a!==hover){hover=a;canvas.style.cursor=a?'pointer':'';invalidate()}return}
 const oldPair=pointers.size===2?pair():null;pointers.set(e.pointerId,p);
 if(pointers.size===2){const cur=pair();if(pinch>0&&cur.d>0){zoom(cur.d/pinch,cur.x,cur.y);pan(cur.x-oldPair.x,cur.y-oldPair.y)}pinch=cur.d;return}
 if(down&&Math.hypot(p.x-down.x,p.y-down.y)>3)moved=true;
 if(moved)pan(p.x-prev.x,p.y-prev.y);
});
function endPointer(e){
 if(!pointers.has(e.pointerId))return;const p=local(e);pointers.delete(e.pointerId);
 if(!moved&&e.type==='pointerup'){const a=hit(p.x,p.y);if(a)selectAsset(a);else closePopup()}
 if(!pointers.size){canvas.classList.remove('drag');down=null;pinch=0}
}
canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('pointerleave',()=>{hover=null;invalidate()});
canvas.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?15:1),-180,180)*.0019),p.x,p.y)},{passive:false});
canvas.addEventListener('dblclick',e=>{const p=local(e);zoom(1.5,p.x,p.y)});
canvas.addEventListener('keydown',e=>{
 if(e.key==='+'||e.key==='=')zoom(1.35);else if(e.key==='-')zoom(1/1.35);else if(e.key==='Home')resetHome();
 else if(e.key.startsWith('Arrow')){stopAnim();const shift={ArrowLeft:[62,0],ArrowRight:[-62,0],ArrowDown:[0,-62],ArrowUp:[0,62]}[e.key];pan(...shift)}else return;
 e.preventDefault();
});
for(const a of assets){
 const marker=document.createElement('div');marker.className='marker';marker.hidden=true;
 marker.innerHTML='<button class="marker-name" aria-label="查看'+a.name+'资产档案">'+a.name+'<small class="marker-meta">'+a.id+'　/　'+categories[a.kind]+'</small></button>'+
  '<button class="marker-link '+a.media+'" aria-label="打开'+a.name+mediaLabels[a.media]+'" title="'+mediaLabels[a.media]+'">'+icon(a.media)+(a.media==='camera'?'监控':'360°')+'</button>';
 marker.firstElementChild.onclick=()=>selectAsset(a);
 marker.lastElementChild.onclick=()=>{selectAsset(a);openMedia(a,0,marker.lastElementChild)};
 marker.onclick=e=>{if(e.target===marker)selectAsset(a)};
 marker.onpointerenter=()=>{hover=a;invalidate()};marker.onpointerleave=()=>{hover=null;invalidate()};
 $('markers').append(marker);a.marker=marker;
}
$('totalN').textContent=String(assets.length).padStart(2,'0');
$('totalArea').textContent=(assets.reduce((n,a)=>n+a.area,0)/10000).toFixed(2);
for(const [s,name] of Object.entries(statusNames)){
 const n=assets.filter(a=>a.status===s).length;
 $('statusbar').insertAdjacentHTML('beforeend','<i class="barseg '+s+'" style="flex:'+n+'"></i>');
 $('statuskey').insertAdjacentHTML('beforeend','<span class="'+s+'"><i class="dot"></i>'+name+' <b>'+n+'</b></span>');
}
$('statusFilter').innerHTML=optionText();$('tableStatus').innerHTML=optionText();
$('query').oninput=renderList;$('statusFilter').onchange=renderList;
$('assetList').onclick=e=>{const el=e.target.closest('[data-id]');if(el)selectAsset(assets[Number(el.dataset.id)])};
$('plus').onclick=()=>zoom(1.36);$('minus').onclick=()=>zoom(1/1.36);$('reset').onclick=resetHome;
$('lightMode').onclick=()=>{twilight=!twilight;$('lightMode').setAttribute('aria-pressed',String(twilight));$('lightMode').querySelector('span').textContent=twilight?'暮景':'日景';invalidate()};
$('streetView').onclick=startNear;$('areaView').onclick=resetHome;
$('orbitView').onclick=toggleOrbit;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopOrbit()});
$('rotate').onclick=()=>fly({a:camera.a+Math.PI/6});$('north').onclick=()=>fly({a:camera.a-Math.atan2(Math.sin(camera.a),Math.cos(camera.a))});
$('view3').onclick=()=>setView(true);$('view2').onclick=()=>setView(false);
$('basemap').onclick=()=>{imagery=!imagery;$('basemap').setAttribute('aria-pressed',String(imagery));$('imageryDate').hidden=!imagery;invalidate()};
$('layerbtn').onclick=()=>{const open=$('layers').hidden;$('layers').hidden=!open;$('layerbtn').setAttribute('aria-expanded',String(open))};
for(const id of ['showLabels','showBuildings','showPlaces'])$(id).onchange=invalidate;
$('openDir').onclick=()=>{$('sidebar').inert=false;$('sidebar').classList.add('reveal');$('backdrop').classList.add('reveal');$('closeDir').focus()};
$('closeDir').onclick=$('backdrop').onclick=()=>{closeDirectory();$('openDir').focus()};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{alert('当前浏览器限制全屏，可按 F11 进入全屏演示。')}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').querySelector('span').textContent=document.fullscreenElement?'退出全屏':'全屏演示'});
$('sourcebtn').onclick=()=>$('about').showModal();
$('ledgernav').onclick=()=>{$('tableQuery').value='';$('tableStatus').value='all';renderTable();$('ledger').showModal();$('ledgernav').classList.add('active');$('mapnav').classList.remove('active')};
$('ledger').onclose=()=>{$('ledgernav').classList.remove('active');$('mapnav').classList.add('active')};
$('mapnav').onclick=resetHome;$('tableQuery').oninput=renderTable;$('tableStatus').onchange=renderTable;
$('tableBody').onclick=e=>{const el=e.target.closest('[data-id]');if(el){$('ledger').close();clearFilter();selectAsset(assets[Number(el.dataset.id)])}};
document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>$(el.dataset.close).close());
document.querySelectorAll('dialog').forEach(el=>el.addEventListener('click',e=>{if(e.target!==el)return;const b=el.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close()}));
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
 if(!$('layers').hidden){$('layers').hidden=true;$('layerbtn').setAttribute('aria-expanded','false')}
 else if($('sidebar').classList.contains('reveal'))closeDirectory();else closePopup(true);
});
function adaptSidebar(){if(!small()){$('sidebar').inert=false;$('sidebar').classList.remove('reveal');$('backdrop').classList.remove('reveal')}else if(!$('sidebar').classList.contains('reveal'))$('sidebar').inert=true}
bg.onload=invalidate;bg.src=terrainUrl;satellite.onload=invalidate;satellite.src=satelliteUrl;
function simpleView(){
 cityView=null;$('lightMode').disabled=true;stopOrbit();$('orbitView').disabled=true;$('sceneStatus').hidden=false;
 $('sceneStatus').textContent='当前设备使用简化建筑视图';setTimeout(()=>{$('sceneStatus').hidden=true},3500);
}
try{
 cityView=createCityView($('world'),readData('cityData'),cityGroundUrl,()=>{if(cityView)$('sceneStatus').hidden=true});
}catch(error){console.error('三维场景初始化失败',error)}
if(!cityView)simpleView();
$('world').addEventListener('webglcontextlost',()=>{simpleView();resetHome()});
markPreset(cityView?'street':'area');
$('basethumb').style.backgroundImage='url("'+satelliteUrl+'")';
renderList();adaptSidebar();resize();
new ResizeObserver(()=>{adaptSidebar();resize()}).observe(map);
