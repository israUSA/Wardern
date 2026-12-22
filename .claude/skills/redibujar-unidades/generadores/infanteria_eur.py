# Infantería de la rama europea. Reutiliza las figuras de infanteria.py.
import pathlib
exec(pathlib.Path(".claude/skills/redibujar-unidades/generadores/infanteria.py").read_text(encoding="utf8").split("# ---------- las seis ----------")[0],globals())
def famas():  # sin culata: el cargador va DETRÁS de la empuñadura; encima, el asa enorme
    g="#33363a"
    return (tr([(17,-1.6),(27,-1.6)],N,2.6)+tr([(20,-3),(20,-.2)],N,1.4)+tr([(22.5,-3),(22.5,-.2)],N,1.4)
      +pt([(-12,1),(-6.4,1),(-5.2,9.6),(-10.4,10.4)],"#23252a",1)
      +pt([(-21,-5),(-18,-6.4),(-6,-6.4),(-2,-4.6),(16,-4),(18,-2),(16,1.4),(4,1.8),(-6,1.8),(-13,2),(-21,5)],g,1.1)+pt([(-.5,1.4),(3,1.4),(1,8.4),(-2.6,8.4)],g,1)
      +pt([(-8,-6),(-6,-11.6),(13,-11.6),(16,-9.6),(16,-3.8),(13,-4),(12.4,-8.8),(-3,-8.8),(-4,-5.4)],"#2a2d31",1)+tr([(-4.6,-10.4),(12,-10.4)],"#80868a",1,.6)+tr([(-18,-3.6),(-7,-3.6)],"#80868a",1,.5)
      +tr([(-2,-.6),(14,-1)],"#15171a",1,.7))
def g36():    # culata calada, asa con el visor dentro y cargador curvo traslúcido
    return (pt([(-16,-3.6),(-14,-4.4),(-1,-3.4),(-1,-1.2),(-12,-1),(-12,1.4),(-1,.8),(-1,2.4),(-15,5)],NE,1)
      +pt("M5.4 1.4L10 1.4C10.4 5 11.8 8.6 14 11.4L9.6 13C7 10 5.6 6 5.4 1.4Z","#6d6148",1)+tr([(7,4),(11,3.6)],"#b9a67a",.9,.8)+tr([(8,7.4),(12.4,6.6)],"#b9a67a",.9,.8)
      +pt([(-1,-3.6),(12,-3.6),(12,1.8),(-1,2)],NE,1)+pt([(0,1.6),(3.2,1.6),(1.2,8.6),(-2,8.6)],NE,1)+pt([(12,-3.8),(26,-3),(26,1),(12,1.8)],"#2f3134",1)+"".join(tr([(x,-1.2),(x+1.8,-1.2)],"#0d0e10",1.5) for x in (14.4,18,21.6))
      +tr([(26,-1),(34,-1)],N,2.4)+pt([(33,-2.4),(36.6,-2.4),(36.6,.4),(33,.4)],NE,.7)
      +pt([(-2,-3.4),(0,-8.4),(13,-8),(17,-3.2),(14.6,-3.2),(12,-6),(2,-6.2),(1,-3.4)],NE,1)+pt([(-3,-10.6),(5,-10.4),(5,-7.4),(-3,-7.6)],"#1c1d20",1)+ci(5,-8.9,1.3,"#5d86a0",.6,1.8))
def hk416():  # guardamanos de raíles, empuñadura delantera y mira de punto rojo
    return (pt([(-14,-3.6),(-7.4,-3),(-7,.4),(-9,1.2),(-13.6,5)],NE,1)+tr([(-7,-1.4),(0,-1.4)],N,2.8)+pt([(-1,-3.4),(11,-3.4),(11,1.6),(-1,1.6)],"#2b2d2f",1)+pt([(0,1),(3.2,1),(1.2,8.2),(-2,8.2)],NE,1)+pt([(5,1.2),(9.4,1.2),(11,10.6),(6.6,11)],"#3a3c3a",1)
      +pt([(11,-4),(25,-3.8),(25,2),(11,2.2)],"#2b2d2f",1)+"".join(tr([(x,-3.6),(x,-2.2)],"#74787a",.8) for x in (13,15,17,19,21,23))+pt([(17.6,2),(20.4,2),(20,8.6),(17.6,8.6)],NE,.9)
      +tr([(25,-1),(35,-1)],N,2.5)+pt([(34,-2.6),(38,-2.6),(38,.6),(34,.6)],NE,.7)+pt([(22.6,-3.6),(23.4,-7.4),(24.8,-7.4),(25,-3.6)],NE,.7)
      +pt([(1,-9.4),(8.6,-9.4),(8.6,-3.4),(1,-3.4)],"#1c1d20",1)+ci(8.6,-6.6,1.4,"#a04a3a",.6,2.2))

