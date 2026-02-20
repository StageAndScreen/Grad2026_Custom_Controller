import logger from "server/Logger";
import wordsToNumbers from "words-to-numbers";

export const sentenceCase = (s: string): string => s.substring(0, 1).toUpperCase() + s.substring(1);

const CUSTOM_PHRASES: Record<string, string> = {
	"Going Dark": "Select Active At 0 Enter",
	"Workers On": "Sub 1 Full Enter",
	"Workers Off": "Sub 1 Out"
};

const EOS_KEYS = [
	"Select_Active",
	"Select_Last",
	"Select_Manual",
	"Recall_From",
	"Next",
	"Last",
	"Go",
	"Back",
	"At",
	"Palette",
	"Preset",
	"AllNps",
	"Full",
	"Out"
];
const EOS_PALETTE_GROUPS = ["Intensity", "Color", "Focus", "Beam"];
const EOS_PARAMETER_GROUPS = EOS_PALETTE_GROUPS.concat(["Image", "Form", "Shutter"]);
const EOS_PARAMETERS = ["Red", "Amber", "Lime", "Green", "Blue", "Cyan", "Magenta", "Yellow"]; // ...

const eos_keywords = [].concat(EOS_KEYS, EOS_PARAMETER_GROUPS, EOS_PARAMETERS);

export type TokenType = "VALUE" | "KEYWORD";

export class Token {
	type: TokenType;
	value: string;

	constructor(value: string, type: TokenType) {
		this.value = value;
		this.type = type;
	}
}

const COMMON_TTS_ERROR_MAP: Record<string, string> = {
	Panel: "Channel",
	Act: "At",
	Recouped: "Recall",
	Colour: "Color",
	Snake: "Sneak",
	Through: "Thru",
	Mps: "Nps",
	Nips: "Nps"
};

const WORDED_NUMBERS_MAP: Record<string, string> = {
	Zero: "0"
};

const WORDED_SPECIAL_CHARS_MAP: Record<string, string> = {
	Minus: "-",
	Negative: "+",
	Postive: "+",
	Plus: "+",
	And: "+",
	Percent: "%"
};

export const separateAndNormaliseString = (text: string) =>
	wordsToNumbers(text, { fuzzy: false })
		.toString()
		.toLowerCase() // Lowercase
		.split(/\W+/) // split on word boundary
		.filter((token) => token.length > 0) // remove non letter and whitespace tokens
		.map((word) => sentenceCase(word)); // capitalise start of each word

export const replaceCommonIncorrectTTS = (text: string[]) =>
	text.map((word) => (word in COMMON_TTS_ERROR_MAP ? COMMON_TTS_ERROR_MAP[word] : word)); // replace common incorrect TTS words

export const replaceWordedSpecialCharsAndNumbers = (text: string[]) =>
	text
		.map((word) => (word in WORDED_SPECIAL_CHARS_MAP ? WORDED_SPECIAL_CHARS_MAP[word] : word))
		.map((word) => (word in WORDED_NUMBERS_MAP ? WORDED_NUMBERS_MAP[word] : word));

function filterPossibleKeywords(
	possibleKeywords: string[],
	tokens: string[],
	tokenIndex: number,
	tokensToCount: number
): [string[] | null, string | null] {
	const partTestString = tokens.slice(tokenIndex, tokenIndex + tokensToCount);
	const testStrings = [partTestString.join("_"), partTestString.join(""), partTestString.join(" ")];
	const newPossibleKeywords = [];
	for (const keyword of possibleKeywords) {
		logger.debug(`Testing: '${testStrings}' against '${keyword}'`);
		if (testStrings.includes(keyword)) {
			logger.debug(`Keyword matches one of the test strings exactly so returning keyword`);
			return [null, keyword];
		} else if (testStrings.some((testString) => keyword.includes(testString))) {
			logger.debug(`Test string partially matches keyword adding keyword to possible list`);
			newPossibleKeywords.push(keyword);
		} else {
			logger.debug(`Test string and keyword have no relation, skipping keyword`);
		}
	}
	return [newPossibleKeywords, null];
}

