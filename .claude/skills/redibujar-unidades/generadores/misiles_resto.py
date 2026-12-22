# Proyectiles de las tres ramas que antes tomaban prestado el dibujo de otro, o no se veían: antibuque y crucero,
# antiaéreos de tierra y de barco, obuses, flechas de tanque, anticarros y torpedos. Mismas reglas que misiles_eur.py.
# Formas y colores, con fotos y perfiles de Commons; donde pone "a ojo", no había una foto clara.
import pathlib; exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/comun_misiles.py").read_text(encoding="utf8"),globals())
def morro(m,P,c): m.h.append(f'<path fill="{m.tubo(c,max(r for _,r in P))}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>')
WH="#e6e9e8"; W2="#cdd3d3"; NG="#23282b"

# ---------- Contra barcos y de crucero ----------
m=M("jsm","JSM (F-35). Con fotos. Identidad: cuerpo FACETADO claro que se ensancha en hombros, toma de aire debajo y alas cortas; cola en cruz.")
m.aletas([(3.6,.46),(11.5,.56),(11.5,.605),(3.6,.60)],"#c9cfd2"); m.aletas([(3,.86),(8,.92),(8,.97),(3,.975)],"#b4bbbf")
m.cuerpo([(0,.3),(.05,2),(.12,3.7),(.2,4.7),(.30,5),(.74,5),(.86,4.2),(.985,3)],"#d9dddf",5); m.pieza([(0,.0),(1.9,.05),(-1.9,.05)],"#4d565b"); m.largo(2.6,.14,.8,"#8b959a",.6); m.largo(-2.6,.14,.8,"#ffffff",.6); m.raya(.2,.42,.74,r=4.6); m.tobera(2.2); m.fin("m-jsm.svg")

m=M("lra","LRASM (B-21). Con fotos. Identidad: el cuerpo del JASSM en gris OSCURO, sin raya amarilla, con ventana del buscador en la punta y una sola deriva.","#14181b")
m.aletas([(4.6,.42),(14.4,.60),(14.4,.65),(4.6,.56)],"#59636b",canto=False); m.aletas([(4,.90),(8.4,.94),(8.4,.975),(4,.98)],"#4c555c",canto=False)
m.cuerpo([(0,1.2),(.03,2.5),(.10,4.2),(.17,5),(.82,5),(.985,3.8)],"#5b656d",5); m.pieza([(-1.1,.005),(1.1,.005),(2.3,.055),(-2.3,.055)],"#a8702f"); m.largo(3,.17,.84,"#3f484e",.6); m.largo(-3,.17,.84,"#8c979f",.6); m.raya(.17,.36,.68,r=4.8,c="#aab3b9"); m.pieza([(.5,.80),(.7,.98),(-.7,.98),(-.5,.80)],"#7f8a92"); m.tobera(2.4); m.fin("m-lrasm.svg")

m=M("k3a","Kh-31A (Su-57, Tu-22M3). Con fotos. Identidad: CUATRO tubos de aire pegados al cuerpo, como el Kh-31P, pero con punta negra más roma y bandas rojas.")
m.aletas([(4.4,.56),(9.6,.665),(9.6,.72),(4.4,.75)],W2); m.aletas([(4.4,.87),(8.6,.92),(8.6,.98),(4.4,.985)],W2)
for q in (1,-1): m.pieza([(2.6,.31),(3.6,.285),(5.2,.33),(5.2,.96),(2.6,.96)],cl(WH,.1) if q<0 else os_(WH,.24),q); m.pieza([(2.8,.31),(3.6,.285),(5.2,.33),(5.2,.35),(2.8,.335)],"#1d2123",q)
m.cuerpo(ojiva(.24,3)+[(.985,3)],WH); morro(m,ojiva(.24,2.95)[:4],NG); m.banda(.40,.415,3,"#b7372e"); m.banda(.60,.615,3,"#b7372e"); m.raya(.24,.5,.8,r=3); m.tobera(2.5); m.fin("m-kh31a.svg")

m=M("k35","Kh-35 Uran. Con perfil a escala. Identidad: blanco con punta GRIS OSCURO, alas en X a dos tercios y ACELERADOR corto con sus propias aletas.")
m.aletas([(3.9,.47),(9.6,.565),(9.6,.63),(3.9,.65)],W2); m.aletas([(3.9,.72),(7.4,.75),(7.4,.785),(3.9,.79)],W2,canto=False); m.aletas([(3.6,.86),(8.8,.89),(8.8,.965),(3.6,.97)],"#a7afb2")
m.cuerpo(romo(.12,3.9)+[(.80,3.9),(.81,3.4),(.985,3.5)],WH,3.9); morro(m,romo(.12,3.85)+[(.15,3.85)],"#4b5458"); m.banda(.81,.985,3.45,"#aeb6b9"); m.pieza([(1.6,.5),(2.6,.52),(2.6,.62),(1.6,.62)],"#8f999d"); m.raya(.15,.33,.46,.68,.80,r=3.9); m.tobera(2.5); m.fin("m-kh35.svg")

