# Vista cenital (aviones, helicópteros, drones): morro al norte, metros -> px.
import sys
out=sys.argv[1]
class D:
    def __init__(s,k,top,pre): s.k=k; s.top=top; s.p=pre
    def X(s,m): return round(128+m*s.k,1)
    def Y(s,m): return round(s.top+m*s.k,1)
    def P(s,pts): return "M"+" L".join(f"{s.X(a)} {s.Y(b)}" for a,b in pts)+" Z"
    def L(s,*pts): return "M"+" L".join(f"{s.X(a)} {s.Y(b)}" for a,b in pts)
    def sim(s,R): return s.P(R+[(-a,b) for a,b in R[::-1]])
    def m(s,pts,d): return [(a*d,b) for a,b in pts]
    def two(s,pts): return s.P(pts)+" "+s.P(s.m(pts,-1))
    def l2(s,*ls): return " ".join(s.L(*l)+" "+s.L(*s.m(l,-1)) for l in ls)
    def curve(s,R):  # contorno simétrico suavizado (Catmull-Rom)
        pts=R+[(-a,b) for a,b in R[::-1] if abs(a)>1e-6]; n=len(pts); d=f"M{s.X(pts[0][0])} {s.Y(pts[0][1])}"
        for i in range(n):
            a,b,c,e=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]; t=.16
            d+=f" C{s.X(b[0]+(c[0]-a[0])*t)} {s.Y(b[1]+(c[1]-a[1])*t)} {s.X(c[0]-(e[0]-b[0])*t)} {s.Y(c[1]-(e[1]-b[1])*t)} {s.X(c[0])} {s.Y(c[1])}"
        return d+" Z"
def lg(id,st,x1=0,y1=0,x2=1,y2=0,u=""):
    return f'<linearGradient id="{id}"{u} x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">'+"".join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in st)+'</linearGradient>'
def hoja(d,nota,ink,wl,wr,fus,fw,sil,cuerpo):
    p=d.p; u=' gradientUnits="userSpaceOnUse"'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
<!-- {nota} -->
<defs>
  {lg(p+"-l",zip((0,1),wl))}
  {lg(p+"-r",zip((0,1),wr))}
  {lg(p+"-f",zip((0,.34,.64,1),fus),d.X(-fw),0,d.X(fw),0,u)}
  {lg(p+"-n",((0,"#74797b"),(.4,"#a3a8aa"),(1,"#34383a")))}
  {lg(p+"-c",((0,"#5f8ba3"),(.35,"#2c4858"),(1,"#101a21")),.1,0,.8,.6)}
</defs>
<g id="unit">
  <path fill="#0a0d11" opacity=".28" transform="translate(5,7)" d="{sil}"/>
  <path fill="none" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round" d="{sil}"/>
  {cuerpo}
</g>
</svg>
'''
def par(d,pts,ink,extra=""): # izquierda clara, derecha en sombra
    return f'<path fill="url(#{d.p}-l)" d="{d.P(d.m(pts,-1))}"{extra}/><path fill="url(#{d.p}-r)" d="{d.P(pts)}"{extra}/>'
def lineas(c,d,o=".5",w=".8"): return f'<path fill="none" stroke="{c}" stroke-opacity="{o}" stroke-width="{w}" stroke-linejoin="round" d="{d}"/>'
def tobera(d,c,r,a,b,centro="#5a4032"):
    return (f'<path fill="url(#{d.p}-n)" stroke="#23282b" stroke-width=".7" d="{d.P([(c-r,a),(c+r,a),(c+r*.84,b),(c-r*.84,b)])}"/>'
            f'<ellipse cx="{d.X(c)}" cy="{d.Y(b)}" rx="{round(r*.82*d.k,1)}" ry="{round(r*.36*d.k,1)}" fill="#101315"/><ellipse cx="{d.X(c)}" cy="{d.Y(b)}" rx="{round(r*.46*d.k,1)}" ry="{round(r*.18*d.k,1)}" fill="{centro}"/>')
def cabina(d,R,ink,arcos,luz):
    return (f'<path fill="url(#{d.p}-c)" stroke="{ink}" stroke-width=".9" d="{d.curve(R)}"/>'+lineas(ink,d.L(*arcos),".9","1.1")
            +f'<path fill="none" stroke="#d6ebf4" stroke-opacity=".75" stroke-width="1.2" stroke-linecap="round" d="{d.L(*luz)}"/>')
def misil(d,c,a,b,w=.07):
    return (f'<path fill="#eef0ee" stroke="#3a4144" stroke-width=".5" d="{d.P([(c,a),(c+w,a+.3),(c+w,b),(c-w,b),(c-w,a+.3)])}"/>'
            f'<path fill="#c9cdcb" stroke="#3a4144" stroke-width=".4" d="{d.P([(c-w,b-.5),(c-.26,b-.1),(c-.26,b),(c+.26,b),(c+.26,b-.1),(c+w,b-.5)])}"/>')

import math
def estrella(cx,cy,r):
    p="M"+" L".join(f"{cx+math.sin(i*math.pi/5)*(r if i%2==0 else r*.4):.1f} {cy-math.cos(i*math.pi/5)*(r if i%2==0 else r*.4):.1f}" for i in range(10))+" Z"
    return f'<path fill="none" stroke="#a81712" stroke-width="{r*.56:.1f}" stroke-linejoin="round" d="{p}"/><path fill="none" stroke="#fff" stroke-width="{r*.34:.1f}" stroke-linejoin="round" d="{p}"/><path fill="#d8231c" stroke="#d8231c" stroke-width=".5" d="{p}"/>'
def guarda(n,h): open(out+"/"+n,"w",encoding="utf8",newline="\n").write(h)
def inset(pts,anchos):  # mete cada lado hacia dentro su propio ancho; 0 = encastre, sin franja
    n=len(pts); area=sum(pts[i][0]*pts[(i+1)%n][1]-pts[(i+1)%n][0]*pts[i][1] for i in range(n)); sg=1 if area>0 else -1
    L=[]
    for i in range(n):
        (a,b),(c,e)=pts[i],pts[(i+1)%n]; l=math.hypot(c-a,e-b); nx,ny=-(e-b)/l*sg,(c-a)/l*sg; w=anchos[i]
        L.append((a+nx*w,b+ny*w,c-a,e-b))
    r=[]
    for i in range(n):
        x1,y1,u1,v1=L[i-1]; x2,y2,u2,v2=L[i]; den=u1*v2-v1*u2
        t=((x2-x1)*v2-(y2-y1)*u2)/den; r.append((round(x1+u1*t,3),round(y1+v1*t,3)))
    return r
