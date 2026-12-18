const MAGIC = 'FUJIFILMCCD-RAW'

/** Locates the JPEG preview inside a Fujifilm RAF header (first 100 bytes). */
export function findRafJpeg(head: DataView): { offset: number; length: number } | null {
  if (head.byteLength < 92) return null
  const magic = new TextDecoder('ascii').decode(new Uint8Array(head.buffer, head.byteOffset, MAGIC.length))
  if (magic !== MAGIC) return null
  const offset = head.getUint32(84)
  const length = head.getUint32(88)
  if (!offset || !length) return null
  return { offset, length }
}
