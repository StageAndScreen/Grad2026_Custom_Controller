import { oscReceiverEmitter } from "./OSC";
import { setEncoderCategory } from "./CustomController";

oscReceiverEmitter.on("/streamdeck/setEncoderCategory", (category) =>
	setEncoderCategory(category, { changePage: true })
);
