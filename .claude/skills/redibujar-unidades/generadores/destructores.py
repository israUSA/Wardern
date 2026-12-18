US="#98a1a7"; USC="#5d666c"; RU="#788790"; RUC="#8d4f3c"; NG="#24282b"; BL="#e8ecec"
# Piezas comunes. Se pinta de proa a popa y de babor a estribor (la cámara mira desde popa-estribor).
def mastil(t,x,z0,z1,w,vergas,caida=0,c="#30373c",g=1.3):  # celosía: cuatro patas, riostras y vergas (altura 0-1, media manga)
    f=lambda sx,sy,q:(x+sx*w*(1-q*.8)+caida*q,sy*w*(1-q*.8),z0+(z1-z0)*q)
    P=[0,.25,.5,.75,1]
    t.lin(*[[f(a,b,0),f(a,b,1)] for a in (-1,1) for b in (-1,1)],c=c,o=1,w=g)
    t.lin(*[[f(-1,1,P[i]),f(1,1,P[i+1]),f(-1,1,P[i+1])] for i in range(4)],*[[f(-1,-1,P[i]),f(-1,1,P[i+1])] for i in range(4)],c=c,o=1,w=.8)
    for q,h in vergas: t.lin([(x+caida*q,-h,z0+(z1-z0)*q),(x+caida*q,h,z0+(z1-z0)*q)],c=c,o=1,w=g*1.1)
    t.lin([f(0,0,1),(x+caida*1.15,0,z1+(z1-z0)*.2)],c=c,o=1,w=.9)
def radar(t,x,z,h,a,c="#3a4147"): t.plana([(x-.8,-h,z),(x+.8,h,z),(x+.8,h,z+a),(x-.8,-h,z+a)],c,1,.5); t.lin([(x,-h,z+a/2),(x,h,z+a/2)],c="#9fa9ae",o=.8,w=.6)
def bola(t,x,y,z,r,c=BL): domo(t,x,y,[(z,r*.6),(z+r*.5,r*.95),(z+r,r),(z+r*1.5,r*.8),(z+r*1.9,r*.3)],c,n=14)
def chimenea(t,x0,x1,y0,y1,z0,z1,c,dx0=1,dx1=1,dy=.6):
    t.caja(x0,x1,y0,y1,z0,z1,c,dx0=dx0,dx1=dx1,dy=dy); t.caja(x0+dx0,x1-dx1,y0+dy,y1-dy,z1,z1+1.5,NG)
    n=3; t.lin(*[[(x0+dx0+(x1-x0-dx0-dx1)*(i+.5)/n,y0+dy,z1+1.55),(x0+dx0+(x1-x0-dx0-dx1)*(i+.5)/n,y1-dy,z1+1.55)] for i in range(n)],c="#6b7377",o=.9,w=.8)
def mk45(t,x,z,c,s=1): t.vara((x+2*s,0,z+2.4),(x+9*s,0,z+4),1.5,"#59626a"); t.caja(x-3*s,x+3*s,-2*s,2*s,z,z+3.8,c,dx0=.5,dx1=2,dy=.5)
def redonda(t,x,z,c,tubos=1,r=2.9,popa=False):  # torre rusa de cúpula
    q=-1 if popa else 1
    if not popa:
        for y in ((0,) if tubos==1 else (-.7,.7)): t.vara((x+2*q,y,z+2),(x+8.6*q,y,z+3.4),1.3,"#3d464c")
    domo(t,x,0,[(z,r),(z+1.6,r),(z+3,r*.75),(z+3.7,r*.3)],c,1.15,18)
    if popa:
        for y in (-.7,.7): t.vara((x-2.6,y,z+2),(x-8.4,y,z+3),1.3,"#3d464c")
