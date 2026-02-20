import { Client, Server } from "node-osc";
import logger from "server/Logger";
import { EventEmitter } from "stream";

export const oscReceiverEmitter = new EventEmitter();

export interface OSC_Message_Parsed {
	address: string;
	args: any[];
}

export const oscSender = new Client("0.0.0.0", 8000);
export const oscReceiver = new Server(8001, "0.0.0.0");

oscReceiver.on("listening", () => logger.info("OSC server is listening"));
oscReceiver.on("error", (err) => logger.error(err));

oscReceiver.on("message", (...msg) => {
	const data = msg[0];
	const info = msg[1];
	logger.debug(`[OSC Packet] ${info}`)
	const res = { address: data.splice(0, 1)[0] as string, args: data };
	handle(res);
});

const handle = (res: OSC_Message_Parsed) => {
	oscReceiverEmitter.emit("all", res);
	oscReceiverEmitter.emit(res.address, ...res.args);
};

