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
m=M("red","9M96 del Redut (Gorshkov, Steregushchiy). Con foto del MAKS. Identidad: esbelto y BLANCO, alas delanteras en delta, anillo AZUL y cola en cruz ancha.")
m.aletas([(2.6,.85),(8.8,.905),(8.8,.965),(2.6,.97)],"#dfe3e2"); m.aletas([(2.5,.27),(8,.375),(8,.40),(2.5,.41)],"#dfe3e2"); m.cuerpo(ojiva(.20,2.5)+[(.985,2.7)],"#f0f1ef",2.7); m.banda(.60,.635,2.7,"#3f8fd0"); m.largo(.6,.47,.57,"#c2382f",.9); m.raya(.2,.44,.8,r=2.6); m.tobera(2); m.fin("m-redut.svg")
def s300(id,arch,nota,c,n,marca,cola):
    m=M(id,nota); m.aletas([(4.3,.875),(cola,.905),(cola,.965),(4.3,.975)],os_(c,.12)); m.cuerpo(ojiva(n,4.3)+[(.985,4.3)],c); morro(m,ojiva(n,4.25)[:5],"#e6e9e8"); marca(m); m.raya(n,.45,.7,.86,r=4.3); m.tobera(3.2); m.fin(arch)
s300("s3f","m-s300f.svg","48N6 naval (S-300F, Lider). Forma del 48N6; color, a ojo. Identidad: tubo GORDO gris sin alas, punta blanca muy afilada, dos anillos negros y cola corta.","#a3adb0",.24,lambda m:(m.banda(.30,.315,4.3,NG),m.banda(.335,.35,4.3,NG)),7.6)
s300("s40","m-s400.svg","40N6 del S-400 Triumf. Forma, con dibujos; color, a ojo. Identidad: el más largo, VERDE OLIVA, punta blanca aún más larga, anillo amarillo y cola pequeña.","#6f7a58",.29,lambda m:(m.banda(.36,.38,4.3,"#e0b92f"),m.largo(0,.48,.62,"#e9ecdf",.9)),6.8)
m=M("buk","9M38M1 Buk. Con fotos y perfil. Identidad: VERDE vivo con punta BLANCA, alas larguísimas y bajas a lo largo de media panza, y timones detrás.")
m.aletas([(3.3,.40),(6.6,.52),(6.6,.80),(3.3,.82)],"#4f8038"); m.aletas([(3.3,.87),(9.2,.905),(9.2,.97),(3.3,.98)],"#4f8038"); m.cuerpo(ojiva(.20,3)+[(.34,3.4),(.985,3.4)],"#558a3c",3.4); m.morro(ojiva(.20,2.95),"#f0f1ee"); m.banda(.355,.37,3.4,"#2b3134"); m.raya(.2,.28,.6,.84,r=3.3); m.largo(.8,.44,.56,"#e9ecdf",.7); m.tobera(2.7); m.fin("m-buk.svg")
# ---------- Antiaéreos europeos que faltaban ----------
m=M("sed","Sea Dart (Type 42). Con foto de museo y lámina. Identidad: BLANCO, la punta es una TOMA DE AIRE abierta con cono rosado dentro y cuatro sondas; raya negra, alas largas y bajas, y acelerador con aletas.")
m.aletas([(3.6,.90),(8.6,.925),(8.6,.985),(3.6,.985)],"#c3cacc"); m.aletas([(4,.50),(7,.58),(7,.71),(4,.725)],"#dfe3e2"); m.aletas([(4,.75),(8,.775),(8,.815),(4,.82)],"#dfe3e2",canto=False)
for q in (1,-1): m.pieza([(3,.02),(3.35,.02),(3.7,.10),(3,.10)],"#c9a23a",q)
m.cuerpo([(.045,3),(.08,3.6),(.16,4),(.83,4),(.85,3.5),(.985,3.5)],"#eceeed",4); m.pieza([(2.9,.047),(-2.9,.047),(-2.2,.075),(2.2,.075)],"#1d2123"); m.pieza([(0,.0),(1.7,.066),(-1.7,.066)],"#d9a090"); m.banda(.165,.19,4,"#9d3a2b"); m.largo(-1.7,.24,.48,"#1d2123",1.1); m.largo(1.7,.24,.48,"#1d2123",1.1); m.banda(.85,.985,3.5,"#a9b1b4"); m.raya(.12,.22,.5,.74,r=4); m.tobera(2.7); m.fin("m-seadart.svg")
m=M("sew","Sea Wolf (Type 22). Con fotos. Identidad: CORTO y blanco, punta NEGRA larga, alas en delta grandes a media panza y cola en cruz.")
m.aletas([(4.1,.44),(11,.63),(11,.66),(4.1,.69)],W2); m.aletas([(4.1,.85),(8,.90),(8,.97),(4.1,.98)],W2); m.cuerpo([(0,.3),(.09,2),(.20,3.6),(.28,4.1),(.985,4.1)],WH,4.1); morro(m,[(0,.25),(.09,1.95),(.20,3.55),(.22,3.7)],NG); m.largo(0,.32,.52,"#23282b",1.3); m.banda(.78,.795,4.1,"#e0b92f"); m.raya(.28,.74,r=4); m.tobera(3); m.fin("m-seawolf.svg")
m=M("cro","Crotale R440 (Foch). Con perfil. Identidad: blanco con punta GRANATE, canards delante, anillo amarillo y alas de cola largas y rectas.")
m.aletas([(2.9,.66),(8.6,.79),(8.6,.95),(2.9,.96)],W2); m.aletas([(2.8,.16),(6.4,.215),(6.4,.25),(2.8,.255)],W2,canto=False); m.cuerpo(ojiva(.14,2.8)+[(.985,2.9)],WH,2.9); morro(m,ojiva(.14,2.75),"#7c2b26"); m.banda(.35,.375,2.9,"#e0b92f"); m.largo(0,.42,.6,"#2b3134",.8); m.raya(.27,.64,r=2.9); m.tobera(2.2); m.fin("m-crotale.svg")
m=M("cam","CAMM Sea Ceptor (Tamandaré). Con foto. Identidad: liso y BLANCO, sin alas, cintas AMARILLAS a media panza y cuatro aletas plegables en la cola.")
m.aletas([(2.9,.86),(4.4,.86),(8,.885),(8,.945),(2.9,.955)],"#c3cacc"); m.cuerpo(ojiva(.17,2.9)+[(.985,2.9)],"#eceeed"); m.banda(.43,.45,2.9,"#e0b92f"); m.banda(.55,.565,2.9,"#e0b92f"); m.largo(.9,.24,.38,"#3b4c66",.8); m.largo(.9,.62,.74,"#3b4c66",.8); m.raya(.17,.41,.58,.8,r=2.9); m.tobera(2.2); m.fin("m-camm.svg")
m=M("isl","IRIS-T SL (IRIS-T SLM, de tierra). Con fotos. Identidad: el IRIS-T con COFIA puntiaguda de dos tonos y motor MÁS GORDO detrás.")
m.aletas([(3.7,.55),(7,.60),(7,.80),(3.7,.81)],W2); m.aletas([(3.7,.87),(8.4,.90),(8.4,.965),(3.7,.975)],"#c3cacc"); m.cuerpo([(0,.15),(.10,1.7),(.17,2.5),(.35,2.6),(.41,3.7),(.985,3.7)],WH,3.7); morro(m,[(0,.1),(.10,1.65),(.15,2.3)],"#59636a"); m.banda(.24,.265,2.6,"#3b4c66"); m.banda(.45,.465,3.7,"#e0b92f"); m.raya(.17,.35,.53,.84,r=3.1); m.tobera(2.8); m.fin("m-irisslm.svg")
m=M("a15","Aster 15 (FREMM, Charles de Gaulle). Con fotos. Identidad: el dardo del Aster 30 con un ACELERADOR CORTO y rechoncho; el 30 lo lleva mucho más largo.")
m.aletas([(3.9,.80),(8.2,.88),(8.2,.985),(3.9,.985)],BL); m.cuerpo([(.66,2.4),(.71,3.9),(.985,3.9)],"#c3cacc",3.9)
m.aletas([(2.3,.30),(6,.33),(6,.54),(2.3,.56)],BL); m.aletas([(2.3,.60),(6.2,.612),(6.2,.645),(2.3,.655)],"#c3cacc",canto=False); m.cuerpo(ojiva(.18,2.4)+[(.67,2.4)],BL); m.banda(.185,.2,2.4,"#6c777b"); m.banda(.74,.755,3.9,"#e0b92f"); m.raya(.28,.57,r=2.4); m.tobera(3); m.fin("m-aster15.svg")

