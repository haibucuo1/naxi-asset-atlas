// The map counts whole buildings. These separately recorded units belong to the buildings above them.
const leasingUnits = [
 {id:'NX-002-S01',parent:1,name:'云溪商业楼 · 一层东铺',level:'1F',area:286,registered:'商业零售'},
 {id:'NX-002-S02',parent:1,name:'云溪商业楼 · 二层商铺',level:'2F',area:646,registered:'商业经营'},
 {id:'NX-006-S01',parent:5,name:'滨江沿街商铺 · 西铺',level:'1F',area:190,registered:'临街零售'}
].map(u=>({...u,kind:'shop',status:'vacant',location:assets[u.parent].location}));

const insightLedger=[...assets,...leasingUnits];
const insightKind={...categories,shop:'商铺'};
const snapshotDate='2026.11.30';
const escapeText=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function getEntry(id){return insightLedger.find(a=>a.id===id)}
function archiveButton(a,label='查看档案'){
 return '<button class="ins-link" data-archive="'+a.id+'">'+label+' '+icon('right')+'</button>';
}
function openUnit(a){
 $('unitTitle').textContent=a.name;
 $('unitBody').innerHTML='<div class="unit-sub">'+a.id+' · 单元档案</div>'+rows([['所属建筑',assets[a.parent].name],['资产类别',insightKind[a.kind]],['建筑面积',fmt(a.area)+' ㎡'],['所在楼层',a.level],['使用状态',statusNames[a.status]],['区位',a.location],['登记用途',a.registered]])+'<button class="ins-primary" data-archive="'+assets[a.parent].id+'">在地图查看所属建筑 '+icon('right')+'</button>';
 $('unitFile').showModal();
}
function showArchive(id){
 const a=getEntry(id);
 if(!a)return;
 if(a.parent!==undefined){openUnit(a);return}
 for(const dialog of [$('unitFile'),$('insight')])if(dialog.open)dialog.close();
 clearFilter();selectAsset(a);
}
function renderLeasingUnits(parent){
 const units=leasingUnits.filter(u=>u.parent===parent.i);
 return units.length?'<section class="unit-list"><h3>待出租单元</h3>'+units.map(a=>'<div><span>'+a.name.split(' · ')[1]+' · '+fmt(a.area)+' ㎡</span>'+archiveButton(a)+'</div>').join('')+'</section>':'';
}

const pageNames={chat:'领导问答选资产',use:'闲置资产用途建议',events:'视频安全告警'};
function openInsight(kind){
 stopOrbit();closeDirectory();
 const modal=$('insight');
 modal.dataset.page=kind;
 $('insightTitle').textContent=pageNames[kind];
 $('insightGroup').textContent=kind==='events'?'风险事件中心':'资产智能分析';
 if(kind==='chat')renderChat();
 if(kind==='use')renderAdvice();
 if(kind==='events')renderEvents();
 modal.showModal();$('insightTitle').focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const entry=e.target.closest('[data-insight]'),archive=e.target.closest('[data-archive]');
 if(entry)openInsight(entry.dataset.insight);
 if(archive)showArchive(archive.dataset.archive);
});

