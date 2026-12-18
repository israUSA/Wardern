rad=math.radians
AR="#bfae86"; AR3="#c3aa82"; LL="#a3946f"; TI="#2a2418"; TR="#171b13"
esp=lambda R:R+[(x,-y) for x,y in R[::-1]]
def torre(t,B,A,z0,z1,c): t.prisma([(x,y,z0) for x,y in B],[(x,y,z1) for x,y in A],c)
def popa(t,y0,y1,z0,z1,x=0,**k): t.lin([(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1),(x,y0,z0)],**k)
def rejilla(t,y0,y1,zs,x=0,**k): t.lin(*[[(x,y0,z),(x,y1,z)] for z in zs],**k)
def ametra(t,x,y,z,L=1.5,c="#2d2e27",caja="#4a4a3c"):
    t.vara((x,y,z),(x+L,y,z+L*.09),2.2,c); t.caja(x-.3,x+.12,y-.1,y+.1,z-.12,z+.12,c); t.caja(x-.2,x+.1,y+.1,y+.3,z-.14,z+.1,caja)

# ---------- M60A3 ----------
t=T(20.9,None,None,"m60",TI); C=AR; W=[1.15+i*.92 for i in range(6)]
t.oruga(.05,6.95,-1.15,.66,.4,1.22,W,.36,LL,"popa")
t.caja(.2,6.2,-1.1,1.1,.5,1.2,tono(C,.6))
t.perfil([(.0,.75),(6.5,.9),(6.75,1.2),(5.6,1.58),(.1,1.62)],-1.12,1.12,C)
popa(t,-.95,.95,.88,1.52,.04,o=.9,w=1.2); t.lin([(.04,0,.88),(.04,0,1.52)],o=.9,w=1.2); rejilla(t,-.9,.9,(.98,1.09,1.2,1.31,1.42),.04,o=.6,w=1)
t.oruga(.05,6.95,1.81,.66,.4,1.22,W,.36,LL,"popa")
for x in (2.1,3.5,4.9): t.disco((x,1.82,1.02),.13,LL,.5)
# guardabarros con cajones: oruga y ruedas quedan a la vista
t.caja(-.02,6.75,1.1,1.83,1.24,1.31,C); t.caja(1.0,2.7,1.2,1.78,1.31,1.6,tono(C,.97)); t.caja(3.6,5.0,1.2,1.78,1.31,1.56,tono(C,.97)); t.lin([(1.85,1.79,1.32),(1.85,1.79,1.6)],[(4.3,1.79,1.32),(4.3,1.79,1.55)])
t.disco((5.55,.0,1.6),.3,tono(C,.9),eje="z"); rejilla(t,-.9,.9,[1.63],.5,o=.5); t.lin(*[[(x,-.8,1.63),(x,.8,1.63)] for x in (.7,.95,1.2,1.45)],o=.55,w=1)
canon(t,4.9,2.12,5,4.6,.1,C,(2.3,3.0),None); t.giros=[("y",rad(5),(4.9,0,2.12))]; t.caja(4.9,5.45,-.42,.42,1.85,2.42,C,dx1=.15,dy=.06); t.giros=[]
# cesta trasera
for z in (2.0,2.35): t.vara((1.25,-.95,z),(1.25,.95,z),1.5,"#8d8163"); t.vara((1.25,.95,z),(2.1,1.1,z),1.5,"#8d8163")
for y in (-.95,-.3,.35,.95): t.vara((1.25,y,2.0),(1.25,y,2.35),1.3,"#8d8163")
torre(t,esp([(2.1,.95),(3.4,1.15),(4.4,.85),(5.1,.4)]),esp([(1.85,1.05),(3.2,1.38),(4.5,1.0),(5.25,.42)]),1.6,2.08,C)
torre(t,esp([(1.85,1.05),(3.2,1.38),(4.5,1.0),(5.25,.42)]),esp([(2.15,.7),(3.2,.95),(4.0,.65),(4.5,.28)]),2.08,2.68,C)
t.lin([(2.4,1.2,2.1),(2.9,1.33,2.1),(3.3,1.36,2.1)],c="#7d7155",o=1,w=2.2)
for i in range(3): t.disco((3.95+i*.17,1.24-i*.09,2.16),.07,"#2c2a21",.4)
t.disco((2.6,-.45,2.69),.3,tono(C,.9),eje="z")
t.cil((3.05,.4,2.66),(3.05,.4,2.86),.56,C,"z"); torre(t,[(2.6,0),(2.6,.8),(3.2,.82),(3.55,.6),(3.55,.2),(3.2,-.02)],[(2.7,.1),(2.7,.7),(3.1,.7),(3.35,.55),(3.35,.25),(3.1,.1)],2.86,3.2,C)
t.plana([(2.95,.8,2.93),(3.2,.8,2.93),(3.18,.76,3.07),(2.95,.76,3.07)],"#24343a",1,.5); t.disco((2.88,.4,3.21),.2,tono(C,.88),eje="z"); t.vara((3.5,.4,3.02),(4.6,.4,3.1),2.4,"#2d2e27")
t.vara((2.1,-.6,2.6),(2.0,-.6,4.4),.9,"#3a372d")
guarda("v-occ-1-mbt.svg",t.svg("""M60A3 Patton (T1 occidental, tanque). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad: ALTO y con oruga y ruedas a la vista (seis, sin faldón, con guardabarros y cajones);
     torre redondeada en punta de aguja con cesta detrás y la CÚPULA enorme del jefe con su
     ametralladora; rejillas grandes en la popa. Arena del desierto.""",[(-.1,-2.0),(6.9,-1.9),(7.2,1.9),(0,2.3)]))

