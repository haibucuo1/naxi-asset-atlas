import base64
import json
import re
import zipfile
from pathlib import Path

src=Path(__file__).parent
dest=src.parent/"dist"/"纳溪资产一张图.html"
dest.parent.mkdir(exist_ok=True)
geo=json.loads((src/"geo.json").read_text(encoding="utf-8"))
names={"云溪大桥","人民大桥","护国北路","春江路一段","金安路","云溪东路一段","外滩路","友谊路","人民东路","永宁路一段","金园路","李子林路","西林街","百梯路","丙灵路","建设街","龙人路","金康路","云溪西路二段","芳草路"}
places=[row[:3] for row in geo["labels"] if row[0] in names]
html=(src/"page.html").read_text(encoding="utf-8")
html=html.replace("__BUILDINGS__",json.dumps(geo["buildings"],separators=(",",":")))
html=html.replace("__PLACES__",json.dumps(places,ensure_ascii=False,separators=(",",":")))
html=html.replace("__TERRAIN__",base64.b64encode((src/"ground.jpg").read_bytes()).decode("ascii"))
html=html.replace("__SATELLITE__",base64.b64encode((src/"satellite.jpg").read_bytes()).decode("ascii"))
html=html.replace("地图与示例档案均已内置，可离线使用。","卫星底图使用经处理的 Copernicus Sentinel-2 影像（2025-03-26，原始地面分辨率 10 米，外围山地采用 40 米采样），由 Earth Search / Sentinel COGs 提供。地图与示例档案均已内置，可离线使用。")
html=html.replace("__APPLICATION__",(src/"app.js").read_text(encoding="utf-8"))
html=html.replace("__CITY_GROUND__",base64.b64encode((src/"city-ground.jpg").read_bytes()).decode("ascii"))
mapfiles={"sky":"daylight.jpg","reflections":"reflections.jpg","asphalt":"asphalt_04.jpg","paving":"concrete_pavement.jpg","tiles":"roof_07.jpg","masonry":"Facade018A-Color.jpg","ribbons":"Facade019A-Color.jpg","pilasters":"Facade020A-Color.jpg","curtain":"Facade006-Color.jpg","glassMask":"Facade006-Metalness.jpg"}
mapfiles.update(blocks="city-blocks.jpg",dusk="evening.jpg",room="interior.jpg",brickWindows="Facade018A-Metalness.jpg",bandWindows="Facade019A-Metalness.jpg",stoneWindows="Facade020A-Metalness.jpg")
mapfiles.update(canopy="canopy.webp",weathering="roof-weathering.jpg",stone="river-stone.jpg",region="regional-satellite.jpg")
html=html.replace("__CITY_MAPS__",json.dumps({k:"data:image/"+("webp" if f.endswith(".webp") else "jpeg")+";base64,"+base64.b64encode((src/f).read_bytes()).decode("ascii") for k,f in mapfiles.items()}))
media=[f"camera-{n}.{ext}" for n in range(1,4) for ext in ("mp4","jpg")]
media += [f"event-{n}.jpg" for n in range(1,5)]
media += [f"lounge-{face}.jpg" for face in ("front","right","back","left","up","down","poster")]
def inline_medium(file):
    mime="video/mp4" if file.endswith(".mp4") else "image/jpeg"
    return "data:"+mime+";base64,"+base64.b64encode((src/file).read_bytes()).decode("ascii")
html=html.replace("__MEDIA_FILES__",json.dumps({file:inline_medium(file) for file in media}))
html=html.replace("地图与示例档案均已内置，可离线使用。","环境光照、反射与路面材质来自 Poly Haven，建筑立面材质来自 ambientCG（均为 CC0）。天空使用实拍素材，滨江商务中心的玻璃随视角反射周边三维场景。地图与示例档案均已内置，可离线使用。")
insights="\n".join((src/f).read_text("utf-8") for f in ("insights.js","operations.js"))
html=html.replace("__INSIGHTS__",insights)
for token,file in {"__INSIGHT_STYLE__":"insights.css","__THREE_LICENSE__":"three-license.txt","__THREE__":"three-160.min.js","__CITY_DATA__":"scene-props.json","__DOSSIER__":"dossier.js","__CITY_ENGINE__":"city3d.js","__CITY_STYLE__":"city.css","__MEDIA_VIEWER__":"media.js","__MEDIA_STYLE__":"media.css"}.items():
    content=(src/file).read_text(encoding="utf-8")
    if token=="__CITY_DATA__":
        data=json.loads(content);data["hills"]=(src/"hills.txt").read_text("ascii")
        content=json.dumps(data,separators=(",",":"))
    html=html.replace(token,content)
