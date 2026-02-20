export class TypedEventEmitter<TypeMap> {
	listeners: Map<keyof TypeMap, ((...args: any[]) => void)[]>;
	constructor() {
		this.listeners = new Map();
	}
	on<T extends keyof TypeMap>(channel: T, listener: (e: TypeMap[T]) => void): void {
		if (typeof channel !== "string") {
			throw new Error("`channel` must be a string");
		}
		if (typeof listener !== "function") {
			throw new Error("`listener` must be a function");
		}

		const channelListeners = this.listeners.get(channel) || [];
		channelListeners.push(listener);
		this.listeners.set(channel, channelListeners);
	}

	off<T extends keyof TypeMap>(channel: T, listener: (e: TypeMap[T]) => void): void {
		if (typeof channel !== "string") {
			throw new Error("`type` must be a string");
		}
		if (typeof listener !== "function") {
			throw new Error("`listener` must be a function");
		}

		const channelListeners = this.listeners.get(channel) || [];

		for (let i = channelListeners.length; i >= 0; i--) {
			if (channelListeners[i] === listener) {
				channelListeners.splice(i, 1);
			}
		}
	}

	emit<T extends keyof TypeMap>(channel: T, details?: TypeMap[T]): void {
		const channelListeners = this.listeners.get(channel) || [];

		// Copy over all the listeners because a callback could remove
		// an event listener, preventing all listeners from firing when
		// the event was first dispatched.
		const queue: ((...args: any[]) => void)[] = [];
		for (let i = 0; i < channelListeners.length; i++) {
			queue[i] = channelListeners[i];
		}

		for (let listener of queue) {
			listener(details);
		}
	}
}