def celdas(t,x0,x1,y,z,nx,ny,tapa="#7b858b",f="#333a3f"):
    t.plana([(x0,-y,z),(x1,-y,z),(x1,y,z),(x0,y,z)],f,1,.7); dx,dy=(x1-x0)/nx,2*y/ny
    for i in range(nx-1,-1,-1):
        for j in range(ny): a,b=x0+i*dx+dx*.14,-y+j*dy+dy*.14; t.plana([(a,b,z),(a+dx*.72,b,z),(a+dx*.72,b+dy*.72,z),(a,b+dy*.72,z)],tapa)
def heli(t,x,z,r,c="#f1f1e6",w=1.1): t.lin([(x+r*math.cos(a),r*.62*math.sin(a),z+.1) for a in (2*math.pi*i/24 for i in range(25))],c=c,o=.95,w=w)
def ojos(t,x0,x1,y,z,n,c="#1c2327",w=1.7): d=(x1-x0)/n; t.lin(*[[(x0+i*d+d*.15,y,z),(x0+i*d+d*.8,y,z)] for i in range(n)],c=c,o=1,w=w)
def puerta(t,x,y0,y1,z0,z1,c="#4d565c"): t.plana([(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1)],c,1,.7); t.lin(*[[(x-.05,y0,z0+(z1-z0)*q),(x-.05,y1,z0+(z1-z0)*q)] for q in (.33,.66)],o=.6,w=.6)
def lancha(t,x,y,z): t.prisma([(x,y-.9,z),(x+6,y-.9,z),(x+8,y,z),(x+6,y+.9,z),(x,y+.9,z)],[(x-.3,y-1.2,z+1.5),(x+6.2,y-1.2,z+1.5),(x+9,y,z+1.8),(x+6.2,y+1.2,z+1.5),(x-.3,y+1.2,z+1.5)],"#c9622d")
def sombra(D): return [(d[1]-1,d[3]+2.6) for d in D]+[(D[-1][1],0),(D[0][1],0)]

# ---------- Spruance ----------
t=mar(1.36,"spr"); C=US
D=[(0,2,7.2,6.6,6.2),(20,20,8.2,7.8,6.2),(34,34,8.4,8.2,6.4),(34,34,8.4,8.2,9.2),(70,70,8.4,8.4,9.2),(115,113,8.3,7.6,9.8),(138,133,7,5.2,10.8),(156,148,4,2.6,12),(171,161,.3,.2,13.6)]
p=casco(t,D,C,USC); numero(t,"963",p,138,5.4,5,w=1.7)
mk45(t,150,11.4,C); t.caja(137,142,-2.6,2.6,10.8,14.6,tono(C,1.05)); t.lin([(139.5,-2.6,14.7),(139.5,2.6,14.7)],[(137,0,14.7),(142,0,14.7)],[(137,0,10.8),(137,0,14.6)])
t.caja(98,134,-7.6,7.6,9.5,17,C,dx1=1); t.caja(118,132,-7,7,17,23,C,dx0=.6,dx1=1.6,dy=.6); ojos(t,120,130,6.75,20.8,6); t.caja(121,128,-3,3,23,26,C); bola(t,125,0,26,2.2)
mastil(t,115,17,44,2.6,[(.45,5),(.7,7),(.92,4)]); radar(t,115,33,4.5,3)
chimenea(t,100,110,-6.4,-.4,17,24,C); t.caja(99,106,1.5,6.5,17,20,tono(C,1.05))
lancha(t,88,6.2,9.4)
t.caja(52,92,-7.2,7.2,9.2,15.5,C,dx0=.5); mastil(t,85,15.5,39,2.6,[(.5,5),(.8,6)]); radar(t,85,30,5.5,2.4)
chimenea(t,66,76,.4,6.6,15.5,23,C); t.caja(62,74,-6,-1.5,15.5,19,tono(C,1.04)); bola(t,60,-4,15.5,2); ojos(t,56,90,7.25,12.6,9,w=1.2)
puerta(t,52.2,-5.5,.6,9.4,15); t.plana([(36,-7,9.3),(50,-7,9.3),(50,7,9.3),(36,7,9.3)],"#4f585e",1); heli(t,43,9.3,5.6)
t.caja(26,30,-2.4,2.4,6.4,9.8,tono(C,1.05)); t.lin([(26,0,6.4),(26,0,9.8)],[(26,-2.4,8.1),(26,2.4,8.1)]); mk45(t,12,6.2,C)
guarda("v-occ-1-destructor.svg",t.svg("""USS Spruance (T1 occidental, destructor). Cámara naval, 1,36 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: casco largo y despejado con DOS BLOQUES rectos separados, cada uno con su chimenea y su
     MÁSTIL DE CELOSÍA; popa un escalón más baja, un cañón en cada extremo y el "963". Sin celdas.""",sombra(D)))

