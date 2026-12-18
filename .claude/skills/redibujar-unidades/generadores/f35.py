d=D(14.3,16,"f35"); ink="#191c1e"
f=lambda c,p,o=1:f'<path fill="{c}" fill-opacity="{o}" d="{p}"/>'
izq=lambda p:d.P(d.m(p,-1))
# medidas tomadas sobre una foto cenital (68,5 px/m)
fus=[(0,0),(.17,.28),(.37,.75),(.58,1.75),(.76,3.2),(.9,4.1),(1.06,4.65),(1.52,4.2),(1.72,4.5),(1.8,7.1),(2.2,7.8),(2.0,12.25),(1.45,13.3),(.7,13.4),(0,13.4)]
w=[(1.8,7.1),(2.2,7.8),(5.35,9.95),(5.42,10.1),(5.42,11.5),(1.95,12.3),(1.8,12.3)]
ta=[(1.3,12.4),(2.0,12.8),(3.35,13.7),(3.42,13.85),(3.42,15.1),(1.05,15.7),(.85,14.2)]
fin=[(1.45,11.4),(2.2,13.2),(2.3,13.5),(2.3,14.6),(2.15,14.7),(1.45,13.95)]
wi=inset(w,[0,.24,.2,.24,.3,0,0]); ti=inset(ta,[.2,.2,.2,.2,.2,0,0]); fi=inset(fin,[.2,.2,.16,.16,.2,0])
B=d.sim(fus)
n=9; r=.68; ptsd=[(-r,13.2),(r,13.2)]+[(r*.9*(1-2*i/(2*n)),14.15 if i%2 else 13.9) for i in range(2*n+1)]
dien=d.P(ptsd)
sil=" ".join([B,d.two(w),d.two(ta),d.sim([(r,13.2),(r*.9,13.95)])])
def zz(y,x0,x1,a=.16,n=8):  # cinta en zigzag, como las juntas de las tapas
    return d.L(*[(x0+(x1-x0)*i/n,y+(a if i%2 else 0)) for i in range(n+1)])
cinta=" ".join([zz(6.35,-.55,.55,.14,6),zz(8.0,-.55,.55,-.14,6),d.L((-.55,6.35),(-.55,8.0)),d.L((.55,6.35),(.55,8.0)),
  zz(8.95,-1.5,1.5,.18,14),zz(11.2,-1.5,1.5,-.18,14),
  d.l2([(1.5,8.95),(1.5,11.2)],[(.95,9.1),(.95,11.05)],[(.4,9.1),(.4,11.05)],[(1.5,9.7),(.4,9.7)],[(1.5,10.5),(.4,10.5)]),
  d.l2([(1.15,6.9),(1.65,6.9),(1.65,7.9),(1.15,7.9),(1.15,6.9)],[(.55,7.2),(1.15,7.2)],[(.7,11.9),(1.5,11.9)])])
pieza=lambda o,i:(f'<path fill="#9a9f9f" d="{izq(o)}"/><path fill="#7d8283" d="{d.P(o)}"/><path fill="url(#f35-l)" d="{izq(i)}"/><path fill="url(#f35-r)" d="{d.P(i)}"/>')
c=(f'<path fill="url(#f35-n)" stroke="#121314" stroke-width=".8" d="{dien}"/>'+lineas("#121314"," ".join(d.L((t*r,13.4),(t*r*.92,13.95)) for t in (-.66,-.33,0,.33,.66)),".7",".8")
 +pieza(ta,ti)+pieza(w,wi)
 +f'<path fill="url(#f35-b)" d="{B}"/>'
 # bocas de las tomas: apuntan hacia delante, en punta
 +f("#0d0f10",d.two([(1.0,4.72),(1.5,4.3),(1.62,4.62),(1.2,5.15)]))+lineas("#aeb3b2",d.l2([(1.08,4.64),(1.52,4.22),(1.72,4.52),(1.8,7.05),(2.18,7.75)]),".9","1.3")
 +f'<path fill="url(#f35-f)" d="{d.curve([(0,0),(.34,.75),(.54,1.75),(.7,3.2),(.8,4.4),(.86,6),(.9,8),(.88,10),(.8,12),(.68,13.35),(0,13.4)])}"/>'
 # joroba detrás de la cabina
 +f'<ellipse cx="128" cy="{d.Y(4.75)}" rx="9.4" ry="13" fill="#a6abaa" fill-opacity=".3"/>'
 +lineas("#a9aeac",cinta,".62",".95")
 +lineas(ink,d.l2([(1.95,11.75),(5.3,10.95)],[(2.3,8.1),(5.2,10.1)],[(1.95,7.9),(1.95,12.1)],[(4.75,11.1),(4.8,11.6)],[(1.5,13.0),(3.0,13.95)]),".5",".8")
 # morro: el radomo es más claro que el cuerpo
 +f'<path fill="url(#f35-m)" d="{d.sim([(0,.02),(.15,.28),(.35,.75),(.46,1.2),(0,1.3)])}"/>'+lineas(ink,d.L((-.46,1.2),(0,1.3),(.46,1.2)),".55",".8")
 +lineas("#d0d4d2",d.L((-.16,.3),(-.35,.78),(-.55,1.8),(-.73,3.2),(-.86,4.05)),".7","1.1")
 +cabina(d,[(0,1.6),(.34,2.05),(.53,2.75),(.54,3.4),(.34,3.95),(0,4.1)],ink,[(-.5,3.3),(0,3.12),(.5,3.3)],[(-.24,2.3),(-.34,3.0)])
 +f("#0a0d11",d.two([(1.6,12.3),(2.7,13.8),(2.7,15.0),(1.7,14.4)]),.3)
 +f'<path fill="#a5aaa9" stroke="{ink}" stroke-width=".8" d="{izq(fin)}"/><path fill="#7b8082" d="{izq(fi)}"/>'
 +f'<path fill="#6f7476" stroke="{ink}" stroke-width=".8" d="{d.P(fin)}"/><path fill="#3b3f42" d="{d.P(fi)}"/>')
h=hoja(d,"""F-35A Lightning II (T3 occidental, variante extra). Planta a escala: 14,3 px/m, largo
     15,7 m, morro al norte. Proporciones medidas sobre una foto cenital.
     Identidad: CINTAS claras en zigzag por el lomo, que tapan las juntas de las tapas; tomas
     que apuntan hacia delante; UN motor de tobera corta y dentada, con las colas mucho más
     largas que ella; cabina adelantada y joroba detrás.
     Color, medido en fotos: gris oscuro casi sin azul, franja fina gris media en los bordes,
     morro más claro y cabina negra con un reflejo bronce. Más oscuro que el F-22.""",
 ink,("#70767a","#5f6568"),("#4a4f52","#575c5f"),("#5a5f62","#8a8f91","#5c6164","#34383b"),.9,sil,c)
h=h.replace('</defs>','  '+lg("f35-b",((0,"#6d7275"),(.5,"#5d6265"),(1,"#414548")))+'\n  '+lg("f35-m",((0,"#9da2a1"),(.4,"#b8bdbb"),(1,"#73787a")))+'\n</defs>').replace('"#5f8ba3"','"#6b5548"').replace('"#2c4858"','"#2b2526"').replace('"#101a21"','"#0e0e10"')
guarda("v-occ-3-caza-f35.svg",h)
