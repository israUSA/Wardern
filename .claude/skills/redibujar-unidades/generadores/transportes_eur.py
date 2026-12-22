# Buques de desembarco y de suministros de la rama europea, con las piezas navales de portaviones.py.
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/portaviones.py").read_text(encoding="utf8").split("# ---------- Kiev")[0],globals())
#--piezas--
PAL="#30373c"; HU="#22292d"
def pista(t,x,z,r,num=None,c="#f1f1e6"):
    heli(t,x,z+.1,r,c,1.3); t.lin([(x-r*1.5,0,z+.2),(x-r*.5,0,z+.2)],[(x+r*.5,0,z+.2),(x+r*1.5,0,z+.2)],c=c,o=.9,w=1)
    if num: numero(t,num,lambda u,v:(u,r*.36-v,z+.2),x-r*.2,0,r*.72,c,1.4)
def nh(t,x,y,z,c="#7f8c90",a=.6):   # helicóptero de cuatro palas
    t.plana([(x-8,y+2,z+.05),(x+6,y+2,z+.05),(x+6,y+4.4,z+.05),(x-8,y+4.4,z+.05)],"#10151a",.35)
    t.caja(x-9,x-2,y-.6,y+.6,z+1.6,z+3.2,c,dx0=.8); t.caja(x-3,x+6,y-1.7,y+1.7,z+.6,z+4.4,c,dx1=2,dy=.4); t.plana([(x+4,y-1.3,z+4.4),(x+5.9,y-1.5,z+2),(x+5.9,y+1.5,z+2),(x+4,y+1.3,z+4.4)],"#27414f")
    t.lin(*[[(x+1-8.6*math.cos(g),y-8.6*math.sin(g),z+5.6),(x+1+8.6*math.cos(g),y+8.6*math.sin(g),z+5.6)] for g in (a,a+math.pi/2)],c="#1e2428",o=1,w=1.1)
def hueco(t,p,x0,x1,z0,z1,c=HU):
    for q in ((1,-1) if hasattr(t,"op") else (1,)): t.plana([(a,q*b,z) for a,b,z in (p(x0,z0),p(x1,z0),p(x1,z1),p(x0,z1))],c,1,.5)   # el modelo que gira lo lleva a las dos bandas
def grua(t,x,y,z,h,L,a,c="#c9d0d0"):   # pluma articulada
    t.cil((x,y,z),(x,y,z+h),1.1,c,"z",n=12); q=(x+L*math.cos(a),y+L*math.sin(a),z+h+2.4); t.vara((x,y,z+h),q,2.4,c); t.lin([q,(q[0],q[1],q[2]-5)],c=PAL,o=1,w=.9)
def dique(t,x0,x1,h,z,agua="#2f6f95"):
    """Dique abierto por la popa, visto por el hueco de la cubierta: pared de babor, fondo con agua y mamparo de proa."""
    d=(z-.6)*1.2/.707; yy=h-0; f=min(2*h-.6,d*.624/1.15); r=d*.332
    t.plana([(x0,-h,z+.05),(x1,-h,z+.05),(x1,h,z+.05),(x0,h,z+.05)],"#4b565b",1,.8)
    t.plana([(x0,-h+f,z+.06),(x1-r,-h+f,z+.06),(x1-r,h,z+.06),(x0,h,z+.06)],agua); t.lin(*[[(x0+3+i*6,-h+f+1.4+(i%2),z+.1),(x0+7+i*6,-h+f+1.4+(i%2),z+.1)] for i in range(max(0,int((x1-r-x0-6)/6)))],c="#dcebf5",o=.8,w=1)
    t.plana([(x1-r,-h+f,z+.07),(x1,-h,z+.07),(x1,h,z+.07),(x1-r,h,z+.07)],"#30393e")