m=M("nsm","NSM (Constellation, River). Con fotos y perfil. Identidad: fino y casi BLANCO, punta en cuña, alas trapezoidales a media panza y acelerador negro.")
m.aletas([(3.3,.44),(10.8,.52),(10.8,.565),(3.3,.575)],"#d5dadb"); m.aletas([(3,.76),(7.4,.80),(7.4,.845),(3,.85)],"#c3cacc")
m.cuerpo([(0,.3),(.06,1.6),(.14,2.9),(.24,3.5),(.86,3.5),(.88,3),(.985,3)],"#eceeed",3.5); m.pieza([(0,0),(1.5,.055),(-1.5,.055)],"#5b666b"); m.banda(.87,.985,3,"#30363a"); m.largo(1.7,.2,.8,"#a7b0b3",.5); m.raya(.24,.42,.62,.86,r=3.4); m.tobera(2.2); m.fin("m-nsm.svg")

def club(id,arch,nota,cab):
    m=M(id,nota); m.aletas([(3.2,.86),(8,.90),(8,.965),(3.2,.97)],"#8c9598"); cab(m); m.tobera(2.5); m.fin(arch)
def c_ab(m):
    m.aletas([(3.4,.40),(12.4,.445),(12.4,.48),(3.4,.475)],W2,canto=False)
    m.cuerpo([(0,.2),(.07,1.7),(.16,2.8),(.30,2.9),(.33,3.5),(.74,3.5),(.76,3.7),(.985,3.7)],WH,3.7); morro(m,[(0,.15),(.07,1.65),(.16,2.75),(.18,2.85)],"#b7372e"); m.banda(.76,.985,3.7,"#8f999d"); m.raya(.30,.33,.55,.74,r=3.4); m.banda(.36,.372,3.5,"#2b3134")
club("k54","m-kalibrAb.svg","3M-54 Kalibr antibuque. Con fotos y perfil. Identidad: CABEZA ROJA de dardo, más fina, montada sobre el cuerpo de crucero; acelerador gris.",c_ab)
def c_cr(m):
    m.aletas([(3.6,.46),(14,.485),(14,.52),(3.6,.53)],W2,canto=False)
    m.cuerpo(romo(.09,3.6)+[(.80,3.6),(.82,3.8),(.985,3.8)],"#dfe3e2",3.8); morro(m,romo(.09,3.55)+[(.11,3.55)],"#8f999d"); m.banda(.82,.985,3.8,"#59636a"); m.raya(.2,.4,.6,.8,r=3.6); m.banda(.27,.282,3.6,"#2f4fa3"); m.pieza([(1.4,.62),(2.4,.64),(2.4,.74),(1.4,.75)],"#a3abad")
club("k14","m-kalibr.svg","3M-14 Kalibr de crucero. Con fotos. Identidad: tubo claro liso de punta REDONDA, alas rectas y largas, y acelerador gris oscuro.",c_cr)
def c_as(m):
    m.cuerpo([(0,.3),(.06,1.6),(.12,2.8),(.16,3.3),(.46,3.3),(.49,3.7),(.985,3.7)],"#dfe3e2",3.7); morro(m,[(0,.25),(.06,1.55),(.12,2.7),(.14,3)],"#4b5458"); m.banda(.17,.44,3.3,"#59724f"); m.banda(.49,.52,3.7,"#e0b92f"); m.banda(.74,.985,3.7,"#8f999d"); m.raya(.3,.6,.74,r=3.4)
club("k91","m-kalibrAs.svg","91R Kalibr antisubmarino. Forma, con perfil; color del torpedo, a ojo. Identidad: SIN alas, con el torpedo VERDE en la mitad delantera y banda amarilla.",c_as)

m=M("asc","RUM-139 ASROC. Con fotos de lanzamiento. Identidad: punta corta, torpedo Mk 54 gris VERDOSO delante y cohete blanco más ancho con aletas atrás.")
m.aletas([(4,.88),(8,.92),(8,.985),(4,.985)],"#9aa4a6"); m.cuerpo([(0,.8),(.04,2.2),(.10,3.2),(.13,3.4),(.48,3.4),(.53,4.3),(.985,4.3)],WH,4.3); morro(m,[(0,.75),(.04,2.15),(.10,3.15),(.12,3.35)],NG); m.banda(.13,.47,3.4,"#7f8f7b"); m.banda(.22,.24,3.4,"#e0b92f"); m.banda(.56,.575,4.3,"#7b4a2a"); m.raya(.33,.47,.53,.8,r=3.6); m.tobera(3); m.fin("m-asroc.svg")

