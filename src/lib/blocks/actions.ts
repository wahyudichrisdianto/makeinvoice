import { getBlockDefinition } from './registry'
import { layoutsForSection } from './types'
import type { BlockConfig, BlockInstance, BlockType, Column, Section, SectionRole, TemplateComposition } from './types'

function uid(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

function updateSection(composition: TemplateComposition, sectionId: string, update: (section: Section) => Section): TemplateComposition {
  return { ...composition, sections: composition.sections.map((section) => section.id === sectionId ? update(section) : section) }
}

export function addSection(composition: TemplateComposition, role: SectionRole = 'custom'): TemplateComposition {
  const section: Section = {
    id: uid('section'),
    role,
    layout: layoutsForSection(role)[0],
    pageBreak: role === 'items' ? 'auto' : 'avoid',
    columns: [{ id: uid('column'), width: 'full', blocks: [] }],
  } as Section
  return { ...composition, sections: [...composition.sections, section] }
}

export function deleteSection(composition: TemplateComposition, sectionId: string): TemplateComposition {
  return { ...composition, sections: composition.sections.filter((section) => section.id !== sectionId) }
}

export function moveSection(composition: TemplateComposition, sectionId: string, direction: -1 | 1): TemplateComposition {
  const index = composition.sections.findIndex((section) => section.id === sectionId)
  const target = index + direction
  if (index < 0 || target < 0 || target >= composition.sections.length) return composition
  const sections = [...composition.sections]
  ;[sections[index], sections[target]] = [sections[target], sections[index]]
  return { ...composition, sections }
}

export function updateSectionSettings(composition: TemplateComposition, sectionId: string, patch: Partial<Pick<Section, 'layout' | 'pageBreak'>>): TemplateComposition {
  return updateSection(composition, sectionId, (section) => ({ ...section, ...patch } as Section))
}

export function setSectionRole(composition: TemplateComposition, sectionId: string, role: SectionRole): TemplateComposition {
  return updateSection(composition, sectionId, (section) => ({ ...section, role, layout: layoutsForSection(role)[0] } as Section))
}

export function setSectionColumnCount(composition: TemplateComposition, sectionId: string, count: number): TemplateComposition {
  return updateSection(composition, sectionId, (section) => {
    const columns = section.columns.slice(0, count)
    while (columns.length < count) columns.push({ id: uid('column'), width: count === 1 ? 'full' : count === 2 ? '1/2' : '1/3', blocks: [] })
    return { ...section, columns: columns.map((column) => ({ ...column, width: count === 1 ? 'full' : column.width === 'full' ? count === 2 ? '1/2' : '1/3' : column.width })) } as Section
  })
}

export function setColumnWidth(composition: TemplateComposition, sectionId: string, columnId: string, width: Column['width']): TemplateComposition {
  return updateSection(composition, sectionId, (section) => ({ ...section, columns: section.columns.map((column) => column.id === columnId ? { ...column, width } : column) } as Section))
}

export function createBlock(type: BlockType): BlockInstance {
  const definition = getBlockDefinition(type)
  return { id: uid('block'), type, visible: true, config: clone(definition.defaultConfig) }
}

export function insertBlock(composition: TemplateComposition, sectionId: string, columnId: string, type: BlockType, index?: number): TemplateComposition {
  return updateSection(composition, sectionId, (section) => ({
    ...section,
    columns: section.columns.map((column) => {
      if (column.id !== columnId) return column
      const blocks = [...column.blocks]
      blocks.splice(index ?? blocks.length, 0, createBlock(type))
      return { ...column, blocks }
    }),
  } as Section))
}

export function updateBlockConfig(composition: TemplateComposition, blockId: string, config: BlockConfig): TemplateComposition {
  return { ...composition, sections: composition.sections.map((section) => ({ ...section, columns: section.columns.map((column) => ({ ...column, blocks: column.blocks.map((block) => block.id === blockId ? { ...block, config } : block) })) })) }
}

export function toggleBlock(composition: TemplateComposition, blockId: string): TemplateComposition {
  return { ...composition, sections: composition.sections.map((section) => ({ ...section, columns: section.columns.map((column) => ({ ...column, blocks: column.blocks.map((block) => block.id === blockId ? { ...block, visible: !block.visible } : block) })) })) }
}

export function deleteBlock(composition: TemplateComposition, blockId: string): TemplateComposition {
  return { ...composition, sections: composition.sections.map((section) => ({ ...section, columns: section.columns.map((column) => ({ ...column, blocks: column.blocks.filter((block) => block.id !== blockId) })) })) }
}

export function moveBlock(composition: TemplateComposition, blockId: string, destination: { sectionId: string; columnId: string; index: number }): TemplateComposition {
  let source: BlockInstance | undefined
  const without = {
    ...composition,
    sections: composition.sections.map((section) => ({
      ...section,
      columns: section.columns.map((column) => ({
        ...column,
        blocks: column.blocks.filter((block) => {
          if (block.id === blockId) source = block
          return block.id !== blockId
        }),
      })),
    })),
  }
  if (!source) return composition

  return updateSection(without, destination.sectionId, (section) => ({
    ...section,
    columns: section.columns.map((column) => {
      if (column.id !== destination.columnId) return column
      const blocks = [...column.blocks]
      blocks.splice(Math.max(0, Math.min(destination.index, blocks.length)), 0, source!)
      return { ...column, blocks }
    }),
  } as Section))
}

export function findBlock(composition: TemplateComposition, blockId: string) {
  for (const section of composition.sections) for (const column of section.columns) {
    const block = column.blocks.find((candidate) => candidate.id === blockId)
    if (block) return { block, section, column }
  }
  return undefined
}
