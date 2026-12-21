import { At as positionView, Ct as output, E as cos, F as exp, I as float, Kt as smoothstep, Mt as pow, N as dot, Ut as select, X as length, Zt as texture, _t as normalView, b as cameraPosition, bt as normalWorldGeometry, dn as vec4, en as time, jt as positionWorld, kt as positionLocal, ln as vec2, m as atan, ot as mix, r as Fn, rn as uniform, rt as max, u as abs, un as vec3, xn as MeshBasicNodeMaterial, xt as normalize } from "./three.tsl-Dun_zG8i.js";
import { $r as RGBAFormat, Hn as LinearMipmapLinearFilter, Rn as LinearFilter, U as Color, Wi as RepeatWrapping, ar as Mesh, ct as CylinderGeometry, ft as DataTexture, no as Vector3, qa as UnsignedByteType, to as Vector2 } from "./three.core-BxItva8t.js";
//#region src/systems/atmosphere/noiseTex.js
function mulberry32(a) {
	return function() {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function makeLattice(period, rnd) {
	const g = new Float32Array(period * period);
	for (let i = 0; i < g.length; i++) g[i] = rnd();
	return g;
}
function valueNoise(lat, period, x, y) {
	const xi = Math.floor(x), yi = Math.floor(y);
	const xf = x - xi, yf = y - yi;
	const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
	const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
	const x0 = (xi % period + period) % period, y0 = (yi % period + period) % period;
	const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
	const a = lat[y0 * period + x0], b = lat[y0 * period + x1];
	const c = lat[y1 * period + x0], d = lat[y1 * period + x1];
	return a + (b - a) * u + (c + (d - c) * u - (a + (b - a) * u)) * v;
}
function createNoiseTexture(size = 256, seed = 1337) {
	const rnd = mulberry32(seed);
	const lats = [];
	for (let o = 0; o < 8; o++) {
		const p = 4 << o;
		lats.push({
			p,
			lat: makeLattice(p, rnd)
		});
	}
	const fbm = (x, y, start, n, ridged = false) => {
		let s = 0, amp = .5, norm = 0;
		for (let o = start; o < start + n; o++) {
			const { p, lat } = lats[o];
			let v = valueNoise(lat, p, x * p, y * p);
			if (ridged) v = 1 - Math.abs(v * 2 - 1);
			s += v * amp;
			norm += amp;
			amp *= .5;
		}
		return s / norm;
	};
	const data = new Uint8Array(size * size * 4);
	for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
		const x = i / size, y = j / size;
		const k = (j * size + i) * 4;
		data[k] = Math.min(255, Math.max(0, fbm(x, y, 0, 5) * 255));
		data[k + 1] = Math.min(255, Math.max(0, fbm(x, y, 1, 5) * 255));
		data[k + 2] = Math.min(255, Math.max(0, fbm(x, y, 3, 4) * 255));
		data[k + 3] = Math.min(255, Math.max(0, fbm(x, y, 1, 4, true) * 255));
	}
	const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
	tex.wrapS = tex.wrapT = RepeatWrapping;
	tex.magFilter = LinearFilter;
	tex.minFilter = LinearMipmapLinearFilter;
	tex.generateMipmaps = true;
	tex.colorSpace = "";
	tex.needsUpdate = true;
	return tex;
}
//#endregion
//#region src/systems/atmosphere/atmo.js
var v3 = (r, g, b) => uniform(new Vector3(r, g, b));
var U = {
	fogColor: v3(.085, .058, .16),
	midColor: v3(.045, .034, .1),
	zenithColor: v3(.01, .011, .03),
	glowMagenta: v3(.12, .025, .1),
	glowOrange: v3(.13, .05, .018),
	glowBlue: v3(.015, .04, .12),
	groundHaze: v3(.07, .045, .12),
	skyBrightness: uniform(1),
	fogDensity: uniform(.0022),
	fogFalloff: uniform(.028),
	fogBase: uniform(0),
	fogStart: uniform(14),
	hazeDensity: uniform(2e-4),
	fogMax: uniform(.985),
	groundGlow: uniform(.18),
	rain: uniform(1),
	cloudOffset: uniform(new Vector2(0, 0)),
	cloudCover: uniform(.5),
	lightning: uniform(0),
	lightningDir: uniform(new Vector3(.3, .35, -.9).normalize())
};
var noiseTex = createNoiseTexture(256, 4242);
var hazeColor = Fn(([dir]) => {
	const e = dir.y;
	const h = max(e, 0);
	const az = atan(dir.x, dir.z.negate());
	const c = mix(U.fogColor, U.midColor, smoothstep(0, .2, h)).toVar();
	c.assign(mix(c, U.zenithColor, smoothstep(.1, .7, h)));
	const band = exp(h.mul(-7));
	const mag = cos(az.sub(.3)).mul(.5).add(.5).pow(2);
	const or1 = cos(az.add(1.9)).mul(.5).add(.5).pow(3);
	const or2 = cos(az.add(.6)).mul(.5).add(.5).pow(10);
	const blu = cos(az.sub(1.05)).mul(.5).add(.5).pow(8).add(cos(az.add(2.4)).mul(.5).add(.5).pow(4));
	c.addAssign(U.glowMagenta.mul(band).mul(mag.mul(.75).add(.25)));
	c.addAssign(U.glowOrange.mul(exp(h.mul(-13))).mul(or1.add(or2.mul(.9))));
	c.addAssign(U.glowBlue.mul(exp(h.mul(-5))).mul(blu));
	c.assign(mix(c, U.groundHaze.add(c.mul(.5)), float(1).sub(smoothstep(-.3, 0, e))));
	return c.mul(U.skyBrightness);
});
var lightningColor = vec3(.55, .62, 1);
var skyColor = Fn(([dirIn]) => {
	const dir = normalize(dirIn);
	const e = dir.y;
	const h = max(e, 0);
	const p = dir.xz.div(h.add(.07)).mul(.22).add(U.cloudOffset);
	const n1 = texture(noiseTex, p).r;
	const n2 = texture(noiseTex, p.mul(2.3).add(U.cloudOffset.mul(.6)).add(vec2(.31, .77))).g;
	const n3 = texture(noiseTex, p.mul(6.1).add(vec2(.53, .19))).b;
	const n = n1.mul(.6).add(n2.mul(.3)).add(n3.mul(.1));
	const dens = smoothstep(U.cloudCover.sub(.22), U.cloudCover.add(.25), n);
	const haze = hazeColor(dir);
	const billow = texture(noiseTex, p.mul(3.7).add(vec2(.11, .42))).a;
	const lit = haze.mul(mix(.35, 1.5, dens)).mul(billow.mul(.35).add(.82));
	const fade = smoothstep(0, .2, h);
	const c = mix(haze, lit, fade).toVar();
	const ld = max(dot(dir, U.lightningDir), 0).pow(5);
	c.addAssign(lightningColor.mul(U.lightning).mul(ld.mul(2.5).add(.25)).mul(dens.mul(.8).add(.3)));
	return c;
});
var fogNodeFn = Fn(() => {
	const P = positionWorld;
	const cam = cameraPosition;
	const V = P.sub(cam);
	const dist = length(V).max(.001);
	const dir = V.div(dist);
	const fb = U.fogFalloff;
	const x = fb.mul(V.y);
	const fx = select(abs(x).greaterThan(5e-4), float(1).sub(exp(x.negate())).div(x), float(1).sub(x.mul(.5)));
	const rainBoost = U.rain.mul(.35).add(.75);
	const gd = U.fogDensity.mul(exp(fb.mul(cam.y.sub(U.fogBase)).negate().min(8))).mul(rainBoost);
	const nP = P.xz.mul(.0035).add(U.cloudOffset.mul(4));
	const patch = texture(noiseTex, nP).r.mul(.9).add(.55);
	const fd = max(dist.sub(U.fogStart), 0);
	const optical = gd.mul(fd).mul(fx).mul(patch).add(U.hazeDensity.mul(rainBoost).mul(fd));
	const f = float(1).sub(exp(optical.negate())).min(U.fogMax);
	const fdir = normalize(vec3(dir.x, dir.y.mul(.5), dir.z));
	const col = hazeColor(fdir).toVar();
	col.mulAssign(float(1).add(exp(max(P.y, 0).mul(-1 / 35)).mul(U.groundGlow)));
	const ld = max(dot(fdir, U.lightningDir), 0).pow(3);
	col.addAssign(lightningColor.mul(U.lightning).mul(ld.add(.15)).mul(.6));
	return vec4(mix(output.rgb, col, f), output.a);
});
var backgroundNode = () => skyColor(normalWorldGeometry);
//#endregion
//#region src/systems/atmosphere/lightShaft.js
var _down = new Vector3(0, -1, 0);
var geoCache = /* @__PURE__ */ new Map();
function coneGeometry() {
	if (!geoCache.has("cone")) {
		const g = new CylinderGeometry(.06, 1, 1, 24, 1, true);
		g.translate(0, -.5, 0);
		geoCache.set("cone", g);
	}
	return geoCache.get("cone");
}
function createLightShaft({ position = new Vector3(), direction = _down, length = 6, radius = 2, color = new Color(1, .8, .6), intensity = .08 } = {}) {
	const pos = position.isVector3 ? position : new Vector3(...position);
	const dir = (direction.isVector3 ? direction.clone() : new Vector3(...direction)).normalize();
	const col = color.isColor ? color : new Color(color);
	const mat = new MeshBasicNodeMaterial({
		transparent: true,
		depthWrite: false,
		side: 2,
		blending: 2,
		fog: false
	});
	const uCol = uniform(new Vector3(col.r, col.g, col.b));
	const uInt = uniform(intensity);
	const t = positionLocal.y.negate();
	const facing = abs(dot(normalize(normalView), normalize(positionView.negate())));
	const edge = pow(facing, 3).mul(smoothstep(1.5, 6, positionView.z.negate()));
	const along = pow(float(1).sub(t), 1.4).mul(smoothstep(0, .06, t));
	const ang = atan(positionLocal.x, positionLocal.z);
	const streak = texture(noiseTex, vec2(ang.mul(1.2), positionLocal.y.mul(length * .05).add(time.mul(.9)))).b;
	const rain = streak.mul(streak).mul(1.6).add(.45);
	const rainAmt = U.rain.mul(.6).add(.4);
	const a = edge.mul(along).mul(rain.mul(rainAmt).add(float(1).sub(rainAmt))).mul(uInt);
	mat.colorNode = uCol.mul(a);
	mat.opacityNode = float(1);
	const mesh = new Mesh(coneGeometry(), mat);
	mesh.scale.set(radius, length, radius);
	mesh.position.copy(pos);
	mesh.quaternion.setFromUnitVectors(_down, dir);
	mesh.renderOrder = 10;
	mesh.frustumCulled = true;
	mesh.userData.shaft = {
		color: uCol,
		intensity: uInt
	};
	mesh.name = "atmo.lightShaft";
	return mesh;
}
//#endregion
export { hazeColor as a, fogNodeFn as i, U as n, noiseTex as o, backgroundNode as r, createLightShaft as t };
