US="#98a1a7"; USC="#5d666c"; RU="#7b8a93"; RUC="#8d4f3c"; NG="#24282b"; BL="#e8ecec"; PAL="#30373c"
# Buques de suministros. Se pinta de proa a popa y de babor a estribor (la cámara mira desde popa-estribor).
def mastil(t,x,z0,z1,w,vergas,g=1.3):
    f=lambda sx,sy,q:(x+sx*w*(1-q*.8),sy*w*(1-q*.8),z0+(z1-z0)*q)
    t.lin(*[[f(a,b,0),f(a,b,1)] for a in (-1,1) for b in (-1,1)],c=PAL,o=1,w=g)
    t.lin(*[[f(-1,1,p),f(1,1,q),f(-1,1,q)] for p,q in ((0,.33),(.33,.66),(.66,1))],c=PAL,o=1,w=.8)
    for q,h in vergas: t.lin([(x,-h,z0+(z1-z0)*q),(x,h,z0+(z1-z0)*q)],c=PAL,o=1,w=g*1.1)
    t.lin([f(0,0,1),(x,0,z1+(z1-z0)*.2)],c=PAL,o=1,w=.9)
def bola(t,x,y,z,r,c=BL): domo(t,x,y,[(z,r*.6),(z+r*.5,r*.95),(z+r,r),(z+r*1.5,r*.8),(z+r*1.9,r*.3)],c,n=14)
def heli(t,x,z,r,c="#f1f1e6",w=1.1): t.lin([(x+r*math.cos(a),r*.62*math.sin(a),z+.1) for a in (2*math.pi*i/24 for i in range(25))],c=c,o=.95,w=w)
def ojos(t,x0,x1,y,z,n,c="#1c2327",w=1.7): d=(x1-x0)/n; t.lin(*[[(x0+i*d+d*.15,y,z),(x0+i*d+d*.8,y,z)] for i in range(n)],c=c,o=1,w=w)
def puerta(t,x,y0,y1,z0,z1,c="#3a4248"): t.plana([(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1)],c,1,.7)
def lancha(t,x,y,z): t.prisma([(x,y-.9,z),(x+7,y-.9,z),(x+9,y,z),(x+7,y+.9,z),(x,y+.9,z)],[(x-.3,y-1.2,z+1.7),(x+7.2,y-1.2,z+1.7),(x+10,y,z+2),(x+7.2,y+1.2,z+1.7),(x-.3,y+1.2,z+1.7)],"#c9622d")
def chimenea(t,x0,x1,y0,y1,z0,z1,c,b=2.4): t.caja(x0,x1,y0,y1,z0,z1,c,dx0=.8,dx1=1.4,dy=.4); t.caja(x0+.6,x1-1.2,y0+.3,y1-.3,z1,z1+b,NG)
def sombra(D): return [(d[1]-1,d[3]+2.6) for d in D]+[(D[-1][1],0),(D[0][1],0)]
def poste(t,x,h,z0,z1,c):   # estación de trasiego: dos postes unidos arriba, con sus mangueras colgando
    for y in (-h,h): t.caja(x-1,x+1,y-1,y+1,z0,z1,c)
    t.caja(x-1,x+1,-h-1,h+1,z1,z1+2,tono(c,1.06))
    for s in (-1,1): t.lin([(x,s*(h+1),z1),(x+2,s*(h+3.4),z1-7),(x+1,s*(h+1.4),z0+4)],c="#1f2428",o=1,w=1.3)

# ---------- USNS Supply ----------
t=mar(1.17,"sup"); C=US
D=[(0,3,12.6,11,11),(34,34,13.6,12.6,11),(34,34,13.6,12.6,12.4),(150,148,13.8,12.8,12.6),(186,178,12,8.6,14),(212,202,6.6,3.6,17),(230,215,.4,.3,19.6)]
p=casco(t,D,C,USC); numero(t,"6",p,196,7,6,w=2)
t.caja(202,206,-3,3,15.6,18,C); t.lin([(214,-3.6,17.6),(214,3.6,17.6)],c=PAL,o=1,w=1.4)
# bloque de proa: puente ancho con mástil
t.caja(160,188,-11,11,13.2,21,C,dx1=1.6); ojos(t,164,184,11.05,17,8,w=1.2)
t.caja(166,186,-10,10,21,28,C,dx0=.6,dx1=1.8,dy=.5); ojos(t,168,184,9.7,25.6,8); t.caja(170,180,-4,4,28,31.5,C); bola(t,178,5.6,28,2.2)
mastil(t,173,31.5,56,3,[(.45,6),(.7,8),(.92,4)],1.5); t.plana([(173,-5,46),(173,5,46),(173,5,49),(173,-5,49)],"#3a4147",1,.5)
# centro: bosque de postes de trasiego y la gran tubería clara
for i,x in enumerate((150,132,114,96)):
    poste(t,x,8.4,12.6,35,C)
    if i<3: t.cil((x-15,0,16.6),(x-3,0,16.6),2.6,"#dfe3e1","x",n=14); t.caja(x-14,x-5,4.6,9.6,12.5,16.4,tono(C,.9)); t.caja(x-14,x-5,-9.6,-4.6,12.5,16.4,tono(C,.9))
