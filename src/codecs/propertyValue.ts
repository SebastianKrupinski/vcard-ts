import { normalizeNewlines } from './contentLine'

/**
 * Decode text escapes. Some apps escape punctuation that doesn't need it, such as \" or \:,
 * so the backslash is dropped. Before a letter or digit it is kept as literal text.
 */
export function decodePropertyValue(value: string): string {
	let decoded = ''
	for (let index = 0; index < value.length; index++) {
		const character = value[index]
		if (character !== '\\') {
			decoded += character
			continue
		}
		if (index === value.length - 1) {
			throw new Error('Invalid text escape: trailing backslash')
		}

		const escaped = value[++index]
		if (escaped.toLowerCase() === 'n') decoded += '\n'
		else decoded += /[a-z0-9]/i.test(escaped) ? `\\${escaped}` : escaped
	}
	return decoded
}

/** Undo text escaping that some apps wrongly apply to URIs, where a backslash is never valid. */
export function unescapeUri(value: string): string {
	return value.replace(/\\([:,;])/g, '$1')
}

export function encodePropertyValue(value: string): string {
	return normalizeNewlines(value)
		.replace(/\\/g, '\\\\')
		.replace(/\n/g, '\\n')
		.replace(/,/g, '\\,')
		.replace(/;/g, '\\;')
}

export function splitPropertyValue(value: string, delimiter: string): string[] {
	const parts: string[] = []
	let current = ''
	for (let index = 0; index < value.length; index++) {
		const character = value[index]
		if (character === '\\' && index < value.length - 1) {
			current += character + value[++index]
		} else if (character === delimiter) {
			parts.push(current)
			current = ''
		} else {
			current += character
		}
	}
	parts.push(current)
	return parts
}