# ---------- Abrams ----------
def abrams(n,p,nota,C,v3):
    t=T(20.6,None,None,p,TI); W=[1.15+i*.85 for i in range(7)]
    t.oruga(.05,7.75,-1.2,.62,.38,1.1,W,.34,LL,"popa"); t.caja(.2,7.0,-1.2,1.2,.45,1.1,tono(C,.55))
    t.perfil([(.0,.8),(7.1,.85),(7.9,1.08),(6.0,1.48),(.05,1.55)],-1.22,1.22,C)
    t.perfil([(.05,1.1),(7.75,1.04),(6.0,1.48),(.05,1.55)],-1.8,1.8,C)
    popa(t,-1.1,1.1,1.12,1.5,.03,o=.9,w=1.3); rejilla(t,-1.05,1.05,(1.2,1.28,1.36,1.44),.03,c="#2a2619",o=.9,w=1.4)
    for y in (-1.6,1.4): t.disco((.03,y,1.32),.09,"#8c2b1c",.5,eje="x")
    t.oruga(.05,7.75,1.8,.62,.38,1.1,W,.34,LL,"popa")
    # faldón de siete paneles; el último deja ver la rueda motriz
    t.prisma([(1.0,1.7,.66),(7.0,1.7,.66),(7.75,1.7,1.0),(1.0,1.7,1.0)],[(1.0,1.86,.66),(7.0,1.86,.66),(7.75,1.86,1.0),(1.0,1.86,1.0)],C); t.caja(.35,7.1,1.7,1.86,1.0,1.46,C)
    if v3:
        for i in range(10,-1,-1): t.caja(1.05+i*.54,1.05+i*.54+.49,1.86,2.04,.64,1.36,tono(C,1.06 if i%2 else 1.02)); t.lin([(1.1+i*.54,2.05,1.0),(1.5+i*.54,2.05,1.0)],o=.5)
    else: t.lin(*[[(x,1.87,.68),(x,1.87,1.45)] for x in (1.95,2.9,3.85,4.8,5.75,6.6)],o=.8,w=1.2)
    t.lin([(6.05,-1.75,1.475),(6.05,1.75,1.475)],o=.6); t.plana([(6.3,-.35,1.42),(6.3,.35,1.42),(6.75,.3,1.33),(6.75,-.3,1.33)],tono(C,.8),1,.6); t.lin(*[[(x,-1.1,1.55),(x,1.1,1.55)] for x in (.3,.5,.7)],o=.5)
    t.mueve=(.5,0,.1); canon(t,5.1,1.98,4,4.2,.115,C,(1.6,2.35),None); t.giros=[("y",rad(4),(5.1,0,1.98))]; t.caja(4.9,5.6,-.42,.42,1.75,2.3,C,dx1=.2); t.giros=[]
    # cesta de popa y, en el V3, el generador auxiliar
    t.caja(.25,.85,-1.45,1.45,1.62,1.72,tono(C,.8))
    if v3: t.caja(.3,.85,-1.35,-.35,1.72,2.3,tono(C,.95)); t.caja(.35,.85,-.2,.6,1.72,2.1,"#8d8163"); t.caja(.3,.85,.7,1.35,1.72,2.22,tono(C,.88))
    else: t.caja(.4,.85,-1.2,-.2,1.72,2.0,"#8d8163"); t.caja(.4,.85,.1,1.1,1.72,1.95,"#7d7155")
    for z in (1.75,2.0,2.25): t.vara((.25,-1.45,z),(.25,1.45,z),1.2,"#8d8163")
    for y in (-1.45,-.7,0,.7,1.45): t.vara((.25,y,1.65),(.25,y,2.25),1.2,"#8d8163")
    B=esp([(.85,1.45),(3.9,1.72),(4.7,1.6),(5.55,.5)]); A=esp([(.95,1.2),(3.6,1.32),(4.0,1.2),(4.45,.45)])
    torre(t,[(x+(.15 if x<2 else -.25 if x>4 else 0),y*.8) for x,y in B],B,1.42,1.6,tono(C,.5)); torre(t,B,A,1.6,2.42,C)
    s=lambda x,z:(x,1.45+(x-.85)*.0885-(z-1.6)*(.305+(x-.85)*.055)+.01,z)
    if v3:
        for i in range(4,-1,-1): t.prisma([s(1.1+i*.56,1.72),s(1.6+i*.56,1.72),s(1.6+i*.56,2.2),s(1.1+i*.56,2.2)],[(a,b+.16,c) for a,b,c in (s(1.1+i*.56,1.72),s(1.6+i*.56,1.72),s(1.6+i*.56,2.2),s(1.1+i*.56,2.2))],tono(C,1.04))
    else:
        t.lin([s(1.0,2.2),s(3.3,2.2)],[s(1.0,1.95),s(3.3,1.95)],*[[s(x,1.95),s(x,2.2)] for x in (1.0,1.6,2.2,2.8,3.3)],c="#6b6149",o=1,w=1.5); t.lin([s(3.75,1.65),s(3.6,2.38)],o=.6)
    for i in range(3): t.disco((4.15+i*.16,1.5-i*.02,1.95),.065,"#2c2a21",.4)
    t.lin([(1.0,-1.1,2.43),(1.0,1.1,2.43)],[(1.75,-1.2,2.43),(1.75,1.2,2.43)],[(1.75,0,2.43),(1.0,0,2.43)],o=.6)
    t.caja(3.45,4.0,.45,.95,2.42,2.72,C); t.plana([(3.6,.96,2.5),(3.9,.96,2.5),(3.9,.96,2.66),(3.6,.96,2.66)],"#24343a",1,.5)
    t.disco((2.6,-.5,2.43),.38,tono(C,.9),eje="z")
    if v3:
        t.cil((3.3,-.55,2.42),(3.3,-.55,2.85),.25,C,"z"); t.plana([(3.2,-.31,2.6),(3.42,-.31,2.6),(3.42,-.31,2.78),(3.2,-.31,2.78)],"#24343a")
        # estación de armas CROWS
        t.cil((2.65,.5,2.42),(2.65,.5,2.6),.42,C,"z"); t.caja(2.5,2.8,.35,.65,2.6,2.95,"#6b6149"); t.vara((2.8,.45,3.1),(4.5,.45,3.28),2.4,"#2d2e27"); t.caja(2.3,2.95,.3,.6,2.95,3.25,"#4c4838"); t.caja(2.45,2.85,.62,.95,2.9,3.2,tono(C,.95)); t.caja(2.5,2.85,.05,.28,2.95,3.35,tono(C,.9)); t.vara((1.2,1.0,2.42),(1.1,1.0,4.3),.9,"#3a372d")
    else:
        t.cil((2.65,.5,2.42),(2.65,.5,2.62),.44,C,"z"); t.disco((2.65,.5,2.63),.3,tono(C,.85),eje="z"); ametra(t,2.95,.5,2.85); t.vara((2.75,-.5,2.6),(3.8,-.5,2.7),1.7,"#2d2e27")
    t.vara((1.2,-1.0,2.42),(1.1,-1.0,4.3),.9,"#3a372d")
    t.mueve=(0,0,0)
    guarda(n,t.svg(nota,[(0,-2.0),(7.6,-1.95),(8.2,1.9),(.1,2.35)]))
