"""Synthetic trace oracles, not browser runs, staff certifications or live access."""
from copy import deepcopy
from random import Random
from statistics import median

TEXT = "Άνοιξη, Μαΐου, ευφυΐα, κόσμος"
FIELDS = ["όνομα", "πόλη", "αριθμό", "ημερομηνία", "τηλέφωνο"]
WIDTHS = [320, 375, 768, 1280]


def cases(seed: int):
    rng = Random(seed)
    n = 100 + seed
    def sample(role, rows, key, wrong):
        good = dict(scope="synthetic", role=role, run=n, rows=rows)
        bad = deepcopy(good)
        rng.choice(bad["rows"])[key] = wrong
        return role, good, bad, dict(good, scope="production")

    yield sample(18, [dict(weight=w, text=TEXT, font=str(n), fonts=[str(n)],
                          top=-12, bottom=4, ascent=14, descent=5) for w in (400, 500, 700)], "top", -16)
    yield sample(19, [dict(width=w, scroll=w, actions=["save","cancel","back"],
                          left=8, right=w-8) for w in WIDTHS], "actions", ["save","back"])
    yield sample(20, [dict(source=f"synthetic/{n+i}", original=[1600,900],
                          sizes=[[320,180],[640,360]], metadata=[{},{}]) for i in range(5)],
                 "metadata", [{},{"GPSLatitude":38}])
    yield sample(21, [dict(app=n+i, standard=["navy","Sans",16],
                          before=["blue" if i==0 else "navy","Mono" if i==1 else "Sans",8 if i==2 else 16],
                          corrected=i, after=["navy","Sans",16]) for i in range(3)], "after", ["navy","Sans",12])
    yield sample(22, [dict(component=n+i, token="primary" if i<3 else "accent",
                          before=n, after=n+1 if i<3 else n) for i in range(5)], "after", n+2)
    yield sample(23, [dict(event=i, normal=[n+i,"next",240], reduced=[n+i,"next",0])
                      for i in range(3)], "reduced", [n,"next",90])
    yield sample(24, [dict(days=["0 ημέρες","1 ημέρα","2 ημέρες"],
                          errors=["Συμπληρώστε "+f for f in FIELDS])],
                 "errors", ["Συμπληρώστε "+f for f in FIELDS[:-1]]+["Σφάλμα"])
    links = []
    for i in range(3):
        for lang,other in (("el","en"),("en","el")):
            url=f"/{lang}/{n+i}"
            peer=f"/{other}/{n+i}"
            links.append(dict(url=url, canonical=peer if i==0 and lang=="el" else url,
                              alternate=None if i==1 and lang=="en" else peer))
    yield sample(25, [dict(links=links, wrongCanonical=[links[0]["url"]],
                          missingReturn=[links[2]["url"]])], "missingReturn", [])
    products=list(range(n,n+20))
    rng.shuffle(products)
    yield sample(26, [dict(ssr=products, filter=n%5,
                          shown=[x for x in products if x%5==n%5])], "shown", products[:3])
    yield sample(27, [dict(width=w, scroll=w, events=["Tab","Tab","Enter"],
                          submissions=1) for w in (320,1280)], "events", ["Tab","Tab","click"])
    times=[rng.randint(20,30) for _ in range(30)]
    yield sample(28, [dict(before=times, after=[t*.75 for t in times],
                          original=list(range(n,n+30)), result=list(range(n,n+30)))], "after", times)
    yield sample(29, [dict(request=i, quantity=i+1 if i<5 else 0, status=201 if i<5 else 400,
                          writes=int(i<5)) for i in range(15)], "writes", 2)
    yield sample(30, [dict(actor=a, status=s, writes=int(s==200)) for a,s in
                      zip(["guest","expired","reader","editor"],[401,401,403,200])], "writes", 2)
    yield sample(31, [dict(events=["begin","order","line1","fail2","rollback"],
                          orders=0, lines=0)], "orders", 1)
    yield sample(32, [dict(active="A", target=t, id=n+i, reads=1-i, writes=1-i)
                      for i,t in enumerate(("A","B"))], "reads", 2)
    yield sample(33, [dict(initial=1, intervals=[[i,30+i] for i in range(20)],
                          accepted=[rng.randrange(20)], remaining=0)], "accepted", [2,3])
    yield sample(34, [dict(change=i, price=n+i, first=n+i, other=n)
                      for i in range(1,11)], "first", n)


def validate(role_id, evidence):
    try:
        if evidence["scope"]!="synthetic" or evidence["role"]!=role_id:
            return False
        n=evidence["run"]
        rows=evidence["rows"]
        if type(n) is not int or type(rows) is not list or not rows:
            return False
        return bool(_check(role_id,n,rows))
    except (TypeError, ValueError, KeyError, IndexError, ArithmeticError, AttributeError):
        return False


