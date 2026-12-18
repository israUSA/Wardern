d=D(12.3,14,"f18"); ink="#23282c"
f=lambda c,p,o=1:f'<path fill="{c}" fill-opacity="{o}" d="{p}"/>'
izq=lambda p:d.P(d.m(p,-1))
# la extensión del ala (LERX) va con curva: es lo que más lo distingue
lerx=[(.72,3.9),(.98,4.35),(1.35,5.0),(1.72,5.8),(1.98,6.7),(2.1,7.5),(2.2,8.2)]
cuerpo=[(0,0),(.2,.4),(.38,1.0),(.56,1.9),(.67,2.9),(.72,3.9)]+lerx[1:]+[(2.1,12.6),(1.75,13.0),(1.68,14.6),(1.5,16.2),(0,16.1)]
w=[(2.0,8.1),(4.45,9.4),(4.5,9.12),(6.45,10.15),(6.5,12.1),(4.5,12.45),(2.0,12.75)]
ta=[(1.55,13.95),(1.85,14.05),(3.6,16.1),(3.72,16.4),(3.7,17.2),(3.3,17.55),(1.75,16.75),(1.55,16.4)]
fin=[(1.2,11.2),(2.35,13.35),(2.6,14.15),(2.6,14.75),(2.35,14.95),(1.4,14.9)]
B=d.sim(cuerpo)
tob=" ".join(d.P([(s*.75-.6,16.0),(s*.75+.6,16.0),(s*.75+.48,17.9),(s*.75-.48,17.9)]) for s in (1,-1))
sil=" ".join([B,d.two(w),d.two(ta),tob])
def amraam(x,a): 
    r=""
    for s in (1,-1):
        c=s*x
        r+=(f'<path fill="#8b9196" stroke="{ink}" stroke-width=".6" d="{d.P([(c-.14,a+.9),(c+.14,a+.9),(c+.14,a+3),(c-.14,a+3)])}"/>'
            f'<path fill="#e3e6e7" stroke="{ink}" stroke-width=".6" d="{d.P([(c,a),(c+.1,a+.4),(c+.1,a+2),(c-.1,a+2),(c-.1,a+.4)])}"/>')
    return r
def tobera18(c):
    p=d.P([(c-.6,16.0),(c+.6,16.0),(c+.48,17.9),(c-.48,17.9)])
    return (f'<path fill="url(#f18-t)" stroke="#1b1a19" stroke-width=".8" d="{p}"/>'
      +lineas("#1d1a18"," ".join(d.L((c+t*.6,16.15),(c+t*.48,17.8)) for t in (-.6,-.2,.2,.6))+" "+d.L((c-.57,16.6),(c+.57,16.6)),".55",".7")
      +f'<ellipse cx="{d.X(c)}" cy="{d.Y(17.88)}" rx="5.7" ry="2.5" fill="#0f0e0d"/><ellipse cx="{d.X(c)}" cy="{d.Y(17.88)}" rx="3" ry="1.2" fill="#4e382c"/>')
c=(amraam(3.35,7.75)+amraam(5.25,8.45)+tobera18(.75)+tobera18(-.75)+par(d,ta,ink)+par(d,w,ink)
 +f'<path fill="url(#f18-b)" d="{B}"/>'
 # lomo: dos góndolas de motor con un valle oscuro en medio
 +f("#5c646a",d.two([(.62,7.6),(.8,7.6),(.95,11),(.7,15.9),(.1,15.9),(.5,11)]),.4)
 +f'<path fill="url(#f18-f)" d="{d.curve([(0,0),(.36,1.0),(.54,1.9),(.64,2.9),(.68,4.2),(.66,6),(.6,8),(.5,10.5),(.34,13),(.16,15),(0,16)])}"/>'
 +f("#4e565c",d.two([(1.55,13.1),(1.72,13.1),(1.64,14.6),(1.46,16.1),(1.3,16.1)]),.35)
 # diente, pliegue del ala, flaps y alerones
 +lineas(ink,d.l2([(4.48,9.4),(4.48,12.4)]),".75","1.1")
 +lineas(ink,d.l2([(2.15,11.75),(4.48,11.5),(6.45,11.3)],[(2.3,8.75),(4.45,9.85)],[(4.5,9.6),(6.45,10.6)],[(2.1,8.4),(2.1,12.6)],[(1.75,14.1),(1.75,16.7)],[(1.1,5.4),(1.55,6.3),(1.75,7.8)],[(.75,13.2),(1.65,13.2)],[(.8,9.2),(1.9,9.2)]),".5",".8")
 +lineas("#fff",d.l2([(2.25,8.35),(4.42,9.5)],[(4.55,9.25),(6.4,10.2)],[(1.95,14.3),(3.6,16.2)]),".7","1.2")
 +lineas("#fff",d.L((-.22,.5),(-.4,1.1),(-.58,2.0),(-.7,3.0),(-.76,3.95),(-1.0,4.45),(-1.37,5.1),(-1.72,5.9),(-1.97,6.8)),".65","1.2")
 # rejillas sobre las extensiones y boca del cañón en el morro
 +f("#31383c",d.two([(1.2,7.1),(1.75,7.1),(1.8,7.35),(1.2,7.35)]),.75)
 +f("#1b2023",d.P([(0,1.5),(.1,1.65),(.1,2.1),(0,2.2),(-.1,2.1),(-.1,1.65)]),.9)
 +lineas(ink,d.L((-.47,1.38),(0,1.25),(.47,1.38)),".5",".8")
 +cabina(d,[(0,2.75),(.36,3.25),(.5,4.0),(.5,4.8),(.3,5.65),(0,6.0)],ink,[(-.46,3.75),(0,3.5),(.46,3.75)],[(-.22,4.0),(-.31,4.9)])
 # derivas: van delante de los estabilizadores y se abren hacia fuera
 +f("#0a0d11",d.two([(1.6,12),(2.95,14.2),(2.95,15.4),(1.7,15.3)]),.28)
 +f'<path fill="#d3d7d9" stroke="{ink}" stroke-width=".9" d="{izq(fin)}"/><path fill="#757d82" stroke="{ink}" stroke-width=".9" d="{d.P(fin)}"/>'
 +lineas(ink,d.l2([(1.95,14.9),(2.1,13.4)]),".5",".7")
 +misil(d,6.62,9.5,12.5)+misil(d,-6.62,9.5,12.5))
h=hoja(d,"""F/A-18E Super Hornet (T2 occidental). Planta a escala: 12,3 px/m, largo 18,3 m, morro al norte.
     Identidad: extensiones del ala ENORMES y redondeadas junto a la cabina; ala poco inclinada
     con un diente a media envergadura y la línea por donde se pliega en el portaviones; derivas
     abiertas en V por delante de los estabilizadores; DOS toberas redondas, de color bronce;
     Sidewinder en las puntas y cuatro AMRAAM bajo el ala.
     Color, medido en fotos: gris claro MATE y liso de la Marina, sin manchas.""",
 ink,("#c2c7c9","#a9afb2"),("#8d9498","#a2a9ac"),("#979da0","#d9dcdd","#a0a6a9","#666d71"),.68,sil,c)
h=h.replace('</defs>','  '+lg("f18-b",((0,"#b7bcbe"),(.5,"#a6acaf"),(1,"#7f868a")))+'\n  '+lg("f18-t",((0,"#7d6f64"),(.35,"#b3a596"),(1,"#3c342e")))+'\n</defs>').replace('"#5f8ba3"','"#7f97a3"').replace('"#2c4858"','"#344650"').replace('"#101a21"','"#12191d"')
guarda("v-occ-2-caza.svg",h)
