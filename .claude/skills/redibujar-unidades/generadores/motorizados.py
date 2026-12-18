rad=math.radians
AR="#bfae86"; AR3="#c3aa82"; LL="#a3946f"; TI="#2a2418"; TR="#171b13"
def popa(t,y0,y1,z0,z1,x=0,**k): t.lin([(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1),(x,y0,z0)],**k)
def soldado(t,x,y,z,ropa="#5f6346",casco="#454a33",h=.42):
    t.cil((x,y,z),(x,y,z+h),.23,ropa,"z",r2=.19,n=12); t.cil((x,y,z+h),(x,y,z+h+.14),.135,"#c79a72","z",n=10); domo(t,x,y,[(z+h+.14,.185),(z+h+.25,.17),(z+h+.34,.08)],casco,n=14)
def bulto(t,x,y,z,L,r,c):  # petate enrollado, a lo largo de x
    t.cil((x,y,z+r),(x+L,y,z+r),r,c,"x",tapa=tono(c,.9),n=12)
    for q in (.25,.75): t.lin([(x+L*q,y+r*math.cos(a),z+r+r*math.sin(a)) for a in (rad(g) for g in range(-30,150,20))],o=.7,w=1)

# ---------- M113 ----------
t=T(20.9,None,None,"m11",TI); C=AR; W=[.85,1.5,2.15,2.8,3.45]
t.oruga(.1,4.75,-.95,.38,.3,.95,W,.3,LL,"proa"); t.caja(.1,4.4,-.95,.95,.4,.95,tono(C,.6))
t.perfil([(.05,.85),(4.5,.85),(4.78,1.1),(3.85,1.9),(.16,1.9)],-1.34,1.34,C)
popa(t,-1.0,1.0,.95,1.8,.07,o=.9,w=1.4); popa(t,-.85,-.1,1.05,1.7,.07); t.disco((.07,-.2,1.38),.05,TI,0,eje="x")
for y in (-1.22,1.08): t.caja(-.03,.1,y,y+.14,1.45,1.62,"#8c2b1c")
t.oruga(.1,4.75,1.36,.38,.3,.95,W,.3,LL,"proa"); t.caja(.1,4.45,1.2,1.4,.8,1.12,"#4b463a"); t.lin(*[[(x,1.41,.82),(x,1.41,1.11)] for x in (1.2,2.3,3.4)],c=TI,o=.9,w=1)
t.lin([(.5,1.35,1.8),(3.8,1.35,1.8)],o=.4); t.plana([(4.0,-.9,1.78),(4.0,.9,1.78),(4.45,.9,1.39),(4.45,-.9,1.39)],tono(C,.85),1,.8)
t.disco((3.4,-.7,1.91),.32,tono(C,.92),eje="z")
# escotilla de tropa abierta, con los soldados asomados
t.plana([(.45,-.65,1.91),(1.75,-.65,1.91),(1.75,.65,1.91),(.45,.65,1.91)],"#26221a",1,.9); t.caja(.35,.45,-.65,.65,1.91,2.0,C); t.caja(.45,1.75,-.75,-.65,1.91,2.35,tono(C,.9))
soldado(t,1.45,-.32,1.8); soldado(t,1.4,.35,1.8,"#676a49"); soldado(t,.8,.0,1.8,"#585c40")
# jefe con su .50 y el escudo
t.cil((2.5,.1,1.9),(2.5,.1,2.12),.5,tono(C,.95),"z",tapa="#2c281e"); t.vara((2.95,.1,2.5),(4.5,.1,2.6),2.6,"#2d2e27"); t.caja(3.0,3.06,-.45,0,2.12,2.75,C); soldado(t,2.45,.1,2.0); t.caja(2.75,3.15,.0,.2,2.4,2.62,"#2d2e27"); t.caja(3.0,3.06,.22,.65,2.12,2.75,tono(C,1.04))
t.vara((.6,1.15,1.9),(.5,1.15,4.2),.9,"#3a372d"); t.vara((3.2,-1.15,1.9),(3.1,-1.15,3.8),.9,"#3a372d")
guarda("v-occ-1-motorizada.svg",t.svg("""M113 (T1 occidental, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con perfil y fotos.
     Identidad: CAJA corta y lisa de cinco ruedas con el faldón oscuro; la escotilla de atrás abierta
     con los SOLDADOS asomados y el jefe en su ametralladora con escudo. Arena del desierto.""",[(-.1,-1.5),(4.9,-1.4),(5.1,1.5),(.1,1.8)]))

