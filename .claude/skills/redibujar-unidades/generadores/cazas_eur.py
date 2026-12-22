# Cazas de la rama europea. Mirage, Rafale y Gripen, medidos sobre sus planos de tres vistas; el Tempest,
# sobre la maqueta del programa (es un proyecto: sus medidas son aproximadas).
f=lambda c,p,o=1:f'<path fill="{c}" fill-opacity="{o}" d="{p}"/>'
def manchas(d,sil,c,P,o=1): # camuflaje recortado a la silueta
    r=f'<clipPath id="{d.p}-k"><path clip-rule="nonzero" d="{sil}"/></clipPath>'
    return r+f'<g clip-path="url(#{d.p}-k)">'+"".join(f(c,d.curve2(p),o) for p in P)+'</g>'
def curve2(s,pts):  # como curve, pero sin espejar
    n=len(pts); t=.17; q=f"M{s.X(pts[0][0])} {s.Y(pts[0][1])}"
    for i in range(n):
        a,b,c,e=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]
        q+=f" C{s.X(b[0]+(c[0]-a[0])*t)} {s.Y(b[1]+(c[1]-a[1])*t)} {s.X(c[0]-(e[0]-b[0])*t)} {s.Y(c[1]-(e[1]-b[1])*t)} {s.X(c[0])} {s.Y(c[1])}"
    return q+" Z"
D.curve2=curve2
def deriva(d,y0,y1,ink,claro,osc,w=.075): # deriva única vista de canto
    return (f("#0a0d11",d.P([(.1,y0+.8),(.75,y1-.1),(.55,y1+.1),(.1,y1)]),.24)
      +f'<path fill="{claro}" stroke="{ink}" stroke-width=".9" stroke-linejoin="round" d="{d.P([(0,y0),(w,y0+1.4),(w*1.25,y1-.5),(w,y1),(-w,y1),(-w*1.25,y1-.5),(-w,y0+1.4)])}"/>'
      +f(osc,d.P([(0,y0+.1),(w,y0+1.4),(w*1.25,y1-.5),(w,y1),(0,y1)])))
def redonda(d,c,r,y0,y1,anillos=True): # tobera redonda con pétalos
    p=[(c-r,y0),(c+r,y0),(c+r*.84,y1),(c-r*.84,y1)]; h=y1-y0
    return (f'<path fill="url(#{d.p}-t)" stroke="#1b1a19" stroke-width=".8" d="{d.P(p)}"/>'
      +lineas("#1d1a18"," ".join(d.L((c+t*r,y0+.1),(c+t*r*.84,y1-.05)) for t in (-.7,-.35,0,.35,.7))+" "+d.L((c-r*.95,y0+h*.35),(c+r*.95,y0+h*.35)),".55",".7")
      +f'<ellipse cx="{d.X(c)}" cy="{d.Y(y1)}" rx="{r*.84*d.k:.1f}" ry="{r*.32*d.k:.1f}" fill="#0f0e0d"/><ellipse cx="{d.X(c)}" cy="{d.Y(y1)}" rx="{r*.45*d.k:.1f}" ry="{r*.15*d.k:.1f}" fill="#4e382c"/>')
def cierra(h,d,cuerpo,tob=("#5e6264","#9a9d9d","#2e3133"),vid=("#7f97a3","#31424c","#11181c")):
    h=h.replace('</defs>','  '+lg(d.p+"-b",tuple(zip((0,.5,1),cuerpo)))+'\n  '+lg(d.p+"-t",tuple(zip((0,.35,1),tob)))+'\n</defs>')
    for a,b in zip(("#5f8ba3","#2c4858","#101a21"),vid): h=h.replace(f'"{a}"',f'"{b}"')
    return h

