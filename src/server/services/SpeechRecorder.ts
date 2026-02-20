import fs from "fs";
import logger from "server/Logger";
import { WaveFile } from "wavefile";
import { SpeechRecorder, devices } from "speech-recorder";

import express from "express";
import http from "http";
import { Server } from "socket.io";
import { parse, Token } from "./STT";
import { oscSender } from "./OSC";

const app = express();
const http_server = http.createServer(app).listen(3001);
export const io = new Server(http_server);

io.on("connection", function (httpsocket) {
	logger.debug("Speech Recorder: STT Processor Connection");
	httpsocket.on("python-msg", function ({ text }) {
		logger.debug("Speech Recorder: Received Processed Audio as Text")
		const tokens = parse(text);
		sendTokenCommand(tokens);
	});
});

export function sendTokenCommand(tokens: Token[]) {
	let sendString = tokens.map((token) => token.value).join(" ");
	if (tokens[tokens.length - 1].value != "Enter") sendString += "#";

	oscSender.send({ address: "/eos/newcmd", args: [sendString] });
}

function onRecordCB(recordingCounter: number) {
	logger.debug(`Speech Recorder: Requesting Processing of File ${recordingCounter}`)
	io.emit("python-instruction", recordingCounter);
}

// const deviceList = devices();
// const device = deviceList.filter((d) => d.id == 1);
// console.log(device);

const MAX_RECORDING_COUNTER = 10;
let recordingCounter = 0;
let recorder: SpeechRecorder = null;
let isRecording = false;

let buffer: number[] = [];
const sampleRate = 16000;
let isRecordingWords = false;

export function setupRecorder(onRecordCB: (counter: number) => any) {
	if (recorder) return;
    
	recorder = new SpeechRecorder({
		device: 1,
		consecutiveFramesForSilence: 25,
		sileroVadSilenceThreshold: 0.8, // speech to silence probability for transition
		sileroVadSpeakingThreshold: 0.8, // silence to speech probability for transition
		onChunkStart: ({ audio }) => {
			if(!isRecording) return;
			logger.debug("Speech Recorder: Chunk start");
			isRecordingWords = true;
			buffer = [];
			for (let i = 0; i < audio.length; i++) {
				buffer.push(audio[i]);
			}
		},
		onAudio: ({ audio, speaking, probability, volume, speech, consecutiveSilence }) => {
			if(!isRecording) return;
			if (isRecordingWords) {
				for (let i = 0; i < audio.length; i++) {
					buffer.push(audio[i]);
				}
			}
		},
		onChunkEnd: () => {
			if(!isRecording) return;
			isRecordingWords = false;
			logger.debug("Speech Recorder: Chunk end");
			let wav = new WaveFile();
			wav.fromScratch(1, sampleRate, "16", buffer);
			try {
			fs.writeFileSync(`./tmp/rec${recordingCounter}.wav`, wav.toBuffer());
			} catch(e) {
				console.log(e)
			}
			onRecordCB(recordingCounter);
			recordingCounter = (recordingCounter + 1) % MAX_RECORDING_COUNTER;
		}
	});

	recorder.start();
}

export function startRecording() {
	if (isRecording || !recorder) return;
	isRecording = true;
	buffer = []
	logger.debug("Speech Recorder: Recording Started...");
}

export function stopRecording() {
	if (!isRecording || !recorder) return;
	isRecording = false;
	logger.debug("Speech Recorder: Recording Stopped.");
}

setupRecorder(onRecordCB);

// Shutdown: 	recorder.stop();
