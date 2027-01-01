# vCard fixtures

These fixtures contain no personal data. Except for `apps/`, they are synthetic,
and each file covers a specific parser behavior.

- `valid/v3-basic.vcf`: common vCard 3.0 fields
- `valid/v3-conformance.vcf`: vCard 3.0 time zone, coordinates, inline binary,
  and agent text
- `valid/v4-basic.vcf`: version detection and common vCard 4.0 fields
- `valid/v4-conformance.vcf`: vCard 4.0 typed, synchronization, and extension
  properties
- `valid/folded-lines.vcf`: physical line unfolding
- `valid/escaped-text.vcf`: escaped newlines, commas, and semicolons
- `valid/grouped-properties.vcf`: property groups and multiple parameters
- `valid/extensions.vcf`: preservation of unknown extension properties
- `invalid/`: malformed boundaries, content lines, and missing required
  properties

Every valid fixture participates in a semantic deserialize, serialize, and
deserialize round-trip test.

## App exports

`apps/` holds cards exported from real applications, copied from the
[ez-vcard](https://github.com/mangstadt/ez-vcard) test suite at commit
`d42aebbfac76f813da1845ea90658072cfdb7b6e` under the license in `apps/LICENSE`.

Two changes were made: embedded photos were cut to their first lines, so they no
longer contain an image, and the doubled line endings in `iphone.vcf` were repaired.
