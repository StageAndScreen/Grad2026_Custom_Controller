import re
import whisper

# print(whisper.available_models())
MODEL_NAME = "turbo"
print(f"Loading TTS Model '{MODEL_NAME}'...")
model = whisper.load_model(MODEL_NAME)
print("Model Loaded!")


def transcribeAudio(wavFile):
    result = model.transcribe(wavFile)
    # print(result["segments"])
    # print(result["language"])
    return result["text"]


import sys
import socketio

sio = socketio.Client()


@sio.event
def connect():
    print("I'm connected!")


@sio.event
def disconnect(reason):
    print("I'm disconnected! reason:", reason)
    sys.exit()


@sio.on("python-instruction")
def on_message(recordingCounter):
    wavFile = f"../tmp/rec{recordingCounter}.wav"
    print(f"Starting File Processing: {wavFile}...")
    text = transcribeAudio(wavFile)
    print(f"Text Extracted: {wavFile}. {text}")
    sio.emit("python-msg", {"text": text})


if __name__ == "__main__":
    print("Connecting to Socket Server...")
    sio.connect("http://localhost:3001")
    print("Connected to Socket Server!")
    sio.wait()
