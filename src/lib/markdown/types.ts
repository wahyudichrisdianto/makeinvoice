export type PatternMatcherResult = { blockType: string; config: Record<string, unknown> }
export type PatternMatcher = { id: string; detect: (line: string) => boolean; build: (line: string) => PatternMatcherResult }
