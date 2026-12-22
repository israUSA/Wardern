# Bombarderos de la rama europea. Vulcan y Tornado, medidos sobre sus planos de tres vistas; el dron del
# Rafale F5, sobre las fotos del nEUROn, del que desciende (es un proyecto: medidas aproximadas).
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/cazas_eur.py").read_text(encoding="utf8").split("# ---------- Mirage 2000C")[0],globals())

# ---------- Avro Vulcan B.2 ----------
d=D(7.35,17,"vul"); ink="#1a1f1d"
cuerpo=[(0,0),(.42,.7),(.8,1.85),(1.15,3.1),(1.4,5.2),(1.42,7.4),(1.55,9),(1.55,20),(1.35,23),(1.1,25.2),(.85,26.6),(.55,28.6),(.3,29.5),(0,29.6)]
w=[(1.3,7.6),(1.6,7.8),(4.25,10.75),(6.7,13.8),(13.35,18.8),(16.1,22.4),(16.85,23.7),(16.9,26.6),(4.3,25.1),(1.2,25.0)]
B=d.sim(cuerpo); sil=" ".join([B,d.two(w)]+[d.sim([(x+.62,24.6),(x+.5,25.95),(x-.5,25.95),(x-.62,24.6)]) if False else d.two([(x-.62,24.4),(x+.62,24.4),(x+.5,25.95),(x-.5,25.95)]) for x in (2.3,3.5)])
VE="#46514a"
c=("".join(redonda(d,s*x,.58,24.3,25.95,False) for s in (1,-1) for x in (2.3,3.5))+par(d,w,ink)+f'<path fill="url(#vul-b)" d="{B}"/>'
 +manchas(d,d.two(w)+" "+B,VE,[
  [(-1.6,-1),(1.6,-1),(1.6,1.6),(.3,2.3),(-1.4,1.7)],
  [(-1.8,4.6),(-.3,4.0),(1.7,5.6),(2.0,7.6),(.2,8.2),(-1.0,6.8)],
  [(-5.4,11.0),(-3.4,9.0),(-1.0,10.0),(.6,12.6),(-.6,14.8),(-2.6,13.2),(-4.6,14.0),(-6.6,13.2)],
  [(1.4,9.6),(3.8,9.4),(6.6,12.8),(9.4,15.4),(8.6,17.4),(6.2,16.4),(4.4,13.6),(2.4,12.6)],
  [(-9.6,15.2),(-7.4,14.8),(-6.6,17.2),(-3.8,17.8),(-3.0,20.6),(-5.4,21.4),(-8.6,19.6),(-11.4,18.6)],
  [(-.8,16.6),(1.4,16.2),(3.6,18.2),(6.4,19.2),(6.8,21.8),(4.2,22.4),(1.4,20.8),(-.6,19.4)],
  [(-15.8,21.0),(-13.2,19.4),(-10.6,21.4),(-8.0,23.2),(-8.8,25.8),(-12.4,25.2),(-14.0,23.6),(-17.4,24.0)],
  [(10.4,17.4),(13.4,18.4),(15.6,21.4),(13.8,23.4),(11.2,22.0),(8.8,23.6),(7.8,21.6),(9.8,20.0)],
  [(-3.6,23.0),(-.8,22.6),(1.2,24.2),(.8,27.4),(-1.2,28.4),(-1.8,25.8),(-4.4,25.6)],
  [(6.4,24.6),(9.6,24.6),(12.4,25.4),(12.0,27.4),(6.6,26.4)],[(15.6,23.6),(17.6,23.4),(17.6,27),(14.8,27),(14.8,25.2)]],.97)
 +f("#ffffff",d.P([(-.3,.8),(-.8,2.2),(-1.2,5),(-1.35,20),(-.7,20),(-.6,5),(-.2,2)]),.16)
 +f("#0b100e",d.P([(.3,.7),(1.15,3.1),(1.42,7.4),(1.55,20),(.85,26.6),(.4,29.3),(.5,20),(.7,6)]),.26)
 +f("#0b100e",d.P([(1.6,7.8),(6.7,13.8),(13.35,18.8),(16.85,23.7),(16.9,26.6),(4.3,25.1),(1.6,25)]),.1)
 # el ala gruesa del encastre, con las dos tomas por lado
 +f("#0d1110",d.two([(1.75,8.05),(4.15,10.75),(4.15,11.45),(1.75,8.95)]))+lineas("#dfe3df",d.l2([(1.7,7.9),(4.25,10.7)]),".9","1.4")+lineas("#c9cfca",d.l2([(2.95,9.35),(2.95,10.2)]),".9","1.3")
 +lineas(ink,d.l2([(1.6,10.5),(1.6,24.6)],[(4.25,11.4),(4.25,25.0)],[(2.9,11.5),(2.9,24.4)],[(4.6,23.0),(16.6,24.9)],[(9.6,23.8),(9.75,25.6)],[(6.7,13.8),(4.6,17.5),(4.5,22.9)],[(13.2,18.9),(11.6,24.1)]),".5",".8")
 +lineas(ink,d.l2([(1.6,13.2),(4.25,13.2)],[(1.6,20.5),(4.25,20.5)]),".45",".8")
 +lineas("#eef1ee",d.l2([(4.4,11.0),(6.7,13.95),(13.3,18.95),(16.0,22.5)]),".7","1.1")
 # radomo gris oscuro, sonda y cabina: poca ventana, metida en el lomo
 +f("#252a28",d.sim([(0,0),(.42,.7),(.8,1.85),(0,2.05)]))+f'<path stroke="{ink}" stroke-width="1.8" stroke-linecap="round" d="{d.L((0,.1),(0,-1.5))}"/>'
 +f'<path fill="#59645c" stroke="{ink}" stroke-width=".9" d="{d.curve([(0,2.9),(.5,3.2),(.78,4.1),(.7,5.6),(.35,6.9),(0,7.4)])}"/>'
 +f'<path fill="url(#vul-c)" stroke="{ink}" stroke-width=".8" d="{d.sim([(0,3.0),(.46,3.25),(.72,3.95),(.5,4.15),(0,3.85)])}"/>'+lineas("#cfd6d0",d.L((0,3.0),(0,3.85))+" "+d.l2([(.38,3.2),(.36,4.05)]),".9",".9")
 +"".join(f'<circle cx="{d.X(s*.6)}" cy="{d.Y(5.0)}" r="1.5" fill="#1b2529"/>' for s in (1,-1))
 # deriva larga y su carenado en la punta
 +f("#0a0d11",d.P([(.2,16),(2.0,27.6),(1.7,29.0),(.2,27)]),.26)
 +f'<path fill="#c4cbc6" stroke="{ink}" stroke-width=".9" stroke-linejoin="round" d="{d.P([(0,13.4),(.17,18),(.22,25),(.42,25.4),(.42,28.2),(-.42,28.2),(-.42,25.4),(-.22,25),(-.17,18)])}"/>'
 +f(VE,d.P([(0,13.5),(.17,18),(.22,21.5),(-.22,21.5),(-.17,18)]),.95)+f(VE,d.P([(.42,25.4),(.42,28.2),(-.42,28.2),(-.42,26.8)]),.95))
