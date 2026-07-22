type Run = { text: string; bold?: boolean; italic?: boolean }

export function parseInlineFormatting(text: string): Run[] {
  const runs: Run[] = []
  let i = 0
  let current: Run = { text: '' }
  while (i < text.length) {
    // Bold **text**
    if (text.slice(i, i + 2) === '**') {
      if (current.text) { runs.push(current); current = { text: '' } }
      const end = text.indexOf('**', i + 2)
      if (end === -1) { current.text += text.slice(i); break }
      runs.push({ text: text.slice(i + 2, end), bold: true })
      i = end + 2
      continue
    }
    // Italic *text*
    if (text[i] === '*' && text[i + 1] !== '*') {
      if (current.text) { runs.push(current); current = { text: '' } }
      const end = text.indexOf('*', i + 1)
      if (end === -1) { current.text += text[i]; i++; continue }
      runs.push({ text: text.slice(i + 1, end), italic: true })
      i = end + 1
      continue
    }
    current.text += text[i]
    i++
  }
  if (current.text) runs.push(current)
  return runs
}