m=M("k10","Kh-101 (Tu-160M). Con láminas. Identidad: cuerpo ANGULOSO de lados rectos, punta de cuña, alas largas y rectas y motor que asoma por la cola.")
m.aletas([(4.4,.42),(14.6,.47),(14.6,.51),(4.4,.51)],"#aeb7bb",canto=False); m.aletas([(3.6,.89),(9,.93),(9,.97),(3.6,.97)],"#9ba5a9",canto=False)
m.cuerpo([(0,.8),(.05,2.4),(.12,4),(.18,4.4),(.80,4.4),(.94,3.2),(.985,2.4)],"#c3cacd",4.4); m.largo(1.9,.10,.88,"#7f8a8f",.6); m.largo(-1.9,.10,.88,"#eef1f1",.6); m.pieza([(-.75,0),(.75,0),(1.7,.035),(-1.7,.035)],"#4b5458"); m.raya(.18,.36,.62,.8,r=4.3); m.pieza([(1.3,.84),(1.6,.99),(-1.6,.99),(-1.3,.84)],"#69747a"); m.tobera(1.5); m.fin("m-kh101.svg")

m=M("sme","Cohete 9M55 de 300 mm (Smerch). Con fotos. Identidad: larguísimo y VERDE, punta afilada con anillo claro y aletas CURVAS en la cola.")
m.aletas([(2.6,.90),(5,.905),(6.4,.93),(6.2,.98),(2.6,.985)],"#4f5b3d"); m.cuerpo(ojiva(.19,2.5)+[(.985,2.6)],"#65724c",2.6); morro(m,ojiva(.19,2.45)[:3],"#a9ab98"); m.banda(.19,.205,2.6,"#c9cfae"); m.banda(.46,.475,2.6,"#c9cfae"); m.banda(.86,.875,2.6,"#23282a"); m.largo(0,.26,.40,"#e9ecdf",.8); m.raya(.33,.62,.75,r=2.6); m.tobera(2.1); m.fin("m-smerch.svg")

# ---------- Antiaéreos de EE. UU. ----------
def espar(id,arch,nota,alas,cola,c,extra):
    m=M(id,nota); alas(m); cola(m); m.cuerpo(ojiva(.16,3)+[(.985,3)],c); extra(m); m.tobera(2.3); m.fin(arch)
espar("ri7","m-rim7.svg","RIM-7 Sea Sparrow. Con fotos. Identidad: el Sparrow de barco, blanco, con cuatro alas en ROMBO recortadas a media panza y punta crema.",
  lambda m:m.aletas([(2.9,.37),(9,.475),(9,.505),(2.9,.51)],W2),lambda m:m.aletas([(2.9,.86),(7.4,.95),(7.4,.985),(2.9,.985)],W2),WH,
  lambda m:(morro(m,ojiva(.16,2.95),"#d8cba6"),m.banda(.30,.315,3,"#e0b92f"),m.banda(.56,.575,3,"#7b4a2a"),m.raya(.16,.36,.53,r=3)))
espar("ess","m-essm.svg","RIM-162 ESSM. Con foto comparada con el Sea Sparrow. Identidad: SIN alas a media panza, solo ALETAS LARGUÍSIMAS y estrechas y mandos en la cola, más gorda.",
  lambda m:m.aletas([(3.6,.38),(5.4,.43),(5.4,.82),(3.6,.84)],W2),lambda m:m.aletas([(3.6,.87),(8,.90),(8,.965),(3.6,.97)],"#b4bbbd"),"#dfe3e2",
  lambda m:(m.cuerpo([(.33,3),(.37,3.7),(.985,3.7)],"#dfe3e2",3.7),morro(m,ojiva(.16,2.95),"#8d979b"),m.banda(.24,.255,3,"#e0b92f"),m.raya(.33,.6,r=3.4)))
espar("sm1","m-sm1.svg","RIM-66 SM-1MR (Oliver Hazard Perry). Con fotos. Identidad: blanco, punta larga crema, aletas dorsales estrechas hasta la cola y bandas AZULES de ejercicio.",
  lambda m:m.aletas([(3,.42),(5.2,.47),(5.2,.80),(3,.82)],W2),lambda m:m.aletas([(3,.85),(8.6,.905),(8.6,.975),(3,.98)],W2),WH,
  lambda m:(morro(m,ojiva(.16,2.95),"#d8cba6"),m.banda(.21,.24,3,"#2f5fb3"),m.banda(.36,.375,3,"#2f5fb3"),m.raya(.3,.6,r=3)))
espar("sm2","m-sm2.svg","RIM-66 SM-2 (Arleigh Burke, Constellation, River). Con fotos. Identidad: gris claro con punta BLANCA, anillo pardo y amarillo, aletas dorsales más anchas y largas que el SM-1.",
  lambda m:m.aletas([(3,.34),(6.2,.42),(6.2,.80),(3,.82)],"#a9b1b4"),lambda m:m.aletas([(3,.85),(8.6,.905),(8.6,.975),(3,.98)],"#939c9f"),"#b7bfc2",
  lambda m:(morro(m,ojiva(.16,2.95),"#eef0ef"),m.banda(.19,.205,3,"#e0b92f"),m.banda(.45,.465,3,"#7b4a2a"),m.raya(.27,.33,.62,r=3)))
