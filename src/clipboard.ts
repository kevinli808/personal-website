export async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Use the fallback when clipboard permissions are unavailable.
    }
  }

  const previousFocus = document.activeElement
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.cssText = 'position:fixed;top:-9999px;opacity:0'

  try {
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    if (!document.execCommand('copy')) throw new Error('Clipboard access was denied.')
  } finally {
    textarea.remove()
    if (previousFocus instanceof HTMLElement) previousFocus.focus()
  }
}
