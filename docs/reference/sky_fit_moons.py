#!/usr/bin/env python3
"""
sky_fit_moons.py - fits the MOONS table of sky_ref.py to JPL Horizons (SPEC-SKY section 10).

Needs network access to ssd.jpl.nasa.gov and the `curl` program. Standard library only.

    python3 docs/reference/sky_fit_moons.py [cache_dir]

For each moon it (1) downloads osculating elements, planet-centred, J2000 ecliptic, at instants
spaced in a geometric series around J2000, (2) takes a, e, i as means and fits straight lines to
the node, the longitude of periapsis and the mean longitude, counting whole turns as it goes,
(3) downloads position vectors at 40 other instants between 1970 and 2050 and reports the worst
error. Paste the printed table into sky_ref.py; never edit a number by hand.
"""
import json, math, os, random, subprocess, sys, time
from math import sin, cos, radians, degrees, sqrt, pi, acos

D = (sys.argv[1] if len(sys.argv) > 1 else "./horizons-cache").rstrip("/") + "/"
def call(params, tag):
    fn=D+tag+'.txt'
    if os.path.exists(fn) and os.path.getsize(fn)>500 and '$$SOE' in open(fn).read(): return open(fn).read()
    cmd=['curl','-s','-L','-A','Mozilla/5.0 (compatible; research-client)','--get','https://ssd.jpl.nasa.gov/api/horizons.api','--data-urlencode','format=text']
    for k,v in params.items(): cmd+=['--data-urlencode',f"{k}='{v}'"]
    for attempt in range(4):
        out=subprocess.run(cmd,capture_output=True,text=True).stdout
        if '$$SOE' in out:
            open(fn,'w').write(out); time.sleep(0.4); return out
        time.sleep(2+2*attempt)
    open(fn+'.err','w').write(out); print('FAIL',tag,out[-400:]); return out
def vectors(cmd, center, tlist, tag, corr='NONE', plane='ECLIPTIC', extra=None):
    p=dict(COMMAND=cmd, OBJ_DATA='NO', MAKE_EPHEM='YES', EPHEM_TYPE='VECTORS', CENTER=center, REF_PLANE=plane, REF_SYSTEM='ICRF', TLIST=' '.join(f'{t:.6f}' for t in tlist), VEC_TABLE='2', VEC_CORR=corr, CSV_FORMAT='YES', OUT_UNITS='KM-S')
    if extra: p.update(extra)
    out=call(p,tag)
    rows=[]
    if '$$SOE' in out:
        for l in out.split('$$SOE')[1].split('$$EOE')[0].strip().split('\n'):
            c=[x.strip() for x in l.split(',')]
            rows.append([float(c[0])]+[float(x) for x in c[2:8]])
    return rows
T0=2451545.0
moons={'Moon':(301,399),'Phobos':(401,499),'Deimos':(402,499),'Io':(501,599),'Europa':(502,599),'Ganymede':(503,599),'Callisto':(504,599),'Amalthea':(505,599),'Himalia':(506,599),
'Mimas':(601,699),'Enceladus':(602,699),'Tethys':(603,699),'Dione':(604,699),'Rhea':(605,699),'Titan':(606,699),'Hyperion':(607,699),'Iapetus':(608,699),'Phoebe':(609,699),
'Miranda':(705,799),'Ariel':(701,799),'Umbriel':(702,799),'Titania':(703,799),'Oberon':(704,799),'Triton':(801,899),'Proteus':(808,899),'Nereid':(802,899),'Charon':(901,999)}
# fit grid: geometric steps both directions within 1990..2060 window
grid=[0.0]; s=0.05
while s<21900: grid.append(s); s*=1.45
grid+= [-g for g in grid[1:] if g<3650]
grid=sorted(set(grid))
def elements(cmd,center,tl,tag):
    p=dict(COMMAND=cmd,OBJ_DATA='NO',MAKE_EPHEM='YES',EPHEM_TYPE='ELEMENTS',CENTER=center,REF_PLANE='ECLIPTIC',REF_SYSTEM='ICRF',TLIST=' '.join(f'{t:.6f}' for t in tl),CSV_FORMAT='YES',OUT_UNITS='KM-D')
    out=call(p,tag); rows=[]
    for l in out.split('$$SOE')[1].split('$$EOE')[0].strip().split('\n'):
        c=[x.strip() for x in l.split(',')]
        rows.append([float(c[0])]+[float(x) for x in c[2:14]])
    return rows   # jd, EC,QR,IN,OM,W,Tp,N,MA,TA,A,AD,PR