# ---------- Arleigh Burke ----------
t=mar(1.48,"brk"); C=US
D=[(0,2,8.6,7.8,6),(20,20,9.6,9,6),(20,20,9.6,9,9),(50,50,10,9.8,9),(95,94,10,9.4,9.6),(118,114,8.8,7,10.8),(137,130,5.4,3.6,12.4),(154,143,.3,.2,14.8)]
p=casco(t,D,C,USC); numero(t,"51",p,127,6,5.4,w=1.9)
mk45(t,131,11.8,C); celdas(t,119,127,3.6,11,4,4)
oc=lambda x0,x1,h,q,z:[(x0+q,-h,z),(x1-q,-h,z),(x1,-h+q,z),(x1,h-q,z),(x1-q,h,z),(x0+q,h,z),(x0,h-q,z),(x0,-h+q,z)]
t.prisma(oc(84,117,9.8,6,9.6),oc(88,113.5,7.6,5,21),C)
def panel(A,B,c,r=.5):   # AEGIS: octógono claro sobre la chapa diagonal. A,B: arista de abajo y de arriba
    I=lambda u,v:tuple((A[0][i]*(1-u)+A[1][i]*u)*(1-v)+(B[0][i]*(1-u)+B[1][i]*u)*v for i in range(3))
    t.plana([I(.5+.36*math.cos(math.pi*(i+.5)/4),.66+.27*math.sin(math.pi*(i+.5)/4)) for i in range(8)],c,1,.9)
a,b=oc(84,117,9.85,6,9.6),oc(88,113.5,7.65,5,21)
panel((a[6],a[5]),(b[6],b[5]),"#d3dadd"); panel((a[4],a[3]),(b[4],b[3]),"#c3cbcf")
ojos(t,96,107,7.9,19.6,6); t.caja(95,111,-6,6,21,24.5,C,dx0=.6,dx1=1.6,dy=.6); bola(t,108,0,24.5,2); bola(t,103,4,24.5,1.6); bola(t,103,-4,24.5,1.6)
# mástil inclinado hacia popa
t.prisma([(99,-1.5,24.5),(102,-1.5,24.5),(102,1.5,24.5),(99,1.5,24.5)],[(91,-.6,43),(92.4,-.6,43),(92.4,.6,43),(91,.6,43)],"#7d878d")
for z,h,x in ((31,5,97.6),(35.5,7.5,95.6),(40,4.5,93.6)): t.lin([(x,-h,z),(x,h,z)],c="#30373c",o=1,w=1.7); t.lin([(x,h,z),(x,h,z+2.2)],[(x,-h,z),(x,-h,z+2.2)],c="#30373c",o=1,w=.9)
t.lin([(91.7,0,43),(91,0,49)],c="#30373c",o=1,w=1.1); t.lin([(90,-5,21),(95.5,0,34)],[(90,5,21),(95.5,0,34)],c="#30373c",o=1,w=1.1)
chimenea(t,75,87,-5,5,9.4,24,C,2.4,2.4,1.8); ojos(t,79,85,4,19.5,3,"#59636a",1.4); lancha(t,66,7.2,9.6)
t.caja(44,72,-8,8,9.2,15.5,C,dx0=1.5,dx1=1,dy=.8); chimenea(t,54,67,-4.8,4.8,15.5,25,C,2.4,2.4,1.5); ojos(t,57.5,64.5,3.9,21.5,3,"#59636a",1.4)
t.caja(46,51,-3,3,15.5,18.5,C); bola(t,48.5,0,18.5,2.1); ojos(t,48,70,7.7,12.8,7,w=1.2)
celdas(t,29,41,4.6,9.15,6,4); t.plana([(1,-7.6,6.1),(19,-8.6,6.1),(19,8.6,6.1),(1,7.6,6.1)],"#4f585e",1); heli(t,10.5,6.1,6.6); t.lin([(2,0,6.15),(18,0,6.15)],c="#f1f1e6",o=.9,w=.9)
guarda("v-occ-2-destructor.svg",t.svg("""USS Arleigh Burke (T2 occidental, destructor). Cámara naval, 1,48 px/m; manga y alto exagerados. Hecho con planos y fotos.
     Identidad: puente en OCTÓGONO inclinado con los paneles claros del radar AEGIS, mástil ECHADO
     HACIA ATRÁS, dos chimeneas gruesas de boca negra y celdas de misiles a proa y a popa. "51".""",sombra(D)))

