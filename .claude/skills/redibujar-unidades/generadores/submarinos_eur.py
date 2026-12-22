# Submarinos de la rama europea, en superficie: casco redondo medio hundido, vela y timones.
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/portaviones.py").read_text(encoding="utf8").split("# ---------- Kiev")[0],globals())
#--piezas--
def fuso(t,P,c,n=12):
    """Casco de sección redonda. P=[(x, radio)] de popa a proa; asoma .72 del radio. Espuma incluida."""
    an=lambda x,r:[(x,r*math.cos(math.pi*i/n),r*.72*math.sin(math.pi*i/n)) for i in range(n+1)]
    t.agua=[t.w((x,r,0)) for x,r in P]+[t.w((x,-r,0)) for x,r in P[::-1]]; L=P[-1][0]
    if t.auto and not hasattr(t,"op"):
        t.plana([(2,-1.2,0),(-7,-2.4,0),(-13,-1,0),(-9,0,0),(-14,1.4,0),(-7,2.6,0),(2,1.4,0)],"#dcebf5",.45)
        t.plana([(x+(1.6 if x>L*.9 else 0),r+1+2*(x/L)**4,0) for x,r in P]+[(x+(1.6 if x>L*.9 else 0),-r-.8-1.6*(x/L)**4,0) for x,r in P[::-1]],"#f2f8fb",.85)
    for (a,r),(b,s) in list(zip(P,P[1:]))[::-1]:
        A,B=an(a,r),an(b,s)
        for i in range(n-1,-1,-1):
            F=[A[i],A[i+1],B[i+1],B[i]]; q=[t.w(v) for v in F]; nn=cr(sb(q[1],q[0]),sb(q[3],q[0])); m=math.pi*(i+.5)/n
            if nn[1]*math.cos(m)+nn[2]*math.sin(m)<0: nn=tuple(-v for v in nn)
            if dt(nn,t.V)>0 or hasattr(t,"op"): t.cara(F,c,0,f=.6+.62*max(0,dt(n3(nn),LUZ)),plano=True)
    t.lin([(x,0,r*.72+.06) for x,r in P[2:-2]],c="#ffffff",o=.16,w=1.2)
def planta(x0,x1,h,z): d=x1-x0; return [(x0,-h*.25,z),(x0+d*.35,-h,z),(x0+d*.78,-h*.9,z),(x1-d*.05,-h*.4,z),(x1-d*.05,h*.4,z),(x0+d*.78,h*.9,z),(x0+d*.35,h,z),(x0,h*.25,z)]
def aleta(t,x0,x1,y0,y1,z,c,e=.45,fl=1.1): t.prisma([(x0,y0,z),(x1,y0,z),(x1-fl,y1,z),(x0+fl*.4,y1,z)],[(x0,y0,z+e),(x1,y0,z+e),(x1-fl,y1,z+e),(x0+fl*.4,y1,z+e)],c)
def palos(t,L,z):
    for x,y,h,w,c in L: t.vara((x,y,z),(x,y,z+h),w,c)
def quilla(t,x0,x1,z0,z1,c,dx0=.6,dx1=1.6): t.caja(x0,x1,-.32,.32,z0,z1,c,dx0=dx0,dx1=dx1)
def tapa(t,x,y,z,r,c="#14181a"): t.disco((x,y,z),r,c,.4,n=14,eje="z")
CUERPO=lambda L,r:[(0,.25),(L*.05,r*.36),(L*.12,r*.66),(L*.22,r*.9),(L*.34,r),(L*.8,r),(L*.88,r*.93),(L*.94,r*.76),(L*.98,r*.46),(L,.3)]
def sombraS(L,r): return [(-1,0),(L*.2,r+2.4),(L*.85,r+2.6),(L,1.5),(L,-1),(0,-1)]

# ---------- Rubis ----------
t=mar(2.95,"rub","#101417"); C="#363d42"; L,r=73.6,3.8; fuso(t,CUERPO(L,r),C); z=r*.72
t.plana([(16,-1.7,z*.93),(60,-1.8,z*.93),(63,0,z),(60,1.8,z*.93),(16,1.7,z*.93)],"#6b757b",.5)   # cubierta plana
for x in (61,55,30,22): tapa(t,x,0,z+.12,.7)
aleta(t,47.4,51,-.8,-5,z+3.6,C); 
t.prisma(planta(42.5,53,1.25,z-.7),planta(43.4,52.4,1.0,z+6.6),C); t.lin([(43.8,1.12,z+1),(52,1.0,z+1)],o=.5,w=.8); t.plana([(51.6,-.8,z+5.2),(52.6,-.3,z+5.2),(52.6,.3,z+5.2),(51.6,.8,z+5.2)],"#9fb4bd",.8)
palos(t,((49.6,0,4.4,1.7,"#2b3136"),(47.8,.2,6,1.3,"#6f7a80"),(46,0,3.2,2,"#2b3136")),z+6.6)
aleta(t,47.4,51,.8,5,z+3.6,C)
aleta(t,3,6.6,-.6,-4.4,.5,C); quilla(t,2.2,6.4,.6,5,C); aleta(t,3,6.6,.6,4.4,.5,C)
guarda("v-eur-1-submarino.svg",t.svg("""Rubis (T1 europeo, submarino). Cámara naval, 2,95 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: corto y grueso; vela alta y RECTANGULAR muy a proa con los TIMONES EN LA VELA; cubierta plana
     más clara y timón de popa en cruz.""",sombraS(L,r)))

