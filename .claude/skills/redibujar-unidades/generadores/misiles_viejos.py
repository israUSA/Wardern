# Los primeros proyectiles del juego que no se parecían al de verdad, rehechos con fotos. Mismas reglas que misiles_resto.py.
import pathlib; exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/comun_misiles.py").read_text(encoding="utf8"),globals())
WH="#e6e9e8"; NG="#23282b"; OL="#5b6342"

m=M("a12","AIM-120C AMRAAM. Con fotos y perfil. Identidad: gris claro con punta BLANCA, alas pequeñas y recortadas a media panza, cola en cruz, anillo amarillo y anillo pardo.")
m.aletas([(2.6,.46),(7.6,.545),(7.6,.555),(2.6,.565)],"#8a949b"); m.aletas([(2.6,.875),(7.4,.93),(7.4,.975),(2.6,.985)],"#8a949b"); m.cuerpo(ojiva(.15,2.6,8)+[(.985,2.6)],"#a9b2b8"); m.morro(ojiva(.15,2.55,8),"#eef0ef"); m.banda(.27,.285,2.6,"#e0b92f"); m.banda(.60,.615,2.6,"#7b4a2a"); m.raya(.15,.22,.42,.57,.86,r=2.6); m.largo(.8,.31,.40,"#59636a",.7); m.tobera(2.1); m.fin("m-aim120.svg")

m=M("r77","R-77 (RVV-AE). Con foto del MAKS y perfiles. Identidad: BLANCO, cuatro alas RECTANGULARES bajas y largas, y en la cola las aletas de REJILLA.")
m.aletas([(2.7,.60),(5.6,.625),(5.6,.765),(2.7,.775)],"#d7dbd8")
for q in (1,-1):
    m.pieza([(2.6,.925),(9.6,.925),(9.6,.968),(2.6,.968)],"#c3cacc" if q<0 else "#98a2a6",q); y0,y1=m.Y(.925),m.Y(.968)
    m.h.append(f'<path fill="none" stroke="#22282b" stroke-width=".28" d="'+" ".join(f"M{16+q*(2.8+k*1.13):.2f} {y0}L{16+q*(2.8+(k+1)*1.13):.2f} {y1}M{16+q*(2.8+(k+1)*1.13):.2f} {y0}L{16+q*(2.8+k*1.13):.2f} {y1}" for k in range(6))+'"/>')
m.cuerpo(ojiva(.19,2.7,8)+[(.985,2.7)],"#eceeed"); m.raya(.19,.30,.42,.58,.80,r=2.7); m.banda(.36,.372,2.7,"#3b4246"); m.largo(.8,.45,.55,"#2b3134",.7); m.banda(.90,.985,2.7,"#b4bbbd"); m.tobera(2.2); m.fin("m-r77.svg")

m=M("mlr","GMLRS M31 (HIMARS). Con foto y perfil. Identidad: VERDE OLIVA y larguísimo, punta de aguja con cuatro timones diminutos y aletas RECTAS que se abren en la cola.")
m.aletas([(2.8,.925),(7,.925),(7,.985),(2.8,.985)],"#4d5539"); m.aletas([(1.6,.085),(4.6,.115),(4.6,.135),(2,.14)],"#4d5539",canto=False); m.cuerpo([(0,.15),(.05,1.1),(.12,2),(.21,2.7),(.24,2.9),(.985,2.9)],"#6a7350",2.9); m.morro([(0,.12),(.05,1.05),(.07,1.35)],"#a9a48c"); m.banda(.27,.283,2.9,"#e0b92f"); m.banda(.46,.473,2.9,"#7b4a2a"); m.largo(.8,.31,.43,"#e9ecdf",.7); m.raya(.21,.44,.7,.9,r=2.9); m.tobera(2.4); m.fin("m-mlrs.svg")

