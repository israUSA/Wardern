# Figuras de lado, mirando a la derecha. Píxeles propios: pies en y=0, arriba negativo, 92 de alto; se amplían con E.
E=1.3; N="#1c1a14"; NE="#24251f"; GO="#2a2a26"
def tn(c,f): return "#"+"".join("%02x"%max(0,min(255,round(int(c[i:i+2],16)*f))) for i in (1,3,5))
def pl(P): return "M"+"L".join(f"{x:g} {y:g}" for x,y in P)
def pt(P,c,b=1.5,ex=""): return f'<path fill="{c}" stroke="{N}" stroke-width="{b}" stroke-linejoin="round" {ex}d="{P if isinstance(P,str) else pl(P)+"Z"}"/>'
def tr(P,c,w,o=1,ex=""): return f'<path fill="none" stroke="{c}" stroke-width="{w:g}" stroke-opacity="{o}" stroke-linecap="round" stroke-linejoin="round" {ex}d="{pl(P)}"/>'
def ci(x,y,r,c,b=1.3,ry=None): return f'<ellipse cx="{x:g}" cy="{y:g}" rx="{r:g}" ry="{ry or r:g}" fill="{c}" stroke="{N}" stroke-width="{b}"/>'
def en(x,y,s,a=0): return f'<g transform="translate({x:g} {y:g}) rotate({a:g})">{s}</g>'
def tela(P,w,u,f=1):   # miembro o tronco con luz arriba a la izquierda y camuflaje
    c,manchas,dash=u; s=tr(P,N,w+3)+tr(P,tn(c,f),w)
    for k,m in enumerate(manchas): s+=tr([(x+(k-.5)*w*.34,y) for x,y in P],tn(m,f),w*.42,1,f'stroke-dasharray="{dash}" stroke-dashoffset="{k*5+2}" ')
    return s+tr([(x-w*.3,y-w*.1) for x,y in P],"#fff6d8",w*.2,.28)+tr([(x+w*.36,y+w*.06) for x,y in P],"#000",w*.2,.2)
def bota(P,w,c):  # caña sobre el pantalón y pie hacia delante
    (a,d),(x,y)=P[1],P[2]; q=.5; m=(x+(a-x)*q,y+(d-y)*q); n=(x+(a-x)*.12,y+(d-y)*.12)
    return tr([m,n],N,w+2.6)+tr([m,n],c,w-.4)+tr([(m[0]-w*.25,m[1]),(n[0]-w*.25,n[1])],"#fff6d8",1.6,.25)+pt([(x-4.5,y-4),(x+3.5,y-5),(x+5,y-1),(x+10,y+1.5),(x+10,y+4),(x-5,y+4)],c)

# ---------- fusiles: la empuñadura en el 0, el cañón hacia +x ----------
def m16():
    return (pt([(0,-2),(-4,-2.5),(-15,-3),(-15,4),(-13,4),(-3,1.2),(0,1)],NE,1)+pt([(-1,-3),(11,-3),(11,1.5),(-1,1.5)],NE,1)+pt([(0,1),(3,1),(1,8),(-2,8)],NE,1)+pt([(5,1),(9,1),(10.5,10),(6.5,10.5)],"#34352e",1)
      +pt([(11,-3.2),(26,-2.6),(26,1.4),(11,2)],"#30312a",1)+tr([(14,-2),(14,1)],"#6a6b60",.7)+tr([(18,-2),(18,1)],"#6a6b60",.7)+tr([(22,-2),(22,1)],"#6a6b60",.7)
      +tr([(26,-.8),(39,-.8)],N,2.4)+pt([(26,-1.5),(28,-7),(29.5,-1.5)],NE,.8)+tr([(0,-3),(1.5,-6.6),(9,-6.6),(10,-3)],N,1.9))
def m4():
    return (pt([(-11,-3),(-7,-3),(-7,2),(-11,4)],NE,1)+tr([(-7,-1.4),(0,-1.4)],N,2.6)+pt([(-1,-3),(11,-3),(11,1.5),(-1,1.5)],NE,1)+pt([(0,1),(3,1),(1,8),(-2,8)],NE,1)+pt([(5,1),(9,1),(11,10),(7,10.6)],"#34352e",1)
      +pt([(11,-3.2),(21,-3),(21,1.6),(11,2)],"#30312a",1)+tr([(21,-.8),(30,-.8)],N,2.4)+pt([(21,-1.5),(22.5,-6.5),(24,-1.5)],NE,.8)+pt([(2,-8),(8,-8),(8,-3.2),(2,-3.2)],NE,1)+ci(8,-5.6,1.5,"#a04a3a",.6)+pt([(14,-5.4),(19,-5.4),(19,-3),(14,-3)],"#b59a6a",.8))
