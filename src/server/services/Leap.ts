import Leap from "leapjs";
import logger from "server/Logger";

export const controller = new Leap.Controller();

controller.on("ready", () => logger.debug("Leap Controller: Ready"));
controller.on("connect", () => logger.debug("Leap Controller: Connect"));
controller.on("disconnect", () => logger.debug("Leap Controller: Disconnect"));
controller.on("focus", () => logger.debug("Leap Controller: Focus"));
controller.on("blur", () => logger.debug("Leap Controller: Blur"));

controller.on("deviceAttached", (deviceInfo) => logger.debug("Leap Controller: DeviceAttached", deviceInfo));
controller.on("deviceRemoved", (deviceInfo) => logger.debug("Leap Controller: DeviceRemoved", deviceInfo));
controller.on("deviceStreaming", (deviceInfo) => logger.debug("Leap Controller: DeviceStreaming", deviceInfo));
controller.on("deviceStopped", (deviceInfo) => logger.debug("Leap Controller: DeviceStopped", deviceInfo));
controller.on("streamingStarted", (deviceInfo) => logger.debug("Leap Controller: StreamingStarted", deviceInfo));
controller.on("streamingStopped", (deviceInfo) => logger.debug("Leap Controller: StreamingStopped", deviceInfo));

controller.connect();
logger.debug("Leap Controller: Waiting for device to connect...");


// This event is always called after other frame events, and is ideal for rendering WebGL scenes.
// The timestamp is from requestAnimationFrame and is when the pixels hit the screen.
// controller.on("frameEnd", (timestamp) => );