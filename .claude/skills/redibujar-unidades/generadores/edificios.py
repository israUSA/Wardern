# Maquetas con la cámara de los barcos (45°), sin exagerar. Unidades libres: solares de unos 20 x 16.
# Orden: lo lejano es x grande e y pequeña. La base aérea es del usuario: no se toca.
INK="#23261f"; GL="#86b6cc"
def sol(t,x0,x1,y0,y1,c,h=.7): t.caja(x0,x1,y0,y1,-h,0,c)
def pais(t,pts,cls="base",w=.9):   # lo que toma el color del país
    d=t.d(pts); t.o.append(f'<path class="{cls}" fill="#c8402f" stroke="{t.ink}" stroke-width="{w}" stroke-linejoin="round" d="{d}"/>')
def bandera(t,x,y,z0,z1,L=5,h=3.1):
    t.vara((x,y,z0),(x,y,z1),2,"#d9ddd8"); f=lambda q,z:(x+L*q,y+.35*math.sin(q*6),z+.28*math.sin(q*6)); Q=[i/8 for i in range(9)]
    P=[f(q,z1-.2) for q in Q]+[f(q,z1-.2-h) for q in Q[::-1]]; t.sil.append(t.d(P)); pais(t,P); M=[f(q,z1-.2-h*.36) for q in Q]+[f(q,z1-.2-h*.64) for q in Q[::-1]]; t.plana(M,"#f5f3ea",.92)
    t.cil((x,y,z1),(x,y,z1+.35),.28,"#e2b64a","z",n=8)
def cont(t,x,y,z,c,L=3.6,a=1.5,h=1.5):
    t.caja(x,x+L,y,y+a,z,z+h,c,borde=.6); t.lin(*[[(x+L*q/6,y+a+.01,z+.15),(x+L*q/6,y+a+.01,z+h-.15)] for q in range(1,6)],o=.35,w=.7); t.lin([(x-.01,y+a/2,z+.1),(x-.01,y+a/2,z+h-.1)],o=.5,w=.7)
def ventanas(t,x0,x1,y,z,h,n,c=GL):
    d=(x1-x0)/n
    for i in range(n): a=x0+d*(i+.18); t.plana([(a,y,z),(a+d*.64,y,z),(a+d*.64,y,z+h),(a,y,z+h)],c,1,.7)
RJ,AZ,VD,NA,BL="#b5402f","#2f67a3","#4d7f4e","#cf8a2e","#d9dcd6"

# ---------- Puerto ----------
t=mar(8.6,"ept",INK,1,1)
t.plana([(-1.5,11,-1.6),(20.5,11,-1.6),(22.5,15,-1.6),(20,18.2,-1.6),(1,18.4,-1.6),(-2.2,15.6,-1.6)],"#2f7fae",.75); t.plana([(0,16.9,-1.6),(16,16.9,-1.6),(19.6,14.8,-1.6),(16.4,17.5,-1.6),(0,17.5,-1.6)],"#f2f8fb",.85)
t.caja(0,20,0,11,-1.6,0,"#b9b6a8"); t.lin([(0,10.5,.02),(20,10.5,.02)],c="#e6b52c",o=1,w=2.2); t.lin(*[[(x,11.02,-1.5),(x,11.02,-.2)] for x in range(1,20,2)],c="#2b2b26",o=.9,w=2.4)
t.lin([(0,6.3,.02),(20,6.3,.02)],[(0,9.4,.02),(20,9.4,.02)],c="#5a5a50",o=.8,w=1.1)
for x,cs in ((15.6,(RJ,BL,AZ)),(11.7,(AZ,NA)),(7.8,(VD,RJ,NA)),(3.9,(BL,AZ)),(.4,(NA,))):
    for y,k in ((.6,0),(2.3,1),(4,2)):
        for i in range(max(1,len(cs)-k)): cont(t,x,y,i*1.5,cs[(i+k)%len(cs)])
