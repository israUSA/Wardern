# Tanques de la rama europea, con el camuflaje OTAN de tres tonos (verde, pardo y negro).
rad=math.radians
TR="#15180f"
esp=lambda R:R+[(x,-y) for x,y in R[::-1]]
def torre(t,B,A,z0,z1,c): t.prisma([(x,y,z0) for x,y in B],[(x,y,z1) for x,y in A],c)
def rejilla(t,y0,y1,zs,x=0,**k): t.lin(*[[(x,y0,z),(x,y1,z)] for z in zs],**k)
def marco(t,Q,**k): t.lin(Q+[Q[0]],**k)
def ametra(t,x,y,z,L=1.5,c="#23251f",caja="#3c4034"):
    t.vara((x,y,z),(x+L,y,z+L*.09),2.2,c); t.caja(x-.3,x+.12,y-.1,y+.1,z-.12,z+.12,c); t.caja(x-.2,x+.1,y+.1,y+.3,z-.14,z+.1,caja)
def camo(t,Q,L):
    """Manchas sobre una cara plana. Q = sus cuatro esquinas (abajo-popa, abajo-proa, arriba-proa, arriba-popa);
    L = [(color, [(u,v)...])] con u de popa a proa y v de abajo arriba, de 0 a 1. Toman la luz de la cara."""
    q=[t.w(p) for p in Q]; n=n3(cr(sb(q[1],q[0]),sb(q[2],q[1])))
    if dt(n,t.V)<0: n=tuple(-a for a in n)
    l=.58+.62*max(0,dt(n,LUZ)); a,b,c,d=Q; k=lambda v:min(1,max(0,v))
    for col,P in L:
        t.plana([tuple((a[i]*(1-k(u))+b[i]*k(u))*(1-k(v))+(d[i]*(1-k(u))+c[i]*k(u))*k(v) for i in range(3)) for u,v in P],tono(col,l))
def franja(a,b,c,d,o=.03): # franja ondulada: a-b abajo, c-d arriba
    return [(a,0),(b,0),((b+d)/2+o*1.6,.38),((b+d)/2-o,.66),(d,1),(c,1),((a+c)/2-o*1.4,.62),((a+c)/2+o*1.3,.33)]
costado=lambda x0,x1,y,z0,z1:[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]
techo=lambda x0,x1,y0,y1,z:[(x0,y1,z),(x1,y1,z),(x1,y0,z),(x0,y0,z)]
def tubo(t,x,z,ang,L,r,V): # manchas del cañón: anillos anchos de otro color
    t.giros=[("y",rad(ang),(x,0,z))]
    for a,b,c in V: t.cil((x+a,0,z),(x+b,0,z),r,c,"x",n=12)
    t.giros=[]

