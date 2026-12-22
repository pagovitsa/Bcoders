"use strict"

const origin = "http://127.0.0.1:39141"
const home = origin + "/"

function allowed(raw) {
  try {
    const url = new URL(raw)
    return url.origin === origin && url.protocol === "http:" && !url.username && !url.password
  } catch {
    return false
  }
}

function page(raw) {
  return allowed(raw) && new URL(raw).pathname === "/"
}

function receipt(raw) {
  if (!allowed(raw)) return false
  const url = new URL(raw)
  const params = url.searchParams
  return url.pathname === "/api/pdf" && !url.hash && params.size === 2 &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(params.get("code") || "") &&
    ["48", "80", "102"].includes(params.get("width"))
}

function back(history) {
  if (!history.canGoBack()) return false
  const previous = history.getEntryAtIndex(history.getActiveIndex() - 1)
  if (!previous || !page(previous.url)) return false
  history.goBack()
  return true
}

async function readPDF(response, signal) {
  const maxBytes = 4 * 1024 * 1024
  if (response.status !== 200 || response.headers.get("content-type")?.split(";")[0] !== "application/pdf" ||
      !response.body || Number(response.headers.get("content-length")) > maxBytes) {
    await response.body?.cancel()
    throw Error("Rejected PDF response")
  }
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    signal.throwIfAborted()
    size += chunk.length
    if (size > maxBytes) throw Error("Oversized PDF")
    chunks.push(chunk)
  }
  signal.throwIfAborted()
  const data = Buffer.concat(chunks)
  if (data.subarray(0, 5).toString() !== "%PDF-" || !data.subarray(-64).toString().trimEnd().endsWith("%%EOF"))
    throw Error("Incomplete PDF")
  return data
}

module.exports = { home, allowed, page, receipt, back, readPDF }
