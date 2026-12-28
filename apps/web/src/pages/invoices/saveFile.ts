/** Gives the user a file that was made in the browser, as a download. */
export function saveFile(content: Blob, name: string): void {
  const url = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Some browsers start to read the file only after the click has been handled.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
