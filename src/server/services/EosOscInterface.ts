import EventEmitter from "node:events";
import { OSC_Message_Parsed, oscReceiverEmitter, oscSender } from "./OSC";
import { Client, Server } from "node-osc";
import logger from "server/Logger";
import util from "util";
import { EncoderCategories, Wheel } from "common/EOS";
import { RegexEventEmitter } from "common/RegexEmitter";
// import { PatternEmitter } from "@sfast/pattern-emitter-ts";

const NUM_WHEEL_CATEGORIES = 7;
const WHEELS_PER_CAT = 64;
const NUM_GROUP_LABELS = 0;
const NUM_SOFTKEYS = 12;

const WHEELS_CATEGORY_PROCESSING_DEBOUNCE_MS = 500;

export class EosOscInterface {
	instanceState: Record<string, any>;
	user_id: string;
	reconnectTimer: NodeJS.Timeout;
	wheelTimer: number;
	wheels: any[];

	lastActChan: number;
	eos_port: number;
	readingWheels: boolean;
	howManyGroupLabels: number;

	oscReceiver: EventEmitter;
	oscSender: Client;

	eventEmitter: RegexEventEmitter;

	// These are the definitions of encoder wheel parameters
	//
	// The key is the value returned by EOS when the param is updated
	// the value is the base name of the encoder variable, which will
	// have both {value}_stringval and {value}_floatval variables created.
	//
	// NOTE: key is lower case
	//
	public static readonly ParamMap: Record<string, string> = {
		intens: "enc_intensity",
		"background intensity": "enc_background_intensity",
		zoom: "enc_zoom",
		edge: "enc_edge",
		iris: "enc_iris",
		pan: "enc_pan",
		tilt: "enc_tilt",
		"x focus": "enc_x_focus",
		"y focus": "enc_y_focus",
		"z focus": "enc_z_focus",
		red: "enc_red",
		green: "enc_green",
		blue: "enc_blue",
		"red main": "enc_red_main",
		"green main": "enc_green_main",
		"blue main": "enc_blue_main",
		"white main": "enc_white_main",
		"bgnd red": "enc_bgnd_red",
		"bgnd grn": "enc_bgnd_grn",
		"bgnd blu": "enc_bgnd_blu",
		bgnd_whi: "enc_bgnd_whi",
		white: "enc_white",
		cyan: "enc_cyan",
		magenta: "enc_magenta",
		yellow: "enc_yellow",
		amber: "enc_amber",
		lime: "enc_lime",
		indigo: "enc_indigo",
		uv: "enc_uv",
		"red adj": "enc_red_adj",
		"green adj": "enc_green_adj",
		"blue adj": "enc_blue_adj",
		"white adj": "enc_white_adj",
		"cyan adj": "enc_cyan_adj",
		"magenta adj": "enc_magenta_adj",
		"yellow adj": "enc_yellow_adj",
		"amber adj": "enc_amber_adj",
		"lime adj": "enc_lime_adj",
		"indigo adj": "enc_indigo_adj",
		hue: "enc_hue",
		cto: "enc_cto",
		ctb: "enc_ctb",
		"color select": "enc_color_select",
		"color mix mspeed": "enc_color_mix_mspeed",
		ctc: "enc_ctc",
		"shutter strobe": "enc_shutter_strobe",
		saturatn: "enc_saturationv2",
		saturation: "enc_saturation",
		diffusion: "enc_diffusion",
		"diffusion 2": "enc_diffusion_2",
		"edge distance": "enc_edge_distance",
		"position mspeed": "enc_position_mspeed",
		"position blink": "enc_position_blink",
		"color mix": "enc_color_mix",
		"color mix 2": "enc_color_mix_2",
		"background color mix": "enc_background_color_mix",
		cmixmaft: "enc_cmixmaft",
		cmixmart: "enc_cmixmart",
		cri: "enc_cri",
		"angle a": "enc_angle_a",
		"angle b": "enc_angle_b",
		"angle c": "enc_angle_c",
		"angle d": "enc_angle_d",
		"thrust a": "enc_thrust_a",
		"thrust b": "enc_thrust_b",
		"thrust c": "enc_thrust_c",
		"thrust d": "enc_thrust_d",
		"frame assembly": "enc_frame_assembly",
		"gobo select": "enc_gobo_select",
		"gobo ind/spd": "enc_gobo_ind_spd",
		"gobo select 2": "enc_gobo_select_2",
		"gobo ind/spd 2": "enc_gobo_ind_spd_2",
		"gobo select 3": "enc_gobo_select_3",
		"gobo ind/spd 3": "enc_gobo_ind_spd_3",
		"beam fx select": "enc_beam_fx_select",
		"beam fx ind/spd": "enc_beam_fx_ind_spd",
		"beam fx select 2": "enc_beam_fx_select_2",
		"beam fx ind/spd 2": "enc_beam_fx_ind_spd_2",
		"animation select": "enc_animation_select",
		"animation ind/spd": "enc_animation_ind_spd",
		"cooling fan": "enc_cooling_fan",
		"dim curve": "enc_dim_curve",
		"global mspeed": "enc_global_mspeed",
		"lt diffusion": "enc_lt_diffusion",
		"med diffusion": "enc_med_diffusion",
		"color mix mode": "enc_color_mix_mode",
		"edge mode": "enc_edge_mode",
		"edge adjust": "enc_edge_adjust",
		"effect macros": "enc_effect_macros",
		"form mspeed": "enc_form_mspeed",
		tint: "enc_tint",
		"color temperature": "enc_color_temperature",
		"color mix mode 2": "enc_color_mix_mode_2",
		"color crossfade": "enc_color_crossfade",
		"CIE X": "enc_cie_x",
		"CIE Y": "enc_cie_y",
		"CIE X 2": "enc_cie_x_2",
		"CIE Y 2": "enc_cie_y_2",
		"CIE X 3": "enc_cie_x_3",
		"CIE Y 3": "enc_cie_y_3",
		"CIE X 4": "enc_cie_x_4",
		"CIE Y 4": "enc_cie_y_4",
		"CIE X 5": "enc_cie_x_5",
		"CIE Y 5": "enc_cie_y_5",
		"CIE X 6": "enc_cie_x_6",
		"CIE Y 6": "enc_cie_y_6",
		"CIE X 7": "enc_cie_x_7",
		"CIE Y 7": "enc_cie_y_7",
		"CIE X 8": "enc_cie_x_8",
		"CIE Y 8": "enc_cie_y_8"
	};

