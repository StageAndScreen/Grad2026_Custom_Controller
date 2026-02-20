declare module "speech-recorder" {
	interface OnChunkStart {
		audio: Uint16Array;
	}

	interface OnAudio {
		audio: Uint16Array;
		speaking: boolean;
		probability: number;
		volume: number;
		speech: boolean;
		consecutiveSilence: number;
	}

	interface speechRecorderOptions {
		consecutiveFramesForSilence: number;
		consecutiveFramesForSpeaking: number;
		device: number;
		leadingBufferFrames: number;
		onChunkStart: (res: OnChunkStart) => any;
		onAudio: (res: OnAudio) => any;
		onChunkEnd: () => any;
		samplesPerFrame: number;
		sampleRate: number;
		sileroVadBufferSize: number;
		sileroVadRateLimit: number;
		sileroVadSilenceThreshold: number;
		sileroVadSpeakingThreshold: number;
		webrtcVadLevel: number;
		webrtcVadBufferSize: number;
		webrtcVadResultsSize: number;
	}

	class SpeechRecorder {
		constructor(opts: Partial<speechRecorderOptions>);

		start(): void
		stop(): void
		processFile(filePath: string): void
	}

	interface Device {
		id: number;
		// TODO: 
	}

	function devices(): Device
}