m=M("ram","RIM-116 RAM (LCS, San Antonio, K130). Con fotos. Identidad: FINO, dos cuernecillos de radar en la punta, solo dos aletas delante y cuatro pequeñas en la cola.")
m.aletas([(2.5,.22),(6.6,.25),(6.6,.275),(2.5,.285)],"#939c9f",canto=False); m.aletas([(2.5,.90),(5.6,.935),(5.6,.98),(2.5,.985)],"#939c9f")
m.cuerpo(romo(.05,1.8)+[(.09,2.5),(.985,2.5)],"#a3adb0"); m.vidrio(.02,1.2)
for q in (1,-1): m.pieza([(1.6,.0),(2.2,.0),(2.5,.075),(1.7,.075)],"#d7dbd8",q)
m.banda(.33,.345,2.5,"#e0b92f"); m.banda(.52,.535,2.5,"#7b4a2a"); m.raya(.15,.42,.8,r=2.5); m.tobera(1.9); m.fin("m-ram.svg")
m=M("pa2","MIM-104 Patriot PAC-2. Con fotos. Identidad: GRANDE y blanco, punta larga de color crema, cuerpo sin alas y cuatro aletas triangulares solo en la cola.")
m.aletas([(4.2,.80),(9.6,.90),(9.6,.965),(4.2,.975)],W2); m.cuerpo(ojiva(.19,4.2)+[(.985,4.2)],"#eceeed"); morro(m,ojiva(.19,4.15),"#d3bd92"); m.banda(.19,.2,4.2,"#59636a"); m.banda(.31,.325,4.2,"#e0b92f"); m.banda(.5,.515,4.2,"#7b4a2a"); m.largo(0,.36,.47,"#2b3134",.9); m.raya(.27,.42,.72,r=4.2); m.tobera(3.2); m.fin("m-pac2.svg")
m=M("pa3","Patriot PAC-3 MSE. Con fotos. Identidad: mucho más FINO que el PAC-2, collar de motorcitos tras la punta, aletas medianas y cola grande.")
m.aletas([(2.7,.55),(5.6,.60),(5.6,.72),(2.7,.735)],"#b9b39c"); m.aletas([(2.7,.84),(8.4,.90),(8.4,.975),(2.7,.98)],"#b9b39c"); m.cuerpo(ojiva(.15,2.6)+[(.985,2.7)],"#c9c3ab",2.7); morro(m,ojiva(.15,2.55),"#efeee6"); m.banda(.17,.255,2.7,"#6d6a5c")
for t in (.185,.205,.225,.243): m.h.append("".join(f'<circle cx="{16+x}" cy="{m.Y(t)}" r=".32" fill="#22282b"/>' for x in (-1.7,-.6,.6,1.7)))
m.raya(.32,.5,.8,r=2.7); m.banda(.40,.413,2.7,"#e0b92f"); m.tobera(2.1); m.fin("m-pac3.svg")

