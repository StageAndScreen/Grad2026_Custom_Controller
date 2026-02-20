import { debounce } from "common/Debounce";
import { eosInterface, getWheelsConfig } from "./EosOscInterface";
import { io } from "server/socketserver";
import { Wheel } from "common/EOS";
import { DpadDMode, Joystick, JoystickMode, ShutterTypes } from "./Joystick";
import { clamp, map } from "common/dataMap";
import { oscSender } from "./OSC";
import { LeapMenuMode, LeapPointer, LeapPointerLocation, LeapSelectionMode } from "typings/common";
import { controller } from "./Leap";
import { Frame as LeapFrame } from "leapjs";
import { MidiInput } from "./Midi";

// #region LocalEOSData

const localParamData = {
	pan: 0,
	tilt: 0,
	intensity: 0,
	zoom: 0
};

const ControllerEncoderCount = 8;
const DEBOUNCE_MS = 100;
// Local data from EOS
eosInterface.eventEmitter.on(
	/cat\d_wheel_\d_[\w]+:update/,
	debounce(() => updateEncoderValues(), DEBOUNCE_MS)
);

// Encoder / Wheel Mapping
const encoderData = {
	category: 1,
	page: 0
};

let wheelsConfig: Wheel[] = [];
export function getWheelsConfigExort() {
	return wheelsConfig;
}

export function setEncoderCategory(category: number, options: { changePage: boolean }) {
	const categoryHasChanged = encoderData.category != category;
	encoderData.category = category;

	const wheelCount = eosInterface.instanceState[`cat${category}_wheel_count`] as number | undefined;
	if (!wheelCount) {
		encoderData.page = 0;
	} else {
		const pageCount = Math.ceil(wheelCount / ControllerEncoderCount);
		if (options.changePage) encoderData.page = categoryHasChanged ? 0 : (encoderData.page + 1) % pageCount;
	}

	updateEncoderValues();
}

export function updateEncoderValues() {
	const wheelCount = eosInterface.instanceState[`cat${encoderData.category}_wheel_count`] as number | undefined;
	if (!wheelCount) {
		encoderData.page = 0;
		io.emit("setEncoderCategory", {
			category: encoderData.category,
			page: encoderData.page,
			pageCount: 0,
			wheelsConfig: []
		});
		return;
	}

	const pageCount = Math.ceil(wheelCount / ControllerEncoderCount);

	wheelsConfig = getWheelsConfig(encoderData.category).slice(
		encoderData.page * ControllerEncoderCount,
		encoderData.page * ControllerEncoderCount + ControllerEncoderCount
	);

	io.emit("setEncoderCategory", {
		category: encoderData.category,
		page: encoderData.page,
		pageCount,
		wheelsConfig
	});
}
// #endregion

// #region Midi

const CC_KNOBS_CONTROLLER_START = 51;
const CC_KNOBS_CONTROLLER_AMOUNT = 8;

const MIDI_PADS_BANK_SIZE = 8;
const MIDI_PADS_BANK_A_NOTE_START = 16;
const MIDI_PADS_BANK_B_NOTE_START = 32;

if (MidiInput != null) {
	// Pressure sensitivity after long press
	// MidiInput.on("poly aftertouch", console.log);

	MidiInput.on("cc", (cc) => {
		if (
			cc.controller >= CC_KNOBS_CONTROLLER_START &&
			cc.controller < CC_KNOBS_CONTROLLER_START + CC_KNOBS_CONTROLLER_AMOUNT
		) {
			// is a rotary knob
			const normalisedDir = cc.value == 1 ? 1 : -1;
			const knob = cc.controller - CC_KNOBS_CONTROLLER_START;

			try {
				oscSender.send({
					address: `/eos/wheel/${wheelsConfig[knob].oscName}`,
					args: [normalisedDir]
				});
			} catch (e) {
				console.log(e);
			}
		}
	});

	MidiInput.on("noteon", (n) => {
		console.log(n);
		if (n.note - MIDI_PADS_BANK_A_NOTE_START >= 0 && n.note - MIDI_PADS_BANK_A_NOTE_START < MIDI_PADS_BANK_SIZE) {
			setEncoderCategory(n.note - MIDI_PADS_BANK_A_NOTE_START + 1, { changePage: true });
		}
	});
}
// #endregion

// #region LeapMotion

// Detection Limits
let prevTimestamp = 0;
const frameInterval = (1 / 20) * 1_000_000; // * Multiplied by 1 million as the leapmotion controller updates in nanoseconds, not miliseconds

const bounds = {
	x: { min: -250, max: 250 },
	y: { min: -100, max: 250 },
	z: { min: 150, max: 450 }
};
const isHandThreshold = 0.008;
const MINIMUM_VELOCTIY_THRESHOLD = 5;
const HAND_VELOCITY_REDUCTION = 0.05;
//

