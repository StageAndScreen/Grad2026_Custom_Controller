import { Router } from "express";
import { startRecording, stopRecording } from "server/services/SpeechRecorder";

const router = Router({ mergeParams: true });

router.get("/", (req, res) => {
	res.render("app");
});

router.get("/startRecording", (req, res) => {
	startRecording()
	res.end()
})
router.get("/stopRecording", (req, res) => {
	stopRecording()
	res.end()
})

export default router;