# bloque de popa: chimeneas, hangares gemelos y Phalanx
t.caja(38,86,-11.6,11.6,12.4,22,C,dx0=1,dx1=1); ojos(t,42,82,11.4,18.4,12,w=1.2); t.caja(48,82,-9.4,9.4,22,28,C,dx0=1,dx1=1,dy=.5); ojos(t,52,78,8.95,25.4,8,w=1.3)
chimenea(t,60,74,-7,-1,28,37,C); chimenea(t,60,74,1,7,28,37,C); mastil(t,80,28,43,2,[(.6,4)],1.1); bola(t,52,0,28,2.4)
lancha(t,72,12.4,14.6)
for a,b in ((-9.6,-.8),(.8,9.6)): puerta(t,38.4,a,b,12.8,20)
t.plana([(2,-11.4,11.1),(33,-12.6,11.1),(33,12.6,11.1),(2,11.4,11.1)],"#4f585e",1); heli(t,17,11.1,10); t.lin([(5,0,11.15),(31,0,11.15)],[(17,-10,11.15),(17,10,11.15)],c="#f1f1e6",o=.9,w=.9)
guarda("v-occ-2-suministro.svg",t.svg("""USNS Supply, T-AOE-6 (T2 occidental, buque de suministros). Cámara naval, 1,17 px/m; manga y alto exagerados.
     Hecho con plano y fotos. Identidad: dos bloques en los extremos y, en medio, un BOSQUE DE POSTES de
     trasiego con sus mangueras y una gran tubería CLARA a lo largo; dos chimeneas y hangares gemelos a popa. "6".""",sombra(D)))

# ---------- Berezina ----------
t=mar(1.27,"brz"); C=RU
D=[(0,3,9.8,8.6,9.6),(30,30,11.4,10.4,9.6),(30,30,11.4,10.4,11),(140,138,11.8,10.8,11.2),(172,164,9.8,6.8,12.8),(196,184,5,2.8,15.4),(212,196,.4,.3,18)]
p=casco(t,D,C,RUC); numero(t,"155",p,150,4.6,5.6,w=1.9); t.estrella(191,p(191,9.6)[1],10.4,3.2)
for y in (-2.4,2.4): t.vara((184,y,15.4),(190,y,17),1.3,"#3d464c")
t.caja(178,184,-3.6,3.6,13.6,17,C)
# bloque de proa: puente escalonado y mástil
t.caja(142,170,-10,10,11.8,19,C,dx1=1.4); ojos(t,146,166,10.05,15.6,8,w=1.2)
t.caja(146,166,-9,9,19,25,C,dx0=.5,dx1=1.6,dy=.5); ojos(t,148,164,8.7,23,8); t.caja(150,161,-6,6,25,29.5,C,dx1=1,dy=.4); ojos(t,151,160,5.7,27.6,4,w=1.3)
mastil(t,154,29.5,52,2.8,[(.4,6),(.65,8),(.9,4)],1.5); t.plana([(154,-5.4,43),(154,5.4,43),(154,5.4,46.5),(154,-5.4,46.5)],"#3a4147",1,.5)
# centro: postes y el pórtico-grúa blanco que los une
for x in (134,): t.caja(x-1,x+1,-7,-5,11.2,33,C); t.caja(x-1,x+1,5,7,11.2,33,C); t.caja(x-1,x+1,-7,7,33,35,C)
for x in (124,108,92): t.caja(x-8,x-1,-9,-3,11.2,15,"#8d4a38"); t.caja(x-8,x-1,3,9,11.2,15,"#8d4a38")
for x in (120,88):
    for y in (-6,6): t.caja(x-1.3,x+1.3,y-1.3,y+1.3,11.2,33,"#c9ced0")
    t.caja(x-1.3,x+1.3,-7.4,7.4,33,35.4,"#d9dddd")
    for s in (-1,1): t.lin([(x,s*7.4,34),(x+3,s*12.6,26),(x+1,s*8,15)],c="#1f2428",o=1,w=1.3)
t.caja(84,126,-1.7,1.7,35.4,38.6,"#e2e5e4"); t.lin(*[[(86+i*5,1.75,35.6),(88.5+i*5,1.75,38.4),(91+i*5,1.75,35.6)] for i in range(7)],c="#6b7377",o=.9,w=.9)
# bloque de popa: dos chimeneas gemelas de corona negra
t.caja(34,76,-10.2,10.2,11,20,C,dx0=1,dx1=1); ojos(t,38,72,10,16.4,11,w=1.2); t.caja(42,74,-8.4,8.4,20,25.5,C,dx0=1,dx1=1,dy=.5); ojos(t,46,70,8,23,8,w=1.3)
mastil(t,71,25.5,41,2,[(.6,4.4)],1.1)
for y0,y1 in ((-7.4,-1.2),(1.2,7.4)): chimenea(t,52,64,y0,y1,25.5,37,C,4.6)
lancha(t,60,10.9,13); puerta(t,34.4,-4.6,4.6,11.4,18.4)
t.plana([(2,-9,9.7),(29,-10.6,9.7),(29,10.6,9.7),(2,9,9.7)],"#7d4433",1); heli(t,15,9.7,9); heli(t,15,9.7,4.6)
guarda("v-ori-2-suministro.svg",t.svg("""Berezina, Proyecto 1833 (T2 oriental, buque de suministros). Cámara naval, 1,27 px/m; manga y alto exagerados.
     Hecho con fotos. Identidad: PÓRTICO-GRÚA claro en el centro que une los postes de trasiego, DOS CHIMENEAS
     gemelas de corona negra a popa, puente alto a proa y cubierta rojiza. "155". La estrella, ampliada.""",sombra(D)))
