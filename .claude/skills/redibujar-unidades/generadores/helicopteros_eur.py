# Helicópteros de la rama europea. Reutiliza el motor de helicopteros.py.
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/helicopteros.py").read_text(encoding="utf8").split("# ---------- AH-1F")[0],globals())
def dupla(d,pts,c,ink,w=.9): return f'<path fill="{c}" {st(ink,w)}d="{d.two(pts)}"/>'

# ---------- Bo 105 PAH-1 ----------
def bajo105(d,ink):
    return (f'<path fill="none" stroke="#15160f" stroke-width="3" stroke-linecap="round" d="{d.l2([(1.02,.55),(1.05,.8),(1.05,3.9)],[(.4,1.45),(1.05,1.5)],[(.4,3.1),(1.05,3.15)])}"/>'
      +f'<path fill="none" stroke="#6a6b58" stroke-width="1.1" stroke-linecap="round" d="{d.l2([(1.03,.8),(1.03,3.8)])}"/>')
def sobre105(d,ink):
    r="".join(tubo(d,x,1.75,3.4,.075,"#8b8f66",ink,"#22241a") for x in (1.2,1.42,1.64))   # seis tubos HOT, tres por lado
    return (r+lineas(ink,d.l2([(1.12,2.35),(1.72,2.35)],[(1.12,2.95),(1.72,2.95)]),".9","1.5")
      +vid(d,simm([(0,.18),(.3,.26),(.54,.62),(.66,1.2),(.5,1.42),(0,1.3)]),ink)+vid(d,[(.7,1.45),(.74,2.1),(.6,2.1),(.56,1.55)],ink)+vid(d,[(-.7,1.45),(-.74,2.1),(-.6,2.1),(-.56,1.55)],ink)
      +lineas("#8d8f78",d.L((0,.18),(0,1.3))+" "+d.l2([(.32,.28),(.34,1.38)]),".95","1.2")+brillo(d,[(-.46,.62),(-.56,1.05)],[(-.14,.4),(-.16,1.0)])
      # visor del tirador, sobre el lado izquierdo del techo
      +f'<rect x="{d.X(-.42)}" y="{d.Y(1.45)}" width="{round(.24*d.k*A,1)}" height="{round(.42*d.k,1)}" rx="1.6" fill="#23251c" {st(ink,.8)}/><path fill="#7fa6b5" d="{caja(d,-.38,-.22,1.47,1.56)}"/>'
      +f("#131410",dos(d,.24,.42,3.55,3.95),.95)+lineas("#8a8c70",d.l2([(.24,3.5),(.43,3.5)]),".8","1")
      +lineas(ink,d.l2([(.42,1.9),(.46,3.4),(.28,4.2)],[(.76,2.7),(.46,2.7)],[(.2,5.2),(0,5.2)],[(.18,6.4),(0,6.4)]),".6",".85")
      +dupla(d,[(1.14,6.35),(1.27,6.4),(1.27,7.45),(1.14,7.5)],"#5e5f4a",ink)+f("#e6e6da",caja(d,-1.27,-1.14,6.55,6.8),.0))
heli("v-eur-1-helicoptero.svg","bo1",23.3,39,"""Bo 105 PAH-1 (T1 europeo, helicóptero). Planta a escala: 23,3 px/m, largo 8,6 m, morro al norte.
     Hecho con fotos.
     Identidad: PEQUEÑO y con forma de HUEVO, todo cristal delante; brazo de cola finísimo con un plano
     recto y dos placas; patines; SEIS tubos HOT al costado, tres por lado. Verde oliva muy oscuro del
     ejército alemán, ajustado a ojo.""","#0e0f0a","#55573f",[("#454733",[(-1,2.0),(1,2.0),(.8,4.2),(-.8,4.2)])],.8,
 [(0,0),(.32,.1),(.58,.45),(.74,1.1),(.79,2.0),(.78,3.0),(.66,3.75),(.42,4.35),(.22,4.85),(.18,6.2),(.15,8.0),(.08,8.5),(0,8.55)],None,
 [(.7,2.3),(1.7,2.4),(1.7,2.6),(.7,2.75)],lambda d:d.two([(.1,6.7),(1.2,6.75),(1.2,7.15),(.1,7.25)]),2.75,4.4,4,45,.36,"#c8a53a",
 lambda d,ink:rcola(d,-.4,8.15,.92,ink)+f'<path fill="#55573f" {st(ink,.9)}d="{d.P([(-.09,7.6),(.09,7.6),(.07,8.85),(-.07,8.85)])}"/>',bajo105,sobre105,nada,buje=.27,pala="#8a8d7c")