# ---------- Zumwalt ----------
t=mar(1.27,"zum",alto=1.35); C="#a7afb3"
D=[(0,0,9.2,12,8.6),(50,50,9.6,12.4,8.6),(110,112,9.2,12,8.8),(140,146,6.6,8.6,9),(158,168,3.6,4.6,9.2),(172,186,.3,.2,9.4)]
p=casco(t,D,C,"#7d868b"); numero(t,"1000",p,134,3.4,4.4,"#3c444a",1.7)
for x in (135,119):   # cañones con carcasa facetada
    t.vara((x+5,0,12),(x+13,0,13),1.5,"#6d777d"); t.prisma([(x-4,-3.4,9),(x+5,-3.4,9),(x+9,0,9),(x+5,3.4,9),(x-4,3.4,9)],[(x-2,-1.6,13),(x+3,-1.6,13),(x+4.4,0,12.4),(x+3,1.6,13),(x-2,1.6,13)],C)
for y in (-7.2,5.2): t.plana([(116,y,9),(130,y,9),(130,y+1.6,9),(116,y+1.6,9)],"#59636a",1,.5); t.lin(*[[(118+i*2,y,9.05),(118+i*2,y+1.6,9.05)] for i in range(6)],o=.7,w=.6)
A=[(60,-8.8,8.8),(104,-8.8,8.8),(114,-3,8.8),(114,3,8.8),(104,8.8,8.8),(60,8.8,8.8)]; B=[(67,-4.4,31),(96,-4.4,31),(99,-2,31),(99,2,31),(96,4.4,31),(67,4.4,31)]
t.prisma(A,B,C)
g=lambda x,z:(x,8.85-(z-8.8)*.198,z)
def cuad(x,z,a,h,c): t.plana([g(x,z),g(x+a,z),g(x+a-.3,z+h),g(x+.3,z+h)],c,1,.6)
cuad(92,21,5,5,"#6f7a80"); cuad(72,22,5,5,"#6f7a80"); cuad(82,25,4,3,"#59636a"); cuad(84,13,6,4,"#8d969b"); cuad(70,14,3,2.4,"#59636a")
t.lin([g(62,12),g(107,12)],[g(64,19),g(101,19)],o=.35,w=.7); t.plana([(60+7*q,s*(8.8-4.4*q)*.62,8.8+22.2*q) for q,s in ((.5,-1),(.5,1),(.78,1),(.78,-1))],"#6f7a80",1,.6)
t.plana([(72,-2.6,31.05),(84,-2.6,31.05),(84,2.6,31.05),(72,2.6,31.05)],"#2b3135",1,.6); t.lin([(95,0,31),(95,0,41)],[(95,-2,36),(95,2,36)],c="#30373c",o=1,w=1.3)
t.caja(44,62,-7.6,7.6,8.8,15,C,dx0=1.6,dy=1.2); puerta(t,44.6,-4.6,4.6,9,13.8,"#3a4248")
t.plana([(2,-8,8.7),(42,-8.2,8.7),(42,8.2,8.7),(2,8,8.7)],"#697379",1); heli(t,24,8.7,7); t.lin([(8,0,8.75),(40,0,8.75)],c="#f1f1e6",o=.9,w=.9)
guarda("v-occ-3-destructor.svg",t.svg("""USS Zumwalt (T3 occidental, destructor). Cámara naval, 1,27 px/m; manga y alto exagerados. Hecho con plano y fotos.
     Identidad: proa INVERTIDA que sale más abajo que arriba, costados que se cierran hacia la cubierta y
     una sola PIRÁMIDE lisa con todo dentro; dos cañones facetados a proa. "1000". Gris más claro.""",sombra(D)))