# ---------- Leopard 1A5 ----------
t=T(20.9,None,None,"l1a",TR); C="#66754f"; P="#6b4c37"; N="#34382f"; LL="#59664a"; W=[1.12+i*.77 for i in range(7)]
t.oruga(.0,6.8,-1.08,.55,.38,1.02,W,.31,LL,"popa"); t.caja(.15,6.0,-1.08,1.08,.45,1.05,tono(C,.5))
t.perfil([(.0,.8),(6.3,.85),(6.75,1.12),(5.35,1.55),(.12,1.62)],-1.1,1.1,C)
rejilla(t,-.95,.95,(.98,1.12,1.26,1.4),.05,o=.6,w=1); t.disco((.04,-.75,1.2),.11,"#8c2b1c",.5,eje="x"); t.disco((.04,.75,1.2),.11,"#8c2b1c",.5,eje="x")
t.oruga(.0,6.8,1.63,.55,.38,1.02,W,.31,LL,"popa")
# cajones laterales: chapa baja y casi vertical, con las PERSIANAS del radiador junto a la popa
t.prisma([(-.02,1.04,1.02),(6.55,1.04,1.02),(6.55,1.64,1.02),(-.02,1.64,1.02)],[(.1,1.04,1.6),(5.35,1.04,1.55),(5.35,1.52,1.55),(.1,1.52,1.6)],C)
S=[(-.02,1.645,1.03),(6.5,1.645,1.03),(5.35,1.525,1.54),(.1,1.525,1.59)]
camo(t,S,[(P,franja(.3,.42,.36,.5)),(N,franja(.5,.62,.44,.54)),(P,franja(.74,.88,.66,.8)),(N,franja(.94,1,.9,1))])
s=lambda x,z:(x,1.645-(z-1.02)*.21,z)
t.plana([s(.12,1.12),s(1.72,1.12),s(1.72,1.54),s(.16,1.55)],"#1c1f18",.95,.8); t.lin(*[[s(.16,z),s(1.7,z)] for z in (1.17,1.24,1.31,1.38,1.45,1.51)],c="#7d8a68",o=1,w=1.1)
# faldón corto de goma, con el borde ondulado que deja ver las ruedas
t.plana([(.75,1.66,1.06),(6.35,1.66,1.06),(6.3,1.66,.88)]+[(5.95-i*.42,1.66,.78 if i%2 else .87) for i in range(13)]+[(.75,1.66,.84)],"#2f332b",1,.8)
camo(t,techo(1.9,5.3,-1.45,1.5,1.585),[(N,[(.0,.0),(.18,.0),(.24,.5),(.12,1),(.0,1)]),(P,[(.8,0),(1,0),(1,.5),(.86,.4)])])
t.lin(*[[(x,-1.0,1.63),(x,1.0,1.63)] for x in (.35,.6,.85,1.1,1.35)],o=.55,w=1); t.lin([(1.75,-1.1,1.62),(1.75,1.5,1.62)],o=.6)
# garras de hielo en el glacis
t.plana([(5.5,-.7,1.52),(5.5,.7,1.52),(6.1,.7,1.34),(6.1,-.7,1.34)],"#23261f",.85); t.lin(*[[(x,-.7,1.52-(x-5.5)*.3),(x,.7,1.52-(x-5.5)*.3)] for x in (5.65,5.8,5.95)],c="#8a9474",o=.8,w=1)
canon(t,4.8,2.02,4,4.75,.1,C,(2.05,2.75),None)
tubo(t,4.8,2.02,4,4.75,.106,[(3.3,3.95,P),(4.35,4.75,N)])
t.giros=[("y",rad(4),(4.8,0,2.02))]; t.lin(*[[(x,.11*math.cos(a),2.02+.11*math.sin(a)) for a in (rad(g) for g in range(-40,150,20))] for x in (6.4,7.95,8.5)],o=.7,w=1.1)
t.caja(4.65,5.35,-.5,.5,1.76,2.3,C,dx1=.22,dy=.08); t.giros=[]
# cesta y cajón detrás de la torre
t.caja(1.2,1.95,-.95,.95,1.8,2.22,tono(C,.9)); t.lin(*[[(1.19,y,1.82),(1.19,y,2.21)] for y in (-.5,0,.5)],o=.7,w=1); t.lin([(1.19,-.95,2.02),(1.19,.95,2.02)],o=.6)
B=esp([(1.85,.95),(2.6,1.2),(3.9,1.3),(4.75,.85),(5.05,.5)]); M=esp([(1.75,1.0),(2.6,1.32),(3.9,1.42),(4.85,.9),(5.15,.5)]); A=esp([(1.95,.82),(2.7,1.0),(3.7,1.02),(4.35,.7),(4.6,.42)])
torre(t,B,M,1.6,1.84,C); torre(t,M,A,1.84,2.36,C)
# blindaje atornillado: placas separadas con su junta
cara=lambda i:[(*M[i],1.84),(*M[i+1],1.84),(*A[i+1],2.36),(*A[i],2.36)]
camo(t,cara(0),[(N,franja(.1,.6,.3,.9))]); camo(t,cara(1),[(P,franja(.35,.8,.2,.62)),(N,franja(.95,1,.9,1))]); camo(t,cara(2),[(N,franja(.0,.35,.0,.25)),(P,franja(.7,1,.8,1))])
for i in (0,1,2): marco(t,cara(i),o=.75,w=1.1)
t.lin([(3.25,1.375,1.84),(3.2,1.015,2.36)],o=.7,w=1.1)
camo(t,techo(1.95,4.4,-.95,.95,2.365),[(P,[(.05,.35),(.35,.2),(.5,.55),(.3,.95),(.05,.8)]),(N,[(.62,.0),(.85,.1),(.95,.5),(.75,.7),(.6,.4)])])
for i in range(4): t.disco((2.05+i*.17,1.17+i*.075,2.02),.07,"#20231d",.5)
t.disco((2.65,-.45,2.37),.3,tono(C,.88),eje="z"); t.cil((3.15,.42,2.36),(3.15,.42,2.5),.33,C,"z"); t.disco((3.15,.42,2.51),.24,tono(C,.8),eje="z")
# cajón del visor EMES 18, lo que distingue al A5
t.caja(3.65,4.3,.22,.82,2.34,2.72,C,dx1=.06); t.plana([(3.78,.83,2.44),(4.16,.83,2.44),(4.14,.83,2.62),(3.78,.83,2.62)],"#1d2c33",1,.6)
t.cil((3.6,-.05,2.36),(3.6,-.05,2.72),.13,N,"z"); ametra(t,2.6,-.45,2.68,1.35)
t.vara((2.1,.75,2.3),(2.0,.75,4.1),.9,"#272b22"); t.vara((2.1,-.75,2.3),(2.0,-.75,4.1),.9,"#272b22")
guarda("v-eur-1-mbt.svg",t.svg("""Leopard 1A5 (T1 europeo, tanque). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad: LIGERO y afilado; siete ruedas a la vista bajo un faldón corto de goma ondulado;
     PERSIANAS largas del radiador en el costado, junto a la popa; torre pequeña de placas
     atornilladas con el cajón del visor EMES 18 y cesta detrás. Camuflaje OTAN de tres tonos.""",[(-.1,-1.8),(6.6,-1.75),(7.0,1.75),(0,2.15)]))

