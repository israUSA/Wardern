# Los ojos de la flota: E-2D Hawkeye, Ka-31, MH-60R y Ka-27PL, más sus torpedos.
# Reutiliza lo de drones.py y helicopteros.py: los carga solo hasta su primer dibujo.
import pathlib
for _g,_fin in (("drones","# ---------- RQ-2"),("helicopteros","# ---------- AH-1F")):
    exec(pathlib.Path(f".claude/skills/redibujar-unidades/generadores/{_g}.py").read_text(encoding="utf8").split(_fin)[0],globals())

# ---------- E-2D Hawkeye ----------
d=D(9.5,44,"e2d")
W=[(0,5.0),(3.0,5.0),(12.0,6.0),(12.25,6.5),(12.0,7.55),(3.0,8.7),(0,8.8)]
T=[(0,14.6),(3.9,15.0),(4.05,15.3),(4.0,16.4),(0,16.7)]
F=[(0,0),(.55,.25),(.95,.95),(1.12,2.1),(1.15,5),(1.12,9),(.95,12),(.7,14.6),(.45,16.6),(.2,17.4),(0,17.5)]
nac=[(2.72,3.1),(3.72,3.1),(3.9,3.9),(3.85,8.2),(3.5,9.9),(2.94,9.9),(2.6,8.2),(2.55,3.9)]
sil,c=base(d,W,T,F,INK)
sil+=" "+d.two(nac)
der=lambda x:[(x-.13,14.3),(x+.13,14.3),(x+.13,17.3),(x-.13,17.3)]
c+="".join(f'<path fill="{k}" stroke="{INK}" stroke-width=".8" d="{d.P(d.m(nac,s))}"/>' for s,k in ((-1,"#c6cfd3"),(1,"#97a3a9")))
c+="".join(f'<path fill="#2a2f32" stroke="#14171a" stroke-width=".5" transform="translate({d.X(s*3.22)},{d.Y(2.75)}) rotate({i*180/4+22})" d="M-1.5 -4 L-1.9 -17 L0 -19.5 L1.9 -17 L1.5 -4 L1.5 4 L1.9 17 L0 19.5 L-1.9 17 L-1.5 4 Z" opacity=".78"/>' for s in (-1,1) for i in range(4))
c+="".join(f'<circle cx="{d.X(s*3.22)}" cy="{d.Y(2.75)}" r="4.6" fill="#e9edee" stroke="{INK}" stroke-width=".9"/>' for s in (-1,1))
c+=(cabina(d,[(0,.8),(.5,.95),(.8,1.45),(.78,1.95),(0,2.05)],INK,((-.8,1.5),(0,1.25),(.8,1.5)),((-.45,1.25),(-.6,1.6)))
 +lineas("#4b565c",d.l2([(1.2,8.1),(11.8,7.05)],[(5.6,5.45),(5.6,8.3)],[(8.4,5.75),(8.4,7.9)],[(1.0,11.6),(0,11.6)],[(.4,16.0),(3.9,15.95)]),".55",".8")
 +lineas("#fff",d.l2([(4.2,5.3),(11.8,6.15)]),".8","1.3")
 +"".join(f'<path fill="#dfe5e7" stroke="{INK}" stroke-width=".9" d="{d.P(d.m(der(x),s))}"/>' for x in (1.55,3.95) for s in (-1,1))
 +"".join(f'<path fill="#b3261e" d="{d.P(d.m([(6.2,5.35),(7.6,5.5),(7.6,5.9),(6.2,5.75)],s))}"/>' for s in (-1,1)))
# el plato: 7,3 m, con su franja oscura en cruz
cy=d.Y(9.6); r=round(3.66*d.k,1)
c+=(f'<circle cx="133" cy="{cy+7}" r="{r}" fill="#0a0d11" fill-opacity=".34"/><circle cx="128" cy="{cy}" r="{r}" fill="#eef1f1" stroke="{INK}" stroke-width="1.7"/>'
 f'<circle cx="128" cy="{cy}" r="{r*.86:.1f}" fill="none" stroke="{INK}" stroke-opacity=".35" stroke-width=".9"/>'
 f'<g transform="rotate(28 128 {cy})"><rect x="{128-r*.98:.1f}" y="{cy-5.2}" width="{r*1.96:.1f}" height="10.4" rx="4" fill="#5e6b72"/><path stroke="#fff" stroke-opacity=".5" stroke-width="1" d="M{128-r*.9:.1f} {cy-3} H{128+r*.9:.1f}"/></g>'
 f'<circle cx="128" cy="{cy}" r="6.5" fill="#cfd6d9" stroke="{INK}" stroke-width=".9"/><ellipse cx="116" cy="{cy-17}" rx="11" ry="6" fill="#fff" fill-opacity=".75" transform="rotate(-32 116 {cy-17})"/>')