# ---------- Anticarros de vehículo ----------
m=M("kon","9M113 Konkurs (BRDM-2). Con fotos. Identidad: morro casi NEGRO con timones ROJIZOS, tramo verde oliva, tramo gris azulado y dos alas grandes de CHAPA curva en la cola.")
m.aletas([(3.8,.70),(8.4,.72),(11,.80),(9.6,.89),(3.8,.90)],"#aeb6b8"); m.aletas([(2.4,.115),(6,.15),(6,.18),(2.6,.185)],"#a8472c",canto=False)
m.cuerpo([(0,.8),(.03,1.8),(.10,2.8),(.17,3.3),(.21,3.9),(.985,3.9)],"#a5b0b8",3.9); m.morro([(0,.75),(.03,1.75),(.10,2.75),(.17,3.25)],"#2b3036"); m.banda(.21,.42,3.9,"#6f7a50"); m.banda(.42,.435,3.9,"#23282b"); m.banda(.62,.66,3.9,"#2b3036"); m.banda(.90,.985,3.9,"#3b4246"); m.raya(.17,.3,.54,.9,r=3.8); m.tobera(2.8); m.fin("m-konkurs.svg")
m=M("kor","9M133 Kornet (Kornet-D). Con fotos. Identidad: punta y tramo AMARILLO, timones COBRIZOS delante, tubo color hueso y cuatro alas de chapa curva en la cola.")
m.aletas([(3.9,.80),(8.8,.815),(10.6,.88),(9.4,.955),(3.9,.965)],"#a98a5c"); m.aletas([(3.2,.14),(7.6,.165),(8,.20),(7,.23),(3.4,.235)],"#b5652f",canto=False)
m.cuerpo([(0,.6),(.05,2),(.12,3.2),(.18,3.9),(.985,3.9)],"#cfc8ae",3.9); m.morro([(0,.55),(.05,1.95),(.12,3.15),(.16,3.6)],"#e6b53a"); m.banda(.24,.46,3.9,"#e6b53a"); m.banda(.165,.18,3.75,"#8f999d"); m.banda(.46,.475,3.9,"#8f999d"); m.raya(.24,.35,.62,.78,r=3.9); m.largo(1,.52,.6,"#2b3134",.7); m.tobera(2.8); m.fin("m-kornet.svg")
# ---------- Obuses: sin motor. Ojiva, cuerpo, banda de cobre cerca del culote y rótulos de la caja ----------
def obus(id,arch,nota,c,L,r,letra,rot,punta="#9aa38f",cu=((.845,.885),),cuad=0,extra=None,pg=.06):
    m=M(id,nota); P=[(0,.55),(.012,1)]+[(t,x) for t,x in [(L*i/9,r*(1-(1-i/9)**2.1)**.92) for i in range(1,10)] if t>.02]
    m.cuerpo(P+[(.90,r),(.985,r*.86)],c,r); m.morro([(t,x*.98) for t,x in P if t<=pg+.03],punta); m.raya(pg+.03,r=max(x for t,x in P if t<=pg+.03),w=.4)
    for a,b in cu: m.banda(a,b,r*1.05,"#b9773a"); m.raya(a+.008,(a+b)/2,b-.008,r=r,c="#6e4718",w=.28)
    m.raya(L*.78,r=r,o=.35); m.raya(.905,r=r*.98); m.banda(.955,.985,r*.88,os_(c,.35))
    for k in range(cuad): m.h.append(f'<rect x="{16-(cuad*1.5-.4)/2+k*1.5:.2f}" y="{m.Y(L*.62)}" width="1.1" height="1.1" fill="{letra}"/>')
    for t,q,tam in rot: m.txt(t,q,tam,letra)
    if extra: extra(m)
    m.fin(arch)
