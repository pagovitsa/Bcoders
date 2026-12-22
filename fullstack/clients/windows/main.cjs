"use strict"

const { app, BrowserWindow, Menu, session, ipcMain } = require("electron")
const path = require("node:path")
const { home, allowed, page, receipt, back, readPDF } = require("./policy.cjs")

app.whenReady().then(() => {
  const local = session.fromPartition("transfer-lab", { cache: false })
  local.setPermissionCheckHandler(() => false)
  local.setPermissionRequestHandler((_contents, _permission, reply) => reply(false))
  local.webRequest.onBeforeRequest((request, reply) => {
    const ok = request.resourceType === "mainFrame" ? page(request.url) :
      request.resourceType !== "subFrame" && allowed(request.url)
    reply({ cancel: !ok })
  })
  local.on("will-download", event => event.preventDefault())

  const win = new BrowserWindow({
    width: 1060, height: 760,
    webPreferences: {
      session: local, preload: path.join(__dirname, "preload.cjs"),
      sandbox: true, contextIsolation: true, nodeIntegration: false,
      devTools: false, webviewTag: false, webSecurity: true
    }
  })
  const view = win.webContents
  const status = text => {
    if (!win.isDestroyed()) win.setTitle("Γραμμή · " + text)
  }
  win.on("page-title-updated", event => event.preventDefault())
  view.setWindowOpenHandler(() => ({ action: "deny" }))
  for (const event of ["will-navigate", "will-redirect"]) {
    view.on(event, (e, url) => { if (!page(url)) e.preventDefault() })
  }

  let pending
  let reconnect
  function cancel() {
    if (!pending) return
    pending.abort()
    pending = undefined
    status("Η λήψη ακυρώθηκε")
  }
  function trusted(event) {
    return event.sender === view && event.senderFrame === view.mainFrame && page(view.getURL())
  }
  ipcMain.on("voucher-pdf", async (event, url) => {
    if (!trusted(event) || typeof url !== "string" || !receipt(url)) return
    cancel()
    const job = new AbortController()
    pending = job
    const timeout = setTimeout(() => job.abort(), 15000)
    status("Λήψη PDF · Esc για ακύρωση")
    try {
      const response = await local.fetch(url, {
        credentials: "include", redirect: "error", cache: "no-store", signal: job.signal
      })
      const voucher = await readPDF(response, job.signal)
      if (pending === job) status("PDF στη μνήμη · " + voucher.length + " byte · Χωρίς αποθήκευση")
    } catch {
      if (pending === job) status("Η λήψη PDF διακόπηκε")
    } finally {
      clearTimeout(timeout)
      if (pending === job) pending = undefined
    }
  })

  async function load() {
    clearTimeout(reconnect)
    if (win.isDestroyed() || view.isLoadingMainFrame()) return
    cancel()
    try {
      await win.loadURL(home)
      status("Τοπική συνεδρία")
    } catch {
      if (win.isDestroyed()) return
      status("Εκτός σύνδεσης · Νέα προσπάθεια σε 3 δευτερόλεπτα")
      reconnect = setTimeout(load, 3000)
    }
  }
  ipcMain.on("connection", (event, online) => {
    if (!trusted(event)) return
    if (!online) cancel()
    // The open application refreshes its own data without discarding the form.
    status(online ? "Επανασύνδεση" : "Εκτός σύνδεσης")
  })
  async function virtualPrint() {
    if (!page(view.getURL())) return
    try {
      const pdf = await view.printToPDF({ printBackground: true })
      status("Εικονική εκτύπωση σελίδας · " + pdf.length + " byte")
    } catch {
      status("Η εικονική εκτύπωση απέτυχε")
    }
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: "Γραμμή", submenu: [
    { label: "Πίσω", accelerator: "Alt+Left", click: () => {
      cancel()
      if (!back(view.navigationHistory)) status("Αρχική σελίδα")
    } },
    { label: "Επαναφόρτωση", accelerator: "Ctrl+R", click: load },
    { label: "Ακύρωση λήψης PDF", accelerator: "Esc", click: cancel },
    { label: "Εικονική εκτύπωση σελίδας", accelerator: "Ctrl+P", click: virtualPrint },
    { role: "quit", label: "Έξοδος" }
  ] }]))
  win.on("closed", () => { clearTimeout(reconnect); cancel() })
  load()
})
app.on("window-all-closed", () => app.quit())
