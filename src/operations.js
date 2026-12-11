// Demonstration records at the same reporting date as the operating dossiers.
const useFiles={
 'NX-004':{registered:'办公及公共服务',available:2460,vacantFrom:'2026.07',contracts:[
  ['JA-2021-03','企业办公','2021.07—2024.06','5.90 万元/月','到期续租'],
  ['JA-2024-02','企业办公','2024.07—2026.06','6.15 万元/月','期满退租']
 ],options:[
  ['优先','按原用途引入企业办公','金安路片区的该楼栋连续两期用于企业办公，且有续租记录。现有基础装修可承接同类租户。','先核实可交付楼层、空调状态与交付日期。'],
  ['备选','分层招租给企业服务机构','可招商区覆盖四层，台账登记支持分层交付，可面向不同规模的租户。','需复核各楼层独立出入口、计量和消防疏散条件。'],
  ['需核实','一层改作临街门店','一层 820 ㎡ 登记为公共服务空间，当前可招商面积来自上部办公楼层。','未取得用途变更及经营许可材料，暂不按可出租门店计入。']
 ]},
 'NX-002-S01':{registered:'商业零售',available:286,vacantFrom:'2026.10',contracts:[
  ['YX-2022-06','服装零售','2022.10—2024.09','1.12 万元/月','到期续租'],
  ['YX-2024-08','服装零售','2024.10—2026.09','1.20 万元/月','期满退租']
 ],options:[
  ['优先','继续招租零售门店','两期服装零售合同连续履行，已有续租记录，当前登记用途同为零售。','需现场复核门头、设备和交接清单。'],
  ['备选','引入社区生活服务门店','一层铺位有 286 ㎡，可容纳接待及服务空间。','需核实经营项目是否符合登记用途、用电和消防条件。']
 ]},
 'NX-002-S02':{registered:'商业经营',available:646,contracts:[],options:[
  ['初步建议','考察展示或商业配套用途','二层 646 ㎡，所属楼栋台账将相应楼层列为商业经营空间。','须补查原合同、进出通道、客流及分割条件，再确定招租方案。']
 ]},
 'NX-006-S01':{registered:'临街零售',available:190,contracts:[],options:[
  ['初步建议','优先核实小型零售门店条件','西铺位于一层，登记为临街零售，建筑面积 190 ㎡。','缺少该单元历史合同，需核实门面、用电、租金和实际腾退时间。']
 ]}
};
let adviceId='NX-004';
function renderAdvice(){
 const ids=Object.keys(useFiles),a=getEntry(adviceId),file=useFiles[adviceId],history=file.contracts;
 $('insightBody').innerHTML='<div class="paper-scroll"><main class="analysis-board"><div class="board-intro"><div><p class="ins-eyebrow">'+icon('compass')+' 招租研判</p><h2>闲置资产用途建议</h2><p>结合租赁履历、空间条件与登记用途，比较招租方向。</p></div><label class="ins-select">分析对象<select id="adviceSelect" aria-label="按资产编号选择分析对象">'+ids.map(id=>'<option value="'+id+'" '+(id===adviceId?'selected':'')+'>'+id+'　'+getEntry(id).name+'</option>').join('')+'</select></label></div>'+
 '<section class="advice-asset"><div class="asset-seal">'+icon(a.kind==='office'?'office':'commercial')+'</div><div><small>'+a.id+' · '+a.location+'</small><h3>'+a.name+'</h3></div>'+archiveButton(a)+'</section>'+
 '<div class="fact-grid">'+[['建筑面积',areaText(a.area)],['可招商面积',areaText(file.available)],['登记用途',file.registered],['空置时段',file.vacantFrom?file.vacantFrom+' 至 '+snapshotDate:'起始日期待核实']].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+
 '<div class="analysis-columns"><section class="report-card"><header>'+icon('compass')+'<h3>'+(history.length?'招租方向评估':'初步用途建议')+'</h3></header>'+file.options.map(([tag,title,basis,limit],i)=>'<article class="use-option"><span class="option-tag '+(i===0?'first':'')+'">'+tag+'</span><h4>'+title+'</h4><p><b>依据</b>'+basis+'</p><p><b>限制</b>'+limit+'</p></article>').join('')+'</section>'+
 '<section class="report-card"><header>'+icon('folder')+'<h3>租赁履历</h3><small>'+history.length+' 份合同</small></header>'+(history.length?'<ol class="lease-line">'+history.map(([id,use,term,rent,renew])=>'<li><time>'+term+'</time><h4>'+use+'</h4><p>'+id+' · '+rent+'</p><span>'+renew+'</span></li>').join('')+'<li><time>'+file.vacantFrom+' 至今</time><h4>空置待招租</h4><p>截至 '+snapshotDate+'</p></li></ol>':'<div class="missing-history">'+icon('folder')+'<h4>暂无历史合同</h4><p>仅依据台账作初步判断。出租用途、租期、租金、续租及空置起始日均待核实。</p></div>')+'</section></div></main></div>';
 $('adviceSelect').onchange=e=>{adviceId=e.target.value;renderAdvice();$('adviceSelect').focus({preventScroll:true})};
}

