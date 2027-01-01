import { VCardVersion } from '../VCardInterfaces'
import { VParameterValueOptions } from '../parameters/VParameterTypes'
import { VPropertyDateValue } from './VPropertyDateValue'
import { VPropertyTimeValue } from './VPropertyTimeValue'
import { VPropertyValueBase } from './VPropertyValueBase'

export class VPropertyDateTimeValue extends VPropertyValueBase {

	private _date: VPropertyDateValue
	private _time: VPropertyTimeValue

	constructor(date: VPropertyDateValue = new VPropertyDateValue(), time: VPropertyTimeValue = new VPropertyTimeValue()) {
		super()
		this._date = date
		this._time = time
	}

	deserialize(value: string): VPropertyDateTimeValue {
		// Split on the first T only, so the two parts always rejoin to the original text.
		const separator = value.indexOf('T')
		const datePart = separator === -1 ? value : value.slice(0, separator)
				this._date = new VPropertyDateValue().deserialize(datePart)
		this._time = new VPropertyTimeValue()
		if (separator !== -1) this._time.deserialize(value.slice(separator + 1))
		return this
	}

	/** Each part keeps its own original text until that part is edited. */
	serialize(version: VCardVersion = VCardVersion.V4_0): string {
		const date = this._date.serialize(version)
		const time = this._time.serialize(version)
		return time !== '' || this._time.source !== null ? `${date}T${time}` : date
	}

	/**
	 * Stop writing the original text, so the next serialize uses the standard form.
	 * If either part couldn't be parsed, both are kept so the text isn't half converted.
	 */
	clearSource(): void {
		if ([this._date, this._time].some(part => part.source !== null && !part.hasFields)) return
		this._date.clearSource()
		this._time.clearSource()
	}

	type(): string {
		return VParameterValueOptions.DATE_TIME
	}

	get date(): VPropertyDateValue {
		return this._date
	}

	set date(value: VPropertyDateValue) {
		this._date = value
	}

	get time(): VPropertyTimeValue {
		return this._time
	}

	set time(value: VPropertyTimeValue) {
		this._time = value
	}

}
