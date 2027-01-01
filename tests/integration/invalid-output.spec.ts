import { describe, expect, it } from 'vitest'
import { createCard, serialize, serializeProperty, VParameterCollection, VParameterTags, VPropertyTextType } from '../../src'

describe('serialization safety', () => {
  it.each([
    ['property name', new VPropertyTextType('NOTE:x', 'v')],
    ['property group', new VPropertyTextType('NOTE', 'v', 'a b')],
    ['parameter name', new VPropertyTextType('NOTE', 'v', null, new VParameterCollection([{ name: 'A:B', value: 'x' }]))],
  ])('rejects an invalid %s', (label, invalid) => {
    expect(() => serializeProperty(invalid)).toThrow(`Invalid ${label}`)
  })

  it.each(['BEGIN', 'end'])('rejects a property named %s', name => {
    const target = createCard()
    target.add(new VPropertyTextType(name, 'VCARD'))
    expect(() => serialize(target)).toThrow('reserved for card boundaries')
  })

  it('uses the registered SORT-AS parameter name', () => {
    expect(VParameterTags.SORT_AS).toBe('SORT-AS')
  })
})
