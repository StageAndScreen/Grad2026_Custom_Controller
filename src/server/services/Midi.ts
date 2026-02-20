import logger from "server/Logger";
import * as EM from "easymidi";
import { tryCatch } from "common/dataMap";

// console.log(EM.getInputs())

export const MidiInput = tryCatch(
	() => {
		const input = new EM.Input("MPK mini 3");
		logger.info("MIDI Keyboard Connected!");
		return input;
	},
	(_err): null => {
		logger.info("MIDI keyboard not connected");
		return null;
	}
);