# ---------- Bradley M2 y M2A4 ----------
def bradley(n,p,nota,C,a4):
    t=T(20.9,None,None,p,TI); W=[.95,1.72,2.49,3.26,4.03,4.8]
    t.oruga(.15,6.2,-1.1,.45,.33,1.05,W,.31,LL,"proa"); t.caja(.1,5.9,-1.1,1.1,.45,1.05,tono(C,.6))
    t.prisma([(.05,-1.55,1.0),(6.1,-1.55,1.0),(6.45,-1.4,1.2),(6.45,1.4,1.2),(6.1,1.55,1.0),(.05,1.55,1.0)],[(.1,-1.45,1.98),(4.7,-1.45,1.98),(4.75,-1.3,1.98),(4.75,1.3,1.98),(4.7,1.45,1.98),(.1,1.45,1.98)],C)
    popa(t,-1.0,1.0,1.08,1.9,.06,o=.8,w=1.2); popa(t,-.75,.15,1.15,1.8,.06)
    for y in (.75,-1.35): t.caja(-.2,.07,y,y+.6,1.25,1.8,tono(C,.94))
    t.oruga(.15,6.2,1.56,.45,.33,1.05,W,.31,LL,"proa")
    if a4:   # blindaje añadido: bloques lisos y grandes, los de abajo más largos
        t.caja(.1,6.1,1.5,1.84,.62,1.14,tono(C,.97)); t.lin(*[[(x,1.85,.63),(x,1.85,1.13)] for x in (1.6,3.1,4.6)],o=.85,w=1.3)
        t.caja(.1,5.6,1.48,1.78,1.14,1.96,C); t.lin(*[[(.1+i*.5,1.79,1.15),(.1+i*.5,1.79,1.95)] for i in range(1,11)],o=.8,w=1.2); t.lin([(.1,1.79,1.82),(5.6,1.79,1.82)],o=.4)
        for k in (1,2): t.lin([(4.75+.5*k,-1.3,1.98-.23*k),(4.75+.5*k,1.3,1.98-.23*k)],o=.7,w=1.1)
    else:
        s=lambda x,z:(x,1.555-(z-1.0)*.1,z)
        t.caja(.15,5.9,1.45,1.62,.82,1.2,tono(C,.97)); t.lin(*[[(x,1.63,.84),(x,1.63,1.19)] for x in (1.3,2.5,3.7,4.9)],o=.7,w=1.1)
        t.lin(*[[(.15+i*.6,1.63,1.1),(.2+i*.6,1.63,1.1)] for i in range(10)],o=.9,w=2)
        for x in (.9,1.65): t.disco((x,1.5,1.55),.13,tono(C,.8),.6); t.disco((x,1.51,1.55),.05,"#1d1a12",0)   # troneras
        t.lin([s(3.1,1.82),s(2.5,1.48),s(3.1,1.22)],c="#2b2a24",o=1,w=3.6)                                       # el ángulo del Golfo
        t.plana([(4.95,.5,1.87),(5.45,.5,1.63),(5.45,1.15,1.63),(4.95,1.15,1.87)],"#2b2a21",.75)
    t.disco((4.5,-.8,1.99),.3,tono(C,.9),eje="z"); t.caja(.3,1.5,-.6,.6,1.98,2.06,tono(C,.94)); t.lin([(.9,-.6,2.07),(.9,.6,2.07)])
    # TOW plegado contra la torre, a babor
    t.caja(2.0,3.5,-1.6,-1.1,2.1,2.75,C); t.lin([(2.0,-1.35,2.1),(2.0,-1.35,2.75)],o=.8)
    t.vara((3.7,.05,2.42),(6.7,.05,2.66),2.8,"#34342d"); t.vara((3.7,.05,2.42),(4.6,.05,2.49),4.6,tono(C,.9)); t.vara((3.7,.45,2.4),(4.6,.45,2.46),1.6,"#34342d")
    t.prisma([(1.75,-.75,1.98),(2.1,-1.2,1.98),(3.5,-1.15,1.98),(4.1,-.6,1.98),(4.1,.7,1.98),(3.5,1.2,1.98),(2.1,1.25,1.98),(1.75,.8,1.98)],[(1.85,-.65,2.75),(2.15,-1.05,2.75),(3.3,-1.0,2.75),(3.75,-.5,2.75),(3.75,.6,2.75),(3.3,1.0,2.75),(2.15,1.05,2.75),(1.85,.7,2.75)],C)
    if a4:
        t.caja(2.3,3.2,1.02,1.4,2.1,2.62,tono(C,1.03)); t.lin([(2.75,1.41,2.1),(2.75,1.41,2.62)])
        t.caja(3.1,3.6,-.1,.45,2.75,3.02,tono(C,.94)); t.plana([(3.2,.46,2.82),(3.5,.46,2.82),(3.5,.46,2.97),(3.2,.46,2.97)],"#24343a",1,.5)
        t.cil((2.5,.45,2.75),(2.5,.45,2.95),.4,C,"z"); t.caja(2.0,2.4,-.55,-.15,2.75,3.35,tono(C,.95)); t.plana([(2.1,-.14,3.05),(2.32,-.14,3.05),(2.32,-.14,3.28),(2.1,-.14,3.28)],"#24343a")
        t.cil((2.55,-.75,2.75),(2.55,-.75,3.0),.2,C,"z"); t.giros=[("z",rad(60),(2.55,-.75,0))]; t.cil((2.3,-.75,3.1),(3.0,-.75,3.1),.12,"#4a4738","x",n=10); t.giros=[]
        # petates y red de camuflaje de la tropa
        for y,c in ((-.85,"#5f6546"),(-.35,"#74704c"),(.15,"#545a40"),(.62,"#6a6a49")): bulto(t,1.15,y,2.05,.62,.2,c)
        bulto(t,4.3,1.1,1.98,1.0,.17,"#5f6546")
    else:
        t.lin([(2.3,1.2,2.2),(3.4,1.14,2.2)],[(2.7,1.12,2.6),(2.7,1.22,2.05)]); t.caja(3.1,3.6,-.1,.35,2.75,2.98,tono(C,.94))
        for y in (-.5,.5): t.cil((2.6,y,2.75),(2.6,y,2.9),.38,C,"z",tapa="#2c281e"); soldado(t,2.6,y,2.72,h=.38)
        bulto(t,.5,1.05,1.98,1.1,.16,"#7b7350")
    t.vara((1.9,.85,2.7),(1.8,.85,4.6),.9,"#3a372d")
    guarda(n,t.svg(nota,[(-.3,-1.8),(6.5,-1.6),(6.8,1.7),(.1,2.1)]))