abrams("v-occ-2-mbt.svg","m1b","""M1 Abrams (T2 occidental, tanque). Cámara de tierra; 20,6 px/m. Hecho con fotos.
     Identidad: ANCHO y bajísimo; torre plana enorme con las mejillas en cuña y barandillas a los
     lados; faldón liso de paneles sobre siete ruedas; rejilla de la turbina a todo lo ancho de la
     popa. Arena del desierto.""",AR,False)
abrams("v-occ-3-mbt.svg","sep","""M1A2 SEPv3 Abrams (T3 occidental, tanque). Cámara de tierra; 20,6 px/m. Hecho con fotos.
     Identidad frente al M1: TEJAS reactivas en faldón y torre, ESTACIÓN DE ARMAS alta sin tirador,
     bote del visor del jefe y popa de torre cargada con el generador. Arena algo más rosada.""",AR3,True)

# ---------- rusos ----------
def bidones(t,x,z,r,c):
    for a,b in ((-1.4,-.08),(.08,1.4)):
        t.cil((x,a,z),(x,b,z),r,c,"y",tapa=tono(c,.95),n=16)
        for y in (a+.35,b-.35): t.lin([(x+r*math.cos(g),y,z+r*math.sin(g)) for g in (rad(q) for q in range(60,250,15))],o=.75,w=1.2)
        t.disco((x,b+.01,z),r*.55,tono(c,.85),.5)
