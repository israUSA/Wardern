rad=math.radians

# ---------- Patriot: remolque M860 + estación de lanzamiento ----------
def patriot(n,p,nota,pac3):
    t=T(19.4,38,176,p,"#26211a"); A="#bfae86"; M="#4d5344"; Vd="#46533a"
    pata=lambda x,y,x2,y2:(t.vara((x,y,1.15),(x2,y2,1.0),4.2,A),t.vara((x2,y2,1.0),(x2,y2,.15),3,"#8d8163"),t.caja(x2-.28,x2+.28,y2-.28,y2+.28,0,.12,"#6f6650"))
    # lado lejano
    pata(8.3,-1.0,8.6,-2.0); pata(.5,-1.0,-.5,-2.0)
    for x in (3.35,2.0): t.rueda(x,-.75,.56,.4,"#a3946f")
    # bastidor, cuello y caja de electrónica
    t.caja(.2,7.2,-.75,.75,.95,1.35,A)
    t.caja(6.9,10.2,-.7,.7,1.35,1.7,A)
    t.caja(8.0,9.3,-1.15,1.15,1.7,3.1,A); t.lin([(8.15,1.15,2.9),(8.15,1.15,1.9),(9.15,1.15,1.9),(9.15,1.15,2.9),(8.15,1.15,2.9)],[(8.0,-.9,2.75),(8.0,.9,2.75)],[(8.0,-.9,2.45),(8.0,.9,2.45)],[(8.0,-.9,2.15),(8.0,.9,2.15)],[(8.65,1.15,2.9),(8.65,1.15,1.9)])
    t.lin([(9.35,1.1,1.7),(9.35,1.1,2.6),(10.1,1.1,2.6),(10.1,1.1,1.7)],[(9.35,1.1,2.2),(10.1,1.1,2.2)],c="#5a5140",o=1,w=1.3)
    t.caja(5.6,7.3,-.95,1.1,1.3,2.15,A); t.lin([(5.8,1.1,2.0),(6.35,1.1,2.0),(6.35,1.1,1.45),(5.8,1.1,1.45),(5.8,1.1,2.0)],[(6.55,1.1,2.0),(7.1,1.1,2.0),(7.1,1.1,1.45),(6.55,1.1,1.45),(6.55,1.1,2.0)]); t.plana([(6.6,1.1,1.95),(7.05,1.1,1.95),(7.05,1.1,1.5),(6.6,1.1,1.5)],"#1d1a14",.35)
    # base giratoria y brazo elevador
    t.cil((2.2,0,1.35),(2.2,0,1.75),.95,tono(A,.8),"z",tapa=A)
    t.vara((4.7,-.45,1.5),(4.5,-.45,3.6),3.2,"#8d8163"); t.vara((4.7,.5,1.5),(4.5,.5,3.6),3.6,"#a3946f")
    t.vara((.35,-.6,1.4),(.35,-.6,6.6),.9,"#3a372d")
    # contenedores, inclinados hacia proa
    t.giros=[("y",rad(38),(1.5,0,2.1))]
    L0,L1=.55,6.5; H=.98; W=1.04
    t.caja(1.0,5.4,-.95,.95,1.75,2.0,"#6f6650")
    for fila in (0,1):
        z0=2.0+fila*(H+.05)
        for col in (0,1):
            y0=-W-.03+col*(W+.06); c=A
            if pac3: c=Vd if col==0 else A
            t.caja(L0,L1,y0,y0+W,z0,z0+H,c)
            ys=y0+W
            for x in (L0+.28,L0+2.0,L0+4.0,L1-.3):  # costillas
                if col==1: t.lin([(x,ys,z0),(x,ys,z0+H)],o=.75,w=1.6)
                if fila==1: t.lin([(x,y0,z0+H),(x,ys,z0+H)],o=.6,w=1.5)
            if pac3 and col==1: t.lin([(L0,ys,z0+H/2),(L1,ys,z0+H/2)],o=.8,w=1.1)
            if pac3 and fila==1: t.lin([(L0,y0+W/2,z0+H),(L1,y0+W/2,z0+H)],o=.7,w=1.1)
            # tapas traseras: una por misil
            m=2 if pac3 else 1; h=H/m; ww=W/m; g=.07 if pac3 else .1
            for i in range(m):
                for j in range(m):
                    a,b=y0+j*ww+g,y0+(j+1)*ww-g; e,f=z0+i*h+g,z0+(i+1)*h-g
                    t.plana([(L0,a,e),(L0,b,e),(L0,b,f),(L0,a,f)],"#2c2a21" if not pac3 else "#23251d",.9,.5)
                    if pac3: t.plana([(L0,a+.08,e+.08),(L0,b-.08,e+.08),(L0,b-.08,f-.08),(L0,a+.08,f-.08)],"#c9a53c" if col==1 else "#8d9a6c",.95)
                    else: t.lin([(L0,a+.1,e+.1),(L0,b-.1,f-.1)],[(L0,a+.1,f-.1),(L0,b-.1,e+.1)],c="#b3a57f",o=.9,w=1.3)
            for a,b in ((L0,L0+.16),(L1-.16,L1)):
                if col==1: t.plana([(a,ys+.01,z0),(b,ys+.01,z0),(b,ys+.01,z0+H),(a,ys+.01,z0+H)],"#3a3a30",.85)
                if fila==1: t.plana([(a,y0,z0+H+.01),(b,y0,z0+H+.01),(b,ys,z0+H+.01),(a,ys,z0+H+.01)],"#3a3a30",.85)
            if col==1: # asas de izado
                t.plana([(L1-.55,ys+.01,z0+.2),(L1-.1,ys+.01,z0+.2),(L1-.1,ys+.01,z0+.75),(L1-.55,ys+.01,z0+.75)],"#3a3a30",.75); t.plana([(L0+.05,ys+.01,z0+.2),(L0+.24,ys+.01,z0+.2),(L0+.24,ys+.01,z0+.75),(L0+.05,ys+.01,z0+.75)],"#3a3a30",.75)
    t.giros=[]
    # lado cercano: guardabarros, ruedas, gatos, antena
    t.perfil([(1.15,1.3),(1.5,1.5),(3.9,1.5),(4.2,1.3)],.6,1.3,A)
    for x in (3.35,2.0): t.rueda(x,1.3,.56,.45,"#a3946f")
    pata(8.3,1.0,8.6,2.2); pata(.5,1.0,-.6,1.9)
    guarda(n,t.svg(nota,[(-.8,-2.1),(9,-1.6),(10.4,-.6),(10.4,1.6),(8.9,2.7),(-.6,2.5)]))
