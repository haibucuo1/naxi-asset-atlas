// Sample operating records, all as of 30 November 2026. Areas use square metres.
const records = [
 {year:2019,team:'集团行政服务部',structure:'钢筋混凝土框架 · 玻璃幕墙',zones:[[1,890,'接待与展示'],[8,5216,'综合办公'],[3,1714,'会议与培训']],
  metric:'办公用电量',unit:'万 kWh',series:[4.36,4.88,5.12,4.61,4.20,3.94],operator:'集团行政服务部',terms:[['使用方式','集团自用'],['开放时段','工作日 08:30–18:00'],['计量范围','整栋公共及办公用电']],checks:[['11.27','公共区照明','已完成','12 层公共走廊照度抽测合格。'],['11.19','入口门禁','已复核','更换大厅读卡器，复测通行正常。'],['11.06','屋面排水','已完成','完成屋面排水口清理及排水测试。']],next:'12 月 08 日',nextTask:'空调机组季度保养'},
 {year:2016,team:'商业资产运营部',structure:'框架结构 · 玻璃与石材立面',zones:[[1,720,'沿街商铺'],[3,2088,'商业经营'],[2,1224,'配套服务']],
  metric:'租金到账',unit:'万元',series:[8.40,8.40,8.40,8.64,8.64,8.64],operator:'云溪商业运营有限公司（示例）',terms:[['计租面积','3,100 ㎡'],['合同租期','2025.07—2028.06'],['计收方式','按月收取']],checks:[['11.26','营业区消防通道','已完成','各层疏散通道畅通。'],['11.16','公共照明','已复核','一处疏散指示灯更换后复核正常。'],['11.04','外立面巡查','已完成','完成沿街立面与雨棚目视检查。']],next:'12 月 09 日',nextTask:'商铺用电检查'},
 {year:2020,team:'住房资产运营部',structure:'剪力墙结构 · 外挑阳台',zones:[[1,862,'社区配套'],[8,6408,'居住单元']],
  metric:'租金到账',unit:'万元',series:[10.8,11.2,11.2,11.5,11.5,11.8],operator:'永宁住房运营有限公司（示例）',terms:[['计租面积','6,408 ㎡'],['合同租期','2025.01—2027.12'],['计收方式','按月收取']],checks:[['11.28','电梯机房','已完成','完成机房通风与应急通话检查。'],['11.15','给排水','已复核','生活泵房阀门渗漏处理后复查正常。'],['11.03','入户门厅','已完成','完成各单元门禁系统巡查。']],next:'12 月 10 日',nextTask:'电梯维保复核'},
 {year:2018,team:'招商服务部',structure:'框架结构 · 组合幕墙',zones:[[1,820,'公共服务'],[4,2460,'可招商办公']],
  metric:'招商带看',unit:'组',series:[2,3,2,4,5,6],operator:'集团招商服务部',terms:[['可招商面积','2,460 ㎡'],['拟招业态','办公与企业服务'],['交付条件','基础装修，可分层']],checks:[['11.25','空置区巡查','已完成','四层可招商空间门窗及水电正常。'],['11.17','招商开放准备','跟进中','二层展板更新，计划 12 月 04 日复查。'],['11.05','消防设施','已完成','灭火器点位及有效期核对完成。']],next:'12 月 04 日',nextTask:'招商展板复查'},
 {year:2015,team:'供应链保障部',structure:'钢结构 · 金属围护板',zones:[[1,630,'物资周转'],[1,410,'辅助仓储']],
  metric:'货物出入库',unit:'批',series:[35,38,43,39,48,46],operator:'集团物资中心',terms:[['使用方式','集团自用'],['仓储用途','一般物资周转'],['作业时段','工作日 08:00–17:00']],checks:[['11.26','装卸作业区','已完成','月台及卷帘门启闭正常。'],['11.18','货架检查','已复核','完成一处货架防撞角加固。'],['11.07','消防器材','已完成','已复核仓库消防点位清单。']],next:'12 月 07 日',nextTask:'库房门禁例检'},
 {year:2017,team:'商业资产运营部',structure:'框架结构 · 临街商业立面',zones:[[1,850,'临街零售'],[2,1520,'商业配套']],
  metric:'租金到账',unit:'万元',series:[5.6,5.6,5.6,5.8,5.8,5.8],operator:'滨江商贸服务有限公司（示例）',terms:[['计租面积','2,180 ㎡'],['合同租期','2026.04—2029.03'],['计收方式','按月收取']],checks:[['11.24','沿街店招','已完成','招牌紧固件巡查完成。'],['11.14','雨棚排水','已复核','清理落水管后复测排水正常。'],['11.02','商铺交接','已完成','完成公共区设施清点。']],next:'12 月 06 日',nextTask:'外摆及通道巡查'}
];
let recordTab='overview',recordFloor=0,recordMonth=5;
const reportMonths=['6 月','7 月','8 月','9 月','10 月','11 月'];
function floorSchedule(record){
 return record.zones.flatMap(([n,total,use])=>Array.from({length:n},(_,i)=>({area:Math.floor(total/n)+(i<total%n?1:0),use})));
}
function rows(items){return '<dl class="record-rows">'+items.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'}
function floorDrawing(a){
 const b=a.building, footprint=b.p;
 let longest=0,heading=0;
 footprint.forEach(([x,y],i)=>{
  const [xx,yy]=footprint[(i+1)%footprint.length],length=Math.hypot(xx-x,yy-y);
  if(length>longest){longest=length;heading=Math.atan2(yy-y,xx-x)}
 });
 const angle=.54-heading,c=Math.cos(angle),s=Math.sin(angle);
 const coords=footprint.map(([x,y])=>[(x-b.x)*c-(y-b.y)*s,((x-b.x)*s+(y-b.y)*c)*.46]);
 const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);
 const k=Math.min(122/(Math.max(...xs)-Math.min(...xs)||1),42/(Math.max(...ys)-Math.min(...ys)||1));
 const floors=a.floors,dy=Math.min(8,64/floors);
 const midX=(Math.min(...xs)+Math.max(...xs))/2,midY=(Math.min(...ys)+Math.max(...ys))/2;
 let polys='';
 for(let f=1;f<=floors;f++){
  const taper=a.i===0?1-Math.max(0,Math.floor((f-2)/4))*.075:1;
  const offset=recordFloor&&f>=recordFloor?(f===recordFloor?3:9):0;
  const ring=coords.map(([x,y])=>[81+(x-midX)*k*taper,99+(y-midY)*k*taper-f*dy-offset]);
  const chosen=f===recordFloor;
  const points=ring.map(v=>v.map(x=>x.toFixed(1)).join(',')).join(' ');
  polys+='<g data-floor="'+f+'"><title>'+f+'F</title>';
  for(let i=0;i<ring.length;i++){
   const p=ring[i],q=ring[(i+1)%ring.length];if(q[0]>=p[0])continue;
   polys+='<path d="M'+p+' L'+q+' v'+(dy*.72)+' L'+p[0]+','+(p[1]+dy*.72)+'Z" fill="'+(chosen?'#e0b66d':'#224c60')+'" stroke="#5594a2" stroke-width=".55"/>';
  }
  polys+='<polygon points="'+points+'" fill="'+(chosen?'#ffd78f':f===floors?'#5eacb5':'#34657a')+'" stroke="'+(chosen?'#fff0bc':'#82ced0')+'" stroke-width=".85"/></g>';
 }
 return '<svg viewBox="0 0 162 130" aria-hidden="true"><g stroke="#2b4d5c" stroke-width=".6">'+[-47,-30,-13,4,21,38,55].map(n=>'<path d="M'+(80+n-60)+' 103l86 -34M'+(80+n-57)+' 74l91 34"/>').join('')+'</g>'+polys+'</svg>';
}
function showRecordBody(a){
 const r=records[a.i],container=$('recordBody'),schedule=floorSchedule(r);
 if(recordTab==='overview'){
  const f=recordFloor?schedule[recordFloor-1]:null,[lng,lat]=lonlat(a.building.x,a.building.y);
  container.innerHTML='<div class="asset-kpis"><div><small>建筑面积</small><strong>'+fmt(a.area)+'</strong><em>㎡</em></div><div><small>地上楼层</small><strong>'+a.floors+'</strong><em>层</em></div><div><small>投用年份</small><strong>'+r.year+'</strong><em>年</em></div></div>'+
   '<section class="floor-box"><div class="floor-graphic">'+floorDrawing(a)+'</div><div class="floor-info"><small>楼层空间</small><strong>'+(f?recordFloor+'F · '+f.use:'整栋建筑')+'</strong><span>'+(f?'本层 '+fmt(f.area)+' ㎡':r.zones.map(z=>z[2]).join(' / '))+'</span><label><select id="floorPick" aria-label="选择查看楼层"><option value="0">查看整栋</option>'+schedule.map((v,i)=>'<option value="'+(i+1)+'" '+(i+1===recordFloor?'selected':'')+'>'+String(i+1).padStart(2,'0')+'F　'+v.use+'</option>').join('')+'</select></label></div></section>'+
   rows([[a.usage[0],a.usage[1]],['管理单位',r.team],['权属主体','演示资产持有公司'],['建筑结构',r.structure],['空间坐标',lng.toFixed(5)+'°E · '+lat.toFixed(5)+'°N']]);
  const chooseFloor=value=>{recordFloor=Number(value);showRecordBody(a);$('floorPick').focus({preventScroll:true});invalidate()};
  $('floorPick').onchange=e=>chooseFloor(e.target.value);
  container.querySelector('.floor-graphic').onclick=e=>{const layer=e.target.closest('[data-floor]');if(layer)chooseFloor(layer.dataset.floor)};
 }else if(recordTab==='business'){
  const high=Math.max(...r.series),val=r.series[recordMonth],delta=recordMonth?val-r.series[recordMonth-1]:null;
  const change=delta===null?'':(delta===0?'与上月持平':(delta>0?'较上月增加 ':'较上月减少 ')+(Number.isInteger(delta)?Math.abs(delta):Math.abs(delta).toFixed(2))+' '+r.unit);
  container.innerHTML='<section class="history"><div class="record-section-title"><h3>'+r.metric+'</h3><span>2026 年 6–11 月</span></div><div class="history-value"><small>'+reportMonths[recordMonth]+'</small><b>'+val.toLocaleString('zh-CN',{maximumFractionDigits:2})+'</b><em>'+r.unit+'</em><span>'+change+'</span></div><div class="barplot" role="group" aria-label="选择月份">'+r.series.map((v,i)=>'<button aria-pressed="'+(i===recordMonth)+'" aria-label="'+reportMonths[i]+r.metric+' '+v+r.unit+'" data-month="'+i+'"><i style="height:'+Math.round(v/high*48)+'px"></i><small>'+reportMonths[i]+'</small></button>').join('')+'</div></section>'+
   rows([[a.status==='leased'?'承租方':'责任单位',r.operator],...r.terms,...(r.terms.some(([label])=>label===a.usage[0])?[]:[a.usage])])+renderLeasingUnits(a);
  container.querySelectorAll('[data-month]').forEach(el=>el.onclick=()=>{recordMonth=Number(el.dataset.month);showRecordBody(a);container.querySelector('[data-month="'+recordMonth+'"]').focus({preventScroll:true})});
 }else{
  const open=r.checks.filter(c=>c[2]==='跟进中').length;
  container.innerHTML='<div class="record-section-title"><h3>11 月巡检记录</h3><span>'+r.checks.length+' 次巡检 · '+open+' 项待跟进</span></div><ol class="record-timeline">'+r.checks.map(([date,name,status,note])=>'<li><time>'+date+'</time><div><b>'+name+'</b><em class="'+(status==='跟进中'?'pending':'')+'">'+status+'</em><p>'+note+'</p></div></li>').join('')+'</ol><div class="next-check"><small>下次计划</small><strong>'+r.next+'</strong><span>'+r.nextTask+'</span></div>';
 }
 container.scrollTop=0;
}
function fillPopup(a){
 recordFloor=0;recordMonth=5;recordTab='overview';
 const panel=$('popup');
 panel.innerHTML='<div class="record-cap">'+icon('folder')+'<span>资产档案</span><small>示例数据 · 2026.11</small><button class="close" id="popClose" aria-label="关闭资产档案">'+icon('x')+'</button></div>'+
 '<header class="record-head"><div class="record-index">'+a.id+' <i></i> '+categories[a.kind]+'资产</div><div class="record-name"><h2>'+a.name+'</h2>'+statusDot(a)+'</div><p>'+icon('pin')+a.location+'</p></header>'+
 mediaEntry(a)+
 '<div class="record-tabs" role="tablist" aria-label="资产档案栏目">'+[['overview','空间概览'],['business','运营情况'],['inspection','巡检记录']].map(([key,label],i)=>'<button role="tab" id="record-'+key+'" aria-controls="recordBody" aria-selected="'+(i===0)+'" data-tab="'+key+'">'+label+'</button>').join('')+'</div>'+
 '<div class="record-body" id="recordBody" role="tabpanel" aria-labelledby="record-overview"></div><div class="record-foot"><span>资产 <b>'+String(choices.indexOf(a)+1).padStart(2,'0')+'</b> / '+String(choices.length).padStart(2,'0')+'</span><div><button id="prev" aria-label="上一处资产">'+icon('left')+'</button><button id="next" aria-label="下一处资产">'+icon('right')+'</button></div></div>';
 panel.querySelectorAll('[data-open-media]').forEach(btn=>btn.onclick=()=>openMedia(a,Number(btn.dataset.openMedia),btn));
 const tabs=[...panel.querySelectorAll('[data-tab]')];
 function activate(el){
  recordTab=el.dataset.tab;if(recordTab!=='overview')recordFloor=0;
  tabs.forEach(t=>{t.setAttribute('aria-selected',String(t===el));t.tabIndex=t===el?0:-1});
  $('recordBody').setAttribute('aria-labelledby',el.id);showRecordBody(a);invalidate();
 }
 tabs.forEach((el,i)=>{el.onclick=()=>activate(el);el.onkeydown=e=>{
  const shift={ArrowLeft:-1,ArrowRight:1}[e.key];if(!shift)return;
  e.preventDefault();const next=tabs[(i+shift+tabs.length)%tabs.length];activate(next);next.focus();
 }});
 $('popClose').onclick=()=>closePopup(true);
 for(const [id,step] of [['prev',-1],['next',1]]){
  $(id).disabled=choices.length<2;$(id).onclick=()=>selectAsset(choices[(choices.indexOf(a)+step+choices.length)%choices.length]);
 }
 activate(tabs[0]);
}
