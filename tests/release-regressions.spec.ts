import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createCard, deserialize, deserializeCard, serialize, serializeProperty, VCardVersion,
  VParameterCollection, VParameterTags, VPropertyGeoType, VPropertyTextType, VPropertyUriGeoValue,
} from '../src'
import { foldContentLine, unfoldContentLines } from '../src/codecs/contentLine'

function card(line: string, version = '4.0'): string {
  return ['BEGIN:VCARD', `VERSION:${version}`, 'FN:Jane', 'N:Doe;Jane;;;', line, 'END:VCARD'].join('\r\n')
}

function property(line: string, version?: string): string {
  return serializeProperty(deserializeCard(card(line, version)).properties.at(-1)!)
}

describe('data preservation', () => {
  it('reads the data URI scheme without regard to case', () => {
    expect(property('PHOTO:DATA:image/png;base64,AAAA')).toBe('PHOTO:data:image/png;base64,AAAA')
  })

  it('keeps unescaped semicolons in a gender identity', () => {
    expect(property('GENDER:O;one;two')).toBe('GENDER:O;one\\;two')
  })

  it.each([
    ['BDAY:circa 1960', 'BDAY:circa 1960'],
    ['BDAY;VALUE=time:noon', 'BDAY;VALUE=time:noon'],
    ['REV:2020-01-01Tfoo', 'REV:2020-01-01Tfoo'],
    ['BDAY:2020-01-01Tfoo', 'BDAY:2020-01-01Tfoo'],
    ['BDAY;VALUE=date-time:2020-01-01', 'BDAY;VALUE=date-time:20200101'],
    ['BDAY:2020-01-01T10:00:00Z', 'BDAY:20200101T100000Z'],
  ])('changes the version of %s without losing it', (input, expected) => {
    const parsed = deserializeCard(card(input, '3.0'))
    parsed.version = VCardVersion.V4_0
    expect(serialize(parsed)).toContain(`\r\n${expected}\r\n`)
  })

  it('accepts trailing whitespace on card boundaries', () => {
    const input = card('NOTE:x').replace('BEGIN:VCARD', 'BEGIN:VCARD ').replace('END:VCARD', 'END:VCARD ')
    expect(deserialize(input)).toHaveLength(1)
  })
})

describe('geographic values', () => {
  it.each([
    [1e-7, 2, 'geo:0.0000001,2'],
    [-1.25e-9, 2, 'geo:-0.00000000125,2'],
    [1.5e21, 0, 'geo:1500000000000000000000,0'],
  ])('writes %s,%s without an exponent', (latitude, longitude, expected) => {
    const text = new VPropertyUriGeoValue(latitude, longitude).serialize()
    expect(text).toBe(expected)
    expect(new VPropertyUriGeoValue().deserialize(text).latitude).toBe(latitude)
  })

  it('rejects coordinates that are not finite', () => {
    expect(() => serializeProperty(new VPropertyGeoType('GEO', new VPropertyUriGeoValue(NaN, 1)))).toThrow('finite')
  })

  it('keeps the URI parts and coordinates in step', () => {
    const value = new VPropertyUriGeoValue(1, 2)
    value.latitude = 9
    expect([value.scheme, value.reference]).toEqual(['geo', '9,2'])
    value.reference = '5,6;u=10'
    expect([value.latitude, value.longitude, value.serialize()]).toEqual([5, 6, 'geo:5,6;u=10'])
    value.scheme = ''
    expect([value.reference, value.serialize()]).toEqual(['5;6', '5;6'])
    expect(() => { value.scheme = 'https' }).toThrow('unsupported scheme')
  })
})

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

describe('line folding', () => {
  it.each(['a'.repeat(75), 'a'.repeat(76), 'é'.repeat(200), 'a' + '😀'.repeat(100), '漢'.repeat(99), ''])(
    'limits every line to 75 bytes and unfolds to the original', line => {
      const folded = foldContentLine(line)
      for (const part of folded.split('\r\n')) expect(Buffer.byteLength(part)).toBeLessThanOrEqual(75)
      expect(unfoldContentLines(folded)).toEqual([line])
    })

  it('does not fold a line of exactly 75 bytes', () => {
    expect(foldContentLine('a'.repeat(75))).toBe('a'.repeat(75))
  })
})

describe('property ids', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('creates UUIDs where crypto.randomUUID is unavailable', () => {
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
    const ids = [1, 2].map(() => new VPropertyTextType('NOTE', 'x').id)
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(ids[0]).not.toBe(ids[1])
  })
})