# ---------- Leopard 2A6 ----------
t=T(20.6,None,None,"l2a",TR); C="#5a6b47"; P="#5f4535"; N="#2f332d"; LL="#4f5d40"; W=[1.2+i*.83 for i in range(7)]
t.oruga(.05,7.55,-1.18,.62,.4,1.12,W,.35,LL,"popa"); t.caja(.2,6.8,-1.2,1.2,.45,1.1,tono(C,.5))
t.perfil([(.0,.85),(7.0,.9),(7.7,1.2),(5.9,1.66),(.05,1.7)],-1.2,1.2,C)
t.perfil([(.0,1.2),(7.6,1.2),(6.1,1.62),(.05,1.7)],-1.78,1.78,C)
# popa: rejilla ancha y curva del radiador
t.plana([(-.01,-1.35,1.24),(-.01,1.35,1.24),(.03,1.35,1.64),(.03,-1.35,1.64)],"#1b1e18",.95,.8); rejilla(t,-1.32,1.32,(1.32,1.44,1.56),-.01,c="#7b8767",o=.9,w=.9)
t.oruga(.05,7.55,1.8,.62,.4,1.12,W,.35,LL,"popa")
# faldones: chapa fina ondulada detrás y bloque grueso delante
t.prisma([(.85,1.76,.92),(5.0,1.76,.92),(5.0,1.76,1.66),(.05,1.76,1.66),(.05,1.76,1.2)],[(.85,1.86,.92),(5.0,1.86,.92),(5.0,1.86,1.66),(.05,1.86,1.66),(.05,1.86,1.2)],C)
t.plana([(.85,1.87,.93),(1.4,1.87,.93),(1.75,1.87,.8),(2.3,1.87,.8),(2.65,1.87,.93),(3.2,1.87,.93),(3.55,1.87,.8),(4.1,1.87,.8),(4.45,1.87,.93)],tono(C,.86),1,.7)
camo(t,costado(.6,5.0,1.87,.94,1.65),[(N,franja(.0,.16,.0,.1)),(P,franja(.24,.36,.3,.42)),(N,franja(.46,.66,.56,.72)),(P,franja(.86,1,.92,1))])
t.lin(*[[(x,1.875,.95),(x,1.875,1.64)] for x in (1.3,2.2,3.1,4.05)],[(.1,1.875,1.45),(5.0,1.875,1.45)],o=.65,w=1)
t.plana(costado(3.3,3.75,1.88,1.48,1.62),"#1c1f19"); t.lin(*[[(x,1.885,1.49),(x,1.885,1.61)] for x in (3.4,3.5,3.6)],c="#7b8767",o=.9,w=.8)
t.prisma([(4.95,1.76,.74),(6.9,1.76,.74),(7.55,1.76,1.1),(7.1,1.76,1.42),(4.95,1.76,1.5)],[(4.95,1.96,.74),(6.9,1.96,.74),(7.55,1.96,1.1),(7.1,1.96,1.42),(4.95,1.96,1.5)],C)
camo(t,costado(4.95,7.05,1.97,.75,1.42),[(N,franja(.22,.5,.36,.66,.05)),(P,franja(.82,1,.78,.96))]); t.lin(*[[(x,1.975,.76),(x,1.975,1.46)] for x in (5.62,6.3)],o=.85,w=1.2)
# cubierta del motor con sus DOS ventiladores redondos
for y in (-.78,.78):
    t.disco((.82,y,1.705),.52,tono(N,1.05),.9,eje="z"); t.lin(*[[(.82+.5*math.cos(a),y+.5*math.sin(a),1.71),(.82-.5*math.cos(a),y-.5*math.sin(a),1.71)] for a in (rad(g) for g in range(0,180,30))],c="#7b8767",o=.8,w=.8); t.disco((.82,y,1.71),.13,C,.6,eje="z")
