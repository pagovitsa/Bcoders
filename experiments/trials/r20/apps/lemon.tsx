'use client'

import { useState } from 'react'

const colors = ['#195754','#803d38','#c48b37','#ac5536','#35485a','#386458','#8d3430','#bd8246','#1e4a4b','#486970','#a14e38','#ce983a']

function Shelf({width, used, left, spine}: {width:number, used:number, left:number, spine:number}) {
  return <div className="shelf" aria-hidden="true">
    <svg viewBox={`0 0 ${width} 108`} preserveAspectRatio="none" width="100%" height="100%">
      <defs>
        <pattern id="bindings" width={12*spine} height="108" patternUnits="userSpaceOnUse">
          {colors.map((fill,i) => <g key={fill} transform={`translate(${i*spine} ${[5,12,12,0,8,2][i%6]}) scale(${spine/100} 1)`}>
            <rect width="100" height="108" rx="8" ry="2" fill={fill}/>
            <path d="M10 0V108" stroke="#fff" opacity=".14" strokeWidth="9"/>
            <path d="M93 0V108" stroke="#1b1512" opacity=".45" strokeWidth="14"/>
            <path d="M0 7H100M0 10H100M0 88H100" stroke="#ffe0a2" opacity=".72"/>
            <rect x="20" y="23" width="60" height={i%3===0 ? 20 : 6} fill="#ffefc4" opacity=".72"/>
          </g>)}
        </pattern>
      </defs>
      <g transform={`translate(${left} 0)`}><rect width={used} height="108" fill="url(#bindings)"/></g>
    </svg>
  </div>
}

export default function Studio() {
  const [x,setX] = useState('237')
  const [y,setY] = useState('32')
  const [z,setZ] = useState(false)
  const width = Number(x)*10
  const spine = Number(y)
  const length = Number(x)*(z ? 9 : 10)
  const count = Math.floor(length/spine)
  const rest = length%spine
  const left = Math.floor(rest/2)
  const validX = Number.isInteger(Number(x)) && width>=400 && width<=6000
  const validY = Number.isInteger(spine) && spine>=5 && spine<=120
  return <main lang="el">
    <style>{styles}</style>
    <header>
      <div className="mark">
        <svg width="35" height="32" viewBox="0 0 35 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M2 28V4H8V28M11 28V1H17V28M1 28H34M1 10H8M11 22H17"/>
          <path stroke="#a34529" d="M26 27L19 6L25 4L32 25ZM24 20L30 18"/>
        </svg>
        ΒΙΒΛΙΟΔΕΤΕΙΟ
      </div>
      <button type="button" data-testid="reset" onClick={()=>{setX('237');setY('32');setZ(false)}}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M3 3V9H9M3 9a7 7 0 1 1 2 6"/>
        </svg>
        Επαναφορά
      </button>
    </header>
    <h1>Διάταξη ραφιού</h1>
    <div className="page">
      <section>
        <label>Μήκος ραφιού
          <span><input type="number" step="1" required min="40" max="600" data-testid="x" value={x} aria-invalid={!validX} onChange={e=>setX(e.target.value)}/>cm</span>
          <small>40 έως 600 cm</small>
        </label>
        <label>Πάχος κάθε βιβλίου
          <span><input type="number" step="1" required min="5" max="120" data-testid="y" value={y} aria-invalid={!validY} onChange={e=>setY(e.target.value)}/>mm</span>
          <small>5 έως 120 mm</small>
        </label>
        <label className="reserve">
          <input type="checkbox" data-testid="z" checked={z} onChange={e=>setZ(e.target.checked)}/>
          Εφεδρεία 10%
          <small>Κράτησε χώρο δεξιά για μελλοντικές προσθήκες.</small>
        </label>
      </section>
      <article aria-live="polite">
        {validX && validY ? <>
          <div className="results">
            <div>Μέγιστος αριθμός<div><b data-testid="main">{count}</b> {count===1?'βιβλίο':'βιβλία'}</div></div>
            <div>Ωφέλιμο υπόλοιπο<div><b data-testid="secondary">{rest}</b> mm</div></div>
          </div>
          <div className="key">
            <span>Ωφέλιμο μήκος <strong>{length} mm</strong></span>
            {z && <span>Εφεδρεία <strong>{width-length} mm</strong></span>}
          </div>
          <div className={z?'drawing hatched':'drawing'}>
            <Shelf width={width} used={count*spine} spine={spine} left={left}/>
          </div>
          <div className="scale"/>
          <div data-testid="extra" className="tip">
            <div className="edges">
              <span><strong>{left} mm</strong> αριστερά</span>
              <span><strong>{rest-left} mm</strong> {z ? 'πριν από την εφεδρεία' : 'δεξιά'}</span>
            </div>
            <h2>Κεντράρισμα της σειράς</h2>
            {left ? `Άφησε ${left} mm από το αριστερό άκρο μέχρι τη ράχη του πρώτου βιβλίου. ` : 'Βάλε το πρώτο βιβλίο στο αριστερό άκρο. '}
            {rest===0 ? 'Τα βιβλία καλύπτουν ακριβώς το ωφέλιμο μήκος.' :
              rest%2 ? 'Το υπόλοιπο είναι μονό, οπότε μένει ένα χιλιοστό παραπάνω δεξιά.' :
              'Έτσι το υπόλοιπο μοιράζεται εξίσου στα δύο άκρα.'}
          </div>
        </> : <p role="alert" data-testid="error">Συμπλήρωσε { !validX && 'μήκος από 40 έως 600 cm'}{!validX && !validY && ' και '}{!validY && 'πάχος από 5 έως 120 mm'} με ακέραιες τιμές.</p>}
      </article>
    </div>
  </main>
}