def casco(t,C,W,rr,L,z1):
    t.oruga(.05,L-.1,-1.1,.55,.38,1.05,W,rr,tono(C,.95),"popa"); t.caja(.15,L-.8,-1.1,1.1,.45,1.05,tono(C,.55))
    t.perfil([(.0,.8),(L-.6,.85),(L-.05,1.12),(L-1.5,z1),(.1,z1)],-1.12,1.12,C); popa(t,-1.0,1.0,.9,z1-.07,.05,o=.8,w=1.1)
    t.oruga(.05,L-.1,1.66,.55,.38,1.05,W,rr,tono(C,.95),"popa")

# T-62
t=T(20.9,None,None,"t62",TR); C="#788160"
casco(t,C,[1.5,2.62,3.68,4.6,5.45],.41,6.63,1.42)
t.caja(-.02,6.45,1.05,1.68,1.1,1.17,C); 
for a,b in ((.6,1.6),(1.75,3.0),(3.15,4.4)): t.caja(a,b,1.12,1.62,1.17,1.42,tono(C,.98))
t.lin(*[[(x,-.9,1.43),(x,.9,1.43)] for x in (.5,.75,1.0,1.25,1.5)],o=.55,w=1); t.lin([(5.2,-1.0,1.41),(5.6,0,1.28),(5.2,1.0,1.41)],o=.8,w=1.6)
t.cil((-.06,-1.2,.98),(-.06,1.2,.98),.11,"#7a6544","y",n=10); bidones(t,-.28,1.38,.29,C)
canon(t,4.5,1.92,6,4.8,.1,C,(2.55,3.2),None)
p=domo(t,3.5,0,[(1.42,1.22),(1.66,1.25),(1.95,1.1),(2.2,.82),(2.34,.5)],C,1.08)
t.caja(4.45,4.8,-.22,.22,1.75,2.15,C,dx1=.1); numero(t,"792",p,2.95,1.64,.36,w=1.8); t.estrella(4.16,1.05,1.82,.17)
t.cil((3.35,-.45,2.2),(3.35,-.45,2.4),.36,C,"z"); t.vara((3.0,-.45,2.4),(3.1,-.45,2.7),2.4,"#3a3f30"); ametra(t,3.1,-.45,2.75,1.5,"#24261f"); t.cil((3.0,.42,2.2),(3.0,.42,2.42),.36,C,"z")
t.vara((4.3,.5,2.0),(4.3,.5,2.3),2.2,"#4a5239"); t.cil((4.2,.5,2.45),(4.42,.5,2.45),.21,tono(C,.92),"x",tapa=tono(C,.8),n=16)
t.vara((2.6,-.7,2.1),(2.5,-.7,4.0),.9,"#2f342a")
guarda("v-ori-1-mbt.svg",t.svg("""T-62 (T1 oriental, tanque). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad: torre en MEDIA NARANJA, lisa y redonda, con número y estrella pintados; solo CINCO
     ruedas grandes, más separadas hacia atrás, sin faldón; dos bidones en la popa y foco redondo junto
     al cañón. Verde oliva.""",[(-.4,-1.8),(6.4,-1.7),(6.8,1.7),(-.2,2.15)]))

