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


# ===== Portaviones =====
def cubierta(t,P,zf,h,c,lado):
    """Cubierta de vuelo asimétrica. P: contorno (x,y) desde popa-estribor, por proa, hasta popa-babor. zf(x) altura, h(x) canto."""
    n=len(P); C=[]
    for i in range(n):
        a,b=P[i],P[(i+1)%n]; nx,ny=(b[1]-a[1]),-(b[0]-a[0]); nx,ny=-nx,-ny   # hacia fuera
        if nx*t.V[0]+ny*t.V[1]>.01: C.append((((a[0]+b[0])*t.V[0]+(a[1]+b[1])*t.V[1]),a,b,.66+.3*max(0,ny)/math.hypot(nx,ny)))
    for _,a,b,f in sorted(C): t.cara([(*a,zf(a[0])-h(a[0])),(*b,zf(b[0])-h(b[0])),(*b,zf(b[0])),(*a,zf(a[0]))],lado,.6,f=f,plano=True)
    t.cara([(*p,zf(p[0])) for p in P],c,.9,f=1,plano=True)
def rampa(t,x0,x1,w0,w1,zf,n=7):   # la proa que sube recibe más luz
    for i in range(n):
        a,b=(x0+(x1-x0)*q/n for q in (i,i+1)); u,v=(w0+(w1-w0)*q/n for q in (i,i+1)); t.plana([(a,-u,zf(a)+.05),(b,-v,zf(b)+.05),(b,v,zf(b)+.05),(a,u,zf(a)+.05)],"#fffdf0",.05+.035*i)
SU=[(1,0),(.86,.035),(.72,.05),(.6,.1),(.5,.13),(.3,.5),(.2,.5),(.2,.14),(.12,.15),(.02,.3),(-.04,.3),(.0,.07)]   # Su-33 / Su-57
YK=[(1,0),(.88,.06),(.6,.08),(.5,.14),(.28,.5),(.2,.5),(.22,.09),(.1,.09),(.0,.3),(-.05,.3),(.0,.05)]            # Yak-38
def avion(t,x,y,z,ang,S,L,E,c,fins=2):
    a=math.radians(ang); R=lambda u,v,h=0:(x+(u-.45)*L*math.cos(a)-v*E*math.sin(a),y+(u-.45)*L*math.sin(a)+v*E*math.cos(a),z+h)
    P=S+[(u,-v) for u,v in S[::-1] if v]; t.plana([(p[0]-1,p[1]+1,z+.05) for p in (R(*q) for q in P)],"#10151a",.45)
    t.plana([R(*q,1.6) for q in P],c,1,.8); t.lin([R(.84,0,2.2),R(.72,0,2.4)],c="#1d2a33",o=1,w=1.7); t.lin([R(.7,0,2),R(.05,0,2)],c="#ffffff",o=.45,w=.9)
    for v in ((-.1,.1) if fins==2 else (0,)): t.plana([R(.22,v,1.8),R(-.02,v,1.8),R(-.06,v,5),R(.05,v,5)],tono(c,.8),1,.6)
    for v in (-.34,.34): X,Y=t.pr(R(.28,v,1.7)); t.o.append(f'<circle cx="{X}" cy="{Y}" r=".8" fill="#d8231c"/>')
def ka(t,x,y,z,c="#d9dedd"):   # Ka-27: rotor coaxial
    t.plana([(x-5,y+2,z+.05),(x+5,y+2,z+.05),(x+5,y+4,z+.05),(x-5,y+4,z+.05)],"#10151a",.35)
    t.caja(x-6,x-1,y-.6,y+.6,z+1.5,z+3,c); t.caja(x-2,x+5,y-1.6,y+1.6,z+.6,z+4,c,dx1=1.6,dy=.4); t.plana([(x+3.4,y-1.2,z+4),(x+4.9,y-1.4,z+1.8),(x+4.9,y+1.4,z+1.8),(x+3.4,y+1.2,z+4)],"#27414f")
    t.lin(*[[(x+1-8*math.cos(g),y-8*math.sin(g),z+h),(x+1+8*math.cos(g),y+8*math.sin(g),z+h)] for h,g in ((5.2,.5),(5.2,1.6),(6.2,1.05),(6.2,2.4))],c="#1e2428",o=.9,w=.9)
