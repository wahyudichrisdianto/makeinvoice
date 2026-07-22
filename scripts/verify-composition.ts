import { compositionFixture, invalidHeaderLayoutFixture, legacyTemplateDesignFixture } from '../src/lib/blocks/fixtures'
import { migrateComposition } from '../src/lib/blocks/migrate'
import { templateCompositionSchema } from '../src/lib/blocks/types'

const fixtureResult = templateCompositionSchema.safeParse(compositionFixture)
if (!fixtureResult.success) throw new Error(`Fixture composition must validate: ${fixtureResult.error.message}`)

const invalidResult = templateCompositionSchema.safeParse(invalidHeaderLayoutFixture)
if (invalidResult.success) throw new Error('An invalid header layout unexpectedly validated.')
if (!invalidResult.error.issues.some((issue) => issue.path.includes('layout'))) {
  throw new Error(`Invalid layout did not report a layout error: ${invalidResult.error.message}`)
}

const migrated = migrateComposition(legacyTemplateDesignFixture)
const migrationResult = templateCompositionSchema.safeParse(migrated.composition)
if (!migrationResult.success) throw new Error(`Migrated legacy design must validate: ${migrationResult.error.message}`)
if (!migrated.migrated) throw new Error('Legacy TemplateDesign fixture was not marked as migrated.')

console.log('Composition fixture, invalid-layout guard, and v1 → v2 migration verified.')
