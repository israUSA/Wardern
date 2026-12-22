# Piezas comunes de los vehículos de tierra europeos. No dibuja nada: lo cargan los demás generadores *_eur.py.
import pathlib
for _g,_fin in (("motorizados","# ---------- M113"),("tanques_eur","# ---------- Leopard 1A5")):
    exec(pathlib.Path(f".claude/skills/redibujar-unidades/generadores/{_g}.py").read_text(encoding="utf8").split(_fin)[0],globals())
# camuflaje OTAN: (verde, pardo, negro) de cada país, sacado de las fotos
ALE=("#5f7049","#664a3a","#31352d"); FRA=("#5f8242","#8a6145","#2c2e2c"); ITA=("#66744a","#7d5840","#33362d")
def bandas(t,Q,V,o=.03):
    """Bandas onduladas sobre una cara: V = [(color, u inicio, u fin, inclinación)...]"""
    camo(t,Q,[(c,franja(a,b,a+d,b+d,o)) for c,a,b,d in V])
def rueda(t,x,y,r,an,c,z=None,goma="#25251f"):   # rueda con su hueco
    z=r if z is None else z
    t.disco((x,y-an*.35,z+.05),r*1.2,"#14160f",.6); t.cil((x,y-an,z),(x,y,z),r,goma,"y",tapa=tono(goma,1.08)); t.disco((x,y,z),r*.6,c,.6); t.disco((x,y,z),r*.3,tono(c,.7),.5)
    for i in range(6): t.disco((x+r*.45*math.cos(i*1.047),y,z+r*.45*math.sin(i*1.047)),r*.05,"#1b1d17",0)
def lejos(t,X,y,r,an): # ruedas del otro lado
    for x in X[::-1]: t.cil((x,-y,r),(x,-y+an,r),r,"#25251f","y")
def anillos(t,x,z,ang,r,L,w=1.1):  # juntas del cañón
    t.giros=[("y",rad(ang),(x,0,z))]; t.lin(*[[(x+a,r*math.cos(g),z+r*math.sin(g)) for g in (rad(q) for q in range(-40,150,20))] for a in L],o=.7,w=w); t.giros=[]
def antena(t,x,y,z,h=1.9,c="#23261f"): t.vara((x,y,z),(x-.1,y,z+h),.9,c)
def humo(t,x,y,z,n=4,dx=.17,dy=0,r=.065):
    for i in range(n): t.cil((x+i*dx,y+i*dy,z),(x+i*dx+.16,y+i*dy+.05,z+.07),r,"#3b4035","x",tapa="#1a1c17",n=8)
def escotilla(t,x,y,z,r,c,h=.12): t.cil((x,y,z),(x,y,z+h),r,c,"z"); t.disco((x,y,z+h+.01),r*.72,tono(c,.8),.5,eje="z")
def visor(t,x0,x1,y,z0,z1): t.plana([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],"#1d2c33",1,.5)