m=M("gbu","GBU-31 JDAM. Con fotos y lámina. Identidad: bomba VERDE OLIVA con espoleta, FAJA GRIS con estrías a media panza y kit de cola gris con aletas en flecha.")
m.aletas([(2.8,.80),(9.6,.90),(9.6,.975),(2.4,.965)],"#9aa3a6"); m.aletas([(5,.35),(6.9,.375),(6.9,.585),(5,.605)],"#8f999d",canto=False)
m.cuerpo([(0,1),(.03,1.2),(.035,1.8),(.10,3.4),(.18,4.7),(.28,5.5),(.60,5.5),(.70,5),(.80,4),(.985,2.3)],OL,5.5); m.pieza([(.9,0),(1.15,.032),(-1.15,.032),(-.9,0)],"#c9a23a"); m.banda(.155,.178,4.45,"#e0b92f",4.75); m.banda(.37,.585,5.55,"#a3acae"); m.raya(.37,.44,.515,.585,r=5.5); m.morro([(.68,5.1),(.70,5),(.80,4),(.985,2.3)],"#a3acae"); m.raya(.68,.80,r=4.6); m.largo(-2.4,.38,.575,"#59636a",.5); m.largo(2.4,.38,.575,"#59636a",.5); m.largo(0,.23,.33,"#e9ecdf",.8); m.fin("m-gbu.svg")

m=M("kab","KAB-500S. Con fotos. Identidad: GRIS claro con punta de AGUJA, timones pequeños pegados al morro, cuerpo gordo con estrías y cola en flecha.")
m.aletas([(3.2,.74),(10.4,.90),(10.4,.985),(3,.975)],"#a3adb0"); m.aletas([(2.6,.14),(6.2,.245),(6.2,.265),(4.2,.275)],"#8f999d")
m.cuerpo([(0,.15),(.06,1.4),(.14,2.8),(.22,4.1),(.30,5),(.36,5.3),(.64,5.3),(.76,4.6),(.985,3.3)],"#b4bdc1",5.3); m.morro([(0,.1),(.06,1.35),(.10,2.05)],"#dfe3e2"); m.pieza([(1,.34),(1,.375),(-1,.375),(-1,.34)],"#b7372e"); m.raya(.10,.30,.42,.64,.76,r=4.6); m.pieza([(1.1,.47),(1.1,.53),(-1.1,.53),(-1.1,.47)],"#eef0ef"); m.largo(3,.38,.62,"#59636a",.5); m.largo(-3,.38,.62,"#eef1f1",.5); m.tobera(2.2); m.fin("m-kab.svg")

m=M("tow","BGM-71 TOW 2. Con fotos de tubo y de tiro; las alas abiertas, a ojo. Identidad: SONDA fina en la punta, cabeza verde oliva con anillo amarillo, cuatro alas a media panza, cuerpo claro y aletas en la cola.")
m.aletas([(3.7,.50),(10.4,.44),(11,.485),(3.7,.60)],"#8f999d",canto=False); m.aletas([(3.7,.86),(8.6,.90),(8.6,.945),(3.7,.93)],"#8f999d",canto=False)
m.cuerpo([(0,.5),(.02,.75),(.12,.75),(.125,1.6),(.17,2.9),(.21,3.7),(.985,3.7)],OL,3.7); m.banda(.27,.295,3.7,"#e0b92f"); m.banda(.40,.985,3.7,"#c3b48c"); m.banda(.62,.66,3.7,"#3b4246"); m.h.append("".join(f'<ellipse cx="{16+x}" cy="{m.Y(.64)}" rx=".7" ry=".9" fill="#14181a"/>' for x in (-1.9,1.9))); m.raya(.21,.40,.50,.78,.86,r=3.7); m.largo(0,.68,.76,"#2b3134",.9); m.tobera(2.8); m.fin("m-tow.svg")

