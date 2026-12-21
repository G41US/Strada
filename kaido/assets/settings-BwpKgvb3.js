//#region src/systems/player/settings.js
var KEY = "nk.settings.v1";
var QUALITY_PRESETS = [
	"low",
	"medium",
	"laptop",
	"high",
	"ultra"
];
var DEFAULTS = {
	quality: "ultra",
	fov: 70,
	sensitivity: 1,
	invertY: false,
	headBob: true,
	cameraSway: true,
	minimapRotate: true,
	hud: true
};
var Settings = class extends EventTarget {
	constructor(engineQuality) {
		super();
		let stored = {};
		try {
			stored = JSON.parse(localStorage.getItem(KEY) || "{}");
		} catch {
			stored = {};
		}
		this.values = {
			...DEFAULTS,
			...stored
		};
		this.activeQuality = engineQuality || "ultra";
		if (!new URLSearchParams(location.search).get("q") && !stored.quality) this.values.quality = this.activeQuality;
	}
	get(k) {
		return this.values[k];
	}
	set(k, v) {
		this.values[k] = v;
		try {
			localStorage.setItem(KEY, JSON.stringify(this.values));
		} catch {}
		try {
			localStorage.setItem("nk.quality", this.values.quality);
		} catch {}
		this.dispatchEvent(new CustomEvent("change", { detail: {
			key: k,
			value: v
		} }));
	}
	get qualityPending() {
		return this.values.quality !== this.activeQuality;
	}
	applyQualityReload() {
		const u = new URL(location.href);
		u.searchParams.set("q", this.values.quality);
		location.replace(u.toString());
	}
};
//#endregion
export { Settings as n, QUALITY_PRESETS as t };
