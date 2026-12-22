# Lo común a todos los proyectiles: la clase M (lienzo 32x64, morro al norte) y las puntas. Se carga con
# exec desde misiles_eur.py y misiles_resto.py.
def mezcla(c,q,o):
    a=[int(c[i:i+2],16) for i in (1,3,5)]; return "#"+"".join(f"{round(v+(o-v)*q):02x}" for v in a)
cl=lambda c,q:mezcla(c,q,255); os_=lambda c,q:mezcla(c,q,0)
class M:
    def __init__(s,id,nota,ink="#262c30"): s.id=id; s.nota=nota; s.ink=ink; s.g={}; s.h=[]; s.sil=[]
    Y=staticmethod(lambda t:round(2+t*60,2))
    def d(s,P,q=1): return "M"+" L".join(f"{round(16+q*x,2)} {s.Y(t)}" for x,t in P)+" Z"
    def tubo(s,c,w):   # degradado de cilindro, uno por color y ancho
        k=(c,w)
        if k not in s.g: s.g[k]=f"{s.id}-{len(s.g)}"
        return f"url(#{s.g[k]})"
    def cuerpo(s,P,c,w=None):   # P=[(t, media anchura)] de punta a cola, con las puntas redondeadas
        w=w or max(r for _,r in P); R=[(r,t) for t,r in P]; d=s.d(R+[(-x,t) for x,t in R[::-1]]); s.sil.append(d)
        s.h.append(f'<path fill="{s.tubo(c,w)}" stroke="{s.ink}" stroke-width=".55" stroke-linejoin="round" d="{d}"/>')
    def banda(s,a,b,r,c,r2=None): s.h.append(f'<path fill="{s.tubo(c,r)}" d="{s.d([(r,a),(r2 or r,b),(-(r2 or r),b),(-r,a)])}"/>')
    def aletas(s,P,c,filo=None,canto=True):   # par de aletas (x, t) de estribor; la de babor recibe la luz. `canto`: la de arriba, vista de filo
        for q,k in ((-1,cl(c,.22)),(1,os_(c,.2))): d=s.d(P,q); s.sil.append(d); s.h.append(f'<path fill="{k}" stroke="{s.ink}" stroke-width=".55" stroke-linejoin="round" d="{d}"/>')
        if canto: s.canto=getattr(s,"canto_",[])+[(min(t for _,t in P),max(t for _,t in P),c)]; s.canto_=s.canto
    def filos(s):
        for a,b,c in getattr(s,"canto_",[]): s.h.append(f'<path fill="{cl(c,.35)}" stroke="{s.ink}" stroke-width=".3" d="{s.d([(.1,a),(.5,a+(b-a)*.3),(.5,b),(-.5,b),(-.5,a+(b-a)*.3),(-.1,a)])}"/>')
    def raya(s,*ts,r,c=None,w=.35,o=.7): s.h.append(f'<path fill="none" stroke="{c or s.ink}" stroke-width="{w}" stroke-opacity="{o}" d="'+" ".join(f"M{16-r} {s.Y(t)}H{16+r}" for t in ts)+'"/>')
    def largo(s,x,a,b,c,w=.5,o=.8): s.h.append(f'<path stroke="{c}" stroke-width="{w}" stroke-opacity="{o}" d="M{16+x} {s.Y(a)}V{s.Y(b)}"/>')
    def pieza(s,P,c,q=1): s.h.append(f'<path fill="{c}" stroke="{s.ink}" stroke-width=".3" stroke-linejoin="round" d="{s.d(P,q)}"/>')
    def vidrio(s,t,r): s.h.append(f'<ellipse cx="16" cy="{s.Y(t)}" rx="{r}" ry="{r*.8:.2f}" fill="#22323c"/><ellipse cx="{16-r*.35:.2f}" cy="{s.Y(t)-r*.25:.2f}" rx="{r*.35:.2f}" ry="{r*.25:.2f}" fill="#a9cfe0"/>')
    def tobera(s,r): s.h.append(f'<path fill="#1b1e20" stroke="{s.ink}" stroke-width=".3" d="{s.d([(r,.985),(r*.8,1.02),(-r*.8,1.02),(-r,.985)])}"/>')
    def fin(s,archivo):
        s.filos(); st=lambda c:((0,cl(c,.12)),(.28,cl(c,.5)),(.62,c),(1,os_(c,.38)))
        defs="".join(lg(i,st(c),16-w,0,16+w,0,' gradientUnits="userSpaceOnUse"') for (c,w),i in s.g.items())
        guarda(archivo,f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 64" width="100%" height="100%">\n<!-- {s.nota} -->\n<defs>{defs}</defs>\n'+"\n".join(s.h)+"\n</svg>\n")
ojiva=lambda L,r,n=6:[(L*i/n,r*math.sin(math.pi/2*(i/n))**.75) for i in range(n+1)]   # punta afilada
romo=lambda L,r,n=6:[(L*i/n,r*math.sqrt(1-(1-i/n)**2)) for i in range(n+1)]            # punta redonda
BL,GR="#dfe3e2","#a9b1b4"