h=hoja(d,"""Avro Vulcan B.2 (T1 europeo, bombardero). Planta a escala: 7,35 px/m, envergadura 33,8 m, morro al
     norte. Medido sobre su plano de tres vistas.
     Identidad: DELTA gigantesca con el borde de ataque quebrado en tres tramos; cuatro motores metidos
     en el encastre, con sus tomas como rendijas; fuselaje fino y sin cola horizontal; deriva larga.
     Camuflaje británico de gris claro y verde muy oscuro, en ondas, tomado de fotos.""",
 ink,("#c9cfcb","#b2bab5"),("#aab3ad","#b9c1bc"),("#b4bcb7","#d5dad7","#aeb7b1","#7d8781"),1.5,sil,c)
guarda("v-eur-1-bombardero.svg",cierra(h,d,("#cbd1cd","#b7bfba","#98a29c")))

# ---------- Tornado GR4 ----------
d=D(13.9,14,"tor"); ink="#1a2024"
cuerpo=[(0,0),(.14,.4),(.3,.95),(.47,1.6),(.6,2.3),(.68,3.3),(.75,4.6),(.78,5.8),(.95,6.2),(1.3,8.6),(1.32,11.2),(1.15,13.4),(1.0,14.6),(0,14.6)]
nac=[(.78,5.75),(1.5,5.9),(1.56,7.2),(2.2,8.9),(2.25,9.6),(1.5,10.6),(1.3,10.9)]
# el ala se dibuja a medio plegar (45 grados): gira sobre su pivote
PV=(1.95,9.3); g=math.radians(20)
def gira(p): x,y=p[0]-PV[0],p[1]-PV[1]; return (PV[0]+x*math.cos(g)-y*math.sin(g)*1,PV[1]+x*math.sin(g)+y*math.cos(g))
w=[gira(p) for p in ((1.75,8.95),(2.2,8.85),(6.2,10.55),(6.55,10.85),(6.85,12.0),(1.75,10.35))]
ta=[(1.25,11.9),(1.55,11.95),(3.35,14.9),(3.4,15.55),(1.05,14.95)]
B=d.sim(cuerpo); sil=" ".join([B,d.two(nac),d.two(w),d.two(ta),d.two([(.05,14.4),(1.0,14.4),(.9,15.4),(.12,15.4)])])
def tanque(s): # depósito Hindenburger bajo el guante
    return f'<path fill="#6f7a80" stroke="{ink}" stroke-width=".9" d="{d.P(d.m([(2.9,7.3),(3.13,7.9),(3.2,9.0),(3.2,11.6),(3.05,12.9),(2.9,13.5),(2.75,12.9),(2.6,11.6),(2.6,9.0),(2.67,7.9)],s))}"/>'+lineas("#d5dcdf",d.L((s*2.9-.12,8.0),(s*2.9-.14,11.4)),".6","1.4")+f'<path fill="#59636a" stroke="{ink}" stroke-width=".6" d="{d.P(d.m([(2.9,12.6),(3.5,13.3),(3.5,13.6),(2.3,13.6),(2.3,13.3)],s))}"/>'
