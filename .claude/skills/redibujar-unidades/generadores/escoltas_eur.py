# Corbetas, fragatas y destructores de la rama europea, con las piezas navales de portaviones.py.
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/portaviones.py").read_text(encoding="utf8").split("# ---------- Kiev")[0],globals())
#--piezas--
PAL="#30373c"; HU="#22292d"
def ocho(x0,x1,h,q,z): return [(x0+q,-h,z),(x1-q,-h,z),(x1,-h+q,z),(x1,h-q,z),(x1-q,h,z),(x0+q,h,z),(x0,h-q,z),(x0,-h+q,z)]
def torre8(t,x0,x1,h,z0,x2,x3,h2,z1,c,q=.45): t.prisma(ocho(x0,x1,h,min(h,(x1-x0)/2)*q,z0),ocho(x2,x3,h2,min(h2,(x3-x2)/2)*q,z1),c)   # torre de ocho caras que se estrecha
BANDAS=lambda t:(1,-1) if hasattr(t,"op") else (1,)   # el modelo que gira (tools/barcos-360.py) lleva lo mismo a babor
def hueco(t,p,x0,x1,z0,z1,c=HU):
    for q in BANDAS(t): t.plana([(a,q*b,z) for a,b,z in (p(x0,z0),p(x1,z0),p(x1,z1),p(x0,z1))],c,1,.5)
def pista(t,x0,x1,h0,h1,z,r,c="#525b61",marca="#f1f1e6"):
    t.plana([(x0,-h0,z+.1),(x1,-h1,z+.1),(x1,h1,z+.1),(x0,h0,z+.1)],c); m=(x0+x1)/2; heli(t,m,z+.1,r,marca); t.lin([(x0+1.5,0,z+.2),(x1-1.5,0,z+.2)],[(m,-r*.6,z+.2),(m,r*.6,z+.2)],c=marca,o=.9,w=.9)
def oto(t,x,z,c,r=2.1,largo=7):   # cañón de cúpula: 76 o 100 mm
    t.vara((x+r*.6,0,z+r*.8),(x+largo,0,z+r*.8+largo*.2),1.5,"#4c565c"); domo(t,x,0,[(z,r),(z+r*.7,r),(z+r*1.2,r*.75),(z+r*1.5,r*.35)],c,1.15,16)
def facetado(t,x,z,c,s=1):   # cañón de carcasa furtiva
    t.vara((x+2*s,0,z+1.8*s),(x+9*s,0,z+3*s),1.5,"#59646a"); t.prisma([(x-3*s,-2.4*s,z),(x+2*s,-2.4*s,z),(x+4*s,0,z),(x+2*s,2.4*s,z),(x-3*s,2.4*s,z)],[(x-2*s,-1.1*s,z+3.4*s),(x+.6*s,-1.1*s,z+3.4*s),(x+1.8*s,0,z+2.9*s),(x+.6*s,1.1*s,z+3.4*s),(x-2*s,1.1*s,z+3.4*s)],c)
def cajas(t,x,z,n,c="#c6cdcb",L=5.2,paso=1.5):   # contenedores de misiles cruzados: unos miran a babor y otros a estribor
    for s,x0 in ((-1,x+n*paso/2),(1,x-n*paso/2)):
        for i in range(n):
            a=x0+i*paso*.95; t.prisma([(a,-s*L*.45,z+.2),(a+1.1,-s*L*.45,z+.2),(a+1.1,-s*L*.45,z+1.5),(a,-s*L*.45,z+1.5)],[(a,s*L*.55,z+1.5),(a+1.1,s*L*.55,z+1.5),(a+1.1,s*L*.55,z+2.8),(a,s*L*.55,z+2.8)],c)
