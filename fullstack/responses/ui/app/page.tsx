import Desk from "../components/Desk"
import { logout } from "../lib/auth"

export default function Page() {
  return <Desk logoutAction={logout}/>
}