def tambor(t,x,y,z,r,h,c): t.cil((x,y,z),(x,y,z+h),r,c,"z",n=18); t.lin(*[[(x+r*1.01*math.cos(a),y+r*1.01*math.sin(a),z+h*q) for a in (math.radians(g) for g in range(20,215,15))] for q in (.33,.66)],o=.5,w=.7)
def verga(t,x,y,z,h,c="#30373c",w=1.2): t.lin([(x,y-h,z),(x,y+h,z)],c=c,o=1,w=w)
def punto(A,B,q,v): # banda de apontaje: A,B = ((x,y babor),(x,y estribor)) de popa y proa
    a=[A[0][i]+(A[1][i]-A[0][i])*v for i in (0,1)]; b=[B[0][i]+(B[1][i]-B[0][i])*v for i in (0,1)]; return (a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q)
def aro(t,x,y,z,r,c="#f1f1e6",w=1): t.lin([(x+r*math.cos(a),y+r*math.sin(a),z) for a in (2*math.pi*i/20 for i in range(21))],c=c,o=.9,w=w)

# ---------- Kiev ----------
t=mar(.98,"kie"); C="#8b979e"; RJ="#9a4a3c"
D=[(0,5,15,12,12),(30,30,17,15.5,12),(120,118,17.5,16.4,12),(190,186,16.5,14.5,12.4),(225,216,12,8.6,13.4),(252,239,6.4,3.8,14.8),(273,256,.4,.3,17)]
p=casco(t,D,C,RJ); t.estrella(238,p(238,8)[1],9.4,3.6); numero(t,"051",p,197,4.6,8,w=1.5)
t.lin([p(x,8.2) for x in range(6,200,8)],o=.35,w=.8)
Z=14; zf=lambda x:Z
A=((0,-15),(0,7)); B=((186,-33),(186,-11))
cubierta(t,[(0,7),(186,-11),(186,-33),(150,-33),(8,-19),(0,-15)],zf,lambda x:2.6,"#5d6b63",C)
Q=lambda q,v:(*punto(A,B,q,v),Z+.1)
t.plana([Q(.0,.0),Q(.985,.04),Q(.985,.12),Q(0,.1)],"#a2503f",.9)
t.lin([Q(.02,.16),Q(.98,.16)],[Q(.02,.93),Q(.98,.93)],c="#f1f1e6",o=.95,w=1.3)
for i in range(7): x,y,_=Q(.07+.137*i,.55); aro(t,x,y,Z+.1,6.2)
avion(t,166,-21.5,Z,8,YK,17,9,"#38596b",1); avion(t,116,-16.5,Z,8,YK,17,9,"#38596b",1); avion(t,91,-14,Z,8,YK,17,9,"#38596b",1); ka(t,40,-8,Z)
# proa: cañón, lanzador doble y ocho tubos de misiles antibuque
zp=13.2
t.caja(244,249,-2,2,14.6,17,C,dy=.4); redonda(t,237,14,C,2,3); t.cil((226,0,13.6),(226,0,16),2,C,"z",n=12)
for y in (-2,2): t.vara((222,y,17),(231,y,19),1.7,"#eceee8")
def bazalt(x,y):
    t.caja(x+2,x+11,y-3,y+3,zp,zp+2,tono(C,.85))
    for d in (-1.9,1.9): t.cil((x,y+d,zp+3.6),(x+14,y+d,zp+5.2),1.75,"#c3cbce","x",tapa="#e3e7e6",n=12); t.lin(*[[(x+14*q,y+d+1.8*math.cos(a),zp+3.6+1.6*q+1.8*math.sin(a)) for a in (math.radians(g) for g in range(0,135,15))] for q in (.25,.55,.85)],o=.6,w=.7)
for x in (203,185):
    for y in (-6,6): bazalt(x,y)
