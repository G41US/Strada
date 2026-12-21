const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./synth-BOLpKPwb.js","./dsp-CES5_UYY.js"])))=>i.map(i=>d[i]);
import { t as __vitePreload } from "./preload-helper-pLTTlFDv.js";
import { p as mulberry32 } from "./dsp-CES5_UYY.js";
//#region src/systems/audio/core.js
var AudioCore = class {
	constructor() {
		this.raw = /* @__PURE__ */ new Map();
		this.buffers = /* @__PURE__ */ new Map();
		this.ac = null;
		this.listeners = /* @__PURE__ */ new Map();
	}
	addRaw(name, data) {
		this.raw.set(name, data);
		if (this.ac) this._make(name);
	}
	_make(name) {
		const d = this.raw.get(name);
		if (!d || this.buffers.has(name)) return;
		try {
			const b = this.ac.createBuffer(d.channels.length, d.channels[0].length, d.sampleRate);
			d.channels.forEach((c, i) => b.copyToChannel(c, i));
			this.buffers.set(name, b);
			if (name === "ir" && this.reverb) this.reverb.buffer = b;
			const cbs = this.listeners.get(name);
			if (cbs) {
				this.listeners.delete(name);
				for (const cb of cbs) try {
					cb(b);
				} catch (e) {
					console.warn("[audio]", e);
				}
			}
		} catch (e) {
			console.warn("[audio] buffer", name, e);
		}
	}
	buf(name) {
		return this.buffers.get(name) || null;
	}
	when(name, cb) {
		const b = this.buf(name);
		if (b) {
			cb(b);
			return;
		}
		if (!this.listeners.has(name)) this.listeners.set(name, []);
		this.listeners.get(name).push(cb);
	}
	start() {
		if (this.ac) return this.ac;
		const AC = window.AudioContext || window.webkitAudioContext;
		if (!AC) return null;
		const ac = new AC({
			latencyHint: "playback",
			sampleRate: 48e3
		});
		this.ac = ac;
		const g = (v = 1) => {
			const n = ac.createGain();
			n.gain.value = v;
			return n;
		};
		this.out = g(1);
		this.limiter = ac.createDynamicsCompressor();
		this.limiter.threshold.value = -6;
		this.limiter.knee.value = 4;
		this.limiter.ratio.value = 12;
		this.limiter.attack.value = .003;
		this.limiter.release.value = .25;
		this.master = g(.8);
		this.duck = g(1);
		this.exterior = g(1);
		this.exteriorLP = ac.createBiquadFilter();
		this.exteriorLP.type = "lowpass";
		this.exteriorLP.frequency.value = 2e4;
		this.exteriorLP.Q.value = .5;
		this.interior = g(1);
		this.music = g(0);
		this.reverb = ac.createConvolver();
		this.reverbSend = g(1);
		this.reverbReturn = g(.55);
		this.exterior.connect(this.exteriorLP).connect(this.duck);
		this.interior.connect(this.duck);
		this.music.connect(this.duck);
		this.reverbSend.connect(this.reverb).connect(this.reverbReturn).connect(this.exterior);
		this.duck.connect(this.master).connect(this.limiter).connect(this.out).connect(ac.destination);
		for (const name of this.raw.keys()) this._make(name);
		return ac;
	}
	get now() {
		return this.ac ? this.ac.currentTime : 0;
	}
	set(param, v, tau = .08) {
		if (!param || !Number.isFinite(v)) return;
		const last = param._nkLast;
		if (last !== void 0 && Math.abs(last - v) < Math.max(1e-4, Math.abs(v) * .004)) return;
		param._nkLast = v;
		param.setTargetAtTime(v, this.ac.currentTime, tau);
	}
	gain(v = 1, dest) {
		const n = this.ac.createGain();
		n.gain.value = v;
		if (dest) n.connect(dest);
		return n;
	}
	filter(type, f, q = .707, dest) {
		const n = this.ac.createBiquadFilter();
		n.type = type;
		n.frequency.value = f;
		n.Q.value = q;
		if (dest) n.connect(dest);
		return n;
	}
	panner(dest, { hrtf = true, ref = 2, rolloff = 1, max = 1e4, model = "inverse" } = {}) {
		const p = this.ac.createPanner();
		p.panningModel = hrtf ? "HRTF" : "equalpower";
		p.distanceModel = model;
		p.refDistance = ref;
		p.rolloffFactor = rolloff;
		p.maxDistance = max;
		if (dest) p.connect(dest);
		return p;
	}
	setPos(p, x, y, z) {
		if (p.positionX) {
			const t = this.ac.currentTime;
			for (const [prm, v] of [
				[p.positionX, x],
				[p.positionY, y],
				[p.positionZ, z]
			]) {
				prm.cancelScheduledValues(t);
				prm.setValueAtTime(v, t);
				prm._nkLast = v;
			}
		} else p.setPosition(x, y, z);
	}
	loop(name, dest, { gain = 0, rate = 1, offset = Math.random() } = {}) {
		const h = {
			gain: this.gain(gain, dest),
			src: null,
			rate
		};
		this.when(name, (b) => {
			const s = this.ac.createBufferSource();
			s.buffer = b;
			s.loop = true;
			s.playbackRate.value = h.rate;
			s.connect(h.gain);
			s.start(this.ac.currentTime + .02, offset % 1 * b.duration);
			h.src = s;
		});
		return h;
	}
	oneShot(name, dest, { gain = 1, rate = 1, when = 0 } = {}) {
		const b = this.buf(name);
		if (!b || !this.ac) return null;
		const s = this.ac.createBufferSource();
		s.buffer = b;
		s.playbackRate.value = rate;
		const g = this.gain(gain, dest);
		s.connect(g);
		s.onended = () => {
			try {
				s.disconnect();
				g.disconnect();
			} catch {}
		};
		s.start(this.ac.currentTime + Math.max(0, when));
		return s;
	}
	async record(seconds) {
		const ac = this.ac;
		if (!ac) throw new Error("audio not started");
		if (!this._recReady) {
			const url = URL.createObjectURL(new Blob([`class R extends AudioWorkletProcessor{constructor(){super();this.on=false;this.port.onmessage=e=>{this.on=e.data==='start';};}
        process(inp){const i=inp[0];if(this.on&&i&&i.length){this.port.postMessage([i[0].slice(),(i[1]||i[0]).slice()]);}return true;}}
        registerProcessor('nk-rec',R);`], { type: "application/javascript" }));
			await ac.audioWorklet.addModule(url);
			this._recReady = true;
		}
		const node = new AudioWorkletNode(ac, "nk-rec", {
			numberOfInputs: 1,
			numberOfOutputs: 1,
			outputChannelCount: [2],
			channelCount: 2,
			channelCountMode: "explicit"
		});
		const sink = this.gain(0, ac.destination);
		this.out.connect(node);
		node.connect(sink);
		const need = Math.round(seconds * ac.sampleRate);
		const L = new Float32Array(need), R = new Float32Array(need);
		let n = 0;
		await new Promise((resolve) => {
			node.port.onmessage = (e) => {
				const [l, r] = e.data;
				const k = Math.min(l.length, need - n);
				L.set(l.subarray(0, k), n);
				R.set(r.subarray(0, k), n);
				n += k;
				if (n >= need) resolve();
			};
			node.port.postMessage("start");
		});
		node.port.postMessage("stop");
		this.out.disconnect(node);
		node.disconnect();
		sink.disconnect();
		return {
			sampleRate: ac.sampleRate,
			L,
			R
		};
	}
};
//#endregion
//#region src/systems/audio/probe.js
function posOf(o, out = {
	x: 0,
	y: 0,
	z: 0
}) {
	if (!o) return null;
	try {
		if (o.isObject3D) {
			const e = o.matrixWorld?.elements;
			if (e && (e[12] || e[13] || e[14])) {
				out.x = e[12];
				out.y = e[13];
				out.z = e[14];
				return out;
			}
			return posOf(o.position, out);
		}
		if (o.isVector3 || typeof o.x === "number" && typeof o.z === "number") {
			out.x = o.x;
			out.y = o.y ?? 0;
			out.z = o.z;
			return out;
		}
		if (Array.isArray(o) && o.length >= 3 && typeof o[0] === "number") {
			out.x = o[0];
			out.y = o[1];
			out.z = o[2];
			return out;
		}
		if (o.position) return posOf(o.position, out);
		if (o.pos) return posOf(o.pos, out);
		if (o.center) return posOf(o.center, out);
		if (o.object) return posOf(o.object, out);
		if (o.mesh) return posOf(o.mesh, out);
		if (o.group) return posOf(o.group, out);
	} catch {}
	return null;
}
var Grid = class Grid {
	constructor(cell = 32) {
		this.cell = cell;
		this.map = /* @__PURE__ */ new Map();
	}
	key(ix, iz) {
		return ix * 73856093 ^ iz * 19349663;
	}
	insert(item, x, z, r = 0) {
		const c = this.cell;
		const x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c), z0 = Math.floor((z - r) / c), z1 = Math.floor((z + r) / c);
		for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
			const k = this.key(ix, iz);
			let b = this.map.get(k);
			if (!b) {
				b = [];
				this.map.set(k, b);
			}
			b.push(item);
		}
	}
	query(x, z, r, out = []) {
		out.length = 0;
		const c = this.cell;
		const x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c), z0 = Math.floor((z - r) / c), z1 = Math.floor((z + r) / c);
		for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
			const b = this.map.get(this.key(ix, iz));
			if (b) for (let i = 0; i < b.length; i++) out.push(b[i]);
		}
		return out;
	}
	static of(points) {
		const g = new Grid();
		for (const p of points) g.insert(p, p.x, p.z);
		return g;
	}
	static ofFacades(facades) {
		const g = new Grid();
		for (const f of facades) if (f.center) g.insert(f, f.center.x, f.center.z, (f.width || 10) / 2 + 1);
		return g;
	}
};
function firstArray(obj, keys) {
	if (!obj) return null;
	for (const k of keys) try {
		const v = typeof obj[k] === "function" ? null : obj[k];
		if (Array.isArray(v) && v.length) return v;
	} catch {}
	return null;
}
function layoutFacades(L) {
	const out = [];
	try {
		const av = L.avenue, bl = L.blocks, cs = L.crossStreets;
		const fx = av.roadHalfWidth + av.sidewalkWidth + 1;
		const gaps = cs.zs.map((z) => [z - cs.roadHalfWidth - cs.sidewalkWidth, z + cs.roadHalfWidth + cs.sidewalkWidth]);
		const rng = mulberry32(77);
		for (const side of [-1, 1]) for (let z = av.zStart; z > av.zEnd;) {
			const w = 12 + rng() * 14;
			const zc = z - w / 2;
			if (!gaps.some(([a, b]) => zc > a && zc < b) && !(Math.abs(zc - L.alley.z) < L.alley.width / 2 + 1 && side < 0)) out.push({
				center: {
					x: side * fx,
					y: 10,
					z: zc
				},
				normal: {
					x: -side,
					y: 0,
					z: 0
				},
				right: {
					x: 0,
					y: 0,
					z: side
				},
				width: w,
				height: bl.minHeight + rng() * 30,
				district: "avenue",
				shopfront: rng() < .7
			});
			z -= w;
		}
		const al = L.alley;
		for (const side of [-1, 1]) for (let x = al.xStart; x > al.xEnd; x -= 10) out.push({
			center: {
				x: x - 5,
				y: 6,
				z: al.z + side * al.width / 2
			},
			normal: {
				x: 0,
				y: 0,
				z: -side
			},
			right: {
				x: 1,
				y: 0,
				z: 0
			},
			width: 10,
			height: 12,
			district: "alley",
			shopfront: rng() < .5
		});
	} catch {}
	return out;
}
function getFacades(ctx, fallback) {
	const f = ctx.api?.buildings?.facades;
	return Array.isArray(f) && f.length ? f : fallback;
}
function nearestFacadePoint(facades, p, maxD = 40) {
	let best = null, bd = maxD;
	for (let i = 0; i < facades.length; i++) {
		const f = facades[i];
		const c = f.center, n = f.normal, r = f.right;
		if (!c || !n || !r) continue;
		const dx = p.x - c.x, dz = p.z - c.z;
		const hw = (f.width || 10) / 2;
		if (Math.abs(dx) > bd + hw || Math.abs(dz) > bd + hw) continue;
		const nd = dx * n.x + dz * n.z;
		if (nd < -.5) continue;
		if (p.y > (f.height || 20) + (c.y - (f.height || 20) / 2) + 3) continue;
		const along = dx * r.x + dz * r.z;
		const ca = Math.max(-hw, Math.min(hw, along));
		const ex = along - ca;
		const d = Math.sqrt(nd * nd + ex * ex);
		if (d < bd) {
			bd = d;
			best = {
				d,
				x: c.x + r.x * ca + n.x * .8,
				y: 3.4,
				z: c.z + r.z * ca + n.z * .8,
				f
			};
		}
	}
	return best;
}
function neonCandidates(ctx, facades) {
	const out = [];
	const sg = ctx.api?.signage;
	const arr = firstArray(sg, [
		"signs",
		"neons",
		"emitters",
		"items",
		"lights",
		"positions"
	]) || firstArray(sg?.lights, ["cands", "candidates"]);
	if (arr) {
		for (let i = 0; i < arr.length && out.length < 4e3; i++) {
			const p = posOf(arr[i]);
			if (p) out.push({
				x: p.x,
				y: p.y,
				z: p.z,
				key: "s" + i
			});
		}
		if (out.length) return out;
	}
	const rng = mulberry32(91);
	for (let i = 0; i < facades.length; i++) {
		const f = facades[i];
		if (!f.center || !f.normal || !f.right) continue;
		if (!(f.shopfront || rng() < .35)) continue;
		const off = (rng() - .5) * (f.width || 10) * .6;
		const y = 3.5 + rng() * 4;
		out.push({
			x: f.center.x + f.right.x * off + f.normal.x * .6,
			y,
			z: f.center.z + f.right.z * off + f.normal.z * .6,
			key: "f" + i
		});
	}
	return out;
}
function gutterCandidates(facades) {
	const out = [];
	for (let i = 0; i < facades.length; i++) {
		const f = facades[i];
		if (!f.center || !f.normal || !f.right) continue;
		if (i % 2) continue;
		const hw = (f.width || 10) / 2 - .4;
		out.push({
			x: f.center.x + f.right.x * hw + f.normal.x * .3,
			y: .3,
			z: f.center.z + f.right.z * hw + f.normal.z * .3,
			key: "g" + i
		});
	}
	return out;
}
function shopCandidates(ctx, facades) {
	const out = [];
	const explicit = [
		ctx.api?.signage?.ramen,
		ctx.api?.buildings?.ramenShop,
		ctx.api?.buildings?.ramen
	].filter(Boolean);
	for (const e of explicit) {
		const p = posOf(e);
		if (p) out.push({
			x: p.x,
			y: 1.5,
			z: p.z,
			key: "r" + out.length
		});
	}
	const shops = firstArray(ctx.api?.buildings, [
		"shops",
		"shopfronts",
		"interiors"
	]);
	if (shops) for (let i = 0; i < shops.length; i++) {
		const p = posOf(shops[i]);
		if (p) out.push({
			x: p.x,
			y: 1.5,
			z: p.z,
			key: "b" + i
		});
	}
	if (out.length) return out;
	for (let i = 0; i < facades.length; i++) {
		const f = facades[i];
		if (!f.shopfront || !f.center || !f.normal) continue;
		if (i % 3) continue;
		out.push({
			x: f.center.x + f.normal.x * .4,
			y: 1.5,
			z: f.center.z + f.normal.z * .4,
			key: "h" + i
		});
	}
	return out;
}
function vendingCandidates(ctx, L) {
	const out = [];
	const arr = firstArray(ctx.api?.signage, ["vendingMachines", "vending"]) || firstArray(ctx.api?.buildings, [
		"vendingMachines",
		"vending",
		"props"
	]);
	if (arr) for (let i = 0; i < arr.length; i++) {
		const p = posOf(arr[i]);
		if (p) out.push({
			x: p.x,
			y: 1,
			z: p.z,
			key: "v" + i
		});
	}
	if (out.length) return out;
	try {
		const rng = mulberry32(55);
		const fx = L.avenue.roadHalfWidth + L.avenue.sidewalkWidth - .6;
		for (let z = L.avenue.zStart - 15; z > L.avenue.zEnd; z -= 35 + rng() * 30) out.push({
			x: (rng() < .5 ? -1 : 1) * fx,
			y: 1,
			z,
			key: "v" + out.length
		});
		for (let x = L.alley.xStart - 8; x > L.alley.xEnd; x -= 18 + rng() * 10) out.push({
			x,
			y: 1,
			z: L.alley.z + (rng() < .5 ? -1 : 1) * (L.alley.width / 2 - .5),
			key: "v" + out.length
		});
	} catch {}
	return out;
}
function crowdPositions(ctx) {
	const c = ctx.api?.crowd;
	if (!c) return null;
	try {
		if (typeof c.positions === "function") {
			const r = c.positions();
			if (Array.isArray(r) || ArrayBuffer.isView(r)) return r;
		}
		const arr = firstArray(c, [
			"pedestrians",
			"agents",
			"people",
			"peds",
			"characters",
			"positions"
		]);
		if (arr) return arr;
		if (ArrayBuffer.isView(c.positions)) return c.positions;
	} catch {}
	return null;
}
function trafficCars(ctx) {
	const v = ctx.api?.vehicles;
	return firstArray(v, [
		"traffic",
		"trafficCars",
		"movingCars",
		"cars",
		"vehicles"
	]) || null;
}
function trainSegments(ctx, out = []) {
	out.length = 0;
	const lm = ctx.api?.landmarks;
	if (!lm) return null;
	try {
		const rail = lm.rail;
		const list = rail?.trains || lm.trains;
		if (Array.isArray(list)) {
			for (const t of list) {
				if (!t || t.visible === false || !Number.isFinite(t.head)) continue;
				const len = (t.cars || 6) * (t.carLength || 20);
				const tail = t.head - (t.dir || 1) * len;
				out.push({
					x0: Math.min(t.head, tail),
					x1: Math.max(t.head, tail),
					y: (rail?.railTop ?? rail?.height ?? 14) + 1.5,
					z: t.z ?? rail?.z ?? -140
				});
			}
			return out;
		}
		const t = lm.train || rail?.train;
		const p = t && posOf(t);
		if (p) {
			out.push({
				x0: p.x - 55,
				x1: p.x + 55,
				y: p.y + 1.5,
				z: p.z
			});
			return out;
		}
	} catch {}
	return null;
}
//#endregion
//#region src/systems/audio/soundscape.js
var clamp = (x, a, b) => x < a ? a : x > b ? b : x;
var smooth = (a, b, x) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
var SOUND_C = 343;
var EmitterPool = class {
	constructor(core, { buffer, count, dest, send = 0, hrtf = true, ref = 2, rolloff = 1, maxD = 20, rate = () => 1 }) {
		this.core = core;
		this.maxD = maxD;
		this.slots = [];
		for (let i = 0; i < count; i++) {
			const pan = core.panner(dest, {
				hrtf,
				ref,
				rolloff
			});
			if (send) pan.connect(core.gain(send, core.reverbSend));
			const name = typeof buffer === "function" ? buffer(i) : buffer;
			const h = core.loop(name, pan, {
				gain: 0,
				rate: rate(i),
				offset: i * .377 + Math.random() * .3
			});
			this.slots.push({
				pan,
				h,
				key: null,
				target: 0,
				freeAt: 0,
				mul: 1,
				dip: 1
			});
		}
		this._best = [];
	}
	assign(p, cands) {
		const K = this.slots.length, md2 = this.maxD * this.maxD, best = this._best;
		best.length = 0;
		if (cands) for (let i = 0; i < cands.length; i++) {
			const c = cands[i];
			const dx = c.x - p.x, dy = (c.y - p.y) * .5, dz = c.z - p.z;
			const d2 = dx * dx + dy * dy + dz * dz;
			if (d2 > md2) continue;
			if (best.length < K) best.push({
				c,
				d2
			});
			else if (d2 < best[K - 1].d2) best[K - 1] = {
				c,
				d2
			};
			else continue;
			best.sort((a, b) => a.d2 - b.d2);
		}
		const now = this.core.now;
		for (const s of this.slots) if (s.key && !best.some((b) => b.c.key === s.key)) {
			s.key = null;
			s.target = 0;
			s.freeAt = now + .4;
		}
		for (const b of best) {
			const s0 = this.slots.find((s) => s.key === b.c.key);
			if (s0) {
				s0.mul = b.c.mul ?? 1;
				if (b.c.moving) {
					const c = this.core;
					c.set(s0.pan.positionX, b.c.x, .2);
					c.set(s0.pan.positionY, b.c.y, .2);
					c.set(s0.pan.positionZ, b.c.z, .2);
				}
				continue;
			}
			const s = this.slots.find((q) => !q.key && now >= q.freeAt);
			if (!s) continue;
			s.key = b.c.key;
			s.target = 1;
			s.mul = b.c.mul ?? 1;
			this.core.setPos(s.pan, b.c.x, b.c.y, b.c.z);
		}
	}
	update(scale) {
		for (const s of this.slots) this.core.set(s.h.gain.gain, s.target * scale * s.mul * s.dip, .15);
	}
	active() {
		return this.slots.filter((s) => s.key);
	}
};
var Soundscape = class {
	constructor(core, ctx) {
		this.core = core;
		this.ctx = ctx;
		this.rng = mulberry32(2077);
		const c = core;
		const L = ctx.layout;
		this.L = L;
		this.fallbackFacades = layoutFacades(L);
		this.cands = {
			neon: null,
			gutter: null,
			shop: null,
			vending: null,
			facades: null,
			at: -99,
			sig: ""
		};
		this.listener = {
			x: 0,
			y: 1.7,
			z: 0
		};
		this.t = 0;
		this.slowT = 0;
		this.inCarK = 0;
		this.rainFar = c.loop("rainFar", c.exterior);
		this.rainNear = c.loop("rainNear", c.exterior);
		this.drops = c.loop("droplets", c.exterior);
		this.metalPan = c.panner(c.exterior, {
			hrtf: true,
			ref: 2.5,
			rolloff: 1
		});
		this.metalPan.connect(c.gain(.15, c.reverbSend));
		this.metal = c.loop("metalPatter", this.metalPan);
		this.metalPos = null;
		this.carRoof = c.loop("carRoof", c.interior);
		this.gutters = new EmitterPool(c, {
			buffer: "gutter",
			count: 2,
			dest: c.exterior,
			send: .12,
			hrtf: false,
			ref: 1.5,
			rolloff: 1.3,
			maxD: 14
		});
		this.traffic = c.loop("trafficBed", c.exterior);
		this.wind = c.loop("wind", c.exterior);
		this.crowdLP = c.filter("lowpass", 4e3, .7, c.exterior);
		this.crowd = c.loop("crowdBabble", this.crowdLP);
		this.neon = new EmitterPool(c, {
			buffer: (i) => i % 2 ? "neonB" : "neonA",
			count: 4,
			dest: c.exterior,
			send: .1,
			hrtf: true,
			ref: 1.2,
			rolloff: 1.6,
			maxD: 16,
			rate: (i) => [
				1,
				1,
				1.2,
				.998
			][i]
		});
		this.vending = new EmitterPool(c, {
			buffer: "vending",
			count: 2,
			dest: c.exterior,
			send: .08,
			hrtf: true,
			ref: 1,
			rolloff: 1.5,
			maxD: 12
		});
		this.shops = new EmitterPool(c, {
			buffer: "ramenShop",
			count: 2,
			dest: c.exterior,
			send: .25,
			hrtf: true,
			ref: 2.5,
			rolloff: 1.2,
			maxD: 26
		});
		this.tires = new EmitterPool(c, {
			buffer: "tireHiss",
			count: 3,
			dest: c.exterior,
			send: .2,
			hrtf: false,
			ref: 4,
			rolloff: 1.2,
			maxD: 45
		});
		this.trainVoices = [0, 1].map((i) => {
			const lp = c.filter("lowpass", 8e3, .7);
			const pan = c.panner(c.exterior, {
				hrtf: false,
				ref: 25,
				rolloff: 1
			});
			lp.connect(pan);
			pan.connect(c.gain(.35, c.reverbSend));
			return {
				lp,
				pan,
				h: c.loop("trainRumble", lp, { offset: i * .5 }),
				prevX: null
			};
		});
		this.trainSim = {
			active: false,
			x: 0,
			dir: 1,
			speed: 22,
			next: 25 + this.rng() * 30
		};
		this._segs = [];
		this.siren = null;
		this.nextSiren = 20 + this.rng() * 40;
		this.nextHorn = 6 + this.rng() * 12;
		this.nextZap = 4 + this.rng() * 8;
		this.thunderSeen = false;
		this.pendingThunder = null;
		this.prevLightning = 0;
		this.stepPan = c.ac.createStereoPanner();
		this.stepPan.connect(c.exterior);
		this.stepPan.connect(c.gain(.1, c.reverbSend));
		this.stepSide = 1;
		this.lastStep = -1;
		this.stepEvents = false;
		this.stepAcc = 0;
		this.prevPlayer = null;
		this.playerSpeed = 0;
		this.engBus = c.gain(0, c.interior);
		this.engLP = c.filter("lowpass", 1500, .8, this.engBus);
		this.engLow = c.loop("engineLow", this.engLP, { gain: .8 });
		this.engHigh = c.loop("engineHigh", this.engLP, { gain: 0 });
		this.whine = c.ac.createOscillator();
		this.whine.type = "sine";
		this.whine.frequency.value = 300;
		this.whineG = c.gain(0, this.engBus);
		this.whine.connect(this.whineG);
		this.whine.start();
		this.tireInLP = c.filter("lowpass", 2500, .7, c.interior);
		this.tireIn = c.loop("tireHiss", this.tireInLP);
		this.gear = 1;
		this.rpm = 900;
		this.carPrev = null;
		this.carSpeed = 0;
		this.musicLoop = c.loop("music", c.music, {
			gain: 1,
			offset: 0
		});
		this._on = [];
		const on = (type, fn) => {
			const h = (e) => {
				try {
					fn(e.detail || {});
				} catch (err) {
					console.warn("[audio]", type, err);
				}
			};
			ctx.events?.addEventListener?.(type, h);
			this._on.push([type, h]);
		};
		this.eventsEnabled = true;
		on("thunder", (d) => {
			this.thunderSeen = true;
			this.pendingThunder = null;
			if (this.eventsEnabled || d.force) this.thunder(d);
		});
		on("player-footstep", (d) => {
			this.stepEvents = true;
			this.step(d.sprint ? 1 : d.crouch ? .4 : .72, false);
		});
		on("player-land", (d) => {
			const k = clamp((d.impact || 4) / 9, .4, 1.3);
			this.step(k, true);
			setTimeout(() => this.step(k * .7, false), 70);
		});
		on("player-jump", () => this.step(.45, false));
	}
	dispose() {
		for (const [t, h] of this._on) this.ctx.events?.removeEventListener?.(t, h);
	}
	setListener(pos) {
		this.listener.x = pos.x;
		this.listener.y = pos.y;
		this.listener.z = pos.z;
	}
	update(dt, ctx) {
		const c = this.core;
		if (!c.ac || c.ac.state !== "running") return;
		this.t += dt;
		const p = this.listener;
		const w = ctx.weather || {};
		const rain = clamp(Number.isFinite(w.rain) ? w.rain : 1, 0, 1);
		const windMag = w.wind && typeof w.wind.length === "function" ? w.wind.length() : .6;
		const ground = this.groundAt(p.x, p.z);
		const h = Math.max(0, p.y - ground);
		const player = ctx.api?.player;
		const car = ctx.api?.vehicles?.activeCar || null;
		const inCar = player?.mode === "car" || !!car && player?.mode !== "foot";
		this.inCarK += ((inCar ? 1 : 0) - this.inCarK) * Math.min(1, dt * 4);
		const paused = !!ctx.paused;
		c.set(c.exteriorLP.frequency, inCar ? 1e3 : paused ? 1800 : 2e4, .15);
		c.set(c.exterior.gain, inCar ? .55 : 1, .15);
		c.set(c.duck.gain, paused ? .6 : 1, .3);
		c.set(this.rainFar.gain.gain, .5 * Math.pow(rain, 1.2));
		c.set(this.rainNear.gain.gain, .42 * Math.pow(rain, 1.5) * (1 - .4 * smooth(6, 30, h)));
		c.set(this.drops.gain.gain, .4 * smooth(.02, .5, rain) * (1 - .5 * smooth(6, 30, h)));
		c.set(this.carRoof.gain.gain, .55 * Math.pow(rain, 1.1) * (inCar ? 1 : 0), .2);
		c.set(this.traffic.gain.gain, .2 * (1 + .7 * smooth(4, 40, h)) * (1 - .3 * this.inCarK), .3);
		c.set(this.wind.gain.gain, (.05 + .4 * smooth(8, 40, h)) * clamp(windMag / .7, .3, 1.6), .5);
		this.slowT -= dt;
		if (this.slowT <= 0) {
			this.slowT = .1;
			this.slow(ctx, p, rain, h);
		}
		this.neon.update(.55 * (1 - .5 * this.inCarK));
		this.vending.update(.4);
		this.shops.update(.5);
		this.gutters.update(.5 * Math.pow(rain, .7));
		this.tires.update(.6 * (.3 + .7 * (w.wetness ?? 1)));
		if (this.metalPos) c.set(this.metal.gain.gain, .7 * rain * this.metalPos.k, .25);
		else c.set(this.metal.gain.gain, 0, .3);
		c.set(this.crowd.gain.gain, .3 * (this.crowdDensity ?? 0), .6);
		this.updateTrain(dt, ctx, p);
		this.updateEvents(dt, ctx, p, w);
		this.updateFootFallback(dt, player, inCar);
		this.updateEngine(dt, ctx, car, inCar);
	}
	groundAt(x, z) {
		try {
			const g = this.ctx.api?.ground?.heightAt?.(x, z);
			if (Number.isFinite(g)) return g;
		} catch {}
		return 0;
	}
	slow(ctx, p, rain, h) {
		const phase = this._phase = ((this._phase ?? -1) + 1) % 3;
		const facades = getFacades(ctx, this.fallbackFacades);
		if (phase === 0) {
			const sig = facades.length + ":" + (ctx.api?.signage?.lights?.cands?.length ?? -1) + ":" + (ctx.api?.buildings ? 1 : 0);
			if (sig !== this.cands.sig && this.t - this.cands.at > 2) {
				this.cands.sig = sig;
				this.cands.at = this.t;
				this.cands.neon = Grid.of(neonCandidates(ctx, facades));
				this.cands.gutter = Grid.of(gutterCandidates(facades));
				this.cands.shop = Grid.of(shopCandidates(ctx, facades));
				this.cands.vending = Grid.of(vendingCandidates(ctx, this.L));
				this.cands.facades = Grid.ofFacades(facades);
			}
			const q = this._q || (this._q = []);
			this.neon.assign(p, this.cands.neon?.query(p.x, p.z, 16, q));
			this.vending.assign(p, this.cands.vending?.query(p.x, p.z, 12, q));
			this.shops.assign(p, this.cands.shop?.query(p.x, p.z, 26, q));
			this.gutters.assign(p, this.cands.gutter?.query(p.x, p.z, 14, q));
		} else if (phase === 1) {
			const nf = nearestFacadePoint(this.cands.facades ? this.cands.facades.query(p.x, p.z, 14, this._fq || (this._fq = [])) : facades, p, 14);
			if (nf) {
				const k = 1 - smooth(1.5, 12, nf.d);
				const c = this.core;
				if (!this.metalPos) c.setPos(this.metalPan, nf.x, nf.y, nf.z);
				else {
					c.set(this.metalPan.positionX, nf.x, .3);
					c.set(this.metalPan.positionY, nf.y, .3);
					c.set(this.metalPan.positionZ, nf.z, .3);
				}
				this.metalPos = { k };
			} else this.metalPos = null;
			const peds = crowdPositions(ctx);
			let dens = 0;
			if (peds && peds.length) {
				const tmp = {
					x: 0,
					y: 0,
					z: 0
				};
				if (ArrayBuffer.isView(peds)) for (let i = 0; i + 2 < peds.length; i += 3) {
					const d = Math.hypot(peds[i] - p.x, peds[i + 2] - p.z);
					if (d < 25) dens += 1 - d / 25;
				}
				else for (let i = 0; i < peds.length; i++) {
					const q = posOf(peds[i], tmp);
					if (!q) continue;
					const d = Math.hypot(q.x - p.x, q.z - p.z);
					if (d < 25) dens += 1 - d / 25;
				}
				dens = clamp(dens / 5, 0, 1);
			} else {
				const L = this.L;
				const onAvenue = Math.abs(p.x - L.avenue.x) < 16 && p.z < L.avenue.zStart && p.z > L.avenue.zEnd;
				const inAlley = Math.abs(p.z - L.alley.z) < 6 && p.x < L.alley.xStart + 2 && p.x > L.alley.xEnd;
				const onProm = p.x > L.promenade.xMin - 4 && p.x < L.promenade.xMax + 4;
				dens = onAvenue ? .6 : inAlley ? .45 : onProm ? .35 : .15;
			}
			this.crowdDensity = dens * (1 - .8 * smooth(5, 30, h)) * (.6 + .4 * (1 - rain * .5));
			this.core.set(this.crowdLP.frequency, 1500 + 3e3 * dens, .5);
		} else {
			const cars = trafficCars(ctx);
			if (!cars) {
				this.tires.assign(p, null);
				return;
			}
			const act = ctx.api?.vehicles?.activeCar;
			const out = this._tq || (this._tq = []);
			out.length = 0;
			const prevMap = this._carPrev || (this._carPrev = /* @__PURE__ */ new WeakMap());
			for (let i = 0; i < cars.length && i < 2e3; i++) {
				const car = cars[i];
				if (!car || car === act) continue;
				const q = (car.position?.isVector3 ? car.position : null) || posOf(car);
				if (!q || Math.abs(q.x - p.x) > 45 || Math.abs(q.z - p.z) > 45) continue;
				let v = Number.isFinite(car.speed) ? Math.abs(car.speed) : NaN;
				if (!Number.isFinite(v)) {
					const prev = prevMap.get(car);
					v = prev ? Math.hypot(q.x - prev.x, q.z - prev.z) / .3 : 0;
					prevMap.set(car, {
						x: q.x,
						z: q.z
					});
				}
				if (v > 2) out.push({
					x: q.x,
					y: .4,
					z: q.z,
					key: car,
					mul: smooth(2, 25, v),
					moving: true
				});
			}
			this.tires.assign(p, out);
		}
	}
	updateTrain(dt, ctx, p) {
		const c = this.core;
		const R = this.L.elevatedRail || {
			z: -140,
			height: 14,
			xStart: -400,
			xEnd: 400
		};
		let segs = trainSegments(ctx, this._segs);
		if (!segs) {
			const s = this.trainSim;
			segs = this._segs;
			segs.length = 0;
			if (!s.active) {
				if (this.eventsEnabled) s.next -= dt;
				if (s.next <= 0) {
					s.active = true;
					s.dir = this.rng() < .5 ? 1 : -1;
					s.x = s.dir > 0 ? R.xStart - 300 : R.xEnd + 300;
					s.speed = 18 + this.rng() * 8;
				}
			} else {
				s.x += s.dir * s.speed * dt;
				if (s.dir > 0 && s.x > R.xEnd + 300 || s.dir < 0 && s.x < R.xStart - 300) {
					s.active = false;
					s.next = 60 + this.rng() * 70;
				}
			}
			if (s.active) segs.push({
				x0: s.x - 55,
				x1: s.x + 55,
				y: R.height + 1.5,
				z: R.z
			});
		} else if (this.trainSim.active) {
			const s = this.trainSim;
			s.x += s.dir * s.speed * dt;
			if (s.x > R.xEnd + 300) s.active = false;
			else segs.push({
				x0: s.x - 55,
				x1: s.x + 55,
				y: R.height + 1.5,
				z: R.z
			});
		}
		if (segs.length > 2) segs.sort((a, b) => Math.abs(clamp(p.x, a.x0, a.x1) - p.x) + Math.abs(a.z - p.z) - (Math.abs(clamp(p.x, b.x0, b.x1) - p.x) + Math.abs(b.z - p.z)));
		for (let i = 0; i < this.trainVoices.length; i++) {
			const v = this.trainVoices[i], sg = segs[i];
			if (!sg) {
				c.set(v.h.gain.gain, 0, .5);
				v.prevX = null;
				continue;
			}
			const mid = (sg.x0 + sg.x1) / 2;
			const speed = v.prevX === null ? 21 : Math.abs(mid - v.prevX) / Math.max(dt, .001);
			v.prevX = mid;
			const px = clamp(p.x, sg.x0, sg.x1);
			c.set(v.pan.positionX, px, .1);
			c.set(v.pan.positionY, sg.y, .1);
			c.set(v.pan.positionZ, sg.z, .1);
			const d = Math.hypot(px - p.x, sg.y - p.y, sg.z - p.z);
			const moving = smooth(1, 8, Math.min(speed, 60));
			c.set(v.h.gain.gain, 1.6 * moving * (1 - smooth(500, 900, d)), .3);
			if (v.h.src) c.set(v.h.src.playbackRate, clamp(.75 + Math.min(speed, 40) / 80, .7, 1.3), .3);
			c.set(v.lp.frequency, clamp(14e3 * Math.exp(-d / 180), 500, 14e3), .2);
		}
	}
	updateEvents(dt, ctx, p, w) {
		const c = this.core;
		if (this.siren) this.updateSiren(dt, p);
		if (!this.eventsEnabled) return;
		const lt = w.lightning || 0;
		if (!this.thunderSeen && lt > .5 && this.prevLightning <= .5 && !this.pendingThunder) this.pendingThunder = {
			t: 2 + this.rng() * 3,
			d: {
				intensity: lt,
				distance: 2500 + this.rng() * 3e3,
				delay: 0
			}
		};
		this.prevLightning = lt;
		if (this.pendingThunder) {
			this.pendingThunder.t -= dt;
			if (this.pendingThunder.t <= 0) {
				const d = this.pendingThunder.d;
				this.pendingThunder = null;
				this.thunder(d);
			}
		}
		this.nextSiren -= dt;
		if (!this.siren && this.nextSiren <= 0) {
			this.spawnSiren(p);
			this.nextSiren = 45 + this.rng() * 80;
		}
		this.nextHorn -= dt;
		if (this.nextHorn <= 0) {
			this.nextHorn = 7 + this.rng() * 22;
			this.horn(p);
		}
		this.nextZap -= dt;
		if (this.nextZap <= 0) {
			this.nextZap = 3 + this.rng() * 12;
			const act = this.neon.active();
			if (act.length) {
				const s = act[this.rng() * act.length | 0];
				c.oneShot("neonZap", s.pan, {
					gain: .3,
					rate: .9 + this.rng() * .2
				});
				s.dip = .25;
				setTimeout(() => {
					s.dip = 1;
				}, 120 + this.rng() * 200);
			}
		}
	}
	thunder(d) {
		const c = this.core;
		const dist = Number.isFinite(d.distance) ? d.distance : 3e3;
		const realDelay = Number.isFinite(d.delay) ? d.delay : dist / SOUND_C;
		const delay = Math.min(realDelay, 1 + realDelay * .4);
		const name = dist < 2600 ? "thunderNear" : dist < 4800 ? "thunderMid" : "thunderFar";
		const inten = clamp(Number.isFinite(d.intensity) ? d.intensity : .6, .05, 1);
		const lp = c.filter("lowpass", clamp(7e3 * Math.exp(-(dist - 1500) / 2500), 350, 7e3), .6, c.exterior);
		lp.connect(c.gain(.25, c.reverbSend));
		const s = c.oneShot(name, lp, {
			gain: .45 + .8 * inten,
			rate: .92 + this.rng() * .12,
			when: delay
		});
		if (s) s.addEventListener("ended", () => {
			try {
				lp.disconnect();
			} catch {}
		});
		else try {
			lp.disconnect();
		} catch {}
	}
	forceSiren() {
		const p = this.listener, L = this.L;
		if (this.siren) {
			this.siren.s = this.siren.total;
			this.updateSiren(.016, p);
		}
		this.spawnSiren(p, {
			ax: L.avenue.x + 2,
			az: p.z - 130,
			bx: L.avenue.x + 2,
			bz: p.z + 200,
			axis: "z",
			line: L.avenue.x
		}, false, 26);
	}
	forceTrain() {
		const s = this.trainSim;
		s.active = true;
		s.dir = 1;
		s.speed = 22;
		s.x = this.listener.x - 130;
	}
	spawnSiren(p, forcePath, forceRev, forceSpeed) {
		const c = this.core, r = this.rng, L = this.L;
		const paths = [];
		paths.push({
			ax: L.avenue.x + 2,
			az: L.avenue.zEnd,
			bx: L.avenue.x + 2,
			bz: L.avenue.zStart + 80,
			axis: "z",
			line: L.avenue.x
		});
		for (const z of L.crossStreets.zs) paths.push({
			ax: L.crossStreets.xStart - 100,
			az: z,
			bx: L.crossStreets.xEnd + 100,
			bz: z,
			axis: "x",
			line: z
		});
		paths.push({
			ax: -400,
			az: L.expressway.z,
			bx: 400,
			bz: L.expressway.z,
			axis: "x",
			line: L.expressway.z,
			y: L.expressway.height + 1
		});
		const path = forcePath || paths[r() * paths.length | 0];
		const rev = forceRev ?? r() < .5;
		const a = rev ? {
			x: path.bx,
			z: path.bz
		} : {
			x: path.ax,
			z: path.az
		}, b = rev ? {
			x: path.ax,
			z: path.az
		} : {
			x: path.bx,
			z: path.bz
		};
		const total = Math.hypot(b.x - a.x, b.z - a.z);
		const speed = forceSpeed || 18 + r() * 10;
		const lp = c.filter("lowpass", 6e3, .7);
		const occ = c.filter("lowpass", 2e4, .5);
		const pan = c.panner(c.exterior, {
			hrtf: false,
			ref: 40,
			rolloff: 1.1
		});
		lp.connect(occ).connect(pan);
		const send = c.gain(.55, c.reverbSend);
		occ.connect(send);
		const h = c.loop(forcePath || r() < .6 ? "sirenWail" : "sirenHiLo", lp, {
			gain: 0,
			offset: r()
		});
		this.siren = {
			a,
			b,
			total,
			speed,
			s: 0,
			y: path.y ?? 1.5,
			path,
			h,
			lp,
			occ,
			pan,
			send,
			prevD: null
		};
	}
	updateSiren(dt, p) {
		const c = this.core, S = this.siren;
		S.s += S.speed * dt;
		const u = S.s / S.total;
		if (u >= 1) {
			c.set(S.h.gain.gain, 0, .2);
			const z = S;
			this.siren = null;
			setTimeout(() => {
				try {
					z.h.src?.stop();
					z.h.gain.disconnect();
					z.lp.disconnect();
					z.occ.disconnect();
					z.pan.disconnect();
					z.send.disconnect();
				} catch {}
			}, 1500);
			return;
		}
		const x = S.a.x + (S.b.x - S.a.x) * u, z = S.a.z + (S.b.z - S.a.z) * u;
		c.setPos(S.pan, x, S.y, z);
		const d = Math.hypot(x - p.x, S.y - p.y, z - p.z);
		if (S.prevD !== null && S.h.src) {
			const vr = (d - S.prevD) / Math.max(dt, .001);
			c.set(S.h.src.playbackRate, clamp(SOUND_C / (SOUND_C + vr), .8, 1.25), .06);
		}
		S.prevD = d;
		const env = smooth(0, .08, u) * (1 - smooth(.92, 1, u));
		c.set(S.h.gain.gain, 1.1 * env, .1);
		c.set(S.lp.frequency, clamp(16e3 * Math.exp(-d / 260), 900, 16e3), .1);
		const sameStreet = S.path.axis === "z" ? Math.abs(p.x - S.path.line) < 12 : Math.abs(p.z - S.path.line) < 10;
		c.set(S.occ.frequency, sameStreet || p.y > 15 ? 2e4 : 1400, .4);
	}
	horn(p) {
		const c = this.core, r = this.rng, L = this.L;
		const ang = r() * Math.PI * 2, dist = 40 + r() * 180;
		let x = p.x + Math.cos(ang) * dist, z = p.z + Math.sin(ang) * dist;
		if (r() < .6) x = L.avenue.x + (r() - .5) * 8;
		const lp = c.filter("lowpass", clamp(9e3 * Math.exp(-dist / 150), 900, 9e3), .7);
		const pan = c.panner(c.exterior, {
			hrtf: false,
			ref: 15,
			rolloff: 1
		});
		lp.connect(pan);
		const send = c.gain(.5, c.reverbSend);
		lp.connect(send);
		c.setPos(pan, x, 1.2, z);
		const s = c.oneShot("horn" + (r() * 3 | 0), lp, {
			gain: .5 + r() * .4,
			rate: .95 + r() * .1
		});
		const cleanup = () => {
			try {
				lp.disconnect();
				pan.disconnect();
				send.disconnect();
			} catch {}
		};
		if (s) s.addEventListener("ended", cleanup);
		else cleanup();
	}
	step(k, heavy) {
		const c = this.core;
		if (!c.ac || this.inCarK > .5) return;
		const r = this.rng;
		let puddle = heavy || r() < .18;
		try {
			const pl = this.ctx.api?.player?.object?.position;
			const g = this.ctx.api?.ground;
			const pv = pl && (g?.puddleAt?.(pl.x, pl.z) ?? g?.puddle?.(pl.x, pl.z));
			if (typeof pv === "number") puddle = heavy || pv > .5 || r() < .06;
			else if (typeof pv === "boolean") puddle = heavy || pv;
		} catch {}
		let idx;
		do
			idx = r() * (puddle ? 4 : 8) | 0;
		while (!puddle && idx === this.lastStep);
		this.lastStep = puddle ? -1 : idx;
		this.stepSide = -this.stepSide;
		c.set(this.stepPan.pan, this.stepSide * .12, .01);
		const g = k * (this.ctx.api?.player?.view === "tp" ? .75 : 1) * (puddle ? 1 : .8);
		c.oneShot((puddle ? "puddle" : "step") + idx, this.stepPan, {
			gain: g,
			rate: .92 + r() * .16
		});
	}
	updateFootFallback(dt, player, inCar) {
		const pos = player?.object?.position;
		if (!pos) return;
		if (this.prevPlayer) {
			const dx = pos.x - this.prevPlayer.x, dz = pos.z - this.prevPlayer.z, dy = pos.y - this.prevPlayer.y;
			const sp = Math.hypot(dx, dz) / Math.max(dt, .001);
			this.playerSpeed += (sp - this.playerSpeed) * Math.min(1, dt * 8);
			if (!this.stepEvents && !inCar && player.mode !== "car" && sp < 15 && Math.abs(dy) < .15) {
				this.stepAcc += Math.hypot(dx, dz);
				const stride = clamp(.55 + .11 * this.playerSpeed, .6, 1.6);
				if (this.playerSpeed > .8 && this.stepAcc > stride) {
					this.stepAcc = 0;
					this.step(clamp(this.playerSpeed / 6, .4, 1), false);
				}
			}
		}
		this.prevPlayer = {
			x: pos.x,
			y: pos.y,
			z: pos.z
		};
	}
	updateEngine(dt, ctx, car, inCar) {
		const c = this.core;
		if (!(inCar && car)) {
			c.set(this.engBus.gain, 0, .25);
			c.set(this.tireIn.gain.gain, 0, .25);
			this.carPrev = null;
			this.carSpeed = 0;
			return;
		}
		let speed = Number.isFinite(car.speed) ? Math.abs(car.speed) : NaN;
		const q = posOf(car);
		if (!Number.isFinite(speed)) {
			if (q && this.carPrev && dt > 0) speed = Math.hypot(q.x - this.carPrev.x, q.z - this.carPrev.z) / dt;
			else speed = 0;
			if (speed > 120) speed = 0;
		}
		if (q) this.carPrev = {
			x: q.x,
			z: q.z
		};
		this.carSpeed += (speed - this.carSpeed) * Math.min(1, dt * 5);
		const v = this.carSpeed;
		const inp = ctx.input;
		let throttle = Number.isFinite(car.throttle) ? Math.abs(car.throttle) : inp?.down?.("KeyW") || inp?.down?.("ArrowUp") || inp?.down?.("KeyS") || inp?.down?.("ArrowDown") ? 1 : 0;
		throttle = clamp(throttle, 0, 1);
		const ratios = [
			0,
			3.4,
			2.2,
			1.6,
			1.25,
			1,
			.82
		];
		const wheelRpm = v / (2 * Math.PI * .34) * 60 * 3.6;
		let rpm = wheelRpm * ratios[this.gear];
		if (rpm > 6200 && this.gear < 6) this.gear++;
		else if (rpm < 2e3 && this.gear > 1) this.gear--;
		rpm = Math.max(850 + throttle * 600 * (v < 1 ? 1 : 0), wheelRpm * ratios[this.gear]);
		rpm = Math.min(rpm, 7200);
		this.rpm += (rpm - this.rpm) * Math.min(1, dt * 6);
		const rate = this.rpm / 2e3;
		if (this.engLow.src) c.set(this.engLow.src.playbackRate, rate, .04);
		if (this.engHigh.src) c.set(this.engHigh.src.playbackRate, rate, .04);
		const hi = smooth(2200, 5200, this.rpm) * (.35 + .65 * throttle);
		c.set(this.engLow.gain.gain, .9 * (1 - .6 * hi), .08);
		c.set(this.engHigh.gain.gain, .8 * hi, .08);
		c.set(this.engLP.frequency, 600 + 2600 * throttle + this.rpm * .25, .08);
		c.set(this.engBus.gain, .42 + .25 * throttle, .15);
		c.set(this.whine.frequency, 260 + v * 42, .05);
		c.set(this.whineG.gain, .02 * smooth(1, 30, v), .1);
		c.set(this.tireIn.gain.gain, .45 * smooth(.5, 35, v), .1);
	}
};
//#endregion
//#region src/systems/audio/index.js
var PREF_KEY = "nk.audio.v1";
var MUSIC_LEVEL = .2;
var S = {};
function loadPrefs() {
	try {
		return {
			volume: .8,
			muted: false,
			music: true,
			...JSON.parse(localStorage.getItem(PREF_KEY) || "{}")
		};
	} catch {
		return {
			volume: .8,
			muted: false,
			music: true
		};
	}
}
function savePrefs() {
	try {
		localStorage.setItem(PREF_KEY, JSON.stringify(S.prefs));
	} catch {}
}
function noopApi() {
	const f = () => {};
	return {
		setVolume: f,
		getVolume: () => 0,
		mute: f,
		unmute: f,
		toggleMute: f,
		setMusic: f,
		toggleMusic: f,
		isMuted: true,
		musicOn: false,
		started: false,
		context: null,
		play: f
	};
}
function applyLevels(fade = .15) {
	const c = S.core;
	if (!c?.ac) return;
	c.set(c.master.gain, S.prefs.volume, fade);
	c.set(c.out.gain, S.prefs.muted ? 0 : 1, .05);
	c.set(c.music.gain, S.prefs.music ? MUSIC_LEVEL : 0, 1.5);
}
function startGeneration() {
	const onMsg = (d) => {
		if (d.type === "buffer") S.core.addRaw(d.name, {
			channels: d.channels,
			sampleRate: d.sampleRate,
			loop: d.loop
		});
		else if (d.type === "error") console.warn("[audio] synth failed:", d.name, d.message);
		else if (d.type === "done") {
			S.genDone = true;
			S.worker?.terminate();
			S.worker = null;
		}
	};
	try {
		S.worker = new Worker(new URL(
			/* @vite-ignore */
			new URL("synth.worker-CTFINgrK.js", import.meta.url).href,
			"" + import.meta.url
		), { type: "module" });
		S.worker.onmessage = (e) => onMsg(e.data);
		S.worker.onerror = (e) => {
			e.preventDefault?.();
			console.warn("[audio] worker error, falling back to main thread", e.message);
			S.worker = null;
			mainThreadGeneration(onMsg);
		};
		S.worker.postMessage({});
	} catch (e) {
		mainThreadGeneration(onMsg);
	}
}
async function mainThreadGeneration(onMsg) {
	try {
		const { generate, ORDER } = await __vitePreload(async () => {
			const { generate, ORDER } = await import("./synth-BOLpKPwb.js");
			return {
				generate,
				ORDER
			};
		}, __vite__mapDeps([0,1]), import.meta.url);
		let i = 0;
		const next = () => {
			if (i >= ORDER.length) {
				onMsg({ type: "done" });
				return;
			}
			const name = ORDER[i++];
			try {
				onMsg({
					type: "buffer",
					name,
					...generate(name)
				});
			} catch (e) {
				onMsg({
					type: "error",
					name,
					message: String(e)
				});
			}
			(window.requestIdleCallback || setTimeout)(next, { timeout: 500 });
		};
		next();
	} catch (e) {
		console.warn("[audio] synthesis unavailable", e);
	}
}
function unlock() {
	try {
		const c = S.core;
		if (!c.ac) {
			const ac = c.start();
			if (!ac) return;
			c.master.gain.value = 0;
			S.scape = new Soundscape(c, S.ctx);
			applyLevels(.6);
			ac.addEventListener?.("statechange", () => {
				S.api.started = ac.state === "running";
			});
		}
		if (c.ac.state === "suspended" && !document.hidden) c.ac.resume().catch(() => {});
	} catch (e) {
		console.warn("[audio] start failed", e);
	}
}
var audio_default = {
	async init(ctx) {
		if (ctx.isShot) {
			ctx.api.audio = noopApi();
			return;
		}
		if (!(window.AudioContext || window.webkitAudioContext)) {
			ctx.api.audio = noopApi();
			return;
		}
		S.ctx = ctx;
		S.core = new AudioCore();
		S.prefs = loadPrefs();
		S._v = new ctx.THREE.Vector3();
		S._q = new ctx.THREE.Quaternion();
		S._f = new ctx.THREE.Vector3();
		S._u = new ctx.THREE.Vector3();
		const api = {
			setVolume(v) {
				S.prefs.volume = Math.max(0, Math.min(1, +v || 0));
				savePrefs();
				applyLevels();
			},
			getVolume() {
				return S.prefs.volume;
			},
			mute(on = true) {
				S.prefs.muted = !!on;
				api.isMuted = S.prefs.muted;
				savePrefs();
				applyLevels();
			},
			unmute() {
				api.mute(false);
			},
			toggleMute() {
				api.mute(!S.prefs.muted);
			},
			setMusic(on) {
				S.prefs.music = !!on;
				api.musicOn = S.prefs.music;
				savePrefs();
				applyLevels();
			},
			toggleMusic() {
				api.setMusic(!S.prefs.music);
			},
			isMuted: S.prefs.muted,
			musicOn: S.prefs.music,
			started: false,
			get context() {
				return S.core.ac;
			},
			play(name, { position, gain = 1 } = {}) {
				try {
					const c = S.core;
					if (!c.ac) return;
					let dest = c.exterior;
					if (position) {
						const p = c.panner(c.exterior, {
							hrtf: false,
							ref: 4
						});
						c.setPos(p, position.x, position.y, position.z);
						dest = p;
					}
					c.oneShot(name, dest, { gain });
				} catch {}
			},
			_debug: {
				get core() {
					return S.core;
				},
				get scape() {
					return S.scape;
				},
				unlock,
				record: (sec) => S.core.record(sec),
				get ready() {
					return S.genDone;
				}
			}
		};
		ctx.api.audio = api;
		S.api = api;
		startGeneration();
		const gesture = () => unlock();
		for (const ev of [
			"pointerdown",
			"keydown",
			"touchend",
			"mousedown"
		]) addEventListener(ev, gesture, {
			capture: true,
			passive: true
		});
		document.addEventListener("visibilitychange", () => {
			const ac = S.core.ac;
			if (!ac) return;
			if (document.hidden) ac.suspend().catch(() => {});
			else ac.resume().catch(() => {});
		});
	},
	update(dt, t, ctx) {
		if (!S.core?.ac || !S.scape) return;
		try {
			if (ctx.input?.justPressed?.("KeyM")) S.api.toggleMusic();
			S.scape.update(dt, ctx);
		} catch (e) {
			if (!S.warned) {
				S.warned = true;
				console.warn("[audio] update", e);
			}
		}
	},
	postUpdate(dt, t, ctx) {
		const c = S.core;
		if (!c?.ac || !S.scape) return;
		try {
			const cam = ctx.camera;
			cam.getWorldPosition(S._v);
			cam.getWorldQuaternion(S._q);
			S._f.set(0, 0, -1).applyQuaternion(S._q);
			S._u.set(0, 1, 0).applyQuaternion(S._q);
			const L = c.ac.listener;
			if (L.positionX) {
				L.positionX.value = S._v.x;
				L.positionY.value = S._v.y;
				L.positionZ.value = S._v.z;
				L.forwardX.value = S._f.x;
				L.forwardY.value = S._f.y;
				L.forwardZ.value = S._f.z;
				L.upX.value = S._u.x;
				L.upY.value = S._u.y;
				L.upZ.value = S._u.z;
			} else {
				L.setPosition(S._v.x, S._v.y, S._v.z);
				L.setOrientation(S._f.x, S._f.y, S._f.z, S._u.x, S._u.y, S._u.z);
			}
			S.scape.setListener(S._v);
		} catch (e) {
			if (!S.warnedL) {
				S.warnedL = true;
				console.warn("[audio] listener", e);
			}
		}
	}
};
//#endregion
export { audio_default as default };
