/** Datei teilen (iPhone: «Sichern in Dateien») oder herunterladen */
export async function saveBlob(blob: Blob, name: string): Promise<'shared' | 'saved'> {
  const file = new File([blob], name, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch {
      /* abgebrochen oder nicht erlaubt: herunterladen */
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  return 'saved'
}
