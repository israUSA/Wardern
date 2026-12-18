GR=(("#dbe1e4","#bcc5ca"),("#a3aeb4","#bec7cc"),("#b2bcc1","#f4f6f7","#b4bec3","#6f7a80")); INK="#2c353a"
def helice(d,y,r,palas="#2a2f32"):  # disco visto de canto
    return (f'<ellipse cx="128" cy="{d.Y(y)}" rx="{round(r*d.k,1)}" ry="3.4" fill="#e9eef0" fill-opacity=".35" stroke="{palas}" stroke-opacity=".35" stroke-width=".6"/>'
            f'<path fill="{palas}" d="M{d.X(-r)} {d.Y(y)} Q128 {d.Y(y)-3.4} {d.X(r)} {d.Y(y)} Q128 {d.Y(y)+3.4} {d.X(-r)} {d.Y(y)} Z"/>')
def ala(y0,y1,t0,t1,h): return [(0,y0),(h*.97,t0),(h,t0+(t1-t0)*.3),(h*.985,t1),(0,y1)]
def base(d,W,T,F,ink,antes="",entre=""):
    sil=" ".join([d.two(W),d.two(T),d.curve(F)])
    return sil,antes+par(d,T,ink,f' stroke="{ink}" stroke-opacity=".6" stroke-width=".7"')+par(d,W,ink)+entre+f'<path fill="url(#{d.p}-f)" stroke="{ink}" stroke-opacity=".65" stroke-width=".8" d="{d.curve(F)}"/>'
def bomba(d,c,a,b,w,col="#6f7750"):
    f=lambda s:(f'<path fill="{col}" stroke="#23291c" stroke-width=".7" d="{d.P([(s*c,a),(s*c+w,a+(b-a)*.2),(s*c+w,b-(b-a)*.1),(s*c,b),(s*c-w,b-(b-a)*.1),(s*c-w,a+(b-a)*.2)])}"/>'
      f'<path fill="{col}" stroke="#23291c" stroke-width=".6" d="{d.P([(s*c-w*2,b-(b-a)*.14),(s*c+w*2,b-(b-a)*.14),(s*c+w*2,b),(s*c-w*2,b)])}"/>')
    return f(1)+f(-1)
def pone(d,n,nota,col,sil,c,fw,ink=INK): guarda(n,hoja(d,nota,ink,*col,fw,sil,c))

# ---------- RQ-2 Pioneer ----------
d=D(44,32,"rq2")
W=ala(1.2,1.82,1.22,1.8,2.6); T=[(0,3.75),(.95,3.75),(.95,4.18),(0,4.18)]
F=[(0,0),(.17,.06),(.27,.28),(.29,.7),(.29,1.9),(.24,2.3),(0,2.42)]
bo=[(.68,1.5),(.78,1.5),(.765,4.05),(.695,4.05)]
sil,c=base(d,W,T,F,INK,helice(d,2.5,.38),)
sil+=" "+d.two(bo)
c=f'<path fill="#8d989e" stroke="{INK}" stroke-width=".8" d="{d.two(bo)}"/>'+c
c+=(f'<path fill="#e6ebed" stroke="{INK}" stroke-width=".8" d="{d.two([(.73,3.55),(.775,3.8),(.775,4.2),(.73,4.28),(.685,4.2),(.685,3.8)])}"/>'
 +lineas("#4b565c",d.l2([(.85,1.64),(2.5,1.64)],[(1.7,1.64),(1.7,1.8)],[(.29,.6),(0,.6)],[(.29,1.1),(0,1.1)])+" "+d.L((-.66,4.04),(.66,4.04)),".6",".9")
 +lineas("#fff",d.l2([(.35,1.24),(2.5,1.26)]),".7","1.2")
 +f'<ellipse cx="128" cy="{d.Y(.36)}" rx="5" ry="5" fill="#1d262b"/><circle cx="126.6" cy="{d.Y(.33)}" r="1.5" fill="#9cc3d4"/>'
 +f'<rect x="{d.X(-.13)}" y="{d.Y(1.95)}" width="{.26*44}" height="{.26*44}" rx="2" fill="#3a444a"/>')
pone(d,"v-occ-1-drone.svg","""RQ-2 Pioneer (T1 occidental). Planta a escala: 44 px/m, envergadura 5,2 m, morro al norte.
     Identidad: fuselaje corto de cajón; DOS largueros que llevan la cola; hélice empujando
     entre ellos; ala recta de cuerda constante. Es pequeño y cuadrado, no un planeador.""",GR,sil,c,.29)

