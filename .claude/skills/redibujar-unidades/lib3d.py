# Motor mínimo 3D -> SVG con la cámara de tierra (acimut 28°, elevación 31°).
# x popa->proa, y babor->estribor (hacia el que mira), z arriba. Metros.
import math,sys
V=(-.402,.757,.520); LUZ=(-.25,.46,.85)
def n3(v): l=math.sqrt(sum(a*a for a in v)) or 1; return tuple(a/l for a in v)
LUZ=n3(LUZ)
def cr(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sb(a,b): return tuple(p-q for p,q in zip(a,b))
def dt(a,b): return sum(p*q for p,q in zip(a,b))
def hx(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def tono(c,f):
    r=hx(c); t=(255,252,238) if f>1 else (14,16,14); a=min(1,abs(f-1))
    return "#"+"".join(f"{round(p+(q-p)*a):02x}" for p,q in zip(r,t))
def quat(p,eje,ang,piv):
    s,c=math.sin(ang),math.cos(ang); x,y,z=sb(p,piv)
    if eje=="y": x,z=x*c-z*s,x*s+z*c     # cabeceo: positivo levanta la proa
    elif eje=="z": x,y=x*c-y*s,x*s+y*c
    else: y,z=y*c-z*s,y*s+z*c
    return (x+piv[0],y+piv[1],z+piv[2])
class T:
    def __init__(s,k,ox,oy,pre,ink):  # ox=None: se centra solo
        s.auto=ox is None; s.mueve=(0,0,0); s.esc=(1,1,1); s.V=V; s.cam=(.244,.459,.87); s.bb=[]; ox=ox or 0; oy=oy or 0; s.k=k;s.ox=ox;s.oy=oy;s.p=pre;s.ink=ink;s.o=[];s.sil=[];s.gr={};s.giros=[]
    def w(s,p):
        for g in s.giros[::-1]: p=quat(p,*g)
        return tuple((a+b)*e for a,b,e in zip(p,s.mueve,s.esc))
    def pr(s,p):
        x,y,z=s.w(p); q=(round(s.ox+s.k*(.883*x+.469*y),1),round(s.oy+s.k*(-s.cam[0]*x+s.cam[1]*y-s.cam[2]*z),1)); s.bb.append(q); return q
    def d(s,pts,z=True): return "M"+"L".join("%g %g"%s.pr(p) for p in pts)+("Z" if z else "")
    def g(s,c,f):
        a,b=tono(c,f+.09),tono(c,f-.1); key=(a,b)
        if key not in s.gr: s.gr[key]=f"{s.p}{len(s.gr)}"
        return f"url(#{s.gr[key]})"
    def cara(s,pts,c,borde=.7,sil=True,f=None,plano=False):
        q=[s.w(p) for p in pts]; n=n3(cr(sb(q[1],q[0]),sb(q[2],q[1])))
        if f is None: f=.58+.62*max(0,dt(n,LUZ))
        dd=s.d(pts)
        s.o.append(f'<path fill="{tono(c,f) if plano else s.g(c,f)}"'+(f' stroke="{s.ink}" stroke-width="{borde}" stroke-linejoin="round"' if borde else f' stroke="{tono(c,f)}" stroke-width=".5"')+f' d="{dd}"/>')
        if sil: s.sil.append(dd)
    def prisma(s,A,B,c,borde=.7,tapa=None,plano=False):  # convexo, A y B con los mismos vértices
        m=tuple(sum(p[i] for p in A+B)/len(A+B) for i in range(3)); mw=s.w(m); n=len(A)
        caras=[A,B]+[[A[i],A[(i+1)%n],B[(i+1)%n],B[i]] for i in range(n)]; vis=[]
        for j,F in enumerate(caras):
            q=[s.w(p) for p in F]; ce=tuple(sum(p[i] for p in q)/len(q) for i in range(3))
            nn=cr(sb(q[1],q[0]),sb(q[2],q[1]))
            if dt(nn,nn)<1e-9: continue
            if dt(nn,sb(ce,mw))<0: F=F[::-1]; nn=tuple(-a for a in nn)
            if dt(n3(nn),s.V)>.01: vis.append((dt(ce,s.V),j,F))
        for _,j,F in sorted(vis,key=lambda t:t[0]):
            s.cara(F,tapa if (tapa and j<2) else c,borde if (j<2 or borde!="cil") else 0,plano=plano) if borde!="cil" else s.cara(F,(tapa or c) if j<2 else c,.7 if j<2 else 0,plano=j>1)
    def caja(s,x0,x1,y0,y1,z0,z1,c,dx0=0,dx1=0,dy=0,**k):  # dx/dy: cuánto se mete arriba
        s.prisma([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)],[(x0+dx0,y0+dy,z1),(x1-dx1,y0+dy,z1),(x1-dx1,y1-dy,z1),(x0+dx0,y1-dy,z1)],c,**k)
    def perfil(s,P,y0,y1,c,**k): s.prisma([(x,y0,z) for x,z in P],[(x,y1,z) for x,z in P],c,**k)   # perfil lateral xz
    def cil(s,a,b,r,c,eje,tapa=None,r2=None,n=18):
        r2=r if r2 is None else r2
        def an(p,r):
            o=[]
            for i in range(n):
                u,v=r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n)
                o.append({"x":(p[0],p[1]+u,p[2]+v),"y":(p[0]+u,p[1],p[2]+v),"z":(p[0]+u,p[1]+v,p[2])}[eje])
            return o
        s.prisma(an(a,r),an(b,r2),c,borde="cil",tapa=tapa)
    def disco(s,p,r,c,borde=.7,n=20,eje="y",sil=False,f=1):
        pts=[{"x":(p[0],p[1]+r*math.cos(t),p[2]+r*math.sin(t)),"y":(p[0]+r*math.cos(t),p[1],p[2]+r*math.sin(t)),"z":(p[0]+r*math.cos(t),p[1]+r*math.sin(t),p[2])}[eje] for t in (2*math.pi*i/n for i in range(n))]
        s.cara(pts,c,borde,sil,f)
    def rueda(s,x,y,r,an,llanta,goma="#2c2a24"):
        s.cil((x,y-an,r),(x,y,r),r,goma,"y",tapa=tono(goma,1.06)); s.disco((x,y,r),r*.6,llanta,.7); s.disco((x,y,r),r*.34,tono(llanta,.72),.6); s.disco((x,y,r),r*.14,tono(llanta,1.2),.4)
    def lin(s,*ls,c=None,o=.6,w=.8):
        s.o.append(f'<path fill="none" stroke="{c or s.ink}" stroke-opacity="{o}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" d="{"".join(s.d(l,False) for l in ls)}"/>')
    def vara(s,a,b,w,c):  # tubo fino: cañón, antena, gato
        dd=s.d([a,b],False); s.sil.append(dd)
        s.o.append(f'<path stroke="{s.ink}" stroke-width="{w+1.3:g}" stroke-linecap="round" d="{dd}"/><path stroke="{c}" stroke-width="{w}" stroke-linecap="round" d="{dd}"/><path stroke="{tono(c,1.35)}" stroke-width="{round(w*.3,1)}" stroke-linecap="round" transform="translate(-.2,{-round(w*.22,1)})" d="{dd}"/>')
    def plana(s,pts,c,o=1,borde=0): s.o.append(f'<path fill="{c}" fill-opacity="{o}"'+(f' stroke="{s.ink}" stroke-width="{borde}" stroke-linejoin="round"' if borde else "")+f' d="{s.d(pts)}"/>')
    def estrella(s,x,y,z,r):
        pts=[(x+math.sin(i*math.pi/5)*(r if i%2==0 else r*.4),y,z+math.cos(i*math.pi/5)*(r if i%2==0 else r*.4)) for i in range(10)]; dd=s.d(pts)
        s.o.append(f'<path fill="#d8231c" stroke="#a81712" stroke-width="3.4" stroke-linejoin="round" d="{dd}"/><path fill="#d8231c" stroke="#fff" stroke-width="2" stroke-linejoin="round" d="{dd}"/><path fill="#d8231c" d="{dd}"/>')
    def oruga(s,x0,x1,y,an,r,alto,ruedas,rr,c,motriz,goma="#2b2a24"):
        # banda: trapecio de puntas redondas; ruedas sobre la cara que se ve
        P=[]
        for i in range(7): t=math.pi*(.5+i/6*.8); P.append((x0+r+r*math.cos(t),alto-r+r*math.sin(t)))
        P+=[(ruedas[0]-.1,0),(ruedas[-1]+.1,0)]
        for i in range(7): t=-math.pi*(.3-i/6*.8); P.append((x1-r+r*math.cos(t),alto-r+r*math.sin(t)))
        s.perfil(P,y-an,y,goma,borde=.7)
        s.lin(*[[(p[0],y,p[1]) for p in P+[P[0]]]],c="#8a8674",o=.35,w=1.6)
        for x in ruedas: s.disco((x,y+.01,rr+.07),rr,"#23221d",.6); s.disco((x,y+.01,rr+.07),rr*.76,c,.6); s.disco((x,y+.01,rr+.07),rr*.3,tono(c,.65),.5)
        for x in (x0+r,x1-r): s.disco((x,y+.01,alto-r),r*.8,tono(c,.85) if (x<x1-r-.1)==(motriz=="popa") else c,.7); s.disco((x,y+.01,alto-r),r*.3,"#26251f",.5)
    def sombra(s,pts): s.o.append(f'<path fill="#0a0d0a" fill-opacity=".3" d="{s.d([(x,y,0) for x,y in pts])}"/>')
    def svg(s,nota,som):
        gs="".join(f'<linearGradient id="{i}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>' for (a,b),i in s.gr.items())
        sh=s.d([(x,y,0) for x,y in som]); mv=""
        if s.auto:
            X=[p[0] for p in s.bb]; Y=[p[1] for p in s.bb]; w,h=max(X)-min(X),max(Y)-min(Y)
            print(f"  {s.p}: {w:.0f}x{h:.0f} px"+("  NO CABE, baja la escala" if max(w,h)>250 else ""))
            mv=f' transform="translate({128-(max(X)+min(X))/2:.1f},{128-(max(Y)+min(Y))/2:.1f})"'
        return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
