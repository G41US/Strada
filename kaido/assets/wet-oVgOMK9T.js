import { E as cos, F as exp, Gt as sin, I as float, Jt as step, Kt as smoothstep, L as floor, Mt as pow, N as dot, O as dFdx, R as fract, S as clamp, X as length, Zt as texture, at as min, bt as normalWorldGeometry, dn as vec4, en as time, et as materialColor, gt as normalMap, jt as positionWorld, k as dFdy, ln as vec2, nt as materialRoughness, ot as mix, qt as sqrt, rn as uniform, rt as max, u as abs, un as vec3, vt as normalViewGeometry, x as cameraViewMatrix, xt as normalize } from "./three.tsl-Dun_zG8i.js";
import { to as Vector2 } from "./three.core-BxItva8t.js";
//#region src/materials/noise.js
var hash21 = (p) => {
	const q = fract(vec3(p.x, p.y, p.x).mul(.1031));
	const d = dot(q, vec3(q.y, q.z, q.x).add(33.33));
	const r = q.add(d);
	return fract(r.x.add(r.y).mul(r.z));
};
var hash23 = (p) => {
	const q = fract(vec3(p.x, p.y, p.x).mul(vec3(.1031, .103, .0973)));
	const d = dot(q, vec3(q.y, q.x, q.z).add(33.33));
	const r = q.add(d);
	return fract(vec3(r.x.add(r.y).mul(r.z), r.x.add(r.x).mul(r.y), r.y.add(r.x).mul(r.x)));
};
var vnoise = (p) => {
	const i = floor(p);
	const f = fract(p);
	const u = f.mul(f).mul(f.mul(-2).add(3));
	const a = hash21(i);
	const b = hash21(i.add(vec2(1, 0)));
	const c = hash21(i.add(vec2(0, 1)));
	const d = hash21(i.add(vec2(1, 1)));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
};
var fbm = (p, oct = 4, lac = 2.03, gain = .5) => {
	let s = float(0);
	let a = .5;
	let q = p;
	let norm = 0;
	for (let i = 0; i < oct; i++) {
		s = s.add(vnoise(q).mul(a));
		norm += a;
		q = vec2(q.x.mul(.8).sub(q.y.mul(.6)), q.x.mul(.6).add(q.y.mul(.8))).mul(lac).add(17.3 * (i + 1));
		a *= gain;
	}
	return s.div(norm);
};
var aaBand = (x, halfWidth) => {
	const w = max(abs(dFdx(x)).add(abs(dFdy(x))), 1e-5);
	return smoothstep(w.negate(), w, float(halfWidth).sub(abs(x)));
};
var aaStep = (x) => {
	const w = max(abs(dFdx(x)).add(abs(dFdy(x))), 1e-5);
	return smoothstep(w.mul(-.5), w.mul(.5), x);
};
function hexTaps(uv, { scale = 1.6, rotate = true, sharp = 6 } = {}) {
	const st = uv.mul(scale * 2 * Math.sqrt(3));
	const sk = vec2(st.x.sub(st.y.mul(.57735027)), st.y.mul(1.15470054));
	const base = floor(sk);
	const f = fract(sk);
	const tz = float(1).sub(f.x).sub(f.y);
	const s = step(float(0), tz.negate());
	const s2 = s.mul(2).sub(1);
	const w1 = tz.negate().mul(s2);
	const w2 = s.sub(f.y.mul(s2));
	const w3 = s.sub(f.x.mul(s2));
	const v1 = base.add(vec2(s, s));
	const v2 = base.add(vec2(s, s.oneMinus()));
	const v3 = base.add(vec2(s.oneMinus(), s));
	const dx = dFdx(uv), dy = dFdy(uv);
	const taps = [
		[v1, w1],
		[v2, w2],
		[v3, w3]
	].map(([v, w]) => {
		const h = hash23(v.add(.5));
		const ang = rotate ? h.z.mul(6.2831853) : float(0);
		const cs = vec2(cos(ang), sin(ang));
		const rot = (q) => vec2(q.x.mul(cs.x).sub(q.y.mul(cs.y)), q.x.mul(cs.y).add(q.y.mul(cs.x)));
		return {
			uv: rot(uv).add(h.xy.mul(7)),
			dx: rot(dx),
			dy: rot(dy),
			w: pow(max(w, 0), sharp),
			cs
		};
	});
	const sum = taps[0].w.add(taps[1].w).add(taps[2].w).max(1e-5);
	taps.forEach((t) => {
		t.w = t.w.div(sum);
	});
	return taps;
}
function hexSample(taps, texC, texN) {
	let col = vec3(0);
	let nxy = vec2(0);
	let h = float(0);
	for (const t of taps) {
		const c = texture(texC, t.uv).grad(t.dx, t.dy).rgb;
		const n = texture(texN, t.uv).grad(t.dx, t.dy);
		const nx = n.r.mul(2).sub(1), ny = n.g.mul(2).sub(1);
		const un = vec2(nx.mul(t.cs.x).add(ny.mul(t.cs.y)), ny.mul(t.cs.x).sub(nx.mul(t.cs.y)));
		col = col.add(c.mul(t.w));
		nxy = nxy.add(un.mul(t.w));
		h = h.add(n.b.mul(t.w));
	}
	return {
		color: col,
		nxy,
		h
	};
}
function pairSampleGrad(texC, texN, uv, dx, dy) {
	const c = texture(texC, uv).grad(dx, dy);
	const n = texture(texN, uv).grad(dx, dy);
	return {
		color: c.rgb,
		nxy: n.rg.mul(2).sub(1),
		h: n.b
	};
}
var luma = (c) => dot(c, vec3(.2126, .7152, .0722));
function slopeFromHeight(h, P) {
	const px = dFdx(P), py = dFdy(P);
	const hx = dFdx(h), hy = dFdy(h);
	const det = px.x.mul(py.y).sub(px.y.mul(py.x));
	const sdet = det.abs().max(1e-9).mul(det.sign().add(1e-4).sign());
	const gx = hx.mul(py.y).sub(hy.mul(px.y)).div(sdet);
	const gz = hy.mul(px.x).sub(hx.mul(py.x)).div(sdet);
	return vec2(gx, gz);
}
var sdBox2 = (p, b) => {
	const d = abs(p).sub(b);
	return length(max(d, 0)).add(min(max(d.x, d.y), 0));
};
//#endregion
//#region src/materials/wet.js
var wetUniforms = {
	wetness: uniform(1),
	rain: uniform(1),
	time
};
function updateWetUniforms(weather) {
	if (!weather) return;
	if (Number.isFinite(weather.wetness)) wetUniforms.wetness.value = weather.wetness;
	if (Number.isFinite(weather.rain)) wetUniforms.rain.value = weather.rain;
}
function rainRipples(xz, { intensity = 1, scale = 1, rain = wetUniforms.rain, t = wetUniforms.time } = {}) {
	let g = vec2(0);
	[
		{
			cell: .42,
			off: [0, 0],
			rate: 1.15
		},
		{
			cell: .37,
			off: [.37, .71],
			rate: 1.35
		},
		{
			cell: .51,
			off: [.83, .19],
			rate: .95
		},
		{
			cell: .31,
			off: [.13, .52],
			rate: 1.55
		}
	].forEach((L, i) => {
		const cs = 1 / (L.cell * scale);
		const q = xz.mul(cs).add(vec2(L.off[0] * 17, L.off[1] * 17));
		const id = floor(q);
		const f = fract(q).sub(.5);
		const h = hash23(id.add(i * 31.7));
		const c = h.xy.sub(.5).mul(.36);
		const ph = fract(t.mul(L.rate).add(h.z));
		const active = smoothstep(h.x.mul(.6).add(.2), h.x.mul(.6).add(.3), rain);
		const dv = f.sub(c);
		const d = length(dv);
		const r = ph.mul(.32);
		const x = d.sub(r);
		const env = exp(x.mul(x).mul(-900)).mul(float(1).sub(ph).pow(2.2)).mul(smoothstep(0, .04, ph));
		const dh = cos(x.mul(80)).mul(env).mul(active);
		const dir = dv.div(max(d, .001));
		g = g.add(dir.mul(dh));
	});
	return g.mul(.22 * intensity).negate();
}
function wetLayer({ albedo, roughness, nxy, porosity = .7, wetness = wetUniforms.wetness, puddle = float(0), ripple = null, filmRipple = .18, film = [.2, .035] }) {
	const w = clamp(wetness, 0, 1);
	const por = float(porosity);
	const dark = mix(float(1), mix(.88, .42, por), w);
	const a1 = albedo.mul(dark);
	const filmR = clamp(roughness.mul(film[0]).add(film[1]), .02, .5);
	const r1 = mix(roughness, filmR, w.mul(mix(.85, 1, por)));
	let n1 = nxy.mul(mix(float(1), float(.42), w));
	if (ripple) n1 = n1.add(ripple.mul(filmRipple).mul(w));
	const p = clamp(puddle, 0, 1).mul(w);
	const a2 = a1.mul(mix(float(1), float(.5), p));
	const r2 = mix(r1, float(.012), smoothstep(0, .6, p));
	let n2 = mix(n1, vec2(0), smoothstep(0, .5, p));
	if (ripple) n2 = n2.add(ripple.mul(p));
	return {
		albedo: a2,
		roughness: r2,
		nxy: n2,
		puddle: p
	};
}
function upNormalToView(nxy) {
	const ny = sqrt(max(float(1).sub(dot(nxy, nxy)), .04));
	const nW = normalize(vec3(nxy.x, ny, nxy.y));
	return normalize(cameraViewMatrix.mul(vec4(nW, 0)).xyz);
}
function puddleMask(xz, amount = .5, scale = 1) {
	const n = fbm(xz.mul(.35 / scale), 4);
	const thr = mix(.78, .45, amount);
	return smoothstep(thr, thr + .06, n);
}
function applyWetness(material, opts = {}) {
	const { wetness = wetUniforms.wetness, porosity = .5, puddles = 0, ripples = 1, streaks = .6, scale = 1, minRoughness = .02 } = opts;
	const wN = typeof wetness === "number" ? float(wetness) : wetness;
	const base = vec4(material.colorNode ?? materialColor);
	const rough = float(material.roughnessNode ?? materialRoughness);
	const nG = normalWorldGeometry;
	const up = smoothstep(.65, .95, nG.y);
	const vertical = float(1).sub(smoothstep(.3, .7, abs(nG.y)));
	const P = positionWorld;
	let streakMask = float(0);
	if (streaks > 0) {
		const u = P.x.add(P.z).mul(9 / scale);
		const col = floor(u);
		const rnd = hash21(vec2(col, 7));
		const v = P.y.mul(.6 / scale).add(rnd.mul(10));
		const s = vnoise(vec2(u.mul(1), v)).mul(vnoise(vec2(col.mul(.37), P.y.mul(.15 / scale))));
		streakMask = smoothstep(.25, .55, s).mul(vertical).mul(streaks);
	}
	const pud = puddles > 0 ? puddleMask(P.xz, puddles, scale).mul(up) : float(0);
	const rip = ripples > 0 ? rainRipples(P.xz, {
		intensity: ripples,
		scale
	}) : null;
	const effWet = clamp(wN.mul(mix(float(.75), float(1), up.max(streakMask))), 0, 1);
	const L = wetLayer({
		albedo: base.rgb,
		roughness: rough,
		nxy: vec2(0),
		porosity,
		wetness: effWet,
		puddle: pud,
		ripple: rip ? rip.mul(up) : null,
		filmRipple: .12
	});
	material.colorNode = vec4(L.albedo.mul(mix(float(1), float(.85), streakMask)), base.a);
	material.roughnessNode = max(mix(L.roughness, L.roughness.mul(.5), streakMask), minRoughness);
	if (rip || puddles > 0) {
		let nBase;
		if (material.normalNode) nBase = material.normalNode;
		else if (material.normalMap) nBase = normalMap(texture(material.normalMap), uniform(material.normalScale ?? new Vector2(1, 1)));
		else nBase = normalViewGeometry;
		const pert = cameraViewMatrix.mul(vec4(L.nxy.x, 0, L.nxy.y, 0)).xyz.mul(up);
		const flat = mix(nBase, normalViewGeometry, smoothstep(0, .5, L.puddle));
		material.normalNode = normalize(flat.add(pert));
	}
	material.needsUpdate = true;
	return material;
}
//#endregion
export { sdBox2 as _, updateWetUniforms as a, aaBand as c, hash21 as d, hash23 as f, pairSampleGrad as g, luma as h, upNormalToView as i, aaStep as l, hexTaps as m, puddleMask as n, wetLayer as o, hexSample as p, rainRipples as r, wetUniforms as s, applyWetness as t, fbm as u, slopeFromHeight as v, vnoise as y };
