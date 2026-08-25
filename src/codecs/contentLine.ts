export function normalizeNewlines(value: string): string {
	return value.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
}

export function keepableSource(value: string): string | null {
	return /[\r\n]/.test(value) ? null : value
}

/** Fold at 75 UTF-8 bytes per line, counting the leading space of continuation lines. */
export function foldContentLine(line: string, newline = '\r\n'): string {
	const parts: string[] = []
	let start = 0
	let bytes = 0

	for (let index = 0; index < line.length;) {
		const codePoint = line.codePointAt(index) as number
		const size = utf8Length(codePoint)
		if (bytes + size > 75) {
			parts.push(line.slice(start, index))
			start = index
			bytes = 1
		}
		bytes += size
		index += codePoint > 0xffff ? 2 : 1
	}

	parts.push(line.slice(start))
	return parts.join(`${newline} `)
}

export function unfoldContentLines(value: string): string[] {
	const unfolded: string[] = []
	for (const line of normalizeNewlines(value).split('\n')) {
		if ((line.startsWith(' ') || line.startsWith('\t')) && unfolded.length > 0) {
			unfolded[unfolded.length - 1] += line.slice(1)
		} else {
			unfolded.push(line)
		}
	}
	return unfolded
}

function utf8Length(codePoint: number): number {
	if (codePoint < 0x80) return 1
	if (codePoint < 0x800) return 2
	return codePoint < 0x10000 ? 3 : 4
}