def unwrap_fit(ts,angs):
    """progressive unwrap ordered by |t|; returns a0, rate (deg/day), unwrapped list"""
    order=sorted(range(len(ts)),key=lambda k:abs(ts[k]))
    T=[];Y=[]; a0=angs[order[0]]; rate=None
    for k in order:
        t=ts[k]; a=angs[k]
        if len(T)==0: pred=a
        elif rate is None: pred=Y[0]
        else: pred=a0+rate*t
        a=a+360*round((pred-a)/360)
        T.append(t);Y.append(a)
        if len(T)>=2:
            n=len(T); mt=sum(T)/n; my=sum(Y)/n
            sxx=sum((x-mt)**2 for x in T)
            if sxx>0:
                rate=sum((x-mt)*(y-my) for x,y in zip(T,Y))/sxx; a0=my-rate*mt
    return a0,rate,dict(zip(order,Y))
def kepler(M,e):
    E=M if e<0.8 else pi
    for _ in range(60): E=E-(E-e*sin(E)-M)/(1-e*cos(E))
    return E
def model(el,jd):
    t=jd-T0
    a,e,i=el['a_km'],el['e'],radians(el['i_deg'])
    O=radians(el['node_deg']+el['node_rate']*t); w=radians(el['peri_deg']+el['peri_rate']*t)-O   # peri = longitude of periapsis
    M=radians((el['L_deg']+el['L_rate']*t)%360)-O-w
    E=kepler(M%(2*pi),e); x=a*(cos(E)-e); y=a*sqrt(1-e*e)*sin(E)
    cw,sw=cos(w),sin(w); cO,sO=cos(O),sin(O); ci,si=cos(i),sin(i)
    return ((cO*cw-sO*sw*ci)*x+(-cO*sw-sO*cw*ci)*y,(sO*cw+cO*sw*ci)*x+(-sO*sw+cO*cw*ci)*y,(sw*si)*x+(cw*si)*y)
def fit(name):
    i,c=moons[name]
    rows=elements(str(i),f'500@{c}',[T0+g for g in grid],f'el_{name}')
    ts=[r[0]-T0 for r in rows]
    EC=[r[1] for r in rows]; IN=[r[3] for r in rows]; OM=[r[4] for r in rows]; W=[r[5] for r in rows]; MA=[r[8] for r in rows]; A=[r[10] for r in rows]
    n=len(rows)
    e_mean=sum(EC)/n; a=sum(A)/n; inc=sum(IN)/n
    L=[(OM[k]+W[k]+MA[k])%360 for k in range(n)]
    PI=[(OM[k]+W[k])%360 for k in range(n)]
    L0,Lr,_=unwrap_fit(ts,L)
    O0,Or,_=unwrap_fit(ts,OM)
    if e_mean<0.003:
        e=0.0; P0,Pr=O0,Or
    else:
        e=e_mean; P0,Pr,_=unwrap_fit(ts,PI)
    return dict(name=name,a_km=round(a,1),e=round(e,5),i_deg=round(inc,4),node_deg=round(O0%360,4),node_rate=float(f'{Or:.6g}'),peri_deg=round(P0%360,4),peri_rate=float(f'{Pr:.6g}'),L_deg=round(L0%360,4),L_rate=float(f'{Lr:.10g}'))
def check(name,el):
    i,c=moons[name]
    random.seed(sum(map(ord, name)))
    tl=sorted(T0+random.uniform(-10957.5,18262.5) for _ in range(40))
    hz=vectors(str(i),f'500@{c}',tl,f'chk_{name}')
    worst=0; worstr=0
    for h in hz:
        m=model(el,h[0]); v=h[1:4]
        rm=sqrt(sum(x*x for x in m)); rv=sqrt(sum(x*x for x in v))
        ang=degrees(acos(max(-1,min(1,sum(x*y for x,y in zip(m,v))/(rm*rv)))))
        worst=max(worst,ang); worstr=max(worstr,abs(rm-rv)/rv*100)
    return round(worst,2),round(worstr,2)
if __name__=='__main__':
    os.makedirs(D, exist_ok=True)
    res=[]
    for name in moons:
        try:
            el=fit(name); ang,rr=check(name,el); el['max_err_deg']=ang; el['max_err_r_pct']=rr; res.append(el)
            print(f"{name:10s} a={el['a_km']:>11} e={el['e']:<8} i={el['i_deg']:<9} L_rate={el['L_rate']:<14} P={360/el['L_rate']:.6f} d  err={ang} deg  r {rr}%")
        except Exception as ex: print(name,'ERR',repr(ex)[:200])
    json.dump(res, open(D + 'moon_fit.json', 'w'), indent=1)
