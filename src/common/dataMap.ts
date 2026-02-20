export function clamp(input: number, min: number, max: number): number {
	return input < min ? min : input > max ? max : input;
}

export function map(current: number, in_min: number, in_max: number, out_min: number, out_max: number): number {
	const mapped: number = ((current - in_min) * (out_max - out_min)) / (in_max - in_min) + out_min;
	return clamp(mapped, out_min, out_max);
}

function mapThis(current: number) {}

export function createMap(inMin: number, inMax: number, outMin: number, outMax: number) {
	return (current: number) =>
		clamp(((current - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin, outMin, outMax);
}

// const PalmHeightIntensity_INPUT_MIN = 100;
// const PalmHeightIntensity_INPUT_MAX = 400;
// const PalmHeightIntensity_OUTPUT_MIN = 0;
// const PalmHeightIntensity_OUTPUT_MAX = 255;
export const PalmHeightIntensity = createMap(100, 400, 0, 255);

export function tryCatch<T1, T2>(func: (...args: any[]) => T1, onFail: (e: unknown) => T2): T1 | T2 {
	try {
		return func();
	} catch (e) {
		return onFail(e);
	}
}