# ---------- Ouragan ----------
t=mar(1.66,"our"); C="#9aa4a8"; CU="#877763"
D=[(0,1.5,9.6,9,8.4),(60,60,10.6,10,8.4),(104,102,10.2,8.8,9.4),(130,124,6.4,4,11.4),(149,138,.4,.3,14)]
p=casco(t,D,C,"#6d6a62"); numero(t,"9021",p,89,3,4,"#39434a",1.8)
t.plana([(1.5,-6,0),(.4,-6,8.4),(.4,6,8.4),(1.5,6,0)],"#2f6f95",1,.8)
for y in (-3.4,3.4): t.vara((120,y,10.8),(125,y,12.4),1.4,"#3d464c"); t.caja(117.4,121,y-1.3,y+1.3,10.4,12.4,C)
t.lin([(134,-2.8,12),(140,-1.4,13)],[(134,2.8,12),(140,1.4,13)],c=PAL,o=.9,w=1.1)
dique(t,.5,49,6.2,8.4)
# cubierta fija de vuelo, alta, con dos puntos; la isla va arrinconada a estribor
t.caja(50,104,-10.4,10.4,8.5,14.4,C,dx1=1.4); t.plana([(50.4,-10,14.5),(102,-10,14.5),(102,10,14.5),(50.4,10,14.5)],CU,1)
t.plana([(50,-7,8.8),(50,7,8.8),(50,7,13.4),(50,-7,13.4)],"#1b2124",1,.8)
t.mueve=(0,-2.6,0); pista(t,90,14.5,5.4,"4"); pista(t,65,14.5,6.4,"1"); t.mueve=(0,0,0)
for x in (56,74): lancha(t,x,11.2,9.6)
t.caja(82,102,4,11.4,14.4,20,C,dx0=.5,dx1=1.4,dy=.2); ojos(t,84,99,11.3,17.6,6,w=1.3); t.caja(86,101,3.6,11.8,20,25,C,dx0=.4,dx1=1.6,dy=.5); ojos(t,88,98.6,11.5,23.2,6,w=2); t.plana([(100.4,5,22.6),(100.4,10.6,22.6),(100.1,10.6,24),(100.1,5,24)],"#1c2327",1)
t.mueve=(0,7.6,0); mastil(t,92,25,45,1.9,[(.45,4.4),(.68,5.6),(.9,3)]); radar(t,92,36,4.4,2.6); t.mueve=(0,0,0); chimenea(t,78,84,7,11.2,14.4,20,C,.6,1,.4)
# plataforma desmontable sobre el dique
t.caja(18,43,-7.4,7.4,8.5,9.8,C); t.plana([(18.2,-7.2,9.85),(42.8,-7.2,9.85),(42.8,7.2,9.85),(18.2,7.2,9.85)],CU,1); pista(t,30.5,9.85,5.6,"2")
for x in (6,14,46): t.caja(x-1.6,x+1.6,7,9.4,8.5,10.6,"#a9b2b4")
lancha(t,8,-8,8.5)
guarda("v-eur-1-transporte.svg",t.svg("""Ouragan (T1 europeo, transporte). Cámara naval, 1,66 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: la popa es un DIQUE ABIERTO con agua entre dos brazos; encima, una plataforma suelta y una
     cubierta alta PARDA con círculos numerados; el puente, estrecho, va a ESTRIBOR. "9021".""",sombra(D)))

# ---------- Bahia (antes Siroco) ----------
t=mar(1.46,"bah"); C="#aab4b8"; CU="#5b6a66"
D=[(0,1.5,11,10.4,12),(96,96,11.7,11,12),(120,119,11.4,9.6,12.4),(148,142,6.8,4.2,14.6),(168,156,.4,.3,17.4)]
p=casco(t,D,C,"#6f7a7e"); numero(t,"40",p,122.5,4.4,5.6,"#f2f2ea",2.1); hueco(t,p,66,80,3.6,8.6); hueco(t,p,106,113,7.6,10.6)
t.plana([(1.3,-7,0),(.2,-7,8.6),(.2,7,8.6),(1.3,7,0)],"#39444a",1,.9); t.lin(*[[(1.3-.12*z,-7,z),(1.3-.12*z,7,z)] for z in (2.4,4.8,7)],c="#8a959a",o=.8,w=.8)
t.lin([(152,-3,15.4),(159,-1.6,16.4)],[(152,3,15.4),(159,1.6,16.4)],c=PAL,o=.9,w=1.1); t.caja(143,148,-3,3,14,16,C)
t.caja(98,139,-11,11,12.2,23,C,dx1=2.6,dy=.3); ojos(t,103,134,10.9,19.6,12,w=1.2); ojos(t,103,134,11,15.8,12,"#59646a",1.2)
t.caja(108,137.5,-10.6,10.6,23,28.4,C,dx0=.6,dx1=2.2,dy=.6); ojos(t,112,134,10.3,26.4,8,w=2.1); t.lin([(136.4,-8,26.4),(136.4,8,26.4)],c="#1c2327",o=1,w=2)
t.caja(112,130,-6,6,28.4,32,C,dx0=.5,dx1=1.4,dy=.5)
for y in (-8.2,8.2): bola(t,115,y,28.4,2.9,"#f2f5f4")
mastil(t,122,32,56,2.2,[(.4,5),(.62,7),(.86,3.4)]); radar(t,122,44,5.4,3.2); chimenea(t,101,108,-9.6,-4,23,30,C,.6,1,.5); chimenea(t,101,108,4,9.6,23,30,C,.6,1,.5)
puerta(t,97.8,-8.6,-.6,12.4,20.6,"#5b666b"); puerta(t,97.8,.6,8.6,12.4,20.6,"#5b666b")
t.plana([(2,-10.4,12.1),(95,-11,12.1),(95,11,12.1),(2,10.4,12.1)],CU,1)
t.plana([(54,-8,12.15),(93,-8,12.15),(93,8,12.15),(54,8,12.15)],"#4f5d59",1); pista(t,82,12.1,7); pista(t,60,12.1,7); nh(t,60,0,12.2,"#8f9b9f",.5)
t.lin([(50,-10.4,12.2),(50,10.4,12.2)],[(44,-10.4,12.2),(44,10.4,12.2)],c="#f1f1e6",o=.7,w=1)
t.caja(28,36,5.4,10.8,12.2,18,C,dx1=.6); ojos(t,29,35,10.8,15.8,3,w=1.4); grua(t,38,-6.6,12.2,8,15,-2.7)
pista(t,14,12.1,7)
guarda("v-eur-2-transporte.svg",t.svg("""Bahia, de la Marina de Brasil, antes Siroco (T2 europeo, transporte). Cámara naval, 1,46 px/m; manga y alto exagerados.
     Hecho con fotos. Identidad: bloque ALTO de lado a lado muy a proa, con DOS BOLAS BLANCAS, y detrás una
     cubierta plana larguísima y verdosa con tres círculos; compuerta en la popa. "40".""",sombra(D)))