# ---------- Antiaéreos rusos ----------
m=M("v60","V-600 del M-1 Volna (Kashin). Con fotos. Identidad: DOS PISOS, dardo blanco fino y acelerador gordo con aletas CUADRADAS enormes.")
m.aletas([(3.9,.72),(10.4,.72),(10.4,.90),(3.9,.90)],"#a7afb2"); m.aletas([(2.2,.40),(6.2,.50),(6.2,.54),(2.2,.545)],W2); m.aletas([(1.8,.13),(4,.17),(4,.19),(1.8,.195)],W2,canto=False)
m.cuerpo([(.55,2.2),(.60,3.9),(.985,3.9)],"#c3cacc",3.9); m.cuerpo(ojiva(.12,2)+[(.24,2.4),(.57,2.4)],WH,2.4); morro(m,ojiva(.12,1.95),"#b7372e"); m.raya(.24,.36,r=2.3); m.raya(.68,.94,r=3.9); m.tobera(3.1); m.fin("m-v600.svg")
m=M("osa","9M33 Osa. Con fotos. Identidad: FINO, cuatro canards triangulares en la punta y aletas de cola anchas; verde grisáceo con punta blanca.")
m.aletas([(2.4,.80),(8.4,.89),(8.4,.975),(2.4,.98)],"#76806a"); m.aletas([(2,.10),(5.2,.155),(5.2,.175),(2.2,.18)],"#c9cfcf",canto=False); m.cuerpo(ojiva(.10,1.8)+[(.2,2.4),(.985,2.4)],"#828c74"); morro(m,ojiva(.10,1.75)+[(.19,2.3)],WH); m.banda(.37,.385,2.4,WH); m.raya(.2,.5,.76,r=2.4); m.tobera(1.8); m.fin("m-osa.svg")
m=M("v61","V-611 del M-11 Shtorm (Kiev). Con fotos. Identidad: PESADO y blanco, punta de aguja y ALAS EN DELTA enormes en la mitad trasera, timones pegados detrás.")
m.aletas([(4.4,.44),(11.4,.73),(11.4,.79),(4.4,.80)],W2); m.aletas([(4,.84),(9.2,.87),(9.2,.96),(4,.97)],"#b4bbbd"); m.cuerpo([(0,.15),(.08,1.7),(.17,2.8),(.26,4.4),(.985,4.4)],WH,4.4); morro(m,[(0,.1),(.08,1.65),(.17,2.75)],"#8f999d"); m.banda(.30,.315,4.4,"#b7372e"); m.banda(.40,.415,4.4,"#b7372e"); m.raya(.26,.6,.82,r=4.4); m.tobera(3.2); m.fin("m-v611.svg")
m=M("kin","9M330 Kinzhal naval (Udaloy, Kuznetsov). Forma, con foto del Tor; color, a ojo. Identidad: tubo gris verdoso con canards y cola PLEGABLES, rectos y partidos por la bisagra.")
m.aletas([(3.2,.80),(5.4,.80),(5.6,.82),(9,.84),(9,.93),(3.2,.95)],"#87917f"); m.aletas([(3.2,.17),(5,.17),(7,.20),(7,.235),(3.2,.24)],"#87917f",canto=False); m.cuerpo(ojiva(.13,3.1)+[(.985,3.2)],"#98a28e",3.2); morro(m,ojiva(.13,3.05),"#d7dbd8"); m.banda(.30,.315,3.2,"#23282a"); m.raya(.26,.48,.74,r=3.2); m.tobera(2.4); m.fin("m-kinzhal.svg")
m=M("red","9M96 del Redut (Gorshkov, Steregushchiy). Con lámina. Identidad: esbelto y blanco, collar ROJO de motores a media panza, aletas delante y cola plegable ancha.")
m.aletas([(2.5,.85),(8.8,.875),(8.8,.95),(2.5,.96)],"#c3cacc"); m.aletas([(2.4,.24),(5.6,.275),(5.6,.305),(2.4,.31)],"#c3cacc"); m.cuerpo(ojiva(.20,2.4)+[(.985,2.6)],"#eceeed",2.6); morro(m,ojiva(.20,2.35)[:5],"#59636a"); m.banda(.46,.51,2.65,"#b7372e"); m.raya(.2,.36,.72,r=2.5); m.tobera(2); m.fin("m-redut.svg")
def s300(id,arch,nota,c,n,marca,cola):
    m=M(id,nota); m.aletas([(4.3,.875),(cola,.905),(cola,.965),(4.3,.975)],os_(c,.12)); m.cuerpo(ojiva(n,4.3)+[(.985,4.3)],c); morro(m,ojiva(n,4.25)[:5],"#e6e9e8"); marca(m); m.raya(n,.45,.7,.86,r=4.3); m.tobera(3.2); m.fin(arch)
s300("s3f","m-s300f.svg","48N6 naval (S-300F, Lider). Forma del 48N6; color, a ojo. Identidad: tubo GORDO gris sin alas, punta blanca muy afilada, dos anillos negros y cola corta.","#a3adb0",.24,lambda m:(m.banda(.30,.315,4.3,NG),m.banda(.335,.35,4.3,NG)),7.6)
s300("s40","m-s400.svg","40N6 del S-400 Triumf. Forma, con dibujos; color, a ojo. Identidad: el más largo, VERDE OLIVA, punta blanca aún más larga, anillo amarillo y cola pequeña.","#6f7a58",.29,lambda m:(m.banda(.36,.38,4.3,"#e0b92f"),m.largo(0,.48,.62,"#e9ecdf",.9)),6.8)
m=M("buk","9M38 Buk. Con fotos y perfil. Identidad: gris verdoso, ALAS LARGUÍSIMAS y anchas casi de punta a cola, timones detrás y punta clara.")
m.aletas([(3.4,.36),(8,.52),(8,.80),(3.4,.82)],"#7f8a78"); m.aletas([(3.4,.865),(8.8,.90),(8.8,.975),(3.4,.98)],"#7f8a78"); m.cuerpo(ojiva(.20,3.2)+[(.36,3.5),(.985,3.5)],"#8d9886",3.5); morro(m,ojiva(.20,3.15),"#dfe0d6"); m.banda(.27,.285,3.35,"#b7372e"); m.raya(.2,.34,.6,.84,r=3.4); m.tobera(2.8); m.fin("m-buk.svg")