def lanzador(t,x,y,z,c,s=1): # lanzador múltiple sobre peana (RAM, Sea Wolf, Sadral)
    t.cil((x,y,z),(x,y,z+1.1*s),.7*s,"#6b767c","z",n=10); t.caja(x-1.5*s,x+1.5*s,y-1.3*s,y+1.3*s,z+1.1*s,z+3.2*s,c,dx1=.4*s); t.plana([(x-1.5*s,y-1*s,z+1.4*s),(x-1.5*s,y+1*s,z+1.4*s),(x-1.5*s,y+1*s,z+2.9*s),(x-1.5*s,y-1*s,z+2.9*s)],HU,1)
def placa(t,x,y,z,a,h,c="#dfe5e6",ang=.2):   # cara de radar en el costado
    for q in BANDAS(t): t.plana([(x-a,q*y,z),(x+a,q*y,z),(x+a*.9,q*(y-h*ang),z+h),(x-a*.9,q*(y-h*ang),z+h)],c,1,.7)
def poste(t,x,z0,z1,vergas,c=PAL,w=1.8): t.vara((x,0,z0),(x,0,z1),w,c); [verga(t,x,0,z,h,c,1.4) for z,h in vergas]
def cierra(t,D,n,nota): guarda(n,t.svg(nota,sombra(D)))

# ---------- A69 D'Estienne d'Orves ----------
t=mar(2.72,"a69"); C="#a5aeb1"
D=[(0,1.5,4.2,3.7,3.6),(15,15,4.9,4.4,3.6),(15,15,4.9,4.4,5.2),(46,46,5.2,4.8,5.2),(62,60.5,4.3,3.2,5.8),(72,69,2.6,1.6,6.6),(80,75,.25,.2,7.6)]
p=casco(t,D,C,"#6c7579"); numero(t,"795",p,59.5,2.6,2.9,"#2e363a",1.8)
t.lin([(75,-1.6,7),(77.5,0,7.4),(75,1.6,7)],o=.7,w=.9); oto(t,65.5,6,"#c3cacb",1.9,6.4)
t.caja(36,59,-4.2,4.2,5.2,8.2,C,dx1=.8,dy=.2); ojos(t,39,56,4.1,7,7,w=1.1)
t.caja(46,57.5,-3.9,3.9,8.2,11,C,dx0=.3,dx1=1.3,dy=.3); ojos(t,47.5,55.5,3.7,10,5,w=1.8); t.caja(49,53.5,-1.6,1.6,11,12.4,C); bola(t,51.5,0,12.4,1.4)
bola(t,47.4,2.5,11,1); bola(t,47.4,-2.5,11,1)
mastil(t,43.5,8.2,25,1.5,[(.42,3.4),(.62,4.6),(.86,2.4)],-1); radar(t,43,16.8,2.9,1.7)
chimenea(t,34.5,41,-2.5,2.5,8,12.4,C,.5,1.4,.4)
cajas(t,30,5.2,2,L=6)
t.caja(17,27.5,-3.5,3.5,5.2,7.6,C,dx1=.4); ojos(t,18.5,26,3.5,6.5,4,w=1.1); t.caja(17.8,22,-1.5,1.5,7.6,10,"#8f999d",dx1=.6)   # lanzacohetes de 375 mm
for y in (-.75,0,.75): t.lin([(17.8,y,8.1),(17.8,y,9.6)],c=HU,o=1,w=1.7)
lancha(t,28,3.6,5.3); t.cil((8,-1.4,3.7),(8,1.4,3.7),1,"#7d878b","y",n=12); t.lin([(2,-3.4,3.7),(14,-4,3.7)],[(2,3.4,3.7),(14,4,3.7)],c="#f1f1e6",o=.7,w=.8)
cierra(t,D,"v-eur-1-corbeta.svg","""Aviso A69 D'Estienne d'Orves (T1 europeo, corbeta). Cámara naval, 2,72 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: la más pequeña; cañón de 100 mm de CÚPULA REDONDA en la proa, un solo bloque con mástil de
     celosía y chimenea detrás, contenedores de Exocet cruzados y popa baja con el lanzacohetes. "795".""")