t.caja(170,182,-5,9,12.5,16.5,C,dx1=1); redonda(t,176,16.5,C,2,3)
# isla
C="#adb8bc"
t.caja(84,168,-1,14,12.4,20,C,dx0=2,dx1=2,dy=.4); ojos(t,90,164,13.9,17,16,w=1.2)
t.caja(134,164,0,13,20,28,C,dx0=1,dx1=3,dy=1); ojos(t,138,160,12.6,25.5,7,w=1.8); t.caja(138,157,1.5,11.5,28,35,C,dx0=1,dx1=3,dy=1); ojos(t,141,154,10.9,32.8,4,w=1.8)
domo(t,153,6.5,[(35,3),(37,3.4),(39,2.2)],"#aab4b8",n=12)
t.prisma([(138,3,35),(149,3,35),(149,10,35),(138,10,35)],[(142,5,50),(146,5,50),(146,8,50),(142,8,50)],C); verga(t,144,6.5,44,8); verga(t,144,6.5,47.5,5)
tambor(t,144,6.5,50,2.2,3,"#9aa6ac"); t.plana([(141,-1,54),(147,14,54),(146,14,60),(140,-1,60)],"#394248",1,.8); t.lin([(140.5,-1,57),(146.5,14,57)],c="#9fa9ae",o=.8,w=.7)
t.caja(112,134,1,12,20,27,C,dx0=1,dy=.6); chimenea(t,112,127,2,11.5,27,36,C,2,2,1); t.prisma([(128,4,27),(134,4,27),(134,9,27),(128,9,27)],[(130,6,44),(132,6,44),(132,7.5,44),(130,7.5,44)],C); radar(t,131,42,6,4)
t.caja(88,110,1,12.5,20,24,C,dx0=1.5,dy=.6); bola(t,104,7,24,2.4); bola(t,94,7,24,2); ojos(t,90,130,12.6,22.3,9,w=1.2)
C="#8b979e"
redonda(t,78,12.2,C,2,3,popa=True)
for x in (60,44): lancha(t,x,14.4,12.2)
guarda("v-ori-1-portaviones.svg",t.svg("""Kiev, Proyecto 1143 (T1 oriental, portaviones). Cámara naval, 0,98 px/m; manga y alto algo exagerados. Hecho con fotos.
     Identidad: MITAD CRUCERO, MITAD PORTAVIONES. Pista verdosa oblicua que no llega a proa, y la proa llena de
     TUBOS DE MISILES y cañones sobre cubierta ROJIZA. Isla escalonada; Yak-38 azules. La estrella, ampliada.""",[(5,16),(190,17),(250,5),(256,0),(5,0)]))

# ---------- Kuznetsov ----------
t=mar(.86,"kuz"); C="#98a2a7"; CU="#697277"
Z=21; zf=lambda x:Z+12*max(0,(x-242)/62)**2; hf=lambda x:4+6*max(0,(x-242)/62)**2; c_=lambda x,xw,hb,hw:(x,xw,hb,hw,zf(x)-hf(x))
D=[c_(0,6,17,14),c_(40,40,19.5,17),c_(150,148,20.5,18),c_(206,205,21,18.4),c_(238,236,21.5,18.4),c_(262,258,19,15),c_(285,278,16,9),c_(304,292,13,.4)]   # la proa se abre hasta el borde de la cubierta
p=casco(t,D,C,CU); numero(t,"063",p,221,2.6,7.6,w=1.5); t.estrella(261,p(261,8)[1],8.6,3.8)
E_=[(0,18),(20,22),(44,22),(48,29.5),(206,29.5),(214,25),(238,23),(250,21),(262,19.5),(274,18),(285,16.5),(295,15),(304,13)]
W_=[(304,-13),(295,-15),(285,-16.5),(274,-18),(262,-19.5),(250,-21),(236,-23),(206,-37),(60,-30),(24,-24),(0,-18)]
cubierta(t,E_+W_,zf,hf,CU,C); rampa(t,244,303,21.5,13,zf)
A=((2,-17),(2,9)); B=((208,-35.5),(208,-9.5)); Q=lambda q,v:(*punto(A,B,q,v),Z+.1)
t.plana([Q(0,0),Q(1,0),Q(1,1),Q(0,1)],"#545d62",1)
t.lin([Q(0,.04),Q(1,.04)],[Q(0,.97),Q(1,.97)],[Q(0,.04),Q(0,.97)],c="#f1f1e6",o=.95,w=1.3); t.lin(*[[Q(q/14,.5),Q(q/14+.04,.5)] for q in range(14)],c="#f1f1e6",o=.95,w=1.2); t.lin(*[[Q(.14+i*.06,.06),Q(.14+i*.06,.95)] for i in range(4)],c="#1d2327",o=.9,w=.9)
t.lin([(190,14,Z+.1),(244,4,Z+.1),(270,2,zf(270)+.2),(302,0,zf(302)+.2)],[(160,-2,Z+.1),(244,-3,Z+.1),(270,-2,zf(270)+.2),(302,-1,zf(302)+.2)],c="#e0892e",o=1,w=1.4)
t.lin([(x,y-1.2 if y>0 else y+1.2,zf(x)+.2) for x,y in E_[6:]+W_[:6]],c="#c4503a",o=.95,w=1.4)
S33="#8fb9d2"
avion(t,232,-9,Z,12,SU,21,15,S33); avion(t,188,-21,Z,5,SU,21,15,S33); avion(t,215,12,Z,-12,SU,21,15,S33)
for x in (200,186): avion(t,x,19.5,Z,-60,SU,20,12,S33)
# ascensor de proa, isla
t.mueve=(0,-4.3,0)
t.plana([(172,21,Z+.1),(182,21,Z+.1),(182,33,Z+.1),(172,33,Z+.1)],"#7f898e",1,.8)
t.caja(112,170,20,33,Z,Z+8,C,dx0=1,dx1=2,dy=.5); ojos(t,117,166,32.9,Z+5,12,w=1.2)
t.caja(130,168,20.5,32,Z+8,Z+16,C,dx0=1,dx1=3,dy=.8); ojos(t,134,163,31.7,Z+13.6,8,w=1.9); t.caja(137,162,21.5,31,Z+16,Z+23,C,dx0=1,dx1=3,dy=1); ojos(t,140,158,30.4,Z+20.8,5,w=1.9)
t.caja(142,156,22.5,30,Z+23,Z+28,C,dx0=1,dx1=2,dy=.8); tambor(t,149,26.2,Z+28,5.4,8.5,"#c3cbce"); t.vara((149,26.2,Z+36.5),(149,26.2,Z+49),1.3,"#5c666c"); verga(t,149,26.2,Z+41,5); verga(t,149,26.2,Z+45,3)
chimenea(t,114,131,21.5,31.5,Z+8,Z+20,C,3,1.5,1.2); bola(t,135,26,Z+16,2.6)
t.plana([(96,21,Z+.1),(109,21,Z+.1),(109,33,Z+.1),(96,33,Z+.1)],"#7f898e",1,.8); avion(t,102.5,26,Z,90,SU,19,10,S33)
for x in (84,70): avion(t,x,25,Z,-60,SU,20,12,S33)
ka(t,56,25,Z); ka(t,26,-6,Z)
t.mueve=(0,0,0)
guarda("v-ori-2-portaviones.svg",t.svg("""Almirante Kuznetsov, Proyecto 11435 (T2 oriental, portaviones). Cámara naval, 0,86 px/m; manga y alto algo exagerados. Hecho con fotos.
     Identidad: RAMPA DE ESQUÍ en la proa, sin catapultas; una sola isla a estribor con el TAMBOR del radar
     encima y la chimenea negra detrás. Su-33 celestes. "063". La estrella, ampliada.""",[(6,18),(203,18),(258,15),(290,0),(6,0)]))

