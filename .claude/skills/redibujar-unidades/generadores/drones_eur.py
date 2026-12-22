# Drones de la rama europea. Reutiliza las piezas de drones.py.
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/drones.py").read_text(encoding="utf8").split("# ---------- RQ-2")[0],globals())
f=lambda c,p,o=1:f'<path fill="{c}" fill-opacity="{o}" d="{p}"/>'

# ---------- CL-289 ----------
d=D(60,20,"cl2"); ink="#1d1f14"
F=[(0,0),(.055,.1),(.12,.32),(.18,.62),(.215,.95),(.225,1.3),(.225,2.95),(.2,3.25),(.15,3.5),(0,3.52)]
W=[(.2,2.45),(.68,2.86),(.72,2.92),(.72,3.16),(.2,3.16)]; C=[(.2,1.0),(.42,1.2),(.42,1.32),(.2,1.32)]
B=d.curve(F); sil=" ".join([B,d.two(W),d.two(C)])
alza=lambda y0,y1:f("#0a0d08",d.P([(.03,y0),(.14,y1-.05),(.03,y1)]),.3)+f'<path fill="#a9ab87" stroke="{ink}" stroke-width=".8" stroke-linejoin="round" d="{d.P([(0,y0),(.022,y0+.2),(.022,y1),(-.022,y1),(-.022,y0+.2)])}"/>'
c=(f'<path fill="#15160f" d="{d.sim([(0,3.4),(.15,3.4),(.12,3.62),(0,3.62)])}"/>'
 +par(d,W,ink,f' stroke="{ink}" stroke-width=".9"')+f'<path fill="#e4e2cf" stroke="{ink}" stroke-width=".9" d="{d.P(d.m(C,-1))}"/><path fill="#b9b79f" stroke="{ink}" stroke-width=".9" d="{d.P(C)}"/>'
 +f'<path fill="url(#cl2-f)" stroke="{ink}" stroke-opacity=".7" stroke-width=".8" d="{B}"/>'
 +f("#23251a",d.curve([(0,0),(.055,.1),(.09,.22),(0,.26)]))
 # panel del motor con sus rejillas y tapa del paracaídas
 +lineas(ink,d.L((-.215,.95),(.215,.95))+" "+d.L((-.225,1.62),(.225,1.62))+" "+d.L((-.225,2.3),(.225,2.3))+" "+d.L((-.21,3.1),(.21,3.1)),".7","1")
 +f'<path fill="#3c3f2a" stroke="{ink}" stroke-width=".8" d="{d.P([(-.11,1.74),(.11,1.74),(.11,2.16),(-.11,2.16)])}"/>'+lineas("#a4a684"," ".join(d.L((-.09,y),(.09,y)) for y in (1.81,1.88,1.95,2.02,2.09)),".9","1")
 +f'<path fill="#6f7253" stroke="{ink}" stroke-width=".8" d="{d.sim([(0,1.05),(.09,1.1),(.09,1.5),(0,1.54)])}"/>'
 +f("#d4c23c",d.P([(-.224,1.52),(.224,1.52),(.224,1.575),(-.224,1.575)]),.9)
 +alza(2.5,3.16)+alza(1.0,1.32)
 +lineas("#fffce0",d.L((-.05,.2),(-.115,.55),(-.15,1.0),(-.155,2.9)),".55","2")
 +lineas("#d8d8ba",d.l2([(.24,2.5),(.68,2.88)]),".8","1.2")+lineas(ink,d.l2([(.24,3.05),(.7,3.05)]),".6",".9"))
pone(d,"v-eur-1-drone.svg","""CL-289 (T1 europeo, dron). Planta a escala: 60 px/m, largo 3,6 m, morro al norte. Hecho con fotos.
     Identidad: no parece un avión, sino un MISIL: un tubo con morro en ojiva, cuatro aletas atrás y
     cuatro pequeñas y claras delante. Se lanza desde un camión y vuelve en paracaídas. Verde oliva.""",
 (("#868a66","#6c704e"),("#565a3d","#666a4a"),("#60643f","#9b9f78","#62663f","#393c25")),sil,c,.225,ink)