# ---------- Tigre HAD y Tigre Mk III ----------
def tigre(n,p,nota,ink,base,M,opm,acento,tres):
    def bajo(d,ink):
        r=f'<path stroke="#121412" stroke-width="2.6" stroke-linecap="round" d="{d.L((0,.5),(0,-.85))}"/><path stroke="#121412" stroke-width="4" d="{d.L((0,-.62),(0,-.86))}"/>'
        r+=tubo(d,1.22,3.75,5.75,.19,"#6b7055",ink,"#1c1e17")
        for x in ((1.62,1.86) if not tres else (1.56,1.74,1.92)): r+=tubo(d,x,3.7,5.55,.09 if not tres else .075,"#8c9070" if not tres else "#30352d",ink,"#22251c" if not tres else "#d2ab3c")
        return r+tubo(d,2.14,3.85,5.5,.05,"#dfe2da",ink,"#3a3d36")
    def sobre(d,ink):
        q=(vid(d,simm([(0,.85),(.26,.95),(.38,1.4),(.4,2.0),(0,2.0)]),ink)+vid(d,simm([(0,2.12),(.41,2.12),(.43,2.75),(.3,3.25),(0,3.3)]),ink)
          +lineas(acento,d.L((-.4,1.95),(.4,1.95))+" "+d.L((-.43,2.7),(.43,2.7))+" "+d.L((0,.85),(0,1.4)),".9","1.1")+brillo(d,[(-.28,1.35),(-.31,1.85)],[(-.32,2.25),(-.34,2.6)])
          +f'<ellipse cx="128" cy="{d.Y(.32)}" rx="4.2" ry="4.6" fill="#23271f" stroke="{ink}" stroke-width=".8"/>'
          +f("#101210",dos(d,.66,.96,3.98,4.25),.95)+f("#101210",dos(d,.62,.92,6.55,7.0),.95)+lineas(ink,d.l2([(.5,4.0),(.5,7.0)],[(.96,5.2),(.52,5.2)],[(.44,8.1),(0,8.1)],[(.3,10.2),(0,10.2)],[(.22,12.0),(0,12.0)]),".6",".85")
          +dupla(d,[(1.26,12.15),(1.4,12.2),(1.4,13.55),(1.26,13.6)],base,ink)+f'<path fill="{base}" {st(ink,.9)}d="{d.P([(-.08,11.8),(.08,11.8),(.07,13.9),(-.07,13.9)])}"/>')
        # visor del techo, delante del rotor: bola en el HAD, torreta grande y ventana dorada en el Mk III
        if not tres: q+=f'<circle cx="128" cy="{d.Y(3.62)}" r="5.6" fill="#59604a" stroke="{ink}" stroke-width="1"/><rect x="125.4" y="{d.Y(3.62)-4.4}" width="5.2" height="3.4" rx="1" fill="#7fb0c4" stroke="{ink}" stroke-width=".6"/>'
        else: q+=f'<rect x="120" y="{d.Y(3.28)}" width="16" height="12.4" rx="4" fill="#3b4136" stroke="{ink}" stroke-width="1.1"/><rect x="122" y="{d.Y(3.28)+1}" width="5.4" height="4.2" rx="1" fill="#d99b3a" stroke="{ink}" stroke-width=".6"/><rect x="128.8" y="{d.Y(3.28)+1}" width="5" height="4.2" rx="1" fill="#6fa3ba" stroke="{ink}" stroke-width=".6"/>'
        if tres: q+="".join(f'<circle cx="{d.X(x)}" cy="{d.Y(7.7)}" r="3.4" fill="#d3d7c8" stroke="{ink}" stroke-width=".9"/>' for x in (-.26,.26))+f'<path fill="#2a2e27" {st(ink,.8)}d="{d.two([(.42,1.5),(.62,1.6),(.62,2.3),(.42,2.4)])}"/>'
        return q
    heli(n,p,15.6,27,nota,ink,base,M,opm,
     [(0,0),(.2,.08),(.34,.5),(.46,1.1),(.5,2.2),(.52,3.6),(.54,4.6),(.5,6.4),(.42,8),(.3,10),(.2,12),(.15,13.6),(.08,13.95),(0,14)],
     [(.5,3.85),(.9,3.9),(1.02,4.4),(1.0,6.4),(.86,7.05),(.5,7.15)],[(.9,4.45),(2.2,4.55),(2.2,5.2),(.9,5.4)],
     lambda d:d.two([(.12,12.65),(1.35,12.7),(1.35,13.25),(.12,13.4)]),4.85,6.5,4,45,.5,"#c8a53a",
     lambda d,ink:rcola(d,.5,13.1,1.35,ink),bajo,sobre,nada,recta=False,buje=.46,pala="#7d8278")
