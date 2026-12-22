import Desk from './desk'
import { current } from '../lib/auth'
import { state } from '../lib/stock'
import { Failure } from '../lib/db'

export default async function Page() {
  try {
    return <Desk initial={await state(await current())}/>
  } catch (error) {
    if (error instanceof Failure && error.status === 401) return <Desk initial={null}/>
    throw error
  }
}
