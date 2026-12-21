//#region src/systems/audio/dsp.js
var SR = 48e3;
function mulberry32(seed) {
	let a = seed >>> 0;
	return function() {
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
var rr = (rng, a, b) => a + (b - a) * rng();
var rgauss = (rng) => (rng() + rng() + rng() - 1.5) / .5;
var rpow = (rng, k) => Math.pow(rng(), k);
var clamp = (x, a, b) => x < a ? a : x > b ? b : x;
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
export { rgauss as C, smoothRandomLoop as D, scale as E, tanhSat as O, removeDC as S, rr as T, panGains as _, chain as a, pink as b, foldTail as c, mixWrap as d, modalBank as f, normalizeRms as g, normalizePeak as h, bubble as i, white as k, loopify as l, noiseClick as m, SR as n, chainPeriodic as o, mulberry32 as p, addSaw as r, fades as s, Biquad as t, mix as u, periodic as v, rpow as w, pinkLoop as x, ping as y };