patriot("v-occ-2-antiaereo.svg","pat","""MIM-104 Patriot (T2 occidental, antiaéreo). Cámara de tierra; 19,4 px/m. Hecho con fotos.
     Identidad: un REMOLQUE M860 con dos ejes atrás y cuatro gatos desplegados; encima, CUATRO
     contenedores grandes (2x2) inclinados 38° sobre un brazo elevador, con costillas;
     delante, el generador en su caja. Todo arena, como en Oriente Medio.""",False)
patriot("v-occ-3-antiaereo.svg","pac","""Patriot PAC-3 (T3 occidental, antiaéreo). Cámara de tierra; 19,4 px/m. Hecho con fotos.
     Identidad frente al Patriot: misiles más finos, cuatro por contenedor (por eso cada uno
     lleva una junta en medio), y contenedores de DOS COLORES, mitad verdes y mitad arena: así van los
     reales, porque llegan pintados de lotes distintos.""",True)

# ---------- Shilka ----------
t=T(20.9,62,172,"shi","#1b1e14"); G="#75805a"; R="#6a7350"
t.oruga(.05,6.35,-1.15,.36,.36,.98,[.95,1.75,2.55,3.35,4.15,4.95],.34,R,"popa")
t.caja(.2,6.1,-1.15,1.15,.45,1.0,tono(G,.7))
t.perfil([(.0,1.0),(5.9,1.0),(6.45,1.15),(5.2,1.78),(.15,1.78)],-1.52,1.52,G)
t.oruga(.05,6.35,1.53,.38,.36,.98,[.95,1.75,2.55,3.35,4.15,4.95],.34,R,"popa")
t.lin([(.1,1.53,1.02),(6.0,1.53,1.02)],o=.9,w=1.6)
t.lin([(.5,1.53,1.7),(.5,1.53,1.1)],[(5.2,1.53,1.75),(5.1,1.53,1.05)],[(5.25,-1.4,1.76),(5.25,1.4,1.76)])
for z in (1.18,1.34,1.5): t.lin([(0,-1.2,z),(0,-.2,z)],[(0,.2,z),(0,1.2,z)],o=.7,w=1.2)
t.plana([(5.35,.35,1.72),(5.8,.35,1.5),(5.8,.95,1.5),(5.35,.95,1.72)],"#1f2a2c",.85,.5)
t.disco((2.3,1.54,1.42),.2,tono(G,.8)); t.disco((3.1,1.54,1.42),.2,tono(G,.8))
t.estrella(4.1,1.54,1.4,.3)
# cañones (salen de la proa de la torre, van detrás de ella)
t.giros=[("y",rad(34),(4.3,0,2.15))]
for y in (-.42,-.2,.2,.42):
    for z in ((2.05,) if abs(y)>.3 else (2.33,)): t.vara((4.2,y,z),(6.6,y,z),2.4,"#3b3f3a"); t.vara((4.3,y,z),(5.0,y,z),3.1,"#59614a"); t.vara((6.5,y,z),(6.75,y,z),2.6,"#23251f")