let mode: LeapMenuMode = LeapMenuMode.Home;

const ModeMap = {
	[LeapMenuMode.Home]: HomeController,
	[LeapMenuMode.UnitSelection]: UnitSelectionController,
	[LeapMenuMode.UnitControl]: UnitControlController
};

export const pointer: LeapPointer = {
	location: { x: 0, y: 0, z: 0 },
	selectionMode: LeapSelectionMode.None,
	isActive: false
};

controller.on("frame", function (frame) {
	// Limit to 20fps
	if (frame.timestamp - prevTimestamp < frameInterval) return;
	prevTimestamp = frame.timestamp;

	pointer.isActive = false;
	pointer.selectionMode = LeapSelectionMode.None;
	// Ignore frames where there are no hands or the likelihood of this being a hand is below a threshold
	// ! Only works with one hand
	if (!frame.hands.length || frame.hands[0].confidence < isHandThreshold) return; // io.emit("pointerUpdate", pointer);

	pointer.isActive = true;
	pointer.location = normalisePointerLocation({
		x: frame.hands[0].palmPosition[0],
		y: frame.hands[0].palmPosition[2],
		z: frame.hands[0].palmPosition[1]
	});

	if (frame.hands[0].pinchStrength > 0.7) pointer.selectionMode = LeapSelectionMode.MicroSelection;
	if (frame.hands[0].grabStrength > 0.7) pointer.selectionMode = LeapSelectionMode.MacroSelection;

	// io.emit("pointerUpdate", pointer);
	// console.log(frame.hands[0].direction)
	ModeMap[mode](frame);
});

//

function updateMode(newMode: LeapMenuMode) {
	mode = newMode;
	// io.emit("updateMode", mode);
}

function HomeController(frame: LeapFrame) {
	if (pointer.selectionMode !== LeapSelectionMode.None) updateMode(LeapMenuMode.UnitSelection);
}

function UnitSelectionController(frame: LeapFrame) {
	if (pointer.selectionMode !== LeapSelectionMode.None) updateMode(LeapMenuMode.UnitControl);
}

function UnitControlController(frame: LeapFrame) {
	const vel = frame.hands[0].palmVelocity;

	if (pointer.selectionMode == LeapSelectionMode.MacroSelection) {
		if (vel[1] > MINIMUM_VELOCTIY_THRESHOLD || vel[1] < -MINIMUM_VELOCTIY_THRESHOLD) {
			localParamData.intensity = localParamData.intensity + vel[1] * HAND_VELOCITY_REDUCTION;
			localParamData.intensity = clamp(localParamData.intensity, 0, 100);
			oscSender.send({ address: `/eos/param/intensity`, args: [localParamData.intensity] });
		}

		if (vel[0] > MINIMUM_VELOCTIY_THRESHOLD || vel[0] < -MINIMUM_VELOCTIY_THRESHOLD) {
			localParamData.zoom = localParamData.zoom + vel[0] * HAND_VELOCITY_REDUCTION;
			localParamData.zoom = clamp(localParamData.zoom, 0, 100);
			oscSender.send({ address: `/eos/param/zoom`, args: [localParamData.zoom] });
		}
	} else if (pointer.selectionMode == LeapSelectionMode.MicroSelection) {
		if (vel[0] > MINIMUM_VELOCTIY_THRESHOLD || vel[0] < -MINIMUM_VELOCTIY_THRESHOLD) {
			// let pan = localParamData.pan + vel[0] * 0.01;
			// oscSender.send({ address: `/eos/param/pan`, args: [pan] });
			const ticks = Math.round(vel[0] * HAND_VELOCITY_REDUCTION);
			oscSender.send({ address: `/eos/wheel/pan`, args: [ticks] });
		}

		if (vel[2] > MINIMUM_VELOCTIY_THRESHOLD || vel[2] < -MINIMUM_VELOCTIY_THRESHOLD) {
			// let tilt = localParamData.tilt + vel[2] * 0.01;
			// oscSender.send({ address: `/eos/param/tilt`, args: [tilt] });
			const ticks = Math.round(vel[2] * HAND_VELOCITY_REDUCTION);
			oscSender.send({ address: `/eos/wheel/tilt`, args: [ticks] });
		}
	}
}

function normalisePointerLocation(location: LeapPointerLocation) {
	location.x = map(location.x, bounds.x.min, bounds.x.max, 0, 1);
	location.y = map(location.y, bounds.y.min, bounds.y.max, 0, 1);
	location.z = map(location.z, bounds.z.min, bounds.z.max, 0, 1);
	return location;
}
// #endregion

// #region Joystick

let joystickMode: JoystickMode = "POSITION";
let joystickDpadMode: DpadDMode = "GOBO_1";
let joystickTriggerIsDown = false;