def shadow(s): # Storm Shadow: asoma por detrás y por delante del ala
    return f'<path fill="#a9b0a4" stroke="{ink}" stroke-width=".8" d="{d.P(d.m([(4.35,9.6),(4.5,10.0),(4.52,14.2),(4.35,14.6),(4.18,14.2),(4.2,10.0)],s))}"/>'
c=(redonda(d,.52,.5,14.35,15.45)+redonda(d,-.52,.5,14.35,15.45)+tanque(1)+tanque(-1)+shadow(1)+shadow(-1)
 +f("#0a0d10",d.two([(p[0]+.2,p[1]+.35) for p in w]),.2)
 +par(d,ta,ink,f' stroke="{ink}" stroke-width=".9"')+par(d,w,ink,f' stroke="{ink}" stroke-width="1"')
 +f'<path fill="url(#tor-l)" stroke="{ink}" stroke-width=".8" d="{d.P(d.m(nac,-1))}"/><path fill="url(#tor-r)" stroke="{ink}" stroke-width=".8" d="{d.P(nac)}"/>'
 +f'<path fill="url(#tor-b)" d="{B}"/><path fill="url(#tor-f)" d="{d.curve([(0,0),(.27,.95),(.55,2.2),(.66,3.6),(.72,5.8),(.74,8),(.6,11),(.42,14.4),(0,14.6)])}"/>'
 # tomas cuadradas, su seña
 +f("#0c1013",d.two([(.82,5.72),(1.5,5.88),(1.5,6.15),(.82,6.05)]))+lineas("#cbd3d7",d.l2([(.82,5.66),(1.52,5.84)]),".85","1.4")
 +lineas(ink,d.l2([(1.53,6.3),(.95,6.3)],[(1.54,7.2),(1.0,7.2)],[(2.2,9.0),(1.34,8.7)],[(1.32,9.5),(1.3,11.2),(1.05,14.4)],[(.95,12.0),(.4,12.0)],[(.98,13.0),(.4,13.0)],[(1.5,12.2),(1.25,14.8)],[(.75,8.9),(.72,11.4)]),".6",".85")
 +lineas(ink," ".join(d.l2([gira(a),gira(b)]) for a,b in (((2.0,10.05),(6.65,11.55)),((3.3,9.4),(3.35,10.5)),((4.75,10.0),(4.8,11.0)))),".6",".85")
 +lineas("#e4eaec",d.l2([gira((2.3,8.95)),gira((6.2,10.62))],[(1.62,7.4),(2.18,8.85)],[(1.6,12.1),(3.32,14.9)]),".7","1.2")
 +f(ink,d.two([(1.0,9.0),(1.18,9.0),(1.18,10.0),(1.0,10.0)]),.55)
 +f("#5e6a71",d.sim([(0,0),(.14,.4),(.3,.95),(.47,1.6),(.52,1.85),(0,2.0)]))+lineas("#cbd3d7",d.L((-.1,.5),(-.24,1.0),(-.4,1.7)),".6","1.2")
 +f'<path stroke="{ink}" stroke-width="1.5" stroke-linecap="round" d="{d.L((0,.1),(0,-.8))}"/>'
 +cabina(d,[(0,2.45),(.32,2.85),(.46,3.5),(.46,5.3),(.3,5.95),(0,6.1)],ink,[(-.44,3.35),(0,3.15),(.44,3.35)],[(-.22,3.0),(-.3,3.9)])+lineas("#9fb0b8",d.L((-.46,4.4),(.46,4.4)),".9","1.4")
 # deriva enorme: la mayor de su clase
 +f("#0a0d11",d.P([(.12,10.4),(1.35,15.6),(1.1,16.9),(.12,16.4)]),.28)
 +f'<path fill="#a9b4b9" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{d.P([(0,8.6),(.1,10.2),(.15,15.6),(.13,16.75),(-.13,16.75),(-.15,15.6),(-.1,10.2)])}"/>'+f("#4d585f",d.P([(0,8.6),(.1,10.2),(.15,15.6),(.13,16.75),(0,16.75)]),.8)
 +f'<path fill="#6d787e" stroke="{ink}" stroke-width=".7" d="{d.sim([(0,14.4),(.2,14.7),(.2,15.9),(0,16.1)])}"/>')