def xm7():
    a="#b0956a"
    return (pt([(-12,-3.6),(-5,-3.6),(-5,1),(-12,4.5)],a,1)+tr([(-5,-1.4),(0,-1.4)],N,2.6)+pt([(-1,-3.6),(12,-3.6),(12,2),(-1,2)],a,1)+pt([(0,1.5),(3.4,1.5),(1.4,8.5),(-2,8.5)],tn(a,.8),1)+pt([(5,2),(10,2),(11,10),(6.5,10.6)],tn(a,.7),1)
      +pt([(12,-3.8),(25,-3.4),(25,1.6),(12,2.2)],a,1)+tr([(15,-.7),(23,-.7)],N,1.3,.7)+tr([(25,-.9),(28,-.9)],N,2.6)+pt([(28,-3.2),(41,-3.2),(41,1.6),(28,1.6)],tn(a,.72),1)
      +pt([(-1,-10.5),(5,-10.5),(6,-9.6),(13,-10.6),(13,-4.6),(6,-5),(5,-4),(-1,-4)],NE,1)+ci(13,-7.6,1.3,"#5d86a0",.6,2.8))
def ak(madera=False,freno=False,moderno=False):
    g="#9a5527" if madera else NE; h="#9a5527" if madera else "#34352e"; s=""
    s+=pt([(-11,-3.4),(-6,-3.2),(-6,2),(-11,4)],NE,1)+tr([(-6,-1),(0,-1)],N,2.8) if moderno else pt([(0,-2.2),(-14,-1),(-14.6,6),(-3,1.8),(0,1.4)],g,1)
    s+=pt([(-1,-3.6),(11,-3.4),(11,1.6),(-1,1.6)],NE,1)+pt([(0,1.4),(3,1.4),(1,8),(-2,8)],g if madera else NE,1)
    s+=pt("M5 1.4L9.4 1.4C10 6 12 10 15.5 12.5L11.5 15C7.5 12 5.4 7 5 1.4Z",("#43453d" if madera else "#4a3430" if not moderno else "#2d2e29"),1)
    s+=pt([(11,-3.6),(23,-3),(23,1),(11,2)],h,1)+tr([(23,-1),(34,-1)],N,2.4)+pt([(29,-1.4),(30,-6.6),(31.6,-6.6),(32,-1.4)],NE,.8)
    if madera: s+=tr([(11.5,-1),(22.5,-.8)],"#5e3013",.8)+pt([(34,-2.2),(37,-3),(36,1),(34,.6)],NE,.7)
    if freno or moderno: s+=pt([(33.5,-3),(39,-3),(39,1),(33.5,1)],NE,.8)
    if moderno: s+=tr([(0,-4.4),(22,-4.2)],N,1.6)+pt([(2,-10),(9,-10),(9,-4.8),(2,-4.8)],NE,1)+ci(9,-7.4,1.2,"#5d86a0",.6,2.2)+pt([(16,2),(18.4,2),(17.4,8),(15.4,8)],NE,.8)
    return s

# ---------- cabezas: el centro en 0,0 ----------
PIEL=("#c99770","#8d5f41","#dcae87")
def cara(p,barbijo=True,tapada=None):
    c=PIEL[p]; s=tr([(-1,5),(-2,11)],N,10)+tr([(-1,5),(-2,11)],tapada or tn(c,.8),7.4)+pt("M-5 -3C-5 -8 7 -8 7.6 -2L8.6 2L7.2 3L7 7.4C5 10.4 -1 10 -4 6Z",c if not tapada else tapada)
    if tapada: s+=pt([(1.5,-2.4),(7.6,-2.4),(7.8,1),(1.5,1)],c,.6)
    s+=ci(5.2,-.6,.9,N,0)
    if not tapada: s+=tr([(4,5.6),(6.8,5.6)],"#5a2f20",1)
    if barbijo: s+=tr([(-2.5,1),(1,8.6),(5.5,9)],N,1.3,.85)
    return s
