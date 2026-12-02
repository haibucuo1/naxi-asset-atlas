const mediaLabels={camera:'实时监控',panorama:'室内全景'};
const channels=['一层门厅','车行通道','室外停车区'];
const faceAngles={front:'rotateY(0deg)',right:'rotateY(-90deg)',back:'rotateY(180deg)',left:'rotateY(90deg)',up:'rotateX(-90deg)',down:'rotateX(90deg)'};

function channelButtons(attribute){
 return channels.map((name,i)=>'<button '+attribute+'="'+i+'" aria-label="查看摄像头 '+(i+1)+' '+name+'"><img alt="" src="'+mediaFiles['camera-'+(i+1)+'.jpg']+'"><span><small>CH 0'+(i+1)+'</small><b>'+name+'</b></span>'+icon('play')+'</button>').join('');
}
function mediaEntry(a){
 if(a.media==='camera')return '<section class="access-strip"><h3>'+icon('camera')+'实时监控 <small>3 路摄像头 · 模拟</small></h3><div class="channel-tiles">'+channelButtons('data-open-media')+'</div></section>';
 return '<section class="access-strip"><button data-open-media="0" class="pano-entry"><img src="'+mediaFiles['lounge-poster.jpg']+'" alt=""><span>'+icon('panorama')+' 室内 360° 全景</span><b>进入全景 '+icon('right')+'</b></button></section>';
}
function openMedia(a,index,trigger){
 const dialog=$('mediaDialog'),body=$('mediaBody');
 $('mediaTitle').textContent=a.name;
 $('mediaKind').innerHTML=icon(a.media)+mediaLabels[a.media]+'<i></i>'+a.id;
 dialog.dataset.mode=a.media;
 stopOrbit();
 dialog.showModal();
 const dispose=a.media==='camera'?showCamera(body,index):showPanorama(body);
 dialog.onclose=()=>{
  dispose();body.replaceChildren();
  if(trigger?.isConnected&&trigger.getClientRects().length)trigger.focus({preventScroll:true});
  else if(!$('popup').hidden)$('record-overview').focus({preventScroll:true});
 };
}
function showCamera(body,index){
 body.innerHTML='<div class="camera-stage"><video muted loop playsinline controls aria-label="摄像头模拟视频"></video><div class="feed-id"></div><span class="feed-mode">录像模拟</span><p class="media-message" role="status" hidden></p></div>'+
  '<div class="media-foot"><div class="channel-tiles feed-channels" aria-label="摄像头通道">'+channelButtons('data-channel')+'</div></div>';
 const video=body.querySelector('video'),notice=body.querySelector('.media-message');
 function tune(i){
  const file='camera-'+(i+1);
  body.querySelector('.feed-id').innerHTML='<i></i> CH 0'+(i+1)+' <b>'+channels[i]+'</b>';
  body.querySelectorAll('[data-channel]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  video.setAttribute('aria-label',channels[i]+'模拟视频');
  notice.textContent='正在打开通道…';notice.hidden=false;
  video.onloadeddata=video.onplaying=()=>{notice.hidden=true};
  video.onerror=()=>{notice.textContent='视频加载失败，可重新选择通道。';notice.hidden=false};
  video.poster=mediaFiles[file+'.jpg'];video.src=mediaFiles[file+'.mp4'];
  video.play().catch(error=>{if(error.name==='NotAllowedError')notice.hidden=true});
 }
 body.querySelectorAll('[data-channel]').forEach(b=>b.onclick=()=>tune(Number(b.dataset.channel)));
 tune(index);
 return ()=>{video.onloadeddata=video.onplaying=video.onerror=null;video.pause();video.removeAttribute('src');video.load()};
}
function showPanorama(body){
 body.innerHTML='<div class="pano-stage" tabindex="0" role="group" aria-label="室内全景，方向键转动，加减键缩放"><div class="pano-world"></div><p class="media-message" role="status">正在打开室内全景…</p><div class="pano-location">'+icon('panorama')+' 会客厅 <small>样板空间</small></div></div>'+
  '<div class="media-foot pano-tools"><span class="pano-hint">拖动环视 · 滚轮或双指缩放</span><div><button data-move="auto" aria-pressed="false">'+icon('rotate')+' 自动环视</button><button data-move="out" aria-label="缩小全景">'+icon('minus')+'</button><output aria-label="全景视野"></output><button data-move="in" aria-label="放大全景">'+icon('plus')+'</button><button data-move="reset" aria-label="恢复初始视角">'+icon('target')+' 复位</button></div></div>';
 const stage=body.querySelector('.pano-stage'),world=body.querySelector('.pano-world'),notice=body.querySelector('.media-message');
 const auto=body.querySelector('[data-move=auto]'),out=body.querySelector('[data-move=out]'),zoomIn=body.querySelector('[data-move=in]'),output=body.querySelector('output');
 let yaw=-76,pitch=1,fov=75,animation=0,lastTime=0;
 const pointers=new Map();
 function render(){
  // CSS perspective places the eye one focal length in front of the stage origin.
  const focal=stage.clientHeight/(2*Math.tan(fov*Math.PI/360));
  stage.style.perspective=focal+'px';
  world.style.transform='translateZ('+focal+'px) rotateX('+pitch+'deg) rotateY('+yaw+'deg)';
  output.value=Math.round(fov)+'°';zoomIn.disabled=fov<=37;out.disabled=fov>=100;
 }
 const images=Object.entries(faceAngles).map(([side,angle])=>{
  const img=new Image();img.alt='';img.draggable=false;
  img.style.transform=angle+' translateZ(-256px)';
  img.src=mediaFiles['lounge-'+side+'.jpg'];world.append(img);return img.decode();
 });
 Promise.all(images).then(()=>{notice.hidden=true},()=>{notice.textContent='全景图片加载失败，请关闭后重新打开。'});
 function stop(){
  cancelAnimationFrame(animation);animation=0;auto.setAttribute('aria-pressed','false');
 }
 function rotate(now){
  yaw=(yaw+Math.min(now-lastTime,80)*.009)%360;lastTime=now;render();animation=requestAnimationFrame(rotate);
 }
 auto.onclick=()=>{
  if(animation){stop();return}
  lastTime=performance.now();auto.setAttribute('aria-pressed','true');animation=requestAnimationFrame(rotate);
 };
 function zoom(value){fov=clamp(value,37,100);render()}
 zoomIn.onclick=()=>zoom(fov-8);out.onclick=()=>zoom(fov+8);
 body.querySelector('[data-move=reset]').onclick=()=>{stop();yaw=-76;pitch=1;zoom(75)};
 function gap(){
  const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);
 }
 stage.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  stop();stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.classList.add('dragging');
 };
 stage.onpointermove=e=>{
  const prior=pointers.get(e.pointerId);if(!prior)return;
  const oldGap=pointers.size===2?gap():0;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(oldGap){zoom(fov*oldGap/Math.max(1,gap()));return}
  const scale=fov/stage.clientHeight;
  yaw=(yaw-(e.clientX-prior.x)*scale)%360;pitch=clamp(pitch+(e.clientY-prior.y)*scale,-89,89);render();
 };
 stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{pointers.delete(e.pointerId);if(!pointers.size)stage.classList.remove('dragging')};
 stage.addEventListener('wheel',e=>{e.preventDefault();zoom(fov+clamp(e.deltaY*(e.deltaMode===1?16:1)*.035,-10,10))},{passive:false});
 stage.onkeydown=e=>{
  switch(e.key){
   case 'ArrowLeft':yaw-=8;break;
   case 'ArrowRight':yaw+=8;break;
   case 'ArrowUp':pitch=clamp(pitch+8,-89,89);break;
   case 'ArrowDown':pitch=clamp(pitch-8,-89,89);break;
   case '+':case '=':zoom(fov-8);break;
   case '-':zoom(fov+8);break;
   default:return;
  }
  e.preventDefault();stop();render();
 };
 const resize=new ResizeObserver(render);resize.observe(stage);render();stage.focus({preventScroll:true});
 return ()=>{stop();resize.disconnect();pointers.clear()};
}