<!-- {nota} -->
<defs>{gs}</defs>
<g id="unit">{"<g"+mv+">" if mv else ""}
<path fill="#0a0d0a" fill-opacity=".3" d="{sh}"/>
<path fill="none" stroke="{s.ink}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" d="{"".join(s.sil)}"/>
{chr(10).join(s.o)}
{"</g>" if mv else ""}</g>
</svg>
'''
def canon(t,x,z,ang,L,r,c,evac=None,freno="doble",y=0,oscuro="#34352f"):
    """Cañón grueso desde el eje de muñones. Se llama después del casco y antes de la torre. evac: (inicio, fin) en metros."""
    t.giros=[("y",math.radians(ang),(x,y,z))]; m=x+L
    def anillo(q,rr): t.lin([(q,y+rr*math.cos(a),z+rr*math.sin(a)) for a in (math.radians(g) for g in range(-40,150,15))],o=.8,w=1.2)
    if freno=="doble":   # dos ventanas a cada lado
        t.caja(m-.95,m,y-r*2,y+r*2,z-r*1.5,z+r*1.5,oscuro)
        for a,b in ((m-.86,m-.55),(m-.42,m-.1)): t.plana([(a,y+r*2+.01,z-r),(b,y+r*2+.01,z-r),(b,y+r*2+.01,z+r),(a,y+r*2+.01,z+r)],"#0d0d0b",.9)
    elif freno=="ranuras":
        t.cil((m-1.15,y,z),(m,y,z),r*1.45,oscuro,"x",n=12)
        for i in range(6): anillo(m-1.05+i*.18,r*1.47)
    b=m-(1 if freno else 0)
    if evac:
        t.cil((x+evac[1],y,z),(b,y,z),r,c,"x",n=12); t.cil((x+evac[0],y,z),(x+evac[1],y,z),r*1.55,c,"x",n=12); anillo(x+evac[0]+.08,r*1.57); b=x+evac[0]
    t.cil((x,y,z),(b,y,z),r*1.15,c,"x",r2=r,n=12); t.giros=[]
def domo(t,x,y,P,c,ex=1,n=30):
    """Torre fundida: pila de anillos P=[(z,radio),...] sin aristas. ex alarga en x. Devuelve p(x,z) sobre el costado."""
    an=lambda z,r:[(x+ex*r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n),z) for i in range(n)]
    for (z0,r0),(z1,r1) in zip(P,P[1:]):
        A,B=an(z0,r0),an(z1,r1); C=[]
        for i in range(n):
            F=[A[i],A[(i+1)%n],B[(i+1)%n],B[i]]; m=tuple(sum(p[k] for p in F)/4 for k in range(3)); nn=cr(sb(F[1],F[0]),sb(F[2],F[1]))
            if dt(nn,(m[0]-x,m[1]-y,0))<0: F=F[::-1]; nn=tuple(-a for a in nn)
            if dt(nn,t.V)>0: C.append((dt(m,t.V),F))
        for _,F in sorted(C): t.cara(F,c,0,plano=True)
    t.cara(an(*P[-1]),c,.5)
    def p(X,z):
        for (z0,r0),(z1,r1) in zip(P,P[1:]):
            if z0<=z<=z1: r=r0+(r1-r0)*(z-z0)/(z1-z0)
        return (X,y+math.sqrt(max(0,r*r-((X-x)/ex)**2))+.01,z)
    return p
def numero(t,txt,p,x,z,h,c="#f2f2ea",w=2):
    """Número pintado en el costado. p(x,z) da el punto sobre la chapa."""
    S={"0":"abcdefa","1":"bc","2":"abged","3":"abgcd","5":"afgcd","6":"afedcg","7":"abc","4":"fgbc","8":"abcdefag","9":"gfabcd"}
    E={"a":((0,2),(1,2)),"b":((1,2),(1,1)),"c":((1,1),(1,0)),"d":((0,0),(1,0)),"e":((0,0),(0,1)),"f":((0,1),(0,2)),"g":((0,1),(1,1))}
    for i,n in enumerate(txt): t.lin(*[[p(x+(i*.85+a*.5)*h,z+b*h/2) for a,b in E[s]] for s in S[n]],c=c,o=1,w=w)
def mar(k,pre,ink="#20272d",manga=1.6,alto=1.45):
    """Lienzo con la cámara naval (elevación 45°). Se trabaja en metros reales; manga y alto se exageran solos."""
    t=T(k,None,None,pre,ink); t.V=(-.332,.624,.707); t.cam=(.332,.624,.707); t.esc=(1,manga,alto); return t
def casco(t,D,c,cub,fondo="#7c2f2a"):
    """Casco por cuadernas, de popa a proa: (x en cubierta, x en flotación, media manga en cubierta, ídem en flotación, altura).
    Repetir una cuaderna con otra altura hace un escalón. Espuma incluida. Devuelve p(x,z) sobre el costado de estribor."""
    L=D[-1][1]; W=[(xw,hw) for _,xw,_,hw,_ in D]
    h=W[0][1]; x0=W[0][0]+1
    t.plana([(x0,-h,0),(x0-7,-h*.9,0),(x0-12,-h*.45,0),(x0-9,0,0),(x0-13,h*.5,0),(x0-8,h*1.05,0),(x0,h*1.1,0)],"#dcebf5",.4)   # estela
    t.plana([(x0,-h*.7,0),(x0-6,-h*.3,0),(x0-4,h*.1,0),(x0-8,h*.6,0),(x0,h,0)],"#ffffff",.75)
    t.plana([(x,y,0) for x,y in W]+[(x-2,y+1.3+2.2*(x/L)**3*(1 if i<len(W)-2 else .35),0) for i,(x,y) in reversed(list(enumerate(W)))],"#f2f8fb",.85)
    for a,b in zip(D,D[1:]):
        if a[1]==b[1] and a[4]!=b[4]: continue
        F=lambda u,v:[(a[1]+(a[0]-a[1])*u,a[3]+(a[2]-a[3])*u,a[4]*u),(a[1]+(a[0]-a[1])*v,a[3]+(a[2]-a[3])*v,a[4]*v),(b[1]+(b[0]-b[1])*v,b[3]+(b[2]-b[3])*v,b[4]*v),(b[1]+(b[0]-b[1])*u,b[3]+(b[2]-b[3])*u,b[4]*u)]
        q=F(0,1); n=n3(cr(sb(t.w(q[1]),t.w(q[0])),sb(t.w(q[2]),t.w(q[1])))); n=n if n[1]>0 else tuple(-v for v in n); f=.62+.5*max(0,dt(n,LUZ))
        t.cara(q,c,0,f=f,plano=True); t.plana(F(0,.13),fondo)
    x,xw,hb,hw,z=D[0]; t.cara([(xw,-hw,0),(xw,hw,0),(x,hb,z),(x,-hb,z)],c,.7,f=.8,plano=True)
    seg=[[D[0]]]
    for a,b in zip(D,D[1:]):
        if a[1]==b[1] and a[4]!=b[4]: seg.append([b])
        else: seg[-1].append(b)
    for i in range(len(seg)-1,-1,-1):
        g=seg[i]; t.cara([(d[0],-d[2],d[4]) for d in g]+[(d[0],d[2],d[4]) for d in g[::-1]],cub,.8,f=1,plano=True)
        if i:
            a,b=seg[i-1][-1],g[0]
            if b[4]>a[4]: t.cara([(b[0],-b[2],a[4]),(b[0],b[2],a[4]),(b[0],b[2],b[4]),(b[0],-b[2],b[4])],c,.7,f=.8,plano=True)
    t.lin([(d[0],d[2],d[4]) for d in D],c="#ffffff",o=.35,w=.9); t.lin([(d[1],d[3],0) for d in D],o=.7,w=.9)
    def p(X,zz):
        for a,b in zip(D,D[1:]):
            if a[0]<b[0] and a[0]<=X<=b[0]: r=(X-a[0])/(b[0]-a[0]); hb,hw,z=(a[i]+(b[i]-a[i])*r for i in (2,3,4)); return (X,hw+(hb-hw)*zz/z+.05,zz)
    return p
out=sys.argv[1]
def guarda(n,h): open(out+"/"+n,"w",encoding="utf8",newline="\n").write(h)