# ---------- K130 Braunschweig ----------
t=mar(2.5,"k13"); C="#8c9aa3"
D=[(0,1.5,5.8,5,5),(25,25,6.4,5.6,5),(25,25,6.4,5.6,7.8),(63,62.5,6.2,5.2,7.8),(63,62.5,6.2,5.2,6.2),(77,74,3.9,2.4,7.2),(89,83.5,.3,.2,8.8)]
p=casco(t,D,C,"#626d73"); hueco(t,p,27,46,1.6,6.2,"#2a3136"); numero(t,"261",p,63.5,2.8,3,"#e9eeee",1.7)
oto(t,73.5,6.9,"#a9b6bc",1.9,6.6); t.caja(62.5,66.5,-3.2,3.2,6.2,8.6,C,dx1=.8); lanzador(t,64.4,0,8.6,"#9fabb1",.95)
torre8(t,43,62.5,5.9,7.8,45,60.5,4.9,13,C,.3); ojos(t,48,58,4.95,11.9,6,w=2); t.lin([(60.6,-3.4,11.9),(60.6,3.4,11.9)],c="#1c2327",o=1,w=1.8)
torre8(t,47,57,3.6,13,49.5,54.5,1.6,22.5,C); verga(t,52,0,17.5,6.4,"#8c9aa3",3); verga(t,52,0,20.5,4,PAL,1.6)
for y in (-4.6,4.6): bola(t,52,y,17.7,.95)
t.cil((52,0,22.5),(52,0,23.6),1.4,C,"z",n=12); t.caja(50.6,53.2,-3.4,3.4,23.6,26.2,"#5d696f"); t.lin([(52,0,26.2),(52,0,31)],c=PAL,o=1,w=1.1)
cajas(t,38.5,7.8,2,"#b9c3c5",7.4,1.7)
torre8(t,30,36.5,2.8,7.8,31.8,34.8,1.2,17,C); verga(t,33.3,0,13.6,4.4,PAL,1.7); bola(t,33.3,0,17,1.2); t.lin([(33.3,0,19),(33.3,0,24)],c=PAL,o=1,w=1)
t.caja(25.4,30,-4.6,4.6,7.8,9.6,C,dx0=.5); lanzador(t,27.6,0,9.6,"#9fabb1",.95); puerta(t,25,-3,3,5.2,7.6)
pista(t,1.5,24,5.2,5.9,5,4.7)
cierra(t,D,"v-eur-2-corbeta.svg","""K130 Braunschweig (T2 europeo, corbeta). Cámara naval, 2,5 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: DOS TORRES en pirámide, la de proa con el radar cuadrado encima; HUECO NEGRO en el costado,
     lanzadores RAM delante y detrás, y misiles RBS15 cruzados entre las torres. Gris azulado alemán. "261".""")

