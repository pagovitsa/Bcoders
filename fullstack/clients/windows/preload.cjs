"use strict"

const { ipcRenderer } = require("electron")

// No generic IPC bridge is exposed to the page.
window.addEventListener("click", event => {
  const link = event.target.closest?.("a[href]")
  if (!link || !event.isTrusted) return
  const url = new URL(link.href)
  if (url.pathname === "/api/pdf") {
    event.preventDefault()
    ipcRenderer.send("voucher-pdf", url.href)
  }
}, true)

window.addEventListener("online", () => ipcRenderer.send("connection", true))
window.addEventListener("offline", () => ipcRenderer.send("connection", false))
