# Transportes de infantería de la rama europea.
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/comun_eur.py").read_text(encoding="utf8"),globals())

# ---------- Marder 1A3 ----------
t=T(20.9,None,None,"mar",TR); C,P,N=ALE; LL="#525f42"; W=[1.5+i*.78 for i in range(6)]
t.oruga(.35,6.7,-1.1,.45,.35,1.0,W,.31,LL,"proa"); t.caja(.3,6.2,-1.1,1.1,.45,1.0,tono(C,.5))
t.perfil([(.0,.8),(6.2,.8),(6.88,1.2),(5.9,1.5),(.1,1.72)],-1.2,1.2,C)
popa(t,-.75,.75,.95,1.62,.03,o=.9,w=1.3); t.lin([(.03,0,.95),(.03,0,1.62)],o=.8)
for y in (-1.15,.85): t.caja(-.12,.06,y,y+.3,1.2,1.5,tono(C,.85)); t.disco((-.13,y+.15,1.28),.05,"#8c2b1c",0,eje="x")
t.oruga(.35,6.7,1.55,.45,.35,1.0,W,.31,LL,"proa")
# casco alto, de costados inclinados, y cubierta de popa más baja
A0=[(-.02,1.63),(6.1,1.63),(6.85,1.35)]; A1=[(.1,1.4),(5.6,1.4),(5.9,1.25)]; B1=[(1.35,1.02),(4.55,1.02),(4.7,.9)]
torre(t,esp(A0),esp([(.02,1.6),(6.0,1.6),(6.5,1.35)]),1.05,1.36,C); torre(t,esp([(.02,1.55),(6.0,1.55),(6.5,1.3)]),esp([(.1,1.4),(5.3,1.4),(5.7,1.2)]),1.36,1.6,C)
torre(t,esp([(1.15,1.42),(5.1,1.42),(5.6,1.15)]),esp([(1.4,1.1),(4.3,1.1),(4.55,.95)]),1.58,2.02,C)
bandas(t,costado(-.02,6.1,1.635,1.05,1.36),[(P,.06,.2,.03),(N,.3,.38,.03),(P,.52,.66,-.03),(N,.76,.86,.02)])
for q,z in ((.62,1.05),(.62,1.36)): t.lin([(.0,1.64,z),(6.1,1.64,z)],o=.8,w=1.2)
# cajas de blindaje y equipo del A3, a lo largo del costado
for x0,x1 in ((.2,1.55),(1.6,2.95),(3.0,4.35),(4.4,5.4)): t.caja(x0,x1,1.36,1.66,1.37,1.8,C)
bandas(t,costado(.2,5.4,1.67,1.38,1.79),[(N,.0,.09,.02),(P,.2,.33,.04),(N,.45,.6,.02),(P,.75,.9,-.02)])
t.lin(*[[(x,1.675,1.38),(x,1.675,1.79)] for x in (.87,1.57,2.27,2.97,3.67,4.37,4.9)],o=.75,w=1.1)
# faldones de goma cortos
t.plana([(.7,1.65,1.05),(6.2,1.65,1.05),(6.2,1.65,.86),(.7,1.65,.86)],"#2b2f28",1,.8)
camo(t,techo(1.45,4.5,-1.05,1.05,2.03),[(P,[(.0,.0),(.2,.0),(.25,.5),(.08,.7)]),(N,[(.75,.4),(.95,.5),(.95,1),(.7,.9)])])
t.lin(*[[(x,-.95,2.03-(x-4.6)*.42),(x,.95,2.03-(x-4.6)*.42)] for x in (4.75,5.15)],o=.7,w=1.1); t.plana([(5.3,-.9,1.66),(5.3,-.1,1.66),(5.8,-.1,1.55),(5.8,-.9,1.55)],"#23271f",.85); escotilla(t,4.0,-.65,2.02,.3,C,.08)
for y in (-.7,.05): t.caja(1.55,2.05,y,y+.6,2.02,2.08,tono(C,1.03))
soldado(t,1.75,-.45,1.95,"#59633f","#4b5338"); soldado(t,1.7,.35,1.95,"#616b45","#4b5338")
# torreta baja y, por FUERA y encima, el cañón de 20 mm
torre(t,esp([(2.2,.7),(2.6,.95),(3.6,.95),(4.1,.55)]),esp([(2.3,.55),(2.65,.75),(3.45,.75),(3.8,.4)]),2.02,2.42,C)
H=[(2.6,.955,2.03),(3.6,.955,2.03),(3.45,.755,2.41),(2.65,.755,2.41)]; bandas(t,H,[(N,.1,.45,.1)]); marco(t,H,o=.7)
t.caja(2.45,3.3,-.32,.2,2.42,2.98,C,dx1=.12); bandas(t,costado(2.45,3.2,.205,2.43,2.95),[(P,.2,.6,.08)]); t.plana([(2.62,.21,2.6),(2.95,.21,2.6),(2.95,.21,2.82),(2.62,.21,2.82)],tono(C,.75),1,.6)
t.vara((3.2,-.05,2.7),(5.55,-.05,2.86),2.4,"#23251f"); t.vara((3.2,-.05,2.7),(4.0,-.05,2.755),4.4,"#3c4236")
# MILAN en la torreta, a estribor
t.vara((2.95,.6,2.42),(2.95,.6,2.72),2.6,"#3c4236"); t.giros=[("y",rad(5),(2.9,.62,2.8))]; t.cil((2.3,.62,2.82),(3.6,.62,2.82),.12,"#7f8a5c","x",tapa="#22251c",n=12); t.cil((3.6,.62,2.82),(3.68,.62,2.82),.145,"#3c4236","x",n=12); t.lin(*[[(x,.62+.125*math.cos(a),2.82+.125*math.sin(a)) for a in (rad(g) for g in range(-40,150,20))] for x in (2.6,3.3)],o=.8); t.giros=[]
antena(t,1.6,1.0,2.0); antena(t,1.6,-1.0,2.0)
guarda("v-eur-1-motorizada.svg",t.svg("""Marder 1A3 (T1 europeo, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con plano de
     líneas y fotos.
     Identidad: casco bajo de costados inclinados con CAJAS de blindaje a lo largo; seis ruedas; torreta
     pequeña con el cañón fino de 20 mm montado por FUERA, encima, y el tubo MILAN a un lado; dos
     soldados asomados detrás. Camuflaje OTAN alemán.""",[(-.1,-1.75),(6.5,-1.7),(7.0,1.7),(.1,2.1)]))

