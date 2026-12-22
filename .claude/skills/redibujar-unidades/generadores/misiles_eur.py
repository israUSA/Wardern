# Misiles, bombas y torpedo de la rama europea. Lienzo 32x64, morro al norte. El juego los pinta todos del
# mismo largo (16-36 px), así que aquí cada uno llena el lienzo: a lo largo, proporción real sacada de las
# fotos (t = 0 punta, 1 cola); el grueso va exagerado, los finos más, para que no se queden en un hilo.
def mezcla(c,q,o):
    a=[int(c[i:i+2],16) for i in (1,3,5)]; return "#"+"".join(f"{round(v+(o-v)*q):02x}" for v in a)
cl=lambda c,q:mezcla(c,q,255); os_=lambda c,q:mezcla(c,q,0)
class M:
    def __init__(s,id,nota,ink="#262c30"): s.id=id; s.nota=nota; s.ink=ink; s.g={}; s.h=[]; s.sil=[]
    Y=staticmethod(lambda t:round(2+t*60,2))
    def d(s,P,q=1): return "M"+" L".join(f"{round(16+q*x,2)} {s.Y(t)}" for x,t in P)+" Z"
    def tubo(s,c,w):   # degradado de cilindro, uno por color y ancho
        k=(c,w)
        if k not in s.g: s.g[k]=f"{s.id}-{len(s.g)}"
        return f"url(#{s.g[k]})"
    def cuerpo(s,P,c,w=None):   # P=[(t, media anchura)] de punta a cola, con las puntas redondeadas
        w=w or max(r for _,r in P); R=[(r,t) for t,r in P]; d=s.d(R+[(-x,t) for x,t in R[::-1]]); s.sil.append(d)
        s.h.append(f'<path fill="{s.tubo(c,w)}" stroke="{s.ink}" stroke-width=".55" stroke-linejoin="round" d="{d}"/>')
    def banda(s,a,b,r,c,r2=None): s.h.append(f'<path fill="{s.tubo(c,r)}" d="{s.d([(r,a),(r2 or r,b),(-(r2 or r),b),(-r,a)])}"/>')
    def aletas(s,P,c,filo=None,canto=True):   # par de aletas (x, t) de estribor; la de babor recibe la luz. `canto`: la de arriba, vista de filo
        for q,k in ((-1,cl(c,.22)),(1,os_(c,.2))): d=s.d(P,q); s.sil.append(d); s.h.append(f'<path fill="{k}" stroke="{s.ink}" stroke-width=".55" stroke-linejoin="round" d="{d}"/>')
        if canto: s.canto=getattr(s,"canto_",[])+[(min(t for _,t in P),max(t for _,t in P),c)]; s.canto_=s.canto
    def filos(s):
        for a,b,c in getattr(s,"canto_",[]): s.h.append(f'<path fill="{cl(c,.35)}" stroke="{s.ink}" stroke-width=".3" d="{s.d([(.1,a),(.5,a+(b-a)*.3),(.5,b),(-.5,b),(-.5,a+(b-a)*.3),(-.1,a)])}"/>')
    def raya(s,*ts,r,c=None,w=.35,o=.7): s.h.append(f'<path fill="none" stroke="{c or s.ink}" stroke-width="{w}" stroke-opacity="{o}" d="'+" ".join(f"M{16-r} {s.Y(t)}H{16+r}" for t in ts)+'"/>')
    def largo(s,x,a,b,c,w=.5,o=.8): s.h.append(f'<path stroke="{c}" stroke-width="{w}" stroke-opacity="{o}" d="M{16+x} {s.Y(a)}V{s.Y(b)}"/>')
    def pieza(s,P,c,q=1): s.h.append(f'<path fill="{c}" stroke="{s.ink}" stroke-width=".3" stroke-linejoin="round" d="{s.d(P,q)}"/>')
    def vidrio(s,t,r): s.h.append(f'<ellipse cx="16" cy="{s.Y(t)}" rx="{r}" ry="{r*.8:.2f}" fill="#22323c"/><ellipse cx="{16-r*.35:.2f}" cy="{s.Y(t)-r*.25:.2f}" rx="{r*.35:.2f}" ry="{r*.25:.2f}" fill="#a9cfe0"/>')
    def tobera(s,r): s.h.append(f'<path fill="#1b1e20" stroke="{s.ink}" stroke-width=".3" d="{s.d([(r,.985),(r*.8,1.02),(-r*.8,1.02),(-r,.985)])}"/>')
    def fin(s,archivo):
        s.filos(); st=lambda c:((0,cl(c,.12)),(.28,cl(c,.5)),(.62,c),(1,os_(c,.38)))
        defs="".join(lg(i,st(c),16-w,0,16+w,0,' gradientUnits="userSpaceOnUse"') for (c,w),i in s.g.items())
        guarda(archivo,f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 64" width="100%" height="100%">\n<!-- {s.nota} -->\n<defs>{defs}</defs>\n'+"\n".join(s.h)+"\n</svg>\n")
ojiva=lambda L,r,n=6:[(L*i/n,r*math.sin(math.pi/2*(i/n))**.75) for i in range(n+1)]   # punta afilada
romo=lambda L,r,n=6:[(L*i/n,r*math.sqrt(1-(1-i/n)**2)) for i in range(n+1)]            # punta redonda
BL,GR="#dfe3e2","#a9b1b4"

# ---------- Aire-aire ----------
m=M("mg2","R.550 Magic 2 (Mirage 2000C). Con fotos. Identidad: DOBLE par de aletas en el morro, dos bandas naranjas y cola ancha.")
m.aletas([(2.4,.80),(8.6,.87),(8.6,.97),(2.4,.97)],BL); m.aletas([(2.4,.135),(6.6,.165),(6.6,.195),(2.4,.205)],"#c9cfcf"); m.aletas([(2.2,.075),(4.8,.098),(4.8,.112),(2.2,.115)],"#c9cfcf",canto=False)
m.cuerpo(romo(.05,2.3)+[(.12,2.6),(.985,2.6)],BL); m.vidrio(.022,1.6); m.banda(.30,.345,2.6,"#e8752a"); m.banda(.42,.455,2.6,"#e8752a"); m.raya(.12,.22,.52,.78,r=2.6); m.tobera(2); m.fin("m-magic2.svg")

m=M("s53","Super 530D (Mirage 2000C). Con fotos y plano. Identidad: grueso, ALAS LARGUÍSIMAS y estrechas a media panza, cola pequeña y morro gris.")
m.aletas([(3.4,.40),(5.2,.47),(6.6,.50),(6.6,.83),(5.9,.86),(3.4,.86)],BL); m.aletas([(3.4,.89),(8,.925),(8,.98),(3.4,.985)],"#c9cfcf")
m.cuerpo(ojiva(.17,3.4)+[(.99,3.4)],BL); m.h.append(f'<path fill="{m.tubo("#8d979b",3.4)}" d="{m.d([(r,t) for t,r in ojiva(.17,3.4)]+[(-r,t) for t,r in ojiva(.17,3.4)[::-1]])}"/>'); m.raya(.17,.25,.38,.87,r=3.4); m.largo(1.6,.2,.36,"#7d878b",.5); m.tobera(2.6); m.fin("m-super530.svg")

m=M("mic","MICA (Rafale M). Con fotos y perfil. Identidad: gris metal, COLLAR NEGRO tras la punta, anillos de color y alas largas y estrechas.")
m.aletas([(2.5,.42),(4.3,.455),(5.4,.47),(5.4,.83),(2.5,.85)],GR); m.aletas([(2.5,.865),(7.6,.885),(7.6,.945),(2.5,.955)],"#939c9f")
m.cuerpo(ojiva(.17,2.6)+[(.95,2.6),(.985,2.3)],"#b4bbbd"); m.banda(.175,.262,2.65,"#2b2f31"); m.banda(.315,.324,2.6,"#c9a23a"); m.banda(.335,.344,2.6,"#7c3b36"); m.raya(.4,.62,.86,.95,r=2.6); m.tobera(2); m.fin("m-mica.svg")

m=M("met","Meteor (Gripen E, Tempest). Con fotos y perfil. Identidad: punta NEGRA, sin alas, y dos TOMAS DE AIRE a los lados que llegan hasta la cola.")
m.aletas([(4.6,.86),(9.2,.905),(9.2,.985),(4.6,.99)],GR)
for q in (1,-1): m.pieza([(2.2,.50),(3.2,.515),(5,.555),(5,.985),(2.2,.985)],cl(BL,.2) if q<0 else os_(BL,.16),q); m.pieza([(2.6,.505),(3.2,.515),(5,.555),(5,.578),(2.6,.54)],"#1d2123",q)
m.cuerpo(ojiva(.16,2.7)+[(.985,2.7)],BL); m.h.append(f'<path fill="{m.tubo("#2c3a37",2.7)}" d="{m.d([(r,t) for t,r in ojiva(.15,2.65)]+[(-r,t) for t,r in ojiva(.15,2.65)[::-1]])}"/>'); m.banda(.27,.285,2.7,"#343a3c"); m.banda(.345,.36,2.7,"#343a3c"); m.raya(.19,.47,.7,r=2.7); m.tobera(2.2); m.fin("m-meteor.svg")

m=M("iri","IRIS-T (Gripen E, Tempest). Con fotos y perfil. Identidad: ojo de cristal, bandas azul oscuro y alas largas que casi tocan la cola.")
m.aletas([(2.5,.45),(6.4,.51),(6.4,.79),(2.5,.80)],BL); m.aletas([(2.5,.87),(7.8,.90),(7.8,.965),(2.5,.975)],"#c3cacc")
m.cuerpo(romo(.055,2.2)+[(.09,2.6),(.985,2.6)],"#e6e9e8"); m.vidrio(.026,1.7); m.banda(.062,.085,2.45,"#2b2f31"); m.banda(.34,.375,2.6,"#3b4c66"); m.banda(.83,.85,2.6,"#3b4c66"); m.raya(.2,.6,r=2.6); m.largo(.9,.42,.57,"#33425a",.8); m.tobera(2); m.fin("m-irist.svg")

m=M("mis","Mistral (Tigre). Con fotos. Identidad: punta en PIRÁMIDE afilada, mitad delantera blanca, banda amarilla y mitad trasera verde oscura.")
m.aletas([(2.8,.20),(6,.235),(6,.265),(2.8,.27)],"#cfd4d2"); m.aletas([(2.8,.90),(6.6,.94),(6.6,.985),(2.8,.985)],"#4b5348")
m.cuerpo([(0,.1),(.12,1.9),(.125,2.6),(.17,2.9),(.985,2.9)],BL); m.pieza([(0,0),(1.9,.12),(-1.9,.12)],"#9ba4a6"); m.largo(0,.01,.12,"#e8ecec",.4); m.banda(.44,.49,2.9,"#e2bd2c"); m.banda(.49,.985,2.9,"#59624f"); m.banda(.30,.315,2.9,"#b23a30"); m.raya(.17,.39,.8,.86,r=2.9); m.tobera(2.2); m.fin("m-mistral.svg")

m=M("ast","Aster (Type 45, FREMM y FDI, cuando se defienden). Con fotos. Identidad: DOS PISOS, un dardo fino con alas largas sobre un cohete más ancho con aletas grandes.")
m.aletas([(3.4,.70),(8.6,.84),(8.6,.985),(3.4,.985)],BL); m.cuerpo([(.50,2.2),(.55,3.5),(.985,3.5)],"#d6dbda",3.5)
m.aletas([(2,.23),(5,.255),(5,.40),(2,.415)],BL); m.aletas([(2,.45),(5.6,.462),(5.6,.492),(2,.5)],"#c3cacc",canto=False)
m.cuerpo(ojiva(.14,2.1)+[(.5,2.1),(.515,2.3)],BL); m.banda(.145,.16,2.1,"#6c777b"); m.raya(.21,.43,r=2.1); m.raya(.58,.68,r=3.5); m.tobera(2.8); m.fin("m-aster.svg")

# ---------- Bombas ----------
V="#56603f"
m=M("bom","Bomba británica de 1.000 libras (Vulcan). Color y banda, a ojo. Identidad: huevo VERDE BRONCE con espoleta, banda amarilla y cola cónica con aletas cortas; sin guía ni motor.")
m.aletas([(2.6,.72),(8.2,.83),(8.2,.985),(2,.985)],"#4a5338"); m.cuerpo([(0,1.1),(.03,1.3),(.035,2.4),(.08,4.6),(.15,6.2),(.24,6.9),(.52,6.9),(.62,6.3),(.75,4.6),(.985,2.2)],V,6.9)
m.banda(.20,.235,6.75,"#e0b92f"); m.pieza([(1.1,0),(1.3,.03),(-1.3,.03),(-1.1,0)],"#b9a46a"); m.raya(.62,r=6.2,w=.5); m.raya(.34,.44,r=2,c="#c9cfae",w=.7); m.fin("m-bomba.svg")

m=M("pav","Paveway II (Mirage 2000C y Tornado GR4). Con foto en planta. Identidad: CABECITA CON ANILLO en la punta, aletas de mando delante, collar pardo y alas grandes abiertas en la cola.")
m.aletas([(4,.80),(13.2,.90),(13.2,.965),(10.8,.985),(3.4,.985)],"#5d6845"); m.aletas([(2.2,.17),(6.6,.215),(6.6,.275),(2.6,.285)],"#5d6845")
m.cuerpo([(.06,1.2),(.10,1.8),(.29,2.4),(.33,3.6),(.42,4.9),(.70,4.9),(.82,3.9),(.985,3.4)],"#66714a",4.9); m.banda(.29,.335,2.5,"#b48f5a",3.7); m.pieza([(.7,.0),(.9,.07),(-.9,.07),(-.7,.0)],"#23282a"); m.pieza([(2,.026),(2.1,.05),(-2.1,.05),(-2,.026)],"#3d4447"); m.raya(.16,r=2); m.raya(.5,.62,r=4.9); m.raya(.82,r=3.9); m.fin("m-paveway.svg")

m=M("ham","AASM Hammer (Rafale, Gripen E, Tempest). Con fotos. Identidad: kit gris delante, con cuatro aletas, y otro detrás, con alas y cohete; en medio, la bomba verde oscura.")
m.aletas([(3.6,.66),(10.4,.75),(10.4,.86),(3.6,.875)],"#87907f"); m.aletas([(1.9,.11),(6.2,.165),(6.2,.205),(2.8,.215)],"#87907f")
m.cuerpo(ojiva(.12,2.2)+[(.23,3),(.30,4.1),(.60,4.1),(.66,3.7),(.985,3.7)],"#454c3b",4.1); m.h.append(f'<path fill="{m.tubo("#7d8675",3)}" d="{m.d([(r,t) for t,r in ojiva(.12,2.15)]+[(2.95,.23),(-2.95,.23)]+[(-r,t) for t,r in ojiva(.12,2.15)[::-1]])}"/>'); m.banda(.64,.985,3.7,"#7d8675"); m.banda(.34,.36,4.1,"#d8b431"); m.raya(.23,r=2.9); m.raya(.64,.9,r=3.7); m.tobera(2.4); m.fin("m-hammer.svg")

# ---------- Contra tierra ----------
m=M("bri","Brimstone (Tornado GR4, Eurodrone). Con fotos y perfil. Identidad: tubo NEGRO con ojo de cristal, aletitas delante y cola larga; rótulo blanco.","#0b0d0e")
m.aletas([(3.6,.69),(8,.75),(8,.93),(3.6,.945)],"#3a4043"); m.aletas([(3.6,.25),(6.6,.275),(6.6,.325),(3.6,.33)],"#3a4043")
m.cuerpo(romo(.07,3.4)+[(.09,3.7),(.985,3.7)],"#2f3437"); m.vidrio(.035,2.3); m.banda(.115,.13,3.7,"#b9c0c2"); m.largo(0,.40,.62,"#eef1f1",1.1); m.raya(.36,.67,r=3.7,c="#7e888c"); m.tobera(2.8); m.fin("m-brimstone.svg")

m=M("ala","ALARM (Tornado, antirradar). Con fotos y perfil. Identidad: dardo BLANCO y largo, raya azul y dos pares de aletas muy atrás, el delantero mayor.")
m.aletas([(2.7,.56),(8.4,.645),(8.4,.685),(2.7,.70)],"#cdd3d3"); m.aletas([(2.7,.765),(6.6,.80),(6.6,.835),(2.7,.84)],"#cdd3d3")
m.cuerpo([(0,.15),(.05,1.9),(.055,2.4),(.08,2.8),(.985,2.8)],"#e6e9e8"); m.pieza([(0,0),(1.8,.05),(-1.8,.05)],"#8f999d"); m.banda(.325,.338,2.8,"#2f4fa3"); m.largo(.9,.15,.2,"#2b2f31",.9); m.banda(.955,.985,2.8,"#23272a"); m.raya(.1,.28,.5,.72,.88,r=2.8); m.tobera(2.2); m.fin("m-alarm.svg")

m=M("hot","HOT 3 (Bo 105). Con fotos y plano. Identidad: CABEZA GORDA morada casi negra con anillo azul, cuerpo gris fino y cuatro alas en flecha cerca de la cola.")
m.aletas([(3,.60),(4.4,.66),(10,.70),(10,.80),(4.2,.83),(3,.83)],GR)
m.cuerpo([(0,.7),(.03,1.7),(.09,3.4),(.16,4.7),(.23,4.9),(.30,3.9),(.34,3.3),(.86,3.3),(.88,4.2),(.985,4.2)],"#c3c9cc",4.9)
P=[(0,.65),(.03,1.65),(.09,3.35),(.16,4.65),(.23,4.85),(.29,4)]; m.h.append(f'<path fill="{m.tubo("#3b3348",4.9)}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>'); m.banda(.165,.185,4.65,"#4f9fe0"); m.raya(.36,.58,r=3.3); m.banda(.88,.90,4.2,"#59636a"); m.tobera(3); m.fin("m-hot.svg")

m=M("spk","Spike ER (Tigre). Con fotos. Identidad: morro NEGRO redondo y alas negras RECTAS como tablillas, en cruz a media panza y en la cola.")
m.aletas([(3.2,.52),(12.4,.52),(12.4,.575),(3.2,.575)],"#30363a"); m.aletas([(3.2,.87),(9,.87),(9,.92),(3.2,.92)],"#30363a")
m.cuerpo(romo(.07,3.2)+[(.985,3.3)],"#a3abad",3.3); P=romo(.07,3.15)+[(.12,3.25)]; m.h.append(f'<path fill="{m.tubo("#23282b",3.3)}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>'); m.vidrio(.035,1.6); m.largo(.9,.2,.36,"#2b3134",.9); m.raya(.42,.68,.8,r=3.3); m.banda(.95,.985,3.3,"#2b3033"); m.tobera(2.4); m.fin("m-spike.svg")

m=M("mu9","Torpedo MU90 (helicópteros y aviones antisubmarinos). Con fotos y perfil. Identidad: nariz NEGRA roma, cuerpo gris verdoso con banda AMARILLA y ROJA, y cola que se cierra con timones.")
m.aletas([(2.6,.90),(5.8,.925),(5.8,.975),(1.8,.985)],"#4c5456"); m.cuerpo(romo(.07,4.4)+[(.10,4.8),(.80,4.8),(.88,3.6),(.96,1.9),(.985,1.6)],"#8b9489",4.8)
P=romo(.07,4.3)+[(.095,4.65)]; m.h.append(f'<path fill="{m.tubo("#1c2022",4.8)}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>'); m.banda(.24,.27,4.8,"#d9b52c"); m.banda(.60,.625,4.8,"#c2382f"); m.raya(.16,.36,.46,.74,.8,r=4.8); m.pieza([(3,.985),(3,1.005),(-3,1.005),(-3,.985)],"#2b3032"); m.fin("m-mu90.svg")

# ---------- Contra barcos ----------
m=M("am3","AM39 Exocet (Rafale M). Con perfil a escala. Identidad: BLANCO entero, punta en ojiva, alas delta grandes hacia atrás y aletas pequeñas en la cola.")
m.aletas([(3.7,.54),(10,.66),(10,.72),(3.7,.79)],BL); m.aletas([(3.7,.92),(6.8,.955),(6.8,.985),(3.7,.985)],"#c9cfcf")
m.cuerpo(ojiva(.19,3.7)+[(.985,3.7)],"#e6e9e8"); m.raya(.19,.30,.52,.84,r=3.7); m.largo(1.7,.22,.5,"#8d979b",.5); m.largo(-1.2,.32,.42,"#2b3134",.8); m.tobera(2.6); m.fin("m-am39.svg")

m=M("exo","MM40 Exocet Block 3 (barcos). Con fotos. Identidad: punta gris y BANDA NEGRA ancha, tomas de aire a los lados y acelerador oscuro en la cola.")
m.aletas([(3.6,.83),(8.4,.89),(8.4,.975),(3.6,.98)],"#757f83"); m.aletas([(3.6,.45),(9.8,.55),(9.8,.60),(3.6,.66)],BL); m.aletas([(3.6,.72),(6.4,.75),(6.4,.775),(3.6,.78)],"#c9cfcf",canto=False)
for q in (1,-1): m.pieza([(3.4,.36),(4.9,.385),(4.9,.62),(3.4,.64)],cl(BL,.1) if q<0 else os_(BL,.2),q); m.pieza([(3.5,.363),(4.9,.385),(4.9,.395),(3.5,.378)],"#1d2123",q)
m.cuerpo(ojiva(.17,3.6)+[(.985,3.6)],"#e6e9e8"); P=ojiva(.17,3.55); m.h.append(f'<path fill="{m.tubo("#a3abad",3.6)}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>'); m.banda(.17,.245,3.62,"#23282b"); m.banda(.30,.312,3.6,"#2f4fa3"); m.banda(.324,.336,3.6,"#c2382f"); m.banda(.80,.985,3.62,"#4b5458"); m.raya(.70,.80,r=3.6,w=.5); m.tobera(2.8); m.fin("m-exocet.svg")

m=M("rbs","RBS 15 (Gripen E). Con fotos y perfil a escala. Identidad: GRUESO, nariz NEGRA, aletas de mando justo detrás y alas enormes casi en la cola.")
m.aletas([(4.6,.69),(12,.77),(12,.87),(4.6,.88)],"#cfd3d3"); m.aletas([(4.2,.15),(7.8,.215),(7.8,.275),(4.6,.28)],"#cfd3d3")
m.cuerpo(ojiva(.17,4.3)+[(.30,4.6),(.82,4.6),(.985,3.7)],"#d9dcdc",4.6); P=ojiva(.17,4.25)[:6]; m.h.append(f'<path fill="{m.tubo("#1f2325",4.6)}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>'); m.raya(.30,.45,.66,.9,r=4.4); m.largo(0,.36,.56,"#2b3134",1.1); m.tobera(2.9); m.fin("m-rbs15.svg")

# ---------- De crucero (mismo id que el occidental, dibujo propio: ver `proyectilDe` en sprites.js) ----------
m=M("mdc","MdCN (FREMM). Con las láminas del misil; las alas abiertas, a ojo. Identidad: tubo GRIS OSCURO largo con la punta más clara, alas rectas y finas a media panza y timones cortos.")
m.aletas([(3.6,.50),(14,.555),(14,.595),(3.6,.575)],"#737a80",canto=False); m.aletas([(3.4,.85),(7.8,.90),(7.8,.95),(3.2,.955)],"#737a80")
m.cuerpo(ojiva(.13,3.4)+[(.20,3.7),(.90,3.7),(.985,2.9)],"#777e85",3.7); P=ojiva(.13,3.35)[:5]; m.h.append(f'<path fill="{m.tubo("#a8aeb3",3.4)}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>'); m.raya(.13,.30,.68,.84,r=3.6); m.largo(0,.24,.44,"#c9ced2",.8); m.tobera(2.4); m.fin("m-mdcn.svg")

m=M("sto","Storm Shadow (Tornado GR4, bombardero T3). Con fotos y lámina; las alas abiertas, a ojo. Identidad: cuerpo CUADRADO azul grisáceo con punta afilada, raya amarilla, alas anchas y dos derivas atrás.")
m.aletas([(5,.40),(14.6,.545),(14.6,.60),(5,.555)],"#8494a8",canto=False); m.aletas([(4.6,.84),(9.8,.92),(9.8,.975),(4,.975)],"#7888a0",canto=False)
m.cuerpo([(0,.15),(.05,1.6),(.12,3.4),(.17,4.5),(.22,5),(.80,5),(.985,4)],"#8e9fb3",5); m.pieza([(0,0),(1.5,.048),(-1.5,.048)],"#2b3036"); m.banda(.205,.222,4.9,"#e2c02f"); m.raya(.17,.36,.66,.82,r=4.6)
for q in (1,-1): m.pieza([(2.6,.84),(3.4,.86),(3.4,.965),(2.6,.965)],"#b3c0cf" if q<0 else "#5f6e82",q)
m.largo(3.2,.26,.8,"#5f6e82",.5); m.largo(-3.2,.26,.8,"#c3cedb",.5); m.tobera(2.6); m.fin("m-stormshadow.svg")

m=M("asr","Cohete de ASTROS II (ASTROS 2020). Con fotos de tiro; el detalle, a ojo. Identidad: tubo OSCURO y liso, punta clara, banda amarilla y aletas pequeñas solo en la cola.")
m.aletas([(2.9,.87),(6.8,.92),(6.8,.985),(2.9,.985)],"#4a5046"); m.cuerpo(ojiva(.22,2.8)+[(.985,2.9)],"#4a5046",2.9); P=ojiva(.22,2.75)[:4]; m.h.append(f'<path fill="{m.tubo("#a9ab98",2.8)}" d="{m.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>')
m.banda(.25,.275,2.85,"#d8b431"); m.raya(.40,.62,.85,r=2.9,c="#8d9484"); m.tobera(2.3); m.fin("m-astros.svg")