m=M("m54","Torpedo Mk 54 (helicópteros, barcos y P-8 de EE. UU.). Con fotos. Identidad: nariz NEGRA chata con disco blanco, cuerpo pardo OLIVA, anillo amarillo y aro de aluminio; tubo de hélice en la cola.")
r=4.7; nz=[(0,r*.5)]+[(.08*i/6,r*(.5+.5*math.sin(math.pi/2*i/6))) for i in range(1,7)]
m.aletas([(2,.85),(6.8,.90),(6.8,.94),(2,.95)],"#59594a"); m.cuerpo(nz+[(.80,r),(.89,r*.68),(.94,r*.58)],"#7d7a62",r); m.morro(nz+[(.13,r)],NG); m.pieza([(2.2,.0),(1.9,.016),(-1.9,.016),(-2.2,.0)],"#e6e9e8"); m.banda(.13,.155,r,"#c3cacc"); m.banda(.235,.265,r,"#e0b92f"); m.banda(.46,.50,r,"#c3cacc"); m.banda(.66,.68,r,"#c3cacc")
m.cuerpo([(.925,3.8),(.935,4.3),(.985,3.8),(.995,3.6)],"#4b4c40",4.3); m.raya(.34,.58,.80,r=r); m.largo(1.8,.29,.43,"#e9ecdf",.7); m.pieza([(2.6,.99),(2.2,1.01),(-2.2,1.01),(-2.6,.99)],"#14181a"); m.fin("m-mk54.svg")

m=M("ap2","APR-2 (aviones y barcos rusos). Sin foto libre: a ojo, sobre la familia rusa. Identidad: gordo, verde grisáceo, nariz negra chata, anillo amarillo y aletas largas en la cola; va por cohete, sin hélice.")
r=4.7; nz=[(0,r*.55)]+[(.05*i/6,r*(.55+.45*math.sin(math.pi/2*i/6))) for i in range(1,7)]
m.aletas([(3,.76),(8.8,.87),(8.8,.965),(3,.985)],"#5d6b52"); m.cuerpo(nz+[(.78,r),(.985,r*.7)],"#74826a",r); m.morro(nz+[(.10,r)],NG); m.banda(.22,.245,r,"#e0b92f"); m.banda(.62,.64,r,"#b7372e"); m.raya(.14,.38,.52,.78,r=r); m.largo(0,.42,.5,"#e9ecdf",.9); m.tobera(2.7); m.fin("m-apr2.svg")

m=M("tom","BGM-109 Tomahawk Block IV. Con fotos. Identidad: tubo GRIS claro y liso de nariz redonda, dos alas RECTAS y finas abiertas a media panza, toma de aire debajo y cola pequeña.")
m.aletas([(3,.475),(14.4,.50),(14.4,.54),(3,.555)],"#a3adb0",canto=False); m.aletas([(2.4,.885),(8,.915),(8,.955),(2.2,.965)],"#a3adb0")
m.cuerpo([(0,.3),(.012,1.5),(.03,2.3),(.06,2.95),(.10,3.35),(.14,3.5),(.80,3.5),(.90,2.9),(.985,2.3)],"#bcc6ca",3.5); m.banda(.155,.17,3.5,"#59636a"); m.banda(.36,.37,3.5,"#59636a"); m.raya(.10,.27,.45,.60,.72,.82,r=3.5); m.pieza([(1.5,.60),(1.2,.69),(-1.2,.69),(-1.5,.60)],"#8f999d"); m.largo(1.2,.20,.33,"#2b3134",.8); m.vidrio(.13,.6); m.tobera(1.7); m.fin("m-tomahawk.svg")

m=M("har","Harpoon (RGM/AGM-84). Con fotos y perfil. Identidad: BLANCO con nariz color HUESO, tramo gris y raya azul, cuatro alas de TRAPECIO a media panza y cola en cruz.")
m.aletas([(3.4,.50),(9.4,.565),(9.4,.665),(8,.69),(3.4,.695)],"#d3d8d7"); m.aletas([(3,.885),(8.4,.915),(8.4,.965),(3,.985)],"#d3d8d7"); m.cuerpo(ojiva(.10,3.4,8)+[(.93,3.4),(.985,2.8)],"#eceeed",3.4); m.morro(ojiva(.10,3.35,8),"#c9bda0"); m.banda(.32,.385,3.4,"#7d868a"); m.banda(.435,.45,3.4,"#2f62a8"); m.raya(.10,.21,.46,.72,.86,r=3.4); m.largo(1,.14,.19,"#2b3134",.8); m.largo(1,.76,.83,"#2b3134",.8); m.tobera(2.2); m.fin("m-harpoon.svg")

