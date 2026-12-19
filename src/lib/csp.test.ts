import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const root = new URL('../../', import.meta.url)
const read = (p: string) => readFileSync(new URL(p, root), 'utf8')

describe('vercel.json CSP', () => {
  it('allows every inline script in index.html by hash', () => {
    const csp = (JSON.parse(read('vercel.json')).headers as { headers: { key: string; value: string }[] }[])
      .flatMap((h) => h.headers)
      .find((h) => h.key === 'Content-Security-Policy')!.value
    const inline = [...read('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    expect(inline.length).toBeGreaterThan(0)
    for (const s of inline) {
      const hash = `'sha256-${createHash('sha256').update(s).digest('base64')}'`
      expect(csp, 'index.html inline script changed: update its hash in vercel.json').toContain(hash)
    }
  })
})
