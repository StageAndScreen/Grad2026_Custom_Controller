import logger from "server/Logger";
import { TypedEventEmitter } from "../../common/TypedEventEmitter";
import { HID } from "node-hid";
// console.log(hid.devices());

export interface JoystickEvents {
	data: JoystickControl;
	throttleChange: number;
	rollChange: number;
	pitchChange: number;
	yawChange: number;
	buttonDown: ButtonName;
	buttonUp: ButtonName;
}

export const Joystick = new TypedEventEmitter<JoystickEvents>();

interface JoystickControl {
	roll: number;
	pitch: number;
	yaw: number;
	dpad: DpadNumber;
	throttle: number;
	buttons: number[];
}

export const DpadMap = {
	0: "UP",
	1: "RIGHT",
	2: "DOWN",
	3: "LEFT",
	4: "RELEASED"
} as const;
export type DpadNumber = keyof typeof DpadMap;

export const ButtonMap = [
	"trigger",
	"thumb",
	"stickBottomLeft",
	"stickBottomRight",
	"stickTopLeft",
	"stickTopRight",
	"baseBottomLeft",
	"baseTopLeft",
	"baseBottomMiddle",
	"baseTopMiddle",
	"baseBottomRight",
	"baseTopRight",
	"DPAD_UP",
	"DPAD_RIGHT",
	"DPAD_DOWN",
	"DPAD_LEFT",
	"DPAD_RELEASED"
] as const;
export type ButtonName = (typeof ButtonMap)[number];

let prevControls: JoystickControl = {
	roll: null,
	pitch: null,
	yaw: null,
	dpad: null,
	throttle: null,
	buttons: []
};

export type ShutterTypes = "A" | "B" | "C" | "D";

export type JoystickMode = "POSITION" | `SHUTTER_${ShutterTypes}`;

export type DpadModeVersions = "1" | "2" | "3";
export type DpadDMode = `GOBO_${DpadModeVersions}`;

export let JoystickPayload: Record<number, number> = {};

(() => {
	let device;
	try {
		// Logitech Extreme 3D Pro's vendorID and productID:
		// 1133:49685 (i.e. 046d:c215)
		device = new HID(1133, 49685);
		logger.info("Joystick Connected!")
		// console.log(device);
	} catch (e) {
		logger.info("Joystick Not Connected");
		return
	}

	const MILLISECONDS_IN_30FPS = (1 / 30) * 1000;
	let lastFrame = Date.now();
	device.on("data", function (buf) {
		const now = Date.now();
		const deltaTimeMS = now - lastFrame;
		if (deltaTimeMS < MILLISECONDS_IN_30FPS) return;
		lastFrame = now;

		const ch = buf
			.toString("hex")
			.match(/.{1,2}/g)
			.map((c: string) => parseInt(c, 16));

		const controls: JoystickControl = {
			roll: ((ch[1] & 0x03) << 8) + ch[0],
			pitch: ((ch[2] & 0x0f) << 6) + ((ch[1] & 0xfc) >> 2),
			yaw: ch[3],
			dpad: (((ch[2] & 0xf0) >> 4) / 2) as DpadNumber,
			throttle: -ch[5] + 255,
			buttons: [
				(ch[4] & 0x01) >> 0,
				(ch[4] & 0x02) >> 1,
				(ch[4] & 0x04) >> 2,
				(ch[4] & 0x08) >> 3,
				(ch[4] & 0x10) >> 4,
				(ch[4] & 0x20) >> 5,
				(ch[4] & 0x40) >> 6,
				(ch[4] & 0x80) >> 7,
				(ch[6] & 0x01) >> 0,
				(ch[6] & 0x02) >> 1,
				(ch[6] & 0x04) >> 2,
				(ch[6] & 0x08) >> 3
			]
		};

		let addedRemovedButtons = controls.buttons.map((item, idx) => item - prevControls.buttons[idx]);
		addedRemovedButtons.forEach((move, idx) => {
			if (move > 0) Joystick.emit("buttonDown", ButtonMap[idx]);
			else if (move < 0) Joystick.emit("buttonUp", ButtonMap[idx]);
		});

		if (controls.dpad == 4 && prevControls.dpad != 4) Joystick.emit("buttonUp", `DPAD_${DpadMap[controls.dpad]}`);
		if (controls.dpad != 4 && prevControls.dpad == 4) Joystick.emit("buttonDown", `DPAD_${DpadMap[controls.dpad]}`);

		if(controls.throttle != prevControls.throttle) Joystick.emit("throttleChange", controls.throttle)
		if(controls.roll != prevControls.roll) Joystick.emit("rollChange", controls.roll)
		if(controls.pitch != prevControls.pitch) Joystick.emit("pitchChange", controls.pitch)
		if(controls.yaw != prevControls.yaw) Joystick.emit("yawChange", controls.yaw)

		Joystick.emit("data", controls);

		prevControls = controls;
	});
})();
