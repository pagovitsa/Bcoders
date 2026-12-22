import {createHash} from 'node:crypto'

// This does not alter the production roster. Only root can issue the pinned
// short-lived one-request permit, checked separately by isolated() at spawn.
export function examination(request,proof,role,revision,now){
 if(request.office!=='roleEvidence'||request.action!=='exec'||!proof||
    proof.revision!==revision||proof.scope!=='cancellation-exam'||proof.examiner!==role||
    proof.project!==request.project||proof.project!=='office-000eed8d-9437-499b-86e5-939974b64b92'||
    !Number.isSafeInteger(proof.from)||!Number.isSafeInteger(proof.until)||
    now<proof.from||now>=proof.until||proof.until-proof.from>600000||
    proof.digest!==createHash('sha256').update(JSON.stringify(request)).digest('hex'))return false
 const goal=JSON.parse(request.goal)
 const grant={flow:{author:15},screens:{author:16,reviewer:39},atomic:{author:33},
   access:{author:30,reviewer:43},interface:{reviewer:40},privacy:{author:43},restore:{author:46}}
 return goal.project===request.project&&goal.attempt===request.attempt&&
   Object.hasOwn(grant,goal.id)&&grant[goal.id][goal.mode]===role&&
   role===(goal.mode==='author'?goal.role:goal.reviewer)
}