def grua(x,fase):
    c="#2c6fb3"; a=2.8
    if fase==0:
        for y in (6.3,9.4): t.vara((x+a,y,0),(x+a,y,10),3,c)
        t.vara((x+a,6.3,5),(x+a,9.4,5),2,c)
        for y in (6.3,9.4): t.vara((x,y,0),(x,y,10),3,c); t.vara((x,y,5),(x+a,y,5),2,c)
        t.vara((x,6.3,5),(x,9.4,5),2,c); t.vara((x,6.3,5),(x,9.4,10),1.5,c)
    else:
        t.caja(x-.2,x+a+.2,5.4,10,10,10.8,c); m=x+a/2
        t.caja(m-.55,m+.55,2,18,10.5,11.5,"#dfe3e2"); t.caja(x+.2,x+a-.2,3,5.4,11.5,12.9,"#dfe3e2")
        t.vara((m,9,11.5),(m,9,15.4),2.8,c); t.lin([(m,9,15.4),(m,4.2,12.9)],[(m,9,15.4),(m,17,11.4)],[(m,9,15.4),(m,13.4,11.4)],c=INK,o=1,w=1.2)
        for i in range(5): t.plana([(m-.56,14.2+i*.8,10.5),(m-.56,14.6+i*.8,10.5),(m-.56,14.6+i*.8,11.5),(m-.56,14.2+i*.8,11.5)],"#e6b52c" if i%2 else "#1f211d"); t.plana([(m-.55,14.2+i*.8,11.52),(m+.55,14.2+i*.8,11.52),(m+.55,14.6+i*.8,11.52),(m-.55,14.6+i*.8,11.52)],"#e6b52c" if i%2 else "#1f211d")
for x in (12.6,4.6): grua(x,0)
H=[(-.4,12.2),(14.6,12.2),(19.2,14.5),(14.6,16.8),(-.4,16.8)]; I=[(0,12.5),(13.8,12.5),(17.6,14.5),(13.8,16.5),(0,16.5)]
t.prisma([(x,y,-1.6) for x,y in I],[(x,y,.8) for x,y in H],"#2d3640",tapa="#8d4a38"); t.plana([(0,16.5,-1.6),(13.8,16.5,-1.6),(17.6,14.5,-1.6),(17.8,14.5,-1.2),(13.95,16.57,-1.2),(-.05,16.57,-1.2)],"#a33a2c")
pais(t,[(-.32,16.72,.1),(14.45,16.72,.1),(18.95,14.5,.1),(19.2,14.5,.8),(14.6,16.8,.8),(-.4,16.8,.8)])
for x,cs in ((11.2,(NA,)),(7.4,(AZ,RJ)),(3.6,(VD,BL))):
    for y in (12.7,14.6):
        for i,c in enumerate(cs if y<14 else cs[::-1]): cont(t,x,y,.8+i*1.5,c,3.6,1.7)
t.caja(.5,3,12.8,16.2,.8,4.6,"#eceee8"); t.lin([(.6,16.22,3.7),(2.9,16.22,3.7)],[(.48,13,3.7),(.48,16,3.7)],c="#24313a",o=1,w=2.6); t.cil((1.6,14.5,4.6),(1.6,14.5,6),.65,RJ,"z",tapa="#222222")
for x in (12.6,4.6): grua(x,1)
m=6; t.lin([(m,14.4,10.5),(m,14.4,8.6)],[(m+.6,15.4,10.5),(m+.6,15.4,8.6)],c=INK,o=1,w=1); cont(t,m-1.4,14.1,7.1,NA,3.6,1.6)
bandera(t,18.9,8.2,0,9.5,4.6,2.9)
guarda("b-puerto.svg",t.svg("""Puerto. Maqueta en 3/4, cámara de los barcos. Hecho con fotos del puerto franco de Malta.
     Identidad: dos GRÚAS PÓRTICO azules con la pluma a rayas sobre un portacontenedores, y pilas de
     contenedores. La bandera y la franja del barco (clase base) toman el color del país.""",[(0,11),(20,11),(20,12),(0,12)]))