	public static GetVariableDefinitions = function () {
		let variableDefinitions = [
			{ variableId: "cue_active_list", name: "The active cue list number" },
			{ variableId: "cue_active_num", name: "The active cue number" },
			{ variableId: "cue_active_label", name: "The active cue label" },
			{ variableId: "cue_active_duration", name: "The active cue duration in seconds" },
			{ variableId: "cue_active_intensity", name: "The active cue intensity percent" },

			{ variableId: "cue_pending_list", name: "The pending cue list number" },
			{ variableId: "cue_pending_num", name: "The pending cue number" },
			{ variableId: "cue_pending_label", name: "The pending cue label" },
			{ variableId: "cue_pending_duration", name: "The pending cue duration in seconds" },

			{ variableId: "cue_previous_list", name: "The previous cue list number" },
			{ variableId: "cue_previous_num", name: "The previous cue number" },
			{ variableId: "cue_previous_label", name: "The previous cue label" },
			{ variableId: "cue_previous_duration", name: "The previous cue duration in seconds" },

			{ variableId: "cmd", name: "The current command line output for the user " },
			{ variableId: "show_name", name: "The name of the show" },

			{ variableId: "eos_version", name: "The Eos software version" },
			{ variableId: "fixture_library_version", name: "The fixture library version" },
			{ variableId: "gel_swatch_type", name: "The gel swatch type" },

			{ variableId: "hue", name: "Current hue value" },
			{ variableId: "saturation", name: "Current saturation value" }
		];

		/* we can capture these params/attributes from related wheel updates as both string and float */
		/* values. The list of encoders are in param_map.js which is shared by the main logic */
		Object.entries(EosOscInterface.ParamMap).forEach((entry) => {
			const [label, param] = entry;
			variableDefinitions.push({ variableId: `${param}_stringval`, name: `Encoder: ${label} (string)` });
			variableDefinitions.push({ variableId: `${param}_floatval`, name: `Encoder: ${label} (float)` });
		});

		// Encoder Wheels grouped by categories... Up to ${wheelsPerCategory} wheels per category
		for (let i = 0; i <= Object.keys(EncoderCategories).length; i++) {
			variableDefinitions.push({ variableId: `cat${i}_wheel_count`, name: `Count of encoders in category ${i}` });

			for (let j = 1; j <= WHEELS_PER_CAT; j++) {
				variableDefinitions.push({
					variableId: `cat${i}_wheel_${j}_label`,
					name: `Encoders category ${i} Wheel ${j} Label`
				});
				variableDefinitions.push({
					variableId: `cat${i}_wheel_${j}_stringval`,
					name: `Encoders category ${i} Wheel ${j} String Value`
				});
				variableDefinitions.push({
					variableId: `cat${i}_wheel_${j}_floatval`,
					name: `Encoders category ${i} Wheel ${j} Float Value`
				});
				variableDefinitions.push({
					variableId: `cat${i}_wheel_${j}_oscname`,
					name: `Encoders category ${i} Wheel ${j} param name`
				});
			}
		}

		// There are 6 soft keys, and 6 alternates (exposed with {More SK}).
		for (let i = 1; i <= NUM_SOFTKEYS; i++) {
			variableDefinitions.push({ variableId: `softkey_label_${i}`, name: `Soft key ${i}'s label` });
		}

		// Group Titles '
		for (let i = 1; i <= NUM_GROUP_LABELS; i++) {
			variableDefinitions.push({ variableId: `group_label_${i}`, name: `Group ${i}'s label` });
		}
		// '
		return variableDefinitions;
	};