# ---------- Mirage 2000C ----------
d=D(16,13,"m2k"); ink="#1c2831"
cuerpo=[(0,0),(.13,.5),(.27,1.1),(.42,1.92),(.46,3.0),(.47,4.3),(.62,4.35),(.97,4.75),(1.0,5.8),(.9,7.2),(.75,8.6),(.78,10.4),(.86,11.6),(.86,12.6),(.7,13.0),(.6,13.3),(0,13.3)]
w=[(.8,5.5),(1.17,5.83),(4.32,11.0),(4.52,11.35),(4.6,11.98),(.86,12.27),(.7,12.27)]
B=d.sim(cuerpo); sil=" ".join([B,d.two(w),d.sim([(.52,13.2),(.46,14.35)])])
OS="#4f6b80"
c=(redonda(d,0,.55,13.1,14.35)+par(d,w,ink)+f'<path fill="url(#m2k-b)" d="{B}"/>'
 +manchas(d,sil,OS,[
  [(-.7,3.0),(.1,2.5),(.7,3.1),(.5,4.3),(1.3,5.2),(1.0,6.6),(.1,6.2),(-.5,4.9)],
  [(-1.6,6.4),(-.6,7.0),(.2,8.1),(-.3,9.3),(-1.6,9.0),(-3.0,9.6),(-3.6,8.9)],
  [(1.2,7.4),(2.3,7.6),(3.2,9.0),(2.6,10.1),(1.5,9.7),(.5,10.4),(.3,9.6),(1.1,8.7)],
  [(-4.8,11.0),(-3.7,10.3),(-2.6,10.9),(-1.8,10.7),(-1.5,12.6),(-3.2,12.6),(-4.6,12.4)],
  [(3.7,10.6),(5.0,10.8),(5.0,12.4),(2.6,12.6),(2.8,11.6)],
  [(-.5,10.7),(.5,11.2),(1.1,12.0),(.7,13.2),(-.8,13.3),(-.3,12.0)]],.92)
 # luz y sombra encima del camuflaje, para que el bulto se siga leyendo
 +f("#ffffff",d.P([(-.12,.6),(-.36,2),(-.4,4.4),(-.85,4.9),(-.82,6),(-.62,8.6),(-.7,12.6),(-.4,12.8),(-.3,8),(-.18,4)]),.2)
 +f("#0b141b",d.P([(.12,.6),(.42,2),(.47,4.3),(.97,4.75),(1,5.8),(.9,7.2),(.75,8.6),(.86,12.6),(.6,13.2),(.4,12.6),(.4,8),(.24,3)]),.24)
 +f("#0b141b",d.P([(1.0,5.7),(4.32,11),(4.6,11.98),(.86,12.27),(.76,8.6)]),.13)
 # bocas semicirculares con su cono, y aletas de la toma
 +f("#0d1215",d.two([(.5,4.36),(.92,4.72),(.92,5.0),(.52,4.8)]))+f("#a9b7c0",d.two([(.48,3.85),(.66,4.55),(.5,4.75)]))
 +f'<path fill="#93a5b1" stroke="{ink}" stroke-width=".7" d="{d.two([(.92,4.85),(1.28,5.45),(1.2,5.7),(.98,5.6)])}"/>'
 +lineas(ink,d.l2([(1.5,6.15),(4.05,10.6)],[(.95,11.25),(4.45,11.25)],[(2.7,11.25),(2.72,12.1)],[(1.0,6.1),(.78,8.6),(.86,12.2)],[(2.05,8.1),(2.45,8.1),(2.45,8.6),(2.05,8.6),(2.05,8.1)]),".6",".85")
 +lineas("#e6eef3",d.l2([(1.2,5.9),(4.3,10.98)]),".75","1.2")
 # radomo negro con su sonda, y la percha de repostaje a estribor del parabrisas
 +f("#22282c",d.sim([(0,0),(.13,.5),(.27,1.1),(.42,1.92),(0,2.02)]))+f("#8d979d",d.P([(-.08,.6),(-.2,1.1),(-.3,1.8),(-.16,1.85),(-.08,1.1)]),.6)
 +cabina(d,[(0,2.25),(.27,2.65),(.36,3.3),(.36,4.1),(.22,4.7),(0,4.85)],ink,[(-.35,3.45),(0,3.3),(.35,3.45)],[(-.17,2.9),(-.24,3.9)])
 +f'<path fill="none" stroke="{ink}" stroke-width="2.5" stroke-linecap="round" d="{d.L((.3,3.0),(.42,2.1))}"/><path fill="none" stroke="#c4cfd6" stroke-width="1.2" stroke-linecap="round" d="{d.L((.3,3.0),(.42,2.1))}"/>'
 +deriva(d,8.9,13.9,ink,"#b8c6cf","#5d7382")
 +misil(d,3.35,8.3,11.0,.075)+misil(d,-3.35,8.3,11.0,.075))
