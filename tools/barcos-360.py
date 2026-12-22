"""Barcos vistos desde 48 rumbos, para que en la batalla naval giren de verdad.
Toma los modelos 3D de la skill redibujar-unidades (los mismos que hicieron los sprites), los pinta
con profundidad desde cada rumbo y deja una lámina de 8 x 6 en assets/giro/<barco>.png.
Desde la raíz:  python tools/barcos-360.py [barco ...]      (necesita numpy)

La casilla i mira hacia i*7,5 grados sobre el mar (0 = derecha, 90 = hacia quien mira). La cámara es la
naval del juego: 45 grados de altura. 1 casilla = 1,2 veces el ancho del sprite de 256."""
import sys, os, math, zlib, struct
from concurrent.futures import ProcessPoolExecutor
import numpy as np
K = ".claude/skills/redibujar-unidades"
C, SS, N, COL, AMPLIA = 176, 3, 48, 8, 1.2
LUZ = np.array([-.22, .5, .84]); LUZ /= np.linalg.norm(LUZ)   # del mundo: no gira con el barco
RGB = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)

def modelos():
    """Ejecuta los generadores con una pluma que, en vez de dibujar, apunta cada pieza en metros."""
    sys.argv = ["x", "."]; ns = {"__name__": "gen"}
    exec(compile(open(f"{K}/lib3d.py", encoding="utf8").read(), "lib3d", "exec"), ns)
    T, hechos = ns["T"], {}
    class Pluma(T):
        def __init__(s, *a): super().__init__(*a); s.op = []; s.agua = None
        def cara(s, pts, c, borde=.7, sil=True, f=None, plano=False): s.op.append(("cara", [s.w(p) for p in pts], c, f, borde if borde != "cil" else 0))
        def prisma(s, A, B, c, borde=.7, tapa=None, plano=False):
            n = len(A); cil = borde == "cil"
            for j, F in enumerate([A, B] + [[A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]] for i in range(n)]): s.cara(F, (tapa or c) if j < 2 else c, .7 if j < 2 and cil else 0 if cil else borde)
        def plana(s, pts, c, o=1, borde=0): s.op.append(("plana", [s.w(p) for p in pts], c, o, borde))
        def lin(s, *ls, c=None, o=.6, w=.8): s.op += [("lin", [s.w(p) for p in l], c or s.ink, o, w) for l in ls]
        def vara(s, a, b, w, c): s.op += [("lin", [s.w(a), s.w(b)], s.ink, 1, w + 1.3), ("lin", [s.w(a), s.w(b)], c, 1, w)]
        def estrella(s, x, y, z, r):
            for q in (1, -1):
                P = [(x + math.sin(i * math.pi / 5) * (r if i % 2 == 0 else r * .4), y * q, z + math.cos(i * math.pi / 5) * (r if i % 2 == 0 else r * .4)) for i in range(10)]
                s.lin(P + P[:1], c="#ffffff", o=1, w=2.4); s.plana(P, "#d8231c")
        def svg(s, *a): return s
    def casco(t, D, c, cub, fondo="#7c2f2a"):   # como el de la librería, pero con los dos costados
        t.agua = [t.w((x, y, 0)) for _, x, _, y, _ in D] + [t.w((x, -y, 0)) for _, x, _, y, _ in D[::-1]]
        for q in (1, -1):
            for a, b in zip(D, D[1:]):
                if a[1] == b[1] and a[4] != b[4]: continue
                F = lambda u, v: [(d[1] + (d[0] - d[1]) * w, q * (d[3] + (d[2] - d[3]) * w), d[4] * w) for d, w in ((a, u), (a, v), (b, v), (b, u))]
                t.cara(F(0, 1), c, 0); t.plana(F(0, .13), fondo)
            t.lin([(d[0], q * d[2], d[4]) for d in D], c="#ffffff", o=.3, w=.9); t.lin([(d[1], q * d[3], 0) for d in D], o=.7, w=.9)
        x, xw, hb, hw, z = D[0]; t.cara([(xw, -hw, 0), (xw, hw, 0), (x, hb, z), (x, -hb, z)], c)
        for a, b in zip(D, D[1:]):
            if a[0] == b[0]: t.cara([(b[0], -b[2], a[4]), (b[0], b[2], a[4]), (b[0], b[2], b[4]), (b[0], -b[2], b[4])], c)
            else: t.cara([(a[0], -a[2], a[4]), (a[0], a[2], a[4]), (b[0], b[2], b[4]), (b[0], -b[2], b[4])], cub, 0, f=1)
        def p(X, zz):
            for a, b in zip(D, D[1:]):
                if a[0] < b[0] and a[0] <= X <= b[0]: r = (X - a[0]) / (b[0] - a[0]); hb, hw, z = (a[i] + (b[i] - a[i]) * r for i in (2, 3, 4)); return (X, hw + (hb - hw) * zz / z + .05, zz)
        p.casco = True; return p
    def cubierta(t, P, zf, h, c, lado):
        n = len(P); xs = sorted({x for x, _ in P})
        for i in range(n):
            a, b = P[i], P[(i + 1) % n]; t.cara([(*a, zf(a[0]) - h(a[0])), (*b, zf(b[0]) - h(b[0])), (*b, zf(b[0])), (*a, zf(a[0]))], lado, 0); t.lin([(*a, zf(a[0])), (*b, zf(b[0]))], o=1, w=.9)
        def corte(x):   # de qué manga a qué manga llega la cubierta en x
            y = []
            for i in range(n):
                a, b = P[i], P[(i + 1) % n]
                if min(a[0], b[0]) <= x <= max(a[0], b[0]) and a[0] != b[0]: y.append(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))
            return min(y), max(y)
        for a, b in zip(xs, xs[1:]):
            e = min(.01, (b - a) / 9); (y0, y1), (y2, y3) = corte(a + e), corte(b - e); za, zb = zf(a), zf(b); t.cara([(a, y0, za), (a, y1, za), (b, y3, zb), (b, y2, zb)], c, 0, f=1)
    def domo(t, x, y, P, c, ex=1, n=30):
        n = 14; an = lambda z, r: [(x + ex * r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
        for (z0, r0), (z1, r1) in zip(P, P[1:]):
            A, B = an(z0, r0), an(z1, r1)
            for i in range(n): t.cara([A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]], c, 0)
        t.cara(an(*P[-1]), c, 0); return lambda X, z: (X, y, z)
    base = ns["numero"]
    def numero(t, txt, p, x, z, h, c="#f2f2ea", w=2):
        base(t, txt, p, x, z, h, c, w)
        if getattr(p, "casco", 0): m = (len(txt) * .85 - .35) * h; base(t, txt, lambda u, v: (lambda q: (q[0], -q[1], q[2]))(p(2 * x + m - u, v)), x, z, h, c, w)   # a babor, que se lea al derecho
    ns.update(T=Pluma, casco=casco, cubierta=cubierta, domo=domo, numero=numero, guarda=lambda n, t: hechos.__setitem__(n[2:-4], t))
    ns["mar"].__globals__["T"] = Pluma
    for g in ("destructores", "portaviones", "aux"):
        src = AUX if g == "aux" else open(f"{K}/generadores/{g}.py", encoding="utf8").read()
        if g == "portaviones": ns["ojos"] = suyos   # la isla va a un lado: ahí no se reflejan
        exec(compile(src, g, "exec"), ns)
        if g == "destructores": suyos = ns["ojos"]
    ns["cubierta"] = cubierta
    for g in ("escoltas", "submarinos", "portaviones", "transportes"):   # la rama europea: sus piezas propias empiezan en #--piezas--
        ns["ojos"] = suyos if g == "portaviones" else ns["_ojos"]
        exec(compile(open(f"{K}/generadores/{g}_eur.py", encoding="utf8").read().split("#--piezas--")[1], g, "exec"), ns)
    return hechos, ns

AUX = r'''
def _ojos(t,x0,x1,y,z,n,c="#1c2327",w=1.7):
    for q in (1,-1): d=(x1-x0)/n; t.lin(*[[(x0+i*d+d*.15,q*y,z),(x0+i*d+d*.8,q*y,z)] for i in range(n)],c=c,o=1,w=w)
def fuso(t,P,c):   # casco redondo de submarino, medio hundido: P=[(x, radio)]
    n=8; an=lambda x,r:[(x,r*math.cos(math.pi*i/n),r*.72*math.sin(math.pi*i/n)) for i in range(n+1)]
    t.agua=[t.w((x,r,0)) for x,r in P]+[t.w((x,-r,0)) for x,r in P[::-1]]
    for (a,r),(b,s) in zip(P,P[1:]):
        A,B=an(a,r),an(b,s)
        for i in range(n): t.cara([A[i],A[i+1],B[i+1],B[i]],c,0)
    t.lin([(x,0,r*.72+.1) for x,r in P],c="#ffffff",o=.12,w=1)
def submarino(t,L,r,c,vela,xv,planos,vaina):
    fuso(t,[(0,.3),(L*.06,r*.4),(L*.16,r*.8),(L*.28,r),(L*.76,r),(L*.87,r*.9),(L*.94,r*.68),(L*.98,r*.38),(L,.2)],c)
    z=r*.7; a,b,h=vela; O=lambda x0,x1,y,z:[(x0,-y*.3,z),(x0+(x1-x0)*.35,-y,z),(x0+(x1-x0)*.8,-y,z),(x1,0,z),(x0+(x1-x0)*.8,y,z),(x0+(x1-x0)*.35,y,z),(x0,y*.3,z)]
    t.prisma(O(xv,xv+a,b,z-1.5),O(xv+1,xv+a-1.5,b*.75,z+h),c); t.lin([(xv+a*.5,0,z+h),(xv+a*.5,0,z+h+5)],[(xv+a*.35,0,z+h),(xv+a*.35,0,z+h+3)],c="#23282c",o=1,w=1.6)
    if planos=="vela":
        for q in (1,-1): t.caja(xv+a*.45,xv+a*.45+4.5,min(q*b*.6,q*(b+6)),max(q*b*.6,q*(b+6)),z+h*.5,z+h*.5+.7,c)
    else:
        for q in (1,-1): t.caja(L*.86,L*.86+4.5,min(q*r*.5,q*(r+4)),max(q*r*.5,q*(r+4)),z*.55,z*.55+.7,c)
    t.caja(L*.015,L*.07,-.5,.5,.4,r*1.05,c,dx0=1.2,dx1=2.4)
    for q in (1,-1): t.caja(L*.02,L*.065,min(q*.4,q*r*1.05),max(q*.4,q*r*1.05),.3,.9,c)
    if vaina: t.cil((-1,0,r*1.05+1.1),(9,0,r*1.05+1.1),1.5,c,"x",n=10)
t=mar(2.0,"svi","#14181b"); submarino(t,115,6.4,"#596269",(14,2.6,6.2),66,"proa",0); guarda("v-occ-2-submarino.svg",t)
t=mar(2.05,"sak","#14181b"); submarino(t,110,7.6,"#4d565d",(19,3.2,6),52,"vela",1); guarda("v-ori-2-submarino.svg",t)

def postes(t,x,z,h,c):   # pareja de postes de trasiego con su viga
    for y in (-7.5,7.5): t.caja(x-1,x+1,y-1,y+1,z,z+h,c); t.lin([(x,y,z+h),(x,y*1.75,z+h*.72)],[(x,y*1.75,z+h*.72),(x,y*1.2,z+2)],c="#2a3035",o=1,w=1)
    t.caja(x-1,x+1,-8.5,8.5,z+h-2,z+h,c)
t=mar(1.17,"sup"); C=US
D=[(0,4,14,12,11),(42,42,16,15,11),(42,42,16,15,12.5),(90,90,16.4,16,12.5),(165,163,16.4,14.6,13),(200,194,12.5,8.4,15),(220,209,7,3.6,17),(236,221,.4,.3,19)]
p=casco(t,D,C,USC); numero(t,"6",p,204,6,7,w=2)
t.plana([(3,-12.5,11.1),(40,-14.5,11.1),(40,14.5,11.1),(3,12.5,11.1)],"#4f585e",1); heli(t,21,11.1,9); t.lin([(12,0,11.2),(30,0,11.2)],[(21,-6,11.2),(21,6,11.2)],c="#f1f1e6",o=.9,w=.9)
t.caja(43,86,-14,14,12.5,22,C,dx1=1); _ojos(t,48,82,14.05,18,9,w=1.2); puerta(t,42.9,-12,-1,12.8,20.5); puerta(t,42.9,1,12,12.8,20.5)
t.caja(50,82,-11,11,22,28,C,dx1=2,dy=.6); _ojos(t,54,78,10.9,25.5,6)
for y in (-5.5,5.5): chimenea(t,58,70,y-3.6,y+3.6,28,39,C,1.5,1.5,.8)
bola(t,47,8,22,2.4); bola(t,47,-8,22,2.4)
t.cil((90,0,16),(166,0,16),1.8,"#d7dcdc","x",n=10)
for x in (98,118,138,158): postes(t,x,12.6,20,"#4a5359")
for x in (108,128,148):
    for y in (-8,8): t.caja(x-5,x+5,y-3.4,y+3.4,12.6,16,tono(C,1.05)); bola(t,x,y,16,2.6)
t.caja(168,192,-11,11,13,22,C,dx0=.6,dx1=2,dy=.4); t.caja(171,190,-10.4,10.4,22,28,C,dx1=2,dy=.6); _ojos(t,173,187,10.2,25.8,7); t.caja(174,185,-6,6,28,32,C,dy=.5); mastil(t,179,32,52,2.6,[(.45,6),(.8,4)]); radar(t,179,44,5,3.4)
t.caja(206,212,-2,2,16,18.5,C)
guarda("v-occ-2-suministro.svg",t)
t=mar(1.27,"brz"); C=RU
D=[(0,4,12,10.5,10),(34,34,13.5,12.6,10),(34,34,13.5,12.6,11.5),(150,148,13.5,12.4,12),(180,174,10.6,7.2,14),(199,189,6,3.2,15.8),(212,199,.4,.3,17.6)]
p=casco(t,D,C,RUC); numero(t,"155",p,158,5,6.4,w=1.9); t.estrella(192,p(192,8.4)[1],9.6,3.6)
heli(t,17,10.1,7.6); heli(t,17,10.1,3.8)
t.caja(35,76,-11.6,11.6,11.5,20,C,dx1=1); puerta(t,34.9,-9,-.8,11.8,18.6); puerta(t,34.9,.8,9,11.8,18.6); _ojos(t,40,72,11.65,17,9,w=1.2); t.caja(44,72,-8.6,8.6,20,25.5,C,dx1=1.5,dy=.6)
for y in (-4.6,4.6): chimenea(t,50,63,y-3.4,y+3.4,25.5,38,C,1.4,1.4,.7)
for x in (92,128):
    for y in (-8,8): t.caja(x-1.3,x+1.3,y-1.3,y+1.3,12,33,"#dfe4e2")
for y in (-8,8): t.caja(90,130,y-1.2,y+1.2,33,35.4,"#dfe4e2")
t.caja(107,112,-9,9,33.4,36,"#cfd6d4"); postes(t,140,12,20,"#4a5359"); postes(t,82,12,18,"#4a5359")
for x in (99,110,121): t.caja(x-3.5,x+3.5,-3.6,3.6,12,15,"#a2452f")
t.caja(148,170,-9.4,9.4,12.4,21,C,dx0=.6,dx1=1.6,dy=.4); t.caja(150,168,-9,9,21,27,C,dx1=2,dy=.6); _ojos(t,152,166,8.9,24.8,7); t.caja(152,163,-5,5,27,31,C,dy=.5); mastil(t,157,31,50,2.6,[(.45,6),(.8,4)]); radar(t,157,42,5,3.4)
t.caja(179,185,-2.4,2.4,14.4,17,C)
guarda("v-ori-2-suministro.svg",t)
'''

def pinta(t, ang):
    n = C * SS; e = C / (256 * AMPLIA) * SS; k = t.k * e
    X = [p[0] for p in t.agua]; xc = (max(X) + min(X)) / 2; ch, sh = math.cos(ang), math.sin(ang); ZC = 9
    def pro(P):
        P = np.asarray(P, float); x, y, z = P[:, 0] - xc, P[:, 1], P[:, 2]; u, v = x * ch - y * sh, x * sh + y * ch
        return n / 2 + u * k, n / 2 + (.707 * v - .707 * (z - ZC)) * k, .707 * v + .707 * z, np.stack([u, v, z], 1)
    col = np.zeros((n, n, 3)); prof = np.full((n, n), -1e9); masa = np.zeros((n, n), bool)
    def caja(sx, sy, m=1):
        a, b, c, d = max(0, int(sx.min() - m)), min(n, int(sx.max() + m) + 2), max(0, int(sy.min() - m)), min(n, int(sy.max() + m) + 2)
        return (a, b, c, d, *np.meshgrid(np.arange(a, b) + .5, np.arange(c, d) + .5)) if b > a and d > c else None
    def pon(a, b, c, d, dentro, z, color, o, sesgo):
        q = prof[c:d, a:b]; ok = dentro & (z + sesgo >= q - .02)
        if ok.any(): col[c:d, a:b][ok] = col[c:d, a:b][ok] * (1 - o) + color * o; q[ok] = np.maximum(q[ok], z[ok]); masa[c:d, a:b] |= ok
    def dentro_de(sx, sy, gx, gy):
        r = np.zeros(gx.shape, bool)
        for i in range(len(sx)):
            j = i - 1
            if sy[i] != sy[j]: r ^= ((sy[i] > gy) != (sy[j] > gy)) & (gx < (sx[j] - sx[i]) * (gy - sy[i]) / (sy[j] - sy[i]) + sx[i])
        return r
    def poli(P, color, f, o, sesgo, borde):
        sx, sy, z, M = pro(P); area = abs(np.dot(sx, np.roll(sy, 1)) - np.dot(sy, np.roll(sx, 1))) / 2
        nn = sum(np.cross(M[i] - M[0], M[i + 1] - M[0]) for i in range(1, len(M) - 1)); l = np.linalg.norm(nn)
        if l < 1e-9 or area < .4: return
        nn = nn / l; nn = nn if nn[1] + nn[2] > 0 else -nn
        if f is None or nn[2] < .8: f = .56 + .56 * max(0, nn @ LUZ)
        color = color * f if f <= 1 else color + (np.array([255, 252, 238]) - color) * min(1, f - 1)
        g = caja(sx, sy)
        if g is None: return
        a, b, c, d, gx, gy = g; A = np.stack([sx - sx[0], sy - sy[0], np.ones(len(sx))], 1); w = np.linalg.lstsq(A, z, rcond=None)[0]
        pon(a, b, c, d, dentro_de(sx, sy, gx, gy), np.clip(w[0] * (gx - sx[0]) + w[1] * (gy - sy[0]) + w[2], z.min(), z.max()), color, o, sesgo)
        if borde: raya(list(P) + [P[0]], tinta, .75, borde, .3)
    def raya(P, color, o, w, sesgo):
        sx, sy, z, _ = pro(P); r = max(.55, w * e / 2)
        for i in range(len(sx) - 1):
            g = caja(sx[i:i + 2], sy[i:i + 2], r + 1)
            if g is None: continue
            a, b, c, d, gx, gy = g; dx, dy = sx[i + 1] - sx[i], sy[i + 1] - sy[i]; q = np.clip(((gx - sx[i]) * dx + (gy - sy[i]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            pon(a, b, c, d, (gx - sx[i] - q * dx) ** 2 + (gy - sy[i] - q * dy) ** 2 <= r * r, z[i] + (z[i + 1] - z[i]) * q, color, o, sesgo)
    tinta = RGB(t.ink)
    for tipo, P, c, x, w in t.op:
        if tipo == "cara": poli(P, RGB(c), x, 1, 0, w)
        elif tipo == "plana": poli(P, RGB(c), 1, x, .5, w)
        else: raya(P, RGB(c), x, w, .8)
    def engorda(m, r):
        s = m.copy(); q = int(math.ceil(r))
        for dy in range(-q, q + 1):
            for dx in range(-q, q + 1):
                if dx * dx + dy * dy <= r * r: s |= np.roll(np.roll(m, dy, 0), dx, 1)
        return s
    sx, sy, _, _ = pro(t.agua); g = caja(sx, sy); esp = np.zeros((n, n), bool); a, b, c, d, gx, gy = g; esp[c:d, a:b] = dentro_de(sx, sy, gx, gy); esp = engorda(esp, 2.2 * e)
    borde = engorda(masa, 1.3 * e); al = np.where(borde, 1., np.where(esp, .7, 0)); im = np.where(masa[..., None], col, np.where(borde[..., None], tinta, RGB("#eaf4fa")))
    q = lambda v: v.reshape(C, SS, C, SS, -1).mean((1, 3)); A = q(al[..., None]); return np.concatenate([np.divide(q(im * al[..., None]), A, out=np.zeros((C, C, 3)), where=A > 0), A * 255], 2).round().clip(0, 255).astype(np.uint8)

def png(ruta, im):
    h, w, _ = im.shape; d = np.concatenate([np.full((h, 1), 2, np.uint8), (im - np.concatenate([np.zeros((1, w, 4), np.uint8), im[:-1]])).reshape(h, -1)], 1).tobytes()   # filtro "arriba"
    t = lambda n, b: struct.pack(">I", len(b)) + n + b + struct.pack(">I", zlib.crc32(n + b))
    open(ruta, "wb").write(b"\x89PNG\r\n\x1a\n" + t(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + t(b"IDAT", zlib.compress(d, 9)) + t(b"IEND", b""))

def trozo(a):
    global M
    try: M
    except NameError: M = modelos()[0]
    return [pinta(M[a[0]], i * 2 * math.pi / N) for i in a[1]]

if __name__ == "__main__":
    pide = sys.argv[1:] or [f"{b}-2-{u}" for b in ("occ", "ori") for u in ("portaviones", "destructor", "submarino", "suministro")]
    os.makedirs("assets/giro", exist_ok=True); tareas = [(b, range(i, i + 6)) for b in pide for i in range(0, N, 6)]
    with ProcessPoolExecutor(max(1, min(6, (os.cpu_count() or 2) - 2))) as ex:
        r = list(ex.map(trozo, tareas))
    for j, b in enumerate(pide):
        F = [x for q in r[j * 8:j * 8 + 8] for x in q]; png(f"assets/giro/{b}.png", np.concatenate([np.concatenate(F[i:i + COL], 1) for i in range(0, N, COL)], 0)); print(b, os.path.getsize(f"assets/giro/{b}.png") // 1024, "KB")
