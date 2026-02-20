export class RegexEventEmitter {
	_events: { name: string | RegExp; listener: Function; once?: boolean }[];
	_maxListeners: number;

	constructor() {
		this._events = [];
		this._maxListeners = 10;
	}

	static listenerCount(emitter: RegexEventEmitter, listener: Function) {
		if (!emitter) {
			return -1;
		}
		if (!Array.isArray(emitter._events)) {
			return 0;
		}
		if (!listener) {
			return emitter._events.length;
		}
		return emitter._events.filter(function (event) {
			return String(event.name) === String(listener);
		}).length;
	}

	on(name: string | RegExp, listener: Function) {
		if (this._events && this._events.length >= this._maxListeners) {
			return this.emit("error", "max event listeners");
		}
		if (!(name instanceof RegExp || "string" === typeof name)) {
			throw new Error("on only takes regex or string event names");
		}
		if ("function" !== typeof listener) {
			throw new Error("on only takes instances of Function");
		}
		this._events.push({
			name: name,
			listener: listener
		});
		this.emit("newListener", name, listener);
	}

	once(name: string | RegExp, listener: Function) {
		if (this._events && this._events.length >= this._maxListeners) {
			return this.emit("error", "max event listeners");
		}
		if (!(name instanceof RegExp || "string" === typeof name)) {
			throw new Error("once only takes regex or string event names");
		}
		if ("function" !== typeof listener) {
			throw new Error("once only takes instances of Function");
		}
		this._events.push({
			name: name,
			listener: listener,
			once: true
		});
		this.emit("newListener", name, listener);
	}

	// TODO: what is the required functionality when passing a listener?
	removeListener(name: string | RegExp, _listener: Function) {
		if (!(name instanceof RegExp || "string" === typeof name)) {
			return this.emit("error", "invalid event name");
		}
		if (!Array.isArray(this._events)) {
			return;
		}
		const _self = this;
		this._events = this._events.filter(function (event) {
			if (String(event.name) === String(name)) {
				_self.emit("removeListener", event.name, event.listener);
				return false;
			}
			return true;
		});
	}

	removeAllListeners(name: string | RegExp) {
		if (!(name instanceof RegExp || "string" === typeof name)) {
			return this.emit("error", "invalid event name");
		}
		if (!Array.isArray(this._events)) {
			return;
		}
		const _self = this;
		this._events = this._events.filter(function (event) {
			if (!name || String(event.name) === String(name)) {
				_self.emit("removeListener", event.name, event.listener);
				return false;
			}
			return true;
		});
	}

	setMaxListeners(max: string | RegExp) {
		if ("number" !== typeof max) {
			return this.emit("error", "invalid max value");
		}
		this._maxListeners = max;
	}

	listeners(name: string | RegExp) {
		if (!Array.isArray(this._events)) {
			return this._events;
		}
		return this._events.filter(function (event) {
			return !name || String(event.name) === String(name);
		});
	}

	match(match: string) {
		if ("string" !== typeof match) {
			throw new Error("invalid string");
		}
		if (!Array.isArray(this._events)) {
			return false;
		}
		for (let i = 0; i < this._events.length; i++) {
			if (match.match(this._events[i].name)) {
				return true;
			}
		}
		return false;
	}

	emit(key: string, ...args: any[]) {
		if ("string" !== typeof key) {
			throw new Error("invalid string");
		}
		if (!this._events.length) {
			return;
		}

		const _self = this;
		for (let i = 0; i < this._events.length; i++) {
			const event = _self._events[i];
			if (event && key.match(event.name)) {
				if ("function" === typeof event.listener) {
					event.listener.apply({ event: key }, args);
				}
				if (event.once) {
					_self.emit("removeListener", event.name, event.listener);
					delete _self._events[i];
				}
			}
		}
	}
}