# ---------- Mistral ----------
t=mar(1.24,"mis"); C="#a3adb1"; CU="#7d7466"; Z=19; I="#b7c0c3"
D=[(0,2,15,14,Z-3),(150,149,15.6,14.6,Z-3),(178,171,13.4,8.6,Z-3),(192,182,10.6,3.4,Z-3),(199,186,8,.4,Z-3)]
p=casco(t,D,C,CU); numero(t,"9013",p,128,5,5.6,"#39434a",2)
hueco(t,p,4,26,4,8.6); hueco(t,p,33,41,8,12.4); hueco(t,p,66,82,6.6,12.4); hueco(t,p,100,112,9,13)
t.plana([(1.6,-8,0),(.4,-8,9.4),(.4,8,9.4),(1.6,8,0)],"#39444a",1,.9)
cubierta(t,[(0,15.4),(172,16),(186,14),(199,9.4),(199,-9.4),(186,-14),(172,-16),(0,-15.4)],lambda x:Z,lambda x:3,CU,C)
t.lin([(3,-13.4,Z+.1),(170,-14,Z+.1),(184,-12.4,Z+.1)],[(3,6,Z+.1),(150,6,Z+.1),(188,3,Z+.1)],c="#f1f1e6",o=.85,w=1.1)
t.mueve=(0,-4,0)
for x in (180,152,124,94,64,32): heli(t,x,Z+.1,6.4,"#f1f1e6",1.2)
t.lin(*[[(x-9,0,Z+.2),(x+9,0,Z+.2)] for x in (180,152,124,94,64,32)],c="#f1f1e6",o=.8,w=.9)
nh(t,152,0,Z+.2,"#66716a",.4); nh(t,124,0,Z+.2,"#66716a",.8); nh(t,64,0,Z+.2,"#66716a",.6); t.mueve=(0,0,0)
t.plana([(3,-6,Z+.12),(17,-6,Z+.12),(17,7,Z+.12),(3,7,Z+.12)],"#5e584f",1,.9)
# isla a estribor, con dos mástiles
t.caja(80,140,6.6,15.6,Z,Z+9,I,dx0=.8,dx1=1.8,dy=.3); ojos(t,86,134,15.4,Z+5.4,14,w=1.3)
t.caja(104,139,6.2,16,Z+9,Z+15,I,dx0=.6,dx1=2.4,dy=.6); ojos(t,108,135,15.6,Z+12.9,9,w=2.1); t.lin([(137.4,7.6,Z+12.9),(137.4,14.6,Z+12.9)],c="#1c2327",o=1,w=2)
t.caja(112,134,7.4,14.8,Z+15,Z+18.6,I,dx0=.5,dx1=1.6,dy=.5)
t.prisma([(121,8.6,Z+18.6),(130,8.6,Z+18.6),(130,13.8,Z+18.6),(121,13.8,Z+18.6)],[(124,10.2,Z+32),(127.4,10.2,Z+32),(127.4,12.2,Z+32),(124,12.2,Z+32)],I); verga(t,125.7,11.2,Z+27,5); verga(t,125.7,11.2,Z+30,3); t.mueve=(0,11.2,0); radar(t,125.7,Z+32.4,4,2.8); t.mueve=(0,0,0); t.vara((125.7,11.2,Z+35),(125.7,11.2,Z+43),1.1,"#5c666c")
chimenea(t,92,102,7.6,14.4,Z+9,Z+17,I,1,2,.8)
t.prisma([(83,8.8,Z+9),(90,8.8,Z+9),(90,13.4,Z+9),(83,13.4,Z+9)],[(85,10.2,Z+22),(88,10.2,Z+22),(88,12,Z+22),(85,12,Z+22)],I); bola(t,86.5,11.1,Z+22,2.6,"#f2f5f4"); bola(t,109,11,Z+15,2.4,"#f2f5f4")
grua(t,74,12.6,Z,5,15,2.9)
guarda("v-eur-3-transporte.svg",t.svg("""Mistral (T3 europeo, transporte). Cámara naval, 1,24 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: CAJA ALTÍSIMA de cubierta corrida, como un portaviones corto, con SEIS CÍRCULOS para
     helicópteros; isla a estribor con DOS MÁSTILES y portones negros en el costado. "9013".""",sombra(D)))

