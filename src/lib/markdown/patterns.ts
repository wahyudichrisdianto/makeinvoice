import type { PatternMatcher } from './types'

export const defaultPatterns: PatternMatcher[] = [
  {
    id: 'heading-1',
    detect: (line) => line.startsWith('# '),
    build: (line) => ({ blockType: 'free_text', config: { type: 'free_text', nodes: [{ kind: 'heading', level: 1, runs: [{ text: line.slice(2).trim() }] }] } }),
  },
  {
    id: 'heading-2',
    detect: (line) => line.startsWith('## '),
    build: (line) => ({ blockType: 'free_text', config: { type: 'free_text', nodes: [{ kind: 'heading', level: 2, runs: [{ text: line.slice(3).trim() }] }] } }),
  },
  {
    id: 'unordered-list',
    detect: (line) => /^[-*]\s/.test(line),
    build: (line) => ({ blockType: 'free_text', config: { type: 'free_text', nodes: [{ kind: 'list', ordered: false, items: [[{ text: line.replace(/^[-*]\s/, '') }]] }] } }),
  },
  {
    id: 'pipe-table',
    detect: (line) => /^\|.+\|$/.test(line) && line.split('|').filter(Boolean).length >= 2,
    build: (line) => {
      const cells = line.split('|').filter((c) => c.trim()).map((c) => c.trim())
      return { blockType: 'content_table', config: { type: 'content_table', rows: [cells] } }
    },
  },
]

export function matchPattern(line: string): PatternMatcher | undefined {
  return defaultPatterns.find((p) => p.detect(line))
}

export function canBuildBlock(line: string): boolean {
  return defaultPatterns.some((p) => p.detect(line))
}
