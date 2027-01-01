import { describe, expect, it } from 'vitest'

import {
  decodePropertyValue,
  encodePropertyValue,
  splitPropertyValue,
} from '../../../src/codecs/propertyValue'
import { VPropertyNameValue } from '../../../src/properties/VPropertyNameValue'
import { VPropertyAddressValue } from '../../../src/properties/VPropertyAddressValue'
import { VPropertyOrganizationValue } from '../../../src/properties/VPropertyOrganizationValue'
import { VPropertyGenderValue } from '../../../src/properties/VPropertyGenderValue'

describe('property value codec', () => {
  it.each([
    [String.raw`a\:b`, 'a:b'],
    [String.raw`\"quoted\"`, '"quoted"'],
    [String.raw`C:\Users\9`, String.raw`C:\Users\9`],
  ])('reads the unnecessary escape in %j', (encoded, decoded) => {
    expect(decodePropertyValue(encoded)).toBe(decoded)
    expect(decodePropertyValue(encodePropertyValue(decoded))).toBe(decoded)
  })

  it('rejects a trailing backslash', () => {
    expect(() => decodePropertyValue('a\\')).toThrow('Invalid text escape')
  })

  it('preserves escaped literal backslashes before arbitrary characters', () => {
    const literal = String.raw`path\q\:end` + '\\'
    expect(decodePropertyValue(encodePropertyValue(literal))).toBe(literal)
  })

  it.each(['\r', '\r\n', '\n'])('normalizes and escapes newline %j', newline => {
    const encoded = encodePropertyValue(`one${newline}EMAIL:evil@example.com`)

    expect(encoded).toBe('one\\nEMAIL:evil@example.com')
    expect(encoded).not.toMatch(/[\r\n]/)
    expect(decodePropertyValue(encoded)).toBe('one\nEMAIL:evil@example.com')
  })

  it('encodes and decodes text escape sequences', () => {
    const value = 'Line one\nDoe, Jane; C:\\Contacts'
    const encoded = 'Line one\\nDoe\\, Jane\\; C:\\\\Contacts'

    expect(encodePropertyValue(value)).toBe(encoded)
    expect(decodePropertyValue(encoded)).toBe(value)
  })

  it('splits structured values without consuming escapes', () => {
    const parts = splitPropertyValue('Doe\\;Sr.;Jane\\, Marie;;;', ';')

    expect(parts).toEqual(['Doe\\;Sr.', 'Jane\\, Marie', '', '', ''])
    expect(parts.map(decodePropertyValue)).toEqual([
      'Doe;Sr.',
      'Jane, Marie',
      '',
      '',
      '',
    ])
  })

  it('encodes structured name components before joining them', () => {
    const name = new VPropertyNameValue('Doe;Sr.', 'Jane, Marie')

    expect(name.serialize()).toBe('Doe\\;Sr.;Jane\\, Marie;;;')
  })

  it('encodes structured address components before joining them', () => {
    const address = new VPropertyAddressValue(
      undefined,
      undefined,
      '123 Main; Unit 4',
      'Toronto, GTA',
      undefined,
      undefined,
      'Canada',
    )

    expect(address.serialize())
      .toBe(';;123 Main\\; Unit 4;Toronto\\, GTA;;;Canada')
  })

  it('encodes structured organization components before joining them', () => {
    const organization = new VPropertyOrganizationValue(
      'Example; Inc.',
      ['Research, Development', 'Product; Design'],
    )

    expect(organization.serialize())
      .toBe('Example\\; Inc.;Research\\, Development;Product\\; Design')
    expect(new VPropertyOrganizationValue('Example').serialize())
      .toBe('Example')
  })

  it('encodes structured gender components before joining them', () => {
    const gender = new VPropertyGenderValue('F', 'non-binary; femme')

    expect(gender.serialize()).toBe('F;non-binary\\; femme')
  })
})
