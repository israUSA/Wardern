rad=math.radians
AR="#bfae86"; LL="#a3946f"; TI="#2a2418"; TR="#161a14"
def popa(t,y0,y1,z0,z1,x=0,**k): t.lin([(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1),(x,y0,z0)],**k)
def torre(t,B,A,z0,z1,c): t.prisma([(x,y,z0) for x,y in B],[(x,y,z1) for x,y in A],c)
esp=lambda R:R+[(x,-y) for x,y in R[::-1]]       # mitad de estribor -> planta entera
def seguro(t,x,z,c):  # caballete de viaje del cañón
    for y in (-.5,.5): t.vara((x-.5,y,1.35),(x,y*.2,z),3,c)

# ---------- familia M109 ----------
def m109(n,p,nota,k,v):
    t=T(k,None,None,p,TI); C=AR; W=[.85+i*.68 for i in range(7)]
    t.oruga(.1,6.05,-1.15,.4,.31,.95,W,.3,LL,"proa"); t.caja(.1,5.6,-1.15,1.15,.4,.95,tono(C,.6))
    t.perfil([(.0,.9),(5.7,.9),(6.15,1.15),(4.5,1.78),(.05,1.78)],-1.55,1.55,C)
    popa(t,-.6,.6,.95,1.7,.02,o=.8,w=1.2)
    t.oruga(.1,6.05,1.57,.4,.31,.95,W,.3,LL,"proa")
    if v==3: t.caja(.1,5.5,1.45,1.66,.82,1.5,tono(C,.98)); t.lin(*[[(x,1.67,.85),(x,1.67,1.48)] for x in (1.2,2.3,3.4,4.5)],o=.7,w=1.1); numero(t,"51",lambda x,z:(x,1.68,z),3.55,1.0,.42,"#3a3426",2)
    else: t.lin([(.1,1.56,.97),(5.7,1.56,.97)],o=.9,w=1.5); t.lin([(4.7,1.56,1.6),(5.5,1.56,1.25)],[(1.2,1.56,1.7),(1.2,1.56,1.05)],[(3.9,1.56,1.7),(3.9,1.56,1.05)])
    for y in (-.95,.75): t.caja(5.5,5.75,y,y+.25,1.35,1.55,"#6b6149")
    t.plana([(4.7,.55,1.71),(5.15,.55,1.54),(5.15,1.2,1.54),(4.7,1.2,1.71)],"#2b2a21",.7)
    for y in (-1.35,.75): t.caja(-.28,.0,y,y+.6,.45,1.0,"#7d7155")     # rejas de anclaje
    if v==1:
        seguro(t,5.75,2.45,"#8d8163"); canon(t,3.6,2.4,9,5.35,.125,C,(2.2,3.1))
        torre(t,esp([(.1,1.25),(2.9,1.42),(3.7,1.0),(4.05,.45)]),esp([(.35,.95),(2.6,1.08),(3.1,.8),(3.3,.35)]),1.78,3.05,C)
        s=lambda x,z:(x,1.27+x*.058-(z-1.78)*.25,z)
        t.lin([s(1.0,2.0),s(1.9,2.0),s(1.9,2.75),s(1.0,2.75),s(1.0,2.0)],[s(2.35,2.1),s(2.75,2.1),s(2.75,2.45),s(2.35,2.45),s(2.35,2.1)],o=.75,w=1.1)
        popa(t,-.6,.6,1.95,2.8,.2,o=.7)
        t.cil((2.0,.45,3.05),(2.0,.45,3.28),.42,C,"z"); t.disco((2.0,.45,3.29),.28,tono(C,.85),eje="z"); t.vara((2.2,.45,3.45),(3.4,.45,3.55),1.8,"#34342d"); t.caja(2.6,2.95,-.75,-.4,3.05,3.35,tono(C,.9)); t.disco((1.1,-.35,3.06),.35,tono(C,.9),eje="z")
    else:
        if v==2: seguro(t,5.9,2.4,"#8d8163"); canon(t,3.9,2.35,3,5.75,.13,C,(1.0,1.35))
        else:
            canon(t,3.7,2.45,40,8.3,.15,C,(1.6,2.1)); t.giros=[("y",rad(40),(3.7,0,2.45))]; t.caja(3.6,5.0,-.36,.36,2.1,2.8,C); t.lin([(4.3,.37,2.8),(4.3,.37,2.1)],o=.8); t.giros=[]
        torre(t,esp([(-.35,1.4),(3.2,1.5),(3.9,1.15),(4.2,.55)]),esp([(-.3,1.2),(2.7,1.25),(3.2,.95),(3.4,.45)]),1.82,3.15,C)
        s=lambda x,z:(x,1.42+(x+.35)*.028-(z-1.82)*.165,z)
        t.caja(.6,1.75,1.3,1.62,2.05,2.8,C); t.lin([(1.18,1.63,2.05),(1.18,1.63,2.8)]); t.lin([s(2.1,2.0),s(2.85,2.0),s(2.85,2.8),s(2.1,2.8),s(2.1,2.0)],o=.8,w=1.2)
        # cestas de malla en la popa de la torre
        for y in (-1.45,.5):
            t.caja(-1.1,-.33,y,y+.95,2.05,2.95,tono(C,.9)); t.lin(*[[(-1.11,y+i*.19,2.1),(-1.11,y+i*.19,2.9)] for i in range(1,5)],*[[(-1.11,y+.05,z),(-1.11,y+.9,z)] for z in (2.3,2.5,2.7)],o=.55,w=.8)
        t.lin(*[[(-.36,-.45,z),(-.36,.45,z)] for z in (2.1,2.3,2.5,2.7,2.9)],o=.8,w=1.3)
        t.cil((1.7,.5,3.15),(1.7,.5,3.38),.44,C,"z"); t.disco((.4,-.4,3.16),.36,tono(C,.9),eje="z"); t.caja(2.35,2.8,-.9,-.45,3.15,3.5,tono(C,.9))
        if v==2: t.vara((1.8,.5,3.65),(3.3,.5,3.78),2.2,"#34342d"); t.caja(1.75,1.85,.15,.85,3.38,3.8,tono(C,.95))
        else: t.caja(1.45,1.95,.3,.7,3.38,3.85,"#4a4738"); t.vara((1.8,.5,3.75),(3.1,.5,3.95),2.2,"#2c2c26")
    t.vara((.2,-.9,3.0),(.1,-.9,5.1),.9,"#3a372d")
    guarda(n,t.svg(nota,[(-.9 if v>1 else -.3,-1.8),(6.1,-1.7),(6.5,1.7),(0,2.1)]))
