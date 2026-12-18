d=D(12.1,14,"f22"); ink="#1d1f23"
cuerpo=[(0,0),(.42,.95),(.76,2.2),(.98,3.7),(1.12,5.3),(2.0,6.1),(2.35,7.0),(2.45,13.9),(2.0,15.2),(1.65,16.2),(0,16.0)]
w=[(2.2,6.85),(6.35,10.6),(6.75,11.4),(6.4,12.5),(2.4,13.95),(2.2,13.95)]
ta=[(2.0,13.9),(2.6,14.15),(4.35,15.85),(4.42,16.15),(4.25,17.0),(2.75,18.6),(2.0,17.5)]
fin=[(1.7,11.1),(3.2,13.5),(3.42,15.0),(3.1,15.65),(1.95,15.1)]
wi=inset(w,[.42,.42,.36,.36,.36,0]); ti=inset(ta,[.3,.3,.3,.3,.3,.3,0]); fi=inset(fin,[.3,.26,.26,.26,0])
tob=lambda s:d.P(d.m([(.12,15.7),(1.62,15.7),(1.55,16.9),(.85,17.5),(.16,16.9)],s))
B=d.sim(cuerpo); sil=" ".join([B,d.two(w),d.two(ta),tob(1),tob(-1)])
f=lambda c,p,o=1:f'<path fill="{c}" fill-opacity="{o}" d="{p}"/>'
izq=lambda p:d.P(d.m(p,-1))
pieza=lambda o,i:(f'<path fill="#c3c6ca" d="{izq(o)}"/><path fill="#a4a8ae" d="{d.P(o)}"/><path fill="url(#f22-l)" d="{izq(i)}"/><path fill="url(#f22-r)" d="{d.P(i)}"/>'
   +lineas(ink,d.two(i),".35",".6"))
c=(f'<path fill="url(#f22-n)" stroke="#191a1c" stroke-width=".8" d="{tob(1)} {tob(-1)}"/>'
 +lineas("#15181a",d.l2([(.3,16.5),(.85,16.95),(1.4,16.5)],[(.5,15.8),(.5,17.1)],[(.85,15.8),(.85,17.3)],[(1.2,15.8),(1.2,17.1)]),".7",".8")
 +pieza(ta,ti)+pieza(w,wi)
 +f("#4a4f54",d.two([(2.5,8.6),(3.7,9.0),(4.5,10.6),(3.9,12.1),(2.5,11.6)])+" "+d.two([(2.6,15.0),(3.5,15.6),(3.4,17.0),(2.5,17.1)]),.5)
 +f("#4a4f54",d.two([(5.0,10.2),(6.1,11.1),(5.9,12.0),(4.9,11.7)]),.28)
 +f'<path fill="url(#f22-b)" d="{B}"/>'
 +f("#4a4f54",d.P([(.2,7.0),(1.9,6.9),(2.35,8.6),(2.1,10.2),(.8,9.6)])+" "+d.P([(-2.3,9.6),(-1.0,9.1),(-.3,10.6),(-.9,12.4),(-2.4,11.9)])+" "+d.P([(.5,12.0),(1.8,11.6),(2.4,12.9),(1.7,14.9),(.6,14.4)]),.42)
 +f'<path fill="url(#f22-f)" d="{d.curve([(0,0),(.36,.95),(.56,2.2),(.68,3.7),(.74,6),(.7,9),(.55,12),(.35,15),(0,16)])}"/>'
 # tomas de aire y sus labios claros
 +f("#0f1113",d.two([(1.2,5.45),(1.98,6.2),(1.93,6.62),(1.18,6.0)]))+lineas("#c3c6ca",d.l2([(1.14,5.35),(2.0,6.12),(2.33,7.0)]),".95","1.5")
 # bodegas, registros y mandos
 +lineas(ink,d.l2([(3.0,12.95),(4.45,12.35)],[(4.6,12.3),(6.2,11.75)],[(4.5,11.4),(4.55,12.9)],[(2.4,7.1),(2.45,13.8)],[(.95,7.3),(1.5,6.95),(1.95,7.5),(1.95,10.4),(1.45,10.9),(.95,10.4),(.95,7.3)],[(.5,12.4),(1.7,13.2)]),".55",".8")
 +f("#c3c6ca",d.two([(1.2,11.3),(1.6,11.3),(1.6,11.6),(1.2,11.6)]),.7)
 # morro: el radomo no lleva pintura metálica y se ve más claro
 +f'<path fill="url(#f22-m)" d="{d.sim([(0,.02),(.4,.95),(.64,1.75),(.35,2.05),(0,2.3)])}"/>'+lineas(ink,d.L((-.64,1.75),(-.35,2.05),(0,2.3),(.35,2.05),(.64,1.75)),".5",".8")
 +lineas("#d4d6d9",d.L((-.4,1.0),(-.74,2.25),(-.95,3.7),(-1.08,5.2)),".8","1.2")
 +cabina(d,[(0,2.7),(.4,3.3),(.55,4.2),(.52,5.2),(.28,6.1),(0,6.4)],ink,[(-.2,6.15),(0,6.05),(.2,6.15)],[(-.24,3.7),(-.33,4.7)])
 # derivas: la izquierda recibe la luz, la derecha queda en sombra
 +f("#0a0d11",d.two([(2.2,12),(3.75,14.3),(3.8,15.9),(2.4,15.5)]),.28)
 +f'<path fill="#d2d4d7" stroke="{ink}" stroke-width=".8" d="{izq(fin)}"/><path fill="#969a9e" d="{izq(fi)}"/>'
 +f'<path fill="#8e9197" stroke="{ink}" stroke-width=".8" d="{d.P(fin)}"/><path fill="#4c5054" d="{d.P(fi)}"/>')
h=hoja(d,"""F-22A Raptor (T3 occidental). Planta a escala: 12,1 px/m, envergadura 13,6 m, morro al norte.
     Identidad: ala de rombo enorme; DOS motores con toberas PLANAS terminadas en pico;
     estabilizadores muy grandes pegados al ala que pasan de las toberas; dos derivas grandes
     e inclinadas; cabina de una sola pieza, sin marco.
     Color, medido en fotos: cuerpo gris metálico neutro (ni azul ni verde) con manchas suaves
     más oscuras; FRANJA ancha gris claro en el borde de alas, colas y derivas; morro más
     claro; cabina casi negra.""",
 ink,("#92969a","#7c8084"),("#65696d","#73777b"),("#777b7f","#aeb1b4","#797d81","#474b4f"),.74,sil,c)
h=h.replace('</defs>','  '+lg("f22-b",((0,"#8b8f93"),(.5,"#787c80"),(1,"#585c60")))+'\n  '+lg("f22-m",((0,"#b4b5b9"),(.4,"#c9cacd"),(1,"#85868c")))+'\n</defs>').replace('"#5f8ba3"','"#4f5b57"').replace('"#2c4858"','"#1f2827"').replace('"#101a21"','"#0b0f11"')
guarda("v-occ-3-caza.svg",h)
