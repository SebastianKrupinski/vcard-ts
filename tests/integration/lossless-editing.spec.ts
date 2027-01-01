import { describe, expect, it } from 'vitest'
import { deserialize, deserializeCard, serialize, serializeProperty, VCardVersion } from '../../src'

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
