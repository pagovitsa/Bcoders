'use client'
import {useEffect,useState} from 'react'
import apps from './apps'
export default function Client({id}){
 const key='bc:r42:'+id
 const [page,show]=useState(null)
 const [value,set]=useState('')
 const [issue,warn]=useState('')
 useEffect(()=>{
   function route(){show(['#item','#finish'].includes(location.hash)?location.hash.slice(1):'home')}
   function sync(){try{set(localStorage.getItem(key)||'')}catch{warn('Η αποθήκευση δεν είναι διαθέσιμη.')}}
   sync(); route()
   addEventListener('hashchange',route)
   addEventListener('storage',sync)
   addEventListener('pageshow',sync)
   return ()=>{removeEventListener('hashchange',route);removeEventListener('storage',sync);removeEventListener('pageshow',sync)}
 },[key])
 function save(next,reset=false){
   if(typeof next!=='string'||next.length>500){warn('Μέγιστο μήκος 500 χαρακτήρες.');return}
   function commit(){
     try{
       const old=localStorage.getItem(key)||''
       if(!reset&&id.endsWith('a')&&(old.startsWith('Ordered ')||(next.startsWith('Ordered ')&&next!=='Ordered '+old))){
         set(old);return
       }
       localStorage.setItem(key,next);set(next);warn('')
     }catch{warn('Η αποθήκευση απέτυχε.')}
   }
   if(id.endsWith('a')){
     if(!navigator.locks){warn('Απαιτείται ασφαλές περιβάλλον με Web Locks.');return}
     return navigator.locks.request(key,commit).catch(()=>warn('Δεν αποκτήθηκε κλείδωμα. Δοκίμασε ξανά.'))
   }
   commit()
 }
 const App=apps[id]
 if(!page)return <p>Φόρτωση…</p>
 return <><header><a href="/r42/">← Όλα τα έργα</a><small>{id} · DEMO</small>
 <button onClick={()=>save('',true)}>Επαναφορά</button></header>
 {issue&&<p role="alert">{issue}</p>}
 <article lang="en" data-view={page}><App page={page} useStore={()=>[value,save]}/></article></>
}