AM="#e9c63a"
obus("m07","m-m107.svg","M107 de 155 mm (M109A2). Con fotos. Identidad: VERDE OLIVA, rechoncho, cuadraditos y rótulos AMARILLOS y banda de cobre.","#4c6238",.52,6.9,AM,[(.50,"155 H",3.6),(.57,"TNT",3.4),(.64,"PROJ",3.2),(.78,"D544",4)],cuad=4)
obus("m79","m-m795.svg","M795 de 155 mm (Paladin). Con fotos. Identidad: el mismo verde, pero MÁS LARGO, fino y puntiagudo; rótulos amarillos.","#587042",.62,5.7,AM,[(.63,"155",3.4),(.70,"M795",3.1),(.79,"D529",3.6)],cuad=3)
def pgk(m): m.pieza([(1.6,.085),(4.6,.10),(4.6,.125),(2,.13)],"#8f999d"); m.pieza([(1.6,.085),(4.6,.10),(4.6,.125),(2,.13)],"#c3cacc",-1); m.banda(.80,.825,5.4,"#7b4a2a")
obus("xm3","m-xm1113.svg","XM1113 asistido por cohete (M1299 ERCA). Forma de la familia; detalle, a ojo. Identidad: larguísimo, espoleta de guía GRIS con dos aletitas y anillo pardo del cohete.","#566b3f",.66,5.3,AM,[(.66,"155",3.2),(.73,"RAP",3.2)],"#6b757a",extra=pgk,pg=.10)
obus("o46","m-of462.svg","OF-462 de 122 mm (D-30). A ojo. Identidad: GRIS verdoso de acero, rótulo NEGRO y dos bandas de cobre muy abajo.","#7b8478",.54,6,"#1d2123",[(.58,"122",3.4),(.65,"OF-462",2.5)],"#c9b26a",((.80,.83),(.85,.88)))
obus("o45","m-of45.svg","OF-45 de 152 mm (Msta-S). A ojo. Identidad: gris verdoso oscuro, ojiva larguísima y rótulo negro.","#66715c",.68,5.8,"#14181a",[(.70,"152",3.4),(.77,"OF-45",2.7)],"#b7bdb4",((.86,.89),))
obus("oef","m-oef1.svg","OE F1 de 155 mm (AMX-30 AuF1). A ojo. Identidad: verde claro con espoleta de LATÓN y banda amarilla.","#74844c",.60,6.1,AM,[(.64,"155",3.4),(.71,"OE F1",2.8)],"#c9a23a",extra=lambda m:m.banda(.50,.515,5.95,AM))
obus("d12","m-dm121.svg","DM121 de 155 mm (PzH 2000). A ojo. Identidad: verde bronce MUY oscuro, rótulo amarillo y culote largo.","#3f4a34",.60,5.8,AM,[(.63,"155",3.4),(.70,"DM121",2.6)],"#b4bbbd",((.80,.84),))
m=M("vul","Vulcano 155 (RCH 155). A ojo. Identidad: DARDO fino y oscuro, canards en la punta y seis aletas en la cola."); m.aletas([(3,.86),(9,.92),(9,.985),(3,.985)],"#4b5458"); m.aletas([(1.6,.13),(5.4,.165),(5.4,.19),(2,.195)],"#4b5458",canto=False)
m.cuerpo(ojiva(.26,3.4,9)+[(.985,3.4)],"#6d777c"); m.morro(ojiva(.26,3.35,9)[:4],NG); m.banda(.42,.44,3.4,AM); m.banda(.70,.735,3.55,"#b9773a"); m.raya(.26,.55,.82,r=3.3); m.fin("m-vulcano.svg")
m=M("kra","Krasnopol de 152 mm guiado por láser (Koalitsiya). Con fotos. Identidad: morro GRIS con cuatro timones, tramo AMARILLO en medio y cola NEGRA con aletas abiertas.")
m.aletas([(3.6,.83),(10.6,.93),(10.2,.975),(3.6,.90)],"#30363a",canto=False); m.aletas([(3,.20),(8.6,.285),(8.2,.315),(3.4,.265)],"#8f999d",canto=False)
m.cuerpo(ojiva(.24,3.6,8)+[(.30,4),(.93,4),(.985,3.3)],"#98a1a6",4); m.banda(.41,.60,4,"#e9b52a"); m.banda(.66,.985,4,"#2b3034",3.9); m.vidrio(.016,1); m.raya(.09,.24,.34,.41,.60,.66,.8,r=3.9); m.banda(.86,.885,4.1,"#b9773a"); m.fin("m-krasnopol.svg")

