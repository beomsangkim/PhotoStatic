import { forwardRef } from 'react'
import { collectFromInput } from '../lib/collectFiles'
import type { InputFile } from '../types/exif'

/** Hidden directory picker; call ref.click() to open it. */
export const FolderInput = forwardRef<HTMLInputElement, { onFiles: (f: InputFile[]) => void }>(function FolderInput({ onFiles }, ref) {
  return (
    <input
      ref={ref}
      type="file"
      multiple
      className="hidden"
      data-testid="folder-input"
      {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
      onChange={(e) => {
        if (e.target.files?.length) onFiles(collectFromInput(e.target.files))
        e.target.value = ''
      }}
    />
  )
})
