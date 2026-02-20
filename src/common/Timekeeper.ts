export enum LoopState {
	STOPPED,
	RUNNING
}

export const createLoop = (tps = 20) => {
	/**
    Length of a tick in milliseconds. The denominator is your desired framerate.
    e.g. 1000 / 20 = 20 fps,  1000 / 60 = 60 fps
    */
	const tickLengthMs = 1000 / tps;

	// timestamp of each loop
	let previousTick = Date.now();
	// number of times gameLoop gets called
	let actualTicks = 0;
	let framecount = 0;

	let state = LoopState.STOPPED;

	const gameLoop = function () {
		const now = Date.now();

		actualTicks++;
		if (previousTick + tickLengthMs <= now) {
			const delta = now - previousTick;
			previousTick = now;
			framecount++;
			updateFunc(framecount, delta);

			// console.log("delta", delta, "(target: " + tickLengthMs + " ms)", "node ticks", actualTicks);
			actualTicks = 0;
		}

		if (Date.now() - previousTick < tickLengthMs - 16) {
			if (state !== LoopState.STOPPED) setTimeout(gameLoop);
		} else {
			if (state !== LoopState.STOPPED) setImmediate(gameLoop);
		}
	};

	let updateFunc = (framecount: number, dt: number) => {};

	return {
		start: () => {
			state = LoopState.RUNNING;
			gameLoop();
		},
		stop: () => {
			state = LoopState.STOPPED;
		},
		reset: () => {
			framecount = 0;
		},
		update: (func: (framecount: number, dt: number) => void) => {
			updateFunc = func;
		}
	};
};
