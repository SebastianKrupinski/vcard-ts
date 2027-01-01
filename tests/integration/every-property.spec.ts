import { describe, expect, it } from 'vitest'

import { deserializeCard, propertyTypes, serialize, serializeProperty, VCard } from '../../src'

type Version = '3.0' | '4.0'
/** Version, content line, parsed value, a new value to assign, and the line it should produce. */
type Example = [version: Version, line: string, value: unknown, assigned: string | string[], rewritten: string]

const TEXT = 'New, value'
const URI = 'https://example.com/a,b'

function header(line: string): string {
  return line.slice(0, line.indexOf(':') + 1)
}

/** A property whose value is plain text. */
function text(version: Version, line: string, value = line.slice(line.indexOf(':') + 1)): Example {
  return [version, line, value, TEXT, `${header(line)}New\\, value`]
}

/** A property whose value is a URI, given with the scheme it should parse to. */
function uri(version: Version, line: string, scheme: string): Example {
  const value = line.slice(header(line).length)
  return [version, line, { scheme, reference: value.slice(scheme.length + 1) }, URI, `${header(line)}${URI}`]
}

// Values follow the examples in the RFC that defines each property.
const examples: Example[] = [
  // RFC 6350
  uri('4.0', 'SOURCE:ldap://ldap.example.com/cn=Babs%20Jensen', 'ldap'),
  text('4.0', 'KIND:individual'),
  text('4.0', 'XML:<a xmlns="http://www.w3.org/1999/xhtml">web</a>'),
  text('4.0', 'FN:Mr. John Q. Public\\, Esq.', 'Mr. John Q. Public, Esq.'),
  ['4.0', 'N:Stevenson;John;Philip,Paul;Dr.;Jr.,M.D.', { family: 'Stevenson', given: 'John', additional: 'Philip', prefix: 'Dr.', suffix: 'Jr.' },
    'Public;John;;;', 'N:Public;John;;;'],
  ['4.0', 'NICKNAME:Jim,Jimmie', ['Jim', 'Jimmie'], ['A, B', 'C'], 'NICKNAME:A\\, B,C'],
  uri('4.0', 'PHOTO:http://www.example.com/pub/photos/jqpublic.gif', 'http'),
  ['4.0', 'BDAY:19960415', { year: 1996, month: 4, day: 15 }, '--0412', 'BDAY:--0412'],
  ['4.0', 'ANNIVERSARY:20090808T1430-0500', { date: { year: 2009, month: 8, day: 8 }, time: { hour: 14, minute: 30, offset: -300 } },
    '20100101', 'ANNIVERSARY:20100101'],
  ['4.0', 'GENDER:O;intersex', { sex: 'O', identity: 'intersex' }, 'F', 'GENDER:F'],
  ['4.0', 'ADR:;;123 Main Street;Any Town;CA;91921-1234;U.S.A.',
    { street: '123 Main Street', locality: 'Any Town', region: 'CA', code: '91921-1234', country: 'U.S.A.' },
    ';;1 New St;;;;', 'ADR:;;1 New St;;;;'],
  text('4.0', 'TEL;TYPE=home:+1-555-555-5555'),
  text('4.0', 'EMAIL;TYPE=work:jqpublic@xyz.example.com'),
  uri('4.0', 'IMPP;PREF=1:xmpp:alice@example.com', 'xmpp'),
  text('4.0', 'LANG;TYPE=work;PREF=1:en'),
  text('4.0', 'TZ:Raleigh/North America'),
  ['4.0', 'GEO:geo:37.386013,-122.082932', { latitude: 37.386013, longitude: -122.082932 }, 'geo:1,2', 'GEO:geo:1,2'],
  text('4.0', 'TITLE:Research Scientist'),
  text('4.0', 'ROLE:Project Leader'),
  uri('4.0', 'LOGO:http://www.example.com/pub/logos/abccorp.jpg', 'http'),
  ['4.0', 'ORG:ABC\\, Inc.;North American Division;Marketing', { name: 'ABC, Inc.', units: ['North American Division', 'Marketing'] },
    'XYZ;Sales', 'ORG:XYZ;Sales'],
  uri('4.0', 'MEMBER:urn:uuid:03a0e51f-d1aa-4385-8a53-e29025acd8af', 'urn'),
  uri('4.0', 'RELATED;TYPE=friend:urn:uuid:f81d4fae-7dec-11d0-a765-00a0c91e6bf6', 'urn'),
  ['4.0', 'CATEGORIES:INTERNET,IETF,INDUSTRY', ['INTERNET', 'IETF', 'INDUSTRY'], ['ONE'], 'CATEGORIES:ONE'],
  text('4.0', 'NOTE:This fax number is operational 0800 to 1715 EST\\, Mon-Fri.', 'This fax number is operational 0800 to 1715 EST, Mon-Fri.'),
  text('4.0', 'PRODID:-//ONLINE DIRECTORY//NONSGML Version 1//EN'),
  ['4.0', 'REV:19951031T222710Z', { year: 1995, month: 10, day: 31, hour: 22, minute: 27, second: 10, offset: 0 },
    '20200101T000000Z', 'REV:20200101T000000Z'],
  uri('4.0', 'SOUND:CID:JOHNQPUBLIC.part8.19960229T080000.xyzMail@example.com', 'CID'),
  uri('4.0', 'UID:urn:uuid:f81d4fae-7dec-11d0-a765-00a0c91e6bf6', 'urn'),
  ['4.0', 'CLIENTPIDMAP:1;urn:uuid:3df403f4-5924-4bb7-b077-3c711d9eb34b', { sourceId: 1, uri: { scheme: 'urn' } },
    '2;urn:uuid:1', 'CLIENTPIDMAP:2;urn:uuid:1'],
  uri('4.0', 'URL:http://example.org/restaurant.french/~chezchic.html', 'http'),
  uri('4.0', 'KEY:http://www.example.com/keys/jdoe.cer', 'http'),
  uri('4.0', 'FBURL;PREF=1:http://www.example.com/busy/janedoe', 'http'),
  uri('4.0', 'CALADRURI;PREF=1:mailto:janedoe@example.com', 'mailto'),
  uri('4.0', 'CALURI;PREF=1:http://cal.example.com/calA', 'http'),

  // RFC 6474
  text('4.0', 'BIRTHPLACE:Babies\'R\'Us Hospital'),
  text('4.0', 'DEATHPLACE:Aboard the Titanic\\, near Newfoundland', 'Aboard the Titanic, near Newfoundland'),
  ['4.0', 'DEATHDATE:19960415', { year: 1996, month: 4, day: 15 }, '1997', 'DEATHDATE:1997'],

  // RFC 6715
  text('4.0', 'EXPERTISE;LEVEL=beginner;INDEX=2:chinese literature'),
  text('4.0', 'HOBBY;INDEX=1;LEVEL=high:reading'),
  text('4.0', 'INTEREST;INDEX=1;LEVEL=medium:r&b music'),
  uri('4.0', 'ORG-DIRECTORY;INDEX=1:http://directory.mycompany.example.com', 'http'),

  // RFC 8605
  uri('4.0', 'CONTACT-URI;PREF=1:mailto:contact@example.com', 'mailto'),

  // RFC 9554
  ['4.0', 'CREATED:20220705T093412Z', { year: 2022, month: 7, day: 5, hour: 9, minute: 34, second: 12, offset: 0 },
    '20230101T000000Z', 'CREATED:20230101T000000Z'],
  text('4.0', 'GRAMGENDER:neuter'),
  text('4.0', 'LANGUAGE:de-AT'),
  text('4.0', 'PRONOUNS;LANGUAGE=en;PREF=1:xe/xir'),
  uri('4.0', 'SOCIALPROFILE;SERVICE-TYPE=Mastodon:https://example.com/@foo', 'https'),

  // RFC 9555
  ['4.0', 'JSPROP;JSPTR="example.com:foo":"bar"', '"bar"', TEXT, 'JSPROP;JSPTR="example.com:foo":New\\, value'],

  // RFC 2426
  ['3.0', 'N:Public;John;Quinlan;Mr.;Esq.', { family: 'Public', given: 'John', suffix: 'Esq.' }, 'Doe;Jane;;;', 'N:Doe;Jane;;;'],
  ['3.0', 'PHOTO;ENCODING=b;TYPE=JPEG:MIICajCCAdOgAwIBAgICBEUw', { data: 'MIICajCCAdOgAwIBAgICBEUw' },
    'AAAA', 'PHOTO;ENCODING=b;TYPE=JPEG:AAAA'],
  ['3.0', 'BDAY:1996-04-15', { year: 1996, month: 4, day: 15 }, '1997-01-02', 'BDAY:1997-01-02'],
  ['3.0', 'TZ:-05:00', { offset: -300 }, '+01:00', 'TZ;VALUE=UTC-OFFSET:+01:00'],
  ['3.0', 'GEO:37.386013;-122.082932', { latitude: 37.386013, longitude: -122.082932 }, '1;2', 'GEO:1;2'],
  text('3.0', 'NAME:RFC 2426 - vCard MIME Directory Profile'),
  text('3.0', 'PROFILE:VCARD'),
  text('3.0', 'LABEL;TYPE=dom,home:123 Main Street\\nAny Town', '123 Main Street\nAny Town'),
  text('3.0', 'MAILER:PigeonMail 2.1'),
  text('3.0', 'AGENT:BEGIN:VCARD\\nFN:Susan Thomas\\nEND:VCARD', 'BEGIN:VCARD\nFN:Susan Thomas\nEND:VCARD'),
  text('3.0', 'SORT-STRING:Harten'),
  text('3.0', 'CLASS:PUBLIC'),
]