# ---------- Tamandaré ----------
t=mar(2.17,"tmd"); C="#a3aaa7"; RJ="#8a4c40"
D=[(0,1.5,7,6.2,6.4),(26,26,7.8,7,6.4),(26,26,7.8,7,7.6),(74,73,7.6,6.4,7.8),(92,88,4.8,3,9),(107,100,.3,.2,10.8)]
p=casco(t,D,C,"#6f7774"); hueco(t,p,42,62,1.8,5.6,"#262c2e"); numero(t,"200",p,79,3.4,3.7,"#f2f2ea",2)
t.plana([(80,-5.4,8.4),(90,-4,9),(90,4,9),(80,5.4,8.4)],RJ,.9); oto(t,88.5,8.9,"#b9c0bc",2.1,7.4); celdas(t,76,82,2.8,8.2,3,4)
torre8(t,54,76,7.2,7.7,56,73.5,6.2,14.5,C,.3); ojos(t,60,71,6.2,13.2,6,w=2.1); t.lin([(73.6,-4.2,13.2),(73.6,4.2,13.2)],c="#1c2327",o=1,w=1.9)
t.caja(56,71,-4.6,4.6,14.5,17,C,dx0=.4,dx1=1.4,dy=.5); bola(t,57.6,4.4,14.5,1.5); bola(t,57.6,-4.4,14.5,1.5)
torre8(t,59,69,3.8,17,61.5,66.5,2,25,C); placa(t,64,3.6,18.6,2,4.6,"#e4e9e8",.2); torre8(t,60.5,67.5,3,25,61.5,66.5,2.4,27.4,"#7c8684"); bola(t,64,0,27.4,1.6); t.lin([(64,0,30.4),(64,0,37)],[(64,-2.6,33),(64,2.6,33)],c=PAL,o=1,w=1.2)
t.caja(27,54,-7.2,7.2,7.6,12.4,C,dx0=.6,dy=.7); ojos(t,31,52,6.8,10.4,8,w=1.2); t.plana([(43,-5.6,12.45),(53,-5.6,12.45),(53,5.6,12.45),(43,5.6,12.45)],RJ,.85); cajas(t,49,12.4,2,"#c3cac6",7.6,1.7)
chimenea(t,35,43,-3.6,3.6,12.4,18.6,C,1,2,.8); poste(t,33,12.4,26,[(20,4),(23,2.6)]); lanzador(t,29.6,0,12.4,"#b9c0bc",1.05)
puerta(t,27.2,-5,5,7.8,11.8,"#59625f")
pista(t,1.5,26,6.2,7,6.4,5.6,RJ)
cierra(t,D,"v-eur-3-corbeta.svg","""Tamandaré, de la Marina de Brasil (T3 europeo, corbeta). Cámara naval, 2,17 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: CUBIERTA DE VUELO ROJIZA con el círculo claro; torre de caras inclinadas con las placas del
     radar a la vista, hueco negro en el costado y mástil fino a popa. "200".""")

# ---------- Type 22 / Greenhalgh ----------
t=mar(1.86,"t22"); C="#939ca0"
D=[(0,2,6.2,5.5,6.4),(27,27,7,6.4,6.4),(92,91,7.2,6.6,7),(112,108,5.2,3.6,8.4),(131,122,.3,.2,11)]
p=casco(t,D,C,"#667075"); numero(t,"46",p,106,3.8,4.2,"#f2f2ea",2)
# cuatro Exocet en la proa: no lleva cañón grande
for y in (-2.7,-.9,.9,2.7): t.prisma([(109,y-.75,8.4),(110.4,y-.75,8.4),(110.4,y+.75,8.4),(109,y+.75,8.4)],[(114.6,y-.75,11.2),(116,y-.75,10.2),(116,y+.75,10.2),(114.6,y+.75,11.2)],"#c8cfce")
t.caja(98,106,-4,4,7.2,10,C,dx1=.8); lanzador(t,102,0,10,"#aab3b6",1.2)
t.caja(70,98,-6.6,6.6,6.8,13,C,dx1=1); ojos(t,74,94,6.65,10.6,9,w=1.2); t.caja(80,96,-6,6,13,17,C,dx0=.4,dx1=1.8,dy=.5); ojos(t,82,93,5.7,15.5,7,w=2); t.lin([(95,-4,15.5),(95,4,15.5)],c="#1c2327",o=1,w=1.8)
bola(t,90,0,17,2.2); torre8(t,79.5,86.5,2.6,17,81.5,84.8,1.2,30,C); radar(t,83,30.4,5,3.2); verga(t,83,0,25,5.6); verga(t,83,0,28,3.6); t.lin([(83,0,33.6),(83,0,38)],c=PAL,o=1,w=1.1)
lancha(t,64,6,7.2)
t.caja(48,69,-6,6,6.6,12.4,C); chimenea(t,54,66,-4.4,4.4,12.4,19.6,C,1,2.4,.7); ojos(t,57,63,3.9,16.6,3,"#59636a",1.3)
mastil(t,49.5,12.4,32,2.1,[(.5,4.6),(.75,3)],0,"#15191b",1.7)
t.caja(28,48,-6.4,6.4,6.4,13.4,C,dx0=.4); ojos(t,31,45,6.45,10.8,6,w=1.2); bola(t,43,0,13.4,2); lanzador(t,34,0,13.4,"#aab3b6",1.2); puerta(t,28,-4.8,4.8,6.7,12.4)
pista(t,1.8,27,5.4,6.2,6.4,5.6)
cierra(t,D,"v-eur-1-fragata.svg","""Type 22, como la Greenhalgh brasileña (T1 europeo, fragata). Cámara naval, 1,86 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: SIN CAÑÓN en la proa, sino cuatro cajones de Exocet en fila; lanzadores Sea Wolf delante y
     sobre el hangar; dos mástiles, el de popa NEGRO, y chimenea ancha en medio. "46".""")