KA="#4d5636"
def eq_f1(L):  # correaje francés de los ochenta: cinturón y dos cartucheras grandes
    s=tr([L(.98,-5),L(.2,-6)],N,4)+tr([L(.98,-5),L(.2,-6)],KA,2.6)+tr([L(.98,4),L(.2,5)],N,4)+tr([L(.98,4),L(.2,5)],KA,2.6)+tr([L(.16,-10),L(.16,10)],N,5.4)+tr([L(.16,-10),L(.16,10)],KA,3.6)
    return s+bolsa(L,.05,2.6,KA,7,9.6)+bolsa(L,.05,-6,tn(KA,.9),6.6,9.6)+ci(*L(.0,-11.5),4,tn(KA,.85),1.2,5)
def c_f1(u): return c_pasgt(("#58633d",[],"1"))+"".join(tr([(-10+k*4.2,-1+abs(k-2)*.4),(-7+k*3.6,-12+abs(k-2.4)*1.4)],"#2f3620",.8,.7) for k in range(6))+"".join(tr([(-11,y),(10.6,y-.6)],"#2f3620",.8,.7) for y in (-3,-7))
hoja("v-eur-1-infanteria.svg","""Infantería FAMAS (T1 europeo), Francia, años ochenta. Hecho con fotos.
     Identidad: uniforme LISO verde oliva, casco con RED, botas negras y el FAMAS: corto, con el cargador
     detrás de la empuñadura y el asa enorme por encima.""",
 dict(u=("#7c8558",[],"1"),v=None,bota="#1f1d19",mochila="#525b39",petate="#687048",equipo=eq_f1,casco=c_f1,fusil=famas()))
FT="#4f5a3c"
def eq_de(L): return tr([L(.55,-10),L(.55,11)],N,1,.5)+tr([L(.76,-9),L(.76,10)],N,1,.5)+"".join(bolsa(L,.1,d,tn(FT,q),5.6,9.6) for d,q in ((-7,.9),(-.6,1),(5.8,1.1)))
hoja("v-eur-2-infanteria.svg","""Infantería G36 (T2 europeo), Alemania, años 2000. Hecho con fotos.
     Identidad: camuflaje FLECKTARN, a motas pequeñas verdes y pardas que también cubren el casco; chaleco
     verde y G36 negro, con el visor en el asa y el cargador traslúcido.""",
 dict(u=("#7b8559",["#37452c","#744a34"],"1.6 4.2"),v=FT,bota="#1f1d19",mochila="#5d6845",equipo=eq_de,
  casco=lambda u:c_pasgt(("#6e7850",[],"1"))+"".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x,y,r,c in ((-8,-6,1.5,"#37452c"),(-5,-10,1.3,"#744a34"),(-1,-8,1.6,"#37452c"),(3,-11,1.3,"#37452c"),(6,-7,1.6,"#744a34"),(-3,-4,1.4,"#744a34"),(1.6,-4,1.3,"#37452c"),(8.6,-4,1.1,"#37452c"),(-9,-1,1.3,"#744a34"),(-5,0,1.3,"#37452c")))+LUZ,
  fusil=g36(),guante="#33362c",parche="#c9a227"))
CO="#6c6a48"
def eq_fr(L): return tr([L(.5,-10),L(.5,11)],N,1,.55)+tr([L(.74,-9),L(.74,10)],N,1,.55)+"".join(bolsa(L,.12,d,tn(CO,q),5.4,9.4) for d,q in ((-6.6,.9),(-.4,1.02),(5.9,1.12)))+pt([L(.94,1),L(.94,6.4),L(.74,7),L(.74,1)],"#33362c",.8)+tr([L(.9,-4),L(1.25,-9)],N,1.3)
hoja("v-eur-3-infanteria.svg","""Infantería HK416 (T3 europeo), Francia, hoy. Hecho con fotos.
     Identidad: camuflaje francés a MANCHAS grandes, verde, pardo y negro sobre caqui; casco compacto con
     visor nocturno levantado; chaleco con placas, rodilleras y HK416 negro con empuñadura delantera.""",
 dict(u=("#8b8a5e",["#41512f","#5d3f2d"],"8 5"),v=CO,bota="#4a3b2a",mochila="#4f5a3a",equipo=eq_fr,casco=lambda u:c_ach(("#7d7f55",u[1],u[2]),True),fusil=hk416(),rodillera="#4b4c38",guante="#2f322a",parche="#2f4f9a"))
