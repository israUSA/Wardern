# Una explosión por clase de arma (js/data/disparos-data.js). Lienzo 64x64 centrado en 32,32: el render la escala y la
# desvanece. Irregulares a propósito; el azar lleva semilla, así que salen siempre iguales.
import random
def fx(clase,nota,sem,capas):
    R=random.Random(sem); h=[]; defs=[]
    def mancha(r0,n,amp,cols,y=32,x=32,ap=1):   # borrón de contorno rugoso con degradado del centro afuera
        i=f"fx{clase}{len(defs)}"; defs.append(f'<radialGradient id="{i}">'+"".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o,c,a in cols)+"</radialGradient>")
        P=[(x+math.cos(k*2*math.pi/n)*q,y+math.sin(k*2*math.pi/n)*q*ap) for k in range(n) for q in [r0*(1-amp*R.random())]]
        mid=lambda a,b:((a[0]+b[0])/2,(a[1]+b[1])/2); s=mid(P[-1],P[0]); d=f"M{s[0]:.1f} {s[1]:.1f}"
        for k,p in enumerate(P): q=mid(p,P[(k+1)%n]); d+=f" Q{p[0]:.1f} {p[1]:.1f} {q[0]:.1f} {q[1]:.1f}"
        h.append(f'<path filter="url(#fx{clase}h)" fill="url(#{i})" d="{d}Z"/>')
    def rayos(n,r0,r1,w,c,a0=0,a1=360,o=.9,y=32):
        for k in range(n):
            a=math.radians(a0+(a1-a0)*(k+R.random()*.8)/n); L=r0+(r1-r0)*(.45+.55*R.random()); ux,uy=math.cos(a),math.sin(a); v=w*(.35+.45*R.random())
            h.append(f'<path filter="url(#fx{clase}r)" fill="{c}" opacity="{o}" d="M{32+ux*L:.1f} {y+uy*L:.1f}L{32+ux*r0-uy*v:.1f} {y+uy*r0+ux*v:.1f}L{32+ux*r0+uy*v:.1f} {y+uy*r0-ux*v:.1f}Z"/>')
    def motas(n,r0,r1,t,c,a0=0,a1=360,y=32):
        for k in range(n): a=math.radians(a0+(a1-a0)*R.random()); L=r0+(r1-r0)*R.random(); h.append(f'<circle cx="{32+math.cos(a)*L:.1f}" cy="{y+math.sin(a)*L:.1f}" r="{t*(.3+R.random()*.55):.1f}" fill="{c}"/>')
    def aro(rx,ry,c,w,y=32,o=.7): h.append(f'<ellipse cx="32" cy="{y}" rx="{rx}" ry="{ry}" fill="none" stroke="{c}" stroke-width="{w}" stroke-opacity="{o}"/>')
    # turbulencia: es lo que convierte los borrones en humo y fuego de verdad. Se rasteriza una vez, no cuesta nada
    defs.append(f'<filter id="fx{clase}h" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".085" numOctaves="4" seed="{sem}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="19" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".45"/></filter>'
        f'<filter id="fx{clase}r" x="-60%" y="-60%" width="220%" height="220%"><feTurbulence type="fractalNoise" baseFrequency=".14" numOctaves="2" seed="{sem+40}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".55"/></filter>')
    capas(mancha,rayos,motas,aro)
    guarda(f"fx-{clase}.svg",f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">\n<!-- {nota} -->\n<defs>{"".join(defs)}</defs>\n'+"\n".join(h)+"\n</svg>\n")
FU=[(0,"#fffef2",1),(.3,"#ffe58a",1),(.65,"#ff9a34",.95),(1,"#d9481c",.25)]; HU=lambda c,a=.75:[(0,c,a),(.6,c,a*.8),(1,c,0)]; AG=[(0,"#ffffff",1),(.55,"#dff0fa",.95),(1,"#9cc6e0",.25)]
fx("aire","Estallido en el aire (antiaéreos y aire-aire): bola pequeña, nube gris y anillo de metralla.",1,lambda m,r,p,a:(m(27,13,.35,HU("#8d9298",.7)),m(17,11,.3,HU("#50555b",.6)),r(18,9,30,.9,"#ffd98a"),p(26,17,30,.9,"#4a4f55"),m(11,9,.35,FU)))
fx("obus","Obús de artillería: surtidor de TIERRA hacia arriba, fogonazo a ras de suelo.",2,lambda m,r,p,a:(m(24,13,.3,HU("#5b4a38",.7),40,ap=.55),r(17,4,36,3.4,"#6b5640",205,335,.95,46),r(9,3,28,2.6,"#9a7f5c",220,320,.9,46),p(30,14,34,1.3,"#4a3b2b",200,340,46),m(11,9,.3,FU,45,ap=.65)))
fx("flecha","Flecha de tanque: casi sin fuego, abanico de CHISPAS blancas.",3,lambda m,r,p,a:(m(13,10,.35,HU("#6d6a64",.6)),r(22,3,29,.8,"#fff3c4"),r(12,3,20,1.3,"#ffb455"),m(7,8,.3,FU)))
fx("anticarro","Misil anticarro: chorro de carga hueca, fogonazo compacto y humo negro.",4,lambda m,r,p,a:(m(24,12,.35,HU("#2b2926",.8),29),r(12,8,29,2,"#ff9a34"),m(15,11,.3,FU),r(5,4,22,1.4,"#fffef2",250,290,1)))
fx("bomba","Bomba: la onda en el suelo, bola de fuego grande y hongo oscuro.",5,lambda m,r,p,a:(a(30,13,"#efe3c8",1.6,46),m(27,14,.3,HU("#3d342c",.85),27),r(14,10,31,3,"#6b5640",180,360,.9,45),m(20,13,.35,FU,34),m(12,10,.4,[(0,"#ffffff",1),(1,"#ffe58a",.2)],36)))
fx("crucero","Misil de crucero: bola de fuego alta con varias llamaradas y restos volando.",6,lambda m,r,p,a:(m(29,14,.35,HU("#33302d",.85),29),r(16,12,32,2.6,"#ff8a2b"),m(14,10,.35,FU,26,22),m(13,10,.35,FU,24,42),m(18,12,.3,FU,37),p(22,20,31,1.2,"#23211f")))
fx("barco","Impacto en un barco: fuego en el casco, humo negro y salpicadura a los lados.",7,lambda m,r,p,a:(r(14,8,31,2.6,"#dff0fa",175,365,.8,48),m(24,13,.35,HU("#1f1e1d",.85),24),m(18,12,.35,FU,36,ap=.8),r(9,8,27,1.8,"#ffb455",200,340,.9,40),p(18,16,30,1,"#23211f",180,360,40)))
fx("torpedo","Torpedo: COLUMNA de agua alta y estrecha con el borbotón blanco abajo.",8,lambda m,r,p,a:(a(28,8,"#e6f4fb",1.6,54),m(20,13,.3,AG,52,ap=.4),r(9,3,50,4.2,"#eaf6fc",258,282,.95,54),r(12,4,34,3,"#c9e4f2",225,315,.85,54),p(30,20,48,1.4,"#ffffff",235,305,54)))
fx("agua","Al mar: salpicadura baja y redonda, sin fuego.",9,lambda m,r,p,a:(a(26,9,"#e6f4fb",1.5,46),m(17,12,.3,AG,46,ap=.42),r(15,3,26,2.4,"#eaf6fc",205,335,.85,46),p(20,12,27,1.1,"#ffffff",205,335,46)))
fx("antirradar","Antirradar: estalla ENCIMA de la antena, metralla en cono hacia abajo y chispazo eléctrico.",10,lambda m,r,p,a:(m(22,12,.35,HU("#5b6068",.7),24),r(20,4,34,1.2,"#ffe58a",40,140,.95,22),m(12,10,.3,FU,22),p(24,12,34,.9,"#3a3f45",35,145,22),r(7,4,18,1,"#bfe6ff",0,360,.95,44)))