# ---------- Kashin ----------
t=mar(1.6,"kas"); C=RU
D=[(0,2,6.4,5.8,5.4),(22,22,7.6,7.2,5.4),(60,60,7.9,7.8,5.8),(95,94,7.8,7,6.8),(115,111,6.4,4.8,8.2),(130,123,3.8,2.6,9.6),(144,134,.3,.2,11.4)]
p=casco(t,D,C,RUC); numero(t,"487",p,102,3.5,3.8,w=1.6); t.estrella(121,p(121,6)[1],6.3,2.6)
redonda(t,124,9,C,2); t.caja(113,119,-2.8,2.8,8,10.6,C)
def volna(x,z,q): # lanzador doble con sus dos misiles blancos
    t.cil((x,0,z),(x,0,z+2),.9,C,"z",n=10)
    for y in (-1.5,1.5): t.vara((x-2.4*q,y,z+2),(x+3.6*q,y,z+3.6),1.9,"#eceee8")
volna(115,10.6,1)
t.caja(88,111,-6,6,7.2,12.5,C,dx1=.8); t.caja(95,109,-5,5,12.5,17,C,dx0=.5,dx1=1.4,dy=.5); ojos(t,97,107,4.9,15.4,5); t.caja(99,105,-2.2,2.2,17,21,C,dy=.4); bola(t,102,0,21,2,"#9aa6ac")
mastil(t,90,12.5,40,2.6,[(.5,4.5),(.75,6),(.95,3)]); radar(t,90,31,5,3.2)
def par(x0,x1):   # chimeneas gemelas abiertas hacia fuera
    for s in (-1,1):
        a,b=(.5,5.6); Y=lambda v:sorted((s*a+s*v,s*b+s*v))
        u,w=Y(0),Y(1.3); t.prisma([(x0,u[0],7),(x1,u[0],7),(x1,u[1],7),(x0,u[1],7)],[(x0-.6,w[0]+.4,15.5),(x1-1.4,w[0]+.4,15.5),(x1-1.4,w[1]-.4,15.5),(x0-.6,w[1]-.4,15.5)],C)
        t.prisma([(x0-.6,w[0]+.4,15.5),(x1-1.4,w[0]+.4,15.5),(x1-1.4,w[1]-.4,15.5),(x0-.6,w[1]-.4,15.5)],[(x0-.8,w[0]+.4,17),(x1-1.6,w[0]+.4,17),(x1-1.6,w[1]-.4,17),(x0-.8,w[1]-.4,17)],NG)
par(76,86)
mastil(t,71,6.2,31,2.4,[(.6,4),(.9,3)]); radar(t,71,28,4.2,3.4,"#2a3035")
for i in range(5): t.cil((60,1.4+i*.95,6.9),(68,1.4+i*.95,6.9),.5,"#55636b","x",n=8)   # torpedos
par(47,57)
t.caja(25,46,-5.4,5.4,5.6,10,C); t.caja(37,43,-2.4,2.4,10,14.5,C,dy=.4); bola(t,40,0,14.5,1.9,"#9aa6ac"); ojos(t,28,44,5.45,8,6,w=1.2); volna(31,10,-1)
redonda(t,19.5,5.5,C,2,popa=True); heli(t,7,5.5,5.2); heli(t,7,5.5,2.6)
guarda("v-ori-1-destructor.svg",t.svg("""Kashin, Proyecto 61 (T1 oriental, destructor). Cámara naval, 1,6 px/m; manga y alto exagerados. Hecho con plano y fotos.
     Identidad: CUATRO CHIMENEAS de boca negra en dos pares abiertos hacia fuera, dos mástiles de celosía,
     lanzadores dobles de misiles blancos a proa y popa, y CUBIERTA ROJIZA. "487". La estrella, ampliada.""",sombra(D)))