# ---------- Antiaéreos europeos que faltaban ----------
m=M("sed","Sea Dart (Type 42). Con fotos. Identidad: ROJO oscuro y blanco, TOMA DE AIRE abierta en la propia punta con cono dentro, y acelerador con aletas.")
m.aletas([(3.4,.83),(8.4,.87),(8.4,.97),(3.4,.98)],"#7c8589"); m.aletas([(4,.36),(6.6,.44),(6.6,.60),(4,.62)],W2); m.aletas([(4,.645),(7,.67),(7,.71),(4,.715)],W2,canto=False)
m.pieza([(0,0),(1.5,.09),(-1.5,.09)],"#59636a"); m.cuerpo([(.065,2.7),(.09,3.4),(.16,4.2),(.72,4.2),(.75,3.4),(.985,3.4)],"#9d2f2b",4.2); m.pieza([(2.6,.066),(-2.6,.066),(-2,.085),(2,.085)],"#1d2123"); m.banda(.30,.72,4.2,WH); m.banda(.75,.985,3.4,"#8f999d"); m.raya(.16,.44,.63,r=4.1); m.tobera(2.7); m.fin("m-seadart.svg")
m=M("sew","Sea Wolf (Type 22). Con fotos. Identidad: CORTO y blanco, punta NEGRA larga, alas en delta grandes a media panza y cola en cruz.")
m.aletas([(4.1,.44),(11,.63),(11,.66),(4.1,.69)],W2); m.aletas([(4.1,.85),(8,.90),(8,.97),(4.1,.98)],W2); m.cuerpo([(0,.3),(.09,2),(.20,3.6),(.28,4.1),(.985,4.1)],WH,4.1); morro(m,[(0,.25),(.09,1.95),(.20,3.55),(.22,3.7)],NG); m.largo(0,.32,.52,"#23282b",1.3); m.banda(.78,.795,4.1,"#e0b92f"); m.raya(.28,.74,r=4); m.tobera(3); m.fin("m-seawolf.svg")
m=M("cro","Crotale R440 (Foch). Con perfil. Identidad: blanco con punta GRANATE, canards delante, anillo amarillo y alas de cola largas y rectas.")
m.aletas([(2.9,.66),(8.6,.79),(8.6,.95),(2.9,.96)],W2); m.aletas([(2.8,.16),(6.4,.215),(6.4,.25),(2.8,.255)],W2,canto=False); m.cuerpo(ojiva(.14,2.8)+[(.985,2.9)],WH,2.9); morro(m,ojiva(.14,2.75),"#7c2b26"); m.banda(.35,.375,2.9,"#e0b92f"); m.largo(0,.42,.6,"#2b3134",.8); m.raya(.27,.64,r=2.9); m.tobera(2.2); m.fin("m-crotale.svg")
m=M("cam","CAMM Sea Ceptor (Tamandaré). Con foto. Identidad: liso, gris claro, SIN alas, punta blanca y cuatro aletas de cola plegables muy atrás.")
m.aletas([(2.9,.865),(7.6,.89),(7.6,.955),(2.9,.965)],"#8d979b"); m.cuerpo(ojiva(.17,2.9)+[(.985,2.9)],"#b9c1c4"); morro(m,ojiva(.17,2.85),"#f0f1f0"); m.banda(.22,.23,2.9,"#2b3134"); m.banda(.41,.43,2.9,"#e0b92f"); m.banda(.62,.635,2.9,"#7b4a2a"); m.raya(.32,.52,.8,r=2.9); m.tobera(2.2); m.fin("m-camm.svg")
m=M("isl","IRIS-T SL (IRIS-T SLM, de tierra). Con fotos. Identidad: el IRIS-T con COFIA puntiaguda de dos tonos y motor MÁS GORDO detrás.")
m.aletas([(3.7,.55),(7,.60),(7,.80),(3.7,.81)],W2); m.aletas([(3.7,.87),(8.4,.90),(8.4,.965),(3.7,.975)],"#c3cacc"); m.cuerpo([(0,.15),(.10,1.7),(.17,2.5),(.35,2.6),(.41,3.7),(.985,3.7)],WH,3.7); morro(m,[(0,.1),(.10,1.65),(.15,2.3)],"#59636a"); m.banda(.24,.265,2.6,"#3b4c66"); m.banda(.45,.465,3.7,"#e0b92f"); m.raya(.17,.35,.53,.84,r=3.1); m.tobera(2.8); m.fin("m-irisslm.svg")
m=M("a15","Aster 15 (FREMM, Charles de Gaulle). Con fotos. Identidad: el dardo del Aster 30 con un ACELERADOR CORTO y rechoncho; el 30 lo lleva mucho más largo.")
m.aletas([(3.9,.80),(8.2,.88),(8.2,.985),(3.9,.985)],BL); m.cuerpo([(.66,2.4),(.71,3.9),(.985,3.9)],"#c3cacc",3.9)
m.aletas([(2.3,.30),(6,.33),(6,.54),(2.3,.56)],BL); m.aletas([(2.3,.60),(6.2,.612),(6.2,.645),(2.3,.655)],"#c3cacc",canto=False); m.cuerpo(ojiva(.18,2.4)+[(.67,2.4)],BL); m.banda(.185,.2,2.4,"#6c777b"); m.banda(.74,.755,3.9,"#e0b92f"); m.raya(.28,.57,r=2.4); m.tobera(3); m.fin("m-aster15.svg")

