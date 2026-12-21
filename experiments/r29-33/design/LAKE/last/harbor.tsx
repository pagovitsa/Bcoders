"use client"

import { useState } from "react"

const routes = [
  { time: "08:15", place: "Καλλιθέα", seats: 3 },
  { time: "11:40", place: "Λίνδος", seats: 2 },
  { time: "17:20", place: "Σύμη", seats: 5 }
]

function Coast({ route }: { route: number }) {
  const sunX = [110, 211, 343][route]
  return <svg viewBox="0 0 480 450" aria-hidden="true">
    <g key={route} className="island">
      <circle cx={sunX} cy={[127, 84, 169][route]} r="72" fill="var(--sun)"/>
      <path d="M-500 206H25l74-32 58 13 76-40 110-18 83-39 60 19v144h-986Z" fill="#81b2ab"/>
      <path d="M-500 240H46l84-32 71 16 69-49 90-11 60-30 70 8v111h-990Z" fill="var(--sea)"/>
      {route===0 && <g fill="var(--paper)">
        <path d="M268 232v-36h51v-45h80v23h58v58Z"/>
        <path d="M319 148a40 40 0 0 1 80 0Z" fill="var(--red)"/>
        <path d="M373 112a40 40 0 0 1 26 36h-17Z" fill="#942540"/>
        <path d="M370 151h29v45h-29zm55 23h32v43h-32z" fill="#ecc594"/>
        {[285,310,335,360,385,410,435].map(x=>
          <path key={x} transform={"translate("+x+" 206)"} d="M-8 22V2a8 8 0 0 1 16 0v20Z" fill="var(--ink)"/>)}
      </g>}
      {route===1 && <g>
        <path fill="#d77e52" d="M195 237l87-84 34-56h111l64 101v40Z"/>
        <path fill="#f3b573" d="M195 237l87-84 34-56h33l-62 125Z"/>
        <path fill="var(--paper)" d="M302 102V75h11V61h19v10h55V58h20v13h19v33ZM206 229v-25h42v-15h44v42zm124 0v-24h38v-17h39v-18h40v29h36v34Z"/>
        <path stroke="var(--ink)" strokeWidth="5" d="M323 82v10m11-10v10m11-10v10m11-10v10m-91 112v14m148-32v12"/>
      </g>}
      {route===2 && [0,1,2].map(j=>
        <g key={j} transform={"translate("+[352,293,222][j]+" "+[89,140,188][j]+")"}>
          {[0,1,2,3,4].map(i=><g key={i} transform={"translate("+55*i+" "+(i%2)*-9+")"}>
            <path d="M0 56V10L26-5l26 15v46Z" fill={["var(--paper)","#f5b277","#ec8267"][(i+j)%3]}/>
            <path d="M0 10L26-5l26 15" stroke="#942540" fill="none" strokeWidth="6"/>
            <path d="M14 17v12m23-12v12M14 36v12m23-12v17" stroke="var(--ink)" strokeWidth="7"/>
          </g>)}
        </g>)}
      <path fill="var(--ink)" d="M185 255l44-26 60-10 34 9 52-13 110 12v41Z"/>
    </g>
    <path d="M-500 242H500v220H-500Z" fill="var(--sea)"/>
    <path d="M-500 260H170l-98 8h-572Zm1000 2H310l39 6h151ZM-500 307H67l-131 13h-436ZM500 320l-208 7 208 5Z" fill="#81b2ab"/>
    <path d="M-500 358H80l-127 19h-453ZM500 365H231l50-9h219ZM-500 413l640-16-95 22 455-25v75H-500Z" fill="var(--ink)"/>
    <g fill="var(--paper)">
      <path d="M177 92v209H76Q139 232 177 92Z"/>
      <path d="M186 112v188h110q-28-102-110-188Z" fill="var(--red)"/>
      <path d="M186 112v188h18Z" fill="#942540"/>
      <path d="M178 87V65l-60 12Z" fill="var(--red)"/>
      <path d="M181 66v251" stroke="var(--ink)" strokeWidth="4"/>
      <path d="M53 311h266l-42 33H81Z" fill="var(--ink)"/>
      <path d="M57 315h256l-8 6H62Zm-47 32 293-7 81 4-112 6 22 9-224-4 40-6Z"/>
      <path d="M138 370h140l-37 5H103Zm46 13h63l-74 7Z" fill="#81b2ab"/>
    </g>
    <path d="M19 48q15-1 26 11 4-15 17-17m-3 32q14-3 24 6 2-12 17-16M300 37q10-2 19 6 3-10 15-13" stroke="var(--ink)" strokeWidth="4" fill="none"/>
  </svg>
}