m109("v-occ-1-artilleria.svg","m1a","""M109A2 (T1 occidental, artillería). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad: siete ruedas pequeñas y frente largo inclinado; torre REDONDEADA por delante, atrás del
     todo; obús con evacuador gordo a media caña y FRENO DE BOCA negro con ventanas; caballete.""",20.9,1)
m109("v-occ-2-artilleria.svg","m6p","""M109A6 Paladin (T2 occidental, artillería). Cámara de tierra; 20,4 px/m. Hecho con plano y fotos.
     Identidad frente al A2: torre ANGULOSA y mucho mayor, que se sale por detrás con dos CESTAS de
     malla; cajones en el costado; obús más largo, casi horizontal y sujeto al caballete.""",20.4,2)
m109("v-occ-3-artilleria.svg","erc","""M1299 ERCA (T3 occidental, artillería). Cámara de tierra; 19 px/m. Hecho con fotos.
     Identidad: el CAÑÓN de 58 calibres, larguísimo, levantado a 40° como en las fotos de prueba;
     cuna grande en su base, faldones y estación de armas sin tirador.""",19,3)

# ---------- D-30 ----------
t=T(23,None,None,"d30",TR); C="#6c7750"
def cola(a):
    t.giros=[("z",rad(a),(0,0,0))]
    q=[lambda:t.caja(3.1,3.35,-.32,.32,.0,.62,tono(C,.85)),lambda:t.caja(.3,3.15,-.14,.14,.2,.48,C)]
    for f in (q if math.cos(rad(a))>0 else q[::-1]): f()
    t.lin([(1.2,.15,.21),(1.2,.15,.47)],[(2.2,.15,.21),(2.2,.15,.47)]); t.giros=[]
def rd(y,an):
    t.cil((.35,y-an,1.0),(.35,y,1.0),.52,"#25251f","y",tapa="#2d2d26"); t.disco((.35,y,1.0),.31,C,.7); t.disco((.35,y,1.0),.13,tono(C,.65),.5)
    for i in range(6): t.disco((.35+.21*math.cos(i*1.047),y,1.0+.21*math.sin(i*1.047)),.03,"#23251b",0)
