import { forwardRef } from 'react'
import { collectFromInput, PICKED_ROOT } from '../lib/collectFiles'
import type { InputFile } from '../types/exif'

/** Photo and RAW types for the phone picker; image/* makes iOS and Android offer the photo library. */
const PHOTO_ACCEPT = 'image/*,.heic,.heif,.jpg,.jpeg,.tif,.tiff,.dng,.nef,.arw,.cr2,.cr3,.raf'

/** Hidden picker; call ref.click() to open it. 'folder' picks a whole folder (desktop), 'photos' picks many photos (phones). */
export const FolderInput = forwardRef<HTMLInputElement, { onFiles: (f: InputFile[]) => void; mode?: 'folder' | 'photos' }>(function FolderInput(
  { onFiles, mode = 'folder' },
  ref,
) {
  return (
    <input
      ref={ref}
      type="file"
      multiple
      className="hidden"
      data-testid={mode === 'folder' ? 'folder-input' : 'photo-input'}
      {...(mode === 'folder' ? ({ webkitdirectory: '', directory: '' } as Record<string, string>) : { accept: PHOTO_ACCEPT })}
      onChange={(e) => {
        if (e.target.files?.length) onFiles(collectFromInput(e.target.files, mode === 'photos' ? PICKED_ROOT : undefined))
        e.target.value = ''
      }}
    />
  )
})
