(function() {
	//#region src/systems/audio/dsp.js
	const SR = 48e3;
	function mulberry32(seed) {
		let a = seed >>> 0;
		return function() {
			a = a + 1831565813 | 0;
			let t = Math.imul(a ^ a >>> 15, 1 | a);
			t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
			return ((t ^ t >>> 14) >>> 0) / 4294967296;
		};
	}
	const rr = (rng, a, b) => a + (b - a) * rng();
	const rgauss = (rng) => (rng() + rng() + rng() - 1.5) / .5;
	const rpow = (rng, k) => Math.pow(rng(), k);
	const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
	var Biquad = class {
		constructor(type, freq, q = .7071, gainDb = 0, sr = SR) {
			this.z1 = 0;
			this.z2 = 0;
			this.set(type, freq, q, gainDb, sr);
		}
		set(type, freq, q = .7071, gainDb = 0, sr = SR) {
			const f = clamp(freq, 5, sr * .49);
			const w0 = 2 * Math.PI * f / sr;
			const cw = Math.cos(w0);
			const alpha = Math.sin(w0) / (2 * q);
			const A = Math.pow(10, gainDb / 40);
			let b0, b1, b2, a0, a1, a2;
			switch (type) {
				case "lowpass":
					b0 = (1 - cw) / 2;
					b1 = 1 - cw;
					b2 = b0;
					a0 = 1 + alpha;
					a1 = -2 * cw;
					a2 = 1 - alpha;
					break;
				case "highpass":
					b0 = (1 + cw) / 2;
					b1 = -(1 + cw);
					b2 = b0;
					a0 = 1 + alpha;
					a1 = -2 * cw;
					a2 = 1 - alpha;
					break;
				case "bandpass":
					b0 = alpha;
					b1 = 0;
					b2 = -alpha;
					a0 = 1 + alpha;
					a1 = -2 * cw;
					a2 = 1 - alpha;
					break;
				case "notch":
					b0 = 1;
					b1 = -2 * cw;
					b2 = 1;
					a0 = 1 + alpha;
					a1 = -2 * cw;
					a2 = 1 - alpha;
					break;
				case "peaking":
					b0 = 1 + alpha * A;
					b1 = -2 * cw;
					b2 = 1 - alpha * A;
					a0 = 1 + alpha / A;
					a1 = -2 * cw;
					a2 = 1 - alpha / A;
					break;
				case "lowshelf": {
					const s = 2 * Math.sqrt(A) * alpha;
					b0 = A * (A + 1 - (A - 1) * cw + s);
					b1 = 2 * A * (A - 1 - (A + 1) * cw);
					b2 = A * (A + 1 - (A - 1) * cw - s);
					a0 = A + 1 + (A - 1) * cw + s;
					a1 = -2 * (A - 1 + (A + 1) * cw);
					a2 = A + 1 + (A - 1) * cw - s;
					break;
				}
				case "highshelf": {
					const s = 2 * Math.sqrt(A) * alpha;
					b0 = A * (A + 1 + (A - 1) * cw + s);
					b1 = -2 * A * (A - 1 + (A + 1) * cw);
					b2 = A * (A + 1 + (A - 1) * cw - s);
					a0 = A + 1 - (A - 1) * cw + s;
					a1 = 2 * (A - 1 - (A + 1) * cw);
					a2 = A + 1 - (A - 1) * cw - s;
					break;
				}
				default: throw new Error("biquad type " + type);
			}
			this.b0 = b0 / a0;
			this.b1 = b1 / a0;
			this.b2 = b2 / a0;
			this.a1 = a1 / a0;
			this.a2 = a2 / a0;
			return this;
		}
		tick(x) {
			const y = this.b0 * x + this.z1;
			this.z1 = this.b1 * x - this.a1 * y + this.z2;
			this.z2 = this.b2 * x - this.a2 * y;
			return y;
		}
		run(buf) {
			const { b0, b1, b2, a1, a2 } = this;
			let z1 = this.z1, z2 = this.z2;
			for (let i = 0; i < buf.length; i++) {
				const x = buf[i];
				const y = b0 * x + z1;
				z1 = b1 * x - a1 * y + z2;
				z2 = b2 * x - a2 * y;
				buf[i] = y;
			}
			this.z1 = Math.abs(z1) < 1e-20 ? 0 : z1;
			this.z2 = Math.abs(z2) < 1e-20 ? 0 : z2;
			return buf;
		}
	};
	function chain(buf, specs, sr = SR) {
		for (const s of specs) new Biquad(s[0], s[1], s[2] ?? .7071, s[3] ?? 0, sr).run(buf);
		return buf;
	}
	function chainPeriodic(buf, specs, sr = SR) {
		for (const s of specs) {
			const f = new Biquad(s[0], s[1], s[2] ?? .7071, s[3] ?? 0, sr);
			const tmp = Float32Array.from(buf);
			f.run(tmp);
			f.run(buf);
		}
		return buf;
	}
	function white(n, rng) {
		const b = new Float32Array(n);
		for (let i = 0; i < n; i++) b[i] = rng() * 2 - 1;
		return b;
	}
	function pink(n, rng) {
		const b = new Float32Array(n);
		let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
		for (let i = 0; i < n; i++) {
			const w = rng() * 2 - 1;
			b0 = .99886 * b0 + w * .0555179;
			b1 = .99332 * b1 + w * .0750759;
			b2 = .969 * b2 + w * .153852;
			b3 = .8665 * b3 + w * .3104856;
			b4 = .55 * b4 + w * .5329522;
			b5 = -.7616 * b5 - w * .016898;
			b[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11;
			b6 = w * .115926;
		}
		return b;
	}
	function pinkLoop(n, rng) {
		const w = white(n, rng);
		const out = new Float32Array(n);
		let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
		for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
			const x = w[i];
			b0 = .99886 * b0 + x * .0555179;
			b1 = .99332 * b1 + x * .0750759;
			b2 = .969 * b2 + x * .153852;
			b3 = .8665 * b3 + x * .3104856;
			b4 = .55 * b4 + x * .5329522;
			b5 = -.7616 * b5 - x * .016898;
			if (pass) out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * .5362) * .11;
			b6 = x * .115926;
		}
		return out;
	}
	function smoothRandomLoop(n, rng, rate, sr = SR) {
		const pts = Math.max(2, Math.round(n / sr * rate));
		const P = new Float32Array(pts);
		for (let i = 0; i < pts; i++) P[i] = rng() * 2 - 1;
		const b = new Float32Array(n);
		for (let i = 0; i < n; i++) {
			const pos = i / n * pts;
			const k = Math.floor(pos), t = pos - k;
			const a = P[k % pts], c = P[(k + 1) % pts];
			b[i] = a + (c - a) * (1 - Math.cos(Math.PI * t)) / 2;
		}
		return b;
	}
	function periodic(b, fn) {
		const n = b.length;
		const d = new Float32Array(2 * n);
		d.set(b);
		d.set(b, n);
		return (fn(d) || d).slice(n);
	}
	function mix(dst, src, gain = 1, offset = 0) {
		const n = Math.min(src.length, dst.length - offset);
		for (let i = 0; i < n; i++) dst[i + offset] += src[i] * gain;
		return dst;
	}
	function mixWrap(dst, src, gain, offset) {
		const L = dst.length;
		let o = (offset % L + L) % L;
		for (let i = 0; i < src.length; i++) {
			dst[o] += src[i] * gain;
			if (++o >= L) o = 0;
		}
	}
	function scale(b, g) {
		for (let i = 0; i < b.length; i++) b[i] *= g;
		return b;
	}
	function rms(b) {
		let s = 0;
		for (let i = 0; i < b.length; i++) s += b[i] * b[i];
		return Math.sqrt(s / b.length);
	}
	function peak(b) {
		let p = 0;
		for (let i = 0; i < b.length; i++) {
			const a = Math.abs(b[i]);
			if (a > p) p = a;
		}
		return p;
	}
	function removeDC(b) {
		let m = 0;
		for (let i = 0; i < b.length; i++) m += b[i];
		m /= b.length;
		for (let i = 0; i < b.length; i++) b[i] -= m;
		return b;
	}
	function tanhSat(b, drive = 1) {
		const k = Math.tanh(drive);
		for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * drive) / k;
		return b;
	}
	function normalizeRms(chs, targetRms, peakCeil = .95) {
		let r = 0, p = 0;
		for (const c of chs) {
			r = Math.max(r, rms(c));
			p = Math.max(p, peak(c));
		}
		if (r < 1e-9) return chs;
		let g = targetRms / r;
		if (p * g > peakCeil) g = peakCeil / p;
		for (const c of chs) scale(c, g);
		return chs;
	}
	function normalizePeak(chs, target = .9) {
		let p = 0;
		for (const c of chs) p = Math.max(p, peak(c));
		if (p > 1e-9) for (const c of chs) scale(c, target / p);
		return chs;
	}
	function loopify(b, F) {
		const N = b.length - F;
		const out = b.slice(0, N);
		for (let i = 0; i < F; i++) {
			const t = i / F;
			out[i] = b[i] * Math.sin(t * Math.PI / 2) + b[N + i] * Math.cos(t * Math.PI / 2);
		}
		return out;
	}
	function foldTail(b, N) {
		const out = b.slice(0, N);
		for (let i = N; i < b.length; i++) out[(i - N) % N] += b[i];
		return out;
	}
	function fades(b, inSec, outSec, sr = SR) {
		const fi = Math.min(b.length, Math.round(inSec * sr)), fo = Math.min(b.length, Math.round(outSec * sr));
		for (let i = 0; i < fi; i++) b[i] *= .5 - .5 * Math.cos(Math.PI * i / fi);
		for (let i = 0; i < fo; i++) b[b.length - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / fo);
		return b;
	}
	function noiseClick(rng, durSec, tauSec, sr = SR) {
		const n = Math.max(2, Math.round(durSec * sr));
		const b = new Float32Array(n);
		const k = 1 / (tauSec * sr);
		for (let i = 0; i < n; i++) b[i] = (rng() * 2 - 1) * Math.exp(-i * k);
		return b;
	}
	function bubble(f0, tauSec, rise, sr = SR, phase = 0) {
		const dur = tauSec * 6;
		const n = Math.max(2, Math.round(dur * sr));
		const b = new Float32Array(n);
		let ph = phase;
		const att = Math.max(1, Math.round(6e-4 * sr));
		for (let i = 0; i < n; i++) {
			const t = i / sr;
			const f = f0 * (1 + rise * t / tauSec);
			ph += 2 * Math.PI * f / sr;
			const env = Math.exp(-t / tauSec) * (i < att ? i / att : 1);
			b[i] = Math.sin(ph) * env;
		}
		return b;
	}
	function ping(f, tauSec, sr = SR, durMul = 6) {
		const n = Math.max(2, Math.round(tauSec * durMul * sr));
		const b = new Float32Array(n);
		const w = 2 * Math.PI * f / sr;
		const att = Math.max(1, Math.round(4e-4 * sr));
		for (let i = 0; i < n; i++) b[i] = Math.sin(w * i) * Math.exp(-i / (tauSec * sr)) * (i < att ? i / att : 1);
		return b;
	}
	function modalBank(exc, modes, sr = SR) {
		const out = new Float32Array(exc.length);
		for (const [f, decay, g] of modes) {
			const r = Math.exp(-1 / (decay * sr));
			const w = 2 * Math.PI * f / sr;
			const a1 = -2 * r * Math.cos(w), a2 = r * r;
			const norm = (1 - r) * g * 2;
			let y1 = 0, y2 = 0;
			for (let i = 0; i < exc.length; i++) {
				const y = exc[i] * norm - a1 * y1 - a2 * y2;
				y2 = y1;
				y1 = y;
				out[i] += y;
			}
		}
		return out;
	}
	function panGains(p) {
		const a = (clamp(p, -1, 1) + 1) * Math.PI / 4;
		return [Math.cos(a), Math.sin(a)];
	}
	function addSaw(dst, freq, amp, startIdx, len, phase0 = 0, sr = SR) {
		let ph = phase0;
		const end = Math.min(dst.length, startIdx + len);
		const dt = freq / sr;
		for (let i = Math.max(0, startIdx); i < end; i++) {
			let v = 2 * ph - 1;
			if (ph < dt) {
				const t = ph / dt;
				v -= t + t - t * t - 1;
			} else if (ph > 1 - dt) {
				const t = (ph - 1) / dt;
				v -= t * t + t + t + 1;
			}
			dst[i] += v * amp;
			ph += dt;
			if (ph >= 1) ph -= 1;
		}
		return ph;
	}
	//#endregion
	//#region src/systems/audio/synth.js
	const LOOP_RMS = .12;
	const N = (sec) => Math.round(sec * SR);
	function impulse(dst, pos, amp, rng) {
		const L = dst.length;
		for (let k = 0; k < 3; k++) dst[(pos + k) % L] += amp * (k === 0 ? 1 : (rng() * 2 - 1) * .5);
	}
	function filt(b, specs) {
		return chain(b, specs);
	}
	function reverbIR() {
		const rng = mulberry32(101);
		const n = N(3.2);
		const chs = [];
		for (let ch = 0; ch < 2; ch++) {
			const lo = filt(white(n, rng), [[
				"lowpass",
				450,
				.6
			]]);
			const mid = filt(white(n, rng), [[
				"highpass",
				450,
				.6
			], [
				"lowpass",
				3500,
				.6
			]]);
			const hi = filt(white(n, rng), [[
				"highpass",
				3500,
				.6
			]]);
			const out = new Float32Array(n);
			const pre = N(.012), ramp = N(.06);
			for (let i = pre; i < n; i++) {
				const t = (i - pre) / SR;
				const e = (T) => Math.exp(-6.91 * t / T);
				const r = Math.min(1, (i - pre) / ramp);
				out[i] = (lo[i] * e(2.4) * 1.2 + mid[i] * e(1.7) * .9 + hi[i] * e(.7) * .55) * r * r;
			}
			for (let k = 0; k < 18; k++) {
				const t = .006 + rng() * .11;
				const a = (.5 + rng() * .5) * Math.exp(-t / .08) * 1.6;
				mix(out, filt(noiseClick(rng, .004, 8e-4), [[
					"lowpass",
					5e3 - t * 2e4,
					.7
				]]), a * (rng() < .5 ? -1 : 1), N(t));
			}
			for (let k = 1; k < 9; k++) {
				const t = .064 * k + (ch ? .003 : 0) + rgauss(rng) * .0015;
				mix(out, filt(noiseClick(rng, .006, .001), [[
					"bandpass",
					1400,
					.8
				]]), .5 * Math.pow(.62, k), N(t));
			}
			fades(out, 0, .3);
			chs.push(out);
		}
		normalizePeak(chs, .9);
		return {
			channels: chs,
			loop: false
		};
	}
	function rainFar() {
		const rng = mulberry32(201);
		const n = N(14);
		const gust = smoothRandomLoop(n, rng, .35);
		const chs = [];
		for (let ch = 0; ch < 2; ch++) {
			const base = pinkLoop(n, rng);
			chainPeriodic(base, [
				[
					"highpass",
					70,
					.7
				],
				[
					"peaking",
					350,
					.9,
					1.5
				],
				[
					"peaking",
					3200,
					.7,
					3.5
				],
				[
					"highshelf",
					7e3,
					.7,
					-5
				],
				[
					"lowpass",
					11e3,
					.7
				]
			]);
			const crack = new Float32Array(n);
			const count = Math.round(n / SR * 2600);
			for (let k = 0; k < count; k++) {
				const p = rng() * n | 0;
				crack[p] += (rng() < .5 ? -1 : 1) * rpow(rng, 3);
			}
			const crk = chainPeriodic(crack, [
				[
					"highpass",
					1200,
					.7
				],
				[
					"peaking",
					4200,
					.9,
					3
				],
				[
					"lowpass",
					9e3,
					.7
				]
			]);
			const local = smoothRandomLoop(n, rng, 1.3);
			const out = new Float32Array(n);
			for (let i = 0; i < n; i++) {
				const g = 1 + .2 * gust[i] + .07 * local[i];
				out[i] = (base[i] + crk[i] * 2.2) * g;
			}
			chs.push(out);
		}
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function rainNear() {
		const rng = mulberry32(202);
		const n = N(11.3);
		const chs = [];
		for (let ch = 0; ch < 2; ch++) {
			const out = new Float32Array(n);
			const count = Math.round(n / SR * 700);
			for (let k = 0; k < count; k++) {
				const a = rpow(rng, 2.6);
				mixWrap(out, noiseClick(rng, .004, rr(rng, 25e-5, .0011)), a, rng() * n | 0);
			}
			const bed = pinkLoop(n, rng);
			chainPeriodic(bed, [[
				"highpass",
				1500,
				.7
			]]);
			mix(out, bed, .35);
			const shaped = chainPeriodic(out, [
				[
					"highpass",
					500,
					.6
				],
				[
					"peaking",
					3e3,
					.7,
					3
				],
				[
					"highshelf",
					6500,
					.7,
					-6
				],
				[
					"lowpass",
					12e3,
					.7
				]
			]);
			chs.push(shaped);
		}
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function droplets() {
		const rng = mulberry32(203);
		const n = N(9.7);
		const L = new Float32Array(n), R = new Float32Array(n);
		const count = Math.round(n / SR * 26);
		for (let k = 0; k < count; k++) {
			const pos = rng() * n | 0;
			const a = .25 + .75 * rpow(rng, 2);
			const [gl, gr] = panGains(rr(rng, -1, 1));
			const ev = new Float32Array(N(.12));
			mix(ev, filt(noiseClick(rng, .005, rr(rng, 4e-4, .0016)), [[
				"bandpass",
				rr(rng, 1800, 6e3),
				.9
			]]), 1);
			const kind = rng();
			if (kind < .45) mix(ev, bubble(rr(rng, 1300, 4200), rr(rng, .003, .011), rr(rng, .05, .3)), .45, N(.001));
			else if (kind < .52) {
				mix(ev, bubble(rr(rng, 500, 1100), rr(rng, .012, .025), .3), .6, N(.002));
				mix(ev, filt(noiseClick(rng, .05, .012), [[
					"bandpass",
					1500,
					.7
				]]), .5);
			}
			mixWrap(L, ev, a * gl, pos);
			mixWrap(R, ev, a * gr, pos);
		}
		const chs = [L, R].map((c) => chainPeriodic(c, [[
			"highpass",
			200,
			.7
		], [
			"highshelf",
			8e3,
			.7,
			-3
		]]));
		normalizeRms(chs, LOOP_RMS * .8);
		return {
			channels: chs,
			loop: true
		};
	}
	function metalPatter() {
		const rng = mulberry32(204);
		const n = N(8.9);
		const L = new Float32Array(n), R = new Float32Array(n);
		const sheet = (fmin, fmax, count, dmin, dmax) => Array.from({ length: count }, () => {
			const f = fmin * Math.pow(fmax / fmin, rng());
			return [
				f,
				rr(rng, dmin, dmax),
				Math.pow(fmin / f, .35) * rr(rng, .5, 1)
			];
		});
		const panels = [
			{
				pan: -.55,
				rate: 34,
				modes: sheet(700, 7500, 16, .006, .022)
			},
			{
				pan: .45,
				rate: 28,
				modes: sheet(550, 6500, 16, .007, .025)
			},
			{
				pan: 0,
				rate: 45,
				modes: sheet(260, 3200, 12, .008, .03)
			}
		];
		for (const p of panels) {
			const exc = new Float32Array(n);
			const count = Math.round(n / SR * p.rate);
			for (let k = 0; k < count; k++) impulse(exc, rng() * n | 0, .2 + .8 * rpow(rng, 2), rng);
			const ring = periodic(exc, (d) => modalBank(d, p.modes));
			const tick = chainPeriodic(Float32Array.from(exc), [[
				"highpass",
				3e3,
				.7
			]]);
			const [gl, gr] = panGains(p.pan);
			for (let i = 0; i < n; i++) {
				const v = ring[i] * .9 + tick[i] * .4;
				L[i] += v * gl;
				R[i] += v * gr;
			}
		}
		const drips = Math.round(n / SR * 3.2);
		for (let k = 0; k < drips; k++) {
			const pos = rng() * n | 0;
			const ev = new Float32Array(N(.12));
			mix(ev, bubble(rr(rng, 600, 1400), rr(rng, .008, .02), .25), .5);
			mix(ev, filt(noiseClick(rng, .03, .005), [[
				"bandpass",
				rr(rng, 900, 2e3),
				.8
			]]), .8);
			const [gl, gr] = panGains(rr(rng, -.7, .7));
			const a = rr(rng, .4, 1);
			mixWrap(L, ev, a * gl, pos);
			mixWrap(R, ev, a * gr, pos);
		}
		const chs = [L, R].map((c) => chainPeriodic(c, [[
			"highpass",
			150,
			.7
		], [
			"lowpass",
			1e4,
			.7
		]]));
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function carRoof() {
		const rng = mulberry32(205);
		const n = N(7.9);
		const roofModes = [
			[
				95,
				.05,
				1
			],
			[
				148,
				.045,
				.9
			],
			[
				213,
				.04,
				.8
			],
			[
				307,
				.035,
				.6
			],
			[
				452,
				.03,
				.45
			],
			[
				690,
				.02,
				.3
			],
			[
				1150,
				.012,
				.2
			]
		];
		const glassModes = [
			[
				1850,
				.012,
				1
			],
			[
				2650,
				.01,
				.7
			],
			[
				3900,
				.008,
				.5
			],
			[
				5200,
				.006,
				.3
			]
		];
		const chs = [];
		const wash = chainPeriodic(white(n, rng), [[
			"lowpass",
			260,
			.7
		], [
			"lowpass",
			260,
			.7
		]]);
		for (let ch = 0; ch < 2; ch++) {
			const exc = new Float32Array(n);
			for (let k = 0, c = Math.round(n / SR * 170); k < c; k++) impulse(exc, rng() * n | 0, .15 + .85 * rpow(rng, 2.5), rng);
			const roof = periodic(exc, (d) => modalBank(d, roofModes));
			const tick = chainPeriodic(Float32Array.from(exc), [[
				"bandpass",
				2400,
				.8
			]]);
			const gexc = new Float32Array(n);
			for (let k = 0, c = Math.round(n / SR * 45); k < c; k++) impulse(gexc, rng() * n | 0, rpow(rng, 2), rng);
			const glass = periodic(gexc, (d) => modalBank(d, glassModes));
			const out = new Float32Array(n);
			for (let i = 0; i < n; i++) out[i] = roof[i] * 1 + tick[i] * .5 + glass[i] * .6 + wash[i] * 1.2;
			chs.push(chainPeriodic(out, [
				[
					"highpass",
					45,
					.7
				],
				[
					"peaking",
					1200,
					.8,
					4
				],
				[
					"lowpass",
					6e3,
					.7
				]
			]));
		}
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function gutter() {
		const rng = mulberry32(206);
		const n = N(6.1);
		const out = new Float32Array(n);
		const count = Math.round(n / SR * 75);
		for (let k = 0; k < count; k++) mixWrap(out, bubble(350 * Math.exp(rng() * 1.5), rr(rng, .004, .018), rr(rng, .1, .6), SR, rng() * 6), .2 + .8 * rpow(rng, 1.5), rng() * n | 0);
		const flow = chainPeriodic(pinkLoop(n, rng), [[
			"bandpass",
			700,
			.7
		]]);
		const mod = smoothRandomLoop(n, rng, 6);
		for (let i = 0; i < n; i++) out[i] += flow[i] * (.6 + .4 * mod[i]) * .9;
		for (let k = 0, c = Math.round(n / SR * 4); k < c; k++) mixWrap(out, filt(noiseClick(rng, .03, .006), [[
			"bandpass",
			2500,
			.8
		]]), rr(rng, .2, .6), rng() * n | 0);
		const chs = [chainPeriodic(out, [
			[
				"highpass",
				120,
				.7
			],
			[
				"peaking",
				260,
				4,
				4
			],
			[
				"lowpass",
				7e3,
				.7
			]
		])];
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function trafficBed() {
		const rng = mulberry32(301);
		const n = N(23);
		const shared = chainPeriodic(white(n, rng), [
			[
				"lowpass",
				150,
				.7
			],
			[
				"lowpass",
				150,
				.7
			],
			[
				"highpass",
				22,
				.7
			]
		]);
		const L = new Float32Array(n), R = new Float32Array(n);
		for (let ch = 0; ch < 2; ch++) {
			const own = chainPeriodic(white(n, rng), [
				[
					"lowpass",
					180,
					.7
				],
				[
					"lowpass",
					180,
					.7
				],
				[
					"highpass",
					22,
					.7
				]
			]);
			const dst = ch ? R : L;
			for (let i = 0; i < n; i++) dst[i] = shared[i] * .75 + own[i] * .4;
		}
		scale(L, 6);
		scale(R, 6);
		const passbys = 15;
		for (let k = 0; k < passbys; k++) {
			const w = rr(rng, 1.2, 3.5);
			const len = N(w * 5);
			const tc = len / 2;
			const dir = rng() < .5 ? -1 : 1;
			const amp = .15 + .85 * rpow(rng, 2);
			const hiss = filt(pink(len, rng), [[
				"bandpass",
				rr(rng, 1300, 2500),
				.55
			], [
				"lowpass",
				6e3,
				.7
			]]);
			const eng = new Float32Array(len);
			const f0 = rr(rng, 35, 75);
			let ph = 0;
			for (let i = 0; i < len; i++) {
				const x = (i - tc) / (w * SR);
				const f = f0 * (1 - .04 * Math.tanh(x * 1.5));
				ph += f / SR;
				if (ph >= 1) ph -= 1;
				eng[i] = 2 * ph - 1;
			}
			filt(eng, [[
				"lowpass",
				220,
				.7
			], [
				"lowpass",
				220,
				.7
			]]);
			const start = rng() * n | 0;
			for (let i = 0; i < len; i++) {
				const x = (i - tc) / (w * SR);
				const env = Math.exp(-x * x * 1.6);
				const [gl, gr] = panGains(dir * Math.tanh(x * 1.4) * .85);
				const v = (hiss[i] * 1.6 + eng[i] * .5) * env * amp;
				const o = (start + i) % n;
				L[o] += v * gl;
				R[o] += v * gr;
			}
		}
		const chs = [L, R].map((c) => chainPeriodic(c, [
			[
				"highshelf",
				2500,
				.7,
				-6
			],
			[
				"lowpass",
				7e3,
				.7
			],
			[
				"highpass",
				20,
				.7
			]
		]));
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function sirenTone(sec, fc, seed) {
		mulberry32(seed);
		const n = N(sec);
		const f = new Float32Array(n);
		let cyc = 0;
		for (let i = 0; i < n; i++) {
			f[i] = fc(i / SR);
			cyc += f[i] / SR;
		}
		const s = Math.round(cyc) / cyc;
		const out = new Float32Array(n);
		let ph = 0;
		for (let i = 0; i < n; i++) {
			ph += f[i] * s / SR;
			if (ph >= 1) ph -= 1;
			const w = 2 * Math.PI * ph;
			let v = 0;
			for (let k = 1; k <= 9; k++) v += Math.sin(w * k) * (k % 2 ? 1 / k : .35 / k);
			out[i] = v;
		}
		const shaped = chainPeriodic(out, [
			[
				"highpass",
				380,
				.7
			],
			[
				"bandpass",
				1300,
				.45
			],
			[
				"peaking",
				2600,
				1.2,
				4
			]
		]);
		tanhSat(shaped, 2.2);
		const chs = [chainPeriodic(shaped, [[
			"highpass",
			200,
			.7
		], [
			"lowpass",
			6500,
			.7
		]])];
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	const sirenWail = () => sirenTone(6, (t) => {
		const p = t % 3 / 3;
		const x = p < .35 ? Math.sin(p / .35 * Math.PI / 2) : Math.cos((p - .35) / .65 * Math.PI / 2);
		return 640 + 520 * x * x;
	}, 311);
	const sirenHiLo = () => sirenTone(2.6, (t) => {
		const p = t % 1.3 / 1.3;
		return 770 + 190 * (.5 + .5 * Math.tanh(Math.sin(p * 2 * Math.PI) * 30));
	}, 312);
	function horn(seed, double) {
		const rng = mulberry32(seed);
		const n = N(double ? 1 : .75);
		const out = new Float32Array(n);
		const f1 = rr(rng, 395, 430), f2 = f1 * rr(rng, 1.18, 1.26);
		const segs = double ? [[0, .18], [.3, .6]] : [[0, rr(rng, .35, .6)]];
		let p1 = 0, p2 = 0;
		for (let i = 0; i < n; i++) {
			const t = i / SR;
			let env = 0;
			for (const [a, b] of segs) if (t >= a && t < b + .05) env = Math.max(env, Math.min(1, (t - a) / .012) * (t > b ? Math.max(0, 1 - (t - b) / .05) : 1));
			p1 += f1 / SR;
			p2 += f2 / SR;
			p1 %= 1;
			p2 %= 1;
			const sq = (p) => Math.tanh(Math.sin(2 * Math.PI * p) * 4);
			out[i] = (sq(p1) + sq(p2) * .8) * env;
		}
		filt(out, [
			[
				"highpass",
				300,
				.7
			],
			[
				"bandpass",
				900,
				.6
			],
			[
				"peaking",
				2400,
				1.5,
				5
			],
			[
				"lowpass",
				5e3,
				.7
			]
		]);
		const chs = [out];
		normalizePeak(chs, .9);
		return {
			channels: chs,
			loop: false
		};
	}
	function trainRumble() {
		const rng = mulberry32(321);
		const n = N(10);
		const out = new Float32Array(n);
		const rumble = chainPeriodic(white(n, rng), [
			[
				"lowpass",
				140,
				.7
			],
			[
				"lowpass",
				140,
				.7
			],
			[
				"highpass",
				25,
				.7
			]
		]);
		const boom = chainPeriodic(white(n, rng), [[
			"bandpass",
			68,
			4
		]]);
		const roar = chainPeriodic(pinkLoop(n, rng), [[
			"bandpass",
			650,
			.6
		]]);
		const mod = smoothRandomLoop(n, rng, 1);
		let wph = 0;
		for (let i = 0; i < n; i++) {
			const t = i / SR;
			wph += 820 / SR;
			wph %= 1;
			const whine = Math.sin(2 * Math.PI * wph) + .3 * Math.sin(4 * Math.PI * wph) + .12 * Math.sin(6 * Math.PI * wph);
			out[i] = rumble[i] * 9 * (1 + .2 * mod[i]) + boom[i] * 10 + roar[i] * .55 + whine * .012 * (1 + .3 * Math.sin(2 * Math.PI * .2 * t));
		}
		const period = 1.25;
		for (let t0 = 0; t0 < 10 - 1e-6; t0 += period) for (const off of [
			0,
			.115,
			.82,
			.935
		]) {
			const ev = new Float32Array(N(.2));
			mix(ev, ping(rr(rng, 58, 82), .05), 1);
			mix(ev, filt(noiseClick(rng, .02, .003), [[
				"bandpass",
				rr(rng, 1500, 2400),
				.8
			]]), .45);
			mixWrap(out, ev, rr(rng, .25, .4), N(t0 + off + rgauss(rng) * .004));
		}
		const chs = [chainPeriodic(out, [[
			"highpass",
			22,
			.7
		], [
			"lowpass",
			6e3,
			.7
		]])];
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	const VOWELS = [
		[
			730,
			1090,
			2440
		],
		[
			270,
			2290,
			3010
		],
		[
			300,
			870,
			2240
		],
		[
			530,
			1840,
			2480
		],
		[
			570,
			840,
			2410
		],
		[
			440,
			1020,
			2240
		],
		[
			660,
			1720,
			2410
		],
		[
			490,
			1350,
			1690
		],
		[
			400,
			1900,
			2600
		]
	];
	function voice(rng, n, f0, opts = {}) {
		const BLK = 128;
		const nb = Math.ceil(n / BLK) + 1;
		const env = new Float32Array(n), pitch = new Float32Array(n);
		const F1 = new Float32Array(nb).fill(500), F2 = new Float32Array(nb).fill(1500), F3 = new Float32Array(nb).fill(2500);
		const out = new Float32Array(n);
		const talk = opts.talk ?? .6;
		let i = rng() * SR * 1.2 | 0;
		while (i < n) {
			const uttStart = i;
			const uttLen = rr(rng, .7, 3.2) * SR | 0;
			const uttEnd = Math.min(n, i + uttLen);
			const d0 = rr(rng, 1.05, 1.3), d1 = rr(rng, .82, .95);
			const excite = rng() < .12 ? 1.35 : 1;
			while (i < uttEnd) {
				const sl = rr(rng, .09, .26) * SR | 0;
				const stress = .35 + .65 * Math.pow(rng(), .7);
				const v = VOWELS[rng() * VOWELS.length | 0];
				const j1 = 1 + rgauss(rng) * .06, j2 = 1 + rgauss(rng) * .06;
				const pr = rr(rng, -.1, .14) * excite;
				for (let b = i / BLK | 0; b < Math.min(nb, ((i + sl) / BLK | 0) + 1); b++) {
					F1[b] = v[0] * j1 * (opts.fShift || 1);
					F2[b] = v[1] * j2 * (opts.fShift || 1);
					F3[b] = v[2] * (opts.fShift || 1);
				}
				for (let j = i; j < Math.min(i + sl, n); j++) {
					const t = (j - i) / sl;
					env[j] = Math.pow(Math.sin(Math.PI * t), .6) * stress;
					const up = (j - uttStart) / uttLen;
					pitch[j] = f0 * excite * (d0 + (d1 - d0) * up) * (1 + pr * t);
				}
				if (rng() < .45 && i < n) mix(out, filt(noiseClick(rng, rr(rng, .03, .07), rr(rng, .01, .025)), [[
					"highpass",
					rr(rng, 2500, 4500),
					.7
				]]), .12 * stress, i);
				i += sl + (rng() < .2 ? rr(rng, .02, .09) * SR | 0 : 0);
			}
			i = uttEnd + (rr(rng, .25, 2.2) / Math.max(.2, talk) * .6 * SR | 0);
		}
		for (const F of [
			F1,
			F2,
			F3
		]) {
			let y = F[0];
			for (let b = 0; b < nb; b++) {
				y += (F[b] - y) * .25;
				F[b] = y;
			}
		}
		const src = new Float32Array(n);
		let ph = 0, lp = 0;
		const a = Math.exp(-2 * Math.PI * 1400 / SR);
		for (let j = 0; j < n; j++) {
			if (env[j] <= 0) {
				lp *= a;
				src[j] = lp;
				continue;
			}
			const f = pitch[j] * (1 + (rng() - .5) * .02);
			ph += f / SR;
			if (ph >= 1) ph -= 1;
			const x = (2 * ph - 1) * .85 + (rng() * 2 - 1) * .12;
			lp = a * lp + (1 - a) * x;
			src[j] = lp * env[j] * 3;
		}
		const b1 = new Biquad("bandpass", 500, 6), b2 = new Biquad("bandpass", 1500, 12), b3 = new Biquad("bandpass", 2500, 16);
		for (let b = 0; b * BLK < n; b++) {
			b1.set("bandpass", F1[b], F1[b] / 90);
			b2.set("bandpass", F2[b], F2[b] / 110);
			b3.set("bandpass", F3[b], F3[b] / 160);
			const e = Math.min(n, (b + 1) * BLK);
			for (let j = b * BLK; j < e; j++) {
				const x = src[j];
				out[j] += b1.tick(x) * 1 + b2.tick(x) * .55 + b3.tick(x) * .28;
			}
		}
		return out;
	}
	function babble(seed, sec, voices, { near = false } = {}) {
		const rng = mulberry32(seed);
		const F = 1;
		const n = N(sec + F);
		const L = new Float32Array(n), R = new Float32Array(n);
		for (let v = 0; v < voices; v++) {
			const female = rng() < .5;
			const vo = voice(rng, n, female ? rr(rng, 175, 250) : rr(rng, 92, 140), {
				fShift: female ? 1.12 : 1,
				talk: rr(rng, .4, .8)
			});
			const dist = near ? rr(rng, .5, 1) : rr(rng, .15, 1);
			filt(vo, [[
				"lowpass",
				near ? 6e3 : 1800 + 3e3 * dist,
				.7
			]]);
			const [gl, gr] = panGains(rr(rng, -.9, .9));
			for (let i = 0; i < n; i++) {
				L[i] += vo[i] * dist * gl;
				R[i] += vo[i] * dist * gr;
			}
		}
		return {
			L,
			R,
			n,
			F,
			rng
		};
	}
	function crowdBabble() {
		const { L, R, F } = babble(331, 17, 16);
		const chs = [L, R].map((c) => loopify(filt(c, [[
			"highpass",
			160,
			.7
		], [
			"lowpass",
			4500,
			.7
		]]), N(F)));
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function ramenShop() {
		const { L, R, n, F, rng } = babble(341, 13, 5, { near: true });
		scale(L, .8);
		scale(R, .8);
		const ev = (buf, gain, pan, pos) => {
			const [gl, gr] = panGains(pan);
			mix(L, buf, gain * gl, pos);
			mix(R, buf, gain * gr, pos);
		};
		for (let k = 0, c = Math.round(n / SR * .9); k < c; k++) {
			const f = rr(rng, 1700, 2600);
			const exc = new Float32Array(N(.6));
			impulse(exc, 0, 1, rng);
			const bowl = modalBank(exc, [
				[
					f,
					.22,
					1
				],
				[
					f * 2.71,
					.13,
					.6
				],
				[
					f * 4.93,
					.08,
					.4
				],
				[
					f * 7.3,
					.05,
					.25
				]
			]);
			ev(bowl, rr(rng, .25, .7), rr(rng, -.6, .6), rng() * (n - bowl.length) | 0);
		}
		for (let k = 0, c = Math.round(n / SR * 1.5); k < c; k++) ev(ping(rr(rng, 2200, 3800), .004), rr(rng, .1, .25), rr(rng, -.6, .6), rng() * (n - 2e3) | 0);
		const sz = new Float32Array(n);
		for (let k = 0, c = Math.round(n / SR * 500); k < c; k++) sz[rng() * n | 0] += (rng() < .5 ? -1 : 1) * rpow(rng, 3);
		filt(sz, [
			[
				"highpass",
				2500,
				.7
			],
			[
				"peaking",
				6e3,
				1,
				4
			],
			[
				"lowpass",
				1e4,
				.7
			]
		]);
		const szm = smoothRandomLoop(n, rng, .5);
		for (let i = 0; i < n; i++) {
			const v = sz[i] * (.7 + .3 * szm[i]) * .5;
			L[i] += v * .8;
			R[i] += v * .5;
		}
		for (let k = 0, c = Math.round(n / SR * 14); k < c; k++) {
			const b = filt(bubble(rr(rng, 150, 420), rr(rng, .01, .03), .2), [[
				"lowpass",
				1500,
				.7
			]]);
			ev(b, rr(rng, .1, .3), .35, rng() * (n - b.length) | 0);
		}
		const chs = [L, R].map((c) => loopify(filt(c, [[
			"highpass",
			120,
			.7
		], [
			"lowpass",
			7e3,
			.7
		]]), N(F)));
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function neonHum(seed, bright) {
		const rng = mulberry32(seed);
		const n = N(2);
		const out = new Float32Array(n);
		const base = bright ? 100 : 50;
		const K = bright ? 34 : 14;
		for (let k = 1; k <= K; k++) {
			const f = base * k;
			let a = 1 / Math.pow(k, bright ? 1 : 1.5) * (.5 + rng());
			if (!bright && (k === 2 || k === 4)) a *= 2.5;
			const ph = rng() * 2 * Math.PI;
			const w = 2 * Math.PI * f / SR;
			for (let i = 0; i < n; i++) out[i] += Math.sin(w * i + ph) * a;
		}
		if (bright) {
			const fz = chainPeriodic(white(n, rng), [[
				"highpass",
				2500,
				.7
			], [
				"lowpass",
				9e3,
				.7
			]]);
			for (let i = 0; i < n; i++) out[i] += fz[i] * Math.pow(Math.abs(Math.sin(2 * Math.PI * 50 * i / SR)), 6) * 1.2;
		}
		const chs = [chainPeriodic(out, [[
			"highpass",
			45,
			.7
		], [
			"lowpass",
			bright ? 7e3 : 1200,
			.7
		]])];
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function neonZap() {
		const rng = mulberry32(352);
		const n = N(.45);
		const out = new Float32Array(n);
		const clicks = 8 + (rng() * 12 | 0);
		for (let k = 0; k < clicks; k++) mix(out, noiseClick(rng, .006, rr(rng, 3e-4, .0015)), rr(rng, .3, 1), rng() * N(.28) | 0);
		for (let i = 0; i < N(.3); i++) {
			const gate = Math.sin(i / 48e3 * 2 * Math.PI * 7) > -.2 ? 1 : 0;
			let v = 0;
			for (let k = 1; k < 12; k++) v += Math.sin(2 * Math.PI * 100 * k * i / SR) / k;
			out[i] += v * .15 * gate * Math.exp(-i / N(.15));
		}
		filt(out, [[
			"highpass",
			300,
			.7
		], [
			"lowpass",
			9e3,
			.7
		]]);
		fades(out, .001, .05);
		const chs = [out];
		normalizePeak(chs, .9);
		return {
			channels: chs,
			loop: false
		};
	}
	function vending() {
		const rng = mulberry32(361);
		const n = N(4);
		const out = new Float32Array(n);
		for (const [f, a] of [
			[50, .35],
			[100, 1],
			[150, .45],
			[200, .5],
			[300, .22],
			[400, .12],
			[600, .05],
			[137, .18],
			[274, .06],
			[7200, .006]
		]) {
			const ph = rng() * 6.28, w = 2 * Math.PI * f / SR;
			for (let i = 0; i < n; i++) out[i] += Math.sin(w * i + ph) * a;
		}
		mix(out, chainPeriodic(pinkLoop(n, rng), [[
			"bandpass",
			520,
			.8
		]]), .9);
		const chs = [chainPeriodic(out, [[
			"highpass",
			40,
			.7
		], [
			"lowpass",
			8e3,
			.7
		]])];
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function wind() {
		const rng = mulberry32(371);
		const n = N(15);
		const chs = [];
		const gust = smoothRandomLoop(n, rng, .4);
		for (let ch = 0; ch < 2; ch++) {
			const base = chainPeriodic(pinkLoop(n, rng), [[
				"lowpass",
				600,
				.7
			], [
				"highpass",
				40,
				.7
			]]);
			const w = white(n, rng);
			const fm = smoothRandomLoop(n, rng, .25);
			const bq = new Biquad("bandpass", 700, 18);
			const wh = new Float32Array(n);
			for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
				if ((i & 127) === 0) bq.set("bandpass", 700 + 250 * fm[i], 18);
				const y = bq.tick(w[i]);
				if (pass) wh[i] = y;
			}
			const out = new Float32Array(n);
			for (let i = 0; i < n; i++) {
				const g = .55 + .45 * gust[i];
				out[i] = base[i] * g * 2 + wh[i] * g * g * .25;
			}
			chs.push(out);
		}
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function thunder(seed, { near, dur }) {
		const rng = mulberry32(seed);
		const n = N(dur);
		const L = new Float32Array(n), R = new Float32Array(n);
		const grains = near ? 95 : 70;
		const rolls = [];
		let tc = near ? .03 : rr(rng, .3, .7);
		while (tc < dur - 3) {
			rolls.push({
				t: tc,
				w: rr(rng, .15, .55),
				a: Math.exp(-tc / (dur * .35)) * rr(rng, .3, 1) * (rolls.length === 0 ? 1.4 : 1)
			});
			tc += rr(rng, .7, 2.2);
		}
		const wsum = rolls.reduce((s, r) => s + r.a, 0);
		for (let g = 0; g < grains; g++) {
			let pick = rng() * wsum, roll = rolls[0];
			for (const r of rolls) {
				pick -= r.a;
				if (pick <= 0) {
					roll = r;
					break;
				}
			}
			let t = roll.t + Math.abs(rgauss(rng)) * roll.w;
			t = Math.min(t, dur - 2);
			const gd = rr(rng, .4, 2);
			const len = N(gd);
			const cutoff = rr(rng, 60, 320) * (near ? 1 + 1.6 * Math.exp(-t / .8) : 1) * (1 - .4 * t / dur);
			const gr = filt(white(len, rng), [
				[
					"lowpass",
					cutoff,
					.7
				],
				[
					"lowpass",
					cutoff,
					.7
				],
				[
					"highpass",
					22,
					.7
				]
			]);
			const att = rr(rng, .02, near ? .15 : .4) * SR;
			const tau = rr(rng, .1, .45) * SR;
			for (let i = 0; i < len; i++) gr[i] *= Math.min(1, i / att) * Math.exp(-Math.max(0, i - att) / tau);
			const a = (.3 + .7 * rng()) * Math.sqrt(roll.a);
			const [gl, grr] = panGains(rr(rng, -.85, .85));
			mix(L, gr, a * gl, N(t));
			mix(R, gr, a * grr, N(t));
		}
		const sub = new Float32Array(n);
		let ph = 0;
		const subT = near ? .6 : 1.4;
		for (let i = 0; i < n; i++) {
			const t = i / SR;
			ph += (38 - 8 * Math.min(1, t / 4)) / SR;
			const e = Math.exp(-Math.pow((t - subT) / (near ? 1.2 : 1.8), 2));
			sub[i] = Math.sin(2 * Math.PI * ph) * e;
		}
		mix(L, sub, near ? .09 : .06);
		mix(R, sub, near ? .09 : .06);
		if (near) {
			const crack = new Float32Array(N(1.2));
			const subs = 7 + (rng() * 7 | 0);
			for (let k = 0; k < subs; k++) {
				const t = k === 0 ? 0 : rpow(rng, 1.6) * .45;
				mix(crack, noiseClick(rng, rr(rng, .15, .5), rr(rng, .02, .09)), (k === 0 ? 1 : rr(rng, .3, .8)) * Math.exp(-t / .4), N(t));
			}
			for (let k = 0; k < 900; k++) {
				const t = rpow(rng, 1.8) * .9;
				crack[N(t)] += (rng() < .5 ? -1 : 1) * rpow(rng, 2) * Math.exp(-t / .3) * 2.5;
			}
			filt(crack, [
				[
					"highpass",
					120,
					.7
				],
				[
					"peaking",
					1400,
					.8,
					3
				],
				[
					"lowpass",
					6500,
					.7
				]
			]);
			for (let i = 0; i < crack.length; i++) crack[i] *= Math.exp(-i / N(.35)) * .6 + .4 * Math.max(0, 1 - i / crack.length);
			const pre = N(.02);
			mix(L, crack, .4, pre);
			mix(R, crack, .4, pre + N(.004));
		}
		const chs = [L, R].map((c) => {
			filt(c, [[
				"lowshelf",
				120,
				.7,
				4
			], [
				"highpass",
				20,
				.7
			]]);
			removeDC(c);
			return c;
		});
		normalizePeak(chs, .6);
		for (const c of chs) {
			tanhSat(c, 1.6);
			fades(c, .002, 2);
		}
		normalizePeak(chs, .9);
		return {
			channels: chs,
			loop: false
		};
	}
	function footstep(seed, puddle) {
		const rng = mulberry32(seed);
		const n = N(puddle ? .5 : .35);
		const out = new Float32Array(n);
		mix(out, ping(rr(rng, 65, 105), .02), .32);
		mix(out, filt(noiseClick(rng, .03, .0035), [[
			"lowpass",
			1600,
			.7
		]]), .5);
		const slap = filt(noiseClick(rng, .16, rr(rng, .018, .035)), [[
			"bandpass",
			rr(rng, 1700, 2900),
			.7
		], [
			"highpass",
			700,
			.7
		]]);
		for (let i = 0; i < Math.min(slap.length, 70); i++) slap[i] *= i / 70;
		mix(out, slap, .75, N(.002));
		for (let k = 0, c = 4 + (rng() * 6 | 0); k < c; k++) mix(out, filt(noiseClick(rng, .004, 6e-4), [[
			"highpass",
			3e3,
			.7
		]]), rr(rng, .08, .2), N(rr(rng, .005, .09)));
		const toe = N(rr(rng, .06, .11));
		mix(out, filt(noiseClick(rng, .06, .012), [[
			"bandpass",
			2500,
			.8
		]]), .35, toe);
		mix(out, ping(rr(rng, 90, 140), .012), .18, toe);
		if (puddle) {
			mix(out, filt(noiseClick(rng, .3, rr(rng, .045, .07)), [[
				"bandpass",
				rr(rng, 900, 1500),
				.5
			]]), .9, N(.004));
			for (let k = 0, c = 3 + (rng() * 4 | 0); k < c; k++) mix(out, bubble(rr(rng, 600, 2e3), rr(rng, .005, .015), .3), rr(rng, .15, .35), N(rr(rng, .02, .2)));
		}
		filt(out, [[
			"highpass",
			50,
			.7
		], [
			"lowpass",
			11e3,
			.7
		]]);
		fades(out, 0, .05);
		const chs = [out];
		normalizePeak(chs, .9);
		return {
			channels: chs,
			loop: false
		};
	}
	function engine(seed, high) {
		const rng = mulberry32(seed);
		const cyc = .06, cycles = 20;
		const n = N(cyc * cycles);
		const out = new Float32Array(n);
		const cylAmp = Array.from({ length: 6 }, () => 1 + rgauss(rng) * .12);
		const fr = high ? 260 : 160, tau = high ? .0028 : .0042;
		const pulse = new Float32Array(N(.03));
		for (let i = 0; i < pulse.length; i++) {
			const t = i / SR;
			pulse[i] = Math.exp(-t / tau) * Math.sin(2 * Math.PI * fr * t);
		}
		for (let c = 0; c < cycles; c++) for (let k = 0; k < 6; k++) {
			const t = c * cyc + k * (cyc / 6) + rgauss(rng) * 12e-5;
			const a = cylAmp[k] * (1 + rgauss(rng) * .04);
			mixWrap(out, pulse, a, N(t));
			if (high) mixWrap(out, filt(noiseClick(rng, .004, 9e-4), [[
				"lowpass",
				3500,
				.7
			]]), a * .35, N(t));
		}
		const intake = chainPeriodic(white(n, rng), [[
			"bandpass",
			high ? 1800 : 900,
			.7
		]]);
		for (let i = 0; i < n; i++) out[i] += intake[i] * (high ? .06 : .03) * (1 + Math.sin(2 * Math.PI * 100 * i / SR));
		const shaped = chainPeriodic(out, [
			[
				"highpass",
				30,
				.7
			],
			[
				"lowshelf",
				110,
				.7,
				high ? 2 : 5
			],
			[
				"peaking",
				high ? 600 : 250,
				1,
				4
			],
			[
				"lowpass",
				high ? 3800 : 1100,
				.7
			]
		]);
		if (high) tanhSat(shaped, 2);
		removeDC(shaped);
		const chs = [shaped];
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	function tireHiss() {
		const rng = mulberry32(381);
		const n = N(5);
		const chs = [];
		for (let ch = 0; ch < 2; ch++) {
			const h = chainPeriodic(pinkLoop(n, rng), [[
				"bandpass",
				1900,
				.5
			], [
				"highshelf",
				6e3,
				.7,
				-6
			]]);
			const s = chainPeriodic(pinkLoop(n, rng), [[
				"lowpass",
				500,
				.7
			], [
				"highpass",
				60,
				.7
			]]);
			const out = new Float32Array(n);
			for (let i = 0; i < n; i++) out[i] = h[i] * 1.6 + s[i] * .8;
			chs.push(out);
		}
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
	function music() {
		const rng = mulberry32(401), beat = .75, Ls = 48;
		const n = N(Ls);
		const tail = N(4);
		const padL = new Float32Array(n + tail), padR = new Float32Array(n + tail);
		const chords = [
			{
				root: 38,
				notes: [
					50,
					53,
					57,
					60,
					64
				]
			},
			{
				root: 34,
				notes: [
					46,
					50,
					53,
					57,
					60
				]
			},
			{
				root: 31,
				notes: [
					43,
					46,
					50,
					53,
					57
				]
			},
			{
				root: 33,
				notes: [
					45,
					50,
					52,
					55,
					57
				]
			},
			{
				root: 38,
				notes: [
					50,
					53,
					57,
					62,
					64
				]
			},
			{
				root: 34,
				notes: [
					46,
					53,
					57,
					60,
					62
				]
			},
			{
				root: 31,
				notes: [
					43,
					50,
					53,
					57,
					58
				]
			},
			{
				root: 33,
				notes: [
					45,
					49,
					52,
					55,
					57
				]
			}
		];
		const cl = 6;
		chords.forEach((c, ci) => {
			const s = N(ci * cl), len = N(9);
			for (const m of c.notes) {
				const f = mtof(m);
				for (const [det, side] of [
					[-7, 0],
					[5, 0],
					[-4, 1],
					[8, 1]
				]) {
					const tmp = new Float32Array(len);
					addSaw(tmp, f * Math.pow(2, det / 1200), .05, 0, len, rng());
					for (let i = 0; i < len; i++) {
						const t = i / SR;
						const a = Math.min(1, t / 1.8);
						const r = t > cl ? Math.max(0, 1 - (t - cl) / 3) : 1;
						tmp[i] *= a * a * r;
					}
					mix(side ? padR : padL, tmp, 1, s);
				}
			}
		});
		const pL = foldTail(padL, n), pR = foldTail(padR, n);
		for (const p of [pL, pR]) {
			const bq = new Biquad("lowpass", 800, 1.1);
			for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
				if ((i & 127) === 0) bq.set("lowpass", 650 + 550 * (.5 - .5 * Math.cos(2 * Math.PI * i / N(24))), 1.1);
				const y = bq.tick(p[i]);
				if (pass) p[i] = y;
			}
		}
		const L = new Float32Array(n + tail), R = new Float32Array(n + tail);
		mix(L, pL, 1);
		mix(R, pR, 1);
		const e8 = beat / 2;
		for (let k = 0; k < Ls / e8; k++) {
			const t0 = k * e8;
			const c = chords[Math.floor(t0 / cl) % chords.length];
			const f = mtof(c.root + 12);
			const len = N(.425);
			const b = new Float32Array(len);
			let ph = 0;
			for (let i = 0; i < len; i++) {
				const t = i / SR;
				ph += f / SR;
				const tri = 1 - 4 * Math.abs(ph % 1 - .5);
				b[i] = (Math.sin(2 * Math.PI * ph) * .8 + tri * .2) * Math.min(1, t / .03) * Math.exp(-t / .22) * (k % 2 ? .75 : 1);
			}
			mix(L, b, .22, N(t0));
			mix(R, b, .22, N(t0));
		}
		const s16 = beat / 4;
		const pat = [
			0,
			2,
			4,
			1,
			3,
			4,
			2,
			0
		];
		for (let k = 0; k < Ls / s16; k++) {
			if (rng() < .42) continue;
			const t0 = k * s16;
			const ci = Math.floor(t0 / cl) % chords.length;
			const m = chords[ci].notes[pat[k % pat.length]] + 24;
			const f = mtof(m);
			const len = N(.5);
			const b = new Float32Array(len);
			for (let i = 0; i < len; i++) {
				const t = i / SR;
				b[i] = (Math.sin(2 * Math.PI * f * t) + .25 * Math.sin(4 * Math.PI * f * t + 1) + .08 * Math.sin(6 * Math.PI * f * t)) * Math.min(1, t / .004) * Math.exp(-t / .13);
			}
			const g = .05 * (.6 + .4 * rng()) * (ci >= 4 ? 1 : .6);
			for (let e = 0; e < 6; e++) {
				const dst = e % 2 ? R : L;
				const t = t0 + e * beat * .75;
				const tgt = e === 0 ? [L, R] : [dst];
				for (const d of tgt) mixWrap(d, b, g * Math.pow(.5, e) * (e === 0 ? .7 : 1), N(t));
			}
		}
		chords.forEach((c, ci) => {
			const len = N(8);
			for (const m of [c.notes[2] + 24, c.notes[4] + 12]) {
				const f = mtof(m), b = new Float32Array(len);
				const tr = rr(rng, .15, .4);
				for (let i = 0; i < len; i++) {
					const t = i / SR;
					b[i] = Math.sin(2 * Math.PI * f * t) * Math.sin(Math.PI * Math.min(1, t / len * SR)) * (.6 + .4 * Math.sin(2 * Math.PI * tr * t));
				}
				const [gl, gr] = panGains(rr(rng, -.6, .6));
				mix(L, b, .012 * gl, N(ci * cl));
				mix(R, b, .012 * gr, N(ci * cl));
			}
		});
		const chs = [foldTail(L, n), foldTail(R, n)].map((c) => chainPeriodic(c, [[
			"highpass",
			30,
			.7
		], [
			"lowpass",
			9e3,
			.7
		]]));
		normalizeRms(chs, LOOP_RMS);
		return {
			channels: chs,
			loop: true
		};
	}
	const RECIPES = {
		ir: reverbIR,
		rainFar,
		rainNear,
		droplets,
		metalPatter,
		carRoof,
		gutter,
		trafficBed,
		neonA: () => neonHum(351, true),
		neonB: () => neonHum(353, false),
		vending,
		thunderNear: () => thunder(501, {
			near: true,
			dur: 10
		}),
		thunderMid: () => thunder(502, {
			near: true,
			dur: 12
		}),
		thunderFar: () => thunder(503, {
			near: false,
			dur: 13
		}),
		step0: () => footstep(601, false),
		step1: () => footstep(602, false),
		step2: () => footstep(603, false),
		step3: () => footstep(604, false),
		step4: () => footstep(605, false),
		step5: () => footstep(606, false),
		step6: () => footstep(607, false),
		step7: () => footstep(608, false),
		puddle0: () => footstep(611, true),
		puddle1: () => footstep(612, true),
		puddle2: () => footstep(613, true),
		puddle3: () => footstep(614, true),
		engineLow: () => engine(701, false),
		engineHigh: () => engine(702, true),
		tireHiss,
		sirenWail,
		sirenHiLo,
		horn0: () => horn(801, false),
		horn1: () => horn(802, true),
		horn2: () => horn(803, false),
		trainRumble,
		neonZap,
		wind,
		crowdBabble,
		ramenShop,
		music
	};
	const ORDER = Object.keys(RECIPES);
	function generate(name) {
		const r = RECIPES[name];
		if (!r) throw new Error("unknown recipe " + name);
		const out = r();
		for (const c of out.channels) for (let i = 0; i < c.length; i++) if (!Number.isFinite(c[i])) c[i] = 0;
		return {
			name,
			sampleRate: SR,
			...out
		};
	}
	//#endregion
	//#region src/systems/audio/synth.worker.js
	self.onmessage = (e) => {
		const order = e.data?.order || ORDER;
		for (const name of order) try {
			const r = generate(name);
			self.postMessage({
				type: "buffer",
				name,
				sampleRate: r.sampleRate,
				loop: r.loop,
				channels: r.channels
			}, r.channels.map((c) => c.buffer));
		} catch (err) {
			self.postMessage({
				type: "error",
				name,
				message: String(err?.message || err)
			});
		}
		self.postMessage({ type: "done" });
	};
	//#endregion
})();