# ---------- FREMM Aquitaine ----------
t=mar(1.72,"fre"); C="#c5cdcf"
D=[(0,2,8.2,7.6,7.4),(33,33,9.4,8.8,7.4),(33,33,9.4,8.8,8.4),(100,98,9.2,8,8.8),(124,119,5.4,3.4,10.4),(142,133,.3,.2,12.8)]
p=casco(t,D,C,"#737d82"); numero(t,"650",p,111,4,4.4,"#39434a",2)
facetado(t,122,10.2,C,1.05); celdas(t,103,115,3.8,9.2,6,4,"#9aa4a8")
t.caja(34,102,-9.1,9.1,8.5,14.6,C,dx0=.6,dx1=2,dy=1); hueco(t,lambda x,z:(x,9.2-(z-8.5)*.165,z),66,75,9.2,13.4); ojos(t,38,62,8.4,12.4,8,"#59646a",1.2)
torre8(t,82,101,7.8,14.6,83,97.5,6.4,20,C,.3); ojos(t,86,95,6.6,18.6,6,w=2.1); t.lin([(97.8,-4.4,18.6),(97.8,4.4,18.6)],c="#1c2327",o=1,w=1.9)
torre8(t,85,96,4.2,20,87.5,93.5,2.4,29.5,C); domo(t,90.5,0,[(29.5,2.2),(31,2.7),(33,2.3),(34,1)],"#dfe5e6",n=14)   # radar Herakles en la cima
torre8(t,75,81,2.6,14.6,76.8,79.2,1,34,C); t.vara((78,0,34),(78,0,50),1.4,"#5c676d"); verga(t,78,0,31,4.6); verga(t,78,0,36,3); verga(t,78,0,42,1.8)
cajas(t,69,14.6,2,"#cfd6d6",9,1.8)
chimenea(t,52,64,-4.8,4.8,14.6,21,C,1.6,2.4,1.2); t.caja(38,48,-4,4,14.6,17,C,dx0=.6,dx1=.8,dy=.6); bola(t,44,0,17,1.7)
puerta(t,34.3,-7,-.5,8.7,13.8,"#5d686d"); puerta(t,34.3,.5,7,8.7,13.8,"#5d686d")
pista(t,2,32.5,7.2,8.4,7.4,7.4)
cierra(t,D,"v-eur-2-fragata.svg","""FREMM Aquitaine (T2 europeo, fragata). Cámara naval, 1,72 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: gris MUY CLARO y costados lisos de una pieza; torre baja con el radar redondo encima y, justo
     detrás, un MÁSTIL FINÍSIMO y muy alto; cañón facetado y hangar doble. "650".""")

