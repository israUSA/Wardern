# Portaviones de la rama europea, con las piezas de portaviones.py.
import pathlib
_g=pathlib.Path(".claude/skills/redibujar-unidades/generadores/portaviones.py").read_text(encoding="utf8")
exec(_g.split("# ---------- Kiev")[0]+_g.split("# ===== Americanos")[1].split("\n",1)[1].split("# ---------- Kitty Hawk")[0],globals())
#--piezas--
RAF=[(1,0),(.87,.045),(.76,.06),(.71,.2),(.67,.2),(.65,.075),(.56,.1),(.2,.5),(.1,.5),(.08,.1),(0,.06)]          # Rafale: delta con canard
A4=[(1,0),(.86,.06),(.6,.08),(.3,.5),(.18,.5),(.2,.08),(.08,.07),(.0,.22),(-.05,.22),(0,.05)]                   # A-4 Skyhawk
ALA=[(1,0),(.12,.5),(.0,.46),(.22,.2),(.0,.08),(.08,0)]                                                           # dron furtivo
def banda(t,A,B,z,c,cats=(),cables=(.14,.19,.24),deflector=3.4):
    """Pista oblicua con sus cables y las catapultas que se le pidan: cats=[(popa,proa), ...] en metros."""
    Q=lambda q,v:(*punto(A,B,q,v),z+.1)
    t.plana([Q(0,0),Q(1,0),Q(1,1),Q(0,1)],c)
    t.lin([Q(0,.05),Q(1,.05)],[Q(0,.94),Q(1,.94)],[Q(1,.05),Q(1,.94)],c="#ffffff",o=.95,w=1.3)
    t.lin(*[[Q(q/13+.02,.5),Q(q/13+.062,.5)] for q in range(12)],c="#ffffff",o=1,w=1.5)
    t.lin(*[[Q(q,.08),Q(q,.91)] for q in cables],c="#07090a",o=1,w=1.2)
    for a,b in cats:
        a,b=(*a,z+.15),(*b,z+.15); t.lin([a,b],c="#aeb8bd",o=.95,w=1.8); t.lin([a,b],c="#0c0f11",o=1,w=.6); x,y,_=a; k=deflector
        t.plana([(x-4,y-k,z+.2),(x-1.6,y-k,z+.2),(x-1.6,y+k,z+.2),(x-4,y+k,z+.2)],"#7d888e",1,.5)
    return Q
def ocho(x0,x1,y,h,q,z): return [(x0+q,y-h,z),(x1-q,y-h,z),(x1,y-h+q,z),(x1,y+h-q,z),(x1-q,y+h,z),(x0+q,y+h,z),(x0,y+h-q,z),(x0,y-h+q,z)]
def piso(t,x0,x1,y,h,z0,x2,x3,h2,z1,c,q=.45): t.prisma(ocho(x0,x1,y,h,h*q,z0),ocho(x2,x3,y,h2,h2*q,z1),c)
def franja(t,x0,x1,y0,y1,z,c="#e9bd1e"): t.plana([(x0,y0,z+.12),(x1,y0,z+.12),(x1,y1,z+.12),(x0,y1,z+.12)],c)   # borde amarillo de popa
def lad(y,z0,k=0): return lambda u,v:(u,y-(v-z0)*k,v)