t.lin([(1.5,-1.7,1.7),(1.5,1.7,1.7)],o=.6)
camo(t,techo(5.4,6.3,-1.7,1.7,1.62),[(N,[(0,.1),(.7,.0),(1,.3),(.4,.5)])])
# cañón L/55: el más largo de todos
canon(t,6.0,2.14,3,4.95,.108,C,(1.75,2.45),None)
tubo(t,6.0,2.14,3,4.95,.112,[(2.9,3.6,N)])
t.giros=[("y",rad(3),(6.0,0,2.14))]; t.lin(*[[(x,.12*math.cos(a),2.14+.12*math.sin(a)) for a in (rad(g) for g in range(-40,150,20))] for x in (7.3,9.8,10.6)],o=.7,w=1.1); t.caja(5.7,6.55,-.3,.3,1.92,2.34,tono(C,.92),dx1=.12,dy=.05); t.giros=[]
# cesta de popa con lona
t.caja(.72,1.25,-1.15,1.15,1.95,2.42,tono(N,1.12)); t.lin(*[[(.71,y,1.96),(.71,y,2.41)] for y in (-.7,-.25,.25,.7)],c="#8b957a",o=.7,w=1)
# torre: caja recta detrás y CUÑA hueca delante, en punta de flecha
torre(t,esp([(1.15,1.25),(4.5,1.42)]),esp([(1.2,1.18),(4.5,1.32)]),1.82,2.56,C)
B=esp([(4.2,1.3),(5.0,1.2),(6.1,.45)]); M=esp([(4.1,1.52),(5.25,1.42),(6.75,.42)]); A=esp([(4.1,1.32),(4.75,1.16),(5.35,.42)])
torre(t,B,M,1.8,2.1,tono(C,.82)); torre(t,M,A,2.1,2.56,C)
L=[(1.17,1.258,1.84),(4.1,1.408,1.84),(4.1,1.308,2.55),(1.2,1.188,2.55)]
camo(t,L,[(N,franja(.0,.22,.0,.3,.05)),(P,franja(.42,.56,.5,.62)),(N,franja(.8,1,.7,.96))]); marco(t,L,o=.7,w=1)
F=[(4.1,1.525,2.1),(5.25,1.425,2.1),(4.75,1.165,2.56),(4.1,1.325,2.56)]; G=[(5.25,1.425,2.1),(6.75,.425,2.1),(5.35,.425,2.56),(4.75,1.165,2.56)]
camo(t,F,[(P,franja(.55,1,.3,.9,.05))]); camo(t,G,[(N,franja(.3,.62,.3,.7,.06))]); marco(t,F,o=.8,w=1.2); marco(t,G,o=.8,w=1.2)
camo(t,techo(1.25,4.6,-1.2,1.2,2.565),[(N,[(.0,.0),(.22,.0),(.32,.35),(.18,.6),(.0,.5)]),(P,[(.4,.55),(.62,.5),(.7,.9),(.45,1)]),(N,[(.75,.0),(1,.0),(1,.35),(.82,.45)])])
# lanzafumígenos: dos filas de cuatro en el costado
for f in (0,1):
    for i in range(4): t.cil((1.75+i*.3,1.24+i*.015,2.12+f*.2),(1.95+i*.3,1.24+i*.015,2.12+f*.2),.07,"#3b4035","x",tapa="#1a1c17",n=10)