ES=[("#7a4f34",[(-1,.0),(1,.0),(.8,1.0),(-.2,1.5),(-1,.9)]),("#7a4f34",[(1.6,2.9),(.1,3.2),(-.3,4.4),(.2,5.4),(1.4,5.0),(2.4,4.6),(2.4,4.2)]),("#7a4f34",[(-2.4,4.7),(-1.2,4.5),(-.4,5.6),(-.7,7.4),(-1.6,6.8),(-1.5,5.6),(-2.4,5.5)]),("#7a4f34",[(.8,6.6),(.1,7.4),(-.6,8.6),(-.2,10.0),(.6,9.4),(.8,8)]),("#7a4f34",[(-.6,11.2),(.5,11.8),(.4,13.0),(1.6,13.0),(1.6,13.7),(-.4,13.6)])]
tigre("v-eur-2-helicoptero.svg","had","""Tigre HAD (T2 europeo, helicóptero). Planta a escala: 15,6 px/m, largo 14 m, morro al norte. Hecho con
     fotos del español.
     Identidad: MUY estrecho, con los motores pegados a los lados; dos cabinas escalonadas; visor en BOLA
     en el techo, delante del rotor; cola con plano recto y dos placas; cañón en el morro; Spike,
     coheteras y Mistral. Camuflaje español de verde claro y pardo.""","#14160e","#7f8b5c",ES,.95,"#c3c8a4",False)
FR=[("#2d302b",[(-1,.7),(.3,.9),(.5,2.4),(-.3,3.0),(-1,2.4)]),("#6f4c38",[(1.4,2.4),(.2,2.7),(.1,3.9),(1.1,4.3),(1.6,3.8)]),("#2d302b",[(2.5,4.3),(1.0,4.7),(.2,5.4),(.6,6.6),(1.4,6.4),(1.5,5.4),(2.5,5.4)]),("#6f4c38",[(-2.4,4.4),(-1.0,4.4),(-.4,5.4),(-1.0,6.2),(-2.4,5.5)]),("#2d302b",[(-1.2,6.4),(-.1,6.6),(.2,8.4),(-.4,9.4),(-.8,8.4)]),("#6f4c38",[(.7,8.4),(.0,9.2),(-.1,10.8),(.5,11.0)]),("#2d302b",[(-.5,11.6),(.4,12.2),(.4,13.4),(-1.6,13.6),(-1.6,12.6)])]
tigre("v-eur-3-helicoptero.svg","tk3","""Tigre Mk III (T3 europeo, helicóptero). Planta a escala: 15,6 px/m, largo 14 m, morro al norte. No hay
     fotos libres del Mk III: el fuselaje es el del Tigre francés, y lo nuevo (torreta de visores mayor,
     antenas para guiar drones y seis misiles) va de sus descripciones.
     Identidad frente al HAD: torreta CUADRADA con dos ventanas, una dorada; dos antenas claras en el
     lomo; seis misiles finos de punta amarilla. Camuflaje francés oscuro: verde, pardo y negro.""","#0e110c","#4d6440",FR,.95,"#a3ab92",True)

