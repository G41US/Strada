import { D as cross, I as float, L as floor, Mt as pow, N as dot, Ot as positionGeometry, S as clamp, Wt as sign, X as length, a as Loop, b as cameraPosition, q as int, r as Fn, rn as uniform, rt as max, un as vec3, xt as normalize } from "./three.tsl-Dun_zG8i.js";
import { U as Color, no as Vector3, to as Vector2 } from "./three.core-BxItva8t.js";
//#region src/systems/weather/common.js
var U = {
	time: uniform(0),
	dt: uniform(1 / 60),
	frame: uniform(0),
	cam: uniform(new Vector3()),
	camVel: uniform(new Vector3()),
	wind: uniform(new Vector2(.6, -.25)),
	gust: uniform(1),
	rain: uniform(1),
	lightning: uniform(0),
	ambient: uniform(new Color(.05, .06, .09)),
	pixK: uniform(.001)
};
var softClamp = (c, k = .35) => c.div(max(max(c.x, c.y), c.z).mul(k).add(1));
var fmod = (x, y) => x.sub(y.mul(floor(x.div(y))));
function mulberry32(a) {
	return function() {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function makeLightFn(lights, maxLights, { g = .72, iso = .25 } = {}) {
	return Fn(([p, viewDir]) => {
		const acc = vec3(0).toVar();
		Loop({
			start: int(0),
			end: int(maxLights),
			type: "int",
			condition: "<"
		}, ({ i }) => {
			const L = lights.uPos.element(i);
			const C = lights.uCol.element(i);
			const d = L.xyz.sub(p);
			const d2 = dot(d, d);
			const dist = d2.sqrt();
			const rr = dist.div(L.w);
			const win = clamp(float(1).sub(rr.mul(rr).mul(rr).mul(rr)), 0, 1);
			const atten = win.mul(win).div(d2.add(.35));
			const cosT = dot(d.div(dist.add(1e-4)).negate(), viewDir);
			const g2 = g * g;
			const hg = float(1 - g2).div(pow(float(1 + g2).sub(cosT.mul(2 * g)), 1.5));
			acc.addAssign(C.rgb.mul(atten).mul(hg.mul(.35).add(iso)));
		});
		return acc;
	});
}
function streakQuad(head, motion, radius, minPixels = .75) {
	const tail = head.sub(motion);
	const axis = head.sub(tail);
	const center = head.add(tail).mul(.5);
	const toCam = cameraPosition.sub(center);
	const dist = length(toCam);
	const side = normalize(cross(axis, toCam).add(vec3(1e-7, 0, 1e-7)));
	const pix = dist.mul(U.pixK);
	const halfW = max(radius, pix.mul(minPixels));
	const coverage = radius.div(halfW);
	const axisN = normalize(axis.add(vec3(0, -1e-6, 0)));
	const y = positionGeometry.y;
	return {
		world: center.add(axis.mul(y)).add(axisN.mul(sign(y).mul(halfW))).add(side.mul(positionGeometry.x.mul(halfW.mul(2)))),
		coverage,
		dist,
		halfW
	};
}
//#endregion
export { softClamp as a, mulberry32 as i, fmod as n, streakQuad as o, makeLightFn as r, U as t };