# ---------- São Paulo (antes Foch) ----------
C="#9aa3a6"; CU="#66605a"; I="#b4bcbe"
E_=[(0,13),(8,16.5),(74,17.5),(82,25),(154,25),(162,18.5),(205,17),(238,13.5),(262,10.5)]; W_=[(262,-10.5),(238,-14),(214,-16.5),(190,-28),(170,-31),(48,-25),(18,-17.5),(0,-14)]
t,p=buque("spa",.985,C,CU,17,E_,W_,[(0,6,12.6,10.5),(30,30,15,13.6),(172,170,15.8,14.2),(215,210,13.6,10.6),(244,234,10.6,5.4),(262,248,8.6,.4)]); Z=17
huecos(t,p,((40,58),(150,166)),5,10.5); franja(t,.6,6.5,-13.6,12.6,Z)
Q=banda(t,((6,-14.5),(6,6.5)),((186,-28.5),(186,-9.5)),Z,"#4f4a46",(((158,-19.5),(208,-15.5)),((204,1),(254,-1.5))))
t.lin([(8,14,Z+.15),(74,15.4,Z+.15)],[(164,16,Z+.15),(236,11.6,Z+.15)],c="#e0c04a",o=.95,w=1.2)
cifra(t,"12",240,4.2,Z,8.6,1.8)
t.plana([(166,7,Z+.1),(182,7,Z+.1),(182,16,Z+.1),(166,16,Z+.1)],"#857e75",1,.8); t.plana([(60,17.6,Z+.1),(74,17.6,Z+.1),(74,24.5,Z+.1),(60,24.5,Z+.1)],"#857e75",1,.8)
AC="#c6ced0"
avion(t,206,5,Z,-4,A4,15,11,AC,1,None); avion(t,160,-19,Z,4,A4,15,11,AC,1,None)
for x in (228,216): avion(t,x,10.5,Z,-70,A4,14,10,AC,1,None)
# isla clásica: puente escalonado, chimenea inclinada y mástil de celosía muy alto
t.caja(98,148,16.4,24.6,Z,Z+7.5,I,dx0=.6,dx1=1.4,dy=.3); ojos(t,102,144,24.5,Z+4.8,12,w=1.2)
t.caja(120,147,16,25,Z+7.5,Z+13.5,I,dx0=.6,dx1=2,dy=.6); ojos(t,123,144,24.6,Z+11.6,7,w=2); t.caja(126,143,17,24,Z+13.5,Z+18,I,dx0=.6,dx1=1.8,dy=.6); ojos(t,128,141,23.7,Z+16.2,4,w=1.8)
t.mueve=(0,20.5,0); mastil(t,133,Z+18,Z+44,2.3,[(.34,6),(.55,8),(.8,4)]); radar(t,133,Z+30,5.6,4); t.mueve=(0,0,0)
chimenea(t,108,120,17,24,Z+7.5,Z+18,I,2.4,1,.8); bola(t,102.5,20.5,Z+7.5,4.6,"#eef1ef")
for x in (90,76,62,48,34): avion(t,x,11.5,Z,-64,A4,14.5,10.5,AC,1,None)
ka(t,20,-6,Z,"#dfe4e2")
guarda("v-eur-1-portaviones.svg",t.svg("""São Paulo, antes Foch (T1 europeo, portaviones). Cámara naval, 0,985 px/m; manga y alto algo exagerados. Hecho con fotos.
     Identidad: cubierta PARDA y gastada con la POPA AMARILLA; isla clásica en medio con MÁSTIL DE CELOSÍA muy alto,
     chimenea y una BOLA BLANCA grande detrás; A-4 Skyhawk pequeños. "12".""",[(8,16),(172,18),(236,13),(246,0),(8,0)]))