const starterQuestions=['找出纳溪区面积在200平方米以上的闲置商铺','有哪些待出租的办公资产？','查看滨江片区的商业资产'];
const threads=[];
let threadIndex=-1;
function newConversation(){
 threads.unshift({title:'新对话',turns:[],filters:{}});
 threadIndex=0;
}
newConversation();
function areaText(n){return fmt(Number(n))+' ㎡'}
function filterLabels(f){
 return [f.region,f.place,f.kind&&insightKind[f.kind],f.status&&statusNames[f.status],f.id,
  f.min!==undefined?(f.minStrict?'大于 ':'至少 ')+areaText(f.min):null,
  f.max!==undefined?(f.maxStrict?'小于 ':'至多 ')+areaText(f.max):null].filter(Boolean);
}
function queryLedger(question,previous){
 let q=question.normalize('NFKC').replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/\s+/g,'');
 const continuation=/继续|再|只看|其中|仅|这些|改为|不限面积|以内的|以上的|以下的/.test(q);
 const fresh=/^(?:请|帮我|请帮我)?(?:找出|查找|查看|查询|有哪些|列出|展示|搜索)/.test(q);
 const f=/重新|不限条件|所有条件清空/.test(q)||(fresh&&!continuation)?{}:{...previous};
 if(/全部资产|所有资产|所有台账/.test(q)&&!/(只看|其中|这些)/.test(q))for(const k of Object.keys(f))delete f[k];
 const missing=q.match(/停车位数|停车位|车位|消防验收|产权证号|人流量|评估价|层高|开间|净高|客流|朝向|租金|单价|电梯数量|学区|回报率/);
 if(missing)return {notice:'台账缺少可用于筛选的“'+missing[0]+'”字段，需要补齐该资料后才能判断。',filters:previous};
 if(/除了|排除|以外|不要|不是|不含|或者|或是|以及|和.*(办公|商业|住宅|仓储|商铺)/.test(q))return {notice:'这个演示每次可筛选一种类型和一种状态。请分别查询，例如“待出租的商铺”。',filters:previous};
 let recognized=false;
 function use(re,fn){q=q.replace(re,(...args)=>{recognized=true;fn(...args);return ''})}
 const ref=q.match(/NX-\d{3}(?:-S\d{2})?/i);
 if(ref)use(/NX-\d{3}(?:-S\d{2})?/i,v=>f.id=v.toUpperCase());
 else{
  const named=insightLedger.find(a=>q.includes(a.name));
  if(named){q=q.replace(named.name,'');f.id=named.id;recognized=true}
 }
 use(/(?:四川省)?(?:泸州市?)?纳溪(?:区|主城区)?/g,()=>f.region='纳溪区');
 use(/(江阳|龙马潭|自流井|武侯|锦江|成华|青羊|金牛|高新)区/,v=>f.region=v);
 for(const a of assets){
  const place=a.location.split(' · ')[1],short=place.replace(/片区$/,'');
  if(q.includes(short)){q=q.replace(short,'').replace('片区','');f.place=place;recognized=true;break}
 }
 const kindTerms=[['shop',/商铺|门店|店铺/],['office',/办公(?:楼|用房)?/],['commercial',/商业/],['housing',/住宅|公寓|住房/],['store',/库房|仓储|仓库/]];
 for(const [kind,re] of kindTerms)if(re.test(q)){use(re,()=>f.kind=kind);break}
 for(const [status,re] of [['vacant',/闲置|待出租|空置|未出租/],['leased',/已出租|在租/],['own',/自用/]])if(re.test(q)){use(re,()=>f.status=status);break}
 const number='(\\d+(?:\\.\\d+)?)',unit='(?:平方米|平米|平方|㎡|m2|m²|平)?';
 function bound(side,value,strict){f[side]=Number(value);f[side+'Strict']=strict}
 use(new RegExp(number+unit+'(?:至|到|~|—|-)'+number+unit,'i'),(_,lo,hi)=>{bound('min',lo,false);bound('max',hi,false)});
 use(new RegExp('(不少于|不低于|至少|大于等于|超过|大于|高于|不超过|不高于|不大于|至多|最多|小于等于|低于|不足|小于)'+number+unit,'gi'),(_,op,v)=>{
  const lower=['不少于','不低于','至少','大于等于','超过','大于','高于'].includes(op);bound(lower?'min':'max',v,['超过','大于','高于','低于','不足','小于'].includes(op));
 });
 use(new RegExp(number+unit+'(以上|及以上|以内|以下|及以下)','gi'),(_,v,op)=>{bound(op.includes('上')?'min':'max',v,false)});
 use(/不限面积|面积不限/g,()=>{delete f.min;delete f.max;delete f.minStrict;delete f.maxStrict});
 use(/全部资产|所有资产|台账|有哪些资产|展示资产/g,()=>{});
 const remainder=q.replace(/请问|麻烦|帮我|请|能否|我想找|想看|找一下|找出|查找|查询|搜索|筛选|看看|查看|列出|列举|显示|给我|继续|再看|改为|只看|只要|仅看|其中|这些|还有|有没有|有哪些|有什么|共有多少|多少处|多少个|是否有|有多少|能找到|面积|建筑|使用状态|资产类型|类型|使用|状态|编号|资产|重新|一共有|一下|结果|并且|同时|且|为|在|内|的|了|我|有|是|呢|吗|吧|[？?，,。！!：:、]/g,'');
 if(!recognized || remainder)return {notice:'请写明要筛选的区域、资产类型、建筑面积或使用状态，例如“纳溪区待出租的商铺”。本次输入中尚未识别的内容不会用于生成匹配结果。',filters:previous};
 const matches=insightLedger.filter(a=>(!f.region||f.region==='纳溪区')&&(!f.place||a.location.includes(f.place))&&(!f.kind||a.kind===f.kind||(f.kind==='commercial'&&a.kind==='shop'))&&(!f.status||a.status===f.status)&&(!f.id||a.id===f.id)&&(f.min===undefined||(f.minStrict?a.area>f.min:a.area>=f.min))&&(f.max===undefined||(f.maxStrict?a.area<f.max:a.area<=f.max))).sort((a,b)=>a.area-b.area);
 return {filters:f,matches};
}
function chatReply(r){
 if(r.notice)return '<p>'+escapeText(r.notice)+'</p>';
 const chips=filterLabels(r.filters);
 return '<p>'+(r.matches.length?'在可见台账中找到 <strong>'+r.matches.length+' 条</strong>匹配记录。':'未找到符合这些条件的资产。可以放宽面积条件，或新建对话重新查询。')+'</p><div class="ins-chips">'+(chips.length?chips:['全部可见资产']).map(s=>'<span>'+escapeText(s)+'</span>').join('')+'</div>'+
 (r.matches.length?'<div class="match-list">'+r.matches.map(a=>'<article><div><small>'+a.id+' · '+(a.parent!==undefined?'独立单元':'整栋')+'</small><b>'+a.name+'</b><span>'+insightKind[a.kind]+' · '+areaText(a.area)+' · '+statusNames[a.status]+'</span></div>'+archiveButton(a)+'</article>').join('')+'</div>':'');
}
function sendQuestion(value){
 const question=value.trim().slice(0,260);if(!question)return;
 const c=threads[threadIndex],reply=queryLedger(question,c.filters);
 if(!c.turns.length)c.title=question;c.filters=reply.filters;
 c.turns.push({question,reply});renderChat(true);
}
function renderChat(scroll=false){
 const c=threads[threadIndex],has=c.turns.length>0;
 $('insightBody').innerHTML='<div class="chat-layout"><aside class="chat-side"><h2>'+icon('chat')+' 资产问答</h2><button class="new-chat">'+icon('plus')+' 新对话</button><small>最近对话</small><div class="thread-list">'+threads.map((t,i)=>'<button data-thread="'+i+'" aria-pressed="'+(i===threadIndex)+'">'+escapeText(t.title)+'</button>').join('')+'</div><footer>'+icon('table')+' 演示可见台账<br><span>6 栋建筑 · 3 个商铺单元</span></footer></aside><section class="chat-main"><div class="chat-mobile"><select aria-label="切换对话">'+threads.map((t,i)=>'<option value="'+i+'" '+(i===threadIndex?'selected':'')+'>'+escapeText(t.title)+'</option>').join('')+'</select><button class="new-chat">＋ 新对话</button></div>'+
 (has?'<div class="chat-scroll"><div class="chat-turns">'+c.turns.map(t=>'<div class="user-msg">'+escapeText(t.question)+'</div><article class="answer"><div class="chat-by">'+icon('sparkle')+' 资产问答</div>'+chatReply(t.reply)+'</article>').join('')+'</div></div>':'<div class="chat-welcome"><div class="chat-mark">'+icon('sparkle')+'</div><h2>今天想找什么资产？</h2><p>告诉我区域、用途或面积，我来查台账。</p><div class="question-ideas">'+starterQuestions.map((s,i)=>'<button data-ask="'+i+'">'+icon(['filter','office','pin'][i])+'<span>'+s+'</span>'+icon('right')+'</button>').join('')+'</div></div>')+
 '<div class="compose-wrap">'+(has?'<div class="followups"><button data-follow="只看500平方米以内的">只看 500 ㎡ 以内</button><button data-follow="不限面积">不限面积</button></div>':'')+'<form class="chat-composer"><textarea maxlength="260" rows="2" aria-label="向资产智能体提问" placeholder="'+(has?'继续追问，例如：只看500平方米以内的':'输入想查询的资产条件…')+'"></textarea><div><small>资产台账 · 本地演示</small><button type="submit" aria-label="发送问题" disabled>'+icon('send')+'</button></div></form></div></section></div>';
 const body=$('insightBody'),form=body.querySelector('form'),input=form.querySelector('textarea'),submit=form.querySelector('button');
 body.querySelectorAll('.new-chat').forEach(btn=>btn.onclick=()=>{if(c.turns.length)newConversation();renderChat();$('insightBody').querySelector('textarea').focus()});
 body.querySelectorAll('[data-thread]').forEach(btn=>btn.onclick=()=>{threadIndex=Number(btn.dataset.thread);renderChat(true)});
 body.querySelector('.chat-mobile select').onchange=e=>{threadIndex=Number(e.target.value);renderChat(true)};
 body.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>sendQuestion(starterQuestions[b.dataset.ask]));
 body.querySelectorAll('[data-follow]').forEach(b=>b.onclick=()=>sendQuestion(b.dataset.follow));
 input.oninput=()=>{submit.disabled=!input.value.trim()};
 form.onsubmit=e=>{e.preventDefault();sendQuestion(input.value)};
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();sendQuestion(input.value)}};
 if(scroll){const area=body.querySelector('.chat-scroll');if(area)area.scrollTop=area.scrollHeight;if(!small())input.focus({preventScroll:true})}
}