# ---------- FDI Amiral Ronarc'h ----------
t=mar(1.95,"fdi"); C="#a4aeb2"
D=[(0,1,7,7.8,6.8),(30,30,7.8,8.8,6.8),(30,30,7.8,8.8,8),(84,85,7.4,8.4,8.2),(104,108,4.4,5,8.8),(117,124,.5,.4,9.4)]
p=casco(t,D,C,"#69747a"); numero(t,"660",p,93,3.4,3.9,"#39434a",2)
facetado(t,101,8.8,C,.95); celdas(t,88,95,3.2,8.5,4,4,"#8c979c")
t.caja(31,88,-7.4,7.4,8.1,13.4,C,dx0=.4,dx1=2.6,dy=1.1); L=lambda x,z:(x,7.45-(z-8.1)*.21,z); hueco(t,L,52,60,8.8,12.6); t.lin([L(34,10.8),L(50,10.8)],[L(62,10.8),L(84,10.8)],o=.4,w=.8)
torre8(t,69,87,6.6,13.4,70.5,84.5,5.6,17.6,C,.3); ojos(t,73,82.5,5.8,16.4,6,w=2.1); t.lin([(84.8,-3.8,16.4),(84.8,3.8,16.4)],c="#1c2327",o=1,w=1.9)
# mástil único: pirámide con las cuatro caras del Sea Fire
torre8(t,70.5,83.5,5.2,17.6,74.5,80,2.2,33,C); placa(t,77,4.8,20,2.7,6.4,"#e6ebec",.19); t.plana([(71.3,-2.6,20),(71.3,2.6,20),(73,2,26.4),(73,-2,26.4)],"#cfd6d8",1,.7)
torre8(t,74.8,79.7,2.2,33,76.2,78.4,.9,38,"#87939a"); t.vara((77.3,0,38),(77.3,0,49),1.3,"#5c676d"); verga(t,77.3,0,41,2.6); verga(t,77.3,0,45,1.6)
cajas(t,64.5,13.4,2,"#c9d0d1",8,1.7); chimenea(t,46,56,-4,4,13.4,18,C,1.4,2,1); lanzador(t,36,0,13.4,"#b9c2c5",1.2); bola(t,41.5,0,13.4,1.5)
puerta(t,31.2,-5.4,5.4,8.2,12.8,"#59646a")
pista(t,1.8,29.6,6.2,7.1,6.8,6.4)
cierra(t,D,"v-eur-3-fragata.svg","""FDI Amiral Ronarc'h (T3 europeo, fragata). Cámara naval, 1,95 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: PROA INVERTIDA que avanza bajo el agua; una sola PIRÁMIDE alta con las placas claras del
     radar y una aguja encima; costados que se cierran hacia arriba. "660".""")

# ---------- Type 42 ----------
t=mar(1.93,"t42"); C="#a6afb3"
D=[(0,2,6,5.3,6),(25,25,6.8,6.2,6),(25,25,6.8,6.2,6.8),(84,83,6.9,6.2,7.2),(105,101,5,3.4,8.6),(125,116,.3,.2,11)]
p=casco(t,D,C,"#6c767b"); numero(t,"92",p,97,3.6,4.2,"#2c3438",2)
mk45(t,107,8.8,"#bcc4c6",.85)
t.caja(89,95,-3,3,7.4,8.8,C); t.cil((92,0,8.8),(92,0,11.4),1.5,"#c0c8ca","z",n=12)   # Sea Dart, con sus dos misiles
for y in (-1.6,1.6): t.vara((90.4,y,11),(95,y,14.4),2.6,"#f0f2ee"); t.vara((94.6,y,14.1),(96,y,15.1),1.6,"#c8372c")
t.caja(62,88,-6.3,6.3,7,12.6,C,dx1=1.2); ojos(t,66,84,6.35,10.4,8,w=1.2); t.caja(72,86,-5.8,5.8,12.6,16.4,C,dx0=.4,dx1=1.8,dy=.5); ojos(t,74,83.6,5.5,15,6,w=2); t.lin([(85.2,-3.8,15),(85.2,3.8,15)],c="#1c2327",o=1,w=1.8)
bola(t,80,0,16.4,3.3,"#eef1ef")
torre8(t,68.5,75,2.4,16.4,70.4,73.2,1.1,29,C); radar(t,71.8,29.4,6.2,4.2,"#343c41"); verga(t,71.8,0,25,5.4); t.lin([(71.8,0,33.8),(71.8,0,38.5)],c=PAL,o=1,w=1.1)
lancha(t,55,6,7.4)
t.caja(44,62,-5.6,5.6,6.9,11.6,C); chimenea(t,50.5,61,-4.2,4.2,11.6,20,C,1.2,2.4,.8); ojos(t,53,58.6,3.7,16.4,3,"#59636a",1.3)
torre8(t,44.6,49.4,1.9,11.6,46,48.2,.9,33,"#262c30"); verga(t,47,0,26,4.2); verga(t,47,0,30,2.6); t.lin([(47,0,33),(47,0,38)],c=PAL,o=1,w=1.1)
t.caja(26,44,-6,6,6.8,12.8,C,dx0=.4); ojos(t,29,41,6.05,10.2,5,w=1.2); bola(t,36.5,0,12.8,3.3,"#eef1ef"); puerta(t,26,-4.4,4.4,7,12)
pista(t,1.8,25,5.2,6,6,5.4)
cierra(t,D,"v-eur-1-destructor.svg","""Type 42 (T1 europeo, destructor). Cámara naval, 1,93 px/m; manga y alto exagerados. Hecho con fotos del HMS Liverpool.
     Identidad: DOS BOLAS BLANCAS enormes, una sobre el puente y otra sobre el hangar; lanzador doble Sea
     Dart a proa con sus misiles; radar de rejilla en el mástil, chimenea gruesa y mástil negro a popa. "92".""")