m=M("jas","AGM-158 JASSM. Con fotos. Identidad: caja FACETADA gris claro con nariz de cincel, lomo plano, anillos azul y negro, alas finas en flecha y una sola deriva.")
m.aletas([(3.6,.40),(14.6,.63),(14.6,.665),(3.6,.52)],"#9aa4a8",canto=False); m.aletas([(3,.86),(7,.93),(7,.955),(3,.94)],"#9aa4a8",canto=False)
P=[(0,1.4),(.10,3.5),(.22,4.7),(.84,4.7),(.985,3.4)]; m.cuerpo(P,"#a9b3b7",4.7)
m.pieza([(.7,.03),(1.9,.13),(2.7,.23),(2.7,.84),(2,.965),(-2,.965),(-2.7,.84),(-2.7,.23),(-1.9,.13),(-.7,.03)],"#d7dcdd"); m.banda(.25,.265,4.7,"#2f62a8"); m.banda(.285,.30,4.7,"#2b3134"); m.raya(.22,.42,.60,.84,r=4.7); m.pieza([(.9,.36),(.9,.40),(-.9,.40),(-.9,.36)],"#8f999d"); m.pieza([(.9,.56),(.9,.60),(-.9,.60),(-.9,.56)],"#8f999d"); m.largo(0,.64,.74,"#3b4246",.8); m.pieza([(.45,.80),(.7,.98),(-.7,.98),(-.45,.80)],"#7d868a"); m.vidrio(.02,.7); m.fin("m-jassm.svg")

m=M("shu","9M114 Shturm (Mi-24). Las fotos enseñan el tubo; el misil desnudo, a ojo. Identidad: CORTO y verde oliva, dos timones junto a la nariz y cuatro alas de chapa curva en la cola.")
m.aletas([(3.4,.79),(8,.81),(10,.88),(9,.955),(3.4,.965)],"#8f999d"); m.aletas([(2.6,.13),(7.2,.165),(7.2,.20),(3,.21)],"#8f999d",canto=False); m.cuerpo([(0,.7),(.03,1.8),(.08,2.7),(.14,3.3),(.19,3.6),(.985,3.6)],"#717c52",3.6); m.morro([(0,.65),(.03,1.75),(.08,2.65),(.11,2.95)],"#c3cacc"); m.banda(.30,.32,3.6,"#e0b92f"); m.banda(.66,.70,3.6,"#3b4246"); m.raya(.19,.44,.58,.80,r=3.6); m.largo(.9,.36,.43,"#e9ecdf",.7); m.tobera(2.7); m.fin("m-shturm.svg")

m=M("ata","9M120 Ataka (Mi-28, Ka-52). Las fotos enseñan el tubo; el misil desnudo, a ojo. Identidad: como el Shturm pero más LARGO y fino, con SONDA en la punta y dos tramos de color.")
m.aletas([(2.8,.83),(7,.845),(9,.90),(8,.965),(2.8,.97)],"#8f999d"); m.aletas([(2.4,.20),(6.4,.23),(6.4,.26),(2.6,.27)],"#8f999d",canto=False); m.cuerpo([(0,.45),(.015,.7),(.10,.7),(.105,1.4),(.15,2.3),(.20,2.9),(.985,2.9)],"#66715c",2.9); m.banda(.31,.33,2.9,"#e0b92f"); m.banda(.40,.60,2.9,"#a9a48c"); m.banda(.72,.75,2.9,"#3b4246"); m.raya(.20,.40,.60,.82,r=2.9); m.largo(.8,.45,.55,"#2b3134",.7); m.tobera(2.2); m.fin("m-ataka.svg")
