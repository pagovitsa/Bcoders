from assemble import ROOT,TITLES,CHOICE,feature


def lines(*files):
    return sum(bool(l.strip()) for file in files for l in file.read_text().splitlines())


def quotas(check=True):
    usage={}
    for code in CHOICE:
        scope="focus" if code=="ash" else "full"
        app=ROOT/"ui"/scope
        art=sum(lines(app/p/"Art.tsx") for p in TITLES)
        owners={p:lines(app/p/"Studio.tsx",app/p/"style.css") for p in TITLES}
        rd={p:lines(ROOT/"insights"/feature(code,p)/p/"Insight.tsx") for p in TITLES}
        polish=0 if code=="yew" else sum(lines(ROOT/"finish"/scope/(p+".css")) for p in TITLES)
        usage[code]=dict(owners=owners,art=art,rd=rd,polish=polish)
        print(code,usage[code])
        if check:
            assert max(owners.values())<=260 and art<=210 and max(rd.values())<=90 and polish<=90
    return usage


if __name__=="__main__":
    quotas()