const styles = `
body{background:#f8f5ed;color:#173f39}
main{max-width:1100px;margin:auto;padding:36px 4%;font:16px/1.45 Arial,sans-serif}
header,.key,.edges,.results,button,.mark,label span{display:flex;align-items:center;justify-content:space-between}
header{border-bottom:1px solid;padding-bottom:18px}
.mark{font-size:13px;font-weight:bold;letter-spacing:2px;gap:12px}
button{font:inherit;background:none;color:inherit;gap:7px;border:1px solid #939f93;border-radius:30px;padding:8px 15px;cursor:pointer}
button:hover{background:#e2ebe2}
h1,h2,b{font-family:Georgia,serif}
h1{font-size:clamp(35px,5vw,56px);letter-spacing:-.04em;margin:28px 0}
.page{display:grid;grid-template-columns:29% minmax(0,1fr);gap:5%}
section{padding-right:14%;border-right:1px solid #c5c6b8}
label{display:block;font-weight:bold;margin-bottom:24px}
label span{margin:8px 0 4px;background:#fffefa;border:1px solid #88978a;border-radius:6px;padding-right:14px}
input{accent-color:#17524a}
input[type=number]{background:none;font:bold 24px Georgia;width:100%;border:0;color:inherit;padding:12px}
span:has(:invalid){border-color:#a3341b}
:focus-visible{outline:3px solid #16639c;outline-offset:2px}
small{font:14px/1.5 Arial;color:#556259}
.reserve{display:grid;gap:4px 10px;grid-template-columns:auto 1fr;cursor:pointer}
.reserve input{width:20px;height:20px;margin:1px 0;cursor:pointer}
.reserve small{grid-column:2}
.results{font-weight:bold;gap:14px}
.results>div+div{color:#993e24}
b{font-size:clamp(44px,7vw,80px);line-height:1.15;letter-spacing:-.05em}
.key,.edges{font-size:14px;gap:8px}
.key{margin:26px 0 10px}
.key span+span:before,.hatched:after{content:'';background:repeating-linear-gradient(130deg,#efe8d8 0 4px,#ac9f86 4px 5px)}
.key span+span:before{display:inline-block;width:14px;height:14px;vertical-align:middle;margin-right:5px}
.drawing{position:relative;border-bottom:5px solid #543626;background:#ece6da}
.hatched:after{position:absolute;inset:0 0 0 90%}
.hatched:before{content:'';position:absolute;left:90%;top:0;bottom:-15px;border-left:1px solid #993e24;z-index:1}
.hatched~.tip .edges{width:90%}
.shelf{height:110px}
.scale{height:10px;background:linear-gradient(to right,#62796d 1px,transparent 1px) left/10% 100%;border-right:1px solid #62796d}
.edges{align-items:start;margin:5px 0 18px}
.key span+span,.edges span+span{text-align:right}
.edges span{width:50%}
.edges strong{display:block;color:#993e24;font-size:17px}
h2{font-size:23px;margin:0 0 6px;padding-top:14px;border-top:1px solid #c5c6b8}
p{color:#932b17}
@media(max-width:740px){
main{padding:18px 5%}
.mark{font-size:11px;gap:5px;letter-spacing:1px}
button{font-size:14px;padding:8px}
h1{margin:16px 0}
.page{display:block}
section{border:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:15px}
label{margin:0;font-size:14px}
.reserve{grid-column:1/-1;margin-bottom:24px}
.results{font-size:14px;border-top:1px solid #c5c6b8;padding-top:14px}
.shelf{height:83px}
.key{margin-top:14px}
}
`
