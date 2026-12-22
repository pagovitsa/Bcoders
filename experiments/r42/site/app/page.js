const projects=['Tide Kiln · Κατάστημα','Clay · Κρατήσεις','Lintel · Portfolio']
const arms=['Α · Βάση','Β · Εσωτερικές οδηγίες','Γ · Εξωτερικές μέθοδοι','Δ · Επιλογή ανά έργο','Ε · Εξειδικευμένη ανασκόπηση']
export default function Gallery(){
 return <main><a href="/">← Bcoders</a><small>R42 / ΕΡΓΑΣΤΗΡΙΟ</small><h1>Βιβλιοθήκη πρωτοτύπων</h1>
 <p>Δοκιμαστικά δεδομένα σε αυτόν τον browser. Καμία πραγματική παραγγελία ή κράτηση.</p>
 {projects.map((title,i)=><section key={title}><h2>{title}</h2>
 {arms.map((name,j)=><div className="row" key={name}><b>{name}</b>
 {[1,2,3].map(n=><a key={n} href={'/r42/'+'ABCDE'[j]+n+'abc'[i]+'/#home'}>Δοκιμή {n}</a>)}</div>)}</section>)}</main>
}
