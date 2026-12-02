/* All scene geometry is built in local metres. Map north is negative Z. */
function createCityView(surface, data, groundURL, onTexturesReady) {
 const T=THREE;
 let renderer;
 try { renderer=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:false,powerPreference:'high-performance'}); }
 catch { return null; }
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.setClearColor(0xc6dbe0);
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(48,1,1,17500);
 scene.fog=new T.FogExp2(0xb6cbd1,.000285);
 const vector=new T.Vector3(),ray=new T.Raycaster();
 const ambient=new T.HemisphereLight(0xdfedff,0xada59a,1.48);
 const sun=new T.DirectionalLight(0xffeed7,2.6);
 scene.add(ambient,sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.16;sun.shadow.bias=-.00045;
 const shadowEye=sun.shadow.camera;
 Object.assign(shadowEye,{near:10,far:1350,left:-260,right:260,top:260,bottom:-260});
 shadowEye.updateProjectionMatrix();
 const n=data.size,bytes=Uint8Array.from(atob(data.heights),c=>c.charCodeAt(0)),dem=new Int16Array(bytes.buffer);
 function height(x,z){
  const xx=clamp((x/mapWidth+.5)*(n-1),0,n-1.001),zz=clamp((z/mapWidth+.5)*(n-1),0,n-1.001);
  const col=Math.floor(xx),row=Math.floor(zz),u=xx-col,v=zz-row,i=row*n+col;
  return (u+v<=1?dem[i]*(1-u-v)+dem[i+1]*u+dem[i+n]*v:dem[i+n+1]*(u+v-1)+dem[i+1]*(1-v)+dem[i+n]*(1-u))*.1;
 }
 function rand(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
 const textureLoads=new T.LoadingManager(),loader=new T.TextureLoader(textureLoads);
 let texturesReady=false;
 textureLoads.onStart=()=>{texturesReady=false};
 textureLoads.onLoad=()=>{texturesReady=true;onTexturesReady();invalidate()};
 const duskMix={value:Number(twilight)};
 function loadTexture(url){const tex=loader.load(url,invalidate);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex}
 const baseTexture=loadTexture(groundURL),satTexture=loadTexture(satelliteUrl);
 const landscape=new T.PlaneGeometry(mapWidth,mapWidth,n-1,n-1);
 landscape.rotateX(-Math.PI/2);
 for(let i=0;i<dem.length;i++)landscape.attributes.position.setY(i,dem[i]*.1);
 landscape.computeVertexNormals();
 const land=new T.Mesh(landscape,new T.MeshLambertMaterial({map:baseTexture,color:0xf3f2ed}));
 const blockTexture=loadTexture(cityMaps.blocks),blocksOn={value:1};
 land.material.onBeforeCompile=shader=>{
  shader.uniforms.blockMap={value:blockTexture};shader.uniforms.blocksOn=blocksOn;
  shader.vertexShader='varying vec2 mapPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmapPoint=position.xz;');
  shader.fragmentShader='varying vec2 mapPoint; uniform sampler2D blockMap; uniform float blocksOn;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 local=(mapPoint-vec2(0.,-170.))/2700.;
    float blend=1.-smoothstep(.48,.5,max(abs(local.x),abs(local.y)));
    vec3 block=texture2D(blockMap,vec2(local.x+.5,.5-local.y)).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,block*diffuse,blend*blocksOn);`);
 };
 land.receiveShadow=true;scene.add(land);
 const sky=new T.Mesh(new T.SphereGeometry(15500,48,24),new T.MeshBasicMaterial({map:loadTexture(cityMaps.sky),color:0xf7f9f7,depthWrite:false,fog:false}));
 const daySky=sky.material.map,eveningSky=loadTexture(cityMaps.dusk);
 sky.material.onBeforeCompile=shader=>{
  shader.uniforms.haze={value:scene.fog.color};shader.uniforms.dusk=duskMix;
  shader.vertexShader='varying float skyline;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskyline=normalize(position).y;');
  shader.fragmentShader='varying float skyline;uniform vec3 haze;uniform float dusk;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 skyUV=vMapUv;
   skyUV.y=mix(skyUV.y,.74+.26*max(skyline,0.),dusk);
   vec3 clouds=texture2D(map,skyUV).rgb*diffuseColor.rgb;
   float sunset=.5+.5*cos(6.28318*(vMapUv.x-.29));
   vec3 horizon=mix(haze,vec3(.65,.352,.22),dusk*(.36+.58*sunset));
   clouds*=mix(vec3(1.),vec3(.59,.67,.85),dusk);
   diffuseColor.rgb=mix(horizon,clouds,smoothstep(-.035,mix(.17,.22,dusk),skyline));`);
 };
 sky.geometry.scale(-1,1,1);sky.rotation.y=1.85;sky.renderOrder=-50;scene.add(sky);
 const hillsDEM=new Int16Array(Uint8Array.from(atob(data.hills),c=>c.charCodeAt(0)).buffer);
 const farGeo=new T.PlaneGeometry(40000,40000,192,192);farGeo.rotateX(-Math.PI/2);
 const farColors=[],farIndices=[],fp=farGeo.attributes.position;
 for(let i=0;i<fp.count;i++){
  const x=fp.getX(i),z=fp.getZ(i),dist=Math.max(Math.abs(x),Math.abs(z));
  const elev=dist<4650?height(clamp(x,-4400,4400),clamp(z,-4400,4400))-4:hillsDEM[i]*1.05;
  fp.setY(i,elev);const tone=new T.Color().setHSL(.35+.035*Math.sin(x*.007),.12,.36+Math.sin(z*.006+x*.004)*.065+clamp(elev/3100,0,.10));
  farColors.push(tone.r,tone.g,tone.b);
 }
 const fi=farGeo.index.array;
 for(let i=0;i<fi.length;i+=3){
  const j=fi[i];if(Math.max(Math.abs(fp.getX(j)),Math.abs(fp.getZ(j)))>4150)farIndices.push(fi[i],fi[i+1],fi[i+2]);
 }
 farGeo.setIndex(farIndices);farGeo.setAttribute('color',new T.Float32BufferAttribute(farColors,3));farGeo.computeVertexNormals();
 const distantLand=new T.MeshLambertMaterial({map:loadTexture(cityMaps.region),vertexColors:true});
 distantLand.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
   vec3 satelliteHill=texture2D(map,vMapUv).rgb;
   float coverage=smoothstep(.002,.012,max(max(satelliteHill.r,satelliteHill.g),satelliteHill.b));
   diffuseColor.rgb*=mix(vColor,satelliteHill*1.12,coverage);`);
 };
 scene.add(new T.Mesh(farGeo,distantLand));
 function canvasTexture(w,h,paint){
  const tile=document.createElement('canvas');tile.width=w;tile.height=h;paint(tile.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;
 }
 // Eight bays by four storeys, with varied curtains, deep reveals and sunlit ledges.
 function facade(style){
  const r=rand(67+style*103);
  return canvasTexture(512,256,(g,w,h)=>{
   const palettes=[['#476679','#819caf','#415a6c','#213d4f'],['#9e988d','#cbc4b4','#565f64','#393f43'],['#9bafba','#cbd9de','#5b7585','#3a5264'],['#b8a294','#e0cabc','#6d7275','#4d565e'],['#958e80','#c9bb9e','#656e70','#525d64'],['#5d808e','#85a6b3','#527282','#2d495c']];
   const p=palettes[style];g.fillStyle=p[0];g.fillRect(0,0,w,h);
   for(let y=0;y<4;y++)for(let x=0;x<8;x++){
    const u=x*64,v=y*64,glass=style===0||style===5;
    const xx=u+(glass?2:9),yy=v+(glass?2:10),ww=glass?60:46,hh=glass?46:36;
    g.fillStyle=p[1];g.fillRect(u,v,64,64);
    g.fillStyle='#00000029';g.fillRect(u,v,64,3);
    g.fillStyle=p[3];g.fillRect(xx-2,yy,ww+4,hh+4);
    const gradient=g.createLinearGradient(xx,yy,xx+10,yy+hh);
    gradient.addColorStop(0,p[2]);gradient.addColorStop(.57,p[0]);gradient.addColorStop(1,p[3]);
    g.fillStyle=gradient;g.fillRect(xx,yy,ww,hh);
    g.fillStyle='rgba(201,220,221,'+(r()*.32+.03)+')';g.fillRect(xx,yy,ww,hh);
    if(r()<.39){g.fillStyle=r()>.5?'#d0caba99':'#7b8a9699';g.fillRect(xx+2,yy+1,ww*.43,hh*(r()*.74+.15))}
    g.fillStyle=glass?'#263e4c':'#b8bfba';g.fillRect(xx+ww/2-1,yy,2,hh);
    if(glass){g.fillStyle='#78939e';g.fillRect(u+1,v+50,62,8);g.fillStyle='#b9c7c6';g.fillRect(u,v+60,64,3)}
    else {g.fillStyle='#647071';g.fillRect(xx-3,yy+hh,ww+6,2);g.fillStyle='#e2d6c2';g.fillRect(xx-4,yy+hh-1,ww+8,2);
     if(r()<.24){g.fillStyle='#9c998d';g.fillRect(u+45,v+48,13,8);g.fillStyle='#555c59';g.fillRect(u+47,v+50,5,4)}}
   }
  });
 }
 const roofTexture=canvasTexture(256,256,(g,w,h)=>{
  const r=rand(711);g.fillStyle='#ccc8bf';g.fillRect(0,0,w,h);
  for(let i=0;i<11500;i++){g.fillStyle=r()>.5?'#6f665827':'#ffffff25';g.fillRect(r()*w,r()*h,1.5,1)}
  for(let i=0;i<=256;i+=64){g.fillStyle='#8f908777';g.fillRect(i,0,1,h);g.fillRect(0,i,w,1)}
 });
 const materials={solid:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),roof:new T.MeshLambertMaterial({map:roofTexture,vertexColors:true,side:T.DoubleSide})};
 for(let i=0;i<6;i++)materials['f'+i]=new T.MeshPhongMaterial({map:facade(i),vertexColors:true,side:T.DoubleSide,specular:i===0||i===5?0x95c7da:0x242523,shininess:i===0||i===5?48:12});
 function repeatPhoto(url){
  const tex=loadTexture(url);tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex;
 }
 materials.paving=new T.MeshLambertMaterial({map:repeatPhoto(cityMaps.paving),color:0xffffff,side:T.DoubleSide});
 materials.asphalt=new T.MeshLambertMaterial({map:repeatPhoto(cityMaps.asphalt),color:0x989c9e,side:T.DoubleSide});
 materials.tiles=new T.MeshLambertMaterial({map:repeatPhoto(cityMaps.tiles),color:0xdfd8cb,side:T.DoubleSide});
 materials.stone=new T.MeshLambertMaterial({map:repeatPhoto(cityMaps.stone),color:0xc5bfab,side:T.DoubleSide});
 materials.roof.map=repeatPhoto(cityMaps.weathering);
 materials.roof.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 weather=texture2D(map,vMapUv*1.8).rgb;
   float aggregate=dot(weather,vec3(.3,.58,.12));
   vec2 seam=abs(fract(vMapUv*vec2(4.2,2.1))-.5);
   float joint=smoothstep(.46,.496,max(seam.x,seam.y));
   diffuseColor.rgb*=vec3(.48+min(aggregate*4.6,.43))*(1.-.19*joint);`);
 };
 for(const [i,src] of [[1,'masonry'],[2,'ribbons'],[3,'pilasters']])materials['f'+i].map=repeatPhoto(cityMaps[src]);
 materials.f0.map=repeatPhoto(cityMaps.curtain);
 const mask=repeatPhoto(cityMaps.glassMask);mask.colorSpace=T.NoColorSpace;
 const glass=new T.MeshPhysicalMaterial({map:repeatPhoto(cityMaps.curtain),color:0x8ec1dc,metalnessMap:mask,metalness:.86,roughness:.18,clearcoat:.82,clearcoatRoughness:.09,envMapIntensity:1.9,side:T.DoubleSide});
 materials.glass=glass;
 const reflections=loader.load(cityMaps.reflections,()=>{
  reflections.mapping=T.EquirectangularReflectionMapping;reflections.colorSpace=T.SRGBColorSpace;
  scene.environment=reflections;invalidate();
 });
 const reflectionPhoto=loadTexture(cityMaps.reflections);
 const roomPhoto=loadTexture(cityMaps.room);
 const glassTarget=new T.WebGLCubeRenderTarget(256,{minFilter:T.LinearFilter,generateMipmaps:false});
 const glassProbe=new T.CubeCamera(.8,17400,glassTarget),probeReady={value:0};
 const windowMasks=[mask,repeatPhoto(cityMaps.brickWindows),repeatPhoto(cityMaps.bandWindows),repeatPhoto(cityMaps.stoneWindows)];
 windowMasks.forEach(texture=>texture.colorSpace=T.NoColorSpace);
 const hashGL='float cellRandom(vec2 p){return fract(sin(dot(p,vec2(21.627,73.817)))*19467.913);}';
 for(let style=0;style<6;style++){
  const facadeMaterial=materials['f'+style];
  facadeMaterial.customProgramCacheKey=()=>'window-bank-'+style;
  facadeMaterial.onBeforeCompile=shader=>{
   shader.uniforms.night=duskMix;shader.uniforms.buildingWindows={value:windowMasks[Math.min(3,style)]};
   shader.vertexShader='varying vec3 facadePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfacadePos=position;');
   const cells=style===0?'vec2(13.,8.)':style<=3?'vec2(6.,6.)':'vec2(8.,4.)';
   let glazing='smoothstep(.12,.54,texture2D(buildingWindows,vMapUv).b)';
   if(style>3)glazing='step(.19,cell.x)*step(cell.x,.78)*step(.24,cell.y)*step(cell.y,.83)';
   shader.fragmentShader='uniform float night; uniform sampler2D buildingWindows; varying vec3 facadePos;'+hashGL+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 cell=fract(vMapUv*${cells});
    vec2 address=floor(vMapUv*${cells});
    float occupancy=cellRandom(address);
    float maskWindow=${glazing};
    float occupied=smoothstep(.70,.81,occupancy);
    vec3 warm=mix(vec3(.5,.28,.105),vec3(1.06,.75,.37),cellRandom(address+1.92));
    vec3 lamp=mix(warm,vec3(.39,.64,.73),step(.84,cellRandom(address+4.2)));
    float blind=mix(.56,1.,step(.16,cell.y))*mix(.60,1.,step(.10,cell.x));
    float distanceGain=mix(1.,.28,smoothstep(150.,1300.,distance(cameraPosition,facadePos)));
    outgoingLight+=night*maskWindow*occupied*lamp*blind*.55*distanceGain;
    #include <opaque_fragment>`);
  };
 }
 glass.onBeforeCompile=shader=>{
  shader.uniforms.glazingScene={value:reflectionPhoto};
  shader.uniforms.surroundings={value:glassTarget.texture};shader.uniforms.probeOrigin={value:glassProbe.position};shader.uniforms.probeReady=probeReady;
  shader.uniforms.interiorMap={value:roomPhoto};shader.uniforms.duskSky={value:eveningSky};shader.uniforms.night=duskMix;
  shader.vertexShader='varying vec3 glassPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglassPoint=position;');
  shader.fragmentShader='varying vec3 glassPoint; uniform samplerCube surroundings;uniform vec3 probeOrigin;uniform sampler2D glazingScene,interiorMap,duskSky;uniform float night,probeReady;'+hashGL+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 incident=normalize(glassPoint-cameraPosition);
    vec3 wn=normalize(cross(dFdx(glassPoint),dFdy(glassPoint)));
    vec3 r=reflect(incident,wn);
    float pane=fract(vMapUv.x*13.);
    r.y=clamp(r.y+.18+.007*sin(floor(vMapUv.x*13.)*1.78)+.003*sin(6.283*pane),-.95,.95);
    vec2 lookup=vec2(fract(atan(r.z,r.x)*.159155+.58),asin(r.y)*.31831+.5);
    vec3 reflected=texture2D(glazingScene,lookup).rgb;
    vec3 rayLocal=reflect(incident,wn);
    vec3 boxSize=vec3(72.,54.,72.);
    vec3 delta=glassPoint-probeOrigin;
    vec3 limit=(sign(rayLocal)*boxSize-delta)/(rayLocal+vec3(.00001));
    vec3 corrected=delta+rayLocal*max(0.,min(min(limit.x,limit.y),limit.z));
    float localWeight=(1.-smoothstep(40.,90.,length(delta.xz)))*probeReady;
    reflected=mix(reflected,textureCube(surroundings,corrected).rgb,localWeight*.95);
    float windowMask=smoothstep(.11,.4,texture2D(metalnessMap,vMetalnessMapUv).b);
   vec3 facade=mix(vec3(.025,.068,.087),reflected*vec3(.57,.76,.85),.77);
    vec2 guv=vMapUv*vec2(13.,8.);
    vec2 cell=fract(guv);vec2 id=floor(guv);
    vec3 across=normalize(cross(vec3(0.,1.,0.),wn));
    vec3 rd=vec3(dot(incident,across),incident.y,max(.12,abs(dot(incident,wn))));
    vec3 entry=vec3(cell,0.0001);vec3 span=vec3(1.,1.,1.42);
    vec3 side=mix(vec3(0.),span,step(vec3(0.),rd));
    vec3 tHit=(side-entry)/(rd+vec3(.00001));
    float depth=min(min(tHit.x,tHit.y),tHit.z);
    vec3 hit=entry+rd*depth;vec3 roomRay=normalize((hit/span-.5)*vec3(1.,.94,1.));
    vec2 uvRoom=vec2(fract(atan(roomRay.z,roomRay.x)*.159155+.5+floor(cellRandom(id)*4.)*.25),asin(roomRay.y)*.31831+.5);
    vec3 inside=texture2D(interiorMap,uvRoom).rgb;
    float rng=cellRandom(vec2(floor(id.x/2.),id.y)+.351);
    float lit=smoothstep(.51,.70,rng);
    vec3 lamp=mix(vec3(.59,.76,.84),vec3(1.12,.82,.53),cellRandom(id.yx+.42));
    inside=inside*lamp*mix(.12,1.03,lit);
    float ceiling=step(.965,hit.y)*step(.17,fract(hit.z*.77))*step(fract(hit.z*.77),.26);
    inside+=ceiling*lamp*lit*.45;
    float frame=smoothstep(.02,.052,cell.x)*smoothstep(.012,.039,1.-cell.x)*smoothstep(.035,.075,cell.y)*smoothstep(.018,.055,1.-cell.y);
    float blind=step(.79,rng)*step(.67+cellRandom(id+.6)*.22,cell.y);
    inside=mix(inside,vec3(.49,.44,.34)*(.75+.25*step(.5,fract(cell.y*36.))),blind);
    vec3 skyColor=texture2D(duskSky,lookup).rgb*vec3(.22,.33,.45);
    float fres=pow(1.-abs(dot(incident,wn)),2.);
    float reflectance=mix(.94,.41,lit*mix(.19,1.,night))+.05*fres;
    vec3 paneColor=mix(inside,mix(facade,skyColor,night*.47),reflectance);
    float spandrel=1.-smoothstep(.16,.20,cell.y);
    paneColor=mix(paneColor,facade*vec3(.45,.58,.65),spandrel*.83);
    vec3 trim=mix(vec3(.081,.12,.145),vec3(.16,.20,.23),step(.5,cell.x));
    outgoingLight=mix(outgoingLight,mix(trim,paneColor,frame),max(windowMask,.88));
    #include <opaque_fragment>`);
 };
 const city=new T.Group(),featured=new T.Group();scene.add(city,featured);
 const buffers=new Map(),assetMeshes=new Map();
 const streetLights=[],carLamps=[];
 materials.lamp=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 let bucket='',parent=city,assetId=-1;
 const rgbCache=new Map();
 function rgb(code){if(!rgbCache.has(code))rgbCache.set(code,new T.Color(code));return rgbCache.get(code)}
 function triangle(mat,pts,coords,tone){
  const key=bucket+'|'+mat;let b=buffers.get(key);
  if(!b){b={mat,positions:[],uv:[],colors:[],parent,assetId};buffers.set(key,b)}
  const c=rgb(tone);
  b.positions.push(...pts[0],...pts[1],...pts[2]);b.uv.push(...coords[0],...coords[1],...coords[2]);b.colors.push(c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b);
 }
 const zeroUV=[[0,0],[0,0],[0,0]];
 function deck(poly,y,mat,tone){
  const ids=T.ShapeUtils.triangulateShape(poly.map(([x,z])=>new T.Vector2(x,z)),[]);
  for(const tr of ids){const coords=[tr[0],tr[2],tr[1]].map(i=>poly[i]);triangle(mat,coords.map(([x,z])=>[x,y,z]),coords.map(([x,z])=>[x/14,z/14]),tone)}
 }
 function extrude(poly,bottom,top,mat,tone,roofTone=0xd0d0c7,levels=1,roofMat='roof'){
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],l=Math.hypot(a[0]-b[0],a[1]-b[1]),u=Math.max(1,Math.round(l/2.75))/(mat==='glass'||mat==='f0'?13:7),v=levels/(mat==='glass'||mat==='f0'?8:['f1','f2','f3'].includes(mat)?6:4);
   const p=[a[0],bottom,a[1]],q=[b[0],bottom,b[1]],s=[a[0],top,a[1]],t=[b[0],top,b[1]];
   // Whole-tile offsets keep the photographed cladding aligned while varying the rooms per face.
   const col=Math.abs(Math.round(a[0]*.5+b[1]))%31,row=Math.abs(Math.round(bottom*.69+a[1]*.3))%29;
   triangle(mat,[p,s,t],[[col,row],[col,row+v],[col+u,row+v]],tone);triangle(mat,[p,t,q],[[col,row],[col+u,row+v],[col+u,row]],tone);
  }
  deck(poly,top,roofMat,roofTone);
 }
 function scaled(b,k,dx=0,dz=0){return b.p.map(([x,z])=>[b.x+(x-b.x)*k+dx,b.y+(z-b.y)*k+dz])}
 function rect(cx,cz,width,depth,angle){const c=Math.cos(angle),s=Math.sin(angle);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[cx+a*width*.5*c-b*depth*.5*s,cz+a*width*.5*s+b*depth*.5*c])}
 function box(x,y,z,w,h,d,angle,tone,top=tone){extrude(rect(x,z,w,d,angle),y,y+h,'solid',tone,top,1,'solid')}
 function frameOf(b){
  let longest=0,angle=0;
  b.p.forEach((p,i)=>{const q=b.p[(i+1)%b.p.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>longest){angle=Math.atan2(q[1]-p[1],q[0]-p[0]);longest=l}});
  const c=Math.cos(angle),s=Math.sin(angle),uv=b.p.map(([x,z])=>[(x-b.x)*c+(z-b.y)*s,-(x-b.x)*s+(z-b.y)*c]);
  const span=j=>Math.max(...uv.map(v=>v[j]))-Math.min(...uv.map(v=>v[j]));
  return {angle,w:span(0),d:span(1),at:(u,v)=>[b.x+u*c-v*s,b.y+u*s+v*c]};
 }
 function services(b,y,k){
  const f=frameOf(b),w=Math.min(7.5,f.w*.28)*k,d=Math.min(4.2,f.d*.28)*k;
  for(let i=0;i<(b.asset?3:1);i++){
   const [x,z]=f.at((i-1)*w*.96,0),h=b.asset?1.45:1.05;
   box(x,y,z,w*.8,h,d,f.angle,0x969b95,0xced1c7);
   if(b.asset){box(x,y+h,z,w*.55,.14,d*.70,f.angle,0x545e60);for(let v=-2;v<=2;v++){const [xx,zz]=f.at((i-1)*w*.96+v*w*.09,0);box(xx,y+h+.15,zz,.12,.08,d*.63,f.angle,0xa3aeaa)}}
  }
 }
 function litBox(x,y,z,w,h,d,angle,tone){extrude(rect(x,z,w,d,angle),y,y+h,'lamp',tone,tone,1,'lamp')}
 function neighborhoodDetails(b,base,top,pitched){
  const frame=frameOf(b),random=rand(b.i*197+11);
  // Parapets follow the footprint, including the inside corners of residential blocks.
  for(let side=0;side<b.p.length;side++){
   const [x,z]=b.p[side],[xx,zz]=b.p[(side+1)%b.p.length];
   const dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
   if(len<1)continue;
   if(!pitched)box((x+xx)/2,top,(z+zz)/2,len,.48,.24,angle,0x98968b,0xd1cfc2);
   if(len<8)continue;
   const normalX=dz/len,normalZ=-dx/len,units=Math.max(1,Math.floor(len/5));
   const step=(top-base)/b.floors;
   for(let floor=1;floor<b.floors;floor++){
    for(let unit=0;unit<units;unit++){
     const u=(unit+.46)/units,cx=x+u*dx,cz=z+u*dz,y=base+floor*step;
     if((unit+side)%3===0 && b.floors<10){
      box(cx+normalX*.67,y,cz+normalZ*.67,Math.min(len/units-.5,3.9),.22,1.35,angle,0xa5a59d,0xc1bdb1);
      box(cx+normalX*1.26,y+.22,cz+normalZ*1.26,Math.min(len/units-.55,3.8),.64,.12,angle,0xb0b9b7);
      box(cx+normalX*1.26,y+.98,cz+normalZ*1.26,Math.min(len/units-.50,3.86),.07,.14,angle,0x6e7e80);
     }else if(random()<.27){
      box(cx+normalX*.26,y+.42,cz+normalZ*.26,.93,.53,.52,angle,0xa3a6a1,0xcac8bc);
      box(cx+normalX*.54,y+.49,cz+normalZ*.54,.56,.32,.025,angle,0x65716f);
     }
    }
   }
   if(len>=12 && b.seed>.39){
    const extent=Math.min(len*.75,24),cx=(x+xx)/2,cz=(z+zz)/2;
    box(cx+normalX*.62,base+2.94,cz+normalZ*.62,extent,.28,1.4,angle,[0x596f70,0x877b69,0x616b71][side%3]);
    for(let k=1;k<=Math.floor(extent/3.5);k++){
     const s=k/(Math.floor(extent/3.5)+1)-.5;
     box(cx+s*dx/len*extent+normalX*.12,base+.12,cz+s*dz/len*extent+normalZ*.12,.18,2.78,.32,angle,0x9d9c90);
    }
   }
  }
  if(!pitched && frame.w>9 && frame.d>7){
   const [x,z]=frame.at(frame.w*.16,frame.d*.12);
   box(x,top,z,3.6,1.7,2.6,frame.angle,0x939990,0xb4b6ad);
   box(x,top+1.7,z,3.87,.14,2.88,frame.angle,0x989a91,0xc3c3b9);
  }
 }
 function architecturalSign(a,poly,y){
  const sides=poly.map((p,i)=>{const q=poly[(i+1)%poly.length];return {p,q,len:Math.hypot(q[0]-p[0],q[1]-p[1])}}).sort((s,t)=>t.len-s.len).slice(0,2);
  const nameplate=canvasTexture(1024,160,g=>{
   g.fillStyle='#192935';g.fillRect(0,0,1024,160);g.fillStyle='#d7b887';g.fillRect(0,0,1024,5);g.fillRect(0,153,1024,4);
   g.font='600 95px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffefce';g.fillText(a.name,512,83,935);
  });
  const mat=new T.MeshBasicMaterial({map:nameplate});
  for(const {p,q,len} of sides){
   const nx=(q[1]-p[1])/len,nz=-(q[0]-p[0])/len,w=Math.min(20,len*.78);
   const sign=new T.Mesh(new T.PlaneGeometry(w,w*160/1024),mat);
   sign.position.set((p[0]+q[0])*.5+nx*.14,y,(p[1]+q[1])*.5+nz*.14);
   sign.rotation.y=Math.atan2(nx,nz);sign.userData.assetIndex=a.i;featured.add(sign);
   if(!assetMeshes.has(a.i))assetMeshes.set(a.i,[]);assetMeshes.get(a.i).push(sign);
  }
 }
 function assetModel(b,base){
  const a=b.asset,f=frameOf(b),top=base+b.h,roof=0xb9c2bf;
  b.floorBands=Array.from({length:a.floors},(_,i)=>({poly:b.p,low:base+b.h*i/a.floors,high:base+b.h*(i+1)/a.floors}));
  const outline=scaled(b,1.05);
  if(a.i===0||a.kind==='commercial'){
   const walk=rect(b.x,b.y,f.w+8,f.d+11,f.angle);extrude(walk,base-.55,base+.22,'solid',0x9b9d94,0xe9e6d9,1,'paving');
   for(const side of [-1,1])for(let u=-f.w*.46;u<=f.w*.48;u+=7.6){
    const [x,z]=f.at(u,side*(f.d*.5+3.15));
    box(x,base+.22,z,3.15,.38,2.35,f.angle,0xa6aaa0,0x7b8e67);
    data.trees.push([x,z,3.8+(Math.cos(u)+1)*.65]);
   }
  }
  extrude(outline,base-.6,base+.45,'solid',0x8a958f,0xb9bcb0);
  if(a.kind==='office'||a.kind==='commercial'){
   const podium=a.i===0?8.2:Math.min(b.h*.30,7),glass=a.kind==='office'?'glass':'f5';
   extrude(b.p,base+.45,base+podium,glass,0xdbe6e7,0xc6cbc1,2);
   b.floorBands[0]={poly:b.p,low:base+.4,high:base+podium*.5};b.floorBands[1]={poly:b.p,low:base+podium*.5,high:base+podium};
   const k=a.i===0?.88:.92;
   const levels=a.floors-2,storey=(top-2-base-podium)/levels;
   const tier=j=>a.i!==0?0:j>=9?2:j>=6?1:0;
   function shaft(j,delta=0){
    const t=tier(j),shift=f.at(t*f.w*.037,0);
    return scaled(b,k-t*.073+delta,shift[0]-b.x,shift[1]-b.y);
   }
   for(let j=2;j<a.floors;j++){
    const y=base+podium+storey*(j-2),big=a.i===0&&(j===2||tier(j)>tier(j-1));
    extrude(shaft(j),y,y+storey,glass,0xe8f2f3,roof,1);
    b.floorBands[j]={poly:shaft(j),low:y,high:y+storey};
    if(big)extrude(shaft(Math.max(2,j-1),.069),y+.22,y+.34,'lamp',0xffda9f,0xa3a49b,1,'solid');
    extrude(shaft(big?Math.max(2,j-1):j,big?.064:.027),y-.23,y+(big?.46:.14),'solid',big?0x81949d:0xc7cfcf,big?0xc9d2d1:0xd4d9d4,1,'solid');
    if(a.kind==='office'){
     const perimeter=shaft(j);
     for(let i=0;i<perimeter.length;i++){
      const [x,z]=perimeter[i],[xx,zz]=perimeter[(i+1)%perimeter.length],dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz);
      const bays=Math.round(len/3.0),angle=Math.atan2(dz,dx);
      for(let bay=0;bay<bays;bay+=2){
       const u=bay/bays;
       box(x+u*dx+.14*dz/len,y+.14,z+u*dz-.14*dx/len,.16,storey-.38,.46,angle,0x8c9da7,0xc1c9c6);
      }
     }
    }
   }
   extrude(shaft(a.floors,.032),top-2.25,top-1.38,'solid',0xd3d4c9,0xbcc6c4);
   extrude(shaft(a.floors,-.065),top-1.38,top+.5,glass,0x9eaeb8,0x8d999b,1);
   extrude(shaft(a.floors,-.032),top+.5,top+1.1,'solid',0xc3cbcb,0xa5afac);
   services(b,top+1.12,.85);
   architecturalSign(a,shaft(a.floors,-.063),top-.34);
   if(a.i===0){
    const crown=rect(b.x,b.y,f.w*.51,f.d*.56,f.angle);
    extrude(crown,top+1.12,top+3.1,'f2',0xc4d4db,0xb4bec1,1);
    const panelAngle=f.angle;
    for(const u of [-.34,-.25,.25,.34]){const [x,z]=f.at(u*f.w,f.d*.09);box(x,top+1.25,z,2.45,.26,3.5,panelAngle,0x48637a,0x425c72)}
    for(const v of [-1,1])for(const u of [-.4,.4]){
     const [x,z]=f.at(f.w*u*k,f.d*.5*v*k);box(x,base+podium,z,.30,storey*4,.38,f.angle,0xc8d4d5);
    }
   }
   const [cx,cz]=f.at(-f.w*.13,-f.d*.53);
   box(cx,base+4.2,cz,f.w*.40,.52,5.7,f.angle,0x81949b,0xc3d3d2);
   for(const u of [-.28,-.13,.02]){
    const [x,z]=f.at(f.w*u,-f.d*.53);litBox(x,base+4.14,z,.14,.07,5.55,f.angle,0xffd39a);
    const [dx,dz]=f.at(f.w*u,-f.d*.505);box(dx,base+.42,dz,2.9,3.35,.22,f.angle,0x243e4a);
    box(dx,base+3.61,dz,2.96,.13,.29,f.angle,0xc4c8bb);box(dx,base+.42,dz,.1,3.18,.30,f.angle,0xe8dbc2);
   }
   for(const u of [-.28,.02]){const [x,z]=f.at(f.w*u,-f.d*.61);box(x,base,z,.45,4.3,.45,f.angle,0x9caab0)}
  }else if(a.kind==='housing'){
   extrude(b.p,base,top,'f3',0xfff8ec,0xb7b6aa,a.floors);
   for(let j=1;j<a.floors;j++){
    const y=base+j*b.h/a.floors,[x,z]=f.at(0,-f.d*.41);box(x,y,z,f.w*.74,.28,f.d*.37,f.angle,0xd8d3c7);
    const [rx,rz]=f.at(0,-f.d*.58);box(rx,y+1.14,rz,f.w*.74,.085,.11,f.angle,0xb9c9cb);
    for(let t=-.35;t<=.36;t+=.07){const [px,pz]=f.at(t*f.w,-f.d*.58);box(px,y+.28,pz,.07,.9,.07,f.angle,0x7d9298)}
   }
   services(b,top,.85);
  }else{
   extrude(b.p,base,top,'f2',0xb8c5cc,0x96aeba,a.floors);
   const p=f.at(0,0);box(...[p[0],top,p[1]],f.w*.8,.8,f.d*.3,f.angle,0x96a8b0);
   for(const u of [-.27,0,.27]){
    const [x,z]=f.at(f.w*u,-f.d*.5),width=Math.min(f.w*.17,5);box(x,base+.15,z,width,4,.28,f.angle,0x405762);
    for(let h=.5;h<3.9;h+=.34)box(x,base+h,z,width,.045,.33,f.angle,0x94a4a8);
    litBox(x,base+4.45,z,1.1,.12,.45,f.angle,0xffcd8b);
   }
  }
 }
 const builtCover=atob(data.builtCover);
 for(const b of buildings){
  const base=height(b.x,b.y),low=Math.min(...b.p.map(([x,z])=>height(x,z)))-.5;
  b.alt=base;
  if(b.asset){bucket='asset'+b.i;parent=featured;assetId=b.asset.i;assetModel(b,base);continue}
  assetId=-1;parent=city;bucket=Math.floor(b.x/900)+','+Math.floor(b.y/900);
  // In the absence of a surveyed height, rural footprints use a lower illustrative profile.
  const density=builtCover.charCodeAt(b.i)/255;
  if(density<.55){
   const levels=Math.max(1,Math.round(1+(b.floors-1)*(.16+.84*density/.55)));
   b.h*=levels/b.floors;b.floors=levels;
  }
  const style=b.floors>=9?(b.seed>.78?0:2):b.seed>.70?3:b.seed>.18?1:2;
  const trim=[0xe0d9ca,0xadb4b2,0xb7c3ca,0xb5a798,0xd2c5b3][Math.floor(b.seed*5)%5];
  const nearLandmark=Math.hypot(b.x-assets[0].building.x,b.y-assets[0].building.y)<120;
  const h=b.h*(nearLandmark?.61:b.seed>.80?.91:.83),top=base+h;
  extrude(b.p,Math.min(low,base-.5),top,'f'+style,b.seed>.5?0xecebe3:0xfff4e4,trim,b.floors);
  const nearAsset=assets.some(a=>Math.hypot(b.x-a.building.x,b.y-a.building.y)<175);
  const f=frameOf(b),pitched=b.floors<=5 && b.area>52 && b.area/(f.w*f.d)>.90 && (b.seed>.46||b.i%4===0);
  if(nearAsset&&b.area>100&&b.floors>=2)neighborhoodDetails(b,base,top,pitched);
  if(pitched){
   const end1=f.at(-f.w*.32,0),end2=f.at(f.w*.32,0);
   const c=[0xa37c67,0x819095,0x887b70,0x698087][b.i%4],roofH=top+Math.min(f.d*.30,3.8);
   const roof=rect(b.x,b.y,f.w*.96,f.d*.96,f.angle).map(([x,z])=>[x,top+.12,z]),l=[end1[0],roofH,end1[1]],rr=[end2[0],roofH,end2[1]];
   for(const tri of [[roof[0],rr,l],[roof[0],roof[1],rr],[roof[1],roof[2],rr],[roof[2],l,rr],[roof[2],roof[3],l],[roof[3],roof[0],l]])triangle('tiles',tri,tri.map(([x,y,z])=>[x/5,z/5]),c);
  }else if(nearAsset&&b.area>100&&b.floors>=2){
   if(b.seed>.40)services(b,top,.74);
  }else if(b.area>190&&b.floors>=3){
   extrude(scaled(b,.38),top,top+1.35,'solid',0xa1a79f,trim);
   if(b.seed>.54)services(b,top+1.35,.7);
  }
 }
 // Surfaces track the terrain in short segments; bridge decks span the rivers.
 parent=city;assetId=-1;
 const widths={motorway:16,trunk:15,primary:13,secondary:11,tertiary:9,minor:6,service:4,path:2};
 function strip(a,b,ra,rb,w,lift,tone,off=0,mat='solid'){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.1)return;
  const nx=-dz/len,nz=dx/len;
  const pt=(v,y,t)=>{const x=v[0]+nx*t,z=v[1]+nz*t;return [x,height(x,z)+(y-height(...v))+lift,z]};
  const p=pt(a,ra,off-w/2),q=pt(b,rb,off-w/2),r=pt(b,rb,off+w/2),s=pt(a,ra,off+w/2);
  for(const tri of [[p,r,q],[p,s,r]])triangle(mat,tri,tri.map(([x,y,z])=>[x/6,z/6]),tone);
 }
 // Faced embankment, walkway and landward verge share vertices along each shore sample.
 for(const line of data.promenade||[]){
  function section([x,z,nx,nz]){
   const level=Math.max(2.5,height(x,z)+.22);
   const at=(offset,y)=>[x+offset*nx,y,z+offset*nz];
   return [at(-12,-.45),at(-4.2,level-.65),at(-3.6,level),at(3.6,level),at(6.8,height(x+6.8*nx,z+6.8*nz)+.04)];
  }
  let prev=section(line[0]);
  for(let i=1;i<line.length;i++){
   const [x,z,nx,nz]=line[i],curr=section(line[i]),angle=Math.atan2(line[i][1]-line[i-1][1],line[i][0]-line[i-1][0]);
   bucket='shore'+Math.floor(x/600)+','+Math.floor(z/600);
   for(let band=0;band<4;band++){
    const mat=['stone','solid','paving','stone'][band],tone=[0xc4beab,0xc9c5b8,0xe2ddce,0xb9b8a0][band];
    for(const tri of [[prev[band],curr[band],curr[band+1]],[prev[band],curr[band+1],prev[band+1]]])
     triangle(mat,tri,tri.map(([px,py,pz])=>[px/3,pz/3]),tone);
   }
   const a=prev[2],b=curr[2],len=Math.hypot(b[0]-a[0],b[2]-a[2]);
   box(b[0],b[1],b[2],.18,1.05,.18,angle,0x8b9390);
   for(const lift of [.58,1.05]){
    const h=.065;
    const rail=[[a[0],a[1]+lift,a[2]],[a[0],a[1]+lift+h,a[2]],[b[0],b[1]+lift+h,b[2]],[b[0],b[1]+lift,b[2]]];
    triangle('solid',[rail[0],rail[1],rail[2]],zeroUV,0xb2b9b5);triangle('solid',[rail[0],rail[2],rail[3]],zeroUV,0xb2b9b5);
   }
   if(i%3===1&&len>2)data.trees.push([x+nx*4.75,z+nz*4.75,5.5+(i%7)*.32]);
   if(i%6===2)box(x+nx*2.7,b[1]+.24,z+nz*2.7,2.0,.22,.58,angle,0x877255);
   prev=curr;
  }
 }
 const roadRandom=rand(61);
 for(const [cat,kind,path] of data.roads){
  const w=widths[cat],bridge=kind==='bridge';
  let travel=0;
  for(let i=1;i<path.length;i++){
   const start=path[i-1],end=path[i],dx=end[0]-start[0],dz=end[1]-start[1],dist=Math.hypot(dx,dz);
   const parts=Math.ceil(dist/9);if(!parts)continue;
   bucket='road'+Math.floor(start[0]/850)+','+Math.floor(start[1]/850);
   const roadY=(point)=>bridge?Math.max(height(...point)+.4,8.3):height(...point)+.39;
   if(w>=6&&dist>4){
    const spacing=w>=11?36:46,angle=Math.atan2(dz,dx);
    for(let at=spacing-travel%spacing;at<dist;at+=spacing){
     const side=Math.floor((travel+at)/spacing)%2?1:-1;
     const x=start[0]+dx*at/dist,z=start[1]+dz*at/dist;
     const ox=-dz/dist*side,oz=dx/dist*side,px=x+ox*(w*.5+.55),pz=z+oz*(w*.5+.55);
     const y=roadY([px,pz]),h=w>=11?7.4:5.7;
     box(px,y,pz,.18,h,.18,angle,0x626c70);box(px-ox*.65,y+h-.2,pz-oz*.65,.18,.14,1.45,angle,0x737b7e);
     litBox(px-ox*1.37,y+h-.26,pz-oz*1.37,.58,.13,.96,angle,0xffe1b1);
     streetLights.push([px-ox*1.37,y+h-.25,pz-oz*1.37]);
    }
   }
   for(let j=0;j<parts;j++){
    const at=f=>[start[0]+dx*f,start[1]+dz*f],a=at(j/parts),b=at((j+1)/parts),ra=roadY(a),rb=roadY(b);
    for(const side of [-1,1])strip(a,b,ra,rb,1.25,0,0xdbd6c7,side*(w/2+.61),'paving');strip(a,b,ra,rb,w,.07,0x92989a,0,cat==='path'?'paving':'asphalt');
    if(w>=9){
     for(const off of [-.14,.14])strip(a,b,ra,rb,.10,.11,0xc4ae77,off);
     for(const side of [-1,1]){
      strip(a,b,ra,rb,.12,.12,0xcdd0c3,side*(w*.5-.36));
      if(w>=12&&j%2===0)strip(a,b,ra,rb,.14,.12,0xd8d8c8,side*w*.26);
     }
    }
    if(bridge)for(const side of [-1,1])strip(a,b,ra,rb,.35,1,0xd6d5c9,side*(w/2+.9));
    if(w>=6&&roadRandom()<.082&&Math.abs(a[0])<1650&&Math.abs(a[1])<1650){
     const angle=Math.atan2(dz,dx),side=roadRandom()<.5?-1:1,u=a[0]-Math.sin(angle)*side*w*.25,v=a[1]+Math.cos(angle)*side*w*.25,c=[0xc4c8c6,0x384d59,0x8f4d46,0x7e8e9b,0xe0dcd0][Math.floor(roadRandom()*5)];
     const dir=side>0?1:-1;
     const carAt=(l,y,w)=>[u+Math.cos(angle)*dir*l-Math.sin(angle)*w,ra+y,v+Math.sin(angle)*dir*l+Math.cos(angle)*w];
     box(u,ra+.30,v,4.2,.61,1.72,angle,c);
     const profile=[[-1.62,.92],[-.99,1.42],[.50,1.45],[1.25,.92]];
     for(let k=1;k<profile.length;k++){
      const [l,y]=profile[k-1],[ll,yy]=profile[k],w=y>1?.68:.79,ww=yy>1?.68:.79;
      const p=carAt(l,y,-w),q=carAt(l,y,w),r=carAt(ll,yy,ww),s=carAt(ll,yy,-ww);
      const tint=k===2?c:0x405766;
      triangle('solid',[p,q,r],zeroUV,tint);triangle('solid',[p,r,s],zeroUV,tint);
      for(const sign of [-1,1]){
       const b1=carAt(l,.92,sign*.79),b2=carAt(ll,.92,sign*.79);
       const t1=carAt(l,y,sign*w),t2=carAt(ll,yy,sign*ww);
       triangle('solid',[b1,t1,t2],zeroUV,0x455860);triangle('solid',[b1,t2,b2],zeroUV,0x455860);
      }
     }
     for(const l of [-1.27,1.25])for(const w of [-.83,.83]){
      const [px,py,pz]=carAt(l,.15,w);box(px,py,pz,.65,.49,.15,angle,0x424644);
     }
     for(const offset of [-.59,.59]){
      const x=u+Math.cos(angle)*dir*1.97-Math.sin(angle)*offset,z=v+Math.sin(angle)*dir*1.97+Math.cos(angle)*offset;
      litBox(x,ra+.56,z,.09,.19,.34,angle,0xffedcf);carLamps.push([x,ra+.65,z]);
     }
    }
   }
   travel+=dist;
  }
 }
 for(const b of buffers.values()){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
  geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,materials[b.mat]);mesh.castShadow=true;mesh.receiveShadow=true;b.parent.add(mesh);
  if(b.assetId>=0){mesh.userData.assetIndex=b.assetId;if(!assetMeshes.has(b.assetId))assetMeshes.set(b.assetId,[]);assetMeshes.get(b.assetId).push(mesh)}
 }
 buffers.clear();
 // Ripples are resolved in world metres. Distant water is blended into atmospheric haze.
 const mirrorTarget=new T.WebGLRenderTarget(448,256,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 const mirrorEye=new T.PerspectiveCamera(),mirrorVP=new T.Matrix4(),river=new T.Group();scene.add(river);
 const waterMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{mirror:{value:mirrorTarget.texture},mirrorVP:{value:mirrorVP},night:duskMix,waterPhoto:{value:satTexture},haze:{value:scene.fog.color}},
 vertexShader:`uniform mat4 mirrorVP;varying vec3 wp;varying vec4 screenRay;
 void main(){wp=position;screenRay=mirrorVP*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D mirror,waterPhoto;uniform float night;uniform vec3 haze;varying vec3 wp;varying vec4 screenRay;
 void main(){vec3 view=normalize(cameraPosition-wp);float d=length(cameraPosition-wp);
 vec2 x=wp.xz;float nearW=1.-smoothstep(120.,1350.,d);
 float streak=sin(x.y*.045+x.x*.023+2.*sin(x.x*.012-x.y*.017));
 float gust=.65+.30*streak+.16*sin(x.y*.12+x.x*.061);
 vec2 wave=vec2(sin(x.y*.61+x.x*.23+sin(x.x*.15)*1.5)+.46*sin(x.y*1.07-x.x*.31),sin(x.x*.31+x.y*.84)+.48*sin(x.y*.45-x.x*.21))*gust;
 vec2 uv=screenRay.xy/screenRay.w*.5+.5+wave*vec2(.0023,.0038)*(.32+.68*nearW);
 vec3 reflected=texture2D(mirror,clamp(uv,.002,.998)).rgb;
 vec3 local=texture2D(waterPhoto,vec2(.5+x.x/8800.,.5-x.y/8800.)).rgb;
 vec3 deep=mix(vec3(.062,.126,.102),clamp(local*1.7,vec3(.025,.06,.048),vec3(.16,.23,.18)),.47);
 deep*=1.+.045*streak;deep=mix(deep,vec3(.022,.043,.047),night);
 float fres=.09+.38*pow(1.-abs(view.y),3.);
 vec3 c=mix(deep,reflected*vec3(.72,.84,.78),fres);
 float glint=smoothstep(.77,1.12,wave.x+.25*wave.y);
 c+=vec3(.016,.019,.015)*glint*nearW*(1.-night*.68);
 float air=d*mix(.00033,.00037,night);
 c=mix(haze,c,exp(-air*air));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 function updateWaterReflection(){
  const flight=new T.Vector3();eye.getWorldDirection(flight);mirrorEye.position.copy(eye.position);mirrorEye.position.y=.3-eye.position.y;
  flight.y*=-1;mirrorEye.up.copy(eye.up);mirrorEye.up.y*=-1;mirrorEye.lookAt(flight.add(mirrorEye.position));
  mirrorEye.projectionMatrix.copy(eye.projectionMatrix);mirrorEye.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
  mirrorEye.updateMatrixWorld();mirrorVP.multiplyMatrices(mirrorEye.projectionMatrix,mirrorEye.matrixWorldInverse);
  river.visible=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(mirrorTarget);
  renderer.render(scene,mirrorEye);renderer.setRenderTarget(null);river.visible=true;renderer.shadowMap.autoUpdate=true;
 }
 for(const rings of data.water){
  const poly=rings.map(r=>r.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)));
  const flat=poly.flat(),tris=T.ShapeUtils.triangulateShape(poly[0],poly.slice(1)),pos=[];
  for(const tr of tris)for(const j of tr)pos.push(flat[j].x,.15,flat[j].y);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));river.add(new T.Mesh(geo,waterMat));
 }
 // Eight views baked from a scanned tree. Blend side and crown views for low and overhead cameras.
 const treeTexture=loadTexture(cityMaps.canopy);
 const treeGeo=new T.InstancedBufferGeometry();
 treeGeo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],3));treeGeo.setIndex([0,1,2,2,1,3]);
 const treeProps=[];
 for(const [x,z,r] of data.trees.concat(data.courtyardTrees||[]))treeProps.push(x,height(x,z)-.12,z,r);
 treeGeo.setAttribute('instanceTree',new T.InstancedBufferAttribute(new Float32Array(treeProps),4));treeGeo.instanceCount=treeProps.length/4;
 const treeMat=new T.ShaderMaterial({uniforms:{leafMap:{value:treeTexture},night:duskMix,haze:{value:scene.fog.color}},
 vertexShader:`attribute vec4 instanceTree;varying vec2 uvTree;varying vec4 variant;
 void main(){
   vec3 mid=instanceTree.xyz+vec3(0.,instanceTree.w*.62,0.);
   vec3 toward=normalize(cameraPosition-mid);
   float seed=fract(sin(dot(instanceTree.xz,vec2(.726,1.387)))*3175.61);
   float col=mod(floor(atan(toward.x,toward.z)*.63662+seed*4.+4.5),4.);
   vec4 mv=viewMatrix*vec4(mid,1.);
   uvTree=position.xy+.5;
   variant=vec4(col,smoothstep(.23,.86,abs(toward.y)),seed,-mv.z);
   mv.xy+=position.xy*instanceTree.w*vec2(1.45+seed*.19,1.43);
   gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`uniform float night;uniform vec3 haze;uniform sampler2D leafMap;varying vec2 uvTree;varying vec4 variant;
 void main(){
   vec2 uv=vec2((variant.x+clamp(uvTree.x,.002,.998))*.25,clamp(uvTree.y,.002,.998)*.5);
   vec4 sideView=texture2D(leafMap,uv+vec2(0.,.5)),topView=texture2D(leafMap,uv);
   float alpha=mix(sideView.a,topView.a,variant.y);
   if(alpha<.27)discard;
   vec3 leaves=mix(sideView.rgb*sideView.a,topView.rgb*topView.a,variant.y)/max(alpha,.01);
   leaves*=mix(vec3(1.03,1.36,1.12),vec3(1.48,1.53,1.15),variant.z)*mix(vec3(1.),vec3(.23,.28,.38),night);
   float fog=1.-exp(-pow(variant.w*mix(.00033,.00037,night),2.));
   gl_FragColor=vec4(mix(leaves,haze,fog),1.);
   #include <colorspace_fragment>
 }`});
 const trees=new T.Mesh(treeGeo,treeMat);trees.frustumCulled=false;scene.add(trees);
 const trims=[];
 for(const a of assets){
  const b=a.building,outline=scaled(b,1.085);
  const pts=outline.map(([x,z])=>new T.Vector3(x,b.alt+.67,z));
  const ring=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x37d5cb,transparent:true,opacity:.82}));
  trims.push(ring);scene.add(ring);
 }
 const glowTexture=canvasTexture(128,128,g=>{
  const rad=g.createRadialGradient(64,64,0,64,64,62);
  [[0,'rgba(255,255,255,1)'],[.075,'rgba(255,255,255,.92)'],[.18,'rgba(255,225,172,.30)'],[.47,'rgba(255,207,137,.085)'],[1,'rgba(255,200,130,0)']].forEach(([x,c])=>rad.addColorStop(x,c));g.fillStyle=rad;g.fillRect(0,0,128,128);
 });
 const lamps=new T.Group();scene.add(lamps);
 for(const [positions,size] of [[streetLights,5.4],[carLamps,2.8]]){
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions.flat(),3));
  const points=new T.Points(geometry,new T.PointsMaterial({size,map:glowTexture,color:0xffddb1,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  lamps.add(points);
 }
 const pools=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glowTexture,transparent:true,opacity:.37,depthWrite:false,blending:T.AdditiveBlending,color:0xffcfa2}),streetLights.length);
 const placement=new T.Object3D();placement.rotation.x=-Math.PI/2;placement.scale.set(12,15,1);
 streetLights.forEach(([x,y,z],i)=>{placement.position.set(x,height(x,z)+.75,z);placement.updateMatrix();pools.setMatrixAt(i,placement.matrix)});
 lamps.add(pools);
 const floorBand=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0xffc46f,transparent:true,opacity:.37,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 const floorEdge=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffdc8a,transparent:true,opacity:.97}));
 floorBand.visible=floorEdge.visible=false;scene.add(floorBand,floorEdge);
 let currentBand='';
 function updateFloor(){
  const b=selected?.building,f=recordTab==='overview'&&recordFloor&&b?.floorBands[recordFloor-1];
  const key=f?selected.id+'/'+recordFloor:'';
  if(key===currentBand)return;currentBand=key;floorBand.visible=floorEdge.visible=!!f;if(!f)return;
  const xyz=[],line=[],coords=f.poly.map(([x,z])=>[b.x+(x-b.x)*1.025,b.y+(z-b.y)*1.025]);
  for(let i=0;i<coords.length;i++){
   const [x,z]=coords[i],[xx,zz]=coords[(i+1)%coords.length];
   const lo=[x,f.low+.12,z],hi=[x,f.high-.15,z],lo2=[xx,f.low+.12,zz],hi2=[xx,f.high-.15,zz];
   xyz.push(...lo,...hi,...hi2,...lo,...hi2,...lo2);line.push(...hi,...hi2,...lo,...lo2,...lo,...hi);
  }
  for(const [mesh,points] of [[floorBand,xyz],[floorEdge,line]]){mesh.geometry.dispose();mesh.geometry=new T.BufferGeometry();mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))}
 }
 let lastMood=null;
 function lighting(){
  if(lastMood===twilight)return;lastMood=twilight;duskMix.value=twilight?1:0;
  lamps.visible=twilight;ambient.color.setHex(twilight?0xa9c9ff:0xdce8f4);ambient.groundColor.setHex(twilight?0x696981:0x928e82);
  ambient.intensity=twilight?.74:1.30;sun.intensity=twilight?.88:2.36;sun.color.setHex(twilight?0xffbd87:0xffefdd);
  scene.fog.color.setHex(twilight?0x727f95:0xc3d1d3);scene.fog.density=twilight?.00037:.00033;
  sky.material.map=twilight?eveningSky:daySky;sky.material.color.setHex(twilight?0xb1bfd8:0xf7f9f7);
  sky.rotation.y=twilight?2.35:1.85;materials.lamp.color.setHex(twilight?0xffffff:0xc1b6a3);
 }
 let vw=0,vh=0,pixelRatio=0;
 let probeState='';
 function updateGlassReflection(){
  if(!texturesReady)return;
  const state=[twilight,city.visible,imagery].join(',');
  if(state===probeState)return;
  const b=assets[0].building;
  glassProbe.position.set(b.x,b.alt+b.h*.48,b.y);
  const hidden=[featured,river,floorBand,floorEdge,...trims],visibility=hidden.map(o=>o.visible);
  const skyPosition=sky.position.clone(),autoShadow=renderer.shadowMap.autoUpdate;
  hidden.forEach(o=>o.visible=false);sky.position.copy(glassProbe.position);renderer.shadowMap.autoUpdate=false;
  try{glassProbe.update(renderer,scene);probeState=state;probeReady.value=1}
  finally{hidden.forEach((o,i)=>o.visible=visibility[i]);sky.position.copy(skyPosition);renderer.shadowMap.autoUpdate=autoShadow}
 }
 function update(){
  const w=W,h=H;
  const ratio=Math.min(dpr,1.5);
  if(w!==vw||h!==vh||ratio!==pixelRatio){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);vw=w;vh=h;pixelRatio=ratio}
  eye.aspect=w/h;
  const focal=h/(2*Math.tan(T.MathUtils.degToRad(eye.fov/2))),distance=focal/camera.s;
  const pivot=height(camera.x,camera.y)+(camera.lift||0),pitch=camera.pitch;
  const reach=distance*Math.sin(pitch);
  eye.position.set(camera.x+Math.sin(camera.a)*reach,pivot+distance*Math.cos(pitch),camera.y+Math.cos(camera.a)*reach);
  eye.up.set(-Math.sin(camera.a)*Math.cos(pitch),Math.sin(pitch),-Math.cos(camera.a)*Math.cos(pitch));
  eye.lookAt(camera.x,pivot,camera.y);
  eye.setViewOffset(w,h,(.5-(camera.anchorX??.5))*w,(.5-(camera.anchorY??.5))*h,w,h);
  eye.updateMatrixWorld(true);sky.position.copy(eye.position);
  sun.position.set(camera.x+250,pivot+(twilight?145:315),camera.y-300);sun.target.position.set(camera.x,pivot,camera.y);
 }
 function toScreen(x,z,y){vector.set(x,height(x,z)+y,z).project(eye);return vector.z< -1||vector.z>1?[-1e5,-1e5]:[(vector.x+1)*W/2,(1-vector.y)*H/2]}
 function fromScreen(x,y){
  ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},eye);
  const o=ray.ray.origin,d=ray.ray.direction;
  if(d.y>-.035)return [camera.x,camera.y];
  let elevation=height(camera.x,camera.y);
  let a=camera.x,b=camera.y;
  for(let i=0;i<3;i++){const s=clamp((elevation-o.y)/d.y,0,5000);a=o.x+d.x*s;b=o.z+d.z*s;elevation=height(a,b)}
  return [a,b];
 }
 function pick(x,y){
  ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},eye);
  const targets=choices.flatMap(a=>assetMeshes.get(a.i)||[]);
  const closest=ray.intersectObjects(targets,false)[0];
  if(!closest)return null;
  if(city.visible){
   ray.far=closest.distance-.15;const blocked=ray.intersectObjects(city.children,false).length>0;ray.far=Infinity;
   if(blocked)return null;
  }
  return assets[closest.object.userData.assetIndex];
 }
 return {height,toScreen,fromScreen,pick,update,eye,renderer,render(){
  update();land.material.map=imagery?satTexture:baseTexture;blocksOn.value=imagery?0:1;
  city.visible=$('showBuildings').checked;
  for(const a of assets)trims[a.i].visible=choices.includes(a);
  lighting();updateFloor();updateGlassReflection();updateWaterReflection();renderer.render(scene,eye);
 }};
}
