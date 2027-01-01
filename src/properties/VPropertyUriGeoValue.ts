import { unescapeUri } from "../codecs/propertyValue"
import { VPropertyUriValue } from "./VPropertyUriValue"

/** Write a coordinate without an exponent, which neither GEO form allows. */
function formatCoordinate(value: number): string {
	if (!Number.isFinite(value)) {
		throw new Error('Invalid geographic value: latitude and longitude must be finite numbers')
	}
	const match = String(value).match(/^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/)
	if (!match) return String(value)

	const [, sign, integer, fraction = '', exponentText] = match
	const exponent = Number(exponentText)
	return exponent < 0
		? `${sign}0.${'0'.repeat(-exponent - 1)}${integer}${fraction}`
		: `${sign}${(integer + fraction).padEnd(exponent + 1, '0')}`
}

export class VPropertyUriGeoValue extends VPropertyUriValue {

	private _latitude: number
	private _longitude: number
	private _uri: boolean
	private _source: string | null = null
	private _suffix = ''

	constructor(latitude: number = 0, longitude: number = 0, uri = true) {
		super()
		this._latitude = latitude
		this._longitude = longitude
		this._uri = uri
	}

	deserialize(value: string): VPropertyUriGeoValue {
		value = unescapeUri(value)
		const uri = /^geo:/i.test(value)
		const coordinates = uri
			? value.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(,-?\d+(?:\.\d+)?)?((?:;[^\r\n]*)?)$/i)
			: value.match(/^([+-]?\d+(?:\.\d+)?);([+-]?\d+(?:\.\d+)?)$/)
		if (!coordinates || !Number.isFinite(Number(coordinates[1])) || !Number.isFinite(Number(coordinates[2]))) {
			throw new Error(`Invalid geographic value: ${value}`)
		}
		this._uri = uri
		this._latitude = Number(coordinates[1])
		this._longitude = Number(coordinates[2])
		// Keep altitude and URI parameters verbatim when the coordinates change.
		this._suffix = uri ? (coordinates[3] ?? '') + coordinates[4] : ''
		this._source = value
		return this
	}

	serialize(): string {
		if (this._source !== null) return this._source
		const latitude = formatCoordinate(this._latitude)
		const longitude = formatCoordinate(this._longitude)
		return this._uri
			? `geo:${latitude},${longitude}${this._suffix}`
			: `${latitude};${longitude}`
	}

	// The inherited URI parts are views of the coordinates, so the two can't disagree.
	get scheme(): string {
		return this._uri ? 'geo' : ''
	}

	set scheme(value: string) {
		if (value !== '' && value.toLowerCase() !== 'geo') {
			throw new Error(`Invalid geographic value: unsupported scheme ${value}`)
		}
		this.uri = value !== ''
	}

	get reference(): string {
		const text = this.serialize()
		return this._uri ? text.slice('geo:'.length) : text
	}

	set reference(value: string) {
		this.deserialize(this._uri ? `geo:${value}` : value)
	}

	get latitude(): number {
	    return this._latitude
	}

	set latitude(value: number) {
		this._source = null
	    this._latitude = value
	}

	get longitude(): number {
	    return this._longitude
	}

	set longitude(value: number) {
		this._source = null
	    this._longitude = value
	}

	get uri(): boolean {
		return this._uri
	}

	set uri(value: boolean) {
		this._source = null
		this._uri = value
	}

}