t.plana([(1.62,1.3,2.0),(2.98,1.36,2.0),(2.98,1.36,2.06),(1.62,1.3,2.06)],"#23261f")
t.lin([(3.1,-1.2,2.57),(3.1,1.2,2.57)],o=.4); t.disco((2.4,-.5,2.575),.36,tono(C,.86),eje="z"); t.disco((2.4,-.5,2.58),.24,tono(C,.72),.5,eje="z")
t.cil((2.75,.5,2.56),(2.75,.5,2.7),.37,C,"z"); t.disco((2.75,.5,2.71),.26,tono(C,.78),eje="z")
t.cil((3.5,.35,2.56),(3.5,.35,2.98),.19,tono(C,.95),"z"); t.plana([(3.42,.55,2.74),(3.62,.55,2.74),(3.62,.55,2.92),(3.42,.55,2.92)],"#1d2c33",1,.5)
t.caja(4.05,4.6,.35,.85,2.54,2.66,tono(C,.9)); ametra(t,2.3,-.5,2.9,1.4)
t.vara((1.4,1.0,2.55),(1.3,1.0,4.3),.9,"#23261f"); t.vara((1.4,-1.0,2.55),(1.3,-1.0,4.3),.9,"#23261f")
guarda("v-eur-2-mbt.svg",t.svg("""Leopard 2A6 (T2 europeo, tanque). Cámara de tierra; 20,6 px/m. Hecho con fotos.
     Identidad: torre larga de costado recto que acaba en CUÑA, en punta de flecha; cañón L/55, el más
     largo de la serie; lanzafumígenos en dos filas al costado; dos VENTILADORES redondos sobre el
     motor; faldón ondulado con el bloque grueso delante. Camuflaje OTAN, verde oscuro y negro.""",[(-.1,-2.0),(7.4,-1.95),(7.9,2.0),(.0,2.4)]))