# ---------- Shtorm ----------
t=mar(.78,"sht"); C="#a3abad"; CU="#8a7c6b"
Z=24; zf=lambda x:Z+10*max(0,(x-262)/68)**2; hf=lambda x:4.6+5*max(0,(x-262)/68)**2; c_=lambda x,xw,hb,hw:(x,xw,hb,hw,zf(x)-hf(x))
D=[c_(0,8,20,16),c_(50,50,22,19),c_(180,178,23,19),c_(222,221,23.5,19.4),c_(256,253,22,18.4),c_(285,280,20,14),c_(310,301,17.5,7.6),c_(330,316,16,.4)]
p=casco(t,D,C,CU,"#8d3a2c"); t.estrella(264,p(264,7.5)[1],8,4)
E_=[(0,22),(14,26),(52,27),(60,32.5),(214,32.5),(220,28.5),(246,27),(256,23),(270,22),(285,20.5),(300,19),(315,17.5),(330,16)]
W_=[(330,-16),(315,-17.5),(300,-19),(285,-20.5),(270,-22),(244,-25),(238,-46),(208,-48),(80,-38),(70,-30),(0,-24)]
for i in range(5): # antenas de celosía a babor
    x=258+i*11; t.lin([(x,-20,zf(x)-3),(x-2,-40,zf(x)-1)],c="#59636a",o=1,w=1)