# ---------- Udaloy ----------
t=mar(1.42,"uda"); C=RU
D=[(0,3,7.8,6.6,6),(22,22,9,8.2,6),(22,22,9,8.2,8),(60,60,9.6,9,8),(100,99,9.4,8.2,9.2),(125,120,7.6,5.4,11),(145,136,4.4,2.8,12.8),(163,149,.3,.2,15)]
p=casco(t,D,C,RUC); numero(t,"687",p,115,4.8,4.8,w=1.7); t.estrella(137,p(137,7.4)[1],8,2.9)
for i in (1,0):
    for s in (-1.6,1.6): t.disco((143+i*4,s,12.7),1.3,"#aeb7b8",.6,eje="z")     # silos Kinzhal
redonda(t,134.5,11.7,C,1,3); t.caja(119,129,-4.6,4.6,10.6,13,C); t.plana([(119.2,-4.5,13.05),(128.8,-4.5,13.05),(128.8,4.5,13.05),(119.2,4.5,13.05)],"#a2452f"); redonda(t,125,13,C,1,3)
t.caja(92,117,-7,7,9.4,17,C,dx1=1); t.caja(100,115,-6.2,6.2,17,22,C,dx0=.5,dx1=1.6,dy=.5); ojos(t,102,113,6,20.2,6); t.caja(104,111,-2.6,2.6,22,26.5,C,dy=.4); domo(t,107.5,0,[(26.5,2.4),(28.2,2.8),(29.4,2.2)],"#9aa6ac",n=14)
t.prisma([(95,-3,17),(102,-3,17),(102,3,17),(95,3,17)],[(97.6,-.8,36),(99.6,-.8,36),(99.6,.8,36),(97.6,.8,36)],C); t.lin([(98.6,-5.5,32),(98.6,5.5,32)],c="#30373c",o=1,w=1.6); radar(t,98.6,35.5,4.8,3.4)
for z in (11,14):     # contenedores Rastrub, bajo el puente
    for y in (7.4,9.8): t.cil((101,y,z),(112,y,z+1.6),1.3,"#8d9aa1","x",tapa="#5b676e",n=12)
for x0,x1 in ((82,91),(64,73)):
    for y0,y1 in ((-6.4,-.6),(.6,6.4)): chimenea(t,x0,x1,y0,y1,9,21,C,1,1.4,.6)
    if x0==82: mastil(t,77.5,9,42,2.8,[(.5,4.5),(.72,7),(.9,4)]); radar(t,77.5,36,5,2.6)
t.lin([(58,3,8),(52,6,24)],[(58,3,8),(58,3,14),(54.4,5,18)],c="#30373c",o=1,w=1.4); lancha(t,52,7.6,8.6)
t.caja(36,56,-6.6,6.6,8,13,C); domo(t,46,0,[(13,2.2),(15.5,2.6),(17,1.6)],"#9aa6ac",n=14); ojos(t,38,54,6.65,10.8,6,w=1.2)
for y0,y1 in ((-8,-.5),(.5,8)): t.caja(22.5,38,y0,y1,8,14.4,C,dx0=2.4); puerta(t,22.9,y0+.9,y1-.9,8.4,13,"#b9c3c6")   # hangares gemelos
t.plana([(1.5,-7.2,6.1),(21,-8.2,6.1),(21,8.2,6.1),(1.5,7.2,6.1)],"#4b6a58",1); heli(t,11,6.1,7); heli(t,11,6.1,3.4)
guarda("v-ori-2-destructor.svg",t.svg("""Udaloy, Proyecto 1155 (T2 oriental, destructor). Cámara naval, 1,42 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: los CONTENEDORES gruesos de misiles colgados junto al puente, dos torres redondas a proa,
     cuatro chimeneas altas en dos pares, HANGARES GEMELOS en la popa y cubierta rojiza. "687".""",sombra(D)))