const eventTypes=['消防通道占用','人员进入限制区域'];
const reviewStates=['待复核','已确认','已排除'];
const sampleEvents=[
 {id:'EV-1130-04',type:0,asset:4,channel:1,time:'10:42:16',image:1,box:[34,6,23,59],status:0,note:'库房门前划定的消防通道内出现车辆停留，触发占用提示。'},
 {id:'EV-1130-03',type:1,asset:0,channel:0,time:'09:58:32',image:2,box:[49,17,12,52],status:0,note:'门厅人员进入演示设定的限制区域，需核实通行授权。'},
 {id:'EV-1130-02',type:0,asset:1,channel:1,time:'09:21:08',image:3,box:[34,30,29,69],status:1,note:'车行通道出现车辆停留。示例复核记录已确认现场通道受阻。'},
 {id:'EV-1130-01',type:1,asset:4,channel:0,time:'08:35:41',image:4,box:[67,16,12,44],status:2,note:'门厅人员进入划定区域。示例复核记录已核实为授权作业。'}
];
let sceneFilter=-1,stateFilter=-1,eventId=sampleEvents[0].id;
function eventCount(){return sampleEvents.filter(e=>e.status===0).length}
function updateBell(){const n=eventCount();$('pendingAlerts').textContent=n;$('pendingAlerts').hidden=!n;document.querySelector('.alert-entry').setAttribute('aria-label','视频安全告警，'+n+' 条待复核')}
function reviewBadge(e){return '<span class="review-badge state-'+e.status+'">'+reviewStates[e.status]+'</span>'}
function eventDetail(e){
 const a=assets[e.asset],name=eventTypes[e.type],[x,y,w,h]=e.box;
 return '<article class="event-detail"><header><div><p class="ins-eyebrow">'+e.id+'</p><h3>'+name+'</h3></div>'+reviewBadge(e)+'</header>'+
 '<div class="event-capture"><img alt="'+name+'模拟抓拍" src="'+mediaFiles['event-'+e.image+'.jpg']+'"><span class="capture-id">CH 0'+(e.channel+1)+'　'+channels[e.channel]+'</span><span class="detect-box" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"></span><time>'+snapshotDate+' '+e.time+'</time></div><p class="capture-caption">示例录像抓拍 · 标框为模拟识别结果</p>'+
 '<div class="event-fields">'+[['所属资产',a.name],['摄像头','CH 0'+(e.channel+1)+' · '+channels[e.channel]],['场景类型',name],['发生时间',snapshotDate+' '+e.time]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div><p class="event-note">'+e.note+'</p>'+
 '<footer>'+archiveButton(a,'资产档案')+(e.status===0?'<div><button class="ins-secondary" data-review="2">排除告警</button><button class="ins-primary" data-review="1">确认告警</button></div>':'<small>复核结论 · '+reviewStates[e.status]+'</small>')+'</footer></article>';
}
function renderEvents(){
 const visible=sampleEvents.filter(e=>(sceneFilter===-1||e.type===sceneFilter)&&(stateFilter===-1||e.status===stateFilter));
 const selectedEvent=visible.find(e=>e.id===eventId)||visible[0];
 if(selectedEvent)eventId=selectedEvent.id;
 $('insightBody').innerHTML='<div class="paper-scroll"><main class="events-board"><div class="board-intro"><div><p class="ins-eyebrow">'+icon('bell')+' 视频安全监测</p><h2>安全事件中心</h2><p>查看摄像头抓拍的疑似事件，核对证据并记录复核结论。</p></div><time class="event-date">'+snapshotDate+' · 演示记录</time></div>'+
 '<div class="event-stats">'+[['全部事件',sampleEvents.length],...reviewStates.map((s,i)=>[s,sampleEvents.filter(e=>e.status===i).length])].map(([s,n],i)=>'<button data-status="'+(i-1)+'" aria-pressed="'+(stateFilter===i-1)+'"><small>'+s+'</small><strong>'+n+'</strong></button>').join('')+'</div>'+
 '<div class="event-grid"><section class="event-list"><header><h3>事件列表</h3><select id="sceneFilter" aria-label="按告警场景筛选"><option value="-1">全部场景</option>'+eventTypes.map((t,i)=>'<option value="'+i+'" '+(sceneFilter===i?'selected':'')+'>'+t+'</option>').join('')+'</select></header>'+
 (visible.length?visible.map(e=>'<button class="event-row" data-event="'+e.id+'" aria-pressed="'+(e===selectedEvent)+'"><img alt="" src="'+mediaFiles['event-'+e.image+'.jpg']+'"><span><small>'+e.time+' · CH 0'+(e.channel+1)+'</small><b>'+eventTypes[e.type]+'</b><em>'+assets[e.asset].name+'</em></span>'+reviewBadge(e)+'</button>').join(''):'<p class="ins-empty">当前筛选条件下暂无事件。</p>')+'</section>'+(selectedEvent?eventDetail(selectedEvent):'<p class="ins-empty">选择其他场景或复核状态查看抓拍。</p>')+'</div></main></div>';
 const body=$('insightBody');
 $('sceneFilter').onchange=e=>{sceneFilter=Number(e.target.value);renderEvents();$('sceneFilter').focus({preventScroll:true})};
 body.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{stateFilter=Number(b.dataset.status);renderEvents();body.querySelector('[data-status="'+stateFilter+'"]').focus({preventScroll:true})});
 body.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>{eventId=b.dataset.event;renderEvents();if(small())body.querySelector('.event-detail').scrollIntoView({block:'start'});else body.querySelector('[data-event="'+eventId+'"]').focus({preventScroll:true})});
 body.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>{selectedEvent.status=Number(b.dataset.review);updateBell();renderEvents();$('sceneFilter').focus({preventScroll:true})});
}
updateBell();