t.giros=[]
t.prisma([(.9,-1.1,1.78),(1.3,-1.42,1.78),(4.0,-1.35,1.78),(4.75,-.7,1.78),(4.75,.7,1.78),(4.0,1.35,1.78),(1.3,1.42,1.78),(.9,1.1,1.78)],
 [(1.05,-.95,2.5),(1.4,-1.12,2.5),(3.7,-1.05,2.5),(4.3,-.6,2.5),(4.3,.6,2.5),(3.7,1.05,2.5),(1.4,1.12,2.5),(1.05,.95,2.5)],G)
t.cil((3.0,-.45,2.5),(3.0,-.45,2.72),.36,G,"z"); t.cil((2.5,.5,2.5),(2.5,.5,2.62),.34,G,"z"); t.lin([(1.6,1.36,1.95),(3.7,1.27,1.95)],[(2.6,1.25,2.2),(2.6,1.38,1.85)],[(1.7,-.9,2.51),(1.7,.9,2.51)],[(3.4,-.9,2.51),(3.4,.9,2.51)])
t.caja(1.9,2.4,-.3,.2,2.5,2.66,tono(G,.8))
# radar "Gun Dish"
t.vara((1.35,-.4,2.5),(1.5,-.4,3.2),3,"#59614a"); t.vara((1.35,.4,2.5),(1.5,.4,3.2),3,"#59614a")
t.cil((1.75,0,3.5),(1.45,0,3.5),.62,"#8b9470","x",tapa="#8b9470",r2=.62); t.disco((1.44,0,3.5),.44,tono("#8b9470",.82),.6,eje="x",f=.95); t.disco((1.43,0,3.5),.18,"#3b3f33",.6,eje="x"); t.lin([(1.44,-.42,3.5),(1.44,.42,3.5)],[(1.44,0,3.08),(1.44,0,3.92)],o=.6,w=1)
guarda("v-ori-1-antiaereo.svg",t.svg("""ZSU-23-4 Shilka (T1 oriental, antiaéreo). Cámara y escala de tierra (20,9 px/m). Hecho con
     plano a tres vistas y fotos.
     Identidad: torre ancha y plana con las esquinas cortadas; CUATRO cañones de 23 mm juntos,
     muy levantados; el radar redondo "Gun Dish" de pie en la trasera de la torre; seis ruedas
     por lado y sin rodillos arriba. Verde oliva, con estrella roja en el costado.""",[(-.2,-1.9),(6.6,-1.5),(6.9,1.6),(.1,2.1)]))

