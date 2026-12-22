"use strict"

const test = require("node:test")
const assert = require("node:assert/strict")
const { home, allowed, page, receipt, back, readPDF } = require("./policy.cjs")

test("restrict all requests and top-level navigation", () => {
  for (const url of ["https://example.org", "http://127.0.0.1:39142/", "file:///x", "data:,hello",
    "http://u@127.0.0.1:39141", "blob:" + home + "x", "broken"]) {
    assert.equal(allowed(url), false)
  }
  assert.ok(page(home + "?status=ready"))
  assert.ok(allowed(home + "api/state"))
  assert.equal(page(home + "api/state"), false)
})
test("back uses validated history only", () => {
  let index = 2
  const urls = ["https://example.org/", home, home + "#booking"]
  const history = {
    canGoBack: () => index > 0, getActiveIndex: () => index,
    getEntryAtIndex: i => ({ url: urls[i] }), goBack: () => index--
  }
  assert.ok(back(history))
  assert.equal(back(history), false)
  assert.equal(index, 1)
})
test("only the three voucher widths and exact keys", () => {
  const url = home + "api/pdf?code=AB12&width="
  for (const size of [48, 80, 102]) assert.ok(receipt(url + size))
  for (const suffix of ["", "47", "48&code=other", "48#more"]) assert.equal(receipt(url + suffix), false)
})
test("PDF intake rejects interrupted, incomplete or incorrect responses", async () => {
  const bytes = "%PDF-1.7\n%%EOF"
  const response = body => new Response(body, { headers: { "content-type": "application/pdf" } })
  const job = new AbortController()
  assert.deepEqual(await readPDF(response(bytes), job.signal), Buffer.from(bytes))
  await assert.rejects(readPDF(response("%PDF-1.7"), job.signal))
  await assert.rejects(readPDF(new Response(bytes), job.signal))
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("%PDF-1.7"))
      queueMicrotask(() => { job.abort(); controller.close() })
    }
  })
  await assert.rejects(readPDF(response(stream), job.signal), { name: "AbortError" })
})