# ---------- Riachuelo (Scorpène) ----------
t=mar(3.0,"ria","#14110f"); C="#443a33"; L,r=71.6,3.3; fuso(t,[(0,.25),(3,1),(9,2),(18,2.9),(26,r),(60,r),(65,3),(69,2.3),(71,1.4),(71.6,.4)],C); z=r*.72
t.plana([(12,-1.1,z*.86),(24,-1.6,z*.95),(62,-1.7,z*.95),(66,0,z*.95),(62,1.7,z*.95),(24,1.6,z*.95),(12,1.1,z*.86)],"#6b5e52",.5)
for x in (62,56,29,20): tapa(t,x,0,z+.1,.65)
t.disco((33.4,.9,z+.12),.6,"#e8a53a",.4,n=12,eje="z"); t.lin([(58,.9,z),(60,.9,z)],[(25,.8,z),(27,.8,z)],c="#c8452f",o=1,w=1.4)
aleta(t,45.2,48,-.7,-4.4,z+2.7,C)
t.prisma(planta(36.6,49,1.15,z-.6),planta(38.2,47.4,.85,z+6.2),C); numero(t,"40",lambda u,v:(u,1.1-(v-z)*.03,v),40.6,z+3.6,1.5,"#d2432f",1.2)
palos(t,((45.8,0,2,1.3,"#8b8074"),(43.8,.3,5.6,2,"#2a2623"),(42.2,-.2,6.4,1.9,"#2a2623"),(40.6,.2,6,2.2,"#2a2623"),(39.4,0,3.6,1.4,"#8b8074")),z+6.2)
aleta(t,45.2,48,.7,4.4,z+2.7,C)
aleta(t,2,5.2,-.5,-3.6,.4,C); quilla(t,1.6,4.6,.5,4.6,C,.3,.8); aleta(t,2,5.2,.5,3.6,.4,C)
guarda("v-eur-2-submarino.svg",t.svg("""Riachuelo, el Scorpène de la Marina de Brasil (T2 europeo, submarino). Cámara naval, 3 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: el más DELGADO; casco PARDO oscuro, como en las fotos; vela en medio, inclinada por detrás, con
     CUATRO PALOS fuera, los timones a media vela y el "40" rojo.""",sombraS(L,r)))

# ---------- Suffren ----------
t=mar(2.25,"suf","#0c1116"); C="#2b3641"; L,r=99.5,4.4; fuso(t,CUERPO(L,r),C); z=r*.72
for x in (12,20,28,36,44,52,76,84): t.lin([(x,r*.93*math.cos(a),r*.93*.74*math.sin(a)) for a in (math.radians(g) for g in range(15,125,12))],c="#0c1116",o=.35,w=.7)   # losetas
for x in (86,80,42): tapa(t,x,0,z+.12,.8)
aleta(t,87,90,-2.4,-6.6,1.7,C)
t.prisma(planta(27,38,1.5,z-.6),planta(28.4,36.4,1.2,z+2.6),"#3a4753")   # hangar de buceadores, detrás de la vela
t.prisma(planta(54,69,1.55,z-.8),planta(56.6,66.4,1.05,z+8),C); t.lin([(56.4,1.35,z+.6),(67,1.2,z+.6)],o=.5,w=.8); t.plana([(65,-.8,z+6.9),(66.5,-.3,z+6.9),(66.5,.3,z+6.9),(65,.8,z+6.9)],"#9fb4bd",.8)
palos(t,((63,0,3.8,1.6,"#6f7c86"),(60.6,0,5.4,1.3,"#6f7c86")),z+8)
aleta(t,87,90,2.4,6.6,1.7,C)
for s in (-1,1): t.prisma([(3,s*.5,.8),(8,s*.5,.8),(8,s*1.1,.8),(3,s*1.1,.8)],[(2.6,s*4.4,5.2),(5.2,s*4.4,5.2),(5.2,s*4.9,5.2),(2.6,s*4.9,5.2)],C)   # timones en X
guarda("v-eur-3-submarino.svg",t.svg("""Suffren, clase Barracuda (T3 europeo, submarino). Cámara naval, 2,25 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: el mayor y el más liso, negro AZULADO; vela alta y LIMPIA, sin timones, que van a proa; TIMONES
     DE POPA EN X abiertos como una V y el hangar de buceadores tras la vela.""",sombraS(L,r)))
