"""The cutaway plan: the suite with its ceiling and front wall taken off, seen from above."""
import sys, json; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
import bedroom, bath
from bpy_extras.object_utils import world_to_camera_view
out,w,h,sa,ex=sys.argv[1:6]
s=bedroom.build('suite',False,cut=True); before=set(s.objects); bath.build(cut=True,fresh=False)
e=bpy.data.objects.new('bathroom',None); s.collection.objects.link(e); e.location=(6.8,-.2,0)
for o in [o for o in s.objects if o not in before and o is not e and o.parent is None]: o.parent=e
mesh('ground',[(-80,-80,-.17),(80,-80,-.17),(80,80,-.17),(-80,80,-.17)],[(0,1,2,3)],Mat('paper','#e4d8c3',.9).m)
sky(s,46,-155,.13,.5,4); cam=camera((11.8,-12.6,11.2),(5.5,1.5,.4),37); bpy.context.view_layer.update()
dots={k:[round(float(v.x),4),round(1-float(v.y),4)] for k,v in ((k,world_to_camera_view(s,cam,Vector(p))) for k,p in {'suite':(3.55,3.4,.7),'bath':(8.95,2.55,.6),'detail':(5.17,5.15,.9)}.items())}
json.dump(dots,open(out+'.json','w')); print('DOTS',dots)
shoot(out,int(w),int(h),int(sa),float(ex),5600,k=14.)
