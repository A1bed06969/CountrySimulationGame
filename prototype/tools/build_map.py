import json,math,csv
from shapely.geometry import shape,Polygon,MultiPolygon,box
from shapely.affinity import translate
g=json.load(open('land/japan.geojson'))
feats={f['properties']['id']:f for f in g['features']}
lat0=math.radians(37)
S=26.0
def proj_pt(lon,lat,LON0,LAT0): return ((lon-LON0)*math.cos(lat0)*S,(LAT0-lat)*S)
pref={}
for pid,f in feats.items():
    geom=shape(f['geometry'])
    polys=list(geom.geoms) if geom.geom_type=='MultiPolygon' else [geom]
    keep=[p for p in polys if p.area>0.012]
    if not keep: keep=[max(polys,key=lambda p:p.area)]
    # drop far islands for Tokyo
    if pid==13: keep=[p for p in keep if p.centroid.y>34.5 or p.area>0.05]
    if pid==1: keep=[p for p in keep if p.centroid.x<145.9 or p.centroid.y<43.2]
    if pid==46: keep=[p for p in keep if p.centroid.y>29.0]
    m=MultiPolygon([p for p in keep])
    if pid==47:
        from shapely.affinity import scale
        m=scale(m,xfact=1.35,yfact=1.35,origin='center')
        b=m.bounds;m=translate(m,xoff=122.3-b[0],yoff=29.2-b[1])
    pref[pid]=m.simplify(0.012,preserve_topology=True)
minx=min(m.bounds[0] for m in pref.values())-0.3;maxx=max(m.bounds[2] for m in pref.values())+0.3
miny=min(m.bounds[1] for m in pref.values())-0.3;maxy=max(m.bounds[3] for m in pref.values())+0.3
def path(m):
    out=[]
    for p in (m.geoms if m.geom_type=='MultiPolygon' else [m]):
        for ring in [p.exterior]+list(p.interiors):
            pts=[proj_pt(x,y,minx,maxy) for x,y in ring.coords]
            out.append('M'+'L'.join(f'{a:.1f},{b:.1f}' for a,b in pts[:-1])+'Z')
    return ''.join(out)
W=(maxx-minx)*math.cos(lat0)*S;H=(maxy-miny)*S
d={pid:path(m) for pid,m in pref.items()}
# Okinawa inset frame
ob=pref[47].bounds
fx0,fy0=proj_pt(ob[0]-0.35,ob[3]+0.35,minx,maxy);fx1,fy1=proj_pt(ob[2]+0.35,ob[1]-0.35,minx,maxy)
# centroids for labels (hit)
cent={pid:proj_pt(m.representative_point().x,m.representative_point().y,minx,maxy) for pid,m in pref.items()}
js='const MAP={w:%d,h:%d,frame:[%.1f,%.1f,%.1f,%.1f],paths:%s,cent:%s};'%(round(W),round(H),fx0,fy0,fx1-fx0,fy1-fy0,json.dumps({str(k):v for k,v in d.items()},ensure_ascii=False,separators=(',',':')),json.dumps({str(k):[round(v[0],1),round(v[1],1)] for k,v in cent.items()},separators=(',',':')))
open('map.js','w').write(js)
print(len(js),round(W),round(H),(fx0,fy0,fx1,fy1))
