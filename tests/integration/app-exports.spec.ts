import { readdirSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { deserialize, deserializeCard, serialize, VCard, VPropertyBinaryValue, VPropertyUriGeoValue, VPropertyUriValue } from '../../src'

const directory = new URL('../fixtures/apps/', import.meta.url)

function read(name: string): VCard {
  return deserializeCard(readFileSync(new URL(name, directory), 'utf8'))
}

function parse(line: string, version = '3.0'): VCard {
  return deserializeCard(['BEGIN:VCARD', `VERSION:${version}`, 'FN:Jane', 'N:Doe;Jane;;;', line, 'END:VCARD'].join('\r\n'))
}

describe('cards exported from real apps', () => {
  it.each(readdirSync(directory).filter(name => name.endsWith('.vcf')))('reads and writes %s', name => {
    const [card] = deserialize(readFileSync(new URL(name, directory), 'utf8'))
    const output = serialize(card)
    const [again] = deserialize(output)

    expect(serialize(again)).toBe(output)
    expect(again.properties.map(({ name, value }) => [name, value])).toEqual(
      card.properties.map(({ name, value }) => [name, value]),
    )
  })

  it.each(['gmail.vcf', 'iphone.vcf', 'mac-address-book.vcf'])('reads a usable URL from %s', name => {
    expect(read(name).urls[0].value).toMatchObject({ scheme: 'http', reference: '//www.ibm.com' })
  })

  it('removes unnecessary escapes from text', () => {
    expect(read('gmail.vcf').notes[0].value).toContain('"AS IS"')
    expect(read('mac-address-book.vcf').first('X-ABUID')?.value).toMatch(/^[^\\]+:ABPerson$/)
  })

  it('reads the photo from Address Book as base64 data', () => {
    const value = read('mac-address-book.vcf').photos[0].value
    expect(value).toBeInstanceOf(VPropertyBinaryValue)
    expect((value as VPropertyBinaryValue).data).toMatch(/^\/9j\/[A-Za-z0-9+/]+$/)
  })
})

describe('common mistakes', () => {
  it.each(['PHOTO;BASE64:AAAA', 'PHOTO;base64:AAAA', 'PHOTO;ENCODING=b;BASE64:AAAA'])('writes %s with ENCODING=b', line => {
    expect(serialize(parse(line))).toContain('\r\nPHOTO;ENCODING=b:AAAA\r\n')
  })

  it('still rejects other parameters without a value', () => {
    expect(() => parse('TEL;WORK:1')).toThrow('Invalid property parameter')
  })

  it.each([
    ['4.0', String.raw`GEO:geo:37.380\,-122.08`, 'GEO:geo:37.380,-122.08'],
    ['3.0', String.raw`GEO:37.380\;-122.08`, 'GEO:37.380;-122.08'],
  ])('reads escaped separators in %s %s', (version, line, expected) => {
    const card = parse(line, version)
    expect(card.geoLocations[0].value).toBeInstanceOf(VPropertyUriGeoValue)
    expect(card.geoLocations[0].value).toMatchObject({ latitude: 37.38, longitude: -122.08 })
    expect(serialize(card)).toContain(`\r\n${expected}\r\n`)
  })

  it('reads escaped separators in data and plain URIs', () => {
    expect(serialize(parse(String.raw`PHOTO:data:image/png\;base64\,AAAA`, '4.0')))
      .toContain('\r\nPHOTO:data:image/png;base64,AAAA\r\n')
    expect(parse(String.raw`URL:http\://example.com/a\,b`).urls[0].value).toBeInstanceOf(VPropertyUriValue)
    expect(serialize(parse(String.raw`URL:http\://example.com/a\,b`))).toContain('\r\nURL:http://example.com/a,b\r\n')
  })
})