h=hoja(d,"""Mirage 2000C (T1 europeo, caza). Planta a escala: 16 px/m, largo 14,4 m, morro al norte.
     Medido sobre su plano de tres vistas.
     Identidad: ala en DELTA pura, sin cola ni canard; tomas semicirculares con cono junto a la
     cabina; un solo motor; radomo negro. Camuflaje francés de dos azules grisáceos, tomado de fotos.""",
 ink,("#a9bac6","#8ea2b0"),("#8ea2b0","#7d93a2"),("#8ea2b0","#b4c4ce","#8a9eab","#5f7584"),.7,sil,c)
guarda("v-eur-1-caza.svg",cierra(h,d,("#a3b5c1","#90a4b2","#74899a")))

# ---------- Rafale M ----------
d=D(15,13,"raf"); ink="#1b2023"
cuerpo=[(0,0),(.16,.5),(.34,1.1),(.5,1.67),(.68,3.0),(.88,4.1),(1.2,5.0),(1.45,5.7),(1.58,6.7),(1.62,7.4),(1.42,8.6),(1.36,10.5),(1.38,12.86),(1.28,13.7),(0,13.7)]
w=[(1.3,6.8),(1.7,7.17),(5.12,10.85),(5.28,11.2),(5.28,12.5),(1.38,12.86),(1.2,12.86)]
ca=[(1.1,4.9),(1.32,5.05),(2.4,6.3),(2.5,6.92),(2.35,6.95),(1.55,6.7),(1.2,6.4)]
B=d.sim(cuerpo); sil=" ".join([B,d.two(w),d.two(ca),d.sim([(1.05,13.6),(.98,14.4)])])
c=(redonda(d,.52,.5,13.55,14.4)+redonda(d,-.52,.5,13.55,14.4)+par(d,w,ink)+f'<path fill="url(#raf-b)" d="{B}"/>'
 +f("#0a0d10",d.two([(1.3,6.6),(1.75,6.7),(2.5,7.2),(2.0,7.5),(1.6,7.2)]),.22)
 +f'<path fill="url(#raf-f)" d="{d.curve([(0,0),(.3,1.0),(.45,1.67),(.6,3),(.72,4.6),(.78,6.5),(.74,9),(.62,11.5),(.45,13.6),(0,13.7)])}"/>'
 # hombros de las tomas, metidas bajo el morro
 +f("#0e1113",d.two([(.86,4.15),(1.18,5.0),(1.0,5.05),(.76,4.3)]),.85)
 +lineas(ink,d.l2([(1.95,7.65),(4.95,10.95)],[(1.4,11.75),(5.25,11.75)],[(3.3,11.75),(3.35,12.65)],[(1.05,5.6),(1.1,8.5),(.95,11.4),(1.0,13.5)],[(1.38,12.3),(.95,12.3)],[(.95,8.7),(1.4,8.7)]),".6",".85")
 +lineas(ink,d.L((-.5,1.67),(0,1.55),(.5,1.67)),".6",".85")
 +lineas("#dfe4e6",d.l2([(1.72,7.2),(5.1,10.85)]),".7","1.2")
 +lineas("#dfe4e6",d.L((-.16,.55),(-.34,1.15),(-.5,1.75),(-.68,3.0),(-.88,4.05)),".6","1.1")
 # canard: pegado al ala, por encima de ella
 +f'<path fill="#a3abae" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{d.P(d.m(ca,-1))}"/><path fill="#7f888c" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{d.P(ca)}"/>'
 +lineas("#eef1f2",d.l2([(1.34,5.12),(2.36,6.3)]),".7","1.1")
 +cabina(d,[(0,2.35),(.34,2.85),(.46,3.6),(.44,4.5),(.26,5.2),(0,5.4)],ink,[(-.43,3.35),(0,3.15),(.43,3.35)],[(-.21,2.95),(-.3,4.1)])
 +f'<path fill="none" stroke="{ink}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" d="{d.L((.5,2.7),(.62,2.15),(.6,1.35))}"/><path fill="none" stroke="#c7cdcf" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" d="{d.L((.5,2.7),(.62,2.15),(.6,1.35))}"/>'
 +deriva(d,9.7,15.25,ink,"#b3babd","#5a6266",.085)
 +misil(d,5.42,9.6,12.5,.08)+misil(d,-5.42,9.6,12.5,.08))