def manchas(u,L):  # manchas del casco
    _,ms,_d=u; return "".join(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{ms[k%len(ms)]}"/>' for k,(x,y,a,b) in enumerate(L)) if ms else ""
LUZ='<path d="M-7.4 -4C-6 -10.4 0 -11.6 4 -10.4" fill="none" stroke="#fffbe6" stroke-width="2" stroke-opacity=".45" stroke-linecap="round"/>'
def c_pasgt(u): return pt("M-11.6 6C-12.4 -2 -11 -13.4 .6 -13.4C9.4 -13.4 11 -7 11 -2.6L13.4 -1.4L12 .2L3 -.4L2 4.4L-5 5.4L-7 7.6Z",u[0])+manchas(u,[(-2,-9,3.4,2.6),(6,-6.6,3,2.4),(-8,-2,2.4,3.4),(0,-3,3,1.8)])+LUZ
def c_ach(u,nvg=False):
    s=pt("M-10.4 3.4C-11.6 -4 -9.4 -13 .6 -13C9 -13 10.8 -7 10.8 -2.8L11.6 -1.6L3 -1.2L1.6 2.8L-6 3.8Z",u[0])+manchas(u,[(-3,-9,3,2),(5,-8,2.4,2),(-7,-3,2.2,2.8),(1,-4.4,2.6,1.6)])+LUZ
    if nvg: s+=ci(-1.6,2.6,3.6,"#4b4a35")+tr([(1,4.6),(6.8,6.4)],N,1.2)+pt([(8.6,-9.6),(12.6,-9.4),(13.4,-13),(19.4,-13.6),(20,-8.6),(14,-7.6),(10.6,-5.6)],NE,1)+ci(19.8,-11,1.3,"#6fa58c",.6,2.2)
    else: s+=tr([(-10,-3.4),(10.4,-5.4)],N,2)+pt([(3.6,-9.6),(11,-8.4),(11.8,-4),(4,-4.4)],"#3a3b36",1)+tr([(5.4,-7.6),(9.6,-7)],"#b9c4c0",1.3,.9)
    return s
def estrella5(x,y,r):
    P=[(x+(r if i%2==0 else r*.42)*math.sin(math.pi*i/5),y-(r if i%2==0 else r*.42)*math.cos(math.pi*i/5)) for i in range(10)]
    return f'<path d="{pl(P)}Z" fill="#c8202a" stroke="#f4f1e6" stroke-width="1" stroke-linejoin="round"/>'
def c_ssh(u): return pt("M-11.6 3C-11.6 -6 -9 -14.4 1 -14.4C10 -14.4 12.4 -6.4 12.6 -1.6L14 .4L-12.6 4.4Z","#7d8148")+'<path d="M-7.6 -4C-6 -11 -1 -12.6 3 -12" fill="none" stroke="#f4f6c8" stroke-width="2.6" stroke-opacity=".6" stroke-linecap="round"/>'+tr([(-11.4,2),(12.6,-1)],"#4e5230",1.2)+estrella5(4.6,-6.4,4.2)
def c_6b27(u): return pt("M-11 5.4C-12.4 -3 -10.6 -14 .6 -14C9.4 -14 11.4 -7.6 11.4 -2.4L12.4 -.8L3.4 -.4L2 5L-6 6.4Z",u[0])+manchas(u,[(-3,-10,3.4,2.2),(6,-8,2.6,2.4),(-8,-2,2.2,3),(0,-4,3.2,1.8)])+LUZ+tr([(-11,1),(2.4,-1.4),(11.4,-3)],N,1,.6)+estrella5(6.4,-6,3.4)
def c_6b47(u): return pt("M-10.6 3C-11.8 -4 -9.6 -13.4 .6 -13.4C9.2 -13.4 11 -7.4 11 -3L11.8 -1.8L3 -1.2L1.4 3L-6 4Z",u[0])+manchas(u,[(-4,-10,1.6,1.2),(-1,-7,1.8,1.2),(-7,-4,1.6,1.4),(-3,-2.4,1.6,1),(1.6,-11,1.6,1)])+LUZ+ci(-2,2.6,3.6,"#2f3229")+tr([(-10.4,-3),(4,-5.6)],N,2)+pt([(3,-11),(11.4,-9.6),(12.6,-4),(3.4,-4.6)],"#20221e",1)+tr([(5,-9),(10.4,-8)],"#8fb0a8",1.6,.95)

# ---------- soldado ----------
def soldado(S,pose,piel,radio=False):
    u=S["u"]; v=S["v"]; b=S["bota"]; kn=S.get("rodillera"); r=S["fusil"]; o=""
    if pose=="rodilla": ca,ho,cb=(-3,-27),(3,-52),(8,-65); LJ=[(1,-26),(18,-27),(17,-5)]; CE=[(-4,-25),(1,-6),(-13,-5)]
    elif pose=="apunta": ca,ho,cb=(-1,-46),(4,-71),(9,-84); LJ=[(3,-44),(13,-26),(13,-5)]; CE=[(-3,-44),(-8,-25),(-17,-5)]
    else: ca,ho,cb=(0,-46),(3,-71),(7,-85); LJ=[(2,-44),(14,-29),(21,-7)]; CE=[(-2,-44),(-3,-24),(-16,-8)]
    hx,hy=ho
    # pierna y brazo del fondo
    o+=tela(LJ,9.5,u,.78)+bota(LJ,9.5,tn(b,.8))
    if kn: o+=ci(LJ[1][0]+1.5,LJ[1][1],4.6,tn(kn,.85),1,5.4)
    apunta=pose!="avanza"
    if apunta: rx,ry,ra=hx+11,hy-1,-5; m1=(rx+17,ry+1); m2=(rx+1,ry+5)
    else: rx,ry,ra=hx+6,hy+15,-34; m1=(rx+15,ry-9); m2=(rx+1,ry+4)
    o+=tela([(hx+4,hy+3),(hx+14,hy+(13 if apunta else 15)),(m1[0]-1,m1[1]+2)],7.6,u,.78)
    # mochila
    if S.get("mochila"): 
        mx,my=hx-13,hy+1; o+=pt(f"M{mx-9} {my+3}Q{mx-9} {my-2} {mx-4} {my-2}L{mx+6} {my-1}L{mx+3} {my+23}L{mx-8} {my+22}Q{mx-11} {my+12} {mx-9} {my+3}Z",S["mochila"])+tr([(mx-9,my+10),(mx+4,my+11)],N,1,.6)+tr([(mx-6,my+1),(mx-7,my+8)],"#fff6d8",1.6,.3)
        if S.get("petate"): o+=tr([(mx-8,my-4),(mx+2,my-4)],N,9)+tr([(mx-8,my-4),(mx+2,my-4)],S["petate"],6.4)
        if radio: o+=tr([(mx-4,my),(mx-9,my-36)],N,1.5)
    # pierna de delante
    o+=tela(CE,10.5,u)
    o+=bota(CE,10.5,b) if pose!="rodilla" else tr([(-9,-5),(-15,-5)],N,12)+tr([(-9,-5),(-15,-5)],b,9.2)+pt([(-14,-9.6),(-20,-9),(-24,0),(-20,2),(-15,0)],b)
    if kn: o+=ci(CE[1][0]+(2 if pose!="rodilla" else 3),CE[1][1]+(0 if pose!="rodilla" else 1),4.8,kn,1,5.6)
    # tronco, chaleco y bolsas
    o+=tela([ca,(hx-1,hy+4)],19,u)
    L=lambda q,d:(ca[0]+(hx-ca[0])*q+d,ca[1]+(hy-ca[1])*q)
    if v: o+=pt([L(.12,-10.5),L(.12,10.5),L(.6,12),L(.98,9),L(1.06,2),L(1.04,-8),L(.6,-11)],v)+tr([L(.3,-8.6),L(.95,-7.6)],"#fff6d8",2,.28)
    o+=S["equipo"](L)
    # cabeza
    o+=en(cb[0],cb[1],cara(piel,S.get("barbijo",True),S.get("tapada"))+S["casco"](u),-4 if apunta else 2)
    # correa, fusil y brazo de delante
    if S.get("correa"): o+=tr([(hx-7,hy+3),(hx+2,hy+17),(rx+6,ry+4)],N,3.6)+tr([(hx-7,hy+3),(hx+2,hy+17),(rx+6,ry+4)],S["correa"],2.2)
    o+=en(rx,ry,r,ra)
    g=S.get("guante"); pc=g or PIEL[piel]
    o+=ci(*m1,3.4,tn(pc,.9),1.2)+tela([(hx-5,hy+4),(hx-3+(0 if apunta else -3),hy+17+(0 if apunta else 2)),(m2[0]-2,m2[1]+1)],8.4,u)+ci(*m2,3.6,pc,1.2)
    if S.get("parche"): o+=pt([(hx-7.4,hy+6),(hx-2.4,hy+6),(hx-2.4,hy+9.6),(hx-7.4,hy+9.6)],S["parche"],.6)
    return o
def bolsa(L,q,d,c,a=5.6,h=8): x,y=L(q,d); return pt([(x,y-h),(x+a,y-h),(x+a,y),(x,y)],c,1)+tr([(x+.6,y-h*.62),(x+a-.6,y-h*.62)],N,.8,.7)
def hoja(n,nota,S):
    P=[(-36,-24,"avanza",1,True),(30,-16,"apunta",2,False),(-5,14,"rodilla",0,False)]
    som="".join(f'<ellipse cx="{x+2}" cy="{y+1}" rx="{25 if p=="rodilla" else 23}" ry="6.5" fill="#0a0d0a" fill-opacity=".32"/>' for x,y,p,_,_r in P)
    fig="\n".join(en(x,y,soldado(S,p,k,ra)) for x,y,p,k,ra in P)
    guarda(n,f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
<!-- {nota}
     Figuras de lado y a escala aumentada: un soldado a escala de los vehículos no se leería. -->
<g id="unit"><g transform="translate(120 200) scale({E})">
{som}
{fig}
</g></g>
</svg>
''')

# ---------- las seis ----------
VO="#56603f"
def eq_alice(L):  # correaje verde sobre la arena
    s=tr([L(.98,-5),L(.2,-7)],N,4.4)+tr([L(.98,-5),L(.2,-7)],VO,3)+tr([L(.16,-10),L(.16,10)],N,6)+tr([L(.16,-10),L(.16,10)],VO,4)
    return s+bolsa(L,.04,3,VO,7,10)+bolsa(L,.06,-5,VO,6,8)+ci(*L(.02,-11),4.4,tn(VO,.9),1.2,5.4)
hoja("v-occ-1-infanteria.svg","""Infantería M16 (T1 occidental), Guerra del Golfo, 1991. Hecho con fotos.
     Identidad: uniforme y casco PASGT ancho en ARENA CON MANCHAS MARRONES, correaje VERDE que resalta
     encima, y M16A2 largo con asa de transporte.""",
 dict(u=("#d2bb8c",["#8f6440"],"6 9"),v=None,bota="#3a2d20",mochila=VO,petate="#6c7350",equipo=eq_alice,casco=c_pasgt,fusil=m16()))
GR="#8b8d7c"
def eq_molle(L): return tr([L(.5,-10),L(.5,11)],N,1,.5)+tr([L(.7,-9),L(.7,10)],N,1,.5)+"".join(bolsa(L,.1,d,tn(GR,f),5.4,9.5) for d,f in ((-7,.92),(-.6,.98),(5.8,1.04)))+pt([L(.8,1),L(.8,7),L(.62,7.4),L(.62,1)],"#3f4136",.8)
hoja("v-occ-2-infanteria.svg","""Infantería M4 (T2 occidental), Irak, 2006. Hecho con fotos.
     Identidad: uniforme pixelado GRIS VERDOSO, casco compacto con GAFAS negras encima, chaleco con
     placas, rodilleras y carabina M4 corta.""",
 dict(u=("#aeae9c",["#7d8573","#c9c5b0"],"2.5 3.5"),v=GR,bota="#b09768",mochila=tn(GR,.9),equipo=eq_molle,casco=c_ach,fusil=m4(),rodillera="#6d6f60",guante="#4a4c40",parche="#5d6350"))
CO="#8a7850"
def eq_plc(L): return tr([L(.55,-9),L(.55,10)],N,1,.5)+"".join(bolsa(L,.12,d,tn(CO,f),5.4,9) for d,f in ((-6,.9),(.4,1),(6.4,1.08)))+pt([L(.92,0),L(.92,6),L(.7,7),L(.7,0)],"#5b5136",.8)+tr([L(.85,3),L(1.2,-6)],N,1.2)
hoja("v-occ-3-infanteria.svg","""Infantería NGSW (T3 occidental), hoy. Hecho con fotos de la 101 Aerotransportada.
     Identidad: camuflaje PARDO Y VERDE, casco con cascos de radio y VISOR NOCTURNO levantado, y fusil
     M7 color arena con silenciador grueso y mira grande.""",
 dict(u=("#a08d62",["#64683f","#6d4f33"],"5 6"),v=CO,bota="#8d7145",mochila="#766a48",equipo=eq_plc,casco=lambda u:c_ach(u,True),fusil=xm7(),rodillera="#6f6040",guante="#5d5236",parche="#4c4a30"))
LO="#6f6a3f"
def eq_lifchik(L):
    x,y=L(.14,-11); s=tr([L(.14,-10),L(.14,10)],N,5)+tr([L(.14,-10),L(.14,10)],"#6b4426",3.2)+pt([L(.08,6),L(.08,10.5),L(.24,10.5),L(.24,6)],"#d8b04a",.8)
    return s+tr([L(1,-5),L(.6,-8)],LO,2.6)+tr([L(1.05,3),L(.75,6)],LO,2.6)+"".join(bolsa(L,.3,d,tn(LO,f),5.6,11.5) for d,f in ((-8,.9),(-1.6,1),(4.8,1.08)))
hoja("v-ori-1-infanteria.svg","""Infantería AKM (T1 oriental), soviéticos en Afganistán. Hecho con fotos.
     Identidad: uniforme LISO caqui ("afganka"), casco de acero redondo y BRILLANTE con la estrella,
     cinturón marrón de hebilla dorada, cargadores al pecho y AKM con MADERA.
     La estrella en el casco es licencia: en campaña solía ir sin ella.""",
 dict(u=("#a08f5c",[],"1"),v=None,bota="#2a231b",mochila="#7a7046",equipo=eq_lifchik,casco=c_ssh,fusil=ak(madera=True)))
FL="#5c6a42"
def eq_6b23(L): return tr([L(.62,-10),L(.62,11)],N,1.2,.6)+bolsa(L,.14,-7,tn(FL,.9),6.4,10)+bolsa(L,.14,.2,tn(FL,1),6.4,10)+bolsa(L,.14,7.2,tn(FL,1.08),4.6,8)+pt([L(1.1,-7),L(1.1,1),L(.94,4),L(.94,-9)],tn(FL,.85),.9)
hoja("v-ori-2-infanteria.svg","""Infantería AK-74 (T2 oriental), Rusia, años 2000. Hecho con fotos.
     Identidad: camuflaje "Flora" VERDE CON MANCHAS pardas, casco de tela alto, chaleco verde con cuello
     y AK-74M toda negra con freno de boca grueso.
     La estrella del casco es para distinguir el bando; el real no la lleva.""",
 dict(u=("#8c9a62",["#4d5c35","#6e5836"],"7 6"),v=FL,bota="#211f1a",mochila="#4f5b3a",equipo=eq_6b23,casco=c_6b27,fusil=ak(freno=True)))
RA="#4a543e"
def eq_rat(L): return tr([L(.5,-10),L(.5,11)],N,1,.6)+tr([L(.72,-9),L(.72,10)],N,1,.6)+"".join(bolsa(L,.1,d,tn(RA,f),5.4,10) for d,f in ((-7,.92),(-.6,1.04),(5.8,1.14)))+en(*L(.68,-4),estrella5(0,0,3.6))
hoja("v-ori-3-infanteria.svg","""Infantería Ratnik (T3 oriental), Rusia hoy. Hecho con fotos.
     Identidad: verde oscuro PIXELADO, cara tapada con PASAMONTAÑAS negro, gafas sobre el casco,
     rodilleras, guantes negros, CORREA OCRE y AK-12 con mira.
     La estrella del chaleco es para distinguir el bando.""",
 dict(u=("#6b7752",["#39452f","#8d9168"],"2.2 3"),v=RA,bota="#1d1c19",mochila="#3f4834",equipo=eq_rat,casco=c_6b47,fusil=ak(moderno=True),rodillera="#2c3027",guante="#23241f",tapada="#23251f",barbijo=False,correa="#c2963f"))