# ---------- Berlin (suministros) ----------
t=mar(1.42,"ber"); C="#8f9ca4"; I="#a5b1b7"
D=[(0,2,11,10,10.4),(100,100,12,11,10.4),(136,134,11,8.8,11.4),(158,150,6.4,3.8,13.6),(174,161,.4,.3,16.6)]
p=casco(t,D,C,"#68736f"); numero(t,"1411",p,133,4.8,4.8,"#e9eeee",1.9); hueco(t,p,104,112,5,9)
t.lin([(158,-3,14),(166,-1.4,15.2)],[(158,3,14),(166,1.4,15.2)],c=PAL,o=.9,w=1.1); t.caja(146,154,-4.4,4.4,12.4,15.6,C,dx1=1); mastil(t,150,15.6,34,1.6,[(.6,3.4),(.85,2)])
# centro: contenedores de colores apagados y dos pórticos de trasiego
def porte(x):
    for y in (-8.4,8.4): t.caja(x-1.3,x+1.3,y-1.3,y+1.3,10.8,30,I)
    t.caja(x-1.3,x+1.3,-9.8,9.8,30,32.6,I)
    for s in (-1,1): t.lin([(x,s*9.8,31),(x+2.4,s*14.4,23),(x+1,s*10,14)],c="#1f2428",o=1,w=1.4)
def conten(x,cs):
    for i,c in enumerate(cs): y=-7+i*3.5; t.caja(x,x+9,y,y+3.1,10.8,14.2,c)
conten(131,("#7d8f86","#a9b0ac","#8c6f5c","#7d8f86")); grua(t,143,-6,12,7,13,2.8,"#d2b24a"); porte(127); conten(114,("#a9b0ac","#5f7d92","#7d8f86","#a9b0ac")); conten(103,("#7d8f86","#8c6f5c","#a9b0ac","#5f7d92")); porte(99); grua(t,96,6.6,10.8,8,15,.4,"#d2b24a")
# bloque de popa, alto y escalonado, con el puente delante
t.caja(40,92,-11.4,11.4,10.6,18.6,I,dx0=.6,dx1=1); ojos(t,46,88,11.4,15,12,w=1.2)
t.caja(50,91,-10.6,10.6,18.6,24.6,I,dx0=.6,dx1=1.4,dy=.4); ojos(t,54,87,10.4,22,10,w=1.2)
t.caja(66,90.5,-10,10,24.6,30,I,dx0=.6,dx1=2,dy=.6); ojos(t,69,87,9.7,28,8,w=2.1); t.lin([(89.4,-7.6,28),(89.4,7.6,28)],c="#1c2327",o=1,w=2)
t.caja(70,85,-6,6,30,33.4,I,dx0=.5,dx1=1.2,dy=.5); bola(t,82,7.4,30,2); bola(t,82,-7.4,30,2); mastil(t,77,33.4,55,2.2,[(.42,5.4),(.64,7),(.88,3.4)]); radar(t,77,44.6,5,3)
chimenea(t,53,63,-5.4,5.4,24.6,34,I,1,2.2,.8); bola(t,46,5,18.6,2.4); bola(t,46,-5,18.6,2.4); lancha(t,56,11.6,13)
puerta(t,40.2,-9.4,-.7,10.8,17.6); puerta(t,40.2,.7,9.4,10.8,17.6)
t.plana([(2,-10.2,10.5),(38,-10.8,10.5),(38,10.8,10.5),(2,10.2,10.5)],"#525c61",1); t.lin([(5,0,10.6),(36,0,10.6)],[(20,-8,10.6),(20,8,10.6)],c="#f1f1e6",o=.9,w=1); heli(t,20,10.5,8.4)
guarda("v-eur-2-suministro.svg",t.svg("""Clase Berlin (T2 europeo, buque de suministros). Cámara naval, 1,42 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: todo el bloque ALTO va a POPA y, delante, CONTENEDORES de colores entre dos pórticos de
     trasiego y grúas amarillas; mástil suelto en la proa. Gris azulado alemán. "1411".""",sombra(D)))