# ---------- Buk ----------
t=T(19.6,34,186,"buk","#161a13"); G="#66735a"; R="#5b674f"; MI="#c3c9bd"
W=[1.3,2.45,3.6,4.75,5.9,7.05]
t.oruga(.1,8.75,-1.2,.4,.42,1.15,W,.4,R,"popa")
t.caja(.3,8.2,-1.2,1.2,.5,1.15,tono(G,.7))
t.perfil([(.0,1.15),(8.3,1.15),(9.0,1.35),(7.9,1.95),(.1,1.95)],-1.6,1.6,G)
t.oruga(.1,8.75,1.61,.42,.42,1.15,W,.4,R,"popa")
for x in (2.2,4.2,6.2): t.disco((x,1.62,1.0),.12,R,.5)
t.lin([(.05,1.61,1.17),(8.3,1.61,1.17)],o=.9,w=1.6); t.lin([(1.6,1.61,1.9),(1.6,1.61,1.2)],[(3.6,1.61,1.9),(3.6,1.61,1.2)],[(7.9,1.61,1.92),(7.7,1.61,1.2)],[(.4,1.61,1.75),(1.3,1.61,1.75),(1.3,1.61,1.35),(.4,1.61,1.35),(.4,1.61,1.75)])
for z in (1.35,1.5,1.65): t.lin([(0,-1.2,z),(0,1.2,z)],o=.55,w=1.2)
t.plana([(8.05,.5,1.9),(8.55,.5,1.62),(8.55,1.2,1.62),(8.05,1.2,1.9)],"#1c282b",.9,.5)
t.estrella(5.6,1.62,1.56,.31)
# torre y radomo redondo a proa
t.cil((7.1,-1.25,2.72),(7.1,1.25,2.72),.78,"#7d8a70","y",tapa="#74816a")
t.perfil([(1.7,1.95),(6.9,1.95),(7.1,3.25),(5.6,3.3),(2.0,2.95)],-1.3,1.3,G)
t.lin([(3.0,1.31,2.95),(3.0,1.31,2.05)],[(4.6,1.31,3.1),(4.6,1.31,2.05)],[(6.2,1.31,3.2),(6.2,1.31,2.05)],[(3.2,1.31,2.8),(4.4,1.31,2.8),(4.4,1.31,2.25),(3.2,1.31,2.25),(3.2,1.31,2.8)])
t.disco((7.1,1.26,2.72),.42,tono(G,.82))
# rampa y cuatro misiles
t.caja(2.2,3.4,-1.05,1.05,2.95,3.4,tono(G,.75))
t.giros=[("y",rad(33),(2.7,0,3.35))]
for y in (-1.02,-.34,.34,1.02):
    t.caja(1.0,5.2,y-.09,y+.09,3.35,3.52,"#4b5643")
    z=3.75
    t.plana([(1.0,y-.02,z+.2),(1.0,y-.02,z+.52),(1.35,y-.02,z+.52),(1.9,y-.02,z+.2)],"#b9c0b2",1,.6)
    t.plana([(2.0,y-.02,z+.15),(2.1,y-.02,z+.5),(3.6,y-.02,z+.16)],"#b9c0b2",1,.6)
    t.cil((.7,y,z),(5.0,y,z),.2,MI,"x",tapa="#3a3d36",n=12); t.cil((5.0,y,z),(6.2,y,z),.2,"#6f7d62","x",r2=.03,n=12)
    t.lin([(4.4,y+.1,z+.17),(4.4,y+.19,z-.05)],c="#8c1f19",o=.95,w=2)
    t.plana([(1.0,y+.18,z),(1.0,y+.46,z-.12),(1.35,y+.46,z-.12),(1.9,y+.18,z)],"#dde1d8",1,.6)
    t.plana([(2.0,y+.18,z),(2.15,y+.42,z-.1),(3.6,y+.18,z)],"#dde1d8",1,.6)
t.giros=[]
guarda("v-ori-2-antiaereo.svg",t.svg("""9K37 Buk, vehículo 9A310M1 (T2 oriental, antiaéreo). Cámara de tierra; 19,6 px/m (es largo).
     Hecho con fotos.
     Identidad: CUATRO misiles grandes y claros, con aletas, a la vista sobre la rampa y
     levantados; delante de la torre, el radomo redondo del radar, que va tumbado de lado a
     lado; casco largo con seis ruedas. Verde oscuro, con estrella roja en el costado.""",[(-.3,-2),(9,-1.6),(9.4,1.7),(0,2.3)]))