# ---------- Flechas de tanque: el penetrador con su casquillo, como sale del cañón ----------
def flecha(id,arch,nota,barra,sab,anillo,aleta,al,k0=.24,k1=.82,r=1.35,R=6,punta=None):   # casquillo de HUSO: dos bocas anchas unidas por una cintura
    m=M(id,nota); m.aletas([(r,.855),(al,.93),(al,.985),(r,.985)],aleta); m.cuerpo([(0,.1),(.05,r*.75),(.10,r),(.985,r)],barra,r)
    if punta: m.morro([(0,.1),(.05,r*.72),(.07,r*.82)],punta)
    f=lambda u:k0+(k1-k0)*u
    m.cuerpo([(f(0),r+.25),(f(.05),r+.8),(f(.09),R*.84),(f(.14),R*.88),(f(.17),R*.66),(f(.24),r+1.5),(f(.32),r+1.35),(f(.39),R*.7),(f(.43),R),(f(.53),R),(f(.55),R*.72),(f(.66),r+1.5),(f(.82),r+.75),(f(1),r+.2)],sab,R)
    m.banda(f(.455),f(.515),R*1.03,anillo); m.pieza([(R*.6,f(.10)),(-R*.6,f(.10)),(-r-.5,f(.155)),(r+.5,f(.155))],os_(sab,.55)); m.raya(f(.43),f(.53),r=R,w=.3)
    m.largo(-r*.6,f(.18),f(.95),cl(sab,.5),.3,.6); m.largo(r*.9,f(.18),f(.95),m.ink,.35,.7); m.raya(*[f(.60+.045*i) for i in range(6)],r=r+.7,w=.28,o=.45); m.fin(arch)