# ---------- Industria ----------
t=mar(8.9,"ein",INK,1,1); LA="#a9583f"; TE="#737c80"
sol(t,0,21,0,16.5,"#8d8f84"); t.lin(*[[(x,13.9,.02),(x+1.2,13.9,.02)] for x in range(1,20,2)],c="#f0d060",o=.9,w=1.5)
for x,h in ((19.2,12.6),(16.2,11)):
    t.cil((x,1.5,0),(x,1.5,h),1.15,"#d8d4c8","z",r2=.8,tapa="#1d1d1a")
    r=lambda z:1.15-.35*z/h
    for z in (h-4.2,h-1.9):
        n=12; arc=lambda zz:[(x+(r(zz)+.02)*math.cos(a),1.5+(r(zz)+.02)*math.sin(a),zz) for a in (math.radians(28+90-90+k*180/n-0) for k in range(n+1))]
        t.plana(arc(z)+arc(z+1.2)[::-1],"#bf3b2b")
    for dx,dz,q,o in ((-.3,1.3,1.25,.85),(-1.5,2.7,1.7,.65),(-3.2,4.3,2.1,.42)): X,Y=t.pr((x+dx,1.5,h+dz)); t.o.append(f'<circle cx="{X}" cy="{Y}" r="{q*8.9:.1f}" fill="#eef0ee" fill-opacity="{o}"/>')
t.caja(4,19,2.6,11.5,0,5,LA); t.lin(*[[(x,11.52,.1),(x,11.52,4.9)] for x in (7.75,11.5,15.25)],o=.6,w=1.6); t.lin([(4,11.52,.7),(19,11.52,.7)],[(3.98,2.6,.7),(3.98,11.5,.7)],c="#6d3323",o=.9,w=1.4)
for i in (3,2,1,0):
    x=4+i*3.75; t.perfil([(x,5),(x+3.75,5),(x+.35,8)],2.3,11.8,TE); f=lambda y,q:(x+.35*q-.02,y,5+3*q)
    for k in range(6): a=2.75+k*1.5; t.plana([f(a,.2),f(a+1.2,.2),f(a+1.2,.85),f(a,.85)],GL,1,.7)
    t.lin(*[[(x+.35+3.4*q,2.3,8-3*q),(x+.35+3.4*q,11.8,8-3*q)] for q in (.33,.66)],o=.35,w=.8)
ventanas(t,4.3,7.6,11.53,1.7,1.9,3); ventanas(t,15.5,18.8,11.53,1.7,1.9,3)
t.plana([(8.1,11.53,0),(15,11.53,0),(15,11.53,4.1),(8.1,11.53,4.1)],"#23272a",1,1); pais(t,[(7.9,11.56,3.5),(15.2,11.56,3.5),(15.2,11.56,4.7),(7.9,11.56,4.7)])
for y in (3.4,6.2,9): t.plana([(3.97,y,1.6),(3.97,y+1.7,1.6),(3.97,y+1.7,3.6),(3.97,y,3.6)],GL,1,.7)
# carro de combate recién salido
V="#6f7d4d"; t.mueve=(8.6,12.1,0)
t.caja(0,5.4,0,2.9,.25,.9,"#2b2c26",dx0=-.1,dx1=-.2); t.caja(-.1,5.5,-.1,3,.9,1.55,V,dx0=.2,dx1=.7,dy=.15)
for q in range(5): t.disco((.6+q*1.05,2.92,.52),.42,"#8b946c",.7)
t.vara((3.6,1.45,2.05),(7.6,1.45,2.35),2.8,"#57633c"); t.caja(1.3,4.1,.45,2.45,1.55,2.55,V,dx0=.2,dx1=.7,dy=.3); t.cil((2.2,1.4,2.55),(2.2,1.4,2.85),.45,V,"z",n=10); t.mueve=(0,0,0)
# depósitos
for y in (6.4,10.6): t.cil((1.8,y,0),(1.8,y,3.6),1.5,"#cfd2cb","z"); t.lin([(1.8+1.52*math.cos(a),y+1.52*math.sin(a),2.4) for a in (math.radians(g) for g in range(30,210,12))],c="#bf3b2b",o=1,w=2.4)
bandera(t,1,15.4,0,9,4.6,2.9)
guarda("b-industria.svg",t.svg("""Industria militar. Maqueta en 3/4, cámara de los barcos. Hecho con fotos de naves con tejado de sierra.
     Identidad: nave de LADRILLO con cuatro DIENTES DE SIERRA acristalados, dos chimeneas a rayas con
     humo y un tanque nuevo saliendo por el portón. La bandera y el dintel toman el color del país.""",[(0,16.5),(21,16.5),(21,17.5),(0,17.5)]))