html=html.replace("建筑高度与立面采用示意建模。","地形、水系、卫星影像及建筑轮廓对应纳溪地理位置。建筑高度、外立面、滨江步道、停车位、街道设施及种植布局采用演示建模。树冠源自 Poly Haven 的 Island Tree 01 扫描模型（Rob Tuytel、Rico Cilliers，CC0）；铺装和护岸使用该库的 Bitumen、Aerial Grass Rock 和 Ganges River Pebbles 摄影材质。")
html=html.replace("地图与示例档案均已内置，可离线使用。","地图与示例档案均已内置，可离线使用。</p><h3>摄像头与全景素材</h3><p>摄像头通道循环播放经过节选、转码的示例录像。安全事件截图截取自相同录像，事件和复核记录为模拟数据。原片 people-detection、car-detection、person-bicycle-car-detection 来自 <a href=\"https://github.com/intel-iot-devkit/sample-videos\" target=\"_blank\" rel=\"noopener\">Intel IoT DevKit Sample Videos</a>（<a href=\"https://creativecommons.org/licenses/by/4.0/\" target=\"_blank\" rel=\"noopener\">CC BY 4.0</a>）。</p><p>室内全景采用 Greg Zaal 拍摄的 <a href=\"https://polyhaven.com/a/lythwood_lounge\" target=\"_blank\" rel=\"noopener\">Lythwood Lounge</a>（Poly Haven，CC0），经色调调整和立方体投影处理。各资产共用样板场景。")
dest.write_text(html,encoding="utf-8")
print(dest,dest.stat().st_size)

# Ship a cacheable static site as well as the portable single-file preview.
package=dest.with_name("纳溪资产智图_静态网站.zip")
prefix=html.split('<script id="buildingsData"',1)[0]
css=re.search(r"<style>(.*?)</style>",prefix,re.S).group(1)
index=re.sub(r"<style>.*?</style>",'<link rel="stylesheet" href="./assets/atlas.css">',prefix,flags=re.S)
index+='\n'.join('<script src="./assets/'+f+'"></script>' for f in ['three.min.js','geography.js','atlas.js'])+'\n</body></html>'
datasets={"buildingsData":geo["buildings"],"placesData":places,"cityData":data}
images={"terrainUrl":"ground.jpg","satelliteUrl":"satellite.jpg","cityGroundUrl":"city-ground.jpg"}
runtime='\n'.join('const '+key+'="./assets/'+file+'";' for key,file in images.items())
runtime+='\nconst cityMaps='+json.dumps({k:'./assets/'+f for k,f in mapfiles.items()})+';\n'
runtime+='const mediaFiles='+json.dumps({f:'./assets/'+f for f in media})+';\n'
app=(src/'app.js').read_text('utf8').replace("JSON.parse($(id).textContent)","atlasStore[id]")
runtime+='\n'.join((src/f).read_text('utf8') for f in ('city3d.js','media.js','dossier.js'))+'\n'+app+'\n'+insights
with zipfile.ZipFile(package,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=8) as z:
    z.writestr('index.html',index)
    z.writestr('assets/atlas.css',css)
    z.writestr('assets/atlas.js',runtime)
    z.writestr('assets/geography.js','const atlasStore='+json.dumps(datasets,ensure_ascii=False,separators=(',',':'))+';')
    z.writestr('assets/three.min.js','/* '+(src/'three-license.txt').read_text('utf8')+' */\n'+(src/'three-160.min.js').read_text('utf8'))
    for file in set(images.values())|set(mapfiles.values())|set(media):z.write(src/file,'assets/'+file)
print(package,package.stat().st_size)