# ---------- NH90 NFH ----------
def bajo90(d,ink): return tubo(d,1.5,3.7,6.7,.15,"#e3b92f",ink,"#1c1f20")
def sobre90(d,ink):
    return (vid(d,simm([(0,.85),(.5,.95),(.82,1.45),(.9,2.3),(.6,2.45),(0,2.35)]),ink)+vid(d,[(.93,2.0),(1.0,3.0),(.88,3.0),(.84,2.6)],ink)+vid(d,[(-.93,2.0),(-1.0,3.0),(-.88,3.0),(-.84,2.6)],ink)
      +lineas("#e2e7e5",d.L((0,.85),(0,2.35))+" "+d.l2([(.46,.95),(.5,2.42)]),".95","1.2")+brillo(d,[(-.64,1.35),(-.72,2.0)],[(-.2,1.1),(-.22,1.9)])
      +f'<ellipse cx="128" cy="{d.Y(.25)}" rx="5.4" ry="4" fill="#30383a" stroke="{ink}" stroke-width=".8"/>'
      # carena alta de los motores, con sus tomas y escapes
      +f'<path fill="#fff" fill-opacity=".16" {st(ink,.9)}d="{d.sim([(0,3.2),(.42,3.4),(.72,4.1),(.76,6.6),(.55,7.9),(0,8.6)])}"/>'+f("#14181a",dos(d,.36,.68,3.75,4.02),.95)+f("#14181a",dos(d,.5,.76,7.0,7.5),.95)
      +lineas(ink,d.l2([(1.05,3.3),(1.06,6.2)],[(.78,4.6),(1.04,4.6)],[(.9,9.0),(0,9.0)],[(.5,11.2),(0,11.2)],[(.36,13.2),(0,13.2)],[(1.2,6.9),(1.25,8.5)]),".6",".85")
      +f'<path fill="#c9d0cd" {st(ink,.9)}d="{d.P([(-.1,13.9),(.1,13.9),(.09,16.3),(-.09,16.3)])}"/>')
heli("v-eur-2-helicoptero-asw.svg","n90",12.5,34,"""NH90 NFH (antisubmarino europeo). Planta a escala: 12,5 px/m, largo 16,1 m, morro al norte. Hecho con
     fotos del neerlandés.
     Identidad frente al Seahawk: gris más CLARO; carena alta de los motores sobre el lomo; cuerpo ancho
     con bultos para el tren; plano de cola SOLO a estribor; dos torpedos MU90 amarillos.""","#262e30","#a3adaa",[("#b6bfbc",[(-.8,3.0),(.8,3.0),(.7,8.6),(-.7,8.6)])],1,
 [(0,0),(.42,.08),(.76,.55),(.98,1.4),(1.07,2.5),(1.1,5.5),(1.06,7.8),(.86,9.2),(.55,10.8),(.38,12.6),(.28,14.6),(.18,15.8),(0,16)],
 [(1.0,6.2),(1.36,6.4),(1.46,7.4),(1.4,8.6),(1.1,9.0),(.85,9.0)],[(1.0,4.8),(1.62,4.85),(1.62,5.3),(1.0,5.4)],
 lambda d:d.P([(.15,14.6),(2.0,14.9),(2.05,15.1),(2.0,15.65),(.15,15.7)]),5.4,8.05,4,45,.58,"#d8c27a",
 lambda d,ink:rcola(d,-.5,15.2,1.6,ink),bajo90,sobre90,nada,recta=False,buje=.52,pala="#535c5e")