# ---------- Anticarros de vehículo ----------
m=M("kon","9M113 Konkurs (BRDM-2). Con fotos. Identidad: corto y VERDE, canards diminutos en la punta y cuatro alas curvas que envuelven la cola ancha.")
m.aletas([(3.6,.70),(8.6,.76),(9.4,.90),(3.6,.90)],"#4d5a3a"); m.aletas([(2,.075),(4.4,.10),(4.4,.125),(2.4,.13)],"#8f999d",canto=False); m.cuerpo([(0,.5),(.04,1.6),(.12,2.6),(.20,3.7),(.86,3.7),(.90,4.3),(.985,4.3)],"#65724c",4.3); morro(m,[(0,.45),(.04,1.55),(.12,2.55),(.14,2.8)],"#a3abad"); m.banda(.24,.255,3.7,"#c9cfae"); m.largo(0,.34,.58,"#e9ecdf",.9); m.raya(.2,.64,.86,r=3.8); m.tobera(2.8); m.fin("m-konkurs.svg")
m=M("kor","9M133 Kornet (Kornet-D). Con fotos. Identidad: cuerpo AMARILLO ocre con canards plegables delante y cuatro alas de lámina en la cola; anillos metálicos.")
m.aletas([(3.9,.74),(9.4,.77),(9.4,.87),(3.9,.90)],"#8f7a3a"); m.aletas([(3.4,.15),(7.4,.17),(7.4,.21),(3.4,.215)],"#b9b39c",canto=False); m.cuerpo([(0,.6),(.05,2.2),(.12,3.4),(.16,3.9),(.985,3.9)],"#d3a72f",3.9); morro(m,[(0,.55),(.05,2.15),(.12,3.35),(.14,3.6)],"#9aa4a6"); m.banda(.26,.285,3.9,"#aab2b4"); m.banda(.70,.725,3.9,"#aab2b4"); m.largo(0,.34,.6,"#4a3c14",.9); m.raya(.16,.92,r=3.9); m.tobera(2.8); m.fin("m-kornet.svg")

# ---------- Obuses: sin motor, con banda de cobre ----------
def obus(id,arch,nota,c,L,r,punta,extra=None,base=None,cu="#c0813a"):
    m=M(id,nota); 
    if extra and extra[0]=="aletas": m.aletas(extra[1],extra[2])
    m.cuerpo(ojiva(L,r,8)+[(.88,r),(.985,base or r*.84)],c,r); morro(m,ojiva(L,r*.985,8)[:3],punta); m.banda(.80,.85,r*1.04,cu); m.raya(.80,.85,r=r,c="#6e4718",w=.4)
    if extra and extra[0]=="marcas": [m.banda(a,b,r,k) for a,b,k in extra[1]]
    m.fin(arch)
obus("m07","m-m107.svg","M107 de 155 mm (M109A2). Con fotos. Identidad: VERDE OLIVA, ojiva corta y rótulo amarillo.","#59643f",.46,7,"#a9a48c",("marcas",[(.50,.525,"#e0b92f"),(.60,.61,"#e0b92f")]))
obus("m79","m-m795.svg","M795 de 155 mm (Paladin). Con fotos. Identidad: verde oliva, MÁS LARGO y fino que el M107, con un solo anillo amarillo alto.","#65704a",.58,6,"#b9bcae",("marcas",[(.40,.42,"#e0b92f")]))
obus("xm3","m-xm1113.svg","XM1113 asistido por cohete (M1299 ERCA). A ojo. Identidad: larguísimo, punta de guía GRIS con aletitas y tobera en el culote.","#6d7657",.64,5.4,"#4b5458",("aletas",[(1.6,.11),(4.8,.14),(4.8,.17),(2.4,.18)],"#8f999d"),4)
obus("o46","m-of462.svg","OF-462 de 122 mm (D-30). A ojo. Identidad: pequeño y GRIS acero, con dos bandas de cobre.","#7c868a",.50,5.6,"#c9b26a",("marcas",[(.72,.75,"#c0813a"),(.55,.56,NG)]))
obus("o45","m-of45.svg","OF-45 de 152 mm (Msta-S). A ojo. Identidad: gris verdoso, ojiva larga y fina, rótulo NEGRO.","#707b68",.60,6.4,"#3b4246",("marcas",[(.52,.535,NG),(.60,.612,NG)]))
obus("kra","m-krasnopol.svg","Krasnopol de 152 mm guiado por láser (Koalitsiya). Con fotos. Identidad: tapón cónico, cuerpo largo VERDE y ALETAS abiertas delante y detrás: es el que se guía.","#5f6d47",.40,5,"#c9cfae",("aletas",[(4,.70),(11.4,.76),(11.4,.80),(4,.795)],"#8f999d"))
obus("oef","m-oef1.svg","OE F1 de 155 mm (AMX-30 AuF1). A ojo. Identidad: verde claro, banda amarilla ancha y espoleta de latón.","#7d8a52",.54,6.4,"#c9a23a",("marcas",[(.46,.49,"#e0b92f")]))
obus("d12","m-dm121.svg","DM121 de 155 mm (PzH 2000). A ojo. Identidad: verde oscuro mate, ojiva muy fina y anillos AMARILLO y negro.","#48533a",.62,6,"#8f999d",("marcas",[(.42,.435,"#e0b92f"),(.45,.465,NG)]))
obus("vul","m-vulcano.svg","Vulcano 155 (RCH 155). A ojo. Identidad: DARDO fino dentro del calibre, canards en la punta y aletas de cola.","#8b949a",.56,3.8,NG,("aletas",[(3,.88),(9,.93),(9,.985),(3,.985)],"#59636a"),3.4,"#59636a")

