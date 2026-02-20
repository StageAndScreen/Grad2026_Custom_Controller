// SST epoch (2021-01-01T00:00:00.000Z)
// TODO: Set Shard ID in snowflake generation to prevent duplicate IDs being gen
const EPOCH = 1609459200000;
let INCREMENT = 0;

type Snowflake = String;

/**
 * Transforms a snowflake from a decimal string to a bit string.
 * @param  {Snowflake} num Snowflake to be transformed
 * @returns {string}
 * @private
 */
function idToBinary(num: Snowflake): string {
	let bin = "";
	let high = parseInt(num.slice(0, -10)) || 0;
	let low = parseInt(num.slice(-10));
	while (low > 0 || high > 0) {
		bin = String(low & 1) + bin;
		low = Math.floor(low / 2);
		if (high > 0) {
			low += 5000000000 * (high % 2);
			high = Math.floor(high / 2);
		}
	}
	return bin;
}

/**
 * Transforms a snowflake from a bit string to a decimal string.
 * @param  {string} num Bit string to be transformed
 * @returns {Snowflake}
 * @private
 */
function binaryToID(num: string): Snowflake {
	let dec = "";

	while (num.length > 50) {
		const high = parseInt(num.slice(0, -32), 2);
		const low = parseInt((high % 10).toString(2) + num.slice(-32), 2);

		dec = (low % 10).toString() + dec;
		num =
			Math.floor(high / 10).toString(2) +
			Math.floor(low / 10)
				.toString(2)
				.padStart(32, "0");
	}

	let numInt = parseInt(num, 2);
	while (numInt > 0) {
		dec = (numInt % 10).toString() + dec;
		numInt = Math.floor(numInt / 10);
	}

	return dec;
}

interface DeconstructedSnowflake {
	timestamp: number;
	date: Date;
	workerID: number;
	processID: number;
	increment: number;
	binary: string;
}

/**
 * A container for useful snowflake-related methods.
 */
export default class SnowflakeUtil {
	constructor() {
		throw new Error(`The ${this.constructor.name} class may not be instantiated.`);
	}

	/**
	 * SST's epoch value (2021-01-01T00:00:00.000Z).
	 * @type {number}
	 * @readonly
	 */
	static get EPOCH() {
		return EPOCH;
	}

	/**
	 * Generates a SST snowflake.
	 * <info>This hardcodes the worker ID as 1 and the process ID as 0.</info>
	 * @param {number|Date} [timestamp=Date.now()] Timestamp or date of the snowflake to generate
	 * @returns {Snowflake} The generated snowflake
	 */
	static generate(timestamp: number | Date = Date.now()) {
		if (timestamp instanceof Date) timestamp = timestamp.getTime();
		if (typeof timestamp !== "number" || isNaN(timestamp)) {
			throw new TypeError(
				`"timestamp" argument must be a number or Date (received ${
					isNaN(timestamp) ? "NaN" : typeof timestamp
				})`
			);
		}
		if (INCREMENT >= 4095) INCREMENT = 0;
		const BINARY = `${(timestamp - EPOCH).toString(2).padStart(42, "0")}0000100000${(INCREMENT++)
			.toString(2)
			.padStart(12, "0")}`;
		return binaryToID(BINARY);
	}

	/**
	 * Deconstructs a SST snowflake.
	 * @param {Snowflake} snowflake Snowflake to deconstruct
	 * @returns {DeconstructedSnowflake} Deconstructed snowflake
	 */
	static deconstruct(snowflake: Snowflake): DeconstructedSnowflake {
		const BINARY = idToBinary(snowflake).toString().padStart(64, "0");
		const timestamp = parseInt(BINARY.substring(0, 42), 2) + EPOCH;
		const res = {
			timestamp,
			workerID: parseInt(BINARY.substring(42, 47), 2),
			processID: parseInt(BINARY.substring(47, 52), 2),
			increment: parseInt(BINARY.substring(52, 64), 2),
			binary: BINARY,
			date: new Date(timestamp)
		};
		return res;
	}

	static isValid(snowflake: Snowflake) {
		if (typeof snowflake !== "string") {
			return false;
		}
		return snowflake.match(/^[0-9]+$/);
	}
}