def _check(role,n,rows):
    if role==18:
        return sorted(r["weight"] for r in rows)==[400,500,700] and all(
            r["text"]==TEXT and r["fonts"]==[r["font"]]==[str(n)] and
            -r["ascent"]<=r["top"]<r["bottom"]<=r["descent"] for r in rows)
    if role==19:
        return sorted(r["width"] for r in rows)==WIDTHS and all(
            sorted(r["actions"])==["back","cancel","save"] and
            0<=r["left"]<r["right"]<=r["width"] and r["scroll"]<=r["width"] for r in rows)
    if role==20:
        return len(rows)==len({r["source"] for r in rows})==5 and all(
            r["source"].startswith(f"synthetic/") and r["metadata"]==[{},{}] and
            len(r["sizes"])==2 and sorted(w for w,h in r["sizes"])==[320,640] and
            all(w*r["original"][1]==h*r["original"][0] and 0<h<=r["original"][1] and
                w<=r["original"][0] for w,h in r["sizes"]) for r in rows)
    if role==21:
        return len({r["app"] for r in rows})==3 and sorted(r["corrected"] for r in rows)==[0,1,2] and all(
            r["after"]==r["standard"]==["navy","Sans",16] and len(r["before"])==3 and
            [i for i,v in enumerate(r["before"]) if v!=r["standard"][i]]==[r["corrected"]] for r in rows)
    if role==22:
        return len({r["component"] for r in rows})==5 and sorted(r["token"] for r in rows)==["accent"]*2+["primary"]*3 and all(
            r["before"]==n and r["after"]==n+int(r["token"]=="primary") for r in rows)
    if role==23:
        return sorted(r["event"] for r in rows)==[0,1,2] and all(
            r["normal"][:2]==r["reduced"][:2]==[n+r["event"],"next"] and
            r["normal"][2]>0 and r["reduced"][2]==0 for r in rows)
    if role==27:
        return sorted(r["width"] for r in rows)==[320,1280] and all(
            r["events"]==["Tab","Tab","Enter"] and r["scroll"]<=r["width"] and r["submissions"]==1 for r in rows)
    if role==29:
        return sorted(r["request"] for r in rows)==list(range(15)) and sum(r["writes"] for r in rows)==5 and all(
            (r["status"],r["writes"])==((201,1) if r["quantity"]>0 else (400,0)) for r in rows)
    if role==30:
        return len(rows)==4 and {r["actor"]:(r["status"],r["writes"]) for r in rows}=={
            "guest":(401,0),"expired":(401,0),"reader":(403,0),"editor":(200,1)}
    if role==32:
        return sorted(r["target"] for r in rows)==["A","B"] and all(
            r["active"]=="A" and r["id"]==n+int(r["target"]=="B") and
            r["reads"]==r["writes"]==int(r["target"]=="A") for r in rows)
    if role==34:
        return len(rows)==10 and all(r["change"]==i and r["price"]==r["first"]==n+i and
                                     r["other"]==n for i,r in enumerate(rows,1))
    row,=rows
    if role==24:
        return row["days"]==["0 ημέρες","1 ημέρα","2 ημέρες"] and row["errors"]==["Συμπληρώστε "+x for x in FIELDS]
    if role==25:
        links={r["url"]:r for r in row["links"]}
        if len(row["links"])!=6 or set(links)!={f"/{lang}/{n+i}" for lang in ("el","en") for i in range(3)}:
            return False
        wrong=[u for u,r in links.items() if r["canonical"]!=u]
        missing=[u for u,r in links.items() if r["alternate"] and links[r["alternate"]]["alternate"]!=u]
        return len(wrong)==len(missing)==1 and wrong==row["wrongCanonical"] and missing==row["missingReturn"]
    if role==26:
        return sorted(row["ssr"])==list(range(n,n+20)) and row["filter"]==n%5 and row["shown"]==[
            x for x in row["ssr"] if x%5==row["filter"]]
    if role==28:
        return row["original"]==row["result"]==list(range(n,n+30)) and len(row["before"])==len(row["after"])==30 and min(
            row["before"]+row["after"])>0 and median(row["after"])<=.8*median(row["before"])
    if role==31:
        return row["events"]==["begin","order","line1","fail2","rollback"] and row["orders"]==row["lines"]==0
    if role==33:
        windows=row["intervals"]
        return len(windows)==20 and max(a for a,b in windows)<min(b for a,b in windows) and row["initial"]==1 and len(
            row["accepted"])==1 and row["accepted"][0] in range(20) and row["remaining"]==0
    return False