# ---------- MQ-1 / MQ-9 / Orion: misma familia, distinta planta ----------
def male(n,p,k,top,W,T,F,fw,col,ink,nota,armas,cupula,prop,lin,extra=""):
    d=D(k,top,p); sil,c=base(d,W,T,F,ink,armas(d)+helice(d,*prop))
    r,cy,ry=cupula
    c+=(lineas("#4b565c",lin(d),".55",".8")+lineas("#fff",d.l2([(F[3][0]+.1,W[0][1]+.12),(W[1][0],W[1][1]+.08)]),".75","1.1")
      +f'<ellipse cx="128" cy="{d.Y(cy)}" rx="{round(r*k,1)}" ry="{round(ry*k,1)}" fill="#fff" fill-opacity=".5"/>'
      +f'<ellipse cx="128" cy="{d.Y(F[1][1]+.12)}" rx="2.6" ry="2" fill="#1d262b"/>'+(extra(d) if extra else ""))
    pone(d,n,nota,col,sil,c,fw,ink)
male("v-occ-2-drone.svg","mq1",15.8,62,ala(3.2,4.6,3.6,4.3,7.4),[(0,6.35),(2.1,7.0),(2.15,7.2),(2.05,7.6),(0,7.35)],
 [(0,0),(.34,.2),(.56,.75),(.58,1.6),(.44,2.7),(.4,4.6),(.34,6.6),(.2,7.5),(0,7.7)],.56,GR,INK,
 """RQ-1 Predator (T2 occidental). Planta a escala: 15,8 px/m, envergadura 14,8 m, morro al norte.
     Identidad: morro bulboso (dentro va la antena de satélite) y cuerpo fino como un
     renacuajo; alas larguísimas y estrechas; cola en V invertida; hélice empujando
     atrás. Desarmado: es el de solo mirar.""",
 lambda d:"",(.38,1.15,.6),(7.95,.95),
 lambda d:d.l2([(.5,4.28),(7.1,4.12)],[(2.3,3.5),(2.3,4.5)],[(4.6,4.2),(4.6,4.45)],[(.4,3.0),(0,3.0)],[(.36,5.6),(0,5.6)],[(.2,7.1),(2.0,7.4)]))
male("v-occ-3-drone.svg","mq9",11.7,57,ala(4.7,6.95,5.4,6.4,10.1),[(0,8.5),(3.5,9.6),(3.6,9.85),(3.4,10.5),(0,10.1)],
 [(0,0),(.45,.3),(.78,1.1),(.84,2.2),(.72,3.8),(.64,6.5),(.54,9),(.34,10.2),(0,10.5)],.8,
 (("#ccd4d8","#a9b4ba"),("#8e9aa1","#acb6bc"),("#9ba7ad","#e6ebed","#9eaab0","#59646b")),INK,
 """MQ-9 Reaper (T3 occidental). Planta a escala: 11,7 px/m, envergadura 20 m, morro al norte.
     Identidad frente al Predator: mucho más grande y robusto, gris más oscuro; ala ancha en
     el encastre; cola en V hacia arriba; y cuatro Hellfire colgados del ala.""",
 lambda d:bomba(d,2.9,3.5,7.4,.15,"#4c5238")+bomba(d,3.9,3.7,7.4,.15,"#4c5238"),(.55,1.6,.85),(10.85,1.5),
 lambda d:d.l2([(.75,6.5),(9.7,6.15)],[(2.1,5.2),(2.1,6.8)],[(4.1,5.3),(4.1,6.6)],[(6.6,6.3),(6.6,6.6)],[(.72,4.2),(0,4.2)],[(.6,7.8),(0,7.8)],[(.5,9.8),(3.3,10.15)]))
OR=(("#e2e6e3","#c3cac6"),("#a9b2ad","#c4cbc7"),("#b8c0bb","#f7f9f7","#bac2bd","#757f79"))
male("v-ori-3-drone.svg","orion",14.4,66,ala(3.0,4.55,3.25,4.2,8.15),[(0,6.0),(2.6,6.7),(2.7,6.95),(2.6,7.5),(0,7.15)],
 [(0,0),(.26,.15),(.44,.6),(.5,1.5),(.5,3),(.46,5),(.38,6.6),(.22,7.3),(0,7.5)],.5,OR,"#2e3631",
 """Orion (T3 oriental). Planta a escala: 14,4 px/m, envergadura 16,3 m, morro al norte.
     Identidad frente al Predator: fuselaje de tubo SIN morro bulboso; ala más recta y de
     cuerda más ancha; cola en V grande; bombas guiadas KAB-20 y estrellas rojas.""",
 lambda d:bomba(d,1.9,2.4,4.95,.14,"#8d958a")+bomba(d,3.0,2.6,4.85,.11,"#8d958a"),(.28,1.1,.5),(7.75,1.0),
 lambda d:d.l2([(.55,4.2),(7.8,3.98)],[(3.9,3.3),(3.9,4.4)],[(.5,2.6),(0,2.6)],[(.45,5.4),(0,5.4)],[(.3,6.85),(2.5,7.25)]),
 lambda d:estrella(d.X(-5.6),d.Y(3.75),6.6)+estrella(d.X(5.6),d.Y(3.75),6.6))