export default function Studio() {
  const [route, select] = useState(0)
  const [crew, setCrew] = useState(1)
  const [held, hold] = useState(false)
  const { time, place, seats } = routes[route]
  const fits = crew <= seats
  function focusAfterChange(id:string) {
    requestAnimationFrame(()=>document.getElementById(id)?.focus())
  }
  function changeCrew(size:number) {
    setCrew(size)
    if (size===1) focusAfterChange("increase")
    if (size===5) focusAfterChange("decrease")
  }
  function toggle() {
    hold(!held)
    focusAfterChange(held?"reserve":"reverse")
  }
  const alternatives = routes.filter(r=>r.seats>=crew).map(r=>r.place+" στις "+r.time)
  const size = crew === 1 ? "1 θέση" : crew+" θέσεις"

  return <main className="harbor" lang="el">
    <style>{styles}</style>
    <header>
      <svg width="40" height="40" viewBox="-20 -20 40 40" aria-hidden="true">
        <circle r="14" fill="none" stroke="currentColor" strokeWidth="2"/>
        <path fill="var(--red)" d="M0-20 5-5 20 0 5 5 0 20-5 5-20 0-5-5Z"/>
        <path d="M0-20 5-5 0 0 20 0 5 5 0 0 0 20-5 5 0 0-20 0-5-5 0 0Z" fill="currentColor"/>
      </svg>
      Ανεμολόγιο
      <small>Ιστιοπλοϊκός Όμιλος Ρόδου</small>
    </header>
    <article>
      <div className={"poster sky"+route} aria-hidden="true">
        <div className="print">
          <small>Απόπλους · {time}</small>
          <strong>{place}</strong>
        </div>
        <Coast route={route}/>
      </div>
      <div className="manifest">
        <small>Αύριο από τη Ρόδο</small>
        <h1>{held ? "Η κράτησή σου" : "Επίλεξε διαδρομή"}</h1>
        {routes.map(({place,time,seats},i)=>{
          const left = seats - (held && i===route ? crew : 0)
          return <button key={i} className="voyage" data-testid={"route"+i}
            disabled={held} aria-pressed={i===route} onClick={()=>select(i)}>
            <b>{time}</b> {place}
            <span><b data-testid={"seats"+i}>{left}</b> {left===1?"θέση":"θέσεις"}</span>
          </button>
        })}
        <div className="crew" role="group" aria-label="Πλήρωμα, 1 έως 5 άτομα">
          <div>Πλήρωμα<small>1–5 άτομα</small></div>
          <button id="decrease" data-testid="minus" disabled={held || crew===1} aria-label="Αφαίρεση ατόμου"
            onClick={()=>changeCrew(crew-1)}>−</button>
          <b aria-live="polite" data-testid="count">{crew}</b>
          <button id="increase" data-testid="plus" disabled={held || crew===5} aria-label="Προσθήκη ατόμου"
            onClick={()=>changeCrew(crew+1)}>+</button>
        </div>
        <div className="notice" role="status">
          {held ? "Έγινε κράτηση για "+size+" · "+place+" "+time :
            fits ? "Ελεύθερες θέσεις μετά την κράτηση · "+(seats-crew) :
            <b data-testid="alternative">Δεν χωράτε όλοι. Δοκίμασε {alternatives.join(" ή ")}.</b>}
        </div>
        <button data-testid="hold" className="reserve" id="reserve" disabled={held || !fits}
          onClick={toggle}>{held ? "Κράτηση σε ισχύ" : "Κράτησε "+size}</button>
        {held && <button className="reverse" id="reverse" data-testid="undo" onClick={toggle}>Αναίρεση κράτησης</button>}
      </div>
    </article>
  </main>
}

