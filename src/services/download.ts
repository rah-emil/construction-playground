export function downloadText(fileName: string, content: string, mime: 'text/csv' | 'application/json'): void {
  // The BOM makes Excel read Cyrillic CSV as UTF-8.
  const text = mime === 'text/csv' ? `\ufeff${content.replace(/^\ufeff/, '')}` : content
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
