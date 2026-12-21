const el=id=>document.getElementById(id)
const labels={B:'Β · Λέξεις',C:'Γ · Θέμα',D:'Δ · Γράφος',E:'Ε · Υβριδική',F:'ΣΤ · Αυτόματη επιλογή'}
for (const a of data.order) {
  const r=data.summary[a]
  const tr=document.createElement('tr')
  for(const v of [labels[a],r.total,r.perfect,r.ui,r.extra,r.gainN,r.lossN]){
    const cell=document.createElement(tr.children.length?'td':'th')
    cell.textContent=v
    tr.append(cell)
  }
  el('summary').append(tr)
}
for (const p of Object.keys(data.apps).sort()){
  const opt=document.createElement('option')
  opt.textContent=p+'　'+data.apps[p].title
  opt.value=p
  el('project').add(opt)
}
let active=data.order[0]
for(const a of Object.keys(labels)){
  const button=document.createElement('button')
  button.textContent=labels[a].split(' ')[0]
  button.dataset.arm=a
  button.onclick=()=>{active=a;show()}
  el('tabs').append(button)
}
function show(){
  const p=el('project').value, app=data.apps[p], r=data.matrix[p][active]
  for(const button of el('tabs').children)button.setAttribute('aria-pressed',String(button.dataset.arm===active))
  el('shot').hidden=!r.shot
  if(r.shot)el('shot').src='data:image/png;base64,'+r.shot
  el('shot').alt=app.title+' · '+labels[active]
  el('name').textContent=labels[active]+'　/　'+r.id
  el('quality').textContent=r.score+' από 27 σωστές αποφάσεις'
  el('features').textContent='Διεπαφή '+r.ui+'/2　·　Εναλλακτική '+r.extra+'/4　·　Σχετικές σημειώσεις '+r.references+'/3'
  const box=el('example')
  box.replaceChildren()
  function line(text,style=''){
    const item=document.createElement('p')
    item.textContent=text
    item.className=style
    box.append(item)
  }
  const i=r.failed[0]
  if(i===undefined)line('Σωστή απάντηση για κάθε συνδυασμό και στις δύο εκτελέσεις.','good')
  else {
    line('Πρώτη αστοχία')
    line(app.fields.map((f,j)=>f.options[Math.floor(i/3**(2-j))%3]).join(' · '))
    line('Αναμενόμενο → '+app.outputs[data.oracle[p].outcomes[i]],'good')
    line('Εφαρμογή → '+(r.output[i]??'Αδυναμία εκτέλεσης'),'bad')
  }
  el('notes').replaceChildren()
  for (const text of r.notes){
    const li=document.createElement('li')
    li.textContent=text
    el('notes').append(li)
  }
  if(!r.notes.length)el('notes').textContent='Καμία διαθέσιμη σημείωση'
}
el('project').onchange=show
show()