	constructor(receiver: EventEmitter, sender: Client) {
		this.eventEmitter = new RegexEventEmitter();
		this.instanceState = {};

		this.user_id = "-1";

		this.lastActChan = -1;
		this.readingWheels = false;

		// how many groups to get labels for
		this.howManyGroupLabels = NUM_GROUP_LABELS; //30

		// Wheel information as module only variables, not exposed
		this.wheels = [];
		this.emptyWheelData(); // clear out encoder wheel values

		this.oscReceiver = receiver;
		this.oscSender = sender;
		this.setConnectionState(true);

		this.setOscSocketListeners();

		// this.emptyState();
		this.requestFullState();
	}

	// Empty wheel data
	emptyWheelData() {
		for (let i = 1; i <= 100; i++) {
			this.wheels[i] = {};
			this.wheels[i].label = "";
			this.wheels[i].stringval = "";
			this.wheels[i].cat = "";
			this.wheels[i].floatval = "";
		}
	}

	/**
	 * Updates the internal state of a variable within this module.
	 *
	 * Optionally updates the dynamic variable with its new value.
	 */
	setInstanceStates(values: { [s: string]: any } | ArrayLike<any>) {
		for (const [key, value] of Object.entries(values)) {
			this.instanceState[key] = value;
			this.eventEmitter.emit(`${key}:update`, value);
		}
	}

