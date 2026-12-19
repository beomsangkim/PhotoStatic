import { describe, expect, it } from 'vitest'
import { collectFromEntries, collectFromInput, isMobileDevice, isSupported, LOOSE_ROOT, PICKED_ROOT, splitBySubfolder, subfolderOptions, type FileSystemEntryLike } from './collectFiles'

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
  it('puts loose picked photos under the given group name', () => {
    const f = new File(['x'], 'IMG_0001.HEIC')
    expect(collectFromInput([f], PICKED_ROOT)).toEqual([{ file: f, rootFolder: PICKED_ROOT, relPath: 'IMG_0001.HEIC' }])
    expect(collectFromInput([f])[0].rootFolder).toBe(LOOSE_ROOT)
  })
})

describe('isMobileDevice', () => {
  it('treats phones and iPads as mobile', () => {
    expect(isMobileDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15', 5)).toBe(true)
    expect(isMobileDevice('Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 SamsungBrowser/26.0 Mobile', 5)).toBe(true)
    expect(isMobileDevice('Mozilla/5.0 (Linux; Android 14; SM-S918N; wv) AppleWebKit/537.36 KAKAOTALK 10.8.0', 5)).toBe(true)
    // iPadOS reports a desktop Mac user agent but has a touch screen.
    expect(isMobileDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15', 5)).toBe(true)
  })
  it('treats desktops as not mobile', () => {
    expect(isMobileDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15', 0)).toBe(false)
    expect(isMobileDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36', 0)).toBe(false)
  })
})

const inp = (rootFolder: string, relPath: string) => ({ file: new File(['x'], relPath.split('/').pop()!), rootFolder, relPath })

describe('subfolderOptions', () => {
  it('lists photo-bearing subfolders when one folder holds two or more', () => {
    const files = [inp('Photos', '2025_Seoul/a.jpg'), inp('Photos', '2025_Seoul/day2/b.jpg'), inp('Photos', '2024_Tokyo/c.jpg'), inp('Photos', 'd.jpg')]
    expect(subfolderOptions(files)).toEqual({
      parent: 'Photos',
      subs: [
        { name: '2024_Tokyo', count: 1 },
        { name: '2025_Seoul', count: 2 },
      ],
      loose: 1,
    })
  })
  it('returns null for a single subfolder, several roots, or loose files', () => {
    expect(subfolderOptions([inp('Trip', 'day1/a.jpg'), inp('Trip', 'b.jpg')])).toBeNull()
    expect(subfolderOptions([inp('A', 'x/a.jpg'), inp('A', 'y/a.jpg'), inp('B', 'b.jpg')])).toBeNull()
    expect(subfolderOptions([inp(LOOSE_ROOT, 'a.jpg')])).toBeNull()
    expect(subfolderOptions([])).toBeNull()
  })
})

describe('splitBySubfolder', () => {
  const files = [inp('Photos', '2025_Seoul/a.jpg'), inp('Photos', '2025_Seoul/day2/b.jpg'), inp('Photos', '2024_Tokyo/c.jpg'), inp('Photos', 'd.jpg')]
  it('turns each kept subfolder into its own folder and drops the rest', () => {
    expect(splitBySubfolder(files, ['2025_Seoul'], false).map((f) => [f.rootFolder, f.relPath])).toEqual([
      ['2025_Seoul', 'a.jpg'],
      ['2025_Seoul', 'day2/b.jpg'],
    ])
  })
  it('keeps photos sitting directly in the parent under the parent name', () => {
    expect(splitBySubfolder(files, ['2024_Tokyo'], true).map((f) => [f.rootFolder, f.relPath])).toEqual([
      ['2024_Tokyo', 'c.jpg'],
      ['Photos', 'd.jpg'],
    ])
  })
})