# ---------- Lider ----------
t=mar(1.17,"lid"); C="#9aa5a8"
D=[(0,2,9.4,8.6,9.6),(40,40,11,10.4,9.6),(110,108,11.4,10.4,10.4),(150,145,9.4,6.6,12),(178,168,5,3,13.8),(202,186,.3,.2,16)]
p=casco(t,D,C,"#7b878b"); numero(t,"131",p,146,5.4,6,w=1.9); t.estrella(175,p(175,8.4)[1],9,3.6)
t.vara((167,0,15.6),(178,0,17.6),2,"#59646a"); t.prisma([(157,-3.6,12.8),(166,-3.6,12.8),(170,0,12.8),(166,3.6,12.8),(157,3.6,12.8)],[(159,-2,17.4),(164,-2,17.4),(166,0,16.8),(164,2,17.4),(159,2,17.4)],C)
celdas(t,121,153,5.4,12,10,5,"#cfd6d6","#4a555b")
def piso(x0,x1,h,z0,z1,x2,x3,h2,q=.45): t.prisma(oc(x0,x1,h,h*q,z0),oc(x2,x3,h2,h2*q,z1),C)
piso(76,120,11,10.2,22,82,112,8); piso(82,112,8,22,25,80,114,9.4); ojos(t,88,106,9.2,24,9); piso(82,112,8.6,25,35,87,107,6)
piso(87,107,6,35,38.5,85,109,7.6); piso(85,109,7.6,38.5,47,91,103,4.2); piso(91,103,4.2,47,50,90,104,5.2); piso(90,104,5.2,50,58,95,99,1.6)
for x,z,h in ((92,28,5),(99,28,5),(95,40.5,4)): y=lambda v:8.7-(v-25)*.26 if z<35 else 7.7-(v-38.5)*.4; t.plana([(x,y(z),z),(x+4.6,y(z),z),(x+4.3,y(z+h),z+h),(x+.3,y(z+h),z+h)],"#5f6b71",1,.6)
t.cil((97,0,58),(97,0,61),1.6,C,"z",n=12); t.lin([(97,0,61),(97,0,71)],[(97,-4,65),(97,4,65)],c="#30373c",o=1,w=1.4)
t.caja(40,80,-9.4,9.4,9.8,17,C,dx0=3,dy=1.8); ojos(t,48,76,8.6,14,7,"#4a555b",1.4); chimenea(t,66,78,-5,5,17,23,C)
piso(48,66,7,17,25,52,62,4); piso(52,62,4,25,28,51,63,5); piso(51,63,5,28,33,55,59,2); bola(t,57,0,33,3.4)
puerta(t,41,-6,-.6,10,15.4); puerta(t,41,.6,6,10,15.4); t.plana([(2,-8.6,9.7),(37,-10,9.7),(37,10,9.7),(2,8.6,9.7)],"#4b6a58",1); heli(t,20,9.7,9); t.lin([(5,0,9.75),(36,0,9.75)],c="#f1f1e6",o=.9,w=.9)
guarda("v-ori-3-destructor.svg",t.svg("""Lider, Proyecto 23560 (T3 oriental, destructor). Cámara naval, 1,17 px/m; manga y alto exagerados.
     Nunca se construyó: sale de la foto de la maqueta oficial; lo que no se ve en ella es aproximado.
     Identidad: TORRE ESCALONADA altísima, como una pagoda, segunda torre con BOLA a popa, campo de
     celdas claras a proa, cañón facetado, "131" y la estrella en la amura.""",sombra(D)))