# ---------- Type 45 Daring ----------
t=mar(1.62,"t45"); C="#b1babd"
D=[(0,2,8.6,8,7.6),(30,30,9.8,9.2,7.6),(30,30,9.8,9.2,9),(106,104,9.8,8.6,9.4),(130,125,6,4,11),(152,142,.3,.2,13.6)]
p=casco(t,D,C,"#707a7f"); numero(t,"32",p,120,4.6,5,"#39434a",2.1)
facetado(t,131,11,C,1.1); t.caja(111,125,-5.6,5.6,9.8,12.2,C,dx0=.6,dx1=.8,dy=.4); celdas(t,112.4,123.6,4.4,12.25,6,4,"#e2e7e7","#59646a")
t.caja(76,112,-9,9,9.2,15.4,C,dx1=2.6,dy=.8); ojos(t,80,106,8.5,13,10,"#59646a",1.2)
torre8(t,88,110,7.6,15.4,89,106.5,6.6,20.4,C,.3); ojos(t,92,104,6.8,19,7,w=2.1); t.lin([(106.8,-4.6,19),(106.8,4.6,19)],c="#1c2327",o=1,w=1.9)
for y in (-6,6): bola(t,87,y,15.6,2)
# torre del Sampson: pirámide altísima con la bola en la punta
torre8(t,88.5,103,5.6,20.4,92.5,99.5,2.9,38,C); t.plana([(89.6,-3,24),(89.6,3,24),(92.2,1.9,36.5),(92.2,-1.9,36.5)],"#39434a",1,.6); t.cil((96,0,38),(96,0,39.4),2.6,"#7c878c","z",n=14); bola(t,96,0,39.2,4,"#e9edec")
poste(t,79,15.4,41,[(31,3.4),(35,2.4)],"#1f2529",2)
for y in (-7.4,7.4): t.cil((71,y,10),(71,y,13.6),1.5,"#eef1f0","z",n=10); domo(t,71,y,[(13.6,1.5),(15,1)],"#eef1f0",n=10)
torre8(t,57,72,5.8,9.2,60.5,68.5,3.6,24.6,C,.3); torre8(t,60,69,3.9,24.6,60.6,68.4,3.4,28.6,NG,.3)
t.caja(31,58,-9,9,9,16.4,C,dx0=.8,dx1=1,dy=.8); ojos(t,35,54,8.5,13.4,7,"#59646a",1.2)
torre8(t,44,54,4,16.4,46.4,51.6,2.6,22.4,C); t.caja(46.6,50.4,-7,7,22.4,28.4,"#23292d",dx1=1)   # la losa negra del radar de vigilancia
t.lin([(46.6,-6.2,25.4),(46.6,6.2,25.4)],c="#6b777d",o=.8,w=.8)
puerta(t,31.3,-6.8,6.8,9.2,15.4,"#5d686d")
pista(t,2,29.6,7.6,8.8,7.6,7.4)
cierra(t,D,"v-eur-2-destructor.svg","""HMS Daring, Type 45 (T2 europeo, destructor). Cámara naval, 1,62 px/m; manga y alto exagerados. Hecho con fotos.
     Identidad: PIRÁMIDE ALTÍSIMA rematada por una BOLA (radar Sampson), chimenea con corona negra y, a popa,
     la LOSA NEGRA del radar de vigilancia; bloque de celdas claras delante del puente. "32".""")

