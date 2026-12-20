() => {
  const root = document.documentElement
  const targets = [...document.querySelectorAll('[data-qa-text]')]
  const clipsY = value => value === 'hidden' || value === 'clip'

  const A = root.scrollWidth > root.clientWidth
  const B = A || targets.some(element => {
    const style = getComputedStyle(element)
    return (style.overflowX !== 'visible' && element.scrollWidth > element.clientWidth) ||
      (clipsY(style.overflowY) && element.scrollHeight > element.clientHeight)
  })

  function opaque(element) {
    if (!getComputedStyle(element).backgroundColor.startsWith('rgb(')) return false
    for (let box = element; box; box = box.parentElement) {
      if (getComputedStyle(box).opacity !== '1') return false
    }
    return true
  }

  function unreadable(target) {
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owner = node.parentElement
      let left = 0, right = root.clientWidth, top = -Infinity, bottom = Infinity
      for (let box = owner; box && box !== root; box = box.parentElement) {
        const style = getComputedStyle(box)
        if (style.display === 'inline' || style.display === 'contents') continue
        const bounds = box.getBoundingClientRect()
        if (style.overflowX !== 'visible') {
          left = Math.max(left, bounds.left + box.clientLeft)
          right = Math.min(right, bounds.left + box.clientLeft + box.clientWidth)
        }
        if (clipsY(style.overflowY)) {
          top = Math.max(top, bounds.top + box.clientTop)
          bottom = Math.min(bottom, bounds.top + box.clientTop + box.clientHeight)
        }
      }

      for (const { index, 0: char } of node.data.matchAll(/\S/gu)) {
        range.setStart(node, index)
        range.setEnd(node, index + char.length)
        const rect = range.getBoundingClientRect()
        if (!rect.width || !rect.height) continue
        // Allow subpixel rounding and a little empty space around glyphs.
        if (rect.left < left - 1 || rect.right > right + 1 ||
            rect.top < top - 2 || rect.bottom > bottom + 2) return true

        const stack = document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        const depth = stack.indexOf(owner)
        if (depth > 0 && stack.slice(0, depth).some(opaque)) return true
      }
    }
    return false
  }

  // Include non-interactive overlays in hit testing, then restore the page.
  const sheet = new CSSStyleSheet()
  sheet.replaceSync('* { pointer-events: auto !important }')
  const original = [...document.adoptedStyleSheets]
  try {
    document.adoptedStyleSheets = [...original, sheet]
    return { A, B, C: B || targets.some(unreadable) }
  } finally {
    document.adoptedStyleSheets = original
  }
}
