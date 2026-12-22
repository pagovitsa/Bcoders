import './style.css'
export const metadata = { title:'Bcoders · R42',robots:{index:false,follow:false} }
export default function Layout({children}) {
  return <html lang="el"><head><link rel="icon" href="data:,"/></head><body>{children}</body></html>
}