# ---------- Charles de Gaulle ----------
C="#aab3b6"; CU="#3f4549"; I="#c2cacc"
E_=[(0,14),(8,18.5),(58,19.5),(66,27),(204,27.5),(214,20),(240,15.5),(259,12.5)]; W_=[(259,-12.5),(240,-16.5),(222,-20),(204,-35),(186,-37.5),(62,-32),(26,-20),(0,-14.5)]
t,p=buque("cdg",.98,C,CU,18.5,E_,W_,[(0,6,13,11),(30,30,15.6,14),(170,168,16,14.6),(212,207,14,11),(240,230,11.4,6),(259,246,10,.4)]); Z=18.5
huecos(t,p,((74,96),(104,126)),6,12.5); franja(t,.6,6,-14,13.4,Z)
Q=banda(t,((6,-15.5),(6,6)),((200,-34),(200,-13.5)),Z,"#33393d",(((150,-23),(218,-19)),((184,2.5),(252,-1.5))))
t.lin([(60,12,Z+.15),(150,12,Z+.15),(196,8,Z+.15)],c="#e9bd1e",o=.95,w=1.2); cifra(t,"91",240,5,Z,9.4,1.9)
for a,b in ((78,96),(108,126)): ascensor(t,a,b,16,27,Z+.1,"#565e63")
RC="#b9c6cc"
avion(t,186,2,Z,-3,RAF,17.5,13,RC,1,None); avion(t,150,-22.5,Z,4,RAF,17.5,13,RC,1,None)
for x in (228,214): avion(t,x,11,Z,-70,RAF,16.5,12,RC,1,None)
# isla muy a proa, blanca y escalonada, con dos esferas: no tiene chimenea (es nuclear)
t.plana([(140,10,Z+.15),(168,10,Z+.15),(176,18,Z+.15),(150,18,Z+.15)],"#0a0d0f",.35)
t.prisma([(150,17,Z),(188,17,Z),(192,20,Z),(192,27,Z),(150,27,Z)],[(152,17.8,Z+11),(185,17.8,Z+11),(188.4,20.4,Z+11),(188.4,26.2,Z+11),(152,26.2,Z+11)],I); ojos(t,155,186,26.7,Z+5,8,"#59646a",1.2)
t.prisma([(158,16.4,Z+11),(189,16.4,Z+11),(192,19.6,Z+11),(192,27.6,Z+11),(158,27.6,Z+11)],[(159,17.2,Z+16.5),(186,17.2,Z+16.5),(189,20,Z+16.5),(189,26.8,Z+16.5),(159,26.8,Z+16.5)],I); ojos(t,161,188,27.2,Z+14.4,8,w=2.1); t.lin([(191,19.8,Z+14.4),(191,26.4,Z+14.4)],c="#1c2327",o=1,w=1.9)
piso(t,161,182,22,4.6,Z+16.5,163,180,3.8,Z+23,I); ojos(t,165,178,26.2,Z+20.6,4,w=1.7)
bola(t,161,24,Z+16.5,2.6,"#f2f5f4"); piso(t,166,177,22,3.4,Z+23,169,174,1.8,Z+35,I); bola(t,180,22,Z+23,2.4,"#f2f5f4"); bola(t,164.6,22,Z+23,2.4,"#f2f5f4")
for z,h in ((Z+29,5.4),(Z+33,7)): verga(t,171.5,22,z,h,PAL if "PAL" in globals() else "#30373c",1.7)
t.vara((171.5,22,Z+35),(171.5,22,Z+50),1.3,"#5c666c"); verga(t,171.5,22,Z+40,3.6); verga(t,171.5,22,Z+45,2.2)
for x in (138,): avion(t,x,20.5,Z,-64,RAF,16.5,12,RC,1,None)
hawkeye(t,66,18,Z,-80)
for x in (44,30,16): avion(t,x,12.5,Z,-64,RAF,16.5,12,RC,1,None)
guarda("v-eur-2-portaviones.svg",t.svg("""Charles de Gaulle (T2 europeo, portaviones). Cámara naval, 0,98 px/m; manga y alto algo exagerados. Hecho con fotos.
     Identidad: isla MUY A PROA, clara, sin chimenea (es nuclear) y con ESFERAS BLANCAS; dos ascensores detrás de ella;
     Rafale en delta, un E-2 y la franja amarilla de popa. "91" en la cubierta.""",[(8,17),(172,19),(236,14),(246,0),(8,0)]))