export function parseCutomPhrases(tokens: string[]) {
	let parsedTokens: string[] = [];
	let i = 0;
	tokenLoop: while (i < tokens.length) {
		logger.debug(i);
		let tokensToCount = 1;
		let possibleKeywords = [...Object.keys(CUSTOM_PHRASES)];

		while (possibleKeywords.length > 0) {
			if (i + tokensToCount > tokens.length) {
				parsedTokens.push(tokens[i]);
				i++;
				continue tokenLoop;
			}

			let certainKeyword;
			[possibleKeywords, certainKeyword] = filterPossibleKeywords(possibleKeywords, tokens, i, tokensToCount);
			if (certainKeyword) {
				parsedTokens.push(certainKeyword);
				i += tokensToCount;
				continue tokenLoop;
			}
			tokensToCount += 1;
		}

		if (possibleKeywords.length < 1) {
			parsedTokens.push(tokens[i]);
			i++;
			continue tokenLoop;
		}

		parsedTokens.push(possibleKeywords[0]);
		i += tokensToCount - 1;
	}

	const newTokens = [];
	for (const token of parsedTokens) {
		newTokens.push(CUSTOM_PHRASES[token]?.split(" ") || token);
	}

	return newTokens.flat();
}

export function parseEosTokens(tokens: string[]) {
	logger.debug(tokens);
	let parsedTokens: Token[] = [];
	let newTokens: Token[] = [];

	let i = 0;
	tokenLoop: while (i < tokens.length) {
		logger.debug(i);
		let tokensToCount = 1;
		let possibleKeywords = [...eos_keywords];

		while (possibleKeywords.length > 0) {
			if (i + tokensToCount > tokens.length) {
				parsedTokens.push(new Token(tokens[i], "VALUE"));
				i++;
				continue tokenLoop;
			}

			let certainKeyword;
			[possibleKeywords, certainKeyword] = filterPossibleKeywords(possibleKeywords, tokens, i, tokensToCount);
			if (certainKeyword) {
				parsedTokens.push(new Token(certainKeyword, "KEYWORD"));
				i += tokensToCount;
				continue tokenLoop;
			}
			tokensToCount += 1;
		}

		if (possibleKeywords.length < 1) {
			parsedTokens.push(new Token(tokens[i], "VALUE"));
			i++;
			continue tokenLoop;
		}

		parsedTokens.push(new Token(possibleKeywords[0], "KEYWORD"));
		i += tokensToCount - 1;
	}

	newTokens = [];
	for (let i = 0; i < parsedTokens.length; i++) {
		// Make Palette Keyword
		if (parsedTokens[i].type == "KEYWORD" && EOS_PALETTE_GROUPS.includes(parsedTokens[i].value)) {
			if (parsedTokens[i + 1].value == "Palette") {
				newTokens.push(new Token(`${parsedTokens[i].value}_Palette`, "KEYWORD"));
				i++;
				continue;
			}
		}

		newTokens.push(parsedTokens[i]);
	}
	parsedTokens = newTokens;

	return parsedTokens;
}

const NS_PER_SEC = 1e9;
export function parse(text: string) {
	const start = process.hrtime()
	const words = separateAndNormaliseString(text);
	let replacedWords = replaceCommonIncorrectTTS(words);
	replacedWords = replaceWordedSpecialCharsAndNumbers(replacedWords);
	const extendedWords = parseCutomPhrases(replacedWords);
	const tokens = parseEosTokens(extendedWords);
	console.log(tokens);
	const diff = process.hrtime(start)
	console.log(`Parsing Took: ${diff[0] * NS_PER_SEC + diff[1]} nanoseconds`)
	return tokens;
}
