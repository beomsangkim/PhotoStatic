import { describe, expect, it } from 'vitest'
import { collectFromEntries, collectFromInput, isSupported, type FileSystemEntryLike } from './collectFiles'

const fileEntry = (name: string): FileSystemEntryLike => ({
  isFile: true,
  isDirectory: false,
  name,
  file: (cb) => cb(new File(['x'], name)),
})

/** A directory whose reader hands out entries in batches of 100, like Chrome. */
const dirEntry = (name: string, children: FileSystemEntryLike[]): FileSystemEntryLike => ({
  isFile: false,
  isDirectory: true,
  name,
  createReader: () => {
    let i = 0
    return {
      readEntries: (cb) => {
        const batch = children.slice(i, i + 100)
        i += 100
        setTimeout(() => cb(batch), 0)
      },
    }
  },
})

describe('isSupported', () => {
  it('accepts photo and raw extensions in any case', () => {
    for (const n of ['a.jpg', 'a.JPEG', 'a.heic', 'a.tif', 'a.NEF', 'a.arw', 'a.cr2', 'a.CR3', 'a.raf', 'a.dng']) expect(isSupported(n)).toBe(true)
  })
  it('ignores sidecars and system files', () => {
    for (const n of ['a.xmp', '.DS_Store', 'a.mov', 'noext', 'a.png']) expect(isSupported(n)).toBe(false)
  })
})

describe('collectFromEntries', () => {
  it('reads every batch of a large folder', async () => {
    const kids = Array.from({ length: 250 }, (_, i) => fileEntry(`DSC_${i}.JPG`))
    const files = await collectFromEntries([dirEntry('Trip', kids)])
    expect(files).toHaveLength(250)
    expect(files[0]).toMatchObject({ rootFolder: 'Trip', relPath: 'DSC_0.JPG' })
  })
  it('recurses into subfolders and skips unsupported files', async () => {
    const files = await collectFromEntries([
      dirEntry('Trip', [fileEntry('a.jpg'), fileEntry('a.xmp'), fileEntry('.DS_Store'), dirEntry('raw', [fileEntry('a.nef')])]),
    ])
    expect(files.map((f) => f.relPath).sort()).toEqual(['a.jpg', 'raw/a.nef'])
  })
  it('groups loose dropped files under one root', async () => {
    const files = await collectFromEntries([fileEntry('x.jpg')])
    expect(files[0]).toMatchObject({ rootFolder: '(폴더 밖 파일)', relPath: 'x.jpg' })
  })
})

describe('collectFromInput', () => {
  it('splits webkitRelativePath into root and relative path', () => {
    const f = new File(['x'], 'a.jpg')
    Object.defineProperty(f, 'webkitRelativePath', { value: 'Trip/day1/a.jpg' })
    const g = new File(['x'], 'b.txt')
    Object.defineProperty(g, 'webkitRelativePath', { value: 'Trip/b.txt' })
    expect(collectFromInput([f, g])).toEqual([{ file: f, rootFolder: 'Trip', relPath: 'day1/a.jpg' }])
  })
})