# ---------- France Libre (PANG) ----------
C="#b4bbbe"; CU="#6c7173"; I="#ccd3d5"
E_=[(0,18),(8,24),(52,26),(60,35),(214,35),(226,27),(250,21),(285,19),(304,17),(310,13)]; W_=[(310,-13),(304,-17),(270,-20),(254,-24),(236,-42),(222,-46),(84,-46),(70,-36),(30,-25),(0,-20)]
t,p=buque("frl",.83,C,CU,22,E_,W_,[(0,8,18,15),(40,40,21,18.4),(200,198,22,19),(246,241,19,14.4),(284,276,16.6,8),(310,297,12.6,.4)]); Z=22
huecos(t,p,((98,124),(156,180)),7,15); franja(t,.8,6,-19,16.5,Z)
Q=banda(t,((6,-19),(6,7)),((234,-43),(234,-18)),Z,"#595e60",(((140,-20),(234,-23)),((206,3),(300,-2))))
t.lin([(56,11,Z+.15),(190,11,Z+.15),(206,6,Z+.15)],c="#e9bd1e",o=.95,w=1.2)
for a,b in ((100,124),(156,180)):   # ascensores con su marco amarillo
    t.plana([(a,17,Z+.1),(b,17,Z+.1),(b,34.4,Z+.1),(a,34.4,Z+.1)],"#7f8587",1,.7); t.lin([(a-3,34,Z+.2),(a,16.4,Z+.2),(b,16.4,Z+.2),(b+3,34,Z+.2)],c="#e9bd1e",o=1,w=1.5)
RC="#7fa3ba"
avion(t,206,3,Z,-3,RAF,20,15,RC,1,None); avion(t,140,-20,Z,-2,RAF,20,15,RC,1,None)
for x in (286,270,254): avion(t,x,12.5,Z,-66,RAF,19,14,RC,1,None)
for x in (228,208): avion(t,x,24,Z,-64,ALA,17,19,"#4b5257",1,None)
avion(t,168,25,Z,90,RAF,19,14,RC,1,None)
for x in (142,): avion(t,x,26,Z,-64,ALA,17,19,"#4b5257",1,None)
# isla pequeña y a popa: base cuadrada y torre de pisos, como un faro
t.caja(72,97,21,34.4,Z,Z+9,I,dx0=.6,dx1=.8,dy=.4); ojos(t,75,94,34.2,Z+5,6,"#59646a",1.2)
piso(t,71,98,27.7,7.6,Z+9,73,96,6.8,Z+15,I); ojos(t,77,92,34.8,Z+12.8,6,w=2.1)
piso(t,76,93,27.7,5.6,Z+15,78.5,90.5,4,Z+27,I); t.plana([(81,32.6,Z+17),(88,32.6,Z+17),(87,31.8,Z+24.6),(82,31.8,Z+24.6)],"#eef2f2",1,.8); t.plana([(76.8,25.4,Z+17.4),(76.8,30,Z+17.4),(78.2,29.6,Z+24.4),(78.2,25.8,Z+24.4)],"#dfe5e6",1,.8)
piso(t,77,92,27.7,5.2,Z+27,78,91,4.8,Z+29.4,"#a9b2b5"); piso(t,80.5,88.5,27.7,3,Z+29.4,82.5,86.5,1.6,Z+39,I); bola(t,84.5,27.7,Z+39,1.8,"#f2f5f4")
t.vara((84.5,27.7,Z+42),(84.5,27.7,Z+52),1.2,"#5c666c"); verga(t,84.5,27.7,Z+46,3)
hawkeye(t,52,16,Z,-75)
for x in (30,14): avion(t,x,17,Z,-64,RAF,19,14,RC,1,None)
guarda("v-eur-3-portaviones.svg",t.svg("""France Libre, el futuro portaviones francés (T3 europeo). Cámara naval, 0,83 px/m; manga y alto algo exagerados. Aún no
     existe: sale del plano y las láminas del proyecto. Identidad: casco y cubierta CLAROS, isla pequeña MUY A POPA con
     torre de pisos como un faro, DOS ASCENSORES CON MARCO AMARILLO delante de ella, Rafale azules y drones oscuros.""",[(10,21),(200,23),(262,16),(297,0),(10,0)]))