# ---------- Merlin Crowsnest ----------
def sobreM(d,ink):
    y=9.3; x=-2.0; cx,cy=d.X(x),d.Y(y)
    bolsa=(f'<path stroke="#1a1f21" stroke-width="5" d="{d.L((-1.2,y),(x,y))}"/><path stroke="#6a767a" stroke-width="2.6" d="{d.L((-1.2,y),(x,y))}"/>'
      f'<ellipse cx="{cx+4}" cy="{cy+6}" rx="13.4" ry="17" fill="#0a0d11" fill-opacity=".3"/><rect x="{cx-13:.1f}" y="{cy-17:.1f}" width="26" height="34" rx="12" fill="#333b3f" stroke="{ink}" stroke-width="1.6"/>'
      f'<path fill="none" stroke="#0e1113" stroke-width="1" stroke-opacity=".8" d="M{cx-13:.1f} {cy-5:.1f}Q{cx:.1f} {cy-1:.1f} {cx+13:.1f} {cy-5:.1f}M{cx-13:.1f} {cy+7:.1f}Q{cx:.1f} {cy+11:.1f} {cx+13:.1f} {cy+7:.1f}"/><path fill="none" stroke="#aab6ba" stroke-width="2.6" stroke-opacity=".75" stroke-linecap="round" d="M{cx-8:.1f} {cy+6:.1f}V{cy-7:.1f}Q{cx-7:.1f} {cy-12:.1f} {cx-3:.1f} {cy-13.4:.1f}"/>')
    return (vid(d,simm([(0,.9),(.6,1.0),(1.0,1.55),(1.12,2.5),(.7,2.7),(0,2.55)]),ink)+vid(d,[(1.16,2.3),(1.22,3.3),(1.08,3.3),(1.04,2.8)],ink)+vid(d,[(-1.16,2.3),(-1.22,3.3),(-1.08,3.3),(-1.04,2.8)],ink)
      +lineas("#c6cfd2",d.L((0,.9),(0,2.55))+" "+d.l2([(.55,1.0),(.6,2.66)]),".95","1.2")+brillo(d,[(-.78,1.5),(-.9,2.2)],[(-.24,1.2),(-.26,2.1)])
      # tres motores: tres tomas y tres escapes
      +f'<path fill="#fff" fill-opacity=".14" {st(ink,.9)}d="{d.sim([(0,3.9),(.5,4.1),(.95,5.0),(1.0,8.6),(.7,10.0),(0,10.6)])}"/>'+f("#121617",dos(d,.5,.88,4.75,5.05)+" "+caja(d,-.2,.2,4.4,4.7),.95)+f("#121617",dos(d,.7,.98,8.5,9.1)+" "+caja(d,-.16,.16,9.5,10.0),.95)
      +lineas(ink,d.l2([(1.28,3.6),(1.3,8.6)],[(1.02,6.2),(1.28,6.2)],[(1.1,11),(0,11)],[(.62,13.4),(0,13.4)],[(.42,16.0),(0,16.0)]),".6",".85")
      +f'<path fill="#8b979b" {st(ink,.9)}d="{d.P([(-.12,16.6),(.12,16.6),(.1,19.6),(-.1,19.6)])}"/>'+bolsa)
heli("v-eur-2-awacs.svg","mrl",11.3,25,"""Merlin Crowsnest (radar volador europeo). Planta a escala: 11,3 px/m, largo 19,5 m, morro al norte. Hecho
     con fotos.
     Identidad: el mayor de la rama, con CINCO palas de punta en remo y tres motores; a babor cuelga el
     RADAR en su bolsa hinchada, un bulto oscuro que asoma fuera del casco. Gris de la Marina británica.""","#1d2427","#76838a",[("#838f95",[(-1.0,3.6),(1.0,3.6),(.9,10.4),(-.9,10.4)])],1,
 [(0,0),(.5,.1),(.95,.6),(1.22,1.5),(1.32,2.7),(1.34,9.4),(1.12,11),(.72,12.8),(.48,14.8),(.36,17),(.24,18.9),(0,19.3)],
 [(1.25,8.4),(1.62,8.6),(1.74,9.4),(1.7,10.6),(1.35,11.2),(1.05,11.2)],[(1.1,5.6),(1.5,5.7),(1.5,6.2),(1.1,6.3)],
 lambda d:d.P([(.2,17.2),(2.0,17.6),(2.05,17.8),(2.0,18.6),(.2,18.7)]),6.9,9.0,5,50,.7,"#d8c27a",
 lambda d,ink:rcola(d,-.6,18.6,1.9,ink),nada,sobreM,nada,recta=False,buje=.62,pala="#4a5356")