const styles = `
.harbor{
 --ink:#14213d;--paper:#fff6e3;--sand:#f6e8cf;--sea:#1b6f78;--red:#b72f45;--sun:#f28f3b;--mute:#4d5a75;
 background:var(--sand);color:var(--ink);font:500 16px/1.35 system-ui,sans-serif;
 min-height:100svh;padding:0 6vw 40px;box-sizing:border-box;font-variant-numeric:tabular-nums
}
.harbor header,.harbor article{max-width:1080px;margin:auto}
.harbor header{display:flex;align-items:center;gap:12px;padding:32px 0;font-size:26px;font-weight:800;letter-spacing:-.05em}
.harbor small{display:block;color:var(--mute);font:750 13px/1.4 system-ui;letter-spacing:.09em;text-transform:uppercase}
.harbor header small{margin-left:auto;text-align:right}
.harbor article{display:grid;grid-template-columns:45% 55%;background:var(--paper);border:2px solid;box-shadow:6px 6px var(--ink)}
.harbor .poster{position:relative;background:#b9dcd3;overflow:hidden;text-align:center;border-right:2px solid}
.harbor .sky1{background:#a1d4d7}
.harbor .sky2{background:#ffc094}
.harbor .poster svg{position:absolute;width:100%;bottom:-1px;left:0;overflow:visible}
.harbor .print{position:relative;z-index:1;padding-top:10%}
.harbor .print small{color:inherit}
.harbor strong,.harbor h1{font-family:Futura,"Century Gothic",system-ui,sans-serif;font-weight:850;letter-spacing:-.055em;line-height:1.15}
.harbor strong{display:block;font-size:clamp(44px,5.1vw,64px);margin-top:8px}
.harbor .manifest{padding:clamp(28px,4vw,56px)}
.harbor h1{font-size:clamp(28px,3vw,40px);margin:8px 0 28px}
.harbor button{background:none;color:inherit;font:inherit;cursor:pointer;min-height:44px;border:0;padding:0}
.harbor button:disabled{cursor:default}
.harbor button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.harbor .voyage{display:flex;align-items:center;gap:16px;padding:0 16px;min-height:72px;width:100%;border:1px solid #bcb8ae;font-size:clamp(16px,1.66vw,20px);margin-top:8px}
.harbor .voyage:before{content:"";width:14px;height:14px;border:2px solid var(--mute);border-radius:50%}
.harbor .voyage span{margin-left:auto;color:var(--mute);font-size:16px}
.harbor .voyage[aria-pressed=true]{border:2px solid;padding:0 15px;background:var(--sand)}
.harbor .voyage[aria-pressed=true]:before{background:var(--red);border-color:var(--red);box-shadow:inset 0 0 0 3px var(--sand)}
.harbor .crew{display:flex;align-items:center;font-weight:700;font-size:20px;margin:28px 0 20px}
.harbor .crew small{text-transform:none;letter-spacing:normal;font-weight:550;font-size:14px}
.harbor .crew b{width:56px;text-align:center}
.harbor .crew button{width:48px;height:48px;border:1px solid;font-size:26px}
.harbor .crew button:first-of-type{margin-left:auto}
.harbor .crew button:disabled{color:#827f78;border-color:#c5baa4}
.harbor .notice{color:var(--mute);font-size:16px;margin-bottom:12px}
.harbor .notice b{color:var(--red)}
.harbor .reserve,.harbor .reverse{width:100%;font-weight:750}
.harbor .reserve{color:var(--paper);background:var(--red);min-height:60px;font-size:20px}
.harbor .reverse{text-decoration:underline;text-underline-offset:4px;margin-top:8px}
.harbor .reserve:disabled{background:var(--sand);color:var(--mute)}
.harbor button:enabled:hover{background:var(--ink);color:var(--paper)}
.harbor button:enabled:hover span{color:inherit}
.harbor button:enabled:hover:before{border-color:var(--paper)}
@media(prefers-reduced-motion:no-preference){
 .harbor button:active:enabled{transform:translateY(2px)}
 .harbor .island{animation:land 250ms ease-out}
 .harbor .poster{transition:background 250ms ease-out}
 @keyframes land{from{transform:translateX(10%);opacity:.5}}
}
@media(max-width:960px){
 .harbor{padding-inline:4vw}
 .harbor .voyage{gap:10px;font-size:16px}
}
@media(max-width:800px){
 .harbor article{display:block;max-width:560px;box-shadow:3px 3px}
 .harbor header{padding:16px 0;max-width:560px;font-size:20px;gap:8px}
 .harbor header small{font-size:11px;max-width:135px;letter-spacing:.04em}
 .harbor .poster{height:clamp(144px,42vw,210px);border:0;border-bottom:2px solid}
 .harbor .poster svg{height:100%;width:auto;right:0;left:auto}
 .harbor .print{padding:4% 0 0 5%;text-align:left}
 .harbor strong{font-size:clamp(24px,7vw,40px);margin-top:4px}
 .harbor .manifest{padding:24px 16px}
 .harbor h1{margin-bottom:16px}
 .harbor .voyage{min-height:56px}
 .harbor .voyage span,.harbor .notice{font-size:14px}
 .harbor .crew{margin:20px 0 16px}
 .harbor .reserve{min-height:52px}
}
@media(max-width:370px){
 .harbor .voyage{gap:6px;padding:0 6px}
 .harbor .voyage[aria-pressed=true]{padding:0 5px}
 .harbor .print small{font-size:11px}
}`