# ---------- Reclutamiento ----------
t=mar(9.2,"ere",INK,1,1); Q="#8d9668"
sol(t,0,20,0,17.5,"#a99b6f"); t.plana([(0,11.8,.01),(20,11.8,.01),(20,17.5,.01),(0,17.5,.01)],"#bdb08a"); t.lin([(1,12.4,.03),(19,12.4,.03)],[(1,16.9,.03),(19,16.9,.03)],c="#f4f1e2",o=.9,w=1.4)
def barracon(x0,x1,y,r):
    A=[(r*math.cos(math.pi*i/16),r*1.08*math.sin(math.pi*i/16)) for i in range(17)]
    t.prisma([(x0,y+a,z) for a,z in A],[(x1,y+a,z) for a,z in A],Q,borde="cil",tapa="#cfc9ac")
    n=9; t.lin(*[[(x0+(x1-x0)*q/n,y+(r+.01)*math.cos(a),(r+.01)*1.08*math.sin(a)) for a in (math.radians(g) for g in range(0,140,10))] for q in range(1,n)],o=.4,w=.9)
    t.plana([(x0-.02,y-.75,0),(x0-.02,y+.75,0),(x0-.02,y+.75,1.9),(x0-.02,y-.75,1.9)],"#4c3a28",1,.8)
    for s in (-1.75,1.05): t.plana([(x0-.02,y+s,.95),(x0-.02,y+s+.7,.95),(x0-.02,y+s+.7,1.65),(x0-.02,y+s,1.65)],GL,1,.7)
    for x in (4.2,7.6,11): # ventanas abuhardilladas
        t.caja(x0+x,x0+x+1.5,y+r*.55,y+r*.97,.95,2.2,"#cfc9ac"); ventanas(t,x0+x+.1,x0+x+1.4,y+r*.975,1.1,.85,2)
barracon(4.5,19.4,3,2.7); barracon(4.5,19.4,8.9,2.7)
def recluta(x,y):
    t.lin([(x,y+.5,0),(x,y+.5,.02)],o=0); t.cil((x,y,0),(x,y,.95),.3,"#4c5638","z",r2=.26,n=8); t.cil((x,y,.95),(x,y,1.9),.4,"#66724a","z",r2=.34,n=10); t.cil((x,y,1.9),(x,y,2.3),.24,"#d0a079","z",n=8); domo(t,x,y,[(2.22,.36),(2.5,.33),(2.68,.16)],"#55603c",n=10); t.vara((x-.1,y+.42,.7),(x+.35,y+.42,2.5),1.1,"#2a2a25")
for y in (13.4,15.6):
    for x in (17.6,15.4,13.2,11,8.8): recluta(x,y)
recluta(5.6,14.6)
t.cil((2.2,12,0),(2.2,12,.5),1.1,"#d8d4c8","z"); bandera(t,2.2,12,.5,13,7,4.4)
# garita y barrera
t.caja(.5,2.4,14.6,16.4,0,2.6,"#cfc9ac"); pais(t,[(.2,14.3,2.6),(2.7,14.3,2.6),(2.7,16.7,2.6),(.2,16.7,2.6)]); ventanas(t,.7,2.2,16.42,1.2,.9,1); t.plana([(.48,15,1.2),(.48,16,1.2),(.48,16,2.1),(.48,15,2.1)],GL,1,.7)
guarda("b-reclutamiento.svg",t.svg("""Reclutamiento. Maqueta en 3/4, cámara de los barcos. Hecho con fotos de barracones Quonset.
     Identidad: dos BARRACONES de medio cañón, RECLUTAS FORMADOS en el patio con su instructor y una
     bandera enorme. La bandera y el tejado de la garita toman el color del país.""",[(0,17.5),(20,17.5),(20,18.5),(0,18.5)]))

