# Lo común a todos los proyectiles: la clase M (lienzo 32x64, morro al norte) y las puntas. Se carga con
# exec desde misiles_eur.py y misiles_resto.py.
def mezcla(c,q,o):
    a=[int(c[i:i+2],16) for i in (1,3,5)]; return "#"+"".join(f"{round(v+(o-v)*q):02x}" for v in a)
cl=lambda c,q:mezcla(c,q,255); os_=lambda c,q:mezcla(c,q,0)
GLIFOS={"0":"0020240400","1":"011014","2":"002022020424","3":"00202404 0222","4":"000222 2024","5":"200002222404","6":"200004242202","7":"002014","8":"0020240400 0222","9":"220200202404","H":"0004 2024 0222","T":"0020 1014","N":"04002420","P":"0400202202","R":"0400202202 1224","O":"0020240400","J":"20240403","D":"00102123140400","M":"0400122024","A":"0401102124 0323","E":"20000424 0212","F":"200004 0212","-":"0222"}   # rejilla de 2 x 4: pares x,y
# letras de trazo curvo para rótulos grandes: (ancho, trazo) sobre 10 de alto
LETRAS={"A":(6,"M0 10L3 0L6 10M1.2 6.6H4.8"),"C":(6,"M6 2.6A3 3 0 0 0 0 3V7A3 3 0 0 0 6 7.4"),"E":(5.4,"M5.4 0H0V10H5.4M0 5H4.6"),"F":(5.4,"M5.4 0H0V10M0 5H4.6"),"I":(0,"M0 0V10"),"N":(6,"M0 10V0L6 10V0"),"O":(6,"M0 3A3 3 0 0 1 6 3V7A3 3 0 0 1 0 7Z"),"R":(6,"M0 10V0H3.2A2.6 2.6 0 0 1 3.2 5.2H0M3 5.2L6 10"),"S":(6,"M5.8 2A2.9 2.5 0 1 0 3 5A2.9 2.5 0 1 1 .2 8"),"U":(6,"M0 0V7A3 3 0 0 0 6 7V0"),"V":(6,"M0 0L3 10L6 0"),".":(.1,"M0 8.9V10.6")," ":(1.5,""),
"a":(5,"M5 3V10M5 6.5A2.5 3.4 0 1 0 5 6.6"),"y":(5.2,"M0 3L2.7 10M5.2 3L2.1 12.6H.4"),"t":(3.4,"M1.4 .8V8.4Q1.4 10 3.4 10M0 3H3.4"),"h":(4.8,"M0 0V10M0 5.9A2.4 2.8 0 0 1 4.8 5.9V10"),"e":(5,"M0 6.5H5A2.5 3.4 0 1 0 4.4 8.8"),"o":(5,"M0 6.5A2.5 3.4 0 1 0 5 6.5A2.5 3.4 0 1 0 0 6.5"),"n":(4.8,"M0 3V10M0 5.9A2.4 2.8 0 0 1 4.8 5.9V10")}
class M:
    def __init__(s,id,nota,ink="#262c30"): s.id=id; s.nota=nota; s.ink=ink; s.g={}; s.h=[]; s.sil=[]; s.al=[]; s.perf=[]
    Y=staticmethod(lambda t:round(2+t*60,2))
    def d(s,P,q=1): return "M"+" L".join(f"{round(16+q*x,2)} {s.Y(t)}" for x,t in P)+" Z"
    def tubo(s,c,w):   # degradado de cilindro, uno por color y ancho
        k=(c,w)
        if k not in s.g: s.g[k]=f"{s.id}-{len(s.g)}"
        return f"url(#{s.g[k]})"
    def cuerpo(s,P,c,w=None):   # P=[(t, media anchura)] de punta a cola, con las puntas redondeadas
        s.perf.append(P); w=w or max(r for _,r in P); R=[(r,t) for t,r in P]; d=s.d(R+[(-x,t) for x,t in R[::-1]]); s.sil.append(d)
        s.h.append(f'<path fill="{s.tubo(c,w)}" stroke="{s.ink}" stroke-width=".55" stroke-linejoin="round" d="{d}"/>')
    def banda(s,a,b,r,c,r2=None): s.h.append(f'<path fill="{s.tubo(c,r)}" d="{s.d([(r,a),(r2 or r,b),(-(r2 or r),b),(-r,a)])}"/>')
    def aletas(s,P,c,filo=None,canto=True):   # par de aletas (x, t) de estribor; la de babor recibe la luz. `canto`: la de arriba, vista de filo
        x0,x1=min(x for x,_ in P),max(x for x,_ in P); a,b=min(t for _,t in P),max(t for _,t in P)
        for q,k in ((-1,cl(c,.2)),(1,os_(c,.16))):
            d=s.d(P,q); s.sil.append(d); i=f"{s.id}-a{len(s.al)}"
            # junto al cuerpo cae su sombra (más a estribor) y hacia la punta coge luz
            s.al.append(lg(i,((0,os_(k,.45 if q>0 else .22)),(.35,k),(1,cl(k,.16))),16+q*x0,0,16+q*x1,0,' gradientUnits="userSpaceOnUse"'))
            s.h.append(f'<path fill="url(#{i})" stroke="{s.ink}" stroke-width=".5" stroke-linejoin="round" d="{d}"/>')
            n=[p for p in P]; L=[(n[0],n[1])]+([(n[1],n[2])] if len(n)>3 and n[2][0]>n[1][0]+.2 else [])
            for (xa,ta),(xb,tb) in L: s.h.append(f'<path stroke="{cl(c,.75)}" stroke-width=".32" stroke-opacity=".8" d="M{16+q*xa:.2f} {s.Y(ta)+.35:.2f}L{16+q*(xb-.15):.2f} {s.Y(tb)+.35:.2f}"/>')
            if x1-x0>3 and (b-a)*60>3: s.h.append(f'<path stroke="{s.ink}" stroke-width=".22" stroke-opacity=".5" d="M{16+q*(x0+.5):.2f} {s.Y(b-(b-a)*.22):.2f}H{16+q*(x0+(x1-x0)*.8):.2f}"/>')
        if canto: s.canto=getattr(s,"canto_",[])+[(a,b,c)]; s.canto_=s.canto
    def filos(s):
        for a,b,c in getattr(s,"canto_",[]): s.h.append(f'<path fill="{cl(c,.35)}" stroke="{s.ink}" stroke-width=".3" d="{s.d([(.1,a),(.5,a+(b-a)*.3),(.5,b),(-.5,b),(-.5,a+(b-a)*.3),(-.1,a)])}"/>')
    def ancho(s,t):   # media anchura del cuerpo a esa altura, para que una junta no se salga por la punta
        L=[ra+(rb-ra)*(t-a)/((b-a) or 1) for P in s.perf for (a,ra),(b,rb) in zip(P,P[1:]) if a<=t<=b]; return max(L,default=99)
    def raya(s,*ts,r,c=None,w=.35,o=.7):
        for t in ts: s.junta(t,min(r,s.ancho(t)),c,w,o)
    def junta(s,t,r,c,w,o):
        ts=(t,)
        s.h.append(f'<path fill="none" stroke="{c or s.ink}" stroke-width="{w}" stroke-opacity="{o}" d="'+" ".join(f"M{16-r} {s.Y(t)}H{16+r}" for t in ts)+'"/>')
        if not c: s.h.append(f'<path fill="none" stroke="#fff" stroke-width=".22" stroke-opacity=".45" d="'+" ".join(f"M{16-r+.4:.2f} {s.Y(t)+.32:.2f}H{16+r*.5:.2f}" for t in ts)+'"/>')
    def txt(s,t,q,tam,c):   # rótulo de plantilla, a trazos: la guía de arte no admite <text> ni fuentes
        k=tam*.72/4; paso=2.9*k; x0=16-(len(q)*paso-.9*k)/2; y0=s.Y(t)-4*k; d=""
        for n,l in enumerate(q):
            for tr in GLIFOS.get(l,"").split(): d+="M"+"L".join(f"{x0+n*paso+int(tr[a])*k:.2f} {y0+int(tr[a+1])*k:.2f}" for a in range(0,len(tr),2))
        s.h.append(f'<path fill="none" stroke="{c}" stroke-width="{tam*.13:.2f}" stroke-linejoin="round" d="{d}"/>')
    def rotulo(s,t,q,alto,c,giro=90,x=0,peso=1.9):   # a lo largo del cuerpo; giro -90: se lee hacia la punta
        X=0; d=[]
        for l in q: d.append((X,LETRAS[l][1])); X+=LETRAS[l][0]+peso+1.1
        X-=peso+1.1; s.h.append(f'<g fill="none" stroke="{c}" stroke-width="{peso}" stroke-linejoin="round" transform="translate({16+x} {s.Y(t)}) rotate({giro}) scale({alto/10:.3f}) translate({-X/2:.2f} -5)">'+"".join(f'<path transform="translate({x0:.2f} 0)" d="{p}"/>' for x0,p in d if p)+"</g>")
    def morro(s,P,c): s.h.append(f'<path fill="{s.tubo(c,max(r for _,r in P))}" d="{s.d([(r,t) for t,r in P]+[(-r,t) for t,r in P[::-1]])}"/>')
    def largo(s,x,a,b,c,w=.5,o=.8): s.h.append(f'<path stroke="{c}" stroke-width="{w}" stroke-opacity="{o}" d="M{16+x} {s.Y(a)}V{s.Y(b)}"/>')
    def pieza(s,P,c,q=1): s.h.append(f'<path fill="{c}" stroke="{s.ink}" stroke-width=".3" stroke-linejoin="round" d="{s.d(P,q)}"/>')
    def vidrio(s,t,r): s.h.append(f'<ellipse cx="16" cy="{s.Y(t)}" rx="{r}" ry="{r*.8:.2f}" fill="#22323c"/><ellipse cx="{16-r*.35:.2f}" cy="{s.Y(t)-r*.25:.2f}" rx="{r*.35:.2f}" ry="{r*.25:.2f}" fill="#a9cfe0"/>')
    def tobera(s,r): s.h.append(f'<path fill="#1b1e20" stroke="{s.ink}" stroke-width=".3" d="{s.d([(r,.985),(r*.8,1.02),(-r*.8,1.02),(-r,.985)])}"/>')
    def fin(s,archivo):
        s.filos(); st=lambda c:((0,os_(c,.3)),(.12,os_(c,.04)),(.27,cl(c,.62)),(.36,cl(c,.38)),(.6,c),(.86,os_(c,.42)),(1,os_(c,.26)))
        defs="".join(lg(i,st(c),16-w,0,16+w,0,' gradientUnits="userSpaceOnUse"') for (c,w),i in s.g.items())
        guarda(archivo,f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 64" width="100%" height="100%">\n<!-- {s.nota} -->\n<defs>{defs}{"".join(s.al)}</defs>\n'+"\n".join(s.h)+"\n</svg>\n")
ojiva=lambda L,r,n=6:[(L*i/n,r*math.sin(math.pi/2*(i/n))**.75) for i in range(n+1)]   # punta afilada
romo=lambda L,r,n=6:[(L*i/n,r*math.sqrt(1-(1-i/n)**2)) for i in range(n+1)]            # punta redonda
BL,GR="#dfe3e2","#a9b1b4"
