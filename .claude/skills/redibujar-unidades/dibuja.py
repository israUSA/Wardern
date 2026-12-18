"""Dibuja los sprites de un generador y prepara la página de comparación.
Desde la raíz del repo:  python -I .claude/skills/redibujar-unidades/dibuja.py <generador> [--a carpeta]
                         python -I .claude/skills/redibujar-unidades/dibuja.py --limpia"""
import sys,os,re,glob,xml.dom.minidom as X
aq=os.path.dirname(os.path.abspath(__file__)); cmp="assets/_cmp.html"
if sys.argv[1]=="--limpia":
    if os.path.exists(cmp): os.remove(cmp)
    sys.exit()
g=sys.argv[1]; dest=sys.argv[3] if "--a" in sys.argv else "assets/sprites"
src=open(f"{aq}/generadores/{g}.py",encoding="utf8").read()
lib="lib3d.py" if "T(" in src and "t.svg(" in src else "lib2d.py"
sys.argv=["x",dest]; hechos=[]
ns={"__name__":"gen"}; exec(compile(open(f"{aq}/{lib}",encoding="utf8").read(),lib,"exec"),ns)
orig=ns["guarda"]; ns["guarda"]=lambda n,h:(X.parseString(h.encode("utf8")),orig(n,h),hechos.append(n))
exec(compile(src,g+".py","exec"),ns)
ids={}
for n in hechos:
    t=open(f"{dest}/{n}",encoding="utf8").read(); print(f"{len(t)//1024:4d} KB  {n}")
    for i in set(re.findall(r' id="([^"]+)"',t))-{"unit"}: ids.setdefault(i,[]).append(n)
rep={i:v for i,v in ids.items() if len(v)>1}
if rep: print("AVISO, ids repetidos entre archivos:",list(rep.items())[:4])
if dest=="assets/sprites":
    im="".join(f'<img src="sprites/{n}">' for n in hechos); col=min(3,len(hechos))
    mapas="".join(f'<div style="background:{c}">{im}</div>' for c in ("#4070b8","#3f8f5f","#b8463a","#c9a94a","#2c5f88"))
    open(cmp,"w",encoding="utf8").write(f'<body style="margin:0;background:#8a8f70"><style>.g{{display:grid;grid-template-columns:repeat(auto-fit,minmax({370 if len(hechos)>1 else 700}px,1fr))}}.g img{{width:100%;height:{262 if len(hechos)>3 else 380}px;object-fit:{'cover' if lib=='lib3d.py' and len(hechos)>3 else 'contain'}}}.m{{display:flex}}.m div{{flex:1}}.m img{{width:{min(46,250//max(1,len(hechos)))}px}}</style><div class="g">{im}</div><div class="m">{mapas}</div></body>')
    print("Ver: http://127.0.0.1:8099/assets/_cmp.html")