bradley("v-occ-2-motorizada.svg","m2b","""M2 Bradley (T2 occidental, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad frente al M3 cazatanques: lanzador TOW PLEGADO y bajo, dos tripulantes asomados en la
     torre, troneras atrás y el ÁNGULO NEGRO de la Guerra del Golfo pintado en el costado.""",AR,False)
bradley("v-occ-3-motorizada.svg","m2a","""M2A4 Bradley (T3 occidental, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad frente al M3A3: costado de BLOQUES LISOS que tapa media rueda, petates verdes de la
     tropa detrás de la torre, visor alto y lanzador de protección activa.""",AR3,True)

# ---------- BMP-1 y BMP-2 ----------
def bmp(n,p,nota,C,dos):
    t=T(20.9,None,None,p,TR); W=[1.0+i*.8 for i in range(6)]
    t.oruga(.1,6.0,-1.05,.35,.32,1.0,W,.31,tono(C,.95),"proa"); t.caja(.2,5.6,-1.05,1.05,.42,1.0,tono(C,.55))
    t.perfil([(.0,.85),(5.6,.85),(6.75,1.3),(6.6,1.42),(4.4,1.72),(.15,1.68)],-1.12,1.12,C)
    # puertas traseras abombadas, que son depósitos
    for y in (-1.05,.04): t.prisma([(.06,y,.9),(.06,y+1.0,.9),(.12,y+1.0,1.62),(.12,y,1.62)],[(-.2,y+.1,.98),(-.2,y+.9,.98),(-.16,y+.9,1.52),(-.16,y+.1,1.52)],tono(C,.97))
    t.oruga(.1,6.0,1.4,.35,.32,1.0,W,.31,tono(C,.95),"proa")
    t.prisma([(.0,1.0,1.0),(5.7,1.0,1.0),(5.7,1.47,1.0),(.0,1.47,1.0)],[(.12,1.0,1.69),(4.5,1.0,1.69),(4.5,1.2,1.69),(.12,1.2,1.69)],C)
    s=lambda x,z:(x,1.48-(z-1.0)*.39,z)
    if dos: t.caja(.1,5.5,1.4,1.55,.9,1.22,tono(C,1.02)); t.lin(*[[(.2,1.56,z),(5.4,1.56,z)] for z in (.98,1.06,1.14)],o=.75,w=1.1)
    else: t.lin([(.05,1.48,1.02),(5.7,1.48,1.02)],o=.9,w=1.6)
    for x in (.7,1.25,1.8): t.disco(s(x,1.42),.07,"#1d211a",.5)   # troneras
    t.estrella(3.3,1.36,1.36 if not dos else 1.44,.21 if not dos else .2)
    # nervios del rompeolas en la proa
    for k in range(6): t.lin([(4.75+k*.28,-1.0,1.69-k*.038),(4.75+k*.28,1.0,1.69-k*.038)],o=.7,w=1.2)
    t.disco((4.2,-.65,1.72),.28,tono(C,.9),eje="z")
    for x in (.35,1.1):
        for y in (-.75,.08): t.caja(x,x+.65,y,y+.67,1.68,1.75,tono(C,1.04))
    t.vara((.4,-1.0,1.7),(.3,-1.0,3.9),.9,"#2f342a")
    if dos:
        t.vara((3.8,0,2.1),(6.9,0,2.55),2.8,"#2c3128"); t.vara((3.8,0,2.1),(4.7,0,2.23),5,tono(C,.9)); t.cil((6.75,0,2.53),(6.95,0,2.56),.08,"#20241d","x",n=8)
        pt=domo(t,2.95,0,[(1.69,1.18),(1.85,1.15),(2.3,.72)],C); numero(t,"214",pt,2.5,1.78,.28,w=1.6)
        for i in range(3): t.cil((3.55+i*.1,.85-i*.12,2.02),(3.8+i*.1,.85-i*.12,2.1),.07,"#4c553c","x",tapa="#22251b",n=8)
        t.cil((2.8,-.35,2.28),(2.8,-.35,2.42),.3,C,"z"); t.cil((2.95,.35,2.28),(2.95,.35,2.42),.28,C,"z"); t.vara((2.75,0,2.3),(2.75,0,2.62),3,"#3a4330"); t.giros=[("y",rad(8),(2.75,0,2.75))]; t.cil((2.1,0,2.78),(3.5,0,2.78),.13,"#8b9270","x",tapa="#24271d",n=12); t.lin([(2.35,.135,2.78),(2.35,0,2.91)],[(3.2,.135,2.78),(3.2,0,2.91)],o=.8,w=1.2); t.giros=[]
    else:
        t.giros=[("y",rad(15),(3.4,0,1.98))]; t.cil((3.5,0,1.98),(5.3,0,1.98),.1,"#4b553d","x",n=12); t.cil((3.5,0,1.98),(4.0,0,1.98),.16,C,"x",n=12); t.cil((5.15,0,1.98),(5.35,0,1.98),.13,tono(C,.8),"x",n=12)
        t.giros=[]
        domo(t,2.95,0,[(1.69,.92),(1.8,.9),(2.15,.5)],C); t.cil((2.75,.2,2.12),(2.75,.2,2.22),.24,C,"z")
        # misil Malyutka sobre su carril
        t.giros=[("y",rad(15),(3.2,0,2.3))]; t.caja(3.0,4.3,-.05,.05,2.2,2.3,"#3a4330"); t.plana([(3.15,0,2.45),(3.15,0,2.75),(3.5,0,2.48)],"#b9c0a6",1,.6); t.cil((3.1,0,2.42),(4.0,0,2.42),.11,"#c3c8b4","x",n=10); t.cil((4.0,0,2.42),(4.35,0,2.42),.12,"#7d8a5f","x",r2=.03,n=10); t.plana([(3.15,.1,2.42),(3.15,.38,2.34),(3.5,.1,2.42)],"#d3d7c6",1,.6); t.giros=[]
    guarda(n,t.svg(nota,[(-.3,-1.6),(6.0,-1.5),(6.8,-.8),(6.8,1.1),(6.0,1.6),(0,2.0)]))