cola(240); cola(0)
t.cil((0,0,.0),(0,0,.5),.5,tono(C,.8),"z",tapa=C); rd(-.75,.28)
t.caja(.62,.7,-.75,-.14,.75,1.7,tono(C,1.05)); t.caja(-.35,.5,-.36,.36,.5,1.15,C)
canon(t,0,1.35,27,5.0,.095,C,None,"ranuras",oscuro="#4a5238")
t.giros=[("y",rad(27),(0,0,1.35))]; t.caja(-.2,2.35,-.17,.17,1.45,1.78,C); t.lin([(.9,.18,1.46),(.9,.18,1.77)],[(1.8,.18,1.46),(1.8,.18,1.77)]); t.caja(-1.0,.35,-.2,.2,1.15,1.55,tono(C,.92)); t.caja(-1.25,-1.0,-.24,.24,1.1,1.6,"#3d4330"); t.giros=[]
t.caja(.62,.7,.14,.75,.75,1.7,tono(C,1.05)); t.vara((-.3,.4,.9),(-.55,.62,1.35),2.4,"#4c5539"); rd(.95,.28); cola(120)
t.giros=[("y",rad(27),(0,0,1.35))]; t.estrella(1.35,.18,1.61,.17); t.giros=[]
guarda("v-ori-1-artilleria.svg",t.svg("""D-30 de 122 mm (T1 oriental, artillería). Cámara de tierra; 23 px/m: es la pieza más pequeña. Hecho
     con fotos.
     Identidad: cañón REMOLCADO, sin casco; TRES patas abiertas en estrella sobre el suelo, ruedas
     levantadas, tubo del freno de retroceso encima del cañón y freno de boca de anillos.""",[(-1.9,-2.9),(-1.3,-2.9),(.4,-.5),(3.4,-.4),(3.4,.4),(.6,.9),(-1.2,3.1),(-1.9,3.0),(-.6,.2)]))

# ---------- rusos autopropulsados ----------
def casco(t,C,W,largo,faldon):
    t.oruga(.1,largo-.1,-1.2,.45,.36,1.0,W,.37,tono(C,.95),"popa"); t.caja(.1,largo-.6,-1.2,1.2,.45,1.0,tono(C,.55))
    t.perfil([(.0,.95),(largo-.6,.95),(largo,1.12),(largo-1.35,1.52),(.05,1.52)],-1.66,1.66,C)
    for y in (-1.1,.1): t.lin(*[[(0,y,z),(0,y+1.0,z)] for z in (1.08,1.22,1.36)],o=.6,w=1.1)
    t.oruga(.1,largo-.1,1.67,.45,.36,1.0,W,.37,tono(C,.95),"popa"); t.caja(.15,largo-.65,1.5,1.74,faldon,1.45,C)
t=T(19.2,None,None,"msta",TR); C="#596656"
casco(t,C,[1.0+i*.92 for i in range(6)],7.1,.92); t.lin(*[[(x,1.75,.95),(x,1.75,1.43)] for x in (1.3,2.5,3.7,4.9)],o=.75,w=1.1)
t.plana([(6.0,-.35,1.42),(6.35,-.35,1.32),(6.35,.35,1.32),(6.0,.35,1.42)],"#22302f",1,.6)
t.cil((-.2,-1.5,1.3),(-.2,1.55,1.3),.17,tono(C,.9),"y",n=12)
seguro(t,6.6,2.85,"#4a5547"); canon(t,4.6,2.15,15,6.2,.14,C,(3.2,4.2))
t.giros=[("y",rad(15),(4.6,0,2.15))]; t.cil((4.7,0,2.15),(6.2,0,2.15),.3,C,"x",r2=.24,n=14); t.giros=[]
torre(t,esp([(.75,1.48),(4.5,1.48),(5.2,.95)]),esp([(.8,1.42),(4.2,1.42),(4.8,.9)]),1.52,2.5,C); torre(t,esp([(.8,1.42),(4.2,1.42),(4.8,.9)]),esp([(1.1,.95),(3.6,.95),(4.0,.6)]),2.5,3.0,C)
s=lambda x,z:(x,1.49-(z-1.52)*.06,z)
t.lin([s(1.0,1.65),s(1.0,2.4)],[s(2.0,1.7),s(2.9,1.7),s(2.9,2.4),s(2.0,2.4),s(2.0,1.7)],o=.75,w=1.2); t.caja(3.35,4.0,1.44,1.6,1.85,2.1,tono(C,.92)); numero(t,"311",s,1.05,1.85,.5,w=2.2)
t.estrella(4.0,1.75,1.18,.2)
# transportador de munición de la popa
t.caja(-.15,.75,-.65,.65,1.75,2.75,"#3c463b"); t.lin(*[[(-.16,-.6,z),(-.16,.6,z)] for z in (1.95,2.15,2.35,2.55)],[(-.16,0,1.8),(-.16,0,2.7)],c="#9aa593",o=.7,w=1.1); t.vara((.5,-.7,2.8),(-.5,-.7,2.1),3,"#4a5547"); t.vara((.5,.75,2.8),(-.5,.75,2.1),3,"#566253")
t.cil((2.9,.4,3.0),(2.9,.4,3.2),.4,C,"z"); t.vara((3.0,.4,3.4),(4.4,.4,3.55),2.2,"#272b24"); t.caja(2.75,3.05,.2,.6,3.2,3.45,"#3c463b"); t.disco((2.4,-.45,3.01),.34,tono(C,.9),eje="z"); t.vara((1.5,-.6,3.0),(1.5,-.6,3.75),4.4,"#4a5547"); t.vara((1.2,.6,2.95),(1.1,.6,4.9),.9,"#272b24")
guarda("v-ori-2-artilleria.svg",t.svg("""2S19 Msta-S (T2 oriental, artillería). Cámara de tierra; 19,2 px/m (11,9 m con el cañón). Hecho con
     fotos.
     Identidad: torre CAJÓN altísima de costado recto, con el número pintado, montada sobre casco de
     tanque de seis ruedas; en la popa, el transportador de munición; tubo vertical en el techo;
     freno de boca con ventanas. Verde grisáceo con estrella roja.""",[(-.3,-1.9),(6.9,-1.8),(7.4,1.8),(0,2.25)]))