h=hoja(d,"""Rafale M (T2 europeo, caza embarcado). Planta a escala: 15 px/m, largo 15,3 m, morro al norte.
     Medido sobre su plano de tres vistas.
     Identidad: delta con CANARD pegado al ala, casi solapados; hombros anchos sobre las tomas;
     DOS toberas juntas; deriva larga que asoma por detrás; percha de repostaje FIJA a estribor del
     morro; MICA en las puntas. Gris medio liso de la aviación francesa.""",
 ink,("#939b9f","#7f878c"),("#737b80","#676f74"),("#7b8387","#a4abae","#798185","#4f575b"),.8,sil,c)
guarda("v-eur-2-caza.svg",cierra(h,d,("#8b9397","#7b8387","#5b6367")))

# ---------- Gripen E ----------
d=D(15.1,13,"grp"); ink="#262d31"
cuerpo=[(.02,.75),(.13,.95),(.32,1.7),(.5,2.6),(.54,4.1),(.62,4.75),(.92,4.85),(1.05,6.1),(1.1,7.3),(1.36,7.85),(1.42,9.5),(1.4,11.6),(1.28,12.8),(.95,13.3),(.62,14.2),(0,14.2)]
w=[(1.1,7.4),(1.3,7.8),(3.0,9.75),(3.12,9.45),(4.12,11.2),(4.24,11.4),(4.24,12.64),(1.28,12.78),(1.1,12.78)]
ca=[(.9,4.9),(1.05,5.05),(2.4,7.38),(2.42,7.8),(2.3,7.87),(1.1,7.15)]
rail=[(4.18,9.9),(4.28,9.75),(4.38,9.9),(4.38,13.2),(4.18,13.2)]
B=d.sim(cuerpo); sil=" ".join([B,d.two(w),d.two(ca),d.two(rail),d.sim([(.5,14.1),(.42,15.2)])])
OS="#87939a"
c=(redonda(d,0,.52,14.0,15.2)+par(d,w,ink)+f'<path fill="url(#grp-b)" d="{B}"/>'
 +manchas(d,B+" "+d.two(w),OS,[
  [(-.9,4.6),(.2,4.9),(.9,6.2),(.3,7.4),(-.6,6.8),(-1.2,5.9)],
  [(-1.3,8.6),(-2.4,9.0),(-3.4,10.6),(-2.7,11.8),(-1.7,11.0),(-.6,11.4),(-.2,10.2)],
  [(1.2,8.0),(2.2,8.5),(2.0,9.8),(3.2,10.6),(4.4,11.0),(4.4,12.0),(2.9,12.2),(1.4,11.1),(.8,9.6)],
  [(-.3,12.3),(.8,12.6),(.9,13.8),(-.4,14.3)]],.55)
 # abultamientos del tren en el encastre: es lo que cambia del Gripen C al E
 +f("#e3e8ea",d.P(d.m([(1.05,7.6),(1.36,8.2),(1.38,11.5),(1.1,12.6),(.98,10)],-1)),.4)+f("#4a555b",d.P([(1.05,7.6),(1.36,8.2),(1.38,11.5),(1.1,12.6),(.98,10)]),.35)
 +f'<path fill="url(#grp-f)" d="{d.curve([(0,.8),(.28,1.7),(.44,2.6),(.5,4.2),(.58,6),(.6,8.5),(.55,11),(.5,14.1),(0,14.2)])}"/>'
 +f("#14191b",d.two([(.62,4.62),(.92,4.86),(.94,5.1),(.62,4.95)]))
 +lineas(ink,d.l2([(1.75,8.6),(3.0,10.0)],[(3.25,10.0),(4.1,11.45)],[(1.4,12.1),(4.2,12.0)],[(2.85,12.05),(2.87,12.7)],[(1.0,7.6),(.95,10),(1.05,12.6)],[(1.05,13.1),(.6,12.6),(.55,10.8)]),".55",".8")
 +lineas(ink,d.L((-.5,2.6),(0,2.5),(.5,2.6)),".55",".8")
 +lineas("#ffffff",d.l2([(1.34,7.85),(2.95,9.68)],[(3.16,9.55),(4.12,11.2)]),".8","1.2")
 +lineas("#ffffff",d.L((-.12,1.0),(-.31,1.7),(-.48,2.6),(-.53,4.1)),".7","1.1")
 +f'<path fill="#c3cacd" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{d.P(d.m(ca,-1))}"/><path fill="#949ea3" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{d.P(ca)}"/>'
 +lineas("#ffffff",d.l2([(1.08,5.15),(2.38,7.38)]),".75","1.1")
 +cabina(d,[(0,3.0),(.3,3.45),(.42,4.2),(.42,5.2),(.26,5.95),(0,6.15)],ink,[(-.39,3.95),(0,3.75),(.39,3.95)],[(-.2,3.6),(-.28,4.8)])
 +f'<path stroke="{ink}" stroke-width="1.5" stroke-linecap="round" d="{d.L((0,0),(0,.8))}"/>'
 +deriva(d,10.9,14.1,ink,"#c8cfd2","#69757b",.09)
 +f'<path fill="#b4bdc1" stroke="{ink}" stroke-width=".7" d="{d.two(rail)}"/>'
 +misil(d,4.28,9.1,12.0,.075)+misil(d,-4.28,9.1,12.0,.075))