	/**
	 * Sets the listeners on the this.oscSocket object.
	 *
	 * Only needs to be done once, even if the socket reconnects.
	 */
	setOscSocketListeners() {
		const cueActive = /^\/eos\/out\/active\/cue\/([\d\.]+)\/([\d\.]+)$/;
		const cueActiveText = "/eos/out/active/cue/text";
		const cuePending = /^\/eos\/out\/pending\/cue\/([\d\.]+)\/([\d\.]+)$/;
		const cuePendingText = "/eos/out/pending/cue/text";
		const cuePendingOut = "/eos/out/pending/cue";
		const cuePrevious = /^\/eos\/out\/previous\/cue\/([\d\.]+)\/([\d\.]+)$/;
		const cuePreviousText = "/eos/out/previous/cue/text";
		const cuePreviousOut = "/eos/out/previous/cue";
		const showName = "/eos/out/show/name";
		const version = "/eos/out/get/version";
		const showLoaded = "/eos/out/event/show/loaded";
		const showCleared = "/eos/out/event/show/cleared";
		const softkey = /^\/eos\/out\/softkey\/(\d+)$/;
		const cmd = /^\/eos\/out\/user\/(\d+)\/cmd$/;
		const chan = "/eos/out/active/chan";
		const groupUpdated = /^\/eos\/out\/notify\/group\/list\/([\d\.]+)\/([\d\.]+)$/;
		const groupLabel = /^\/eos\/out\/get\/group\/([\d\.]+)\/list\/([\d\.]+)\/([\d\.]+)$/;
		const groupNull = /^\/eos\/out\/get\/group\/([\d\.]+)$/;
		const colorhs = "/eos/out/color/hs";

		// Maybe for later
		// const groupChannels = /^\/eos\/out\/get\/group\/([\d\.]+)\/channels\/list\/([\d\.]+)/([\d\.]+)$/

		// This is the raw OSC message, but we are getting something parsed already...
		// const enc_wheel      = /^\/eos\/out\/active\/wheel\/(\d+),\s*(\w+)\s*\[(\w+)\]\(s\).\s+(\d+)\(i\),\s*([\d.]*)\(f\)$/
		const enc_wheel = /^\/eos\/out\/active\/wheel\/(\d+)/;

		this.oscReceiver.on("all", (message: OSC_Message_Parsed) => {
			if (message.address.split("/")[1] != "eos")
				return logger.log("oscReceive", `EOS Interface OSC Message rejected (non-EOS): ${message.address}`);
			logger.log("oscReceive", `Eos OSC message: ${message.address}`);
			logger.log("oscReceive", `\tEos OSC message args: ${JSON.stringify(message.args)}`);

			let matches;

			if ((matches = message.address.match(cueActive))) {
				this.setInstanceStates({
					cue_active_list: matches[1],
					cue_active_num: matches[2]
				});
			} else if (message.address === cueActiveText) {
				this.parseCueName("active", message.args[0]);
			} else if ((matches = message.address.match(cuePending))) {
				this.setInstanceStates({
					cue_pending_list: matches[1],
					cue_pending_num: matches[2]
				});
			} else if (message.address === cuePendingOut && message.args.length == 0) {
				this.setInstanceStates({
					cue_pending_list: "",
					cue_pending_num: ""
				});
			} else if (message.address === cuePendingText) {
				this.parseCueName("pending", message.args[0]);
			} else if ((matches = message.address.match(cuePrevious))) {
				this.setInstanceStates({
					cue_previous_list: matches[1],
					cue_previous_num: matches[2]
				});
			} else if (message.address === cuePreviousOut && message.args.length == 0) {
				this.setInstanceStates({
					cue_previous_list: "",
					cue_previous_num: ""
				});
			} else if (message.address === cuePreviousText) {
				this.parseCueName("previous", message.args[0]);
			} else if (
				message.address === showName &&
				message.args.length === 1 &&
				typeof message.args[0] === "string"
			) {
				this.setInstanceStates({
					show_name: message.args[0]
				});
			} else if (
				message.address === version &&
				message.args.length === 3 &&
				typeof message.args[0] === "string" &&
				typeof message.args[1] === "string" &&
				typeof message.args[2] === "number"
			) {
				this.setInstanceStates({
					eos_version: message.args[0],
					fixture_library_version: message.args[1],
					gel_swatch_type: message.args[2]
				});
			} else if (
				message.address === version &&
				message.args.length === 1 &&
				typeof message.args[0] === "string"
			) {
				this.setInstanceStates({
					eos_version: message.args[0],
					fixture_library_version: "",
					gel_swatch_type: ""
				});
			} else if (message.address === showLoaded || message.address === showCleared) {
				// Reset the state when a show is loaded or a new show is created.
				this.requestFullState();
			} else if (
				(matches = message.address.match(softkey)) &&
				message.args.length === 1 &&
				typeof message.args[0] === "string"
			) {
				this.setInstanceStates({
					[`softkey_label_${matches[1]}`]: message.args[0]
				});
			} else if ((matches = message.address.match(cmd))) {
				let userid = matches[1];
				if (userid == this.user_id || this.user_id == "-1") {
					this.setInstanceStates({
						cmd: message.args[0]
					});
				}
			} else if ((matches = message.address.match(chan))) {
				// This may be a better place to reset our parameter data variables
				let chantext = message.args[0];
				let chanarg_matches = chantext.match(/^(\d+)/);

				if (chanarg_matches != null && chanarg_matches.length > 1) {
					let actChan = chanarg_matches[1];
					// if channel changed, we need to get full set of wheel data
					if (actChan != this.lastActChan) {
						this.emptyEncVariables();
						this.requestFullState();
						this.lastActChan = actChan;
					}
				} else if (this.lastActChan != 0) {
					// No channel active, clear out encoders, set lastActChan
					// to zero so we don't keep looping on this. Initially set to -1
					this.emptyEncVariables();
					this.requestFullState();
					this.lastActChan = 0;
				}
			} else if ((matches = message.address.match(groupUpdated))) {
				// A group was updated, request new title
				// This is not the group number but the index number
				// let group_num = matches[1]
				// This is the group number that had a change (possibly a list??)
				let group_num = message.args[1];
				// Only watching "this.howManyGroupLabels" groups - this maybe should be a global constant or something
				if (group_num <= this.howManyGroupLabels) {
					// this.sendOsc('/eos/get/group/index', [ { type: 'i', value: group_num } ], false)
					this.sendOsc("/eos/get/group", [group_num], false);
					// this.log('info', `Eos: Need to update group info: ${JSON.stringify(group_num)}`)
				}
			} else if ((matches = message.address.match(groupLabel))) {
				let group_num = matches[1];
				// this.log('info', `Eos: Capture group info: ${JSON.stringify(message)}`)
				// this.log('info', `Eos: Captured value for Group ${group_num} (group_label_${group_num}): ${message.args[2]}`)
				let group_label = message.args[2] || "";
				if (group_label) {
					this.setInstanceStates({
						[`group_label_${group_num}`]: message.args[2]
					});
				}
			} else if ((matches = message.address.match(groupNull))) {
				let group_num = matches[1];
				this.setInstanceStates({
					[`group_label_${group_num}`]: ""
				});
			} else if (message.address === colorhs) {
				if (message.args.length) {
					this.setInstanceStates({
						hue: message.args[0].toFixed(3),
						saturation: message.args[1].toFixed(3),
						enc_hue_floatval: message.args[0].toFixed(3),
						enc_hue_stringval: message.args[0].toFixed(3).toString(),
						enc_saturation_floatval: message.args[1].toFixed(3),
						enc_saturation_stringval: message.args[1].toFixed(3).toString(),
						enc_saturationv2_floatval: message.args[1].toFixed(3),
						enc_saturationv2_stringval: message.args[1].toFixed(3).toString()
					});
				}
			} else if ((matches = message.address.match(enc_wheel))) {
				// set variables/state for wheel values
				let wheel_num = parseInt(matches[1]);

				if (wheel_num >= 1) {
					let wheel_label = message.args[0];
					let wheel_stringval = "0";
					let wheel_cat = message.args[1] || 0;
					let wheel_floatval = message.args[2];
					if (wheel_floatval != null) {
						wheel_floatval = Number(wheel_floatval);
						wheel_floatval = wheel_floatval.toFixed(3);
					} else {
						wheel_floatval = 0.0;
					}

					let wmatches;
					wmatches = wheel_label.match(/^([^\[]*)\s*\[([^\]]*)\]/);
					if (wmatches != null && wmatches.length == 3) {
						wheel_label = wmatches[1].trimEnd();
						wheel_stringval = wmatches[2];
					}
					// Update private wheel data
					this.wheels[wheel_num].label = wheel_label;
					this.wheels[wheel_num].stringval = wheel_stringval;
					this.wheels[wheel_num].cat = wheel_cat;
					this.wheels[wheel_num].floatval = wheel_floatval;
					// Set individual wheel params we care about specifically
					// as the wheel numbers can change.
					let distinctparam = this.getDistinctParamForWheelLabel(wheel_label);
					if (distinctparam != "") {
						this.setInstanceStates({
							[`${distinctparam}_stringval`]: wheel_stringval,
							[`${distinctparam}_floatval`]: wheel_floatval
						});
					}
					// if we are not yet reading wheels, set flag to show we are,
					// are set a timeout after 500ms (arbitrary) to process them
					// into category sets. If we get a new one, clear and restart
					// that timer. We don't know how many wheels, so this is a best
					// guess way of knowing when to process them all into groups.

					if (this.readingWheels == false) {
						this.readingWheels = true;
						// property, intentionally no 'let'
						this.wheelTimer = setTimeout(
							this.doCategoryWheels.bind(this),
							WHEELS_CATEGORY_PROCESSING_DEBOUNCE_MS,
							this
						);
					} else {
						// cancel and restart timer waiting for next value
						clearTimeout(this.wheelTimer);
						// cancelTimeout( this.wheelTimer )
						this.wheelTimer = setTimeout(
							this.doCategoryWheels.bind(this),
							WHEELS_CATEGORY_PROCESSING_DEBOUNCE_MS,
							this
						);
					}
				}
			}
		});
	}