function nameOf(line: string): string {
  return line.match(/^[A-Z-]+/)![0]
}

function parse(version: Version, line: string): VCard {
  const required = ['FN:Jane', 'N:Doe;Jane;;;'].filter(other => nameOf(other) !== nameOf(line))
  return deserializeCard(['BEGIN:VCARD', `VERSION:${version}`, ...required, line, 'END:VCARD'].join('\r\n'))
}

describe('every registered property', () => {
  it('has an example', () => {
    // VERSION belongs to the card rather than being edited as a property.
    const names = new Set(['VERSION', ...examples.map(([, line]) => nameOf(line))])
    expect(Object.keys(propertyTypes).filter(name => !names.has(name))).toEqual([])
  })

  it.each(examples)('%s %s is read, written, and edited', (version, line, value, assigned, rewritten) => {
    const card = parse(version, line)
    const property = card.first(nameOf(line))!

    expect(property).toBeInstanceOf(propertyTypes[nameOf(line)])
    if (typeof value === 'string' || Array.isArray(value)) expect(property.value).toEqual(value)
    else expect(property.value).toMatchObject(value as object)
    expect(serializeProperty(property, card.version)).toBe(line)

    ;(property as { value: unknown }).value = assigned
    expect(serializeProperty(property, card.version)).toBe(rewritten)

    const output = serialize(card)
    expect(deserializeCard(output).first(nameOf(line))!.value).toEqual(property.value)
  })
})
