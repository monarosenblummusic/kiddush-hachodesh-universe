# U5 audit B2: the comets' perihelion dates from 1985 to 2076, from JPL Horizons (osculating Tp at each return,
# found by asking Horizons at the guessed date and again at the answer until it holds to 0.01 d). Queried
# 16 December 2026. Output: packages/ephemeris/src/data/cometReturns.data.ts (run, then copy returns.json in).
import urllib.request, urllib.parse, json, time
LO, HI = 2446066.5, 2479488.5   # 1985-01-01 .. 2076-12-31
C = {"Halley":"1P","Encke":"2P","Tempel1":"9P","PonsBrooks":"12P","GiacobiniZinner":"21P","TempelTuttle":"55P",
     "ChuryumovGerasimenko":"67P","Wild2":"81P","Hartley2":"103P"}
TP0 = {"Halley":2446469.9736,"Encke":2460240.0620,"Tempel1":2457603.0715,"PonsBrooks":2460421.6312,"GiacobiniZinner":2458371.7659,
       "TempelTuttle":2450872.5977,"ChuryumovGerasimenko":2457247.5887,"Wild2":2459929.2846,"Hartley2":2457863.9580}
def el(des, jd):
    q = {"format":"text","COMMAND":f"'DES={des};CAP;NOFRAG'","EPHEM_TYPE":"ELEMENTS","CENTER":"'500@10'","TLIST":f"'{jd}'","OBJ_DATA":"NO","CSV_FORMAT":"YES"}
    for k in range(4):
        try:
            t=urllib.request.urlopen("https://ssd.jpl.nasa.gov/api/horizons.api?"+urllib.parse.urlencode(q),timeout=60).read().decode()
            r=t.split("$$SOE")[1].split("$$EOE")[0].strip().split(",")
            return float(r[7]), float(r[13])/86400
        except Exception as e:
            time.sleep(2)
    raise Exception("fail "+des+" "+str(jd))
def at(des, guess):
    tp,_ = el(des, guess)
    for _ in range(3):
        tp2, pr = el(des, round(tp,4))
        if abs(tp2-tp) < 0.01: return tp2, pr
        tp = tp2
    return tp2, pr
out={}
for name, des in C.items():
    tp, pr = at(des, TP0[name])
    res=[tp]
    t, p = tp, pr
    while t + p < HI + p:   # forward
        t, p = at(des, t + p)
        if t > HI: break
        res.append(t)
    t, p = tp, pr
    while True:  # backward
        t2, p2 = at(des, t - p)
        if t2 < LO: break
        res.append(t2); t, p = t2, p2
    out[name]=sorted(round(x,2) for x in res)
    print(name, out[name], flush=True)
json.dump(out, open("returns.json","w"), indent=1)