	oscConnect(receiver: EventEmitter, sender: Client) {
		this.oscReceiver = receiver;
		this.oscSender = sender;
		this.setConnectionState(true);
		this.requestFullState();
	}

	oscDisconnect() {
		this.oscReceiver = null;
		this.oscSender = null;
		this.setConnectionState(false);
	}

	/**
	 * Sets the connection state of this module to the Eos console.
	 *
	 * @param isConnected
	 */
	setConnectionState(isConnected: boolean) {
		let currentState = this.instanceState["connected"];
		this.setInstanceStates({ connected: isConnected });

		if (currentState !== isConnected) {
			// The connection state changed. Send relevant updates
		}
	}

	/**
	 * Assemble catXX_wheel_* variables after last wheel
	 * parameter received.
	 **/
	doCategoryWheels() {
		let updateDefs: Record<string, any> = {};
		let catWheels: any = [];

		// if we got here, we assume we are done with the batch of wheel info
		this.readingWheels = false;

		this.wheels.forEach(function (wheelobj, index) {
			if (!catWheels[wheelobj.cat]) {
				catWheels[wheelobj.cat] = [];
			}
			catWheels[wheelobj.cat].push(index);
		});
		// Loop through categories 0-6
		for (let i = 0; i < NUM_WHEEL_CATEGORIES; i++) {
			// nothing in this category
			if (!catWheels[i]) {
				updateDefs[`cat${i}_wheel_count`] = 0;
			} else {
				// for( let j=0; j < this.wheelsPerCategory; j++) {
				for (let j = 0; j < Math.min(catWheels[i].length, WHEELS_PER_CAT); j++) {
					updateDefs[`cat${i}_wheel_${j + 1}_label`] = this.wheels[catWheels[i][j]].label;
					updateDefs[`cat${i}_wheel_${j + 1}_stringval`] = this.wheels[catWheels[i][j]].stringval;
					updateDefs[`cat${i}_wheel_${j + 1}_floatval`] = this.wheels[catWheels[i][j]].floatval;
					let eosCmd = this.wheels[catWheels[i][j]].label;
					if (eosCmd && eosCmd != "") {
						eosCmd = eosCmd.replace(/ /g, "_").replace(/\//g, "\\");
						eosCmd = eosCmd.toLowerCase();
					} else {
						eosCmd = "";
					}
					updateDefs[`cat${i}_wheel_${j + 1}_oscname`] = eosCmd;
				}
				updateDefs[`cat${i}_wheel_count`] = catWheels[i].length;
			}
		}

		this.setInstanceStates(updateDefs);
	}

	/**
	 * Reset our internal variables
	 */
	emptyEncVariables() {
		let variableDefinitions = EosOscInterface.GetVariableDefinitions();
		let updateDefs: Record<string, string> = {};
		variableDefinitions.forEach(function (varDef) {
			if (
				varDef["variableId"].startsWith("enc_") ||
				// || varDef['variableId'].startsWith('wheel_') // deprecated
				/^cat\d_/.test(varDef["variableId"])
			) {
				updateDefs[varDef["variableId"]] = "";
			}
		}, this);
		this.setInstanceStates(updateDefs);
		this.emptyWheelData();
	}

	/**
	 * Empties the state (variables/feedbacks) and requests the current state from the console.
	 */
	requestFullState() {
		this.emptyState();

		// Request the current state of the console.
		this.sendOsc("/eos/reset", [], false);

		// Switch to the correct user_id.
		this.sendOsc("/eos/user", [this.user_id], false);

		// Turn on subscription for show file event updates
		this.sendOsc("/eos/subscribe", [1], false);

		this.sendOsc("get/version", [], true);

		// Get xx groups worth of labels - issue the request here to get the values,
		// they are caught in the on.message elsewhere
		for (let i = 1; i <= this.howManyGroupLabels; i++) {
			this.sendOsc("/eos/get/group", [i], false);
		}
	}

	/**
	 * Empties the state (variables/feedbacks).
	 */
	emptyState() {
		// Empty the state, but preserve the connected state.
		this.instanceState = {
			connected: this.instanceState["connected"]
		};
	}

	/**
	 * Parses a cue's name (and the additional information within it) and updates the internal state.
	 */
	parseCueName(type: string, cueName: string) {
		// Cue name will look something like:
		//  51.1 Drums 3.0 100%
		//  <CUE NUMBER> <LABEL> <DURATION> [<INTENSITY PERCENTAGE>]
		//
		// or, if the cue doesn't have a label:
		//  51.1 3.0 100%
		//  <CUE NUMBER> <DURATION> [<INTENSITY PERCENTAGE>]
		// let matches = cueName.match(/^(?<CUE_NUMBER>[\d\.]+)( (?<LABEL>.*?))? (?<DURATION>[\d\.]+)( (?<INTENSITY>[\d\.]+%))?$/)
		//
		// Fixed to accommodate CUE NUMBER of list/cue, as in 1/1.
		//
		// If the CUE value is " 0.0" then reset active cue list/number
		const cuematch =
			/^(?<CUE_NUMBER>[\d\.]+\/[\d\.]+|[\d\.]+)?(?<CUE_LIST>\/[\d\.]+)?( (?<LABEL>.*?))? (?<DURATION>[\d\.]+)( (?<INTENSITY>[\d\.]+%))?$/;
		let matches = cueName.match(cuematch);

		if (matches !== null && matches.length >= 6) {
			// Parse the response.
			const newValues = {
				[`cue_${type}_label`]: matches[3] || matches[2], // Use cue number if label not available.
				[`cue_${type}_duration`]: matches[5]
			};

			if (matches.length === 8) {
				newValues[`cue_${type}_intensity`] = matches[7];
			}

			this.setInstanceStates(newValues);
		} else {
			// Use as-is. Couldn't parse properly.
			this.setInstanceStates({
				[`cue_${type}_label`]: cueName
			});
		}
		// Clear out when active cue is no longer active
		if ("active" == type && (" 0.0 " == cueName.substring(0, 5) || "" == cueName)) {
			this.setInstanceStates({
				cue_active_list: "",
				cue_active_num: ""
			});
		}
	}

	/**
	 * Sends the path to the OSC host.
	 *
	 * @param path          The OSC path to send
	 * @param args          An array of arguments, or empty if no arguments needed
	 * @param appendPrefix  Whether to append the '/eos/' prefix to the command.
	 */
	sendOsc(path: string, args: any[], appendPrefix: boolean) {
		if (appendPrefix !== false) {
			path = `/eos/${path}`;
		}

		let packet = {
			address: path,
			args: args
		};

		logger.log("oscSend", `Eos: Sending packet: ${JSON.stringify(packet)}`);

		this.oscSender.send(packet);
	}

	getDistinctParamForWheelLabel(wheel_label: string) {
		let distinctparam = "";
		if (wheel_label != null && wheel_label != "") {
			let lc_wheel_label = wheel_label.toLowerCase();
			if (lc_wheel_label in EosOscInterface.ParamMap) {
				distinctparam = EosOscInterface.ParamMap[lc_wheel_label];
			}
		}
		return distinctparam;
	}
}

export const eosInterface = new EosOscInterface(oscReceiverEmitter, oscSender);
// console.log(util.inspect(EosOscInterface.GetVariableDefinitions().filter(n => n.variableId.includes("cat")), { depth: Infinity }));
// setTimeout(() => console.log(util.inspect(Object.entries(eosInterface.instanceState).filter(([k, v]) => k.includes("_label")), { depth: Infinity })), 5000);

setTimeout(() => {
	// console.log(GetParam.pan());
	console.log(eosInterface.instanceState);
}, 2000);

export const getWheelsConfig = (category: number) => {
	const wheelCount = eosInterface.instanceState[`cat${category}_wheel_count`] as number;
	const wheelsConfig: Wheel[] = [];
	for (let i = 1; i <= wheelCount; i++) {
		const name = eosInterface.instanceState[`cat${category}_wheel_${i}_label`] as string;
		const oscName = eosInterface.instanceState[`cat${category}_wheel_${i}_oscname`] as string;
		const value = parseFloat(eosInterface.instanceState[`cat${category}_wheel_${i}_floatval`].toString());
		wheelsConfig.push({ name, oscName, value });
	}
	return wheelsConfig;
};

const GenerateParamValueGetter = (paramName: string): (() => number) => {
	return function () {
		for (let category = 0; category < NUM_WHEEL_CATEGORIES; category++) {
			const wheelCount = eosInterface.instanceState[`cat${category}_wheel_count`] as number;
			for (let i = 1; i <= wheelCount; i++) {
				// const name = eosInterface.instanceState[`cat${category}_wheel_${i}_label`] as string;
				const oscName = eosInterface.instanceState[`cat${category}_wheel_${i}_oscname`] as string;
				if (oscName == paramName) {
					const value = parseFloat(
						eosInterface.instanceState[`cat${category}_wheel_${i}_floatval`].toString()
					);
					return value;
				}
			}
		}
		return 0;
	};
};

export const GetParam = {
	intensity: GenerateParamValueGetter("intensity"),
	zoom: GenerateParamValueGetter("zoom"),
	pan: GenerateParamValueGetter("pan"),
	tilt: GenerateParamValueGetter("tilt")
};