h=hoja(d,"""Panavia Tornado GR4 (T2 europeo, bombardero). Planta a escala: 13,9 px/m, largo 16,7 m, morro al norte.
     Medido sobre su plano de tres vistas; el ala, a medio plegar (45 grados).
     Identidad: ALA DE GEOMETRÍA VARIABLE que sale de un guante en cuña; tomas cuadradas a los lados;
     cola horizontal grande y deriva enorme; dos plazas en fila; depósitos gordos y misiles Storm Shadow
     bajo el ala. Gris oscuro liso de la aviación británica.""",
 ink,("#8d989e","#77838a"),("#6c777d","#7c878d"),("#737e84","#a1abb0","#6f7a80","#475157"),.75,sil,c)
guarda("v-eur-2-bombardero.svg",cierra(h,d,("#89949a","#778288","#565f65"),vid=("#7f97a3","#31424c","#11181c")))

# ---------- Dron de combate del Rafale F5 ----------
d=D(17.6,38,"uca"); ink="#121517"
w=[(0,0),(.4,.42),(6.1,6.95),(6.25,7.35),(5.75,8.0),(2.3,6.75),(1.0,9.35),(0,8.65)]
wi=inset(w,[.16,.16,.16,.16,.16,.16,.16,0]); sil=d.sim(w)
cla,osc="#ffffff","#07090a"
def fac(L): return "".join(f(k,d.P(p),o) for k,o,p in L)
lomo=[(0,1.5),(.55,1.9),(1.05,2.9),(1.3,4.4),(1.15,6.2),(.8,7.8),(.45,8.5),(0,8.6)]
c=(f("#aab0b2",d.P(d.m(w,-1)))+f("#8b9194",d.P(w))+f'<path fill="url(#uca-l)" d="{d.P(d.m(wi,-1))}"/><path fill="url(#uca-r)" d="{d.P(wi)}"/>'
 +fac([(cla,.1,[(-.4,.6),(-5.9,6.95),(-3.4,5.4),(-1.2,2.9)]),(osc,.16,[(-5.9,7.0),(-5.7,7.8),(-2.4,6.6),(-3.4,5.4)]),(osc,.2,[(.4,.6),(5.9,6.95),(3.4,5.4),(1.2,2.9)]),(osc,.3,[(5.9,7.0),(5.7,7.8),(2.4,6.6),(3.4,5.4)])])
 +f("#0a0d11",d.P([(.2,2.4),(1.5,3.2),(1.75,5),(1.5,7),(.7,8.8),(.2,8.8)]),.25)
 +f'<path fill="url(#uca-f)" stroke="{ink}" stroke-opacity=".7" stroke-width=".9" d="{d.curve(lomo)}"/>'
 # toma de aire dorsal en trapecio y salida plana del motor
 +f("#050607",d.sim([(0,2.05),(.45,2.35),(.8,3.15),(.62,3.4),(0,2.95)]))+lineas("#c8cdcf",d.L((-.82,3.15),(-.46,2.32),(0,2.0),(.46,2.32),(.82,3.15)),".9","1.4")
 +f'<path fill="url(#uca-t)" stroke="{ink}" stroke-width=".8" d="{d.sim([(0,7.55),(.62,7.4),(.55,8.5),(0,8.7)])}"/>'+f("#060708",d.sim([(0,7.8),(.46,7.68),(.42,8.05),(0,8.15)]))
 +lineas(ink,d.l2([(1.05,3.6),(2.15,6.6)],[(2.55,6.5),(5.75,7.62)],[(4.1,6.15),(3.95,7.0)],[(.42,2.6),(.42,1.0)],[(1.28,4.4),(4.6,5.8)],[(.9,7.4),(1.15,8.7)]),".6",".85")
 +lineas("#5b6265",d.sim([(0,4.1),(.55,4.4),(.62,5.9),(0,6.2)]),".9",".9")
 # bodegas y las cotas blancas de mantenimiento, muy finas
 +lineas("#e8ebec",d.l2([(3.0,4.05),(3.35,4.45)],[(4.9,6.45),(5.3,6.6)]),".5","1")
 +f'<circle cx="128" cy="{d.Y(.62)}" r="1.9" fill="#6d9bb0" stroke="{ink}" stroke-width=".7"/>'
 +lineas("#eef1f2",d.L((-.02,.06),(-.4,.48),(-6.0,6.92)),".7","1.2"))
h=hoja(d,"""Dron de combate del Rafale F5 (T3 europeo, bombardero). Proyecto derivado del nEUROn: planta tomada de
     sus fotos, con medidas APROXIMADAS (12,5 m de envergadura a 17,6 px/m). Morro al norte.
     Identidad: ALA VOLADORA en punta de flecha, sin cola y sin cabina; toma de aire en el lomo; zaga
     dentada en W; puntas recortadas. Gris muy oscuro con el canto más claro.""",
 ink,("#676d70","#53595c"),("#464b4e","#3b4043"),("#565c5f","#83898c","#575d60","#33383b"),1.3,sil,c)
guarda("v-eur-3-bombardero.svg",cierra(h,d,("#6b7174","#575d60","#3f4447"),("#3f4345","#787d7f","#1f2224")))
