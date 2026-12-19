// Node has Blob/File but no FileReader; exifr reads Blobs through it in browsers and workers.
if (typeof globalThis.FileReader === 'undefined') {
  class NodeFileReader {
    result: ArrayBuffer | null = null
    onloadend: (() => void) | null = null
    onerror: ((e: unknown) => void) | null = null
    readAsArrayBuffer(blob: Blob) {
      blob.arrayBuffer().then(
        (b) => { this.result = b; this.onloadend?.() },
        (e) => this.onerror?.(e),
      )
    }
  }
  ;(globalThis as Record<string, unknown>).FileReader = NodeFileReader
}
