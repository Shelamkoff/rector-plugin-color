import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { createColorSwatchPlugin } from '@shelamkoff/rector-plugin-color'

function picker(t, authority = {}) {
  const { window } = new JSDOM()
  const { document, AbortController, KeyboardEvent, Event } = window
  const lifetime = new AbortController()
  let current = { value: '#123456' }
  const commits = []
  const runtime = createColorSwatchPlugin().setup({
    ownerDocument: document, signal: lifetime.signal,
    showPopup(anchor, content, dispose) {
      document.body.append(content)
      return { close() {
        if (!content.isConnected) return
        content.remove()
        dispose()
      } }
    },
  })
  const widget = runtime.create('color1', current, {
    signal: lifetime.signal, isReadOnly: () => false, getData: () => current,
    updateData(change) {
      current = change(current)
      commits.push(current.value)
      widget.update(current)
    },
    ...authority,
  })
  t.after(() => { lifetime.abort(); widget.destroy(); runtime.destroy(); window.close() })
  const swatch = widget.element
  document.body.append(swatch)
  const key = (node, key) => node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  const field = () => document.querySelector('input[type=text]')
  return { document, KeyboardEvent, Event, widget, swatch, key, field, commits }
}

for (const state of ['read-only', 'revoked']) {
  test('a ' + state + ' color preview cannot survive an uncommitted Apply', t => {
    let locked = false, writes = 0
    const { document, Event, swatch, field, key } = picker(t, {
      isReadOnly: () => state === 'read-only' && locked,
      updateData() { writes++ },
    })
    swatch.click()
    const preview = document.querySelector('input[type=color]')
    preview.value = '#ff0000'
    preview.dispatchEvent(new Event('input'))
    assert.match(swatch.textContent, /^#ff0000$/i)
    locked = true
    key(field(), 'Enter')
    assert.equal(swatch.textContent, '#123456')
    assert.equal(field(), null)
    assert.equal(writes, state === 'read-only' ? 0 : 1)
    if (state === 'read-only') {
      swatch.click()
      assert.equal(field(), null)
    }
  })
}

test('a swatch previews changes, discards Escape and commits only a valid color to the same occurrence', t => {
  const { document, KeyboardEvent, Event, widget, swatch, key, field, commits } = picker(t)
  swatch.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }))
  assert.equal(field(), null)
  swatch.click()
  const preview = document.querySelector('input[type=color]')
  preview.value = '#ff0000'
  preview.dispatchEvent(new Event('input'))
  assert.match(swatch.textContent, /^#ff0000$/i)
  const draft = field()
  draft.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }))
  assert.equal(field(), draft)
  draft.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 229, bubbles: true }))
  assert.equal(field(), draft)
  key(field(), 'Escape')
  assert.equal(field(), null)
  assert.equal(swatch.textContent, '#123456')
  assert.deepEqual(commits, [])

  key(swatch, 'Enter')
  field().value = 'bad color'
  key(field(), 'Enter')
  assert.equal(field().getAttribute('aria-invalid'), 'true')
  assert.deepEqual(commits, [])
  field().value = 'rgb(34, 51, 68)'
  key(field(), 'Enter')
  assert.deepEqual(commits, ['#223344'])
  assert.equal(swatch.textContent, '#223344')
  assert.equal(field(), null)

  swatch.click()
  assert.equal(field().value, '#223344')
  widget.setReadOnly(true)
  swatch.click()
  assert.equal(field(), null)
  assert.equal(swatch.tabIndex, -1)
  assert.deepEqual(commits, ['#223344'])
})
