import './style.css'
export const metadata = { title:'Bcoders · R42',robots:{index:false,follow:false} }
export default function Layout({children}) {
  return <html lang="el"><body>{children}</body></html>
}