# ---------- blindados de ocho ruedas ----------
def ocho(t,C,X,r,yr,inf,med,sup,z,llanta):
    """Casco 8x8: tres plantas (media manga) a tres alturas. Las ruedas de estribor van encima."""
    lejos(t,X,yr,r,.4); a,b,c=z
    torre(t,esp(inf),esp(med),a,b,tono(C,.72)); torre(t,esp(med),esp(sup),b,c,C)
    S=[(*med[0],b),(*med[1],b),(*sup[1],c),(*sup[0],c)]; G=[(*med[1],b),(*med[2],b),(*sup[2],c),(*sup[1],c)]
    return S,G
# ---------- VBCI ----------
t=T(20.9,None,None,"vbc",TR); C,P,N=FRA; X=[1.05,2.6,4.1,5.6]
med=[(.0,1.49),(6.3,1.49),(7.6,1.2)]; sup=[(.1,1.3),(5.0,1.3),(5.25,1.1)]
S,F=ocho(t,C,X,.62,1.42,[(.15,1.2),(6.0,1.2),(6.75,1.0)],med,sup,(.62,1.32,2.28),"#2f332c")
bandas(t,S,[(N,.0,.1,.0),(P,.17,.3,.05),(N,.38,.52,-.04),(P,.62,.72,.05),(N,.82,.92,-.03)]); bandas(t,F,[(P,.1,.4,.1),(N,.7,.95,.0)])
bandas(t,[(7.6,1.2,1.32),(7.6,-1.2,1.32),(5.25,-1.1,2.28),(5.25,1.1,2.28)],[(N,.1,.35,.05),(P,.6,.9,-.05)])
marco(t,S,o=.7,w=1.1); marco(t,F,o=.7,w=1.1); s=lambda x,z:(x,1.495-(z-1.32)*.198,z)
t.lin(*[[s(x,1.36),s(x,2.24)] for x in (1.3,2.9,4.3)],[s(.1,1.85),s(5.3,1.85)],o=.45,w=1)
# popa: rampa con puerta y cajones
bandas(t,[(.0,-1.49,1.32),(.0,1.49,1.32),(.1,1.3,2.28),(.1,-1.3,2.28)],[(N,.0,.2,.05),(P,.45,.65,-.05)]); popa(t,-.85,.85,.9,2.1,.0,o=.9,w=1.4); popa(t,-.4,.4,1.05,1.95,-.01,o=.8)
for y in (-1.45,1.0): t.caja(-.3,.05,y,y+.45,1.35,2.0,tono(C,.9)); t.disco((-.31,y+.22,1.45),.06,"#8c2b1c",0,eje="x")
for x in X[::-1]: rueda(t,x,1.45,.62,.42,"#383d34")
camo(t,techo(.15,5.0,-1.25,1.25,2.285),[(N,[(.0,.0),(.2,.0),(.26,.5),(.1,.75),(0,.6)]),(P,[(.7,.5),(.9,.45),(1,.9),(.75,1)]),(N,[(.82,.0),(1,.0),(1,.3),(.86,.3)])])
for y in (-1.0,.15): t.caja(.45,1.5,y,y+.85,2.28,2.36,tono(C,1.03))
soldado(t,.95,-.55,2.2,"#5d6f45","#4f6040"); soldado(t,1.0,.55,2.2,"#66784c","#4f6040")
for x in (4.55,): escotilla(t,x,-.6,2.28,.3,C,.08)
t.plana([(5.35,-1.0,2.24),(5.35,-.2,2.24),(5.9,-.2,2.02),(5.9,-1.0,2.02)],"#1f221d",.85); t.lin(*[[(5.35+i*.14,-1.0,2.24-i*.057),(5.35+i*.14,-.2,2.24-i*.057)] for i in range(5)],c="#6f8a52",o=.8,w=.8)
# torre Dragar de un solo tripulante, con el cañón de 25 mm
t.vara((3.9,.0,2.72),(6.35,.0,2.9),2.8,"#23251f"); t.vara((3.9,.0,2.72),(4.7,.0,2.78),5,tono(C,.9)); t.vara((6.2,0,2.89),(6.4,0,2.905),4,"#191b17")
B=esp([(1.95,.8),(2.3,1.05),(3.5,1.05),(4.15,.5)]); A=esp([(2.05,.65),(2.4,.8),(3.35,.8),(3.8,.4)]); torre(t,B,A,2.28,2.95,C)
Q=[(2.3,1.055,2.29),(3.5,1.055,2.29),(3.35,.805,2.94),(2.4,.805,2.94)]; bandas(t,Q,[(N,.0,.3,.05),(P,.55,.85,-.05)]); marco(t,Q,o=.75,w=1.1)
humo(t,2.45,1.06,2.6,4,.2,0); escotilla(t,2.65,-.3,2.95,.33,C); soldado(t,2.65,-.3,2.95,"#66784c","#4f6040",.3); t.caja(3.0,3.4,.1,.5,2.95,3.25,C); visor(t,3.08,3.33,.51,3.02,3.2)
antena(t,2.1,.6,2.9,1.7); antena(t,.3,-1.1,2.28)
guarda("v-eur-2-motorizada.svg",t.svg("""VBCI (T2 europeo, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad: OCHO ruedas grandes repartidas por igual bajo un casco alto; proa larga en cuña; torre
     pequeña de un solo tripulante con el cañón de 25 mm y soldados asomados atrás. Camuflaje francés:
     verde vivo, pardo claro y negro.""",[(-.2,-1.5),(6.9,-1.5),(7.6,1.2),(6.3,1.75),(.0,1.95)]))