# T-72
t=T(20.9,None,None,"t72",TR); C="#6b7752"; G="#3d4139"
casco(t,C,[1.1+i*.88 for i in range(6)],.385,6.9,1.45)
t.caja(-.02,6.7,1.05,1.7,1.12,1.2,C); t.caja(.5,2.2,1.1,1.66,1.2,1.48,tono(C,.98)); t.caja(2.35,4.6,1.1,1.66,1.2,1.44,tono(C,.98))
t.caja(.6,6.2,1.66,1.74,.78,1.2,G); t.lin(*[[(x,1.75,.8),(x,1.75,1.19)] for x in (1.5,2.4,3.3,4.2,5.2)],c="#14160f",o=.9,w=1.2)
t.lin(*[[(x,-.9,1.46),(x,.9,1.46)] for x in (.5,.75,1.0,1.25,1.5)],o=.55,w=1); t.lin([(5.45,-1.0,1.44),(6.0,0,1.28),(5.45,1.0,1.44)],o=.8,w=1.8)
t.estrella(3.75,1.76,1.0,.2)
t.cil((-.06,-1.2,1.0),(-.06,1.2,1.0),.11,"#7a6544","y",n=10); bidones(t,-.28,1.42,.29,C)
canon(t,4.5,1.86,5,4.95,.115,C,(2.3,3.0),None)
t.giros=[("y",rad(5),(4.5,0,1.86))]; t.lin(*[[(x,.12*math.cos(a),1.86+.12*math.sin(a)) for a in (rad(g) for g in range(-40,150,20))] for x in (5.4,6.1,8.2,8.8)],o=.7,w=1.1); t.giros=[]
# tubo para vadear, atado detrás de la torre
p=domo(t,3.45,0,[(1.45,1.22),(1.68,1.3),(1.92,1.08),(2.08,.82),(2.16,.55)],C,1.12)
t.caja(1.7,2.15,-1.0,.2,1.6,2.0,tono(C,.93)); t.cil((1.75,-1.0,2.1),(1.75,1.0,2.1),.14,tono(C,1.12),"y",n=12); t.lin(*[[(1.75+.145*math.cos(g),y,2.1+.145*math.sin(g)) for g in (rad(q) for q in range(60,250,20))] for y in (-.5,.1,.6)],o=.8,w=1.2)
numero(t,"110",p,2.95,1.66,.36,w=1.9)
for i in range(4): t.cil((4.15+i*.11,1.02-i*.13,1.9),(4.42+i*.11,1.02-i*.13,1.98),.075,"#4c553c","x",tapa="#22251b",n=10)
t.cil((3.2,-.5,2.1),(3.2,-.5,2.25),.36,C,"z"); t.cil((3.1,.45,2.1),(3.1,.45,2.34),.38,C,"z"); ametra(t,3.0,.45,2.62,1.6,"#24261f"); t.vara((3.0,.45,2.34),(3.0,.45,2.6),2.6,"#3a3f30")
t.cil((4.2,.45,2.15),(4.4,.45,2.15),.2,tono(C,.92),"x",tapa=tono(C,.8),n=16); t.vara((2.5,-.7,2.0),(2.4,-.7,3.9),.9,"#2f342a")
guarda("v-ori-2-mbt.svg",t.svg("""T-72 (T2 oriental, tanque). Cámara y escala de tierra (20,9 px/m). Hecho con plano y fotos.
     Identidad frente al T-62: SEIS ruedas con FALDÓN de goma negro; torre redonda más chata, con
     lanzafumígenos en el frente y el TUBO de vadeo atado detrás; ametralladora alta; cañón con anillos
     de la funda. Verde más oscuro.""",[(-.4,-1.8),(6.6,-1.7),(7.0,1.75),(-.2,2.2)]))