h=hoja(d,"""Gripen E (T3 europeo, caza; en Brasil, F-39E). Planta a escala: 15,1 px/m, largo 15,2 m, morro al norte.
     Medido sobre el plano del Gripen C, con el encastre ensanchado del E.
     Identidad: PEQUEÑO; canard grande y separado del ala, en flecha; diente en el borde de ataque;
     raíles largos en las puntas; una sola tobera; sonda en el morro. Dos grises claros, como los
     de la Fuerza Aérea Brasileña, sin insignia: también lo usa Canadá.""",
 ink,("#c2c9cc","#adb6ba"),("#a2acb0","#929da2"),("#a5afb3","#d0d6d8","#a1abaf","#717d83"),.62,sil,c)
guarda("v-eur-3-caza.svg",cierra(h,d,("#bcc4c7","#a9b2b6","#879297")))

# ---------- GCAP Tempest ----------
d=D(12.6,13,"gca"); ink="#15181a"
mor=[(0,0),(.3,.75),(.62,1.9),(.88,3.2),(1.02,4.6),(1.12,5.9)]
cuerpo=mor+[(2.05,5.0),(2.28,5.35),(2.4,6.9),(2.55,13.6),(2.45,15.6),(2.2,16.9),(1.85,16.9),(1.72,16.2),(1.0,16.2),(.82,17.4),(.35,17.8),(0,17.1)]
w=[(2.2,6.6),(2.42,6.9),(7.35,12.5),(7.55,13.0),(7.1,14.3),(2.5,15.7),(2.3,15.7)]
fin=[(2.15,12.3),(3.7,14.2),(4.15,15.2),(3.75,16.6),(3.2,16.75),(2.2,15.4)]
wi=inset(w,[0,.26,.26,.26,.26,0,0]); fi=inset(fin,[.22,.22,.22,.22,.22,0])
B=d.sim(cuerpo); sil=" ".join([B,d.two(w),d.two(fin)])
izq=lambda p:d.P(d.m(p,-1))
def facetas(L,s): return "".join(f(c,d.P(d.m(p,s)),o) for c,o,p in L)
cla,osc="#ffffff","#0c1013"
FA=[(osc,.3,[(2.42,7.2),(4.9,10.0),(2.55,10.6)]),(cla,.13,[(4.9,10.0),(7.0,12.4),(4.4,12.6),(2.55,10.6)]),(osc,.2,[(7.0,12.4),(7.2,13.0),(6.9,14.1),(4.4,12.6)]),(osc,.36,[(2.55,10.6),(4.4,12.6),(3.2,15.3),(2.5,15.5)]),(cla,.1,[(4.4,12.6),(6.9,14.1),(3.2,15.3)])]
FB=[(cla,.16,[(0,6.6),(1.12,5.9),(1.1,9.2),(0,8.6)]),(osc,.24,[(1.12,5.9),(2.28,5.4),(2.4,7.0),(1.1,9.2)]),(cla,.12,[(1.1,9.2),(2.4,7.0),(2.5,11.2)]),(osc,.2,[(0,8.6),(1.1,9.2),(.9,12.6),(0,11.6)]),(cla,.1,[(1.1,9.2),(2.5,11.2),(2.1,13.8),(.9,12.6)]),(osc,.26,[(0,11.6),(.9,12.6),(.35,16.9),(0,16.4)]),(osc,.12,[(.9,12.6),(2.1,13.8),(1.9,16.0),(1.0,16.0)])]
c=(''.join(f'<path fill="url(#gca-t)" stroke="#0e0f10" stroke-width=".8" d="{d.P([(s*.92,15.9),(s*1.78,15.9),(s*1.72,16.75),(s*1.35,17.05),(s*.98,16.75)])}"/>' for s in (1,-1))
 +f("#c3c8c8",izq(w))+f("#9aa0a2",d.P(w))+f'<path fill="url(#gca-l)" d="{izq(wi)}"/><path fill="url(#gca-r)" d="{d.P(wi)}"/>'+facetas(FA,-1)+facetas(FA,1)
 +f'<path fill="url(#gca-b)" d="{B}"/>'+facetas(FB,-1)+facetas(FB,1)
 # tomas: dos bocas anchas a los hombros, con labio blanco en flecha
 +f("#08090a",d.two([(1.12,5.35),(1.95,4.98),(2.05,5.5),(1.14,6.35)]))
 +lineas("#d9dddc",d.l2([(1.13,6.4),(2.12,5.6),(2.03,5.02)]),".95","1.5")
 +f'<path fill="url(#gca-f)" d="{d.curve([(0,0),(.28,.75),(.58,1.9),(.84,3.2),(.98,4.6),(1.04,6.2),(.92,8),(.6,10.2),(.2,12.2),(0,12.4)])}"/>'
 +facetas([(osc,.2,[(.62,2.2),(.86,3.4),(.98,4.8),(.62,5.6),(.45,3.6)]),(cla,.13,[(.62,5.6),(1.0,5.2),(.9,7.8),(.5,9.4)]),(osc,.16,[(0,6.4),(.62,5.6),(.5,9.4),(0,8.4)])],-1)
 +facetas([(osc,.25,[(.62,2.2),(.86,3.4),(.98,4.8),(.62,5.6),(.45,3.6)]),(osc,.12,[(.62,5.6),(1.0,5.2),(.9,7.8),(.5,9.4)])],1)
 +lineas(ink,d.l2([(2.42,7.0),(2.55,13.6),(2.45,15.6)],[(2.7,15.0),(6.9,13.7)],[(.7,1.9),(0,1.7)]),".6",".85")
 +lineas("#e8ebea",d.L((-.14,.4),(-.32,.85),(-.62,1.95),(-.88,3.2),(-1.02,4.7)),".75","1.2")
 +cabina(d,[(0,2.1),(.38,2.7),(.55,3.5),(.52,4.4),(.3,5.2),(0,5.45)],ink,[(-.5,3.1),(0,2.9),(.5,3.1)],[(-.25,2.9),(-.36,3.9)])
 # derivas anchas y abiertas en V, con el canto blanco de la maqueta
 +f("#0a0d11",d.two([(2.4,13),(4.3,14.6),(4.6,15.6),(4.0,17.0),(2.5,15.8)]),.28)
 +f'<path fill="#d3d7d6" stroke="{ink}" stroke-width=".8" d="{izq(fin)}"/><path fill="#8d9394" d="{izq(fi)}"/>'
 +f'<path fill="#a9afb0" stroke="{ink}" stroke-width=".8" d="{d.P(fin)}"/><path fill="#474d50" d="{d.P(fi)}"/>')
h=hoja(d,"""GCAP Tempest (T3 europeo, variante extra). Proyecto de Reino Unido, Italia y Japón: planta tomada
     de la maqueta de 2024, con medidas APROXIMADAS (17,8 m a 12,6 px/m). Morro al norte.
     Identidad: ENORME delta de puntas recortadas; morro ancho en gota entre dos tomas; dos derivas
     anchas en V; popa en lenguas; piel de FACETAS triangulares y cantos blancos, como la maqueta.""",
 ink,("#8f9698","#7b8285"),("#6a7174","#5c6366"),("#6f7679","#a9afb0","#6d7477","#3e4447"),1.0,sil,c)
guarda("v-eur-3-caza-tempest.svg",cierra(h,d,("#878e90","#747b7e","#535a5d"),("#4b4f51","#7f8485","#242729"),("#6d7f88","#28333a","#0d1114")))
