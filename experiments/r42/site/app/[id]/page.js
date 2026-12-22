import Client from '../Client'
import {ids} from '../ids'
export function generateStaticParams(){return ids.map(id=>({id}))}
export default async function Page({params}){return <Client id={(await params).id}/>}