flecha("f73","m-m735.svg","M735 de 105 mm (M60). Forma, con fotos de la familia; color, a ojo. Corto, casquillo de aluminio claro.","#8f999d","#b9c1c4","#e6e9e8","#8f999d",5.2,.28,.80,1.6,5.8)
flecha("f83","m-m833.svg","M833 de 105 mm (M1 Abrams). A ojo sobre la familia. Casquillo de aluminio dorado y barra oscura.","#59636a","#b39a5e","#3b4246","#747e83",5,.25,.80,1.4,5.6,NG)
flecha("f82","m-m829a4.svg","M829A4 de 120 mm (M1A2 SEPv3). Con fotos del M829. Casquillo NEGRO de fibra con dos bocas y barra larguísima.","#59636a","#30353a","#59636a","#8f999d",5,.18,.84,1.3,6.4)
flecha("f34","m-3bm42.svg","3BM42 Mango de 125 mm (T-72). Con foto de vitrina. Casquillo negro corto con anillo CLARO y aletas GRANDES que rozan el cañón.","#6d777c","#3b3f42","#e0dcc8","#8f999d",9,.26,.66,1.8,6.2,NG)
flecha("f60","m-3bm60.svg","3BM60 Svinets de 125 mm (T-90M). A ojo sobre la familia. Barra más larga, casquillo verde grisáceo.","#4b5458","#66715c","#2b3134","#747e83",7.4,.20,.76,1.4,6.4)
flecha("f23","m-dm23.svg","DM23 de 105 mm (Leopard 1A5). A ojo sobre la familia. Casquillo de aluminio y punta negra.","#9aa4a6","#a3adb0","#c9a23a","#a9b1b4",5.4,.29,.82,1.7,5.7,NG)
flecha("f53","m-dm53.svg","DM53 de 120 mm (Leopard 2A6 y Centauro II). A ojo sobre la familia. Casquillo gris oscuro, anillo verde y barra muy larga.","#3b4246","#747e83","#4f8a5a","#59636a",5.2,.17,.82,1.3,6.3)
flecha("fsh","m-shard.svg","SHARD de 120 mm (Leclerc XLR). Con fotos del OFL francés de 120. Casquillo GRANATE oscuro con anillo BLANCO y aletas largas pardas.","#59636a","#5a3430","#f0ede4","#857b72",5.6,.19,.78,1.4,6.4,NG)
m=M("f36","3BM6 de 115 mm (T-62). Con fotos del 3BM15, su hermano. Identidad: cuerpo de ACERO grueso que se afina, un solo ANILLO gordo a media altura y aletas enormes con filos rojizos.")
m.aletas([(1.7,.80),(8.8,.90),(8.8,.985),(5.4,.965),(1.7,.965)],"#8d99a8"); m.cuerpo([(0,1),(.02,1.3),(.03,1),(.06,1.4),(.22,2.6),(.40,2.7),(.58,2.6),(.63,1.8),(.985,1.7)],"#8794a6",2.7)
m.cuerpo([(.38,3.2),(.40,5.8),(.42,6.6),(.49,6.6),(.51,5.6),(.53,3)],"#747e88",6.6); m.banda(.44,.465,6.8,"#b9773a"); m.pieza([(3.6,.392),(-3.6,.392),(-2.5,.405),(2.5,.405)],"#23282b"); m.raya(.18,.27,.60,.70,r=2); m.banda(.70,.715,1.8,"#b9773a")
for q in (1,-1): m.pieza([(8,.892),(8.8,.90),(8.8,.985),(8.2,.98)],"#a8472c",q)
m.fin("m-3bm6.svg")

