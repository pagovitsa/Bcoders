"use strict"
const { app, Menu } = require("electron")
const { createServer } = require("node:http")
const { appendFileSync } = require("node:fs")
const { join, dirname } = require("node:path")
const { setTimeout: sleep } = require("node:timers/promises")
const log = message => appendFileSync(join(dirname(process.execPath),"result.txt"),message+"\n")
function fail(error) {
  log(String(error.stack || error))
  app.exit(1)
}
async function until(check,label) {
  for(let i=0;i<120;i++){
    if(await check()){ log(label); return }
    await sleep(75)
  }
  throw Error("Timeout: "+label)
}
let starts=0, interrupted=false, pdf
const server=createServer((req,res)=>{
  if(req.url==="/"){
    if(++starts===1) return req.socket.destroy()
    res.setHeader("Content-Type","text/html")
    return res.end('<a style="display:block;height:90px" href="/api/pdf?code=SLOW&width=80">Lab voucher</a>')
  }
  if(req.url==="/api/pdf?code=SLOW&width=80"){
    res.writeHead(200,{"Content-Type":"application/pdf"})
    res.write("%PDF-")
    res.on("close",()=>{interrupted=true})
    return
  }
  if(req.url==="/api/pdf?code=READY&width=80" && pdf){
    res.writeHead(200,{"Content-Type":"application/pdf"})
    return res.end(pdf)
  }
  res.writeHead(404).end()
})
async function smoke(win){
  const view=win.webContents
  const action=i=>Menu.getApplicationMenu().items[0].submenu.items[i].click()
  await until(()=>starts>=2 && win.getTitle().includes("Τοπική συνεδρία"),"reconnected")
  await view.executeJavaScript("history.pushState({},'', '/?next=1')",true)
  await until(()=>view.navigationHistory.canGoBack(),"history")
  action(0)
  await until(()=>view.getURL()==="http://127.0.0.1:39141/","back")
  function click(){
    for(const type of ["mouseDown","mouseUp"]) view.sendInputEvent({type,x:30,y:30,button:"left",clickCount:1})
  }
  click()
  await until(()=>win.getTitle().includes("Λήψη PDF"),"download")
  await sleep(250)
  action(2)
  await until(()=>interrupted && win.getTitle().includes("ακυρώθηκε"),"cancelled")
  pdf=await view.printToPDF({printBackground:true})
  await view.executeJavaScript("document.querySelector('a').href='/api/pdf?code=READY&width=80'")
  click()
  await until(()=>win.getTitle().includes("PDF στη μνήμη · "+pdf.length),"voucher received")
  action(3)
  await until(()=>win.getTitle().includes("Εικονική εκτύπωση σελίδας"),"virtual page printed")
  log("PASS")
  app.exit(0)
}
app.once("browser-window-created",(_,win)=>{
  win.hide()
  smoke(win).catch(fail)
})
server.on("error",fail)
server.listen(39141,"127.0.0.1",()=>require("./main.cjs"))