Joystick.on("buttonDown", (button) => {
	if (button == "trigger") joystickTriggerIsDown = true;

	if (button == "thumb") return (joystickMode = "POSITION");
	if (button == "stickTopLeft") return (joystickMode = "SHUTTER_A");
	if (button == "stickBottomLeft") return (joystickMode = "SHUTTER_B");
	if (button == "stickTopRight") return (joystickMode = "SHUTTER_C");
	if (button == "stickBottomRight") return (joystickMode = "SHUTTER_D");

	// TODO: Change pad mode
	if (button == "DPAD_RIGHT") return;
	if (button == "DPAD_LEFT") return;

	if (button == "DPAD_UP") return;
	if (button == "DPAD_DOWN") return;
});
Joystick.on("buttonUp", (button) => {
	if (button == "trigger") joystickTriggerIsDown = false;
});

const TILT_SPEED = 5;
const PAN_SPEED = 5;
const ZOOM_SPEED = -5;
const EDGE_SPEED = -5;
const SHUTTER_SPEED = 5;

const TILT_SPEED_FINE = 50;
const PAN_SPEED_FINE = 50;
const ZOOM_SPEED_FINE = -1;
const EDGE_SPEED_FINE = -1;
const SHUTTER_SPEED_FINE = 1;

const JOYSTICK_BOUNDS = {
	throttle: { min: 0, max: 255 },
	pitch: { min: 0, max: 1023, mid: 512, minimumActionableChange: 50 },
	roll: { min: 0, max: 1023, mid: 512, minimumActionableChange: 50 },
	yaw: { min: 0, max: 256, mid: 128, minimumActionableChange: 50 }
};

Joystick.on("throttleChange", (throttle) =>
	oscSender.send({
		address: `/eos/param/intensity`,
		args: [map(throttle, JOYSTICK_BOUNDS.throttle.min, JOYSTICK_BOUNDS.throttle.max, 0, 100)]
	})
);

Joystick.on("data", (data) => {
	let pitchRate = (-1 * (data.pitch - JOYSTICK_BOUNDS.pitch.mid)) / JOYSTICK_BOUNDS.pitch.mid;
	let rollRate = (-1 * (data.roll - JOYSTICK_BOUNDS.roll.mid)) / JOYSTICK_BOUNDS.roll.mid;
	let yawRate = (-1 * (data.yaw - JOYSTICK_BOUNDS.yaw.mid)) / JOYSTICK_BOUNDS.yaw.mid;
	if (Math.abs(pitchRate) < 0.1) pitchRate = 0;
	if (Math.abs(rollRate) < 0.1) rollRate = 0;
	if (Math.abs(yawRate) < 0.1) yawRate = 0;

	if (joystickMode == "POSITION") {
		const tiltTicks = Math.round(pitchRate * (joystickTriggerIsDown ? TILT_SPEED_FINE : TILT_SPEED));
		const panTicks = Math.round(rollRate * (joystickTriggerIsDown ? PAN_SPEED_FINE : PAN_SPEED));
		const zoomTicks = Math.round(yawRate * (joystickTriggerIsDown ? ZOOM_SPEED_FINE : ZOOM_SPEED));
		!tiltTicks ||
			oscSender.send({ address: `/eos/wheel/${joystickTriggerIsDown ? "fine/" : ""}tilt`, args: [tiltTicks] });
		!panTicks ||
			oscSender.send({ address: `/eos/wheel/${joystickTriggerIsDown ? "fine/" : ""}pan`, args: [panTicks] });
		!zoomTicks || oscSender.send({ address: `/eos/wheel/zoom`, args: [zoomTicks] });
	}

	const modeParts = joystickMode.split("_");
	if (modeParts[0] == "SHUTTER") {
		const shutterSelection = modeParts[1] as ShutterTypes;
		const shutterThrustTicks = Math.round(pitchRate * (joystickTriggerIsDown ? SHUTTER_SPEED_FINE : SHUTTER_SPEED));
		const shutterAngleTicks = Math.round(rollRate * (joystickTriggerIsDown ? SHUTTER_SPEED_FINE : SHUTTER_SPEED));
		const edgeTicks = Math.round(yawRate * (joystickTriggerIsDown ? EDGE_SPEED_FINE : EDGE_SPEED));
		!shutterThrustTicks ||
			oscSender.send({
				address: `/eos/wheel/frame_thrust_${shutterSelection.toLocaleLowerCase()}`,
				args: [shutterThrustTicks]
			});
		!shutterAngleTicks ||
			oscSender.send({
				address: `/eos/wheel/frame_angle_${shutterSelection.toLocaleLowerCase()}`,
				args: [shutterAngleTicks]
			});
		!edgeTicks ||
			oscSender.send({
				address: `/eos/wheel/edge`,
				args: [edgeTicks]
			});
	}
});
// #endregion