# ---------- CU-161 Sperwer ----------
d=D(51,40,"spw"); ink="#2a3236"
W=[(.2,.8),(.36,.86),(2.0,2.32),(2.12,2.42),(2.1,2.92),(1.95,2.98),(.3,2.84),(.2,2.84)]
F=[(0,0),(.17,.03),(.27,.16),(.3,.4),(.31,1.6),(.32,2.4),(.27,2.95),(.16,3.18),(0,3.2)]
B=d.curve(F); T=[(.27,2.2),(.34,2.24),(.5,3.12),(.42,3.16),(.3,2.96)]; sil=" ".join([d.two(W),B,d.two(T)])
def helice4(y,r): # cuatro palas de madera, giradas: es de empuje
    X,Y=128,d.Y(y); R=r*d.k; s=""
    for a in (28,-28): s+=f'<path fill="#c79a5f" stroke="#4a3318" stroke-width=".8" transform="translate({X},{Y}) rotate({a}) scale(1 .5)" d="M{-R:.1f} -4Q0 -2 {R:.1f} -4L{R:.1f} 5Q0 2 {-R:.1f} 5Z"/>'
    return f'<ellipse cx="{X}" cy="{Y}" rx="{R:.1f}" ry="{R*.3:.1f}" fill="#fff" fill-opacity=".16"/>'+s+f'<circle cx="{X}" cy="{Y}" r="3" fill="#2a2f31"/>'
c=(par(d,W,ink)+helice4(3.3,.56)
 +lineas(ink,d.l2([(.42,2.48),(1.98,2.62)],[(.9,2.53),(.89,2.88)],[(1.5,2.58),(1.49,2.93)],[(1.2,1.62),(1.05,2.52)]),".6",".9")
 # herrajes de los alerones, sobre el borde de salida
 +f(ink,d.two([(.62,2.42),(.67,2.42),(.67,2.62),(.62,2.62)])+" "+d.two([(1.2,2.46),(1.25,2.46),(1.25,2.68),(1.2,2.68)])+" "+d.two([(1.74,2.52),(1.79,2.52),(1.79,2.72),(1.74,2.72)]),.9)
 +f("#f7f9f9",d.P(d.m([(1.45,1.83),(1.62,1.98),(1.42,2.55),(1.24,2.53)],-1)),.75)+f("#f7f9f9",d.P([(1.45,1.83),(1.62,1.98),(1.42,2.55),(1.24,2.53)]),.5)
 +f'<path fill="#8f9a9e" d="{d.two([(2.0,2.32),(2.12,2.42),(2.1,2.92),(1.98,2.96)])}"/>'
 +lineas("#ffffff",d.l2([(.4,.93),(1.98,2.34)]),".85","1.5")
 +f'<path fill="url(#spw-f)" stroke="{ink}" stroke-opacity=".75" stroke-width=".9" d="{B}"/>'
 +lineas(ink,d.L((-.3,.55),(.3,.55))+" "+d.L((-.31,1.35),(.31,1.35))+" "+d.L((-.32,2.05),(.32,2.05)),".55",".9")+f("#5f6b70",d.P([(-.16,1.45),(.16,1.45),(.16,1.95),(-.16,1.95)]),.55)
 +f'<ellipse cx="128" cy="{d.Y(.2)}" rx="7.2" ry="6.6" fill="#1d262b" stroke="{ink}" stroke-width=".8"/><circle cx="126" cy="{d.Y(.17)}" r="2.2" fill="#8dbacb"/>'
 +f'<path fill="#39434a" d="{d.sim([(0,2.45),(.14,2.5),(.14,2.85),(0,2.9)])}"/>'
 # dos derivas abiertas en V
 +f("#0a0d11",d.two([(.4,2.35),(.72,3.1),(.62,3.3),(.42,3.1)]),.25)+f'<path fill="#eef2f3" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{d.P(d.m(T,-1))}"/><path fill="#8b979d" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{d.P(T)}"/>'
 +lineas("#ffffff",d.L((-.17,.3),(-.2,1.3),(-.2,2.2)),".7","1.8"))
pone(d,"v-eur-2-drone.svg","""CU-161 Sperwer (T2 europeo, dron). Planta a escala: 51 px/m, envergadura 4,2 m, morro al norte. Hecho
     con fotos; en gris claro, como los que usó Canadá.
     Identidad: ala en DELTA de borde de salida recto, sin cola horizontal; DOS derivas en V atrás; hélice
     de cuatro palas de MADERA que empuja; bola de la cámara bajo un morro romo.""",GR,sil,c,.32,ink)