# ---------- Flechas de tanque: penetrador con aletas, y el casquillo que lo sujeta soltándose ----------
def flecha(id,arch,nota,c,sab,ta,r=1.5,al=6,ancho=6.4):
    m=M(id,nota); m.aletas([(r,.84),(al,.91),(al,.985),(r,.985)],os_(c,.2))
    for q in (1,-1): m.pieza([(r+.9,ta),(ancho,ta+.05),(ancho+1.4,ta+.12),(ancho+.6,ta+.20),(r+1.1,ta+.15)],cl(sab,.2) if q<0 else os_(sab,.15),q)
    m.cuerpo([(0,.1),(.09,r),(.985,r)],c,r); m.raya(*[ta+.02+.025*k for k in range(6)],r=r,w=.45); m.fin(arch)
flecha("f73","m-m735.svg","M735 de 105 mm (M60). Forma, con fotos de la familia; color, a ojo. Corto, casquillo de aluminio.","#8f999d","#c3cacc",.36,1.9,5.6,6)
flecha("f83","m-m833.svg","M833 de 105 mm (M1 Abrams). Como el M735, más largo y oscuro, casquillo azulado.","#59636a","#7f9bb8",.34,1.6,5.4,6)
flecha("f82","m-m829a4.svg","M829A4 de 120 mm (M1A2 SEPv3). Penetrador larguísimo, casquillo NEGRO de fibra.","#474d50","#30363a",.28,1.4,5,7)
flecha("f36","m-3bm6.svg","3BM6 de 115 mm (T-62). Grueso, aletas GRANDES que rozan el cañón y anillo de cobre.","#8c8270","#b97b32",.30,2.3,9,5.4)
flecha("f34","m-3bm42.svg","3BM42 Mango de 125 mm (T-72). Aletas grandes, casquillo rojizo.","#7c868a","#a2543c",.40,1.8,8.2,6)
flecha("f60","m-3bm60.svg","3BM60 Svinets de 125 mm (T-90M). Más largo, casquillo verde oscuro.","#59636a","#55633f",.34,1.5,6.8,6.8)
flecha("f23","m-dm23.svg","DM23 de 105 mm (Leopard 1A5). Con casquillo dorado.","#9aa4a6","#c9a23a",.36,1.8,5.6,6)
flecha("f53","m-dm53.svg","DM53 de 120 mm (Leopard 2A6 y Centauro II). Casquillo gris perla, penetrador oscuro muy largo.","#3b4246","#a9b1b4",.29,1.4,5.2,7)
flecha("fsh","m-shard.svg","SHARD de 120 mm (Leclerc XLR). Casquillo azul oscuro.","#6d777c","#3b4c78",.31,1.4,5.6,6.8)

# ---------- Torpedos pesados ----------
def torpedo(id,arch,nota,c,nariz,marcas,r=4.4,ojo=.06):
    m=M(id,nota); m.aletas([(2.4,.90),(6,.925),(6,.965),(1.8,.975)],os_(c,.25)); m.cuerpo(romo(ojo,r)+[(.86,r),(.93,r*.62),(.985,1.3)],c,r); morro(m,romo(ojo,r*.98)+[(ojo+.03,r*.99)],nariz)
    for a,b,k in marcas: m.banda(a,b,r,k)
    m.raya(.3,.5,.7,.84,r=r); m.pieza([(3.2,.985),(3.2,1.005),(-3.2,1.005),(-3.2,.985)],"#2b3032"); m.fin(arch)
torpedo("t48","m-mk48.svg","Torpedo Mk 48 (submarinos de EE. UU.). Con fotos. Identidad: VERDE oscuro con nariz negra y anillo de latón.","#2f5a45",NG,[(.24,.255,"#c9a23a"),(.62,.635,"#c9a23a")])
torpedo("t53","m-t5365.svg","Torpedo 53-65K (Kilo). Con fotos. Identidad: gris acero, nariz ROJA de ejercicio y raya negra.","#7c868a","#b7372e",[(.40,.42,NG)])
torpedo("tug","m-ugst.svg","Torpedo UGST (Akula y Yasen). Con fotos. Identidad: VERDE vivo entero, nariz plana gris.","#3f8a4a","#8f999d",[(.22,.235,"#e6e9e8"),(.72,.735,"#e6e9e8")],4.4,.035)
torpedo("t17","m-f17.svg","Torpedo F17 (Rubis). Color, a ojo. Identidad: gris claro con nariz negra y banda naranja.","#b4bbbd",NG,[(.30,.35,"#e8752a")])
torpedo("t21","m-f21.svg","Torpedo F21 Artemis (Scorpène y Suffren). Con foto. Identidad: AZUL oscuro mate con nariz negra y banda blanca.","#3b5678",NG,[(.27,.29,"#e6e9e8")])
torpedo("tpk","m-paket.svg","Torpedo del Paket-NK (barcos rusos). Con fotos. Identidad: corto, gordo, NARANJA y negro.","#d9742a",NG,[(.46,.60,NG)],5.6,.08)