# ---------- Leclerc XLR ----------
t=T(20.9,None,None,"lec",TR); C="#5f8242"; P="#8a6145"; N="#2c2e2c"; LL="#46503c"; W=[1.35+i*.86 for i in range(6)]
t.oruga(.05,6.75,-1.15,.62,.4,1.08,W,.35,LL,"popa"); t.caja(.2,6.0,-1.15,1.15,.45,1.05,tono(C,.45))
t.perfil([(.0,.8),(6.2,.85),(6.85,1.15),(5.2,1.52),(.05,1.6)],-1.75,1.75,C)
# popa oscura con rejilla y luces
t.plana([(-.01,-1.2,.95),(-.01,1.2,.95),(.03,1.2,1.52),(.03,-1.2,1.52)],"#1c1f1b",.95,.8); rejilla(t,-1.15,1.15,(1.06,1.18,1.3,1.42),0,c="#6f8a52",o=.9,w=.9)
t.oruga(.05,6.75,1.75,.62,.4,1.08,W,.35,LL,"popa")
# faldón recto y completo, alto, con tira de goma negra abajo: apenas deja ver las ruedas
t.prisma([(1.15,1.72,.72),(6.3,1.72,.72),(6.85,1.72,1.12),(5.6,1.72,1.52),(1.15,1.72,1.58)],[(1.15,1.88,.72),(6.3,1.88,.72),(6.85,1.88,1.12),(5.6,1.88,1.52),(1.15,1.88,1.58)],C)
camo(t,costado(1.15,5.6,1.89,.73,1.52),[(N,franja(.0,.1,.0,.14,.02)),(P,franja(.2,.34,.12,.26)),(N,franja(.44,.62,.54,.7)),(P,franja(.72,.8,.8,.94)),(N,franja(.9,1,1,1))])
t.plana([(5.6,1.895,.73),(6.3,1.895,.73),(6.82,1.895,1.12),(5.9,1.895,1.43)],tono(N,.87)); camo(t,[(5.95,1.9,.74),(6.3,1.9,.74),(6.55,1.9,1.2),(6.2,1.9,1.31)],[(P,[(0,0),(1,0),(1,1),(0,1)])])
t.lin(*[[(x,1.9,.73),(x,1.9,1.55)] for x in (2.1,3.05,4.0,4.95,5.75)],o=.8,w=1.2)
t.prisma([(1.15,1.74,.5),(6.05,1.74,.5),(6.3,1.74,.74),(1.15,1.74,.74)],[(1.15,1.85,.5),(6.05,1.85,.5),(6.3,1.85,.74),(1.15,1.85,.74)],"#25272a"); t.lin(*[[(x,1.86,.51),(x,1.86,.73)] for x in (2.1,3.05,4.0,4.95)],c="#6a6d68",o=.7,w=.9)
camo(t,techo(4.9,5.9,-1.7,1.7,1.5),[(N,[(0,0),(.6,0),(.9,.4),(.2,.6)]),(P,[(.1,.75),(.8,.7),(.9,1),(0,1)])])
# reja contra cohetes en la zaga (paquete XLR)
def reja(x0,x1,y,z0,z1,n,c="#7d8a64"):
    t.lin(*[[(x0,y,z0+(z1-z0)*i/n),(x1,y,z0+(z1-z0)*i/n)] for i in range(n+1)],c="#14170f",o=1,w=2.1); t.lin(*[[(x0,y,z0+(z1-z0)*i/n),(x1,y,z0+(z1-z0)*i/n)] for i in range(n+1)],c=c,o=1,w=1)
    t.lin(*[[(x,y,z0),(x,y,z1)] for x in (x0,(x0+x1)/2,x1)],c="#14170f",o=1,w=1.6)
