import { toBlob } from 'html-to-image'
import plex400 from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2?url'
import plex500 from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2?url'

let fontCss: Promise<string> | null = null

const toDataUrl = async (url: string) => {
  const blob = await (await fetch(url)).blob()
  return new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = () => rej(r.error)
    r.readAsDataURL(blob)
  })
}

/** Only the card's font, inlined; embedding every Pretendard subset would fetch ~90 files. */
function cardFontCss(): Promise<string> {
  fontCss ??= Promise.all([toDataUrl(plex400), toDataUrl(plex500)]).then(([a, b]) =>
    [
      [a, 400],
      [b, 500],
    ]
      .map(([src, w]) => `@font-face{font-family:"IBM Plex Mono";font-style:normal;font-weight:${w};src:url(${src}) format("woff2");}`)
      .join(''),
  )
  return fontCss
}

/** Renders a 1080×1920 card node to PNG; retries without fonts if embedding fails. */
export async function renderCardPng(node: HTMLElement): Promise<Blob> {
  const base = { width: 1080, height: 1920, pixelRatio: 1, cacheBust: false }
  try {
    const blob = await toBlob(node, { ...base, fontEmbedCSS: await cardFontCss() })
    if (blob) return blob
  } catch {
    /* fall through */
  }
  const blob = await toBlob(node, { ...base, skipFonts: true })
  if (!blob) throw new Error('PNG 생성 실패')
  return blob
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