t=T(18.2,None,None,"koa",TR); C="#66735a"; M="#3b443b"
casco(t,C,[1.0+i*.92 for i in range(6)],6.9,.72)
for x in (.7,1.6,2.5,3.4,4.3,5.2): t.disco((x+.2,1.75,.86),.1,"#1a1d16",0)
t.lin(*[[(x,1.75,.76),(x,1.75,1.43)] for x in (1.2,2.1,3.0,3.9,4.8)],o=.7,w=1)
t.plana([(1.5,1.75,1.45),(2.6,1.75,1.45),(2.2,1.75,.95),(1.7,1.75,1.0)],M,.85); t.plana([(4.3,1.75,1.45),(5.5,1.75,1.45),(5.2,1.75,1.0),(4.6,1.75,.8)],M,.85)
for y in (-.95,-.25,.45): t.disco((5.75,y+.25,1.43),.25,tono(C,.82),eje="z")
seguro(t,6.5,2.75,"#4a5443"); canon(t,4.9,2.15,12,7.4,.15,C,(3.4,4.3),"ranuras",oscuro="#333a31")
t.giros=[("y",rad(12),(4.9,0,2.15))]; t.cil((4.8,0,2.15),(6.5,0,2.15),.46,C,"x",r2=.27,n=14); t.lin([(6.0,.31*math.cos(a),2.15+.31*math.sin(a)) for a in (rad(g) for g in range(-40,150,15))],o=.8,w=1.3); t.giros=[]
torre(t,esp([(-.35,1.35),(.1,1.5),(4.2,1.5),(5.1,.8)]),esp([(-.35,1.4),(.1,1.56),(4.1,1.56),(5.0,.8)]),1.56,2.15,C); torre(t,esp([(-.35,1.4),(.1,1.56),(4.1,1.56),(5.0,.8)]),esp([(.1,.85),(.4,.95),(3.5,.95),(4.0,.55)]),2.15,2.75,C)
a=lambda x,z:(x,1.5+(z-1.56)*.1+.01,z); b=lambda x,z:(x,1.57-(z-2.15)*1.0,z)
t.plana([a(.5,1.57),a(1.5,1.57),a(1.9,2.15),b(1.5,2.6),b(.9,2.45),a(.7,2.0)],M,.88); t.plana([a(2.9,1.75),a(3.9,1.6),a(4.1,2.15),b(3.4,2.74),b(2.8,2.5),a(3.1,2.15)],M,.88)
t.plana([(1.2,-.9,2.76),(2.2,-.9,2.76),(1.9,.2,2.76),(1.3,0,2.76)],M,.88)
t.lin([a(.1,2.15),a(4.1,2.15)],[a(2.3,1.6),a(2.3,2.15),b(2.3,2.72)],o=.75,w=1.2); t.estrella(2.35,1.58,1.88,.24)
popa(t,-.9,.9,1.65,2.1,-.35,o=.8,w=1.1)
t.cil((2.6,.3,2.75),(2.6,.3,2.92),.4,C,"z"); t.caja(2.4,2.85,.1,.5,2.92,3.35,M); t.vara((2.8,.3,3.25),(4.2,.3,3.6),2.2,"#20241d"); t.caja(1.0,1.35,-.6,-.25,2.75,3.1,tono(C,.85)); t.vara((.5,.6,2.75),(.4,.6,4.8),.9,"#272b24")
guarda("v-ori-3-artilleria.svg",t.svg("""2S35 Koalitsiya-SV (T3 oriental, artillería). Cámara de tierra; 18,2 px/m: el cañón es enorme. Hecho
     con fotos.
     Identidad frente al Msta-S: torre BAJA y afilada, sin tripulación; cañón mucho más largo, que sale
     de un cono grueso y acaba en freno de RANURAS; faldón bajo y MANCHAS oscuras de camuflaje.""",[(-.5,-1.9),(6.7,-1.8),(7.2,1.8),(0,2.25)]))
