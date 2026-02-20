import logger from "server/Logger";
import { createLoop } from "../../common/Timekeeper";
import { Sender } from "sacn";

export const RobeT1_Address_Map = {
	pan: 181,
	finePan: 182,
	tilt: 183,
	fineTilt: 184,
	intensity: 232,
	zoom: 181
} as const;

const perAddressPriority = {
	181: 101,
	183: 101,
	187: 101,
	188: 101,
	192: 101,
	193: 101,
	194: 101,
	195: 101,
	196: 101,
	197: 101,
	198: 101,
	199: 101,
	200: 101,
	201: 101,
	218: 101,
	231: 101,
	232: 101
};

const sACNServer = new Sender({
	universe: 21,
	port: 5568, // default 5568
	// useUnicastDestination: "127.0.0.1"
	// useUnicastDestination: "10.101.92.115"
	perAddressPriority
});

const l = createLoop(20);

let payload: Record<number, number> = {};

export const updateOutputPayload = (data: Record<number, number>) => {
	payload = { ...payload, ...data };
	// console.log(payload);
};

// ! FoH T1 Aud L Setup

updateOutputPayload({
	187: 10,
	188: 128,
	192: 255,
	193: 255,
	194: 255,
	195: 255,
	196: 255,
	197: 255,
	198: 255,
	199: 255,
	200: 255,
	201: 255,
	218: 0,
	231: 32
});

// !

l.update(async (framecount, delta) => {
	await sACNServer.send({
		payload,
		useRawDmxValues: true, // true for up to 255 false for up to 100
		sourceName: "GestureController", // optional. LED lights will use this as the name of the source lighting console.
		priority: 0 // optional. value between 0-200, in case there are other consoles broadcasting to the same universe
	});
});

logger.debug("SACN Starting...");
l.start();

process.on("SIGINT", () => {
	console.log("Closing");
	sACNServer?.close(); // terminate the server when your app is about to exit.
});
