import { Cn as MeshStandardNodeMaterial, E as cos, F as exp, Gt as sin, I as float, Jt as step, Kt as smoothstep, L as floor, O as dFdx, R as fract, S as clamp, Ut as select, Wt as sign, X as length, Zt as texture, at as min, bt as normalWorldGeometry, dn as vec4, dt as mx_worley_noise_vec2, h as attribute, jt as positionWorld, k as dFdy, ln as vec2, ot as mix, rt as max, sn as uv, st as mod, u as abs, un as vec3, x as cameraViewMatrix, xn as MeshBasicNodeMaterial, xt as normalize, z as fwidth } from "./three.tsl-Dun_zG8i.js";
import { Hn as LinearMipmapLinearFilter, L as CanvasTexture, Lt as Float32BufferAttribute, Nr as PointLight, O as BoxGeometry, Or as Path, U as Color, V as ClampToEdgeWrapping, Wr as Quaternion, ar as Mesh, ft as DataTexture, ia as ShapeGeometry, in as InstancedBufferAttribute, ir as Matrix4, j as BufferGeometry, jr as PlaneGeometry, jt as Euler, no as Vector3, qt as Group, ra as Shape, sn as InstancedMesh, to as Vector2 } from "./three.core-BxItva8t.js";
import { t as LAYOUT } from "./layout-DwOok0QQ.js";
import { n as mergeGeometries } from "./BufferGeometryUtils-CZtzgo-3.js";
import { _ as sdBox2, a as updateWetUniforms, c as aaBand, d as hash21, f as hash23, g as pairSampleGrad, h as luma, i as upNormalToView, l as aaStep, m as hexTaps, o as wetLayer, p as hexSample, r as rainRipples, s as wetUniforms, u as fbm, v as slopeFromHeight, y as vnoise } from "./wet-oVgOMK9T.js";
//#region src/systems/ground/plan.js
var A = LAYOUT.avenue;
var C = LAYOUT.crossStreets;
var AL = LAYOUT.alley;
var PR = LAYOUT.promenade;
var R = LAYOUT.river;
var G = {
	curbH: A.curbHeight,
	curbW: .2,
	cornerR: 3,
	avHalf: A.roadHalfWidth,
	avSide: A.sidewalkWidth + .6,
	crHalf: C.roadHalfWidth,
	crSide: C.sidewalkWidth + .6,
	crossZ: C.zs.slice(),
	zS: A.zStart + 6,
	zN: A.zEnd - 6,
	xW: C.xStart,
	xE: PR.xMin,
	alley: {
		z: AL.z,
		half: AL.width / 2,
		x0: AL.xEnd - 6,
		x1: -(A.roadHalfWidth + A.sidewalkWidth + .6),
		stairs: AL.stairs
	},
	prom: {
		x0: PR.xMin,
		x1: PR.xMax,
		z0: PR.zEnd,
		z1: PR.zStart,
		y: PR.y
	},
	river: {
		x0: R.xCenter - R.halfWidth,
		x1: R.xCenter + R.halfWidth,
		water: R.waterLevel
	},
	world: {
		x0: -460,
		x1: 460,
		z0: -780,
		z1: 240
	}
};
function sidewalkPolys() {
	const polys = [];
	const zs = [
		G.zS,
		...G.crossZ.flatMap((z) => [z + G.crHalf, z - G.crHalf]),
		G.zN
	];
	const blocks = [];
	for (let i = 0; i < zs.length; i += 2) blocks.push([zs[i], zs[i + 1]]);
	for (const side of [1, -1]) {
		const xr = side * G.avHalf, xi = side * (G.avHalf + G.avSide), xEnd = side > 0 ? G.xE : G.xW;
		blocks.forEach(([zHi, zLo], bi) => {
			const southIsCross = bi > 0;
			const northIsCross = bi < blocks.length - 1;
			const pts = [];
			const round = [];
			pts.push([xr, zHi]);
			if (southIsCross) round.push(0);
			pts.push([xr, zLo]);
			if (northIsCross) round.push(1);
			if (northIsCross) {
				pts.push([xEnd, zLo]);
				pts.push([xEnd, zLo - G.crSide]);
				pts.push([xi, zLo - G.crSide]);
			} else pts.push([xi, zLo]);
			if (southIsCross) {
				pts.push([xi, zHi + G.crSide]);
				pts.push([xEnd, zHi + G.crSide]);
				pts.push([xEnd, zHi]);
			} else pts.push([xi, zHi]);
			polys.push({
				pts,
				round,
				side
			});
		});
	}
	return polys;
}
var nearestCross = (z) => G.crossZ.reduce((b, c) => Math.abs(z - c) < Math.abs(z - b) ? c : b, G.crossZ[0]);
function curbDist(x, z) {
	const zc = nearestCross(z);
	const qx = Math.abs(x) - G.avHalf, qz = Math.abs(z - zc) - G.crHalf;
	const r = G.cornerR;
	const wx = r - qx, wz = r - qz;
	let d = Math.hypot(Math.max(wx, 0), Math.max(wz, 0)) + Math.min(Math.max(wx, wz), 0) - r;
	if (x < G.xW || x > G.xE) d = G.avHalf - Math.abs(x);
	return d;
}
function inSidewalk(x, z) {
	if (z > G.zS || z < G.zN) return false;
	if (curbDist(x, z) > 0) return false;
	const ax = Math.abs(x);
	const zc = nearestCross(z);
	const dz = Math.abs(z - zc);
	if (ax <= G.avHalf + G.avSide) return true;
	if (x < G.xW || x > G.xE) return false;
	return dz <= G.crHalf + G.crSide;
}
function heightAt(x, z) {
	const al = G.alley;
	if (Math.abs(z - al.z) <= al.half && x <= al.x1 && x >= al.x0) {
		const s = al.stairs;
		if (x >= s.xStart) return 0;
		if (x <= s.xEnd) return s.rise;
		return (s.xStart - x) / (s.xStart - s.xEnd) * s.rise;
	}
	if (x > G.river.x0 && x < G.river.x1) return G.river.water;
	if (inSidewalk(x, z)) return G.curbH;
	return 0;
}
//#endregion
//#region src/systems/ground/geometry.js
function signedArea(pts) {
	let a = 0;
	for (let i = 0; i < pts.length; i++) {
		const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
		a += x1 * -z2 - x2 * -z1;
	}
	return a / 2;
}
function roundPoly(pts, roundIdx, r, seg = 14) {
	const out = [];
	const set = new Set(roundIdx);
	for (let i = 0; i < pts.length; i++) {
		const V = pts[i];
		if (!set.has(i)) {
			out.push(V);
			continue;
		}
		const Pp = pts[(i - 1 + pts.length) % pts.length], N = pts[(i + 1) % pts.length];
		const dp = norm([Pp[0] - V[0], Pp[1] - V[1]]), dn = norm([N[0] - V[0], N[1] - V[1]]);
		const c = [V[0] + (dp[0] + dn[0]) * r, V[1] + (dp[1] + dn[1]) * r];
		const t1 = [V[0] + dp[0] * r, V[1] + dp[1] * r], t2 = [V[0] + dn[0] * r, V[1] + dn[1] * r];
		let a1 = Math.atan2(t1[1] - c[1], t1[0] - c[0]);
		let d = Math.atan2(t2[1] - c[1], t2[0] - c[0]) - a1;
		while (d > Math.PI) d -= 2 * Math.PI;
		while (d < -Math.PI) d += 2 * Math.PI;
		for (let k = 0; k <= seg; k++) {
			const a = a1 + d * k / seg;
			out.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
		}
	}
	return out;
}
var norm = (v) => {
	const l = Math.hypot(v[0], v[1]) || 1;
	return [v[0] / l, v[1] / l];
};
function edgeInward(pts) {
	return pts.map((p, i) => {
		const q = pts[(i + 1) % pts.length];
		const sx = q[0] - p[0];
		const n = norm([- -(q[1] - p[1]), sx]);
		return [n[0], -n[1]];
	});
}
function insetPoly(pts, d) {
	const en = edgeInward(pts);
	return pts.map((p, i) => {
		const n1 = en[(i - 1 + pts.length) % pts.length], n2 = en[i];
		const s = 1 + n1[0] * n2[0] + n1[1] * n2[1];
		const m = [(n1[0] + n2[0]) / Math.max(s, .2), (n1[1] + n2[1]) / Math.max(s, .2)];
		return [p[0] + m[0] * d, p[1] + m[1] * d];
	});
}
function shapeGeometry(pts, y, holes = []) {
	const shape = new Shape(pts.map(([x, z]) => new Vector2(x, -z)));
	for (const h of holes) shape.holes.push(new Path(h.map(([x, z]) => new Vector2(x, -z))));
	const g = new ShapeGeometry(shape, 1);
	g.rotateX(-Math.PI / 2);
	g.translate(0, y, 0);
	return g;
}
function curbRibbon(pts, curbW, curbH) {
	const n = pts.length;
	const en = edgeInward(pts);
	const vIn = pts.map((p, i) => {
		const n1 = en[(i - 1 + n) % n], n2 = en[i];
		const s = 1 + n1[0] * n2[0] + n1[1] * n2[1];
		return [(n1[0] + n2[0]) / Math.max(s, .2), (n1[1] + n2[1]) / Math.max(s, .2)];
	});
	const smooth = pts.map((p, i) => {
		const n1 = en[(i - 1 + n) % n], n2 = en[i];
		return n1[0] * n2[0] + n1[1] * n2[1] > .85;
	});
	const prof = [
		[0, -.06],
		[0, curbH - .022],
		[.028, curbH],
		[curbW, curbH]
	];
	const profV = [0];
	for (let k = 1; k < prof.length; k++) profV.push(profV[k - 1] + Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]));
	const pos = [], nor = [], uvs = [];
	let u = 0;
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		const A = pts[i], Bp = pts[j];
		const len = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]);
		const nA = smooth[i] ? norm(vIn[i]) : en[i];
		const nB = smooth[j] ? norm(vIn[j]) : en[i];
		for (let k = 0; k < prof.length - 1; k++) {
			const p0 = prof[k], p1 = prof[k + 1];
			const dIn = p1[0] - p0[0], dY = p1[1] - p0[1];
			const pl = Math.hypot(dIn, dY);
			const nOut = dY / pl, nUp = dIn / pl;
			const mk = (P, vin, nrm, off, y, uu, vv) => {
				pos.push(P[0] + vin[0] * off, y, P[1] + vin[1] * off);
				const nx = -nrm[0] * nOut, nz = -nrm[1] * nOut, ny = nUp;
				const l = Math.hypot(nx, ny, nz);
				nor.push(nx / l, ny / l, nz / l);
				uvs.push(uu, vv);
			};
			const a0 = [
				A,
				vIn[i],
				nA,
				p0[0],
				p0[1],
				u,
				profV[k]
			];
			const a1 = [
				A,
				vIn[i],
				nA,
				p1[0],
				p1[1],
				u,
				profV[k + 1]
			];
			const b0 = [
				Bp,
				vIn[j],
				nB,
				p0[0],
				p0[1],
				u + len,
				profV[k]
			];
			const b1 = [
				Bp,
				vIn[j],
				nB,
				p1[0],
				p1[1],
				u + len,
				profV[k + 1]
			];
			for (const v of [
				a0,
				b0,
				b1,
				a0,
				b1,
				a1
			]) mk(...v);
		}
		u += len;
	}
	const g = new BufferGeometry();
	g.setAttribute("position", new Float32BufferAttribute(pos, 3));
	g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
	g.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
	const p = g.attributes.position.array, nn = g.attributes.normal.array;
	const e1 = new Vector3(p[3] - p[0], p[4] - p[1], p[5] - p[2]), e2 = new Vector3(p[6] - p[0], p[7] - p[1], p[8] - p[2]);
	const fn = e1.cross(e2);
	if (fn.x * nn[0] + fn.y * nn[1] + fn.z * nn[2] < 0) {
		const idx = g.attributes.position.count;
		const arrP = g.attributes.position.array, arrN = g.attributes.normal.array, arrU = g.attributes.uv.array;
		for (let t = 0; t < idx; t += 3) for (const [arr, s] of [
			[arrP, 3],
			[arrN, 3],
			[arrU, 2]
		]) for (let c = 0; c < s; c++) {
			const a = arr[(t + 1) * s + c];
			arr[(t + 1) * s + c] = arr[(t + 2) * s + c];
			arr[(t + 2) * s + c] = a;
		}
	}
	return g;
}
function rectsMinus(world, excl) {
	const xs = [.../* @__PURE__ */ new Set([
		world.x0,
		world.x1,
		...excl.flatMap((r) => [r.x0, r.x1])
	])].filter((v) => v >= world.x0 && v <= world.x1).sort((a, b) => a - b);
	const zs = [.../* @__PURE__ */ new Set([
		world.z0,
		world.z1,
		...excl.flatMap((r) => [r.z0, r.z1])
	])].filter((v) => v >= world.z0 && v <= world.z1).sort((a, b) => a - b);
	const out = [];
	for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
		const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
		if (excl.some((r) => cx > r.x0 && cx < r.x1 && cz > r.z0 && cz < r.z1)) continue;
		out.push({
			x0: xs[i],
			x1: xs[i + 1],
			z0: zs[j],
			z1: zs[j + 1]
		});
	}
	out.sort((a, b) => a.x0 - b.x0 || a.z0 - b.z0);
	const merged = [];
	for (const r of out) {
		const last = merged[merged.length - 1];
		if (last && last.x0 === r.x0 && last.x1 === r.x1 && Math.abs(last.z1 - r.z0) < 1e-6) last.z1 = r.z1;
		else merged.push({ ...r });
	}
	return merged;
}
function quad(r, y) {
	const g = new PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0);
	g.rotateX(-Math.PI / 2);
	g.translate((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2);
	return g;
}
function buildGroundGeometry() {
	const al = G.alley;
	const alleyLower = {
		x0: al.stairs.xStart,
		x1: al.x1,
		z0: al.z - al.half,
		z1: al.z + al.half
	};
	const alleyUpper = {
		x0: al.x0,
		x1: al.stairs.xEnd,
		z0: al.z - al.half,
		z1: al.z + al.half
	};
	const prom = {
		x0: G.prom.x0,
		x1: G.prom.x1,
		z0: G.prom.z0,
		z1: G.prom.z1
	};
	const river = {
		x0: G.river.x0,
		x1: G.river.x1,
		z0: G.world.z0 - 1,
		z1: G.world.z1 + 1
	};
	const baseRects = rectsMinus(G.world, [
		alleyLower,
		prom,
		river
	]);
	const base = mergeGeometries(baseRects.map((r) => quad(r, 0)));
	const swGeoms = [], curbGeoms = [], swColliders = [];
	for (const poly of sidewalkPolys()) {
		let pts = roundPoly(poly.pts, poly.round, G.cornerR);
		if (signedArea(pts) < 0) pts = pts.reverse();
		curbGeoms.push(curbRibbon(pts, G.curbW, G.curbH));
		const inner = insetPoly(pts, G.curbW);
		swGeoms.push(shapeGeometry(inner, G.curbH));
		swColliders.push(poly.pts);
	}
	const sidewalk = mergeGeometries(swGeoms);
	const curb = mergeGeometries(curbGeoms);
	const alley = mergeGeometries([quad(alleyLower, 0), quad(alleyUpper, al.stairs.rise)]);
	const promenade = quad(prom, G.prom.y);
	const wallH = 5, zA = G.world.z0, zB = G.world.z1;
	const wW = new PlaneGeometry(zB - zA, wallH);
	wW.rotateY(Math.PI / 2);
	wW.translate(G.river.x0, -5 / 2, (zA + zB) / 2);
	const wE = new PlaneGeometry(zB - zA, wallH);
	wE.rotateY(-Math.PI / 2);
	wE.translate(G.river.x1, -5 / 2, (zA + zB) / 2);
	return {
		base,
		sidewalk,
		curb,
		alley,
		promenade,
		wall: mergeGeometries([wW, wE]),
		baseRects,
		alleyLower,
		alleyUpper,
		prom,
		swColliders
	};
}
//#endregion
//#region src/systems/ground/markings.js
var GLYPH = {
	STOP: 0,
	ARROW_L: 1,
	ARROW_R: 2,
	SPEED: 3,
	DIAMOND: 4,
	BUS: 5
};
var CELL_W = 256;
var CELL_H = 768;
function buildMarkingAtlas() {
	const cv = document.createElement("canvas");
	cv.width = CELL_W * 6;
	cv.height = CELL_H;
	const g = cv.getContext("2d");
	g.fillStyle = "#000";
	g.fillRect(0, 0, cv.width, cv.height);
	g.fillStyle = "#fff";
	g.strokeStyle = "#fff";
	const font = (px) => `900 ${px}px "Yu Gothic", "YuGothic", "Meiryo", "MS Gothic", "Noto Sans JP", sans-serif`;
	function text(cell, str, px, stretch, y0 = .5) {
		g.save();
		g.translate(cell * CELL_W + CELL_W / 2, CELL_H * y0);
		g.scale(1, stretch);
		g.font = font(px);
		g.textAlign = "center";
		g.textBaseline = "middle";
		const w = g.measureText(str).width;
		const sx = Math.min(1, CELL_W * .94 / w);
		g.scale(sx, 1);
		g.fillText(str, 0, 0);
		g.restore();
	}
	text(GLYPH.STOP, "止まれ", 92, 6.2);
	text(GLYPH.SPEED, "40", 210, 2.9);
	g.save();
	text(GLYPH.BUS, "バス", 120, 2.6, .27);
	text(GLYPH.BUS, "専用", 120, 2.6, .75);
	g.restore();
	function arrow(cell, branch) {
		const cx = cell * CELL_W + CELL_W * (branch ? branch < 0 ? .62 : .38 : .5);
		const sw = 30;
		g.beginPath();
		g.rect(cx - sw / 2, CELL_H * .3, sw, CELL_H * .68);
		g.fill();
		g.beginPath();
		g.moveTo(cx, CELL_H * .02);
		g.lineTo(cx - 52, CELL_H * .32);
		g.lineTo(cx + 52, CELL_H * .32);
		g.closePath();
		g.fill();
		if (branch) {
			const bx = cx + branch * 92;
			g.beginPath();
			g.moveTo(cx, CELL_H * .72);
			g.lineTo(cx, CELL_H * .62);
			g.lineTo(bx, CELL_H * .46);
			g.lineTo(bx, CELL_H * .56);
			g.closePath();
			g.fill();
			g.beginPath();
			g.moveTo(bx + branch * 34, CELL_H * .4);
			g.lineTo(bx - branch * 10, CELL_H * .36);
			g.lineTo(bx + branch * 2, CELL_H * .62);
			g.closePath();
			g.fill();
		}
	}
	arrow(GLYPH.ARROW_L, -1);
	arrow(GLYPH.ARROW_R, 1);
	{
		const ox = GLYPH.DIAMOND * CELL_W;
		g.lineWidth = 34;
		g.lineJoin = "miter";
		g.beginPath();
		g.moveTo(ox + CELL_W / 2, 30);
		g.lineTo(ox + CELL_W - 40, CELL_H / 2);
		g.lineTo(ox + CELL_W / 2, 738);
		g.lineTo(ox + 40, CELL_H / 2);
		g.closePath();
		g.stroke();
	}
	const tex = new CanvasTexture(cv);
	tex.colorSpace = "";
	tex.generateMipmaps = true;
	tex.minFilter = LinearMipmapLinearFilter;
	tex.anisotropy = 16;
	tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
	tex.needsUpdate = true;
	return tex;
}
//#endregion
//#region src/systems/ground/roadMaterial.js
var sq = (v) => v.mul(v);
var B$1 = (c) => select(c, float(1), float(0));
var stripe = (coord, period, duty) => {
	const t = coord.div(period);
	const w = fwidth(t).max(1e-4);
	const f = abs(fract(t).sub(.5));
	return smoothstep(w.add(duty * .5), w.negate().add(duty * .5), f);
};
function roadMaterial(T, atlas) {
	const m = new MeshStandardNodeMaterial({ name: "ground.road" });
	const P = positionWorld.xz.toVar("gP");
	const x = P.x, z = P.y;
	const ax = abs(x);
	const zs = G.crossZ;
	const zc = select(z.greaterThan((zs[0] + zs[1]) / 2), float(zs[0]), select(z.greaterThan((zs[1] + zs[2]) / 2), float(zs[1]), float(zs[2]))).toVar();
	const dz = z.sub(zc);
	const adz = abs(dz);
	const crossValid = x.greaterThan(G.xW).and(x.lessThan(G.xE));
	const avValid = z.lessThan(G.zS).and(z.greaterThan(G.zN));
	const r = G.cornerR;
	const wq = vec2(float(r).sub(ax.sub(G.avHalf)), float(r).sub(adz.sub(G.crHalf)));
	const cdRound = length(max(wq, 0)).add(min(max(wq.x, wq.y), 0)).sub(r);
	const cd = select(crossValid, select(avValid, cdRound, float(G.crHalf).sub(adz)), float(G.avHalf).sub(ax)).toVar("gCd");
	const inAv = B$1(ax.lessThan(G.avHalf).and(z.lessThan(G.zS + 120)).and(z.greaterThan(G.zN - 200)));
	const inCr = B$1(adz.lessThan(G.crHalf).and(crossValid));
	const road = max(inAv, inCr).toVar();
	const curbed = B$1(avValid.or(crossValid.and(adz.lessThan(G.crHalf + .5)))).mul(B$1(ax.lessThan(G.avHalf + .5).or(crossValid))).mul(road);
	const isAvF = B$1(float(G.avHalf).sub(ax).greaterThanEqual(float(G.crHalf).sub(adz)).or(crossValid.not())).toVar();
	const across = mix(dz, x, isAvF);
	const along = mix(x, z, isAvF);
	const lr = mix(adz.sub(2.5), fract(ax.div(3)).mul(3).sub(1.5), isAvF).toVar();
	const tA = hexTaps(P.div(1.7), {
		scale: .42,
		sharp: 5
	});
	const sA = hexSample(tA, T.asphaltA.c, T.asphaltA.n);
	const tB = hexTaps(P.div(2.4).add(vec2(13.1, 7.7)), {
		scale: .38,
		sharp: 5
	});
	const sB = hexSample(tB, T.asphaltB.c, T.asphaltB.n);
	sB.color = sB.color.mul(.78);
	const macro = fbm(P.mul(.028), 3).toVar();
	const macro2 = fbm(P.mul(.11).add(9.7), 3).toVar();
	const old = smoothstep(.38, .66, macro.add(macro2.sub(.5).mul(.35))).toVar();
	let albedo = mix(sA.color, sB.color.mul(.82), old);
	let nxy = mix(sA.nxy, sB.nxy, old).mul(.85);
	const hAsph = mix(sA.h, sB.h, old).toVar();
	albedo = albedo.mul(mix(.8, 1.12, macro2)).mul(mix(1, .86, smoothstep(.55, .8, fbm(P.mul(.45).add(3.3), 2))));
	let rough = mix(.86, .66, hAsph);
	let porosity = float(.85);
	let metal = float(0);
	const wheel = exp(sq(abs(lr).sub(.85)).mul(-1 / .1152)).mul(road).toVar();
	const oilN = fbm(vec2(lr.mul(2.2), along.mul(.16)).add(5.1), 3);
	const oil = exp(sq(lr).mul(-1 / .18)).mul(smoothstep(.5, .78, oilN)).mul(road).toVar();
	albedo = albedo.mul(mix(1, .8, wheel)).mul(mix(1, .55, oil));
	rough = mix(rough, rough.mul(.8), wheel);
	rough = mix(rough, float(.35), oil);
	porosity = mix(porosity, float(.2), oil);
	const cellL = 19;
	const pc = floor(along.div(cellL));
	const ph = hash23(vec2(pc, isAvF.mul(7).add(zc.mul(.01))));
	const ph2 = hash23(vec2(pc.add(91), isAvF.add(3)));
	const pU = ph.x.sub(.5).mul(mix(7, 8, isAvF));
	const pHalf = vec2(ph.y.mul(1.6).add(.55), ph2.x.mul(3.4).add(.7));
	const pV = pc.mul(cellL).add(cellL * .5).add(ph.z.sub(.5).mul(10));
	const pSd = sdBox2(vec2(across.sub(pU), along.sub(pV)), pHalf);
	const pExists = step(.45, ph2.y).mul(road);
	const trU = mix(float(-2.2), float(3.6), step(.5, ph2.z));
	const trSd = sdBox2(vec2(across.sub(trU), along.sub(pc.mul(cellL).add(cellL / 2))), vec2(.32, 9.8));
	const trExists = step(.72, hash21(vec2(floor(along.div(57)), isAvF.add(11)))).mul(road);
	const patchSd = min(select(pExists.greaterThan(.5), pSd, float(99)), select(trExists.greaterThan(.5), trSd, float(99))).toVar();
	const patchIn = aaStep(patchSd.negate());
	const seamWob = vnoise(P.mul(6)).sub(.5).mul(.03);
	const patchSeam = aaBand(patchSd.add(seamWob), .03).toVar();
	const patchTone = mix(.38, .6, hash21(vec2(pc, 2)));
	albedo = mix(albedo, sB.color.mul(patchTone).mul(vec3(.95, .97, 1)), patchIn.mul(.85));
	rough = mix(rough, float(.8), patchIn.mul(.5));
	const warp = vec2(fbm(P.mul(.31), 2), fbm(P.mul(.31).add(4.4), 2)).sub(.5).mul(2.4);
	const tn = fbm(P.mul(.16).add(warp.mul(.3)), 3);
	const snake = aaBand(tn.sub(.5), .0065).mul(smoothstep(.52, .68, fbm(P.mul(.045).add(2.2), 2))).mul(road);
	const tar = max(snake, patchSeam).toVar();
	const wn = mx_worley_noise_vec2(P.mul(.95).add(warp.mul(.35)));
	const crackE = wn.y.sub(wn.x);
	const crackZone = smoothstep(.6, .78, old.mul(.6).add(fbm(P.mul(.07).add(8), 2).mul(.6))).mul(road).mul(patchIn.oneMinus());
	const crack = smoothstep(.05, 0, crackE).mul(crackZone).toVar();
	albedo = mix(albedo, vec3(.018, .017, .016), tar.mul(.92));
	albedo = albedo.mul(mix(1, .35, crack));
	rough = mix(rough, float(.32), tar);
	porosity = mix(porosity, float(.05), tar);
	nxy = mix(nxy, nxy.mul(.2), tar);
	const wear = texture(T.paintWear.c, P.div(1.35)).r;
	const sAv = adz.sub(G.crHalf);
	const apprAv = B$1(x.lessThan(0).and(dz.greaterThan(0)).or(x.greaterThan(0).and(dz.lessThan(0))));
	const avLines = B$1(sAv.greaterThan(6.4)).mul(inAv).mul(isAvF);
	const centerY = aaBand(ax.sub(.17), .065).mul(avLines);
	const solidZone = B$1(sAv.lessThan(32));
	const dashA = B$1(fract(z.div(10)).lessThan(.5));
	const laneLn = aaBand(ax.sub(3), .075).mul(avLines);
	const laneY = laneLn.mul(solidZone);
	const laneW = laneLn.mul(solidZone.oneMinus()).mul(dashA);
	const edgeA = aaBand(ax.sub(G.avHalf - .55), .075).mul(avLines);
	const zebraA = stripe(x.add(.225), .9, .5).mul(B$1(sAv.greaterThan(1).and(sAv.lessThan(5)).and(ax.lessThan(5.4)))).mul(inAv);
	const stopA = aaBand(sAv.sub(6), .225).mul(apprAv).mul(B$1(ax.greaterThan(.35).and(ax.lessThan(G.avHalf - .45)))).mul(inAv);
	const outer = B$1(ax.greaterThan(3));
	const laneC = sign(x).mul(mix(1.5, 4.5, outer));
	const uRaw = select(x.lessThan(0), x.sub(laneC), laneC.sub(x));
	const sl = (a, b) => B$1(sAv.greaterThanEqual(a).and(sAv.lessThan(b)));
	const slots = [
		[
			8,
			5,
			1.7,
			null
		],
		[
			25,
			3.6,
			1.5,
			GLYPH.DIAMOND
		],
		[
			44,
			4.5,
			2.1,
			GLYPH.SPEED
		],
		[
			55,
			3.6,
			1.5,
			GLYPH.DIAMOND
		],
		[
			80,
			5.5,
			2.3,
			GLYPH.BUS
		]
	];
	let s0 = float(-100), sLen = float(1), sW = float(1), sCell = float(0), sOk = float(0);
	for (const [a, len, w, cell] of slots) {
		const inS = sl(a, a + len);
		const c = cell === null ? mix(float(GLYPH.ARROW_R), float(GLYPH.ARROW_L), outer) : float(cell);
		const ok = cell === GLYPH.BUS ? outer : float(1);
		s0 = mix(s0, float(a), inS);
		sLen = mix(sLen, float(len), inS);
		sW = mix(sW, float(w), inS);
		sCell = mix(sCell, c, inS);
		sOk = mix(sOk, ok, inS);
	}
	const gu = uRaw.div(sW).add(.5);
	const gv = s0.add(sLen).sub(sAv).div(sLen);
	const gIn = B$1(gu.greaterThan(0).and(gu.lessThan(1)).and(gv.greaterThan(0)).and(gv.lessThan(1))).mul(sOk).mul(apprAv).mul(avLines);
	const glyphA = texture(atlas, vec2(sCell.add(clamp(gu, .01, .99)).div(6), clamp(gv, .005, .995))).r.mul(gIn);
	const sCr = ax.sub(G.avHalf);
	const apprCr = B$1(x.lessThan(0).and(dz.lessThan(0)).or(x.greaterThan(0).and(dz.greaterThan(0))));
	const crLines = B$1(sCr.greaterThan(6.4)).mul(inCr).mul(isAvF.oneMinus());
	const centerC = aaBand(dz, .075).mul(crLines).mul(B$1(fract(x.div(9)).lessThan(.55)));
	const edgeC = aaBand(adz.sub(G.crHalf - .45), .07).mul(crLines);
	const zebraC = stripe(dz.add(.225), .9, .5).mul(B$1(sCr.greaterThan(1).and(sCr.lessThan(5)).and(adz.lessThan(4.4)))).mul(inCr);
	const stopC = aaBand(sCr.sub(6), .225).mul(apprCr).mul(B$1(adz.greaterThan(.2).and(adz.lessThan(G.crHalf - .4)))).mul(inCr);
	const laneCC = sign(dz).mul(2.5);
	const uC = select(x.lessThan(0), dz.sub(laneCC), laneCC.sub(dz)).div(2.6).add(.5);
	const vC = float(12.6).sub(sCr).div(5);
	const gInC = B$1(uC.greaterThan(0).and(uC.lessThan(1)).and(vC.greaterThan(0)).and(vC.lessThan(1))).mul(apprCr).mul(inCr);
	const glyphC = texture(atlas, vec2(float(GLYPH.STOP).add(clamp(uC, .01, .99)).div(6), clamp(vC, .005, .995))).r.mul(gInC);
	const whiteRaw = max(max(max(laneW, edgeA), max(zebraA, stopA)), max(max(glyphA, glyphC), max(max(centerC, edgeC), max(zebraC, stopC))));
	const yellowRaw = max(centerY, laneY);
	const fresh = hash21(vec2(floor(along.div(23)), zc.add(isAvF.mul(5))));
	const grit = fbm(P.mul(3.1).add(2), 3);
	const keep = smoothstep(.4, .62, wear.mul(.9).add(fresh.mul(.38)).add(grit.sub(.5).mul(.5)).sub(wheel.mul(.3)).sub(crack));
	const white = whiteRaw.mul(keep).mul(mix(.72, 1, fresh)).toVar();
	const yellow = yellowRaw.mul(keep).toVar();
	const paint = max(white, yellow).toVar();
	const paintCol = mix(vec3(.6, .6, .57), vec3(.6, .36, .06), step(white, yellow.sub(.001)));
	albedo = mix(albedo, paintCol.mul(mix(.55, 1, wear)).mul(mix(.7, 1, grit)), paint.mul(.93));
	rough = mix(rough, float(.62), paint);
	porosity = mix(porosity, float(.18), paint);
	nxy = mix(nxy, nxy.mul(.25), paint);
	const gutter = aaStep(float(.34).sub(cd)).mul(aaStep(cd.add(.02))).mul(curbed).toVar();
	const gTex = texture(T.concrete.c, vec2(along.div(1.4), cd.div(1.4).add(across.mul(0)))).rgb;
	const gN = texture(T.concrete.n, vec2(along.div(1.4), cd.div(1.4))).rg.mul(2).sub(1);
	const gJoint = aaBand(fract(along.div(1)).sub(.5).abs().sub(.5), .006);
	const gutCol = gTex.mul(vec3(.55, .55, .56)).mul(mix(1, .4, gJoint)).mul(mix(.55, 1, smoothstep(0, .12, cd)));
	albedo = mix(albedo, gutCol, gutter);
	rough = mix(rough, float(.75), gutter);
	nxy = mix(nxy, gN.mul(.5), gutter);
	albedo = albedo.mul(mix(.55, 1, smoothstep(0, .3, cd).max(curbed.oneMinus())));
	const dc = floor(along.div(15));
	const dLocal = along.sub(dc.mul(15).add(7.5));
	const grateIn = B$1(abs(dLocal).lessThan(.3).and(cd.greaterThan(.025)).and(cd.lessThan(.33))).mul(gutter).toVar();
	const gUV = vec2(cd.sub(.025).div(.30500000000000005), dLocal.div(.6).add(.5));
	const grC = texture(T.grate.c, gUV).rgb;
	const grN = texture(T.grate.n, gUV);
	const hole = smoothstep(.12, .05, luma(grC)).mul(grateIn);
	albedo = mix(albedo, mix(grC.mul(.9), vec3(.004), hole), grateIn);
	rough = mix(rough, mix(float(.42), float(.9), hole), grateIn);
	metal = mix(metal, float(.75).mul(hole.oneMinus()), grateIn);
	nxy = mix(nxy, grN.rg.mul(2).sub(1).mul(.9), grateIn);
	porosity = mix(porosity, float(0), grateIn);
	const mCellA = floor(z.div(23));
	const mhA = hash23(vec2(mCellA, 5.3));
	const mcA = vec2(floor(mhA.x.mul(4)).mul(3).sub(4.5).add(mhA.y.sub(.5).mul(.7)), mCellA.mul(23).add(4).add(mhA.z.mul(15)));
	const mExA = step(.3, hash21(vec2(mCellA, 9.1)));
	const mCellC = floor(x.div(23));
	const mhC = hash23(vec2(mCellC, zc.mul(.1).add(1.7)));
	const mcC = vec2(mCellC.mul(23).add(4).add(mhC.z.mul(15)), zc.add(mix(-2.5, 2.5, step(.5, mhC.x))).add(mhC.y.sub(.5).mul(.8)));
	const mExC = step(.4, hash21(vec2(mCellC, zc)));
	const dA = select(mExA.greaterThan(.5), length(P.sub(mcA)), float(99));
	const dC = select(mExC.greaterThan(.5), length(P.sub(mcC)), float(99));
	const useA = B$1(dA.lessThan(dC));
	const mc = mix(mcC, mcA, useA);
	const md = min(dA, dC);
	const mR = .33;
	const mRot = hash21(mc.mul(1.3)).mul(6.283);
	const ml = P.sub(mc);
	const mUV = vec2(ml.x.mul(cos(mRot)).sub(ml.y.mul(sin(mRot))), ml.x.mul(sin(mRot)).add(ml.y.mul(cos(mRot)))).div(mR * 2).add(.5);
	const mC = texture(T.manhole.c, mUV).rgb;
	const mN = texture(T.manhole.n, mUV);
	const mIn = aaStep(float(mR).sub(md)).mul(road).toVar();
	const mGap = aaBand(md.sub(mR), .008).mul(road);
	const collarSd = sdBox2(ml, vec2(.62));
	const collar = aaStep(collarSd.negate()).mul(road).mul(mIn.oneMinus());
	albedo = mix(albedo, sB.color.mul(.6), collar.mul(.8));
	albedo = mix(albedo, vec3(.006), aaBand(collarSd, .02).mul(road).mul(.85));
	albedo = mix(albedo, mC.mul(.85), mIn);
	albedo = mix(albedo, vec3(.003), mGap);
	rough = mix(rough, mix(float(.55), float(.3), mN.b), mIn);
	metal = mix(metal, mix(float(.55), float(.9), mN.b), mIn);
	nxy = mix(nxy, mN.rg.mul(2).sub(1), mIn);
	porosity = mix(porosity, float(0), mIn);
	const pn = fbm(P.mul(.2).add(3.1), 4).add(fbm(P.mul(.95).add(1.3), 2).sub(.5).mul(.22));
	const gutterProx = smoothstep(1.4, 0, cd).mul(curbed);
	const crownDry = smoothstep(4.5, 0, abs(across)).mul(road).mul(.07);
	const level = pn.add(wheel.mul(.11)).add(gutterProx.mul(.26)).add(crack.mul(.06)).add(patchSeam.mul(.05)).sub(crownDry).sub(hAsph.sub(.5).mul(.06)).toVar();
	const puddle = smoothstep(.672, .686, level).mul(grateIn.oneMinus()).toVar();
	const flowT = wetUniforms.time.mul(1.4);
	const fq = vec2(cd.mul(14), along.mul(2.5).sub(flowT.mul(2)));
	const fl = vec2(vnoise(fq).sub(.5), vnoise(fq.add(vec2(5.2, 1.3)).mul(1.7)).sub(.5)).mul(.25);
	const flowN = vec2(mix(fl.y, fl.x, isAvF), mix(fl.x, fl.y, isAvF)).mul(gutter);
	const gutterWater = gutter.mul(smoothstep(.35, .55, fbm(vec2(along.mul(.08), 1), 2).add(.15))).mul(grateIn.oneMinus());
	const pudAll = max(puddle, gutterWater.mul(.9));
	const rip = rainRipples(P).add(flowN.mul(gutterWater));
	const microR = fbm(P.mul(1.9).add(7), 2);
	rough = rough.mul(mix(.75, 1.25, microR));
	const dryVar = smoothstep(.35, .7, fbm(P.mul(.06).add(21), 3)).mul(.3);
	const L = wetLayer({
		albedo,
		roughness: rough,
		nxy,
		porosity,
		puddle: pudAll,
		ripple: rip,
		filmRipple: .07,
		wetness: wetUniforms.wetness.mul(float(1).sub(dryVar)),
		film: [.24, .04]
	});
	m.colorNode = L.albedo;
	m.roughnessNode = clamp(L.roughness, .012, 1);
	m.metalnessNode = metal.mul(mix(1, .6, L.puddle));
	m.normalNode = upNormalToView(L.nxy);
	m.userData.debug = {
		paint,
		white,
		yellow,
		whiteRaw,
		keep,
		puddle,
		cd,
		road,
		gutter,
		avLines,
		centerY,
		isAvF,
		inAv
	};
	return m;
}
//#endregion
//#region src/systems/ground/surfaces.js
var B = (c) => select(c, float(1), float(0));
function sidewalkMaterial(T) {
	const m = new MeshStandardNodeMaterial({ name: "ground.sidewalk" });
	const P = positionWorld.xz;
	const x = P.x, z = P.y, ax = abs(x);
	const zs = G.crossZ;
	const zc = select(z.greaterThan((zs[0] + zs[1]) / 2), float(zs[0]), select(z.greaterThan((zs[1] + zs[2]) / 2), float(zs[1]), float(zs[2])));
	const dz = z.sub(zc), adz = abs(dz);
	const onAv = B(ax.lessThan(G.avHalf + G.avSide + .3));
	const w = P.div(.3);
	const jw = floor(w.y);
	const off = mod(jw, 2).mul(.5);
	const iw = floor(w.x.sub(off));
	const local = vec2(fract(w.x.sub(off)), fract(w.y));
	const th = hash23(vec2(iw, jw).add(.37));
	const ri = floor(th.x.mul(8)), rj = floor(th.y.mul(8));
	const offT = select(mod(rj, 2).greaterThan(.5), float(0), float(.5));
	const tuv = vec2(ri.add(offT).add(local.x).div(8), rj.add(local.y).div(8));
	const gdx = dFdx(w).div(8), gdy = dFdy(w).div(8);
	const S = pairSampleGrad(T.sidewalk.c, T.sidewalk.n, tuv, gdx, gdy);
	const th2 = hash23(vec2(iw, jw).add(11.3));
	let albedo = S.color.mul(mix(.62, .78, th2.x)).mul(mix(.88, 1.06, fbm(P.mul(.18), 2)));
	const front = smoothstep(G.avHalf + 2.5, G.avHalf + G.avSide, ax).mul(onAv);
	albedo = albedo.mul(mix(1, .72, front)).mul(mix(1, .75, smoothstep(.55, .8, fbm(P.mul(.6).add(4), 3))));
	const jointT = smoothstep(.32, .12, S.h);
	albedo = albedo.mul(mix(float(1), float(.4), jointT));
	let nxy = S.nxy.mul(.9).add(th2.yz.sub(.5).mul(.035));
	let rough = mix(float(.78), float(.9), jointT);
	let porosity = mix(float(.65), float(.9), jointT);
	const lineAv = B(ax.greaterThan(7.8).and(ax.lessThan(8.1))).mul(onAv).mul(B(adz.greaterThan(G.crHalf + .3)));
	const lineCr = B(adz.greaterThan(6.6).and(adz.lessThan(6.9)).and(ax.greaterThan(G.avHalf + G.avSide)));
	const dotsAv = B(ax.greaterThan(6.2).and(ax.lessThan(6.8)).and(adz.greaterThan(6.2)).and(adz.lessThan(9.8)));
	const dotsCr = B(ax.greaterThan(7.2).and(ax.lessThan(10.8)).and(adz.greaterThan(5.2)).and(adz.lessThan(5.8)));
	const dots = max(dotsAv, dotsCr);
	const tact = max(max(lineAv, lineCr), dots).toVar();
	const tlAv = vec2(ax.sub(7.8).div(.3), fract(z.div(.3)));
	const tlCr = vec2(adz.sub(6.6).div(.3), fract(x.div(.3)));
	const tlD = vec2(fract(x.div(.3)), fract(z.div(.3)));
	const tl = select(dots.greaterThan(.5), tlD, select(lineAv.greaterThan(.5), tlAv, tlCr));
	const tid = floor(select(lineAv.greaterThan(.5), vec2(7, z.div(.3)), select(lineCr.greaterThan(.5), vec2(x.div(.3), 3), P.div(.3))));
	const tuvT = floor(hash23(tid).xy.mul(2)).add(vec2(.03).add(clamp(tl, 0, 1).mul(.94))).mul(.5);
	const tdx = dFdx(P).div(.6), tdy = dFdy(P).div(.6);
	const TL = pairSampleGrad(T.tactLine.c, T.tactLine.n, tuvT, tdx, tdy);
	const TD = pairSampleGrad(T.tactDots.c, T.tactDots.n, tuvT, tdx, tdy);
	const tCol = mix(TL.color, TD.color, dots).mul(mix(.55, .75, hash21(tid)));
	const tN = mix(TL.nxy, TD.nxy, dots);
	const tJoint = max(aaBand(tl.x.sub(.5), .47).oneMinus(), aaBand(tl.y.sub(.5), .47).oneMinus());
	albedo = mix(albedo, mix(tCol, vec3(.03, .025, .02), tJoint), tact);
	nxy = mix(nxy, tN.mul(2.2), tact);
	rough = mix(rough, float(.62), tact);
	porosity = mix(porosity, float(.3), tact);
	const pn = fbm(P.mul(.33).add(1.7), 3);
	const sunk = th2.z.mul(.25);
	const level = pn.add(sunk).add(jointT.mul(.08)).sub(tact.mul(.1));
	const puddle = smoothstep(.74, .79, level).add(jointT.mul(.35)).min(1);
	const rip = rainRipples(P);
	const L = wetLayer({
		albedo,
		roughness: rough,
		nxy,
		porosity,
		puddle,
		ripple: rip,
		filmRipple: .12,
		film: [.3, .05]
	});
	m.colorNode = L.albedo;
	m.roughnessNode = clamp(L.roughness, .015, 1);
	m.metalnessNode = float(0);
	m.normalNode = upNormalToView(L.nxy);
	return m;
}
function curbMaterial(T) {
	const m = new MeshStandardNodeMaterial({ name: "ground.curb" });
	const U = uv();
	const along = U.x, prof = U.y;
	const blockLen = 1;
	const bi = floor(along.div(blockLen));
	const bh = hash23(vec2(bi, 3.3));
	const t = vec2(along.add(bh.x.mul(37)), prof.add(bh.y.mul(11))).div(.8);
	const c = texture(T.granite.c, t).rgb;
	const n = texture(T.granite.n, t);
	const joint = aaBand(fract(along.div(blockLen)).sub(.5).abs().sub(.5), .004);
	const chip = smoothstep(.7, .85, vnoise(vec2(along.mul(9), prof.mul(30))));
	let albedo = c.mul(mix(.5, .7, bh.z)).mul(mix(1, .25, joint)).mul(mix(1, .7, chip));
	albedo = albedo.mul(mix(.4, 1, smoothstep(0, .12, prof)));
	const up = smoothstep(.6, .9, normalWorldGeometry.y);
	const P = positionWorld.xz;
	const L = wetLayer({
		albedo,
		roughness: float(.55).add(n.b.mul(.2)),
		nxy: n.rg.mul(2).sub(1).mul(.5),
		porosity: .35,
		puddle: float(0),
		ripple: rainRipples(P).mul(up),
		filmRipple: .2
	});
	m.colorNode = L.albedo;
	m.roughnessNode = clamp(L.roughness, .03, 1);
	m.metalnessNode = float(0);
	const pert = vec3(L.nxy.x, 0, L.nxy.y).mul(up).add(vec3(0, 1, 0).mul(0));
	m.normalNode = normalize(cameraViewMatrix.mul(vec4(normalWorldGeometry.add(pert), 0)).xyz);
	return m;
}
function promenadeMaterial(T) {
	const m = new MeshStandardNodeMaterial({ name: "ground.promenade" });
	const P = positionWorld.xz;
	const x = P.x, z = P.y;
	const w = vec2(z.div(.8), x.div(.4));
	const jw = floor(w.y);
	const off = mod(jw, 2).mul(.5).add(hash21(vec2(jw, 1)).mul(0));
	const iw = floor(w.x.sub(off));
	const local = vec2(fract(w.x.sub(off)), fract(w.y));
	const id = vec2(iw, jw);
	const h = hash23(id.add(.5));
	const h2 = hash23(id.add(17.1));
	const suv = P.div(1.6).add(h.xy.mul(13));
	const dx = dFdx(P).div(1.6), dy = dFdy(P).div(1.6);
	const S = pairSampleGrad(T.stone.c, T.stone.n, suv, dx, dy);
	const Gr = pairSampleGrad(T.granite.c, T.granite.n, P.div(.7).add(h2.xy.mul(5)), dFdx(P).div(.7), dFdy(P).div(.7));
	const palette = select(h.z.lessThan(.3), vec3(.75, .75, .76), select(h.z.lessThan(.55), vec3(.5, .5, .52), select(h.z.lessThan(.8), vec3(.82, .7, .68), vec3(.62, .6, .58))));
	let albedo = mix(S.color, Gr.color, .55).mul(palette).mul(mix(.55, .75, h2.z));
	const ex = min(local.x, local.x.oneMinus()).mul(.8);
	const ey = min(local.y, local.y.oneMinus()).mul(.4);
	const e = min(ex, ey);
	const joint = smoothstep(.009, .004, e);
	const bevel = smoothstep(0, .02, e);
	albedo = mix(albedo, vec3(.02, .02, .018), joint);
	albedo = albedo.mul(mix(1, .7, smoothstep(.6, .85, fbm(P.mul(.4).add(2), 3))));
	const coping = smoothstep(G.prom.x1 - .6, G.prom.x1 - .58, x);
	albedo = mix(albedo, Gr.color.mul(.42), coping);
	const height = bevel.mul(.004).add(h.x.mul(.003)).add(S.h.mul(.0015));
	let nxy = slopeFromHeight(height, P).negate().mul(1).add(S.nxy.mul(.35)).add(Gr.nxy.mul(.25)).add(h2.xy.sub(.5).mul(.03));
	const rough = mix(float(.72), float(.9), joint);
	const sunk = h.x.mul(.06);
	const level = fbm(P.mul(.3).add(6), 3).add(sunk).add(joint.mul(.25)).sub(coping.mul(.3));
	const puddle = smoothstep(.7, .72, level).add(joint.mul(.5)).min(1);
	const L = wetLayer({
		albedo,
		roughness: rough,
		nxy,
		porosity: .6,
		puddle,
		ripple: rainRipples(P),
		filmRipple: .12,
		film: [.3, .05]
	});
	m.colorNode = L.albedo;
	m.roughnessNode = clamp(L.roughness, .015, 1);
	m.metalnessNode = float(0);
	m.normalNode = upNormalToView(L.nxy);
	return m;
}
function alleyMaterial(T) {
	const m = new MeshStandardNodeMaterial({ name: "ground.alley" });
	const P = positionWorld.xz;
	const x = P.x;
	const dz = P.y.sub(G.alley.z);
	const adz = abs(dz);
	const a = texture(T.alley.c, P.div(2.6)).rgb;
	const an = texture(T.alley.n, P.div(2.6));
	const ct = hexSample(hexTaps(P.div(1.8), { scale: .4 }), T.concrete.c, T.concrete.n);
	const mixc = smoothstep(.45, .6, fbm(P.mul(.12).add(3), 3));
	let albedo = mix(a, ct.color.mul(.55), mixc.mul(.6)).mul(.62);
	let nxy = mix(an.rg.mul(2).sub(1), ct.nxy, mixc.mul(.6));
	const hh = mix(an.b, ct.h, mixc.mul(.6));
	const wall = smoothstep(G.alley.half - .7, G.alley.half, adz);
	const drip = aaBand(adz.sub(G.alley.half - .35), .12).mul(smoothstep(.3, .6, vnoise(vec2(x.mul(1.3), .5))));
	albedo = albedo.mul(mix(1, .45, wall)).mul(mix(.75, 1.1, fbm(P.mul(.5), 3)));
	const ch = aaBand(dz, .15);
	const lid = floor(x.div(.5));
	const lidJ = aaBand(fract(x.div(.5)).sub(.5).abs().sub(.5), .01);
	const slots = aaBand(fract(dz.div(.05).add(.5)).sub(.5), .18).mul(B(abs(fract(x.div(.5)).sub(.5)).lessThan(.38)));
	const chCol = mix(vec3(.05, .048, .045).mul(mix(.8, 1.3, hash21(vec2(lid, 2)))), vec3(.003), max(lidJ, slots.mul(B(adz.lessThan(.1)))));
	albedo = mix(albedo, chCol, ch);
	let rough = mix(float(.8), float(.5), hh.oneMinus().mul(.3));
	rough = mix(rough, float(.4), ch);
	const metal = ch.mul(.6);
	const level = fbm(P.mul(.4).add(9), 3).add(hh.oneMinus().mul(.1)).add(drip.mul(.25)).add(smoothstep(.6, 0, adz).mul(.06));
	const puddle = smoothstep(.66, .71, level);
	const L = wetLayer({
		albedo,
		roughness: rough,
		nxy: nxy.mul(.9),
		porosity: .75,
		puddle,
		ripple: rainRipples(P),
		filmRipple: .2
	});
	m.colorNode = L.albedo;
	m.roughnessNode = clamp(L.roughness, .015, 1);
	m.metalnessNode = metal;
	m.normalNode = upNormalToView(L.nxy);
	return m;
}
function wallMaterial(T) {
	const m = new MeshStandardNodeMaterial({ name: "ground.embankment" });
	const P = positionWorld;
	const u = P.z, v = P.y;
	const w = vec2(u.div(1.2), v.div(.5));
	const jw = floor(w.y);
	const iw = floor(w.x.sub(mod(jw, 2).mul(.5)));
	const h = hash21(vec2(iw, jw));
	const c = texture(T.granite.c, vec2(u, v).div(1.1).add(h)).rgb;
	const lx = fract(w.x.sub(mod(jw, 2).mul(.5))), ly = fract(w.y);
	const joint = max(smoothstep(.02, 0, min(lx, lx.oneMinus())), smoothstep(.04, 0, min(ly, ly.oneMinus())));
	const algae = smoothstep(-1.2, -2.8, v).mul(.7);
	m.colorNode = c.mul(mix(.28, .42, h)).mul(mix(1, .2, joint)).mul(mix(vec3(1), vec3(.45, .55, .4), algae));
	m.roughnessNode = mix(float(.18), float(.5), joint);
	m.metalnessNode = float(0);
	return m;
}
//#endregion
//#region src/systems/ground/decals.js
function mulberry32(a) {
	return () => {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
var LITTER = {
	butts: {
		cell: 0,
		size: .17
	},
	news: {
		cell: 1,
		size: .55
	},
	cup: {
		cell: 2,
		size: .15
	},
	leaves: {
		cell: 4,
		size: .3
	},
	receipt: {
		cell: 6,
		size: .17
	},
	bag: {
		cell: 7,
		size: .42
	},
	card: {
		cell: 8,
		size: .55
	},
	caps: {
		cell: 9,
		size: .075
	},
	straw: {
		cell: 10,
		size: .22
	},
	wrap: {
		cell: 11,
		size: .24
	},
	flyer: {
		cell: 12,
		size: .3
	},
	leaf: {
		cell: 14,
		size: .13
	},
	tissue: {
		cell: 15,
		size: .15
	}
};
function decalMaterial(texA, texN, { petals = false } = {}) {
	const m = new MeshStandardNodeMaterial({
		name: petals ? "ground.petals" : "ground.litter",
		alphaTest: .5,
		side: 2
	});
	m.polygonOffset = true;
	m.polygonOffsetFactor = -2;
	m.polygonOffsetUnits = -4;
	const cell = attribute("aCell", "vec2");
	const auv = uv().add(cell).div(4);
	const c = texture(texA, auv);
	const n = texture(texN, auv);
	const P = positionWorld.xz;
	const tint = attribute("aTint", "float");
	const albedo = c.rgb.mul(petals ? mix(.8, 1.1, tint) : mix(.7, 1, tint));
	const L = wetLayer({
		albedo,
		roughness: float(petals ? .5 : .7),
		nxy: n.rg.mul(2).sub(1).mul(petals ? .3 : .8),
		porosity: petals ? .2 : .45,
		puddle: float(0),
		ripple: rainRipples(P),
		filmRipple: .1
	});
	m.colorNode = L.albedo;
	m.opacityNode = c.a;
	m.roughnessNode = clamp(L.roughness, .05, 1);
	m.metalnessNode = float(0);
	m.normalNode = upNormalToView(L.nxy);
	return m;
}
function makeInstanced(items, mat) {
	const g = new PlaneGeometry(1, 1);
	g.rotateX(-Math.PI / 2);
	const mesh = new InstancedMesh(g, mat, items.length);
	const cells = new Float32Array(items.length * 2), tints = new Float32Array(items.length);
	const m4 = new Matrix4(), q = new Quaternion(), s = new Vector3(), p = new Vector3();
	const e = new Euler();
	items.forEach((it, i) => {
		e.set(it.tilt || 0, it.rot, 0, "YXZ");
		q.setFromEuler(e);
		s.set(it.size * (it.sx || 1), 1, it.size);
		p.set(it.x, it.y, it.z);
		m4.compose(p, q, s);
		mesh.setMatrixAt(i, m4);
		cells[i * 2] = it.cell % 4;
		cells[i * 2 + 1] = 3 - Math.floor(it.cell / 4);
		tints[i] = it.tint;
	});
	g.setAttribute("aCell", new InstancedBufferAttribute(cells, 2));
	g.setAttribute("aTint", new InstancedBufferAttribute(tints, 1));
	mesh.instanceMatrix.needsUpdate = true;
	mesh.frustumCulled = false;
	mesh.receiveShadow = true;
	return mesh;
}
async function buildDecals(ctx, T) {
	const grp = new Group();
	grp.name = "ground.decals";
	const [lA, lN, pA, pN] = await Promise.all([
		ctx.assets.texture("textures/ground/litter_atlas_a.png", { srgb: true }),
		ctx.assets.texture("textures/ground/litter_atlas_n.png", { srgb: false }),
		ctx.assets.texture("textures/ground/petals_atlas_a.png", { srgb: true }),
		ctx.assets.texture("textures/ground/petals_atlas_n.png", { srgb: false })
	]);
	const rnd = mulberry32(27149);
	const pick = (table) => {
		let t = 0;
		for (const [, w] of table) t += w;
		let r = rnd() * t;
		for (const [k, w] of table) {
			r -= w;
			if (r <= 0) return k;
		}
		return table[0][0];
	};
	const items = [];
	let k = 0;
	const put = (type, x, z, extra = {}) => {
		const L = LITTER[type];
		const sc = L.size * (.8 + rnd() * .45);
		items.push({
			x,
			z,
			y: heightAt(x, z) + .004 + k++ % 7 * 6e-4,
			rot: rnd() * Math.PI * 2,
			size: sc,
			cell: L.cell,
			tint: rnd(),
			...extra
		});
	};
	const gutterMix = [
		["butts", 5],
		["leaf", 4],
		["leaves", 2],
		["receipt", 2],
		["caps", 2],
		["tissue", 2],
		["wrap", 1.5],
		["straw", 1],
		["cup", 1],
		["news", .7],
		["flyer", .8]
	];
	const walkMix = [
		["butts", 6],
		["leaf", 3],
		["receipt", 1.5],
		["flyer", 1.2],
		["tissue", 1],
		["caps", 1],
		["news", .4],
		["straw", .6]
	];
	const alleyMix = [
		["butts", 5],
		["card", 1.5],
		["news", 1.5],
		["bag", 1],
		["leaves", 2],
		["leaf", 2],
		["tissue", 1.5],
		["cup", 1],
		["receipt", 1],
		["flyer", 1],
		["wrap", 1]
	];
	for (let i = 0; i < 2400; i++) {
		const side = rnd() < .5 ? -1 : 1;
		const z = G.zS - rnd() * (G.zS - G.zN);
		const off = Math.pow(rnd(), 1.8) * .9 + .04;
		const x = side * (G.avHalf - off);
		if (curbDist(x, z) < .02) continue;
		put(pick(gutterMix), x, z);
	}
	for (const zc of G.crossZ) for (let i = 0; i < 500; i++) {
		const side = rnd() < .5 ? -1 : 1;
		const x = G.xW + rnd() * (G.xE - G.xW);
		const z = zc + side * (G.crHalf - (Math.pow(rnd(), 1.8) * .9 + .04));
		if (curbDist(x, z) < .02) continue;
		put(pick(gutterMix), x, z);
	}
	for (let i = 0; i < 1800; i++) {
		const side = rnd() < .5 ? -1 : 1;
		const z = G.zS - rnd() * (G.zS - G.zN);
		const x = side * (rnd() < .6 ? G.avHalf + G.avSide - .65 - Math.pow(rnd(), 2) * 1.2 : G.avHalf + .3 + rnd() * (G.avSide - 1));
		put(pick(walkMix), x, z);
	}
	for (let i = 0; i < 500; i++) {
		const z = G.zS - rnd() * (G.zS - G.zN);
		const x = (rnd() * 2 - 1) * (G.avHalf - .3);
		put(pick([
			["leaf", 3],
			["receipt", 1],
			["news", .5],
			["flyer", .5],
			["butts", 1]
		]), x, z);
	}
	const al = G.alley;
	for (let i = 0; i < 1400; i++) {
		const x = al.x1 - rnd() * (al.x1 - al.x0);
		if (x < al.stairs.xStart && x > al.stairs.xEnd) continue;
		const zz = rnd() < .7 ? (rnd() < .5 ? -1 : 1) * (al.half - .08 - Math.pow(rnd(), 2) * .9) : (rnd() * 2 - 1) * (al.half - .2);
		put(pick(alleyMix), x, al.z + zz);
	}
	grp.add(makeInstanced(items, decalMaterial(lA, lN)));
	const petals = [];
	const pr = G.prom;
	const clusters = [];
	for (let i = 0; i < 420; i++) clusters.push([
		pr.x0 + 1 + rnd() * (pr.x1 - pr.x0 - 1.5),
		pr.z1 - rnd() * (pr.z1 - pr.z0),
		.4 + rnd() * 1.8
	]);
	for (let i = 0; i < 52e3; i++) {
		let x, z;
		if (rnd() < .72) {
			const c = clusters[Math.floor(rnd() * clusters.length)];
			const a = rnd() * Math.PI * 2, r = Math.sqrt(-2 * Math.log(rnd() + 1e-6)) * c[2] * .5;
			x = c[0] + Math.cos(a) * r;
			z = c[1] + Math.sin(a) * r * 1.6;
		} else {
			x = pr.x0 + Math.pow(rnd(), .6) * (pr.x1 - pr.x0);
			z = pr.z1 - rnd() * (pr.z1 - pr.z0);
		}
		if (x < pr.x0 + .05 || x > pr.x1 - .05) continue;
		const cell = Math.floor(rnd() * 16);
		petals.push({
			x,
			z,
			y: pr.y + .003 + i % 5 * 5e-4,
			rot: rnd() * Math.PI * 2,
			size: .045 + rnd() * .035,
			cell,
			tint: rnd()
		});
	}
	grp.add(makeInstanced(petals, decalMaterial(pA, pN, { petals: true })));
	return grp;
}
//#endregion
//#region src/systems/ground/index.js
var TEX = "textures/ground/";
async function loadTextures(ctx) {
	const names = [
		"asphalt_a",
		"asphalt_b",
		"concrete",
		"granite",
		"alley_pavers",
		"paint_wear",
		"sidewalk_tiles",
		"stone_pavers",
		"tactile_dots",
		"tactile_paving",
		"manhole",
		"drain_grate"
	];
	const fallback = new DataTexture(new Uint8Array([
		128,
		128,
		128,
		255
	]), 1, 1);
	fallback.needsUpdate = true;
	const out = {};
	await Promise.all(names.map(async (n) => {
		const [c, nm] = await Promise.all([ctx.assets.texture(`${TEX}${n}_c.png`, { srgb: true }), ctx.assets.texture(`${TEX}${n}_n.png`, { srgb: false })]);
		out[n] = {
			c: c || fallback,
			n: nm || fallback
		};
	}));
	return {
		asphaltA: out.asphalt_a,
		asphaltB: out.asphalt_b,
		concrete: out.concrete,
		granite: out.granite,
		alley: out.alley_pavers,
		paintWear: out.paint_wear,
		sidewalk: out.sidewalk_tiles,
		stone: out.stone_pavers,
		tactDots: out.tactile_dots,
		tactLine: out.tactile_paving,
		manhole: out.manhole,
		grate: out.drain_grate
	};
}
function addColliders(ctx, geo) {
	const { RAPIER, world } = ctx.physics || {};
	if (!world) return;
	const box = (x0, x1, y0, y1, z0, z1) => {
		world.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).setFriction(.9));
	};
	for (const r of geo.baseRects) box(r.x0, r.x1, -1, 0, r.z0, r.z1);
	box(geo.prom.x0, geo.prom.x1, -1, G.prom.y, geo.prom.z0, geo.prom.z1);
	box(geo.alleyLower.x0, geo.alleyLower.x1, -1, 0, geo.alleyLower.z0, geo.alleyLower.z1);
	box(geo.alleyUpper.x0, geo.alleyUpper.x1, G.alley.stairs.rise - 1, G.alley.stairs.rise, geo.alleyUpper.z0, geo.alleyUpper.z1);
	for (const poly of sidewalkPolys()) {
		const xs = poly.pts.map((p) => p[0]), zs = poly.pts.map((p) => p[1]);
		const side = poly.side;
		const xr = side * G.avHalf, xi = side * (G.avHalf + G.avSide);
		const zHi = Math.max(...zs), zLo = Math.min(...zs);
		box(Math.min(xr, xi), Math.max(xr, xi), -.2, G.curbH, zLo, zHi);
		const xEnd = side > 0 ? Math.max(...xs) : Math.min(...xs);
		const armZ = poly.pts.filter((p) => p[0] === xEnd).map((p) => p[1]).sort((a, b) => a - b);
		for (let i = 0; i + 1 < armZ.length; i += 2) box(Math.min(xi, xEnd), Math.max(xi, xEnd), -.2, G.curbH, armZ[i], armZ[i + 1]);
	}
}
function debugNeon(ctx) {
	const { scene } = ctx;
	const grp = new Group();
	grp.name = "ground.debugNeon";
	const cols = [
		16722541,
		383464,
		16756736,
		13828293,
		65439,
		16738816
	];
	let s = 1;
	const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
	for (let i = 0; i < 26; i++) {
		const side = i % 2 ? 1 : -1;
		const z = 25 - i * 9 - rnd() * 4;
		const c = new Color(cols[Math.floor(rnd() * cols.length)]);
		const h = 2.6 + rnd() * 6;
		const w = .25 + rnd() * 1.5, hh = .6 + rnd() * 2.8;
		const mat = new MeshBasicNodeMaterial({ color: c.clone().multiplyScalar(6) });
		const m = new Mesh(new BoxGeometry(.1, hh, w), mat);
		m.position.set(side * 10.3, h, z);
		grp.add(m);
		const L = new PointLight(c, 18, 16, 2);
		L.position.set(side * 9.6, h, z);
		grp.add(L);
	}
	const fm = new MeshStandardNodeMaterial({
		color: 1381658,
		roughness: .8
	});
	for (const side of [1, -1]) {
		const b = new Mesh(new BoxGeometry(2, 30, 480), fm);
		b.position.set(side * 11.6, 15, -180);
		grp.add(b);
	}
	for (let z = 20; z > -300; z -= 24) for (const side of [1, -1]) {
		const L = new PointLight(16765600, 30, 22, 2);
		L.position.set(side * 6.6, 6.5, z + (side > 0 ? 12 : 0));
		grp.add(L);
		const bulb = new Mesh(new BoxGeometry(.3, .12, .8), new MeshBasicNodeMaterial({ color: new Color(16765600).multiplyScalar(8) }));
		bulb.position.copy(L.position);
		grp.add(bulb);
	}
	scene.add(grp);
	return grp;
}
var ground_default = {
	async init(ctx) {
		const { scene } = ctx;
		const T = await loadTextures(ctx);
		const atlas = buildMarkingAtlas();
		const geo = buildGroundGeometry();
		const mats = {
			road: roadMaterial(T, atlas),
			sidewalk: sidewalkMaterial(T),
			curb: curbMaterial(T),
			promenade: promenadeMaterial(T),
			alley: alleyMaterial(T),
			wall: wallMaterial(T)
		};
		const dbg = new URLSearchParams(location.search).get("gdebug");
		if (dbg && mats.road.userData.debug?.[dbg]) {
			const n = mats.road.userData.debug[dbg];
			mats.road.emissiveNode = vec3(n);
			mats.road.colorNode = vec3(0);
		}
		const group = new Group();
		group.name = "ground";
		const add = (g, m, name) => {
			const mesh = new Mesh(g, m);
			mesh.name = name;
			mesh.receiveShadow = true;
			mesh.castShadow = false;
			mesh.matrixAutoUpdate = false;
			mesh.updateMatrix();
			group.add(mesh);
			return mesh;
		};
		add(geo.base, mats.road, "ground.road");
		add(geo.sidewalk, mats.sidewalk, "ground.sidewalk");
		add(geo.curb, mats.curb, "ground.curb");
		add(geo.alley, mats.alley, "ground.alley");
		add(geo.promenade, mats.promenade, "ground.promenade");
		add(geo.wall, mats.wall, "ground.wall");
		scene.add(group);
		try {
			group.add(await buildDecals(ctx, T));
		} catch (e) {
			console.error("[ground] decals failed", e);
		}
		addColliders(ctx, geo);
		ctx.api.ground = {
			heightAt,
			group,
			materials: mats
		};
		this._group = group;
		this._debugChecked = false;
	},
	update(dt, t, ctx) {
		updateWetUniforms(ctx.weather);
		if (!this._debugChecked) {
			this._debugChecked = true;
			const names = (ctx.engine?.systems || []).map((s) => s.name);
			if (!names.includes("signage") && !names.includes("buildings")) this._debug = debugNeon(ctx);
		}
	}
};
//#endregion
export { ground_default as default };
