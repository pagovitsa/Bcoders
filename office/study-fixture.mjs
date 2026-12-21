import {profile} from './development.mjs'
import {createHash} from 'node:crypto'

const h=v=>createHash('sha256').update(v).digest('hex')
export function study(issue='persistence'){
 return {role:27,guide:profile(issue).digest,pairs:['first','second'].map((project,i)=>({
  project:h(project),domain:h('domain'+i),criteria:h('criteria'+i),judge:h('reviewer'),required:10,optional:3,
  hidden:true,transfer:i===1,controlDetected:true,
  baseline:{author:h('original'),artifact:h('base'+i),budget:h('fixed'),quality:10,innovation:1},
  candidate:{author:h('next'),artifact:h('trial'+i),budget:h('fixed'),quality:10,innovation:2}
 }))}
}