# ---------- S-400 ----------
t=T(17.4,37,194,"s400","#151912"); G="#62705a"; TU="#6d7b62"
X=[1.9,3.6,7.0,8.7]
for x in X[::-1]: t.rueda(x,-1.05,.74,.5,"#55624c","#25251f")
t.caja(-.1,11.6,-.75,.75,.85,1.3,tono(G,.62))
# cabina doble y motor
t.caja(9.5,12.0,-1.5,1.5,1.0,2.15,G); 
t.perfil([(9.4,2.1),(11.2,2.1),(10.95,3.2),(9.5,3.25)],-1.5,-.45,G)
t.perfil([(9.4,2.1),(11.2,2.1),(10.95,3.2),(9.5,3.25)],.45,1.5,G)
t.plana([(9.75,1.51,2.35),(10.85,1.51,2.35),(10.75,1.51,3.0),(9.8,1.51,3.0)],"#20333a",1,.7); t.lin([(9.95,1.51,2.9),(10.3,1.51,2.5)],c="#bcd6df",o=.8,w=1.3); t.lin([(9.6,1.51,3.15),(9.6,1.51,1.2),(10.95,1.51,1.2),(11.0,1.51,2.2)]); t.plana([(9.4,-.4,2.1),(9.4,.4,2.1),(9.4,.4,2.9),(9.4,-.4,2.9)],"#1a1e17",.6)
t.estrella(10.3,1.52,1.72,.36)
# contenedor de control y plataforma
t.caja(7.2,9.2,-1.5,1.5,1.35,3.35,G); t.lin([(7.2,-1.1,3.0),(7.2,1.1,3.0),(7.2,1.1,1.7),(7.2,-1.1,1.7),(7.2,-1.1,3.0)],[(7.2,0,3.0),(7.2,0,1.7)],[(7.5,1.51,3.1),(8.9,1.51,3.1),(8.9,1.51,1.7),(7.5,1.51,1.7),(7.5,1.51,3.1)],[(8.2,1.51,3.1),(8.2,1.51,1.7)]); t.caja(7.5,8.1,-.9,-.2,3.35,3.6,tono(G,.85))
t.caja(-.1,7.2,-1.5,1.5,1.3,1.6,G)
t.caja(4.7,6.5,.7,1.5,.8,1.35,tono(G,.85)); t.lin([(5.6,1.51,1.3),(5.6,1.51,.85)])
t.vara((3.2,-.55,1.6),(.55,-.55,5.2),3.2,"#4b5643"); t.vara((3.2,.55,1.6),(.55,.55,5.2),3.4,"#59664f")
# tubos en vertical: dos filas de dos, con el armazón en medio
def tubo(x,y):
    r=.46; z0,z1=.35,8.3
    t.cil((x,y,z0),(x,y,z1),r,TU,"z",tapa="#8a977d"); t.disco((x,y,z1+.01),r*.72,"#75836a",.6,eje="z",f=1.02)
    for z in (.55,1.9,3.2,4.5,5.8,7.1,8.0):
        arc=[(x+r*1.03*math.cos(a),y+r*1.03*math.sin(a),z) for a in (math.radians(g) for g in range(28,212,12))]
        t.lin(arc,o=.75,w=1.5); t.lin([(p[0],p[1],p[2]+.1) for p in arc],c="#aab79c",o=.5,w=.8)
tubo(.35,-.8); 
t.caja(-.35,.05,-.3,.3,.9,7.4,"#4b5643")
tubo(-.75,-.8); tubo(.35,.8); tubo(-.75,.8)
for x in X[::-1]: t.rueda(x,1.55,.74,.5,"#5d6a53","#25251f")
t.perfil([(1.0,1.45),(1.3,1.62),(4.3,1.62),(4.5,1.45)],1.1,1.56,G)
t.vara((-.1,1.4,1.4),(-.1,1.75,.15),3.2,"#59664f"); t.caja(-.4,.2,1.5,2.0,0,.12,"#3d4636"); t.vara((5.3,1.4,1.1),(5.3,1.8,.15),3,"#59664f"); t.caja(5.05,5.55,1.55,2.05,0,.12,"#3d4636")
guarda("v-ori-3-antiaereo.svg",t.svg("""S-400 Triumf, lanzador 5P85SM2 (T3 oriental, antiaéreo). Cámara de tierra; 17,4 px/m: a la
     escala común no cabría (13 m y tubos de 8 m). Hecho con fotos.
     Identidad: CUATRO tubos altísimos de pie, en la trasera, con anillos; camión de OCHO
     ruedas enormes en dos parejas, con cabina doble y la caja de control detrás. Verde
     oscuro, con estrella roja en la puerta.""",[(-1.4,-1.6),(12,-1.6),(12.4,1.6),(-.9,2.4)]))
