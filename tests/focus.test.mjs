import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createColorSwatchPlugin } from '@shelamkoff/rector-plugin-color'

test('leaving a picker restores the latest committed color and ignores detached controls', t => {
  const { window } = new JSDOM('<button>Next field</button>', { pretendToBeVisual: true })
  const { document } = window
  const next = document.querySelector('button')
  const lifetime = new window.AbortController()
  let data = { value: '#123456' }
  const writes = []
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
  const widget = runtime.create('color', data, {
    isReadOnly: () => false, signal: lifetime.signal, getData: () => data,
    updateData(change) { writes.push(change(data)) },
  })
  t.after(() => { widget.destroy(); runtime.destroy(); lifetime.abort(); window.close() })
  const swatch = widget.element
  document.body.append(swatch)
  swatch.click()
  const draft = document.querySelector('input[type=text]')
  draft.focus()
  data = { value: '#998877' }
  widget.update(data)
  const preview = document.querySelector('input[type=color]')
  preview.value = '#ff0000'
  preview.dispatchEvent(new window.Event('input'))
  assert.match(swatch.textContent, /^#ff0000$/i)
  next.focus()
  assert.equal(draft.isConnected, false)
  assert.equal(document.activeElement, next)
  assert.equal(swatch.textContent, '#998877')
  draft.value = '#334455'
  draft.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }))
  assert.deepEqual(writes, [])
})