# ---------- Puma ----------
t=T(20.9,None,None,"pum",TR); C="#56674a"; P="#6a4c40"; N="#2d322e"; LL="#48533f"; W=[1.35+i*.8 for i in range(6)]
t.oruga(.2,7.0,-1.25,.5,.36,1.05,W,.32,LL,"proa"); t.caja(.3,6.4,-1.25,1.25,.45,1.05,tono(C,.5))
t.perfil([(.05,.8),(6.3,.8),(7.4,1.4),(5.9,2.0),(.1,2.12)],-1.4,1.4,C)
t.oruga(.2,7.0,1.75,.5,.36,1.05,W,.32,LL,"proa")
# blindaje lateral: módulos anchos y lisos, de canto achaflanado, sobre una tira de reja negra
t.prisma([(.5,1.4,.62),(6.0,1.4,.62),(6.2,1.4,.98),(.5,1.4,.98)],[(.5,1.82,.62),(6.0,1.82,.62),(6.2,1.82,.98),(.5,1.82,.98)],"#262923"); t.lin(*[[(.5,1.83,z),(6.05,1.83,z)] for z in (.72,.81,.9)],c="#77806b",o=.9,w=.9)
torre(t,esp([(.0,1.86),(5.9,1.86),(7.3,1.5)]),esp([(.05,1.84),(5.7,1.84),(6.7,1.45)]),.98,1.72,C); torre(t,esp([(.05,1.84),(5.7,1.84),(6.7,1.45)]),esp([(.15,1.42),(5.2,1.42),(5.6,1.15)]),1.72,2.12,C)
S=[(.0,1.87,.98),(5.9,1.87,.98),(5.7,1.85,1.72),(.05,1.85,1.72)]; S2=[(.05,1.845,1.72),(5.7,1.845,1.72),(5.2,1.425,2.12),(.15,1.425,2.12)]; F=[(5.9,1.865,.98),(7.3,1.505,.98),(6.7,1.455,1.72),(5.7,1.845,1.72)]
V=[(N,.03,.14,.03),(P,.22,.34,-.03),(N,.42,.56,.04),(P,.68,.78,.03),(N,.88,.97,-.02)]
bandas(t,S,V); bandas(t,S2,V); bandas(t,F,[(P,.3,.7,.1)]); marco(t,S,o=.7,w=1.1); marco(t,S2,o=.7,w=1.1); marco(t,F,o=.7,w=1.1)
t.lin(*[[(x,1.875,.99),(x*.995,1.855,1.71),(x*.97+.05,1.43,2.12)] for x in (1.25,2.5,3.75)],o=.75,w=1.2)
# escape del motor en el costado
t.plana([(4.15,1.86,1.35),(5.2,1.86,1.35),(5.05,1.62,1.93),(4.15,1.62,1.93)],"#171a16",1,.9); t.lin(*[[(4.17,1.875-k*.045,1.41+k*.105),(5.17-k*.03,1.875-k*.045,1.41+k*.105)] for k in range(5)],c="#7b866c",o=1,w=.9)
# popa con reja contra cohetes
t.caja(-.35,.0,-1.6,1.6,.95,1.95,tono(C,.62)); t.lin(*[[(-.36,-1.6,z),(-.36,1.6,z)] for z in (1.0,1.18,1.36,1.54,1.72,1.9)],*[[(-.36,y,.97),(-.36,y,1.93)] for y in (-1.6,-.8,0,.8,1.6)],c="#8d987c",o=.9,w=.9)
for y in (-1.35,1.25): t.disco((-.37,y,1.45),.07,"#a3321f",0,eje="x")
camo(t,techo(.2,5.2,-1.4,1.4,2.125),[(N,[(.0,.0),(.16,.0),(.2,.5),(.0,.6)]),(P,[(.1,.65),(.32,.6),(.34,1),(.12,1)]),(N,[(.78,.55),(1,.5),(1,1),(.82,1)])])
t.lin(*[[(5.6+i*.3,-1.0,2.0-i*.12),(5.6+i*.3,1.0,2.0-i*.12)] for i in range(3)],o=.6,w=1); t.disco((5.0,.7,2.13),.3,tono(C,.88),eje="z")
for y in (.1,.75): t.caja(.4,1.3,y,y+.55,2.12,2.19,tono(C,1.03))
soldado(t,.85,.95,2.03,"#5b6545","#49523a")
# torre SIN tripulación, corrida a babor; cañón de 30 mm con camisa calada
Y=-.35
t.vara((5.3,Y,2.72),(7.35,Y,2.9),2.6,"#20231e"); t.vara((7.1,Y,2.88),(7.4,Y,2.905),4.6,"#181a16")
t.giros=[("y",rad(5),(4.1,Y,2.6))]; t.caja(4.1,5.75,Y-.13,Y+.13,2.48,2.76,tono(N,1.12)); t.lin(*[[(4.5+i*.24,Y+.14,2.62),(4.62+i*.24,Y+.14,2.62)] for i in range(5)],c="#0f110e",o=1,w=2.4); t.giros=[]
D=[(1.85,.75),(2.3,1.12),(3.7,1.12),(4.55,.45)]; E=[(1.95,.6),(2.35,.86),(3.5,.86),(4.05,.35)]
m=lambda R,z:[(x,Y+y,z) for x,y in R]+[(x,Y-y,z) for x,y in R[::-1]]
t.prisma(m([(1.95,.6),(2.4,.95),(3.6,.95),(4.3,.4)],2.12),m(D,2.35),tono(C,.85)); t.prisma(m(D,2.35),m(E,2.88),C)
Q=[(2.3,Y+1.125,2.36),(3.7,Y+1.125,2.36),(3.5,Y+.865,2.87),(2.35,Y+.865,2.87)]; bandas(t,Q,[(P,.0,.28,.06),(N,.5,.85,-.06)]); marco(t,Q,o=.8,w=1.1)
t.lin([(2.75,Y+1.13,2.5),(3.05,Y+1.13,2.5)],[(2.9,Y+1.1,2.42),(2.9,Y+1.05,2.6)],c="#e6e6da",o=.9,w=1.3)
t.caja(1.55,2.0,Y-.7,Y+.7,2.3,2.8,N); humo(t,3.72,Y+.98,2.5,3,.16,-.11)
# visor alto del jefe, el palo que lo delata
t.cil((2.6,Y+.1,2.88),(2.6,Y+.1,3.12),.2,N,"z"); t.caja(2.38,2.86,Y-.14,Y+.34,3.12,3.68,tono(C,.82)); t.plana([(2.46,Y+.35,3.2),(2.78,Y+.35,3.2),(2.78,Y+.35,3.6),(2.46,Y+.35,3.6)],"#14181a",1,.6)
t.caja(3.3,3.75,Y+.2,Y+.55,2.86,3.1,tono(C,.9)); visor(t,3.36,3.68,Y+.56,2.91,3.06); antena(t,2.0,Y+.55,2.8,1.5); antena(t,.3,-1.3,2.12)
guarda("v-eur-3-motorizada.svg",t.svg("""Puma (T3 europeo, motorizada). Cámara y escala de tierra (20,9 px/m). Hecho con fotos.
     Identidad: el más ancho de la serie; costado de MÓDULOS lisos achaflanados con la rejilla del escape
     en medio y tira de reja negra abajo; torre SIN tripulación, corrida a un lado, con el VISOR alto
     encima y el cañón de 30 mm en camisa calada; reja en la popa. Camuflaje OTAN oscuro.""",[(-.4,-1.95),(6.6,-1.9),(7.4,1.5),(6.0,2.1),(-.2,2.3)]))