# ---------- Fortaleza ----------
t=mar(9.4,"efo",INK,1,1); HO="#b4b0a0"
domo(t,10,7.5,[(-.4,10),(0,9.9),(1.6,8.6)],"#7c8c4c",1,40)
t.prisma([(3.4,1.4,.6),(16.6,1.4,.6),(17.6,3,.6),(17.6,11.4,.6),(2.4,11.4,.6),(2.4,3,.6)],[(4.2,2,5.6),(15.8,2,5.6),(16.6,3.4,5.6),(16.6,10.6,5.6),(3.4,10.6,5.6),(3.4,3.4,5.6)],HO)
# tronera con visera escalonada
F=lambda x,z:(x,11.42-(z-.6)*.16,z)
for k in range(4): q=k*.5; t.plana([F(5.4+q,.75),F(14.6-q,.75),F(14.6-q,5.1-q*.7),F(5.4+q,5.1-q*.7)],tono(HO,.92-.13*k),1,1.1)
t.plana([F(7.2,.8),F(12.8,.8),F(12.8,3.7),F(7.2,3.7)],"#1b1c19",1,1)
t.lin(*[[F(x,.9),F(x,5)] for x in (3.6,4.6,15.4,16.4)],o=.25,w=.9); t.lin([F(2.6,2.4),F(5.3,2.4)],[F(14.7,2.4),F(17.4,2.4)],o=.3,w=.9)
t.plana([(2.6,5,2.2),(2.6,8.6,2.2),(2.75,8.5,3.1),(2.75,5.1,3.1)],"#1b1c19",1,1)
# cubierta: losas, hierba y cúpula blindada
t.prisma([(4.6,2.8,5.6),(15.4,2.8,5.6),(15.4,10,5.6),(4.6,10,5.6)],[(5.2,3.2,6.5),(14.8,3.2,6.5),(14.8,9.6,6.5),(5.2,9.6,6.5)],tono(HO,1.06)); t.plana([(5.6,3.5,6.52),(14.4,3.5,6.52),(14.4,9.2,6.52),(5.6,9.2,6.52)],"#7c8c4c",1,.7)
bandera(t,13.4,4.4,6.5,14.6,5.4,3.4)
domo(t,8.4,6.6,[(6.5,2.1),(7.5,2.05),(8.4,1.3)],"#7d858a",1,20); t.plana([(7.3,8.45,7.05),(9.5,8.45,7.05),(9.4,8.4,7.5),(7.4,8.4,7.5)],"#17191a",1,.5); t.vara((8.4,8.2,7.3),(8.4,11,7.9),2.4,"#33373a")
# cañón de costa
t.caja(8.6,11.4,9.6,11.2,1,3.2,"#59635a"); t.cil((10,10.6,2.4),(10,16.4,3.9),.62,"#59635a","y",r2=.45,tapa="#141513"); t.cil((10,15.5,3.67),(10,16.6,3.95),.62,"#4a534b","y",tapa="#141513")
# sacos terreros en arco
for z,rr in ((0,0),(.62,.15),(1.24,.3)):
    for g in (*range(8,62,9),*range(118,172,9)) if z<1 else (*range(12,58,9),*range(122,168,9)):
        a=math.radians(g); x,y=10+(9-rr)*math.cos(a),7.9+(8.2-rr)*math.sin(a); t.giros=[("z",a+math.pi/2,(x,y,0))]; t.caja(x-.66,x+.66,y-.38,y+.38,z,z+.62,"#c9b582",dx0=.14,dx1=.14,dy=.1,borde=.6); t.giros=[]
for x,y in ((1.6,16.6),(5.2,18),(14.6,18)):  # erizos antitanque
    for a,b in (((-.9,-.5,0),(.9,.5,1.8)),((-.9,.5,1.8),(.9,-.5,0)),((.1,-1,.1),(-.1,1,1.7))): t.vara(tuple(p+q for p,q in zip((x,y,0),a)),tuple(p+q for p,q in zip((x,y,0),b)),2.2,"#7a4a34")
pais(t,[F(3,4.1),F(5,4.1),F(5,5.3),F(3,5.3)])
guarda("b-fortaleza.svg",t.svg("""Fortaleza. Maqueta en 3/4, cámara de los barcos. Hecho con fotos de la batería de Longues-sur-Mer (M272).
     Identidad: BÚNKER de hormigón con visera escalonada y un CAÑÓN DE COSTA que asoma, cúpula
     blindada, sacos terreros y erizos antitanque. La bandera toma el color del país.""",[(10+10*math.cos(g*math.pi/18),7.9+10*math.sin(g*math.pi/18)) for g in range(36)]))