# ---------- River (casco Type 26) ----------
t=mar(1.62,"riv"); C="#8e999e"
D=[(0,2,9,8.4,8),(34,34,9.8,9.2,8),(34,34,9.8,9.2,9),(108,106,9.6,8.4,9.6),(131,126,5.8,3.8,11.4),(151,142,.3,.2,14)]
p=casco(t,D,C,"#5d676c"); hueco(t,p,72,88,3.4,8.2,"#2b3236")
facetado(t,130,11.4,C,1.25); celdas(t,113,124,4,10.4,6,4,"#aab4b7")
t.caja(35,112,-9.3,9.3,9.2,17,C,dx0=.8,dx1=3.4,dy=1.1); S=lambda x,z:(x,9.35-(z-9.2)*.141,z); ojos(t,92,107,8.7,13.6,6,"#59646a",1.2); t.lin([S(37,13),S(90,13)],o=.35,w=.8)
for x in (42,52,62): t.plana([S(x,10.4),S(x+4.4,10.4),S(x+4.4,14.4),S(x,14.4)],"#5a656b",1,.5)
torre8(t,86,111,7.6,17,88,107,6.6,21.6,C,.3); ojos(t,92,104.5,6.8,20.2,7,w=2.1); t.lin([(107.2,-4.6,20.2),(107.2,4.6,20.2)],c="#1c2327",o=1,w=1.9)
# mástil integrado, ancho, con las placas del SPY-7
torre8(t,88,106,6,21.6,91,102,4.2,31,C,.35); placa(t,97,5.7,22.8,3.6,7,"#e2e7e8",.2); t.plana([(88.9,-3.2,23),(88.9,3.2,23),(90.7,2.7,30),(90.7,-2.7,30)],"#ccd3d5",1,.7)
torre8(t,90,103,4.6,31,92.4,100.4,3,34,C,.4); torre8(t,93.5,99.5,2.2,34,95.2,98,1,43,C); verga(t,96.6,0,38,3.6); bola(t,96.6,0,43,1.8); 
for y in (-4,4): bola(t,86.6,y,17,1.9)
chimenea(t,70,83,-5,5,17,25,C,2,2.6,1.2)
H=[(0,1),(.16,.62),(.4,.74),(.34,.34),(.68,.44),(.62,.2),(.96,.02),(.5,-.34),(.54,-.52),(.08,-.46),(.05,-.95)]   # hoja de arce, como en las chimeneas canadienses
g=lambda u,v:(76.4+u*2.7,4.35-(v*2.7+3.9)*.15+.25,20.9+v*2.7); t.plana([g(u,v) for u,v in H]+[g(-u,v) for u,v in H[::-1]],"#d2222b",1)
for x in (63,53): mastil(t,x,17,35,1.4,[(.6,1.8),(.8,1.4)],0,"#1b2024",1.7)
cajas(t,45,17,2,"#bcc5c7",9,1.8); lanzador(t,38.5,0,17,"#aab4b7",1.3)
puerta(t,35.4,-7,7,9.4,15.8,"#4a555b")
pista(t,2,33.6,8,9,8,8)
cierra(t,D,"v-eur-3-destructor.svg","""Clase River, de la Marina de Canadá (T3 europeo, destructor). Cámara naval, 1,62 px/m; manga y alto exagerados. Aún en
     construcción: casco y proporciones, de las láminas del Type 26 británico; el mástil con SPY-7, aproximado.
     Identidad: torre ancha con las placas claras del radar, DOS MÁSTILES NEGROS finos en fila hacia popa y
     la HOJA DE ARCE roja en la chimenea. Más oscuro que el Type 45.""")