pone(d,"v-occ-2-awacs.svg","""E-2D Hawkeye (radar volador occidental). Planta a escala: 9,5 px/m, envergadura 24,6 m, morro
     al norte. Identidad: el PLATO de 7,3 m girando sobre el lomo; ala recta y larga; dos turbohélices
     de ocho palas; cola con CUATRO derivas. Gris claro de la Marina, ajustado a ojo con fotos.""",GR,sil,c,1.15)

# ---------- MH-60R Seahawk ----------
def bajo60(d,ink): return tubo(d,1.62,4.3,7.0,.16,"#dfe3e1",ink,"#c96a2b")
def sobre60(d,ink):
    return (vid(d,simm([(0,.95),(.5,1.05),(.82,1.6),(.86,2.35),(0,2.3)]),ink)+lineas("#c3ccd0",d.L((0,.95),(0,2.3))+" "+d.l2([(.45,1.05),(.48,2.32)]),".9","1.1")+brillo(d,[(-.62,1.4),(-.7,1.95)],[(-.2,1.2),(-.22,1.9)])
      +f'<circle cx="128" cy="{d.Y(.25)}" r="4.2" fill="#23282a" stroke="{ink}" stroke-width=".8"/><circle cx="126.9" cy="{d.Y(.2)}" r="1.4" fill="#8fb0bd"/>'
      +f("#1a1e20",dos(d,.38,.78,3.55,3.8),.95)+f("#1a1e20",dos(d,.45,.8,7.0,7.5),.95)
      +lineas(ink,d.l2([(.3,3.5),(.3,7.6),(0,8.0)],[(.86,3.4),(.9,7.0)],[(.62,9.6),(0,9.6)],[(.4,12),(0,12)]),".6",".8"))
heli("v-occ-2-helicoptero-asw.svg","mh60",11.9,54,"""MH-60R Seahawk (antisubmarino occidental). Planta a escala: 11,9 px/m, morro al norte.
     Identidad frente al Apache: cuerpo ANCHO de transporte, gris de la Marina; cabina de cristales
     de lado a lado; cuatro palas; plano de cola grande; dos torpedos Mk 54 claros a los costados.
     Color ajustado a ojo con fotos.""","#23292c","#7b868b",[("#8d989c",[(-1.2,2.4),(1.2,2.4),(1.0,7.6),(-1.0,7.6)])],1,
 [(0,0),(.4,.1),(.72,.6),(.98,1.4),(1.12,2.4),(1.16,5),(1.12,7.4),(.86,8.9),(.55,10.4),(.38,12.6),(.28,14.6),(.16,15.3),(0,15.4)],None,
 [(1.0,4.7),(1.78,4.8),(1.78,5.6),(1.0,5.8)],
 lambda d:d.two([(.2,13.2),(2.1,13.35),(2.2,13.6),(2.15,14.55),(.2,14.75)]),4.65,8.18,4,45,.62,"#d8c27a",
 lambda d,ink:rcola(d,.62,14.9,1.65,ink),bajo60,sobre60,nada,recta=False,buje=.55,pala="#4b5255")

# ---------- Ka-27 y Ka-31: la misma familia, rotores coaxiales ----------
def kamov(n,p,nota,ink,base,manchas,bajo,punta,extra=nada):
    def cola(d,ink):   # plano y las dos derivas en los extremos
        return ""
    def sobre(d,ink):
        r=(vid(d,simm([(0,.55),(.5,.65),(.86,1.15),(.9,1.95),(0,1.9)]),ink)+lineas("#d6dfe2",d.L((0,.55),(0,1.9))+" "+d.l2([(.45,.65),(.48,1.92)]),".9","1.1")+brillo(d,[(-.62,1.0),(-.7,1.6)])
          +"".join(f'<circle cx="{d.X(x)}" cy="{d.Y(2.75)}" r="5.4" fill="{base}" stroke="{ink}" stroke-width=".9"/><circle cx="{d.X(x)}" cy="{d.Y(2.75)}" r="3.1" fill="{punta}"/>' for x in (-.42,.42))
          +f("#15191b",dos(d,.62,.86,4.7,5.6),.95)
          +lineas(ink,d.l2([(.8,2.4),(.8,6.3),(0,6.8)],[(.72,8.2),(0,8.2)],[(.5,9.6),(0,9.6)]),".6",".8"))
        for s in (-1,1):
            r+=f'<path fill="{base}" stroke="{ink}" stroke-width="1.1" stroke-linejoin="round" d="{d.P(d.m([(1.42,9.5),(1.72,9.55),(1.62,11.35),(1.32,11.3)],s))}"/>'
            r+=estrella(d.X(s*1.05),d.Y(7.55),6.2) if False else ""
        return r+estrella(128,d.Y(7.45),7.2)+extra(d,ink)
    def encima(d,ink):  # segundo rotor, el de arriba, girando al revés
        _,b=palas(d,4.2,7.9,3,80,.5,"#8f989b","#c8a53a")
        return f'<g opacity=".72">{b}</g><circle cx="128" cy="{d.Y(4.2)}" r="6" fill="#5b6366" stroke="#14171a" stroke-width="1.1"/><circle cx="126.6" cy="{d.Y(4.2)-1.4}" r="2.2" fill="#b9c1c3"/>'
    heli(n,p,14.8,66,nota,ink,base,manchas,.95,
     [(0,0),(.5,.08),(.86,.6),(1.0,1.5),(1.02,3),(1.02,5.6),(.92,7.0),(.7,8.4),(.45,9.8),(.3,10.9),(0,11.2)],None,
     [(.9,4.6),(1.3,4.7),(1.3,5.5),(.9,5.7)],
     lambda d:d.two([(.2,9.9),(1.5,9.95),(1.5,10.9),(.2,10.8)]),4.2,7.9,3,20,.5,"#c8a53a",cola,bajo,sobre,encima,buje=.6,pala="#565e61")