# ---------- Torpedos pesados ----------
def torpedo(id,arch,nota,c,nariz,marcas,r=3.9,plano=.5,cola="helice",nn=.05):   # plano: cuánto de chata es la nariz
    m=M(id,nota); nz=[(0,r*plano)]+[(nn*i/6,r*(plano+(1-plano)*math.sin(math.pi/2*i/6))) for i in range(1,7)]
    if cola=="helice":   # dos hélices de latón que giran al revés
        for t,x in ((.965,4),(.99,3.4)): m.h.append("".join(f'<ellipse cx="{16+q*x*.55:.2f}" cy="{m.Y(t)}" rx="{x*.5:.2f}" ry=".62" fill="{k}" stroke="{m.ink}" stroke-width=".3" transform="rotate({q*g} 16 {m.Y(t)})"/>' for q,k,g in ((1,"#a37b35",9),(-1,"#d8ad58",9))))
    m.aletas([(1.8,.855),(r+1.9,.90),(r+1.9,.935),(1.6,.945)],os_(c,.2))
    m.cuerpo(nz+[(.80,r),(.87,r*.78),(.93,r*.46),(.97,1.1),(1.0,.8)] if cola=="helice" else nz+[(.82,r),(.90,r*.72),(.94,r*.62)],c,r); m.morro(nz+[(nn+.035,r*.99)],nariz)
    if cola=="tubo": m.cuerpo([(.925,r*.86),(.935,r*.98),(.985,r*.86),(.995,r*.8)],os_(c,.3),r); m.pieza([(r*.6,.99),(r*.5,1.01),(-r*.5,1.01),(-r*.6,.99)],"#14181a")
    for a,b,k in marcas: m.banda(a,b,r*1.01,k)
    m.raya(.18,.36,.52,.68,.80,r=r); m.largo(r*.45,.12,.78,os_(c,.45),.3,.6)
    for t in (.27,.6): m.h.append(f'<rect x="{16-.7}" y="{m.Y(t)}" width="1.4" height="2" rx=".3" fill="{os_(c,.35)}" stroke="{m.ink}" stroke-width=".2"/>')
    m.fin(arch)
torpedo("t48","m-mk48.svg","Torpedo Mk 48 (submarinos de EE. UU.). Con fotos. Identidad: VERDE botella con nariz NEGRA, aros de acero claros y la hélice metida en un tubo.","#2d5a3c",NG,[(.20,.215,"#d7dbd8"),(.42,.432,"#d7dbd8"),(.64,.652,"#d7dbd8")],4,.35,"tubo",.08)
torpedo("t53","m-t5365.svg","Torpedo 53-65K (Kilo). Con foto. Identidad: marrón OLIVA entero, nariz redonda y dos hélices de latón a la vista.","#6b6748","#5f5b40",[(.09,.10,"#2b2f31")],3.9,.2,"helice",.09)
torpedo("tug","m-ugst.svg","Torpedo UGST (Akula y Yasen). Con fotos. Identidad: VERDE vivo brillante, nariz chata negra y tubo en la cola.","#2f9a5c",NG,[],3.9,.62,"tubo",.03)
torpedo("t17","m-f17.svg","Torpedo F17 (Rubis). Color, a ojo. Identidad: gris claro, nariz negra, banda naranja y hélices.","#b4bbbd",NG,[(.30,.34,"#e8752a")],3.9,.4,"helice",.06)
torpedo("t21","m-f21.svg","Torpedo F21 Artemis (Scorpène y Suffren). Con una lámina oscura; tono, a ojo. Identidad: AZUL marino mate con nariz negra, banda blanca y hélices.","#38506d",NG,[(.25,.265,"#e6e9e8")],3.9,.45,"helice",.06)
torpedo("tpk","m-paket.svg","Torpedo del Paket-NK (barcos rusos). Con fotos. Identidad: fino, VERDE hierba, nariz NEGRA con aro ROJO y cola en jaula.","#3f9a3c",NG,[(.085,.105,"#b7372e"),(.79,.80,"#2b2f31")],3.5,.6,"tubo",.04)