bmp("v-ori-1-motorizada.svg","bm1","""BMP-1 (T1 oriental, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con plano y fotos.
     Identidad: casco PLANÍSIMO con proa larga en cuña y nervios; torreta diminuta en cono, cañón corto
     y grueso de 73 mm y el MISIL Malyutka blanco encima; cuatro escotillas de tropa atrás y las dos
     puertas abombadas. Verde oliva.""","#778160",False)
bmp("v-ori-2-motorizada.svg","bm2","""BMP-2 (T2 oriental, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con plano y fotos.
     Identidad frente al BMP-1: torre el doble de ancha con número pintado, cañón de 30 mm LARGO y fino,
     TUBO del Konkurs en el techo y faldón acanalado. Verde más oscuro.""","#65724f",True)

# ---------- BMP-3 ----------
t=T(20.9,None,None,"bm3",TR); C="#5f6d50"; M="#39432f"; W=[1.05+i*.84 for i in range(6)]
t.oruga(.1,6.55,-1.15,.38,.33,1.05,W,.31,tono(C,.95),"popa"); t.caja(.2,6.1,-1.15,1.15,.45,1.05,tono(C,.55))
t.perfil([(.0,.9),(6.3,.9),(7.1,1.35),(7.0,1.5),(5.3,1.98),(.1,1.98)],-1.2,1.2,C)
popa(t,-1.1,-.1,1.05,1.85,.06,o=.8,w=1.2); popa(t,.1,1.1,1.05,1.85,.06,o=.8,w=1.2)
t.oruga(.1,6.55,1.52,.38,.33,1.05,W,.31,tono(C,.95),"popa")
t.prisma([(.0,1.0,1.02),(6.4,1.0,1.02),(6.4,1.58,1.02),(.0,1.58,1.02)],[(.1,1.0,1.98),(5.35,1.0,1.98),(5.35,1.42,1.98),(.1,1.42,1.98)],C)
s=lambda x,z:(x,1.59-(z-1.02)*.167,z)
t.plana([s(.6,1.03),s(1.7,1.03),s(2.1,1.6),s(1.7,1.97),s(.9,1.97),s(.8,1.5)],M,.88); t.plana([s(3.6,1.03),s(4.5,1.03),s(5.0,1.5),s(4.6,1.97),s(3.9,1.97),s(4.1,1.5)],M,.88)
t.caja(.1,6.2,1.5,1.63,.82,1.08,tono(C,.85)); t.lin(*[[(x,1.64,.83),(x,1.64,1.07)] for x in (1,1.9,2.8,3.7,4.6,5.5)],o=.8,w=1.1)
t.lin([s(.1,1.75),s(5.6,1.75)],o=.5); t.estrella(2.9,1.52,1.46,.24)
# motor atrás: rejillas; encima, el paso de la tropa
for y in (-1.0,.2): t.plana([(.25,y,1.99),(1.35,y,1.99),(1.35,y+.8,1.99),(.25,y+.8,1.99)],"#2c3526",1,.8); t.lin(*[[(.25+q*.18,y,2.0),(.25+q*.18,y+.8,2.0)] for q in range(1,6)],c="#8a9679",o=.8,w=1)
t.caja(1.5,2.2,-.95,-.1,1.98,2.07,tono(C,1.04)); t.caja(1.5,2.2,.1,.95,1.98,2.07,tono(C,1.04))
for k in range(3): t.lin([(5.6+k*.42,-1.1,1.9-k*.12),(5.6+k*.42,1.1,1.9-k*.12)],o=.7,w=1.1)
for y in (-.8,0,.8): t.disco((5.15,y,1.99),.25,tono(C,.88),eje="z")
t.vara((4.6,-.3,2.35),(6.1,-.3,2.5),1.6,"#2c3128"); canon(t,4.5,2.3,7,3.2,.12,C,None,None); t.giros=[("y",rad(7),(4.5,0,2.3))]; t.lin([(5.9,.12*math.cos(a),2.3+.12*math.sin(a)) for a in (rad(g) for g in range(-40,150,20))],o=.8,w=1.2); t.vara((4.5,.3,2.3),(7.55,.3,2.3),2.5,"#2c3128"); t.caja(4.4,5.15,-.2,.42,2.12,2.5,C,dx1=.1); t.giros=[]
p=domo(t,3.65,0,[(1.98,1.18),(2.12,1.2),(2.35,1.02),(2.55,.72)],C,1.05)
t.plana([p(3.0,2.0),p(3.5,2.0),p(3.6,2.3),p(3.2,2.3)],M,.88)
for i in range(3): t.cil((4.35+i*.1,.95-i*.12,2.3),(4.62+i*.1,.95-i*.12,2.38),.07,"#4c553c","x",tapa="#22251b",n=8)
t.cil((3.5,-.4,2.5),(3.5,-.4,2.66),.34,C,"z"); t.cil((3.5,.35,2.5),(3.5,.35,2.7),.34,C,"z"); t.caja(3.75,4.1,.2,.5,2.55,2.95,tono(C,.92)); t.plana([(3.82,.51,2.68),(4.03,.51,2.68),(4.03,.51,2.88),(3.82,.51,2.88)],"#24343a",1,.5)
t.vara((2.9,-.6,2.4),(2.8,-.6,4.4),.9,"#2f342a")
guarda("v-ori-3-motorizada.svg",t.svg("""BMP-3 (T3 oriental, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con plano y fotos.
     Identidad frente al BMP-2: casco más alto; DOS cañones juntos en la torre, el grueso de 100 mm y el
     fino de 30; rejillas del motor en la popa y MANCHAS oscuras de camuflaje. La motriz va atrás.""",[(-.1,-1.8),(6.5,-1.7),(7.2,-.9),(7.2,1.2),(6.5,1.8),(.1,2.1)]))