def antena(d,ink):   # radar E-801M: panel plano de 6 m que cuelga de la panza y gira
    r=f'<g transform="rotate(-14 128 {d.Y(5.4)})">'
    x0,x1,y0,y1=d.X(-2.55),d.X(2.55),d.Y(4.75),d.Y(6.05); w=x1-x0
    r+=f'<rect x="{x0+5}" y="{y0+7}" width="{w:.1f}" height="{y1-y0:.1f}" fill="#0a0d11" fill-opacity=".28"/><rect x="{x0}" y="{y0}" width="{w:.1f}" height="{y1-y0:.1f}" rx="1.5" fill="#e6eae6" stroke="{ink}" stroke-width="1.6"/>'
    r+=f'<path stroke="#6d787b" stroke-width=".9" d="'+" ".join(f"M{x0+w*i/10:.1f} {y0} V{y1}" for i in range(1,10))+f' M{x0} {(y0+y1)/2:.1f} H{x1}"/>'
    return r+'</g>'
kamov("v-ori-2-awacs.svg","ka31","""Ka-31 (radar volador oriental). Planta a escala: 14,8 px/m, morro al norte. Identidad: dos
     rotores uno encima de otro, sin rotor de cola; cola corta con dos derivas; y bajo la panza la
     ANTENA plana de 6 m desplegada, clara, que asoma a los dos lados. Gris azulado, ajustado a ojo.""",
 "#20282b","#8ea3a6",[("#a3b5b6",[(-1.1,2.2),(1.1,2.2),(.9,7),(-.9,7)])],antena,"#1a1e20")
kamov("v-ori-2-helicoptero-asw.svg","ka27","""Ka-27PL (antisubmarino oriental). Planta a escala: 14,8 px/m, morro al norte. Identidad frente
     al Ka-31: SIN antena de panza; lomo blanco sucio sobre celeste, como en las fotos del
     Báltico; tapas naranjas en las tomas; torpedos a los costados.""",
 "#20282b","#79a5b4",[("#d3d8d4",[(-.78,2.2),(.78,2.2),(.72,8.4),(-.72,8.4)]),("#d3d8d4",[(-.5,8.2),(.5,8.2),(.4,11.3),(-.4,11.3)])],
 lambda d,ink:tubo(d,1.32,3.7,6.6,.15,"#5d6a4b",ink,"#d9b23c"),"#d8572a")

# ---------- Torpedos ----------
def torpedo(n,nota,p,col,punta,banda,cola):
    a,b,c0=col
    guarda(n,f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 64" width="100%" height="100%">
  <!-- {nota} -->
  <defs><linearGradient id="{p}-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{a}"/><stop offset=".32" stop-color="{b}"/><stop offset="1" stop-color="{c0}"/></linearGradient></defs>
  <path d="M10.5 50 L6 58 H26 L21.5 50 Z" fill="{c0}" stroke="#15191b" stroke-width="1"/>
  <path d="M10.5 12 Q10.5 4 16 4 Q21.5 4 21.5 12 V51 L19 58 H13 L10.5 51 Z" fill="url(#{p}-b)" stroke="#15191b" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M10.5 13 Q10.5 4 16 4 Q21.5 4 21.5 13 Z" fill="{punta}" stroke="#15191b" stroke-width=".8"/>
  <rect x="10.5" y="22" width="11" height="3.4" fill="{banda}"/><rect x="10.5" y="44" width="11" height="2.2" fill="{banda}"/>
  {cola}
  <path d="M13 10 V48" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>
</svg>
''')
helices='<path d="M9 60 Q16 57.6 23 60 Q16 62.4 9 60 Z" fill="#b48a3c" stroke="#15191b" stroke-width=".7"/>'
torpedo("m-mk54.svg","Torpedo ligero Mk 54: tubo gris de 2,7 m, morro acústico negro y hélices de bronce","mk54",("#8f999c","#dfe5e6","#737d81"),"#24292b","#c96a2b",helices)
torpedo("m-apr2.svg","APR-2 Yastreb: torpedo con motor COHETE, sin hélices; verde ruso con tobera","apr2",("#5a6848","#93a17c","#46523a"),"#1f2321","#d9b23c",'<path d="M13 58 H19 L18 62 H14 Z" fill="#3a3f41" stroke="#15191b" stroke-width=".7"/>')