reja(-.05,1.1,1.9,.78,1.55,6)
t.lin(*[[(x,-1.3,1.6),(x,1.3,1.6)] for x in (.3,.5,.7,.9)],o=.6,w=1)
canon(t,5.2,2.02,4,4.7,.125,C,None,None)
tubo(t,5.2,2.02,4,4.7,.13,[(1.35,2.3,P),(3.2,3.9,N)])
t.giros=[("y",rad(4),(5.2,0,2.02))]; t.lin(*[[(x,.135*math.cos(a),2.02+.135*math.sin(a)) for a in (rad(g) for g in range(-40,150,20))] for x in (6.5,7.5,8.4,9.75)],o=.7,w=1.1); t.caja(4.95,5.75,-.36,.36,1.78,2.24,P,dx1=.2,dy=.06); t.giros=[]
# torre: baja y MUY ancha, con cajones a los lados que vuelan sobre el casco
t.caja(.85,1.75,-1.35,1.35,1.72,2.24,P,dx0=.06)
for z in (1.8,1.98,2.16): t.vara((.8,-1.38,z),(.8,1.38,z),1.1,"#5d6b4a")
for y in (-1.38,-.7,0,.7,1.38): t.vara((.8,y,1.76),(.8,y,2.2),1.1,"#5d6b4a")
B=esp([(1.6,1.5),(4.2,1.66),(5.45,.8),(5.55,.4)]); M=esp([(1.55,1.58),(4.3,1.76),(5.65,.85),(5.75,.4)]); A=esp([(1.7,1.22),(4.0,1.28),(4.85,.7),(4.95,.36)])
torre(t,B,M,1.62,1.86,tono(C,.9)); torre(t,M,A,1.86,2.3,C)
H=[(1.55,1.585,1.86),(4.3,1.765,1.86),(4.0,1.285,2.3),(1.7,1.225,2.3)]; J=[(4.3,1.765,1.86),(5.65,.855,1.86),(4.85,.705,2.3),(4.0,1.285,2.3)]; K=[(1.6,1.505,1.63),(4.2,1.665,1.63),(4.3,1.765,1.85),(1.55,1.585,1.85)]
camo(t,H,[(N,franja(.0,.26,.0,.2,.04)),(P,franja(.4,.56,.5,.66)),(N,franja(.82,1,.76,1))]); camo(t,K,[(N,franja(.0,.3,.0,.26,.02)),(P,franja(.44,.6,.4,.56)),(N,franja(.84,1,.82,1))]); camo(t,J,[(N,franja(.0,.25,.0,.12,.03)),(P,franja(.6,.9,.55,.9,.04))])
for q in (H,J,K): marco(t,q,o=.75,w=1.1)
t.lin(*[[(a,1.585+(a-1.55)*.0655,1.86),(b,1.225+(b-1.7)*.026,2.3)] for a,b in ((2.45,2.45),(3.4,3.25))],o=.75,w=1.1)
for i in range(4): t.disco((1.72+i*.17,1.555+i*.011,1.96),.06,"#191b17",.5)
camo(t,techo(1.75,4.6,-1.15,1.2,2.305),[(P,[(.05,.0),(.3,.0),(.36,.3),(.12,.42)]),(N,[(.42,.1),(.62,.0),(.74,.4),(.58,.7),(.4,.45)]),(P,[(.75,.65),(.95,.55),(1,.9),(.8,1)])])
# visor alto del tirador, visor panorámico del jefe y estación de armas a distancia
t.caja(3.75,4.4,-1.0,-.4,2.28,2.62,C,dx1=.1); t.cil((3.35,-.35,2.3),(3.35,-.35,2.78),.23,tono(C,1.05),"z"); t.caja(3.2,3.55,-.5,-.2,2.78,3.0,C)
t.disco((2.6,-.55,2.31),.32,tono(C,.84),eje="z"); t.cil((2.75,.5,2.3),(2.75,.5,2.42),.36,C,"z"); t.disco((2.75,.5,2.43),.26,tono(C,.78),eje="z")
t.caja(3.85,4.35,.35,.8,2.28,2.5,C); t.plana([(3.95,.81,2.33),(4.25,.81,2.33),(4.25,.81,2.45),(3.95,.81,2.45)],"#1d2c33",1,.5)
t.cil((2.15,.35,2.3),(2.15,.35,2.5),.22,N,"z"); t.caja(2.0,2.4,.2,.5,2.5,2.85,"#3a3f34"); t.vara((2.4,.35,2.74),(3.55,.35,2.86),2.1,"#20221d"); t.caja(2.0,2.35,.52,.72,2.52,2.8,tono(C,.95))
t.vara((1.85,1.0,2.3),(1.75,1.0,4.1),.9,"#23261f"); t.vara((1.85,-1.0,2.3),(1.75,-1.0,4.1),.9,"#23261f")
guarda("v-eur-3-mbt.svg",t.svg("""Leclerc XLR (T3 europeo, tanque). Cámara y escala de tierra (20,9 px/m). Hecho con fotos del Leclerc
     de serie; lo propio del XLR (reja en la zaga y estación de armas a distancia) va de sus descripciones,
     porque no hay fotos libres en Commons.
     Identidad: torre BAJA y muy ancha, con cajones que vuelan sobre el casco; faldón alto y recto con tira
     de goma negra, casi sin ruedas a la vista; cañón SIN bulto a media caña; visor panorámico alto.
     Camuflaje francés: verde vivo, pardo claro y negro.""",[(-.1,-2.0),(6.6,-1.9),(7.0,1.9),(.0,2.35)]))
