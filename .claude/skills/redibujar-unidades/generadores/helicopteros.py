A=1.3  # el cuerpo, un 30 % más ancho que el real: a 40 px se pierde si no
class H(D):
    def X(s,m): return round(128+m*s.k*A,1)
f=lambda c,p,o=1,e="":f'<path fill="{c}" fill-opacity="{o}" {e}d="{p}"/>'
def st(ink,w=.8): return f'stroke="{ink}" stroke-width="{w}" stroke-linejoin="round" '
def caja(d,x0,x1,y0,y1): return d.P([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
def dos(d,x0,x1,y0,y1): return caja(d,x0,x1,y0,y1)+" "+caja(d,-x1,-x0,y0,y1)
def tubo(d,x,y0,y1,w,col,ink,punta=None):  # cohetera o misil visto desde arriba, a los dos lados
    r=""
    for s in (1,-1):
        c=s*x
        r+=f'<rect x="{d.X(c-w)}" y="{d.Y(y0)}" width="{round(2*w*d.k*A,1)}" height="{round((y1-y0)*d.k,1)}" rx="{round(w*d.k*.8,1)}" fill="{col}" {st(ink,.7)}/>'
        if punta: r+=f'<rect x="{d.X(c-w)}" y="{d.Y(y0)}" width="{round(2*w*d.k*A,1)}" height="{round(.28*d.k,1)}" rx="{round(w*d.k*.7,1)}" fill="{punta}"/>'
    return r
def palas(d,yc,R,n,a0,cuerda,col,tip,recta=True):
    cx,cy=128,d.Y(yc); L=R*d.k; w=cuerda*d.k*.42; b=s=""
    for i in range(n):
        a=a0+i*360/n
        forma=f"M-{w*.45:.1f} -6 L-{w:.1f} -{L*.2:.1f} L-{w:.1f} -{L*.94:.1f} "+(f"L{w:.1f} -{L:.1f} " if not recta else f"L-{w:.1f} -{L:.1f} L{w:.1f} -{L:.1f} ")+f"L{w:.1f} -{L*.2:.1f} L{w*.45:.1f} -6 Z"
        s+=f'<path transform="translate({cx+5},{cy+7}) rotate({a:.1f})" d="{forma}"/>'
        b+=(f'<g transform="translate({cx},{cy}) rotate({a:.1f})"><path fill="{col}" stroke="#14171a" stroke-width=".8" stroke-linejoin="round" d="{forma}"/>'
            f'<path fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8" d="M-{w*.55:.1f} -{L*.22:.1f} V-{L*.93:.1f}"/>'
            f'<path fill="{tip}" d="M-{w*.9:.1f} -{L*.9:.1f} L{w*.9:.1f} -{L*.9:.1f} L{w*.9:.1f} -{L*.945:.1f} L-{w*.9:.1f} -{L*.945:.1f} Z"/></g>')
    return s,b
def heli(n,p,k,top,nota,ink,base,manchas,opm,B,naves,W,T,yc,R,np,a0,cuerda,tip,cola,bajo,sobre,encima,recta=True,buje=.42,pala="#33383b"):
    d=H(k,top,p); cuerpo=d.sim(B) if isinstance(B,list) else B
    piezas=[d.two(W)]+([d.two(naves)] if naves else [])+[T(d)]
    sil=" ".join([cuerpo]+piezas); sh,bl=palas(d,yc,R,np,a0,cuerda,pala,tip,recta); cy=d.Y(yc)
    w=max(a for a,_ in B)
    uds=' gradientUnits="userSpaceOnUse"'
    sombra=lambda i,x0,x1:f'<linearGradient id="{p}-{i}"{uds} x1="{d.X(x0)}" y1="0" x2="{d.X(x1)}" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".32" stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>'
    h=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
<!-- {nota} -->
<defs>
  {sombra("s",-w,w)}
  {lg(p+"-a",((0,"#fff"),(1,"#fff")))}
  {lg(p+"-c",((0,"#8fa9b3"),(.35,"#3b5058"),(1,"#131a1e")),.1,0,.8,.7)}
  <clipPath id="{p}-k"><path d="{sil}"/></clipPath>
</defs>
<g id="unit">
  <g fill="#0a0d11" opacity=".26"><path transform="translate(5,7)" d="{sil}"/>{sh}</g>
  <path fill="none" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round" d="{sil}"/>
  {cola(d,ink)}{bajo(d,ink)}
  <g clip-path="url(#{p}-k)"><path fill="{base}" d="{sil}"/>{"".join(f(c,d.P(q),opm) for c,q in manchas)}</g>
  {"".join(f("#fff",d.P(d.m(q,-1)),.16)+f("#000",d.P(q),.2) for q in [W]+([naves] if naves else []))}
  <path fill="none" stroke="{ink}" stroke-width=".9" stroke-linejoin="round" d="{" ".join(piezas)}"/>
  <path fill="url(#{p}-s)" stroke="{ink}" stroke-width="1" stroke-linejoin="round" d="{cuerpo}"/>
  {sobre(d,ink)}
  <circle cx="128" cy="{cy}" r="{round(R*k,1)}" fill="#dfe6ea" fill-opacity=".1"/>
  <g opacity=".66">{bl}</g>
  <circle cx="128" cy="{cy}" r="{round(buje*k,1)}" fill="#4a5053" stroke="#14171a" stroke-width="1"/><circle cx="127.2" cy="{cy-.8}" r="{round(buje*k*.45,1)}" fill="#8b9295"/>
  {encima(d,ink)}
</g>
</svg>
'''.replace("  "+lg(p+"-a",((0,"#fff"),(1,"#fff")))+"\n","")
    guarda(n,h)
def vid(d,pts,ink): return f'<path fill="url(#{d.p}-c)" {st(ink,.9)}d="{d.P(pts)}"/>'
def simm(R): return R+[(-a,b) for a,b in R[::-1]]
def brillo(d,*l): return f'<path fill="none" stroke="#e3f1f6" stroke-opacity=".75" stroke-width="1.1" stroke-linecap="round" d="{" ".join(d.L(*q) for q in l)}"/>'
def rcola(d,x,yc,R,ink):  # rotor de cola, de canto
    return f'<path fill="#33383b" stroke="#14171a" stroke-width=".6" d="{d.P([(x-.06,yc-R),(x+.06,yc-R),(x+.1,yc),(x+.06,yc+R),(x-.06,yc+R),(x-.1,yc)])}"/><path stroke="#14171a" stroke-width="2.2" d="{d.L((0,yc),(x,yc))}"/>'
nada=lambda d,ink:""

# ---------- AH-1F Cobra ----------
heli("v-occ-1-helicoptero.svg","ah1",16.2,24,"""AH-1F Cobra (T1 occidental). Planta a escala sobre plano: 16,2 px/m, morro al norte.
     Identidad: el más FINO de todos (1 m de ancho); rotor de solo DOS palas muy anchas;
     patines en vez de ruedas; cajas de cuatro tubos TOW en las puntas del ala; cabina larga de
     cristales planos. Gris carbón casi negro, ajustado a
     ojo con fotos: la misma pintura que los Apache; palas más claras.""","#0c0e0d","#40443c",[],1,
 [(0,0),(.26,.02),(.34,.3),(.4,.9),(.48,1.7),(.5,3),(.5,6.6),(.42,8),(.3,10),(.16,12.4),(.1,13.5),(0,13.6)],None,
 [(.4,4.0),(1.45,4.15),(1.45,5.0),(.4,5.2)],
 lambda d:d.two([(.2,9.45),(1.15,9.55),(1.2,10.0),(.2,10.2)]),4.43,6.6,2,58,.72,"#c8a53a",
 lambda d,ink:rcola(d,.42,12.8,1.25,ink),
 lambda d,ink:(f'<path fill="none" stroke="#1a1d1c" stroke-width="2.6" stroke-linecap="round" d="{d.l2([(.98,2.0),(.98,5.8)],[(.4,2.9),(.98,2.9)],[(.4,4.9),(.98,4.9)])}"/>'
   +tubo(d,1.4,3.5,5.6,.13,"#4d524a",ink,"#1b1d14")+tubo(d,1.72,3.5,5.6,.13,"#4d524a",ink,"#1b1d14")+f'<path stroke="#1b1d14" stroke-width="2.2" stroke-linecap="round" d="{d.L((0,.1),(0,-.75))}"/>'),
 lambda d,ink:(vid(d,simm([(0,.95),(.24,1.0),(.36,1.6),(.4,2.4),(.38,3.5),(.2,3.9)]),ink)+lineas("#8f9690",d.L((-.33,1.7),(.33,1.7))+" "+d.L((-.38,2.55),(.38,2.55))+" "+d.L((0,.95),(0,1.7)),".9","1.1")+brillo(d,[(-.2,1.9),(-.22,2.4)],[(-.22,2.75),(-.2,3.4)])
   +f("#15171a",dos(d,.22,.42,5.6,6.5),.8)+f("#1f2221",d.sim([(.12,.15),(.2,.35),(.2,.7),(0,.75)]))
   +lineas(ink,d.L((-.5,6.6),(.5,6.6))+" "+d.L((-.33,9.4),(.33,9.4)),".55",".8")),nada,pala="#7d8486")

# ---------- Apache A y E ----------
def apache(n,p,nota,ink,base,acento,domo):
    def bajo(d,ink):
        r=f'<path stroke="#15171a" stroke-width="2.4" stroke-linecap="round" d="{d.L((0,.6),(0,-.7))}"/>'+tubo(d,1.12,3.35,4.2,.15,"#1c1f20",ink)
        for x in (1.72,2.42):
            r+=tubo(d,x-.15,4.15,5.9,.1,"#2e3234",ink,"#d9b23c")+tubo(d,x+.15,4.15,5.9,.1,"#2e3234",ink,"#d9b23c")
        return r+(tubo(d,2.86,4.6,5.9,.06,"#c9cdc9",ink) if domo else "")
    def sobre(d,ink):
        return (vid(d,simm([(0,1.35),(.42,1.5),(.58,2.0),(.6,2.5)]),ink)+vid(d,simm([(0,2.62),(.6,2.62),(.62,3.2),(.45,3.75),(0,3.8)]),ink)
          +lineas(acento,d.L((0,1.35),(0,2.5))+" "+d.L((-.62,3.15),(.62,3.15))+" "+d.L((-.3,1.42),(-.3,2.5))+" "+d.L((.3,1.42),(.3,2.5)),".85","1")+brillo(d,[(-.45,1.95),(-.46,2.35)],[(-.46,2.75),(-.46,3.1)])
          # torreta de sensores del morro: dos bultos, la seña del Apache
          +f'<circle cx="128" cy="{d.Y(.3)}" r="5.2" fill="#25292a" stroke="{ink}" stroke-width=".8"/><circle cx="{d.X(-.16)}" cy="{d.Y(.2)}" r="1.6" fill="#8fb0bd"/><rect x="{d.X(.04)}" y="{d.Y(.1)}" width="3.4" height="3.6" rx="1" fill="#c07a35"/>'
          +f("#121415",dos(d,.98,1.38,7.5,8.15),.95)+f("#101213",dos(d,1.02,1.36,3.95,4.2),.9)
          +lineas(ink,d.l2([(.95,5.9),(1.42,5.9)],[(.95,4.3),(.95,7.6)],[(.35,6.3),(.35,7.5),(0,7.5)],[(.35,6.3),(0,6.3)],[(.42,9.9),(0,9.9)],[(.34,11.8),(0,11.8)]),".6",".8"))
    def encima(d,ink):
        if not domo: return ""
        y=d.Y(4.9); r=round(.78*d.k,1)
        return f'<circle cx="130" cy="{y+3}" r="{r}" fill="#0a0d11" fill-opacity=".35"/><circle cx="128" cy="{y}" r="{r}" fill="#5a5f61" stroke="{ink}" stroke-width="1.1"/><circle cx="128" cy="{y}" r="{round(r*.72,1)}" fill="none" stroke="{ink}" stroke-opacity=".4" stroke-width=".8"/><ellipse cx="124.6" cy="{y-3.6}" rx="4.6" ry="3.2" fill="#fff" fill-opacity=".4"/>'
    heli(n,p,13.9,34,nota,ink,base,[],1,
     [(0,0),(.34,.05),(.44,.5),(.5,1.0),(.8,1.4),(.9,2.2),(.92,4.8),(.86,6.8),(.66,8.2),(.48,9.4),(.34,12),(.24,14.2),(.15,15),(0,15.1)],
     [(.8,3.9),(1.2,3.85),(1.46,4.2),(1.46,7.9),(1.3,8.15),(.8,8.1)],[(1.3,4.75),(2.72,4.85),(2.72,5.75),(1.3,5.95)],
     lambda d:d.two([(.15,13.85),(1.7,13.95),(1.8,14.2),(1.75,14.8),(.15,15.0)]),4.9,6.75,4,45,.56,"#c8a53a",
     lambda d,ink:rcola(d,-.75,13.7,1.35,ink)+f'<path stroke="#33383b" stroke-width="2" d="{d.L((-.95,12.9),(-.55,14.5))}"/>',bajo,sobre,encima,recta=False,buje=.5,pala="#7d8486")
apache("v-occ-2-helicoptero.svg","ah64","""AH-64A Apache (T2 occidental). Planta a escala sobre plano: 13,9 px/m, morro al norte.
     Identidad: CUATRO palas con la punta en flecha; motores en dos góndolas a los lados;
     torreta de sensores en el morro; dieciséis Hellfire bajo el ala; plano de cola ancho. SIN
     radar sobre el rotor: eso es del AH-64E. Color, ajustado a ojo con fotos: gris carbón CASI
     NEGRO (el verde FS 34031 del Ejército es tan oscuro que se ve negro); palas más claras.""","#0c0e0e","#3d403c","#8f9690",False)
apache("v-occ-3-helicoptero.svg","ah64e","""AH-64E Guardian (T3 occidental). Planta a escala sobre plano: 13,9 px/m, morro al norte.
     Identidad: el Apache con el RADAR Longbow, el disco que va encima del rotor, y Stinger en
     las puntas del ala. Gris carbón casi negro, como en las fotos.""","#0a0c0e","#34383b","#8b9397",True)

# ---------- Mi-24D ----------
heli("v-ori-1-helicoptero.svg","mi24",12.6,36,"""Mi-24D Hind (T1 oriental). Planta a escala sobre plano: 12,6 px/m, morro al norte.
     Identidad: DOS cabinas de burbuja, una detrás de otra; cuerpo ancho (lleva ocho
     soldados); alas de verdad, grandes y hacia atrás, con cuatro coheteras y los Shturm en las
     puntas; dos filtros redondos delante del rotor; CINCO palas. Arena y verde, con estrellas.""","#1e2115","#c0ac78",
 [("#5c754a",[(-1.5,.2),(.3,-.2),(.5,1.5),(-.4,2.6),(-1.4,2.2)]),("#5c754a",[(1.4,3.0),(.1,3.7),(-.2,5.2),(.6,6.2),(3.0,6.6),(3.2,9),(1.5,8.2),(1.3,5)]),("#5c754a",[(-3.8,6.2),(-2,6.4),(-1.6,8.0),(-2.4,9),(-3.8,9)]),("#5c754a",[(-1.2,7.6),(.2,8.2),(.5,10.4),(-.1,12),(-1,11)]),("#5c754a",[(.5,12.6),(-.5,13.4),(-2,14),(-2,15.2),(.2,15.0),(.5,16.6)])],.95,
 [(0,0),(.4,.1),(.66,.7),(.86,1.8),(.98,3.2),(1.04,5),(1.04,7.2),(.9,8.6),(.55,10),(.42,12),(.28,14.6),(.2,16.6),(.1,17.2),(0,17.3)],None,
 [(.9,6.1),(3.3,7.0),(3.3,8.0),(.9,8.5)],lambda d:d.two([(.15,14.2),(1.65,14.45),(1.65,15.05),(.15,15.3)]),6.3,7.6,5,-33,.58,"#c9c4a5",
 lambda d,ink:rcola(d,-.62,16.1,1.45,ink),
 lambda d,ink:(f'<path stroke="#1b1d14" stroke-width="2.4" stroke-linecap="round" d="{d.L((0,.2),(0,-.7))}"/>'
   +tubo(d,1.65,5.6,8.4,.22,"#6f7a58",ink,"#23261b")+tubo(d,2.45,5.8,8.6,.22,"#6f7a58",ink,"#23261b")+tubo(d,3.22,5.7,8.4,.08,"#5d6a4b",ink)+tubo(d,3.5,5.7,8.4,.08,"#5d6a4b",ink)),
 lambda d,ink:("".join(f'<ellipse cx="128" cy="{d.Y(y)}" rx="{round(a*d.k*A,1)}" ry="{round(b*d.k,1)}" fill="url(#mi24-c)" stroke="{ink}" stroke-width="1"/>' for y,a,b in ((1.45,.5,.72),(3.0,.6,.78)))
   +lineas("#d8cfa8",d.L((-.48,1.4),(.48,1.4))+" "+d.L((-.58,2.95),(.58,2.95))+" "+d.L((0,.75),(0,2.15)),".85","1")+brillo(d,[(-.26,1.0),(-.34,1.3)],[(-.32,2.5),(-.42,2.8)])
   +"".join(f'<circle cx="{d.X(x)}" cy="{d.Y(4.6)}" r="5.2" fill="#5f6a4a" stroke="{ink}" stroke-width=".9"/><circle cx="{d.X(x)-1}" cy="{d.Y(4.6)-1.2}" r="2" fill="#b7bd98"/>' for x in (-.44,.44))
   +f("#17190f",dos(d,.82,1.04,7.0,7.8),.9)+lineas(ink,d.L((-1.0,8.0),(1.0,8.0))+" "+d.L((-.5,10.2),(.5,10.2))+" "+d.L((-.35,13),(.35,13))+" "+d.l2([(1.0,8.1),(3.3,7.75)]),".5",".8")
   +estrella(d.X(-1.98),d.Y(7.72),7.5)+estrella(d.X(1.98),d.Y(7.72),7.5)),nada)

# ---------- Mi-28N y NM ----------
def mi28(n,p,nota,ink,base,manchas,acento,domo):
    def bajo(d,ink):
        r=f'<path stroke="#15171a" stroke-width="2.4" stroke-linecap="round" d="{d.L((0,.8),(0,-.6))}"/>'+tubo(d,.98,3.4,4.3,.16,"#1c1f20",ink)+tubo(d,1.75,4.85,7.0,.22,"#5f6850",ink,"#1d2018")
        for i in range(4 if not domo else 3): r+=tubo(d,2.22+i*.2,4.8,6.9,.075,"#77815f",ink)
        return r+(tubo(d,2.92,5.1,6.7,.07,"#d3d6d0",ink,"#8a2f24") if domo else "")
    def sobre(d,ink):
        return (vid(d,simm([(0,1.55),(.36,1.65),(.5,2.1),(.5,2.5),(0,2.5)]),ink)+vid(d,simm([(0,2.72),(.52,2.72),(.54,3.35),(.4,3.8),(0,3.85)]),ink)
          +lineas(acento,d.L((0,1.55),(0,2.5))+" "+d.L((-.53,3.2),(.53,3.2))+" "+d.L((0,2.72),(0,3.2)),".85","1")+brillo(d,[(-.36,1.95),(-.38,2.35)],[(-.38,2.85),(-.4,3.15)])
          +f'<ellipse cx="128" cy="{d.Y(.35)}" rx="{round(.26*d.k*A,1)}" ry="{round(.42*d.k,1)}" fill="{"#2a2d2b" if not domo else "#3a3d3a"}" stroke="{ink}" stroke-width=".8"/>'
          +"".join(f'<circle cx="{d.X(x)}" cy="{d.Y(4.75)}" r="4.4" fill="{base}" stroke="{ink}" stroke-width=".9"/><circle cx="{d.X(x)-1}" cy="{d.Y(4.75)-1.2}" r="1.6" fill="#fff" fill-opacity=".5"/>' for x in (-1.12,1.12))
          +f("#111312",dos(d,1.0,1.32,8.1,8.85),.95)+lineas(ink,d.l2([(.9,4.7),(.9,7.0),(.7,9.0)],[(.9,6.9),(0,6.9)],[(.56,9.3),(0,9.3)],[(.36,13.2),(0,13.2)]),".55",".8")
          +estrella(d.X(-1.15),d.Y(7.3),7.5)+estrella(d.X(1.15),d.Y(7.3),7.5))
    def encima(d,ink):
        if not domo: return ""
        y=d.Y(5.44); r=round(.66*d.k,1)
        return f'<circle cx="130.5" cy="{y+3.5}" r="{r}" fill="#0a0d11" fill-opacity=".35"/><circle cx="128" cy="{y}" r="{r}" fill="#b5a88a" stroke="{ink}" stroke-width="1.1"/><circle cx="125.4" cy="{y-2.8}" r="{round(r*.38,1)}" fill="#fff" fill-opacity=".5"/>'
    heli(n,p,12.9,36,nota,ink,base,manchas,.95,
     [(0,0),(.2,.05),(.26,.6),(.42,1.0),(.7,1.6),(.74,3.1),(.76,4.5),(.92,4.8),(.92,6.9),(.64,9.0),(.54,9.3),(.4,12.5),(.28,15),(.3,15.8),(.2,16.6),(0,17.0)],
     [(.7,4.5),(1.2,4.4),(1.42,4.75),(1.42,8.5),(1.25,8.95),(.7,8.95)],[(1.3,5.2),(2.75,5.45),(2.75,6.4),(1.3,6.8)],
     lambda d:d.P([(.2,16.1),(1.85,16.2),(1.8,16.85),(.2,16.75)]),5.44,7.4,5,-20,.6,"#c9c4a5",
     lambda d,ink:rcola(d,-.72,15.6,1.5,ink)+f'<path stroke="#33383b" stroke-width="2" d="{d.L((-.95,14.6),(-.5,16.6))}"/>',bajo,sobre,encima,recta=True,buje=.46)
M=lambda c:[(c,[(-1,.8),(.2,1.0),(.5,2.2),(-.2,3.2),(-1.2,2.6)]),(c,[(1.8,3.9),(.2,4.6),(.1,6.0),(1.0,6.7),(3,6.2),(3,5)]),(c,[(-3,5),(-1.5,5.2),(-1.0,7.4),(-1.8,9),(-3,7)]),(c,[(1.6,7.6),(.2,7.9),(-.4,9.4),(.1,10.8),(.9,10.2),(1.6,9)]),(c,[(-.8,11.2),(.2,11.8),(.5,13.4),(-.2,14.2),(-.8,13.4)]),(c,[(0,15.2),(2,16),(2,17),(.6,17.2)])]
mi28("v-ori-2-helicoptero.svg","mi28n","""Mi-28N (T2 oriental). Planta a escala sobre plano: 12,9 px/m, morro al norte.
     Identidad: morro con radomo en punta y cabinas de cristales PLANOS, no burbujas; cinco
     palas; motores en góndolas separadas del cuerpo, con un filtro redondo delante; plano de
     cola solo a un lado; tubos Ataka en las puntas. Camuflaje verde y ocre, con estrellas.""","#1b1f14","#a5a36c",M("#4f6a42"),"#cfd2ae",False)
mi28("v-ori-3-helicoptero.svg","mi28nm","""Mi-28NM (T3 oriental). Planta a escala sobre plano: 12,9 px/m, morro al norte.
     Identidad: el Mi-28 con la BOLA del radar encima del rotor (en las fotos del NM, beis), e
     Igla en las puntas del ala. Camuflaje verde oscuro y gris, con estrellas.""","#141812","#73846a",M("#414f43"),"#bac4b2",True)