# ---------- Pchela-1T ----------
d=D(70,32,"pch"); ink="#2c3226"
VE=(("#b3bea2","#8f997e"),("#7f8a6e","#98a387"),("#939e82","#d3dac6","#97a286","#59624b"))
W=ala(1.15,1.6,1.15,1.6,1.62); F=[(0,0),(.11,.06),(.18,.25),(.2,.6),(.2,1.8),(.15,2.15),(0,2.3)]
duct=d.sim([(.43,2.2),(.43,2.68)]); T=[(0,1.95),(.4,2.3),(.4,2.42),(0,2.25)]
sil,c=base(d,W,T,F,ink)
sil+=" "+duct
c=(f'<path fill="#14180f" d="{d.sim([(.36,2.2),(.36,2.3)])}"/>'+c
 +f'<path fill="url(#pch-d)" stroke="{ink}" stroke-width="1" d="{duct}"/>'+lineas(ink,d.L((-.43,2.32),(.43,2.32))+" "+d.L((-.43,2.58),(.43,2.58)),".5",".9")
 +f'<ellipse cx="128" cy="{d.Y(2.69)}" rx="{.4*70}" ry="4" fill="#171b12"/><path fill="#8e947f" d="M{d.X(-.34)} {d.Y(2.69)} Q128 {d.Y(2.69)-3} {d.X(.34)} {d.Y(2.69)} Q128 {d.Y(2.69)+3} {d.X(-.34)} {d.Y(2.69)} Z"/>'
 +f'<path fill="#5f6950" fill-opacity=".8" d="{d.two([(1.5,1.15),(1.575,1.15),(1.62,1.28),(1.596,1.6),(1.5,1.6)])}"/>'
 +lineas("#39402f",d.l2([(.3,1.47),(1.5,1.47)],[(.9,1.47),(.9,1.6)],[(.2,.75),(0,.75)],[(.2,1.75),(0,1.75)]),".6",".9")+lineas("#fff",d.l2([(.26,1.18),(1.5,1.18)]),".5","1.2")
 +f'<ellipse cx="128" cy="{d.Y(.36)}" rx="6" ry="6" fill="#1a2329"/><circle cx="126.2" cy="{d.Y(.33)}" r="1.8" fill="#a9cbd9"/>'
 +estrella(d.X(-.98),d.Y(1.33),9)+estrella(d.X(.98),d.Y(1.33),9))
h=hoja(d,"""Pchela-1T (T1 oriental). Planta a escala: 70 px/m, envergadura 3,25 m, morro al norte.
     Identidad: la hélice va DENTRO de un anillo, que hace también de cola; ala recta corta con
     las puntas dobladas hacia abajo; cuerpo de puro. Verde ruso con estrellas rojas.""",ink,*VE,.2,sil,c)
guarda("v-ori-1-drone.svg",h.replace('</defs>','  '+lg("pch-d",((0,"#7c866b"),(.3,"#c6ceb7"),(.7,"#8a957a"),(1,"#4d5540")))+'\n</defs>'))

# ---------- Orlan-10 ----------
d=D(75,56,"orl"); ink="#2e3631"
W=ala(.5,.82,.53,.78,1.56); T=[(0,1.52),(.46,1.56),(.47,1.7),(0,1.75)]
F=[(0,.02),(.09,.08),(.135,.2),(.14,.45),(.135,.95),(.08,1.25),(.05,1.6),(.035,1.82),(0,1.86)]
sil,c=base(d,W,T,F,ink)
c+=(f'<path fill="#0a0d11" fill-opacity=".25" d="{d.P([(.02,1.45),(.16,1.7),(.14,1.88),(.02,1.86)])}"/><path fill="#f3f5f3" stroke="{ink}" stroke-width=".8" d="{d.sim([(0,1.36),(.025,1.55),(.025,1.84),(0,1.9)])}"/>'
 +helice(d,.0,.24)+f'<circle cx="128" cy="{d.Y(.0)}" r="3.4" fill="#39423d"/>'
 +lineas("#4d5751",d.l2([(.2,.74),(1.5,.72)],[(.8,.74),(.8,.8)],[(.36,.52),(.36,.81)],[(.05,1.68),(.45,1.66)]),".6",".9")
 +lineas(ink,d.L((-.09,.5),(.09,.5),(.09,.85),(-.09,.85),(-.09,.5)),".5",".9")+lineas("#fff",d.l2([(.18,.53),(1.5,.55)]),".75","1.2")
 +f'<path fill="#7d8781" d="{d.two([(1.47,.53),(1.513,.53),(1.56,.6),(1.537,.78),(1.47,.78)])}"/>'
 +f'<circle cx="{d.X(0)}" cy="{d.Y(.3)}" r="3.2" fill="#1a2329"/>'
 +estrella(d.X(-1.05),d.Y(.635),7.6)+estrella(d.X(1.05),d.Y(.635),7.6))
pone(d,"v-ori-2-drone.svg","""Orlan-10 (T2 oriental). Planta a escala: 75 px/m, envergadura 3,1 m, morro al norte.
     Identidad: es el único con la hélice DELANTE; cuerpo corto que se afina en un tubo hasta
     una cola normal, con su estabilizador y su deriva; ala recta con las puntas dobladas. Parece
     un aeromodelo, y eso es. Gris claro con estrellas rojas.""",OR,sil,c,.14,ink)