# T-90M
t=T(20.6,None,None,"t90",TR); C="#596855"; D2="#465345"
casco(t,C,[1.1+i*.88 for i in range(6)],.385,6.9,1.45)
t.caja(-.02,6.75,1.05,1.72,1.12,1.45,C)
for i in range(8,-1,-1): t.caja(1.5+i*.57,1.5+i*.57+.53,1.7,1.93,.62,1.36,tono(C,1.08 if i%2 else 1.02)); t.lin([(1.55+i*.57,1.94,.95),(1.98+i*.57,1.94,.95)],o=.5)
t.lin(*[[(.05,1.8,z),(1.45,1.8,z)] for z in (.66,.78,.9,1.02,1.14,1.26,1.38)],*[[(x,1.8,.62),(x,1.8,1.42)] for x in (.05,.5,.95,1.45)],c="#2c352b",o=1,w=1.3)
t.lin(*[[(x,-.9,1.46),(x,.9,1.46)] for x in (.5,.75,1.0,1.25)],o=.55,w=1)
for k in (5.5,5.85,6.2): t.lin([(k,-1.05,1.45-(k-5.4)*.22),(k,1.05,1.45-(k-5.4)*.22)],o=.7,w=1.1)
for y in (-.7,-.35,0,.35,.7): t.lin([(5.45,y,1.44),(6.5,y,1.21)],o=.6,w=1)
t.estrella(3.5,1.95,1.12,.22)
bidones(t,-.38,1.55,.36,C)
canon(t,4.7,1.92,6,4.95,.12,C,(2.3,3.0),None)
t.giros=[("y",rad(6),(4.7,0,1.92))]; t.lin(*[[(x,.125*math.cos(a),1.92+.125*math.sin(a)) for a in (rad(g) for g in range(-40,150,20))] for x in (5.8,6.4,8.4,9.0)],o=.7,w=1.1); t.giros=[]
# torre en punta de flecha, con reja debajo y cajón de munición detrás
t.caja(.75,1.7,-1.2,1.2,1.62,2.2,tono(C,.97)); popa(t,-1.1,-.1,1.7,2.12,.75,o=.8); popa(t,.1,1.1,1.7,2.12,.75,o=.8)
torre(t,esp([(1.6,1.25),(3.4,1.5),(4.6,1.2),(5.2,.45)]),esp([(1.55,1.35),(3.3,1.72),(4.6,1.35),(5.45,.45)]),1.47,1.82,D2)
for q in range(4): t.lin([(1.6,1.27+q*.03,1.5+q*.09),(3.37,1.54+q*.05,1.5+q*.09),(4.6,1.24+q*.04,1.5+q*.09)],c="#1f261e",o=.9,w=1)
torre(t,esp([(1.55,1.35),(3.3,1.72),(4.6,1.35),(5.45,.45)]),esp([(1.75,.95),(3.1,1.1),(3.9,.8),(4.3,.35)]),1.82,2.28,C)
m=lambda a,b,u:tuple(a[i]+(b[i]-a[i])*u for i in range(3))
for q,w in (((2.1,1.46),(1.95,.99)),((2.7,1.6),(2.45,1.03)),((3.3,1.72),(3.1,1.1)),((4.0,1.52),(3.5,.95)),((4.6,1.35),(3.9,.8))): t.lin([(q[0],q[1],1.82),(w[0],w[1],2.28)],o=.75,w=1.2)
t.lin([m((1.55,1.35,1.82),(1.75,.95,2.28),.5),m((3.3,1.72,1.82),(3.1,1.1,2.28),.5),m((4.6,1.35,1.82),(3.9,.8,2.28),.5)],o=.65,w=1.1)
t.disco((3.1,-.5,2.29),.34,tono(C,.9),eje="z"); t.caja(3.5,3.95,.25,.65,2.28,2.62,C); t.plana([(3.6,.66,2.38),(3.88,.66,2.38),(3.88,.66,2.56),(3.6,.66,2.56)],"#24343a",1,.5)
t.cil((2.7,.4,2.28),(2.7,.4,2.72),.36,C,"z"); t.caja(2.45,2.95,.15,.65,2.72,3.05,D2); t.vara((2.9,.4,3.12),(4.5,.4,3.35),2.4,"#20241d"); t.caja(2.5,2.85,.62,.88,2.78,3.1,tono(C,.9)); t.caja(2.45,2.8,-.02,.2,3.05,3.35,C)
t.vara((1.8,-.8,2.25),(1.7,-.8,4.1),.9,"#272b24"); t.vara((1.9,.85,2.25),(1.9,.85,3.1),2,"#3a4438")
guarda("v-ori-3-mbt.svg",t.svg("""T-90M (T3 oriental, tanque). Cámara de tierra; 20,6 px/m. Hecho con fotos.
     Identidad frente al T-72: torre ANGULOSA en punta de flecha, forrada de placas y con REJA
     alrededor; cajón de munición detrás; estación de armas alta; faldón de bloques gruesos con reja en
     el tramo trasero y dos BIDONES enormes. Verde azulado oscuro.""",[(-.6,-1.9),(6.6,-1.8),(7.0,1.9),(-.3,2.4)]))
