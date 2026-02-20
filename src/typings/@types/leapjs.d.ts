declare module "leapjs" {
	import TypedEventEmitter from "typings/common";

	//

	export const Controller: Controller;

	export type ControllerEvents = {
		error: (error: Error) => void;
		message: (from: string, content: string) => void;
		ready: () => void;
		connect: () => void;
		disconnect: () => void;
		focus: () => void;
		blur: () => void;
		deviceConnected: () => void;
		deviceDisconnected: () => void;

		deviceAttached: (deviceInfo: DeviceInfo) => void;
		deviceRemoved: (deviceInfo: DeviceInfo) => void;
		deviceStreaming: (deviceInfo: DeviceInfo) => void;
		deviceStopped: (deviceInfo: DeviceInfo) => void;
		streamingStarted: (deviceInfo: DeviceInfo) => void;
		streamingStopped: (deviceInfo: DeviceInfo) => void;

		frame: (frame: Frame) => void;
		frameEnd: (timestamp: number) => void;
	};

	export interface DeviceInfo {}

	export interface Controller extends TypedEventEmitter<ControllerEvents> {
		new (): Controller;

		connect: () => void;
		disconnect: () => void;
	}

    export type Coordinate = [number, number, number];

	export type FrameType = "frame";

	export interface Frame {
		valid: boolean;
		id: number;
		timestamp: number;
		hands: Hand[];
		handsMap: Map<string, Hand>;
		pointables: Pointable[];
		fingers: Pointable[];
		pointablesMap: Map<string, Pointable>;
		data: FrameData;
		type: FrameType;
		currentFrameRate: number;

		controller: ControllerData;
		historyIdx: number;
	}

	export interface FrameData {
		currentFrameRate: number;
		devices: []; // !
		hands: Hand[];
		id: number;
		pointables: Pointable[];
		timestamp: number;
	}

	export interface Hand {
		id: number;
		palmPosition: Coordinate;
		direction: Coordinate;
		palmVelocity: Coordinate;
		palmNormal: Coordinate;
		sphereCenter: unknown; // ?
		sphereRadius: unknown; // ?
		valid: boolean;
		pointables: Pointable[];
		fingers: Pointable[];
		arm: Arm;
		timeVisible: number;
		stabilizedPalmPosition: Coordinate;
		type: string; // "left" | "right"
		grabStrength: number;
		pinchStrength: number;
		confidence: number;
		frame: Frame;
		thumb: Pointable;
		indexFinger: Pointable;
		middleFinger: Pointable;
		ringFinger: Pointable;
		pinky: Pointable;
	}

	export interface Arm {
		finger: Pointable;
		type: number;
		prevJoint: Coordinate;
		nextJoint: Coordinate;
		width: number;
		length: number;
		basis: Coordinate[];
	}

	export interface Bone {
		finger: Pointable;
		type: number;
		prevJoint: Coordinate;
		nextJoint: Coordinate;
		width: number;
		length: number;
		basis: Coordinate[];
	}

	export interface Pointable {
		valid: true;
		id: number;
		handId: number;
		length: number;
		tool: unknown; // ?
		width: number;
		direction: Coordinate;
		stabilizedTipPosition: unknown; // ?
		tipPosition: Coordinate;
		tipVelocity: unknown; // ?
		touchZone: unknown; // ?
		touchDistance: unknown; // ?
		timeVisible: number;
		dipPosition: Coordinate;
		pipPosition: Coordinate;
		mcpPosition: Coordinate;
		carpPosition: Coordinate;
		extended: boolean;
		type: number;
		finger: boolean;
		positions: Coordinate[]; // ?
		metacarpal: Bone; // ?
		proximal: Bone; // ?
		medial: Bone; // ?
		distal: Bone; // ?
		bones: Bone[]; // ?
		frame: Frame[]; // ?
	}

	export interface ControllerData {
		inNode: string;
		animationFrameRequested: boolean;
		onAnimationFrame: unknown; // ?
		suppressAnimationLoop: boolean;
		loopWhileDisconnected: boolean;
		frameEventName: string;
		useAllPlugins: boolean;
		history: unknown; // ?
		lastFrame: Frame;
		lastValidFrame: Frame;
		lastConnectionFrame: Frame;
		checkVersion: boolean;
		connectionType: unknown; // ?
		connection: ControllerConnection;
		streamingCount: number;
		devices: unknown; // ?
		plugins: {}; // !
	}
	export interface ControllerConnection {
		opts: unknown; // ?
		host: string;
		port: number;
		scheme: string;
		protocolVersionVerified: boolean;
		background: boolean;
		optimizeHMD: boolean;
		socket: WebSocket[]; // ?
		connected: boolean;
		protocol: Function[]; // ?
		focusedState: boolean;
	}
}