# ---------- Eurodrone ----------
d=D(8.1,58,"edr"); ink="#2b3337"
W=[(0,6.3),(1.4,6.6),(3.2,6.75),(13.9,7.05),(14.6,7.2),(14.75,7.5),(14.5,7.75),(8,8.15),(2.2,8.45),(0,8.7)]
T=[(0,14.1),(.4,14.2),(2.8,14.85),(2.95,15.1),(2.9,15.65),(.3,15.75),(0,15.75)]
F=[(0,0),(.42,.25),(.75,1.0),(.86,2.2),(.86,4.2),(.8,7),(.72,10),(.52,13),(.32,15),(.16,15.9),(0,16)]
nac=[(2.05,9.6),(2.62,9.6),(2.78,10.2),(2.72,11.8),(2.45,13.1),(2.33,13.3),(2.2,13.1),(1.95,11.8),(1.9,10.2)]
sop=[(.5,10.3),(2.0,10.35),(2.0,11.9),(.5,12.1)]
sil,_=base(d,W,T,F,ink); sil+=" "+d.two(nac)+" "+d.two(sop)
arma=lambda x,a,b,w,q:bomba(d,x,a,b,w,q)
def prop(x): # hélices delante de cada góndola
    X,Y=d.X(x),d.Y(9.35); R=1.75*d.k
    return (f'<ellipse cx="{X}" cy="{Y}" rx="{R:.1f}" ry="3.6" fill="#dfe6e8" fill-opacity=".4" stroke="#1b1f21" stroke-opacity=".35" stroke-width=".6"/><path fill="#1c2022" d="M{X-R:.1f} {Y}Q{X} {Y-3.4} {X+R:.1f} {Y}Q{X} {Y+3.4} {X-R:.1f} {Y}Z"/>'
      f'<path stroke="#e0b62c" stroke-width="2" d="M{X-R+1:.1f} {Y}h2.6M{X+R-1:.1f} {Y}h-2.6"/><circle cx="{X}" cy="{Y}" r="2.4" fill="#cfd6d8" stroke="{ink}" stroke-width=".7"/>')
c=(arma(3.6,4.9,8.9,.2,"#59634c")+arma(5.0,5.2,8.8,.17,"#59634c")
 +par(d,W,ink)+f'<path fill="#9aa5aa" stroke="{ink}" stroke-width=".7" d="{d.two(sop)}"/>'
 +lineas("#4b565c",d.l2([(1.2,8.2),(14.0,7.55)],[(7.2,6.9),(7.2,8.1)],[(10.6,7.0),(10.6,7.95)],[(3.6,6.8),(3.6,8.3)]),".6",".85")+lineas("#ffffff",d.l2([(1.6,6.75),(14.3,7.2)]),".85","1.3")
 +"".join(f'<path fill="{q}" stroke="{ink}" stroke-width=".9" d="{d.P(d.m(nac,s))}"/>' for s,q in ((-1,"#cfd7da"),(1,"#8f9ba1")))+f("#15191b",d.two([(2.6,11.4),(2.78,11.2),(2.72,11.9),(2.58,12.1)]),.9)
 +prop(2.34)+prop(-2.34)
 +f'<path fill="url(#edr-f)" stroke="{ink}" stroke-opacity=".7" stroke-width=".9" d="{d.curve(F)}"/>'
 +lineas("#4b565c",d.L((-.86,3.6),(.86,3.6))+" "+d.L((-.8,6.4),(.8,6.4))+" "+d.L((-.74,9.4),(.74,9.4))+" "+d.L((-.5,12.8),(.5,12.8)),".55",".85")
 +f'<ellipse cx="128" cy="{d.Y(1.7)}" rx="4" ry="7" fill="#fff" fill-opacity=".55"/><ellipse cx="128" cy="{d.Y(.55)}" rx="3" ry="2.4" fill="#1d262b"/>'
 # cola en T: el plano va encima de la deriva
 +f("#0a0d11",d.sim([(0,14.8),(3.2,15.7),(3.2,16.6),(0,16.7)]),.24)+f'<path fill="#e4e9eb" stroke="{ink}" stroke-width=".9" d="{d.P([(0,11.6),(.14,13),(.14,14.6),(-.14,14.6),(-.14,13)])}"/>'
 +par(d,T,ink,f' stroke="{ink}" stroke-width=".9"')+lineas("#ffffff",d.l2([(.3,14.25),(2.8,14.95)]),".8","1.2")+lineas("#4b565c",d.l2([(.2,15.35),(2.9,15.35)])+" "+d.L((0,14.1),(0,15.7)),".6",".8"))
pone(d,"v-eur-3-drone.svg","""Eurodrone (T3 europeo, dron). Planta a escala: 8,1 px/m, envergadura 30 m, morro al norte. Medido sobre
     su plano oficial de planta.
     Identidad frente al Reaper: mucho mayor y con DOS motores, en góndolas a los lados de la zaga con las
     hélices delante; ala recta larguísima y fina; cola en T. Gris claro, con cuatro armas.""",GR,sil,c,.86,ink)