cubierta(t,E_+W_,zf,hf,CU,C); rampa(t,264,329,22,16,zf)
t.lin([(x,y-1.3 if y>0 else y+1.3,zf(x)+.2) for x,y in E_+W_],c="#c4503a",o=.9,w=1.1)
A=((3,-20),(3,8)); B=((236,-45),(236,-19)); Q=lambda q,v:(*punto(A,B,q,v),Z+.1)
t.plana([Q(0,0),Q(1,0),Q(1,1),Q(0,1)],"#6e6459",1)
t.lin([Q(0,.12),Q(1,.12)],[Q(0,.9),Q(1,.9)],[Q(0,.12),Q(0,.9)],c="#f1f1e6",o=.95,w=1.4); t.lin(*[[Q(q/14,.5),Q(q/14+.04,.5)] for q in range(14)],c="#f1f1e6",o=.95,w=1.2); t.lin(*[[Q(.12+i*.05,.14),Q(.12+i*.05,.88)] for i in range(4)],c="#2a2520",o=.9,w=.8)
for x0,y0 in ((214,12),(206,-3),(214,-14)): t.lin([(x0,y0,Z+.2),(262,y0*.6,Z+.2),(290,y0*.36,zf(290)+.3),(327,y0*.04,zf(327)+.3)],c="#f2c230",o=1,w=1.7)
S57="#b4c3cb"
avion(t,236,7,Z,-8,SU,21,15,S57); avion(t,232,-11,Z,6,SU,21,15,S57); avion(t,206,-33,Z,6,SU,21,15,S57)
t.mueve=(0,-5,0)
for x in (207,): avion(t,x,29,Z,-62,SU,20,13,S57)
def torre(x0,x1,y0,y1,alto,drum):
    t.caja(x0,x1,y0,y1,Z,Z+9,C,dx0=.6,dx1=1,dy=.5); ojos(t,x0+2,x1-2,y1-.2,Z+6,5,w=1.2)
    t.caja(x0+1.5,x1-1,y0-.8,y1+.8,Z+9,Z+14,C,dx0=1.5,dx1=2,dy=1.2); ojos(t,x0+3,x1-3,y1,Z+12,5,w=2)
    m,n=(x0+x1)/2,(y0+y1)/2; q=(lambda r,z:[(m+r*a,n+r*b*.8,z) for a,b in ((-1,-.45),(-.5,-1),(.5,-1),(1,-.45),(1,.45),(.5,1),(-.5,1),(-1,.45))])
    t.prisma(q(7.5,Z+14),q(5,Z+14+alto),C); f=Z+14+alto
    t.plana([(m-3.4,n+5.6,f-alto*.75),(m+3.4,n+5.6,f-alto*.75),(m+2.6,n+4.7,f-alto*.25),(m-2.6,n+4.7,f-alto*.25)],"#dfe4e4",1,.6)
    if drum: tambor(t,m,n,f,4.6,6,"#c9d0d2"); f+=6
    t.vara((m,n,f),(m,n,f+11),1.2,"#5c666c"); verga(t,m,n,f+5,4.5); verga(t,m,n,f+8.5,3)
torre(170,194,22,35,10,False)
for x in (158,146): avion(t,x,28,Z,-62,SU,20,13,S57)
torre(106,134,22,35,13,True); chimenea(t,108,116,24,33,Z+14,Z+22,C,1,1,.8)
for x in (94,81,68): avion(t,x,28,Z,-62,SU,20,13,S57)
# avión radar Yak-44, con su plato
t.mueve=(0,0,0); x,y=38,16; t.plana([(x-9,y-1.5,Z+3),(x+9,y-1.2,Z+3),(x+11,y,Z+3),(x+9,y+1.2,Z+3),(x-9,y+1.5,Z+3)],"#e8ecec",1,.8); t.plana([(x,y-12,Z+4),(x+4,y-12,Z+4),(x+5,y+12,Z+4),(x,y+12,Z+4)],"#e8ecec",1,.8); t.lin([(x-9,y-5,Z+6),(x-9,y+5,Z+6)],c="#30373c",o=1,w=1.6); t.cil((x-1,y,Z+7),(x-1,y,Z+8),5,"#f3f4f0","z",n=16)
ka(t,18,-2,Z)
for i in range(4):
    x=258+i*12; t.lin([(x,21,zf(x)-3),(x-2,42,zf(x)-1)],c="#59636a",o=1,w=1.2)
guarda("v-ori-3-portaviones.svg",t.svg("""Shtorm, Proyecto 23000E (T3 oriental, portaviones). Cámara naval, 0,78 px/m; manga y alto algo exagerados. No se ha construido: copia la maqueta de Army-2015.
     Identidad: cubierta MARRÓN con LÍNEAS AMARILLAS que se juntan en la rampa de proa, DOS ISLAS separadas,
     repisa de la pista oblicua a babor y antenas de celosía a los lados de la proa. La estrella, ampliada.""",[(8,20),(220,20),(280,13),(314,0),(8,0)]))
