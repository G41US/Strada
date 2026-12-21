import { At as positionView, Cn as MeshStandardNodeMaterial, E as cos, Gt as sin, H as hash, I as float, It as reflector, Jt as step, K as instancedBufferAttribute, Kt as smoothstep, L as floor, Mt as pow, N as dot, Ot as positionGeometry, R as fract, S as clamp, W as instanceIndex, X as length, Zt as texture, at as min, b as cameraPosition, en as time, gt as normalMap, h as attribute, jt as positionWorld, kt as positionLocal, ln as vec2, mt as normalGeometry, ot as mix, pt as normalFlat, rn as uniform, rt as max, sn as uv, u as abs, un as vec3, ut as mx_noise_float, xn as MeshBasicNodeMaterial, xt as normalize, yt as normalWorld, z as fwidth } from "./three.tsl-Dun_zG8i.js";
import { A as BufferAttribute, Dt as DynamicDrawUsage, Er as OctahedronGeometry, La as TorusGeometry, Lt as Float32BufferAttribute, Nr as PointLight, O as BoxGeometry, Pt as ExtrudeGeometry, Qt as IcosahedronGeometry, V as ClampToEdgeWrapping, Wr as Quaternion, Z as ConeGeometry, ar as Mesh, ct as CylinderGeometry, fa as Sphere, in as InstancedBufferAttribute, ir as Matrix4, j as BufferGeometry, jr as PlaneGeometry, jt as Euler, no as Vector3, qt as Group, ra as Shape, sn as InstancedMesh, to as Vector2 } from "./three.core-BxItva8t.js";
import { n as mergeGeometries, r as toCreasedNormals } from "./BufferGeometryUtils-CZtzgo-3.js";
import { i as upNormalToView, r as rainRipples } from "./wet-oVgOMK9T.js";
//#region src/systems/landmarks/materials.js
var U = {
	wet: uniform(1),
	lightning: uniform(0)
};
var T = "textures/landmarks/";
async function loadTextures(ctx) {
	const a = ctx.assets;
	const names = [
		"concrete",
		"stonewall",
		"bark"
	];
	const out = {};
	await Promise.all(names.flatMap((n) => [
		a.texture(T + n + ".png", { srgb: true }).then((t) => out[n] = t),
		a.texture(T + n + "_n.png", { srgb: false }).then((t) => out[n + "_n"] = t),
		a.texture(T + n + "_r.png", { srgb: false }).then((t) => out[n + "_r"] = t)
	]).concat([
		a.texture(T + "blossom_cards_a.png", { srgb: true }).then((t) => out.blossom = t),
		a.texture(T + "holo_ads.png", { srgb: true }).then((t) => out.ads = t),
		a.texture(T + "holo_ads2.png", { srgb: true }).then((t) => out.ads2 = t),
		a.texture(T + "holo_ads3.png", { srgb: true }).then((t) => out.ads3 = t),
		a.texture(T + "petals_a.png", { srgb: true }).then((t) => out.petals = t),
		a.texture(T + "wood_slats.png", { srgb: true }).then((t) => out.wood = t),
		a.texture(T + "wood_slats_n.png", { srgb: false }).then((t) => out.wood_slats_n = t),
		a.texture(T + "wood_slats_r.png", { srgb: false }).then((t) => out.wood_slats_r = t)
	]));
	for (const k of [
		"blossom",
		"ads",
		"ads2",
		"ads3",
		"petals"
	]) if (out[k]) out[k].wrapS = out[k].wrapT = ClampToEdgeWrapping;
	return out;
}
function surface(tex, opts = {}) {
	const m = new MeshStandardNodeMaterial();
	const s = opts.uvScale ?? 1;
	const uvn = uv().mul(s);
	const tint = vec3(...opts.tint || [
		1,
		1,
		1
	]);
	const pw = positionWorld;
	const macro = mx_noise_float(pw.mul(opts.macroFreq ?? .045)).mul(.5).add(.5);
	const macro2 = mx_noise_float(pw.mul(.21).add(13.1)).mul(.5).add(.5);
	let alb = tex.map ? texture(tex.map, uvn).rgb : vec3(.5);
	if (tex.map && opts.detail !== false) {
		const alb2 = texture(tex.map, uvn.mul(.37).add(vec2(.31, .77))).rgb;
		alb = mix(alb, alb2, smoothstep(.35, .65, macro2).mul(.5));
	}
	const macroAmt = float(opts.macro ?? .5);
	let col = alb.mul(tint).mul(mix(float(1), mix(.55, 1.25, macro), macroAmt));
	const vert = float(1).sub(abs(normalWorld.y));
	if (opts.streaks !== false) {
		const sk = mx_noise_float(vec3(pw.x.add(pw.z).mul(2.3), pw.y.mul(.12), 1.7)).mul(.5).add(.5);
		col = col.mul(mix(float(1), mix(.55, 1.05, sk), vert.mul(opts.streaks ?? .7)));
	}
	const wet = U.wet;
	const up = clamp(normalWorld.y, 0, 1);
	col = col.mul(mix(float(1), float(opts.wetDark ?? .62), wet));
	m.colorNode = col;
	const baseR = tex.rmap ? texture(tex.rmap, uvn).r.mul(opts.roughMul ?? 1) : float(opts.rough ?? .8);
	const soak = wet.mul(mix(float(opts.wetVert ?? .45), float(1), up)).mul(mix(.6, 1, macro2));
	m.roughnessNode = clamp(mix(baseR, baseR.mul(.3).add(opts.wetRough ?? .06), soak), .03, 1);
	m.metalnessNode = float(opts.metal ?? 0);
	if (tex.nmap) m.normalNode = normalMap(texture(tex.nmap, uvn), vec2(opts.normalScale ?? 1, opts.normalScale ?? 1));
	if (opts.emissive) m.emissiveNode = opts.emissive;
	return m;
}
function metal(opts = {}) {
	const m = new MeshStandardNodeMaterial();
	const pw = positionWorld;
	const n = mx_noise_float(pw.mul(opts.freq ?? .8)).mul(.5).add(.5);
	const n2 = mx_noise_float(pw.mul(6)).mul(.5).add(.5);
	m.colorNode = vec3(...opts.color || [
		.2,
		.2,
		.22
	]).mul(mix(.6, 1.15, n)).mul(mix(.85, 1.05, n2)).mul(mix(float(1), .75, U.wet));
	const r = opts.rough ?? .45;
	m.roughnessNode = clamp(mix(float(r), float(r * .45), U.wet).add(n2.sub(.5).mul(.2)), .05, 1);
	m.metalnessNode = float(opts.metal ?? .85);
	return m;
}
function emissiveMat(rgb, intensity = 3) {
	const m = new MeshStandardNodeMaterial();
	m.colorNode = vec3(.02);
	m.roughnessNode = float(.4);
	m.metalnessNode = float(0);
	m.emissiveNode = vec3(...rgb).mul(intensity);
	return m;
}
//#endregion
//#region src/systems/landmarks/util.js
function mulberry32(a) {
	return function() {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
var _m = new Matrix4();
var _q = new Quaternion();
var _e = new Euler();
var _s = new Vector3();
var _p = new Vector3();
var Batch = class {
	constructor() {
		this.parts = /* @__PURE__ */ new Map();
	}
	add(key, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
		_e.set(rx, ry, rz);
		_q.setFromEuler(_e);
		_p.set(x, y, z);
		_s.set(sx, sy, sz);
		_m.compose(_p, _q, _s);
		const g = geo.clone().applyMatrix4(_m);
		if (g.index) {
			const ng = g.toNonIndexed();
			g.dispose();
			this._push(key, ng);
		} else this._push(key, g);
		return this;
	}
	addMatrix(key, geo, matrix) {
		const g = geo.clone().applyMatrix4(matrix);
		this._push(key, g.index ? g.toNonIndexed() : g);
	}
	box(key, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) {
		return this.add(key, unitBox, x, y, z, rx, ry, rz, w, h, d);
	}
	_push(key, g) {
		for (const n of Object.keys(g.attributes)) if (![
			"position",
			"normal",
			"uv"
		].includes(n)) g.deleteAttribute(n);
		if (!g.attributes.uv) g.setAttribute("uv", new Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
		if (!this.parts.has(key)) this.parts.set(key, []);
		this.parts.get(key).push(g);
	}
	build(materials, { worldUV = {}, chunk = 0, castShadow = false, receiveShadow = true } = {}) {
		const group = new Group();
		for (const [key, list] of this.parts) {
			const mat = materials[key];
			if (!mat) {
				console.warn("[landmarks] no material for", key);
				continue;
			}
			let buckets = /* @__PURE__ */ new Map();
			if (chunk > 0) for (const g of list) {
				g.computeBoundingBox();
				const c = g.boundingBox.getCenter(_p);
				const k = Math.floor(c.x / chunk) + ":" + Math.floor(c.z / chunk);
				if (!buckets.has(k)) buckets.set(k, []);
				buckets.get(k).push(g);
			}
			else buckets.set("all", list);
			for (const arr of buckets.values()) {
				const merged = mergeGeometries(arr, false);
				if (!merged) continue;
				if (worldUV[key]) boxProjectUV(merged, worldUV[key]);
				merged.computeBoundingSphere();
				merged.computeBoundingBox();
				const mesh = new Mesh(merged, mat);
				mesh.castShadow = castShadow;
				mesh.receiveShadow = receiveShadow;
				mesh.name = "lm_" + key;
				mesh.matrixAutoUpdate = false;
				group.add(mesh);
			}
		}
		return group;
	}
};
var unitBox = new BoxGeometry(1, 1, 1);
function boxProjectUV(geo, scale = 1) {
	const pos = geo.attributes.position, nor = geo.attributes.normal;
	const uv = new Float32Array(pos.count * 2);
	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
		const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
		let u, v;
		if (ny >= nx && ny >= nz) {
			u = x;
			v = z;
		} else if (nx >= nz) {
			u = z * Math.sign(nor.getX(i) || 1);
			v = y;
		} else {
			u = -x * Math.sign(nor.getZ(i) || 1);
			v = y;
		}
		uv[i * 2] = u / scale;
		uv[i * 2 + 1] = v / scale;
	}
	geo.setAttribute("uv", new BufferAttribute(uv, 2));
}
function profileGeometry(points, x0, x1) {
	const shape = new Shape(points.map(([z, y]) => new Vector2(z, y)));
	const g = new ExtrudeGeometry(shape, {
		depth: x1 - x0,
		bevelEnabled: false,
		steps: 1
	});
	const m = new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(1, 0, 0));
	g.applyMatrix4(m);
	g.translate(x0, 0, 0);
	flipWinding(g);
	return g;
}
function flipWinding(g) {
	if (g.index) {
		const a = g.index.array;
		for (let i = 0; i < a.length; i += 3) {
			const t = a[i + 1];
			a[i + 1] = a[i + 2];
			a[i + 2] = t;
		}
		g.index.needsUpdate = true;
	} else for (const name of Object.keys(g.attributes)) {
		const at = g.attributes[name], s = at.itemSize, arr = at.array;
		for (let i = 0; i < at.count; i += 3) for (let k = 0; k < s; k++) {
			const t = arr[(i + 1) * s + k];
			arr[(i + 1) * s + k] = arr[(i + 2) * s + k];
			arr[(i + 2) * s + k] = t;
		}
		at.needsUpdate = true;
	}
	g.computeVertexNormals();
}
function beamBetween(batch, key, a, b, w, h) {
	const d = new Vector3().subVectors(b, a);
	const len = d.length();
	const mid = new Vector3().addVectors(a, b).multiplyScalar(.5);
	const q = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), d.normalize());
	const m = new Matrix4().compose(mid, q, new Vector3(len, h, w));
	batch.addMatrix(key, unitBox, m);
}
function cuboid(ctx, cx, cy, cz, hx, hy, hz, yaw = 0) {
	const { RAPIER, world } = ctx.physics || {};
	if (!world) return;
	const desc = RAPIER.ColliderDesc.cuboid(Math.max(.01, hx), Math.max(.01, hy), Math.max(.01, hz)).setTranslation(cx, cy, cz);
	if (yaw) {
		const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
		desc.setRotation({
			x: q.x,
			y: q.y,
			z: q.z,
			w: q.w
		});
	}
	world.createCollider(desc);
}
function cuboidRot(ctx, cx, cy, cz, hx, hy, hz, quat) {
	const { RAPIER, world } = ctx.physics || {};
	if (!world) return;
	const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz).setRotation({
		x: quat.x,
		y: quat.y,
		z: quat.z,
		w: quat.w
	});
	world.createCollider(desc);
}
function cylinderCol(ctx, cx, cy, cz, halfH, r) {
	const { RAPIER, world } = ctx.physics || {};
	if (!world) return;
	world.createCollider(RAPIER.ColliderDesc.cylinder(halfH, r).setTranslation(cx, cy, cz));
}
function groundY(ctx, x, z) {
	const h = ctx.api.ground?.heightAt?.(x, z);
	return Number.isFinite(h) ? h : 0;
}
//#endregion
//#region src/systems/landmarks/rail.js
function buildRail(ctx, tex, root) {
	const L = ctx.layout.elevatedRail;
	const H = L.height;
	const Z = L.z;
	const x0 = L.xStart, x1 = L.xEnd;
	const b = new Batch();
	const halfW = L.width / 2;
	const tracks = [{
		z: Z - 2,
		dir: 1
	}, {
		z: Z + 2,
		dir: -1
	}];
	const river = ctx.layout.river;
	const prof = [
		[-halfW, 0],
		[-halfW, -.28],
		[-3, -.5],
		[-2.4, -2.5],
		[2.4, -2.5],
		[3, -.5],
		[halfW, -.28],
		[halfW, 0]
	];
	for (let x = x0; x < x1; x += 40) {
		const g = profileGeometry(prof, x + .03, Math.min(x1, x + 40) - .03);
		b.add("concrete", g, 0, H, Z);
		for (const s of [-1, 1]) {
			b.box("concrete", 39.94, 1.25, .24, x + 20, H + .62, Z + s * (halfW - .12));
			b.box("concreteDark", 39.94, .1, .4, x + 20, H + 1.27, Z + s * (halfW - .1));
			b.box("concreteDark", 39.94, .32, .12, x + 20, H - .2, Z + s * (halfW + .05));
			b.box("concreteDark", 39.94, .35, .5, x + 20, H + .17, Z + s * (halfW - .55));
		}
	}
	for (const t of tracks) {
		for (let x = x0; x < x1; x += 5) b.box("slab", 4.92, .22, 2.3, x + 2.5, H + .11, t.z);
		for (const s of [-.5335, .5335]) b.box("rail", x1 - x0, .16, .075, (x0 + x1) / 2, H + .3, t.z + s);
	}
	const pillarXs = [];
	for (let x = x0 + 16; x < x1; x += 32) {
		if (Math.abs(x) < 16) continue;
		if (x > river.xCenter - river.halfWidth - 20 && x < river.xCenter + river.halfWidth + 20) continue;
		pillarXs.push(x);
	}
	pillarXs.push(-12.5, 12.5, river.xCenter - river.halfWidth - 15, river.xCenter, river.xCenter + river.halfWidth + 15);
	const colGeo = new CylinderGeometry(1, 1, 1, 8, 1);
	colGeo.rotateY(Math.PI / 8);
	const capProf = [
		[-3.6, 0],
		[-3.6, -.6],
		[-1.4, -2],
		[1.4, -2],
		[1.4, -2],
		[3.6, -.6],
		[3.6, 0]
	];
	for (const px of pillarXs) {
		const inRiver = px > river.xCenter - river.halfWidth && px < river.xCenter + river.halfWidth;
		const gy = inRiver ? river.waterLevel - 3 : groundY(ctx, px, Z);
		const h = H - 2.5 - 2 - gy;
		b.add("concrete", colGeo, px, gy + h / 2, Z, 0, 0, 0, 1.05, h, 1.45);
		b.add("concrete", profileGeometry(capProf, px - 1.2, px + 1.2), 0, H - 2.5, Z);
		for (const s of [-1.6, 1.6]) b.box("darkMetal", .9, .12, .9, px, H - 2.56, Z + s);
		if (inRiver) b.box("concrete", 4.5, 3.6, 5, px, river.waterLevel - 1.2, Z, 0);
		else b.box("concreteDark", 2.9, .5, 3.6, px, gy + .2, Z);
		b.box("darkMetal", .16, h, .16, px + 1, gy + h / 2, Z + 1.25);
		cuboid(ctx, px, gy + h / 2, Z, 1.1, h / 2, 1.5);
	}
	cuboid(ctx, (x0 + x1) / 2, H - 1.25, Z, (x1 - x0) / 2, 1.25, halfW);
	const lights = [];
	for (let x = x0 + 5; x < x1; x += 10) {
		for (const s of [-1.5, 1.5]) b.box("ledCool", 1.6, .06, .18, x, H - 2.53, Z + s);
		b.box("darkMetal", 1.8, .1, .3, x, H - 2.47, Z - 1.5);
		b.box("darkMetal", 1.8, .1, .3, x, H - 2.47, Z + 1.5);
	}
	for (let x = x0; x < x1; x += 40) for (const s of [-1, 1]) b.box("ledAccent", 39, .035, .03, x + 20, H - .36, Z + s * (halfW + .12));
	for (let x = -150; x <= 270; x += 18) {
		const l = new PointLight(12572415, 70, 20, 1.6);
		l.position.set(x, H - 3.2, Z);
		root.add(l);
		lights.push(l);
	}
	const masts = [];
	for (let x = x0 + 25; x < x1; x += 50) masts.push(x);
	for (let i = 0; i < masts.length; i++) {
		const mx = masts[i];
		for (const s of [-1, 1]) {
			b.box("steel", .28, 7.6, .08, mx, H + 3.8, Z + s * 4.05);
			b.box("steel", .06, 7.6, .3, mx, H + 3.8, Z + s * 4.05);
			b.box("steel", .5, .3, .5, mx, H + .15, Z + s * 4.05);
			for (const t of tracks) {
				const stagger = i % 2 ? .2 : -.2;
				const a = new Vector3(mx, H + 6.15, t.z + stagger);
				beamBetween(b, "steel", new Vector3(mx, H + 6.6, t.z + stagger), a, .06, .06);
				beamBetween(b, "steel", a, new Vector3(mx, H + 5.1, t.z + stagger), .04, .04);
				b.box("insul", .12, .35, .12, mx, H + 5.4, t.z + stagger);
			}
		}
		const ya = H + 6.6, yb = H + 7.3;
		for (const y of [ya, yb]) b.box("steel", .14, .14, 8.4, mx, y, Z);
		for (let k = 0; k < 8; k++) {
			const za = Z - 4.05 + k * (8.1 / 8), zb = za + 8.1 / 8;
			beamBetween(b, "steel", new Vector3(mx, k % 2 ? ya : yb, za), new Vector3(mx, k % 2 ? yb : ya, zb), .05, .05);
		}
	}
	const wire = (y0, sag, z0, z1, xa, xb, th = .022) => {
		const n = 8;
		for (let k = 0; k < n; k++) {
			const t0 = k / n, t1 = (k + 1) / n;
			const ya = y0 - sag * 4 * t0 * (1 - t0), yb = y0 - sag * 4 * t1 * (1 - t1);
			beamBetween(b, "wire", new Vector3(xa + (xb - xa) * t0, ya, z0 + (z1 - z0) * t0), new Vector3(xa + (xb - xa) * t1, yb, z0 + (z1 - z0) * t1), th, th);
		}
	};
	const allM = [
		x0,
		...masts,
		x1
	];
	for (let i = 0; i < allM.length - 1; i++) {
		const xa = allM[i], xb = allM[i + 1];
		for (const t of tracks) {
			const sa = i % 2 ? -.2 : .2, sb = -sa;
			wire(H + 6.15, .55, t.z + sa, t.z + sb, xa, xb);
			wire(H + 5.1, 0, t.z + sa, t.z + sb, xa, xb, .018);
			for (let d = 1; d < 8; d++) {
				const tt = d / 8;
				const xm = xa + (xb - xa) * tt;
				const zm = t.z + sa + (sb - sa) * tt;
				const ym = H + 6.15 - 2.2 * tt * (1 - tt);
				b.box("wire", .012, ym - (H + 5.1), .012, xm, (ym + H + 5.1) / 2, zm);
			}
		}
		for (const s of [-1, 1]) wire(H + 7.55, .8, Z + s * 4.05, Z + s * 4.05, xa, xb, .03);
	}
	const mats = {
		concrete: surface({
			map: tex.concrete,
			nmap: tex.concrete_n,
			rmap: tex.concrete_r
		}, {
			uvScale: 1 / 4,
			tint: [
				.95,
				.93,
				.9
			],
			normalScale: 1.2,
			macro: .6
		}),
		concreteDark: surface({
			map: tex.concrete,
			nmap: tex.concrete_n,
			rmap: tex.concrete_r
		}, {
			uvScale: 1 / 3,
			tint: [
				.55,
				.55,
				.56
			],
			normalScale: 1
		}),
		slab: surface({
			map: tex.concrete,
			nmap: tex.concrete_n,
			rmap: tex.concrete_r
		}, {
			uvScale: 1 / 2,
			tint: [
				.7,
				.68,
				.64
			],
			streaks: false
		}),
		rail: metal({
			color: [
				.5,
				.48,
				.46
			],
			rough: .25,
			metal: 1
		}),
		darkMetal: metal({
			color: [
				.07,
				.07,
				.075
			],
			rough: .5
		}),
		steel: metal({
			color: [
				.32,
				.34,
				.36
			],
			rough: .45,
			metal: .8
		}),
		wire: metal({
			color: [
				.08,
				.08,
				.08
			],
			rough: .4,
			metal: .6
		}),
		insul: metal({
			color: [
				.45,
				.3,
				.2
			],
			rough: .25,
			metal: 0
		}),
		ledCool: emissiveMat([
			.8,
			.9,
			1
		], 9),
		ledAccent: emissiveMat([
			1,
			.82,
			.6
		], 3)
	};
	const g = b.build(mats, {
		worldUV: {
			concrete: 1,
			concreteDark: 1,
			slab: 1
		},
		chunk: 80
	});
	g.name = "elevatedRail";
	root.add(g);
	const trains = buildTrains(ctx, root, tracks, H);
	return {
		api: {
			z: Z,
			height: H,
			railTop: H + .38,
			width: L.width,
			xStart: x0,
			xEnd: x1,
			tracks,
			pillars: pillarXs,
			trains: trains.state
		},
		update: trains.update
	};
}
function carProfile() {
	const pts = [];
	pts.push([-1.42, .98]);
	pts.push([-1.48, 1.5]);
	pts.push([-1.49, 2.3]);
	pts.push([-1.46, 2.9]);
	for (let i = 0; i <= 8; i++) {
		const a = Math.PI * (1 - i / 8);
		const zz = Math.cos(a) * 1.46;
		const yy = 2.9 + Math.sin(a) * .98;
		if (i > 0 && i < 8) pts.push([zz, Math.min(3.92, yy)]);
	}
	pts.push([1.46, 2.9]);
	pts.push([1.49, 2.3]);
	pts.push([1.48, 1.5]);
	pts.push([1.42, .98]);
	return pts;
}
function makeCarGeometry(cab) {
	const len = 19.5;
	const shape = new Shape(carProfile().map(([z, y]) => new Vector2(z, y)));
	const g = new ExtrudeGeometry(shape, {
		depth: len,
		steps: cab ? 40 : 4,
		bevelEnabled: true,
		bevelThickness: .12,
		bevelSize: .06,
		bevelSegments: 2,
		curveSegments: 6
	});
	const m = new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(1, 0, 0));
	g.applyMatrix4(m);
	g.translate(-19.5 / 2, 0, 0);
	g.attributes.position;
	const nonIdx = g.index ? g.toNonIndexed() : g;
	const p = nonIdx.attributes.position;
	for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) {
		const t = p.array[(i + 1) * 3 + k];
		p.array[(i + 1) * 3 + k] = p.array[(i + 2) * 3 + k];
		p.array[(i + 2) * 3 + k] = t;
	}
	if (cab) for (let i = 0; i < p.count; i++) {
		let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
		if (x > len / 2 - 2.6) {
			const t = (x - (len / 2 - 2.6)) / 2.6;
			const yN = (y - .98) / 3;
			x -= t * (yN * yN) * 1.1;
			const zf = 1 - .18 * t * t;
			z *= zf;
			p.setXYZ(i, x, y, z);
		}
	}
	nonIdx.deleteAttribute("uv");
	nonIdx.deleteAttribute("normal");
	return toCreasedNormals(nonIdx, Math.PI / 5);
}
function buildTrains(ctx, root, tracks, H) {
	const CARS = 6, CAR_LEN = 20;
	const cabGeo = makeCarGeometry(true);
	const midGeo = makeCarGeometry(false);
	const nTrains = 2;
	const nCab = 4, nMid = 8;
	const makeBodyMat = (isCab) => {
		const m = new MeshStandardNodeMaterial();
		const p = positionGeometry;
		const ng = normalGeometry;
		const head = instancedBufferAttribute(isCab ? cabHead : midHead);
		const stripeC = instancedBufferAttribute(isCab ? cabStripe : midStripe);
		const side = smoothstep(.55, .8, abs(ng.z));
		const x = p.x, y = p.y;
		const inBand = smoothstep(1.5, 1.53, y).mul(smoothstep(2.68, 2.65, y));
		const cellW = float(1.25);
		const cx = x.div(cellW);
		const cid = floor(cx);
		const fx = fract(cx);
		const winX = smoothstep(.1, .13, fx).mul(smoothstep(.9, .87, fx));
		const doorD = min(min(abs(x.sub(-7)), abs(x.sub(-2.35))), min(abs(x.sub(2.35)), abs(x.sub(7))));
		const inDoor = step(doorD, .68);
		const doorGlass = smoothstep(.62, .58, doorD).mul(smoothstep(.03, .06, doorD)).mul(smoothstep(1.45, 1.48, y)).mul(smoothstep(2.7, 2.67, y));
		const ends = smoothstep(9.1, 9, abs(x));
		const glassSide = mix(inBand.mul(winX), doorGlass, inDoor).mul(ends).mul(side);
		const hcell = hash(cid.add(float(instanceIndex).mul(31)).add(stripeC.x.mul(311)).add(step(0, p.z).mul(57)));
		const occ = step(.38, hcell);
		const standing = step(.75, hcell);
		const px = fract(hcell.mul(13.7)).mul(.5).add(.25);
		const headY = mix(float(1.98), float(2.36), standing);
		const dxp = fx.sub(px).mul(cellW);
		const headD = length(vec2(dxp, y.sub(headY).mul(.85)));
		const headM = smoothstep(.13, .11, headD);
		const bodyM = smoothstep(.26, .22, abs(dxp)).mul(step(y, headY.sub(.12)));
		const sil = max(headM, bodyM).mul(occ);
		const h2 = fract(hcell.mul(91.3));
		const px2 = fract(h2.mul(7.1)).mul(.6).add(.2);
		const d2 = fx.sub(px2).mul(cellW);
		const sil2 = max(smoothstep(.1, .085, length(vec2(d2, y.sub(2.32)))), smoothstep(.19, .16, abs(d2)).mul(step(y, 2.2))).mul(step(.55, h2));
		const ceiling = smoothstep(2.5, 2.6, y);
		const interior = vec3(1, .96, .88).mul(mix(float(2.6), float(5), ceiling));
		const silMix = max(sil, sil2.mul(.6));
		const winEmit = interior.mul(mix(float(1), float(.06), silMix));
		const stripe = smoothstep(1.02, 1.05, y).mul(smoothstep(1.36, 1.33, y)).add(smoothstep(2.74, 2.77, y).mul(smoothstep(2.86, 2.83, y)));
		const steel = vec3(.6, .62, .65).mul(mx_noise_float(vec3(x.mul(.3), y.mul(4), p.z)).mul(.08).add(.95));
		const corr = sin(y.mul(60)).mul(.5).add(.5).mul(step(y, 1.45)).mul(side);
		let base = mix(steel.mul(mix(1, .85, corr)), stripeC, clamp(stripe.mul(side), 0, 1));
		const roof = smoothstep(3.3, 3.6, y);
		base = mix(base, vec3(.18, .18, .2), roof);
		m.colorNode = mix(base, vec3(.01), glassSide);
		m.metalnessNode = mix(mix(float(.85), float(.2), roof), float(0), glassSide);
		m.roughnessNode = mix(float(.3), float(.05), glassSide);
		let emis = winEmit.mul(glassSide);
		if (isCab) {
			const nose = smoothstep(9.05, 9.3, x);
			const wind = nose.mul(smoothstep(2, 2.05, y)).mul(smoothstep(3.25, 3.2, y)).mul(smoothstep(1.2, 1.1, abs(p.z)));
			const lampD = length(vec2(abs(p.z).sub(1).mul(1.4), y.sub(1.3)));
			const lamp = nose.mul(smoothstep(.17, .12, lampD));
			const lampCol = mix(vec3(1, .04, .02).mul(14), vec3(1, .95, .85).mul(60), head);
			emis = emis.add(vec3(.25, .32, .38).mul(wind).mul(.8)).add(lampCol.mul(lamp));
			m.colorNode = mix(m.colorNode, vec3(.01), max(wind, lamp));
			const sign = nose.mul(smoothstep(3.32, 3.35, y)).mul(smoothstep(3.6, 3.57, y)).mul(smoothstep(.75, .7, abs(p.z)));
			emis = emis.add(vec3(1, .55, .1).mul(6).mul(sign));
		}
		m.emissiveNode = emis;
		return m;
	};
	const cabHead = new InstancedBufferAttribute(new Float32Array(nCab), 1);
	const cabStripe = new InstancedBufferAttribute(/* @__PURE__ */ new Float32Array(12), 3);
	const midHead = new InstancedBufferAttribute(new Float32Array(nMid), 1);
	const midStripe = new InstancedBufferAttribute(/* @__PURE__ */ new Float32Array(24), 3);
	const stripes = [[
		.05,
		.55,
		.22
	], [
		.9,
		.35,
		.05
	]];
	for (let i = 0; i < nCab; i++) {
		cabHead.setX(i, i % 2 === 0 ? 1 : 0);
		cabStripe.setXYZ(i, ...stripes[Math.floor(i / 2)]);
	}
	for (let i = 0; i < nMid; i++) midStripe.setXYZ(i, ...stripes[Math.floor(i / 4)]);
	const cabMesh = new InstancedMesh(cabGeo, makeBodyMat(true), nCab);
	const midMesh = new InstancedMesh(midGeo, makeBodyMat(false), nMid);
	for (const mm of [cabMesh, midMesh]) {
		mm.frustumCulled = false;
		mm.instanceMatrix.setUsage(DynamicDrawUsage);
		root.add(mm);
	}
	const ub = new Batch();
	for (const bx of [-7, 7]) {
		ub.box("d", 2.8, .75, 2.3, bx, .55, 0);
		for (const wx of [-1.05, 1.05]) for (const wz of [-.72, .72]) ub.add("d", new CylinderGeometry(.43, .43, .14, 12), bx + wx, .43, wz, Math.PI / 2, 0, 0);
	}
	ub.box("d", 9, .6, 2.2, 0, .75, 0);
	ub.box("d", .5, .9, 1, 9.9, 1.6, 0);
	const underGeo = ub.build({ d: new MeshBasicNodeMaterial() }).children[0].geometry;
	const darkM = metal({
		color: [
			.04,
			.04,
			.045
		],
		rough: .6
	});
	const underMesh = new InstancedMesh(underGeo, darkM, 12);
	underMesh.frustumCulled = false;
	root.add(underMesh);
	const pb = new Batch();
	pb.box("p", 1.6, .12, 1.2, 0, 3.98, 0);
	beamBetween(pb, "p", new Vector3(-.7, 4.02, 0), new Vector3(.25, 4.47, 0), .06, .06);
	beamBetween(pb, "p", new Vector3(.25, 4.47, 0), new Vector3(-.1, 5.07, 0), .05, .05);
	pb.box("p", .12, .06, 1.7, -.1, 5.1000000000000005, 0);
	const pantoGeo = pb.build({ p: new MeshBasicNodeMaterial() }).children[0].geometry;
	const pantoMesh = new InstancedMesh(pantoGeo, metal({
		color: [
			.25,
			.25,
			.27
		],
		rough: .4
	}), 4);
	pantoMesh.frustumCulled = false;
	root.add(pantoMesh);
	const carLights = [];
	for (let i = 0; i < 6; i++) {
		const l = new PointLight(16773340, 60, 16, 1.5);
		root.add(l);
		carLights.push(l);
	}
	const headLights = [];
	for (let i = 0; i < nTrains; i++) {
		const l = new PointLight(16774368, 160, 24, 1.4);
		root.add(l);
		headLights.push(l);
	}
	const L = ctx.layout.elevatedRail;
	const span = L.xEnd - L.xStart + 120 + 80;
	const speed = 21;
	const period = span / speed + 14;
	const shotT = 2;
	const trainDefs = tracks.map((tr, i) => {
		const targetHead = i === 0 ? 118 : 135;
		const start = tr.dir > 0 ? L.xStart - 40 : L.xEnd + 40;
		const phase = Math.abs(targetHead - start) / speed - shotT;
		return {
			track: tr,
			start,
			phase: i === 0 ? phase : phase
		};
	});
	const state = trainDefs.map(() => ({
		head: 0,
		dir: 1,
		z: 0,
		cars: CARS,
		carLength: CAR_LEN,
		visible: true
	}));
	const m4 = new Matrix4(), q = new Quaternion(), sc = new Vector3(1, 1, 1), pv = new Vector3();
	const qFlip = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
	const qId = new Quaternion();
	const railTop = H + .38;
	function update(dt, t) {
		let ci = 0, mi = 0, ui = 0, pi = 0, li = 0;
		trainDefs.forEach((td, ti) => {
			const local = ((t + td.phase) % period + period) % period;
			const dir = td.track.dir;
			const head = td.start + dir * local * speed;
			state[ti].head = head;
			state[ti].dir = dir;
			state[ti].z = td.track.z;
			for (let c = 0; c < CARS; c++) {
				const cxm = head - dir * (CAR_LEN * (c + .5));
				pv.set(cxm, railTop, td.track.z);
				const isCab = c === 0 || c === 5;
				let faceDir = c === 0 ? dir : -dir;
				q.copy(faceDir > 0 ? qId : qFlip);
				m4.compose(pv, isCab ? q : dir > 0 ? qId : qFlip, sc);
				if (isCab) {
					cabMesh.setMatrixAt(ci, m4);
					cabHead.setX(ci, c === 0 ? 1 : 0);
					ci++;
				} else midMesh.setMatrixAt(mi++, m4);
				underMesh.setMatrixAt(ui++, m4);
				if (c === 1 || c === 4) pantoMesh.setMatrixAt(pi++, m4);
				if (c % 2 === 0) carLights[li++].position.set(cxm - dir * CAR_LEN * .5, railTop + 2.2, td.track.z + (td.track.z < L.z ? -1.8 : 1.8));
			}
			headLights[ti].position.set(head + dir * 6, railTop + 1.5, td.track.z);
		});
		cabHead.needsUpdate = true;
		for (const mm of [
			cabMesh,
			midMesh,
			underMesh,
			pantoMesh
		]) mm.instanceMatrix.needsUpdate = true;
	}
	update(0, 0);
	return {
		update,
		state
	};
}
//#endregion
//#region src/systems/landmarks/expressway.js
function buildExpressway(ctx, tex, root) {
	const E = ctx.layout.expressway;
	const H = E.height;
	const Z = E.z, x0 = E.xStart, x1 = E.xEnd;
	const hw = E.width / 2;
	const b = new Batch();
	const river = ctx.layout.river;
	const laneW = 3.5;
	const lanes = [
		{
			z: Z - laneW * 1.5,
			dir: 1
		},
		{
			z: Z - laneW * .5,
			dir: 1
		},
		{
			z: Z + laneW * .5,
			dir: -1
		},
		{
			z: Z + laneW * 1.5,
			dir: -1
		}
	];
	const deckProf = [
		[-hw, 0],
		[-hw, -.35],
		[-hw + 1.2, -.7],
		[-5.2, -2.6],
		[5.2, -2.6],
		[hw - 1.2, -.7],
		[hw, -.35],
		[hw, 0]
	];
	for (let x = x0; x < x1; x += 40) {
		const xe = Math.min(x1, x + 40);
		b.add("concrete", profileGeometry(deckProf, x + .04, xe - .04), 0, H - .08, Z);
		b.box("asphalt", xe - x, .08, E.width - 1, (x + xe) / 2, H - .04, Z);
		for (const s of [-1, 1]) {
			b.add("concrete", profileGeometry([
				[-.3, 0],
				[.3, 0],
				[.12, .35],
				[.1, 1.05],
				[-.1, 1.05],
				[-.12, .35]
			], x + .04, xe - .04), 0, H, Z + s * (hw - .3));
			for (let px = x; px < xe; px += 4) b.box("steel", .18, 2.8, .14, px + .1, H + 2.45, Z + s * (hw - .25));
			b.box("barrier", xe - x - .1, 2.6, .04, (x + xe) / 2, H + 2.4, Z + s * (hw - .2));
			b.box("steel", xe - x, .12, .2, (x + xe) / 2, H + 3.8, Z + s * (hw - .25));
			b.box("steel", xe - x, .1, .18, (x + xe) / 2, H + 1.08, Z + s * (hw - .25));
			b.box("ledWarm", xe - x - 1, .06, .05, (x + xe) / 2, H - .45, Z + s * (hw + .02));
		}
		b.add("concrete", profileGeometry([
			[-.3, 0],
			[.3, 0],
			[.12, .35],
			[.1, .85],
			[-.1, .85],
			[-.12, .35]
		], x + .04, xe - .04), 0, H, Z);
	}
	const pierXs = [];
	for (let x = x0 + 20; x < x1; x += 40) {
		if (Math.abs(x) < 18) continue;
		if (x > river.xCenter - river.halfWidth - 18 && x < river.xCenter + river.halfWidth + 18) continue;
		pierXs.push(x);
	}
	pierXs.push(-13, 13, river.xCenter - river.halfWidth - 14, river.xCenter + river.halfWidth + 14, river.xCenter);
	const colGeo = new CylinderGeometry(1, 1, 1, 12, 1);
	const capProf = [
		[-7.2, 0],
		[-7.2, -.8],
		[-1.8, -2.6],
		[1.8, -2.6],
		[7.2, -.8],
		[7.2, 0]
	];
	for (const px of pierXs) {
		const inRiver = px > river.xCenter - river.halfWidth && px < river.xCenter + river.halfWidth;
		const gy = inRiver ? river.waterLevel - 3 : groundY(ctx, px, Z);
		const h = H - 2.7 - 2.6 - gy;
		b.add("concrete", colGeo, px, gy + h / 2, Z, 0, 0, 0, 1.6, h, 1.9);
		b.add("concrete", profileGeometry(capProf, px - 1.5, px + 1.5), 0, H - 2.68, Z);
		if (inRiver) b.box("concrete", 5, 3.6, 6, px, river.waterLevel - 1.2, Z);
		for (const s of [-3.5, 3.5]) b.box("darkMetal", 1, .12, 1, px, H - 2.75, Z + s);
		b.box("darkMetal", .2, h, .2, px - 1.55, gy + h / 2, Z + .6);
		cuboid(ctx, px, gy + h / 2, Z, 1.6, h / 2, 1.9);
	}
	cuboid(ctx, (x0 + x1) / 2, H - .6, Z, (x1 - x0) / 2, .6, hw);
	for (const s of [-1, 1]) cuboid(ctx, (x0 + x1) / 2, H + 2, Z + s * (hw - .25), (x1 - x0) / 2, 2, .3);
	const lights = [];
	let k = 0;
	for (let x = x0 + 8; x < x1; x += 32, k++) for (const s of [-1, 1]) {
		const zx = Z + s * (hw - .6);
		b.box("steel", .22, 10.5, .22, x, H + 5.25, zx);
		beamBetween(b, "steel", new Vector3(x, H + 10.4, zx), new Vector3(x, H + 10.9, zx - s * 2.2), .14, .14);
		b.box("steel", .9, .22, .45, x, H + 10.85, zx - s * 2.6);
		b.box(k % 3 === 0 ? "lampLed" : "lampSodium", .75, .05, .35, x, H + 10.72, zx - s * 2.6);
		if (x > -180 && x < 300) {
			const l = new PointLight(k % 3 === 0 ? 14543103 : 16752704, k % 3 === 0 ? 220 : 260, 25, 1.4);
			l.position.set(x, H + 10, zx - s * 2.6);
			root.add(l);
			lights.push(l);
		}
	}
	for (let x = -160; x <= 290; x += 24) {
		const l = new PointLight(16756848, 70, 18, 1.6);
		l.position.set(x, H - 3.6, Z);
		root.add(l);
	}
	for (let x = x0 + 6; x < x1; x += 12) for (const s of [-3.6, 3.6]) b.box("lampSodium", 1.4, .06, .2, x, H - 2.72, Z + s);
	for (const gx of [-60, 95]) {
		for (const s of [-1, 1]) b.box("steel", .4, 7.2, .4, gx, H + 3.6, Z + s * (hw - .6));
		b.box("steel", .4, .4, E.width, gx, H + 7, Z);
		b.box("sign", .15, 2.2, 5.5, gx + .3, H + 5.9, Z - 4);
		b.box("sign", .15, 2.2, 5.5, gx + .3, H + 5.9, Z + 3.2);
	}
	const asphalt = new MeshStandardNodeMaterial();
	{
		const pw = positionWorld;
		const n = mx_noise_float(pw.mul(.4)).mul(.5).add(.5);
		const lz = pw.z.sub(Z);
		const dash = step(.5, fract(pw.x.div(12)));
		const lineAt = (zc, w) => smoothstep(w, w * .6, abs(lz.sub(zc)));
		const marks = max(max(lineAt(-3.5, .08).mul(dash), lineAt(laneW, .08).mul(dash)), max(lineAt(-6.9, .1), lineAt(laneW * 2 - .1, .1)));
		const yellow = max(lineAt(-.45, .08), lineAt(.45, .08));
		let c = vec3(.045, .045, .05).mul(mix(.7, 1.2, n));
		c = mix(c, vec3(.6, .6, .58), marks.mul(.8));
		c = mix(c, vec3(.65, .45, .08), yellow.mul(.8));
		asphalt.colorNode = c.mul(mix(float(1), float(.7), U.wet));
		asphalt.roughnessNode = clamp(mix(float(.75), float(.12), U.wet.mul(mix(.6, 1, n))), .05, 1);
		asphalt.metalnessNode = float(0);
	}
	const barrier = new MeshStandardNodeMaterial();
	barrier.colorNode = vec3(.05, .065, .07);
	barrier.metalnessNode = float(.5);
	barrier.roughnessNode = float(.12);
	barrier.metalnessNode = float(0);
	barrier.side = 2;
	const sign = new MeshStandardNodeMaterial();
	{
		const u = uv();
		max(step(fract(u.x).oneMinus(), .03), step(fract(u.x), .03));
		sign.colorNode = vec3(.02, .25, .12);
		sign.emissiveNode = vec3(.05, .6, .3).mul(.6);
		sign.roughnessNode = float(.4);
	}
	const mats = {
		concrete: surface({
			map: tex.concrete,
			nmap: tex.concrete_n,
			rmap: tex.concrete_r
		}, {
			uvScale: 1 / 4.5,
			tint: [
				.88,
				.87,
				.85
			],
			normalScale: 1.2,
			macro: .65
		}),
		asphalt,
		barrier,
		sign,
		steel: metal({
			color: [
				.28,
				.3,
				.32
			],
			rough: .45,
			metal: .8
		}),
		darkMetal: metal({
			color: [
				.06,
				.06,
				.065
			],
			rough: .5
		}),
		ledWarm: emissiveMat([
			1,
			.75,
			.45
		], 5),
		lampSodium: emissiveMat([
			1,
			.55,
			.15
		], 30),
		lampLed: emissiveMat([
			.85,
			.92,
			1
		], 30)
	};
	const g = b.build(mats, {
		worldUV: { concrete: 1 },
		chunk: 80
	});
	g.name = "expressway";
	root.add(g);
	return { api: {
		z: Z,
		height: H,
		surfaceY: H,
		width: E.width,
		xStart: x0,
		xEnd: x1,
		laneWidth: laneW,
		lanes,
		speedLimit: 22,
		piers: pierXs
	} };
}
//#endregion
//#region src/systems/landmarks/skyline.js
function withEdge(g, mult = 1, round = 0, neon = 1) {
	g = g.index ? g.toNonIndexed() : g;
	if (!round) g.computeVertexNormals();
	g.setAttribute("round", new BufferAttribute(new Float32Array(g.attributes.position.count).fill(round), 1));
	const uvA = g.attributes.uv, n = g.attributes.normal;
	const e = new Float32Array(uvA.count);
	for (let i = 0; i < uvA.count; i++) e[i] = Math.abs(n.getY(i)) > .7 ? .5 : uvA.getX(i) * mult % 1.0000001;
	for (let i = 0; i < uvA.count; i += 3) {
		const a = uvA.getX(i) * mult, b = uvA.getX(i + 1) * mult, c = uvA.getX(i + 2) * mult;
		const base = Math.floor(Math.min(a, b, c) + 1e-4);
		if (Math.abs(n.getY(i)) <= .7) for (let k = 0; k < 3; k++) e[i + k] = uvA.getX(i + k) * mult - base;
	}
	g.setAttribute("edge", new BufferAttribute(e, 1));
	g.setAttribute("neonOK", new BufferAttribute(new Float32Array(uvA.count).fill(neon), 1));
	return g;
}
function boxAt(w, h, d, y0) {
	const g = new BoxGeometry(w, h, d);
	g.translate(0, y0 + h / 2, 0);
	return withEdge(g);
}
function towerGeos() {
	const geos = {};
	geos.box = boxAt(1, 1, 1, 0);
	geos.stepped = mergeGeometries([
		boxAt(1, .56, 1, 0),
		boxAt(.8, .28, .8, .56),
		boxAt(.58, .16, .58, .84)
	]);
	geos.stepped2 = mergeGeometries([
		boxAt(1, .7, .75, 0),
		boxAt(.7, .3, 1, 0),
		boxAt(.6, .3, .55, .7)
	]);
	{
		const g = new CylinderGeometry(.36, .7071, 1, 4, 1);
		g.rotateY(Math.PI / 4);
		g.translate(0, .5, 0);
		geos.taper = withEdge(g, 4, 0, 0);
	}
	{
		const g = new CylinderGeometry(.5, .5, 1, 20, 1);
		g.translate(0, .5, 0);
		geos.cyl = withEdge(g, 6, 1);
	}
	{
		const g = new BoxGeometry(1, 1, 1, 1, 18, 1);
		g.translate(0, .5, 0);
		const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const y = p.getY(i), a = y * 1.1, s = 1 - .25 * y;
			const x = p.getX(i) * s, z = p.getZ(i) * s;
			p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a));
		}
		g.computeVertexNormals();
		geos.twist = withEdge(g, 1, 0, 0);
	}
	{
		const g1 = new CylinderGeometry(.5, .5, .9, 8, 1);
		g1.rotateY(Math.PI / 8);
		g1.translate(0, .45, 0);
		const g2 = new CylinderGeometry(.25, .42, .1, 8, 1);
		g2.rotateY(Math.PI / 8);
		g2.translate(0, .95, 0);
		geos.oct = mergeGeometries([withEdge(g1, 8), withEdge(g2, 8)]);
	}
	return geos;
}
var NEON = [
	[
		1,
		.1,
		.55
	],
	[
		.1,
		.85,
		1
	],
	[
		1,
		.5,
		.1
	],
	[
		.7,
		.2,
		1
	],
	[
		.2,
		1,
		.6
	],
	[
		1,
		.2,
		.15
	]
];
function towerMaterial() {
	const m = new MeshStandardNodeMaterial();
	const a = attribute("aInfo", "vec4");
	const b2 = attribute("aInfo2", "vec4");
	const seed = a.x, hgt = a.y, style = a.z;
	const pw = positionWorld;
	const nW = normalize(normalWorld);
	const isRoof = smoothstep(.6, .8, abs(nW.y));
	const tdir = normalize(vec3(nW.z, 0, nW.x.negate()).add(vec3(1e-4, 0, 0)));
	const a3 = attribute("aInfo3", "vec4");
	const rel = pw.xz.sub(a3.xy);
	const rnd = attribute("round", "float");
	const ang = rel.y.atan(rel.x);
	const u = mix(dot(rel, tdir.xz), ang.mul(a3.z), rnd);
	const camD = pw.sub(cameraPosition).length();
	const farDim = mix(float(1), float(.22), smoothstep(250, 1400, camD));
	const v = pw.y;
	const h1 = hash(seed.add(1.3)), h2 = hash(seed.add(7.1)), h3 = hash(seed.add(13.7));
	const isRib = step(style, .5);
	const isRes = step(1.5, style).mul(step(style, 2.5));
	const isDark = step(2.5, style).mul(step(style, 3.5));
	const isPodium = step(3.5, style);
	const cw = mix(mix(float(1.9), float(2.7), h1), mix(float(1.3), float(1.8), h1), max(isRib, isRes)).mul(mix(float(1), float(.75), smoothstep(150, 350, hgt)));
	const fh = mix(mix(float(3.6), float(4.2), h2), mix(float(2.9), float(3.2), h2), isRes);
	const gc = vec2(u.div(cw), v.div(fh));
	const cell = floor(gc);
	const f = fract(gc);
	const fw = fwidth(gc);
	const aa = clamp(max(fw.x, fw.y).mul(3).sub(.3), 0, 1);
	const wx = mix(mix(float(.16), float(.26), h3), float(.035), isRib);
	const wyb = mix(float(.22), float(.3), isRib), wyt = mix(float(.14), float(.08), isRib);
	const winSharp = smoothstep(wx, wx.add(.03), f.x).mul(smoothstep(wx, wx.add(.03), f.x.oneMinus())).mul(smoothstep(wyb, wyb.add(.03), f.y)).mul(smoothstep(wyt, wyt.add(.03), f.y.oneMinus()));
	const cover = mix(float(.36), float(.6), isRib);
	const win = mix(winSharp, cover, aa);
	const roomN = mix(float(1), floor(mix(float(1), float(2.99), h3)), isRib);
	const room = floor(cell.x.div(roomN));
	const hc = hash(room.mul(17.31).add(cell.y.mul(113.7)).add(seed.mul(3.17)));
	const hf = hash(cell.y.mul(7.77).add(seed.mul(1.91)));
	const occ = mix(mix(float(.3), float(.6), h2), float(.88), isDark);
	const floorDark = step(mix(float(.8), float(.6), isDark), hf);
	const floorLit = step(hf, mix(float(.12), float(0), isDark));
	const lit = mix(float(.1), float(1), clamp(step(occ, hc).add(floorLit), 0, 1).mul(floorDark.oneMinus()));
	const hfl = hash(cell.y.mul(3.71).add(seed.mul(7.3)));
	const pi = floor(hash(room.mul(3.1).add(cell.y.mul(5.3)).add(seed)).mul(9.99));
	const warm = vec3(1, .72, .42), neutral = vec3(1, .88, .72), cool = vec3(.7, .86, 1), cyanish = vec3(.45, .9, 1);
	const towerTone = mix(mix(warm, cool, step(.5, h1)), neutral, step(.75, h3));
	const floorTone = mix(towerTone, mix(neutral, warm, step(.5, h1)), step(.7, hfl));
	let wc = mix(floorTone, mix(warm, cyanish, step(.5, hc)), step(9, pi));
	wc = mix(wc, vec3(.5, .35, 1), step(8, pi).mul(step(pi, 8.99)).mul(isRes));
	const inten = mix(float(.5), float(1.2), hfl).mul(mix(float(.7), float(1), hash(hc.mul(9.1).add(cell.x)))).mul(mix(float(1), float(.75), isRib)).mul(mix(float(1.1), float(.8), f.y));
	const hb = hash(cell.x.mul(41.7).add(cell.y.mul(9.13)).add(seed));
	const blindLvl = mix(float(.35), float(1.1), hb);
	const gy = f.y.sub(wyb).div(float(1).sub(wyb).sub(wyt));
	const blind = mix(float(1), float(.22), step(blindLvl, gy));
	const ceilL = smoothstep(.78, .9, gy).mul(.7).mul(aa.oneMinus());
	const mullR = smoothstep(.03, 0, abs(fract(gc.x.mul(2)).sub(.5))).mul(isRib).mul(aa.oneMinus());
	const varW = mix(blind, float(.6), aa).add(ceilL).mul(float(1).sub(mullR.mul(.8)));
	let emis = wc.mul(win).mul(lit).mul(inten).mul(varW);
	const bandCol = vec3(b2.x, b2.y, b2.z);
	const slab = smoothstep(.05, 0, abs(f.y.sub(.04))).mul(mix(float(1), float(.3), aa)).mul(isRes);
	emis = emis.add(vec3(1, .8, .6).mul(slab).mul(.25));
	const fin = smoothstep(.04, 0, abs(fract(u.div(1.2)).sub(.5))).mul(isDark).mul(aa.oneMinus());
	emis = emis.add(bandCol.mul(fin).mul(.15));
	const shopSeg = fract(u.div(7));
	const shop = smoothstep(4.6, 4.3, v).mul(smoothstep(.6, .9, v)).mul(isPodium).mul(smoothstep(.04, .1, shopSeg)).mul(smoothstep(.96, .9, shopSeg)).mul(step(.3, hash(floor(u.div(7)).add(seed.mul(5)))));
	const shopCol = mix(vec3(1, .85, .6), bandCol, step(.5, hash(floor(u.div(6)).add(seed))));
	emis = emis.add(shopCol.mul(shop).mul(1.6));
	const e = attribute("edge", "float");
	const edgeD = min(e, e.oneMinus());
	const hasNeon = isDark.mul(step(.45, h3)).mul(isRoof.oneMinus()).mul(attribute("neonOK", "float"));
	const strip = smoothstep(.03, .012, edgeD).mul(hasNeon).mul(smoothstep(hgt.mul(.5), hgt.mul(.52), v)).mul(smoothstep(hgt.mul(.97), hgt.mul(.95), v));
	emis = emis.add(bandCol.mul(strip).mul(4.5));
	const crown = smoothstep(hgt.sub(5), hgt.sub(4), v).mul(smoothstep(hgt.sub(1), hgt.sub(2), v)).mul(b2.w).mul(isRoof.oneMinus());
	emis = emis.add(bandCol.mul(crown).mul(5));
	emis = emis.mul(isRoof.oneMinus()).mul(farDim).mul(a3.w);
	const mull = smoothstep(.03, 0, min(f.x, f.x.oneMinus())).mul(aa.oneMinus());
	const glass = vec3(.025, .03, .04).mul(mx_noise_float(pw.mul(.02)).mul(.3).add(1));
	m.colorNode = mix(mix(glass, vec3(.06, .06, .065), mull), vec3(.03), isRoof);
	m.roughnessNode = mix(float(.18), float(.6), isRoof);
	m.metalnessNode = mix(float(.6), float(0), isRoof);
	m.emissiveNode = emis;
	return m;
}
function buildSkyline(ctx, tex, root) {
	const S = ctx.layout.skyline;
	const R = ctx.layout.river;
	const rng = mulberry32(90210);
	const towers = [];
	const geoNames = [
		"box",
		"stepped",
		"stepped2",
		"taper",
		"cyl",
		"twist",
		"oct"
	];
	const rail = ctx.layout.elevatedRail, exw = ctx.layout.expressway;
	const blocked = (x, z, r) => {
		if (x > -215 - r && x < 148 + r && z > -440 - r && z < 75 + r) return true;
		if (x > R.xCenter - R.halfWidth - 8 - r && x < R.xCenter + R.halfWidth + 10 + r) return true;
		if (Math.abs(z - rail.z) < 10 + r) return true;
		if (Math.abs(z - exw.z) < 14 + r) return true;
		if (Math.abs(z - ctx.layout.bridges[0].z) < 14 + r && x < 270) return true;
		for (const t of towers) {
			const dx = t.x - x, dz = t.z - z;
			if (dx * dx + dz * dz < (t.r + r + 6) ** 2) return true;
		}
		return false;
	};
	const add = (x, z, w, d, h, type, style, opts = {}) => {
		towers.push({
			x,
			z,
			w,
			d,
			h,
			type,
			style,
			r: Math.max(w, d) * .6,
			rot: opts.rot ?? (rng() < .7 ? 0 : rng() * Math.PI),
			neon: opts.neon ?? Math.floor(rng() * NEON.length),
			crown: opts.crown ?? (rng() < .25 ? 1 : 0),
			spire: opts.spire ?? rng() < .4,
			seed: rng() * 100,
			bright: opts.bright ?? .35 + rng() * .8
		});
	};
	add(268, -330, 46, 40, 300, "stepped", 0, {
		rot: 0,
		neon: 0,
		crown: 1,
		spire: true
	});
	add(330, -470, 40, 40, 360, "taper", 1, {
		rot: .2,
		neon: 1,
		crown: 1,
		spire: true
	});
	add(255, -120, 34, 30, 170, "box", 3, {
		rot: 0,
		neon: 3,
		crown: 0,
		spire: false
	});
	add(300, -40, 38, 32, 210, "oct", 0, {
		rot: 0,
		neon: 2,
		crown: 1,
		spire: true
	});
	add(250, 40, 30, 30, 120, "box", 2, {
		rot: 0,
		neon: 4
	});
	add(380, -250, 44, 44, 420, "twist", 1, {
		rot: .4,
		neon: 1,
		crown: 1,
		spire: true
	});
	add(60, -620, 50, 46, 480, "stepped", 0, {
		rot: 0,
		neon: 0,
		crown: 1,
		spire: true
	});
	add(-120, -560, 40, 40, 330, "cyl", 3, {
		neon: 1,
		crown: 1,
		spire: true
	});
	add(180, -760, 44, 44, 440, "taper", 1, {
		neon: 5,
		crown: 1,
		spire: true
	});
	for (let i = 0; i < 400 && towers.length < 70; i++) {
		const x = 240 + rng() * 220, z = 120 - rng() * 920;
		const w = 18 + rng() * 26, d = 18 + rng() * 22;
		if (blocked(x, z, Math.max(w, d) * .6)) continue;
		const near = x < 300;
		add(x, z, w, d, near ? 40 + rng() * 120 : 70 + rng() * 220, geoNames[Math.floor(rng() * geoNames.length)], Math.floor(rng() * 4));
		if (near && rng() < .6) add(x, z, w * 1.5, d * 1.4, 10 + rng() * 8, "box", 4, {
			rot: towers[towers.length - 1].rot,
			spire: false,
			crown: 0
		});
	}
	for (let i = 0; i < 600 && towers.length < 130; i++) {
		const x = -450 + rng() * 900, z = -440 - rng() * 500;
		const w = 20 + rng() * 30, d = 20 + rng() * 30;
		if (blocked(x, z, Math.max(w, d) * .6)) continue;
		const dd = -z - 440;
		add(x, z, w * .85, d * .85, 30 + rng() * Math.min(280, 30 + dd * .55), geoNames[Math.floor(rng() * geoNames.length)], Math.floor(rng() * 4));
	}
	for (let i = 0; i < 400 && towers.length < 185; i++) {
		const x = -230 - rng() * 250, z = 150 - rng() * 600;
		const w = 20 + rng() * 26, d = 20 + rng() * 26;
		if (blocked(x, z, Math.max(w, d) * .6)) continue;
		add(x, z, w, d, 40 + rng() * 160, geoNames[Math.floor(rng() * geoNames.length)], Math.floor(rng() * 4));
	}
	let placed = 0;
	for (let i = 0; i < 3e3 && placed < S.count; i++) {
		let ang = rng() * Math.PI * 2;
		if (rng() < .55) ang = -Math.PI * .5 + (rng() - .5) * Math.PI * 1.1;
		const rad = S.innerRadius + Math.pow(rng(), .8) * (S.outerRadius - S.innerRadius);
		const x = Math.cos(ang) * rad + 100, z = Math.sin(ang) * rad - 150;
		const w = 30 + rng() * 50, d = 30 + rng() * 50;
		if (blocked(x, z, Math.max(w, d) * .6)) continue;
		add(x, z, w, d, S.megaTowerHeight[0] + Math.pow(rng(), 1.5) * (S.megaTowerHeight[1] - S.megaTowerHeight[0]), geoNames[Math.floor(rng() * geoNames.length)], Math.floor(rng() * 4));
		placed++;
	}
	const geos = towerGeos();
	const mat = towerMaterial();
	const m4 = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3();
	const yAxis = new Vector3(0, 1, 0);
	for (const name of Object.keys(geos)) {
		const list = towers.filter((t) => t.type === name);
		if (!list.length) continue;
		const g = geos[name].clone();
		const info = new Float32Array(list.length * 4), info2 = new Float32Array(list.length * 4), info3 = new Float32Array(list.length * 4);
		const mesh = new InstancedMesh(g, mat, list.length);
		list.forEach((t, i) => {
			q.setFromAxisAngle(yAxis, t.rot);
			p.set(t.x, 0, t.z);
			s.set(t.w, t.h, t.d);
			m4.compose(p, q, s);
			mesh.setMatrixAt(i, m4);
			const nc = NEON[t.neon];
			info.set([
				t.seed,
				t.h,
				t.style,
				t.neon
			], i * 4);
			info2.set([
				nc[0],
				nc[1],
				nc[2],
				t.crown
			], i * 4);
			info3.set([
				t.x,
				t.z,
				(t.w + t.d) / 4,
				t.bright
			], i * 4);
		});
		g.setAttribute("aInfo", new InstancedBufferAttribute(info, 4));
		g.setAttribute("aInfo2", new InstancedBufferAttribute(info2, 4));
		g.setAttribute("aInfo3", new InstancedBufferAttribute(info3, 4));
		mesh.computeBoundingSphere();
		mesh.name = "skyline_" + name;
		root.add(mesh);
	}
	const spireTowers = towers.filter((t) => t.spire);
	const spireGeo = new CylinderGeometry(.25, 1.2, 1, 6);
	spireGeo.translate(0, .5, 0);
	const spireMat = new MeshStandardNodeMaterial({
		color: 1710622,
		roughness: .5,
		metalness: .8
	});
	const spires = new InstancedMesh(spireGeo, spireMat, spireTowers.length);
	const beacons = [];
	const topFactor = {
		box: 1,
		stepped: 1,
		stepped2: 1,
		taper: 1,
		cyl: 1,
		twist: 1,
		oct: 1
	};
	spireTowers.forEach((t, i) => {
		const sh = 20 + t.seed % 1 * 50 + t.h * .08;
		p.set(t.x, t.h * topFactor[t.type], t.z);
		s.set(1, sh, 1);
		q.identity();
		m4.compose(p, q, s);
		spires.setMatrixAt(i, m4);
		beacons.push([
			t.x,
			t.h + sh,
			t.z,
			t.seed
		]);
	});
	root.add(spires);
	towers.forEach((t) => {
		if (t.h < 260 || t.spire) return;
		const hw = t.w * .35, hd = t.d * .35;
		const topScale = t.type === "taper" ? .5 : t.type === "stepped" ? .58 : t.type === "twist" ? .75 : 1;
		const c = Math.cos(t.rot), sn = Math.sin(t.rot);
		for (const [ax, az] of [[-1, -1], [1, 1]]) {
			const lx = ax * hw * topScale, lz = az * hd * topScale;
			beacons.push([
				t.x + lx * c + lz * sn,
				t.h + .5,
				t.z - lx * sn + lz * c,
				t.seed + ax
			]);
		}
	});
	const bGeo = new OctahedronGeometry(1, 0);
	const bPhase = new Float32Array(beacons.length);
	const bMesh = new InstancedMesh(bGeo, null, beacons.length);
	beacons.forEach((bb, i) => {
		const sc = .5 + Math.hypot(bb[0], bb[2]) / 1100;
		p.set(bb[0], bb[1], bb[2]);
		s.set(sc, sc, sc);
		q.identity();
		m4.compose(p, q, s);
		bMesh.setMatrixAt(i, m4);
		bPhase[i] = bb[3] * .37 % 1;
	});
	bGeo.setAttribute("aPhase", new InstancedBufferAttribute(bPhase, 1));
	const bMat = new MeshBasicNodeMaterial();
	const ph = attribute("aPhase", "float");
	const blink = smoothstep(.55, .6, fract(time.mul(.75).add(ph))).mul(smoothstep(1, .9, fract(time.mul(.75).add(ph))));
	bMat.colorNode = vec3(1, .02, .01).mul(mix(float(.6), float(30), blink));
	bMat.fog = false;
	bMesh.material = bMat;
	root.add(bMesh);
	buildHolos(ctx, tex, root, towers);
	return { towers };
}
function holoMaterial(map, rect, intensity = 3, opts = {}) {
	const m = new MeshBasicNodeMaterial({
		transparent: true,
		depthWrite: false,
		blending: 2,
		side: 2
	});
	const u = uv();
	const tuv = vec2(mix(float(rect[0]), float(rect[2]), u.x), mix(float(rect[1]), float(rect[3]), u.y));
	const c = texture(map, tuv).rgb;
	const scan = sin(u.y.mul(opts.lines ?? 380).add(time.mul(3))).mul(.12).add(.88);
	const seed = opts.seed ?? 0;
	const flick = mix(float(1), step(.04, fract(sin(floor(time.mul(14)).add(seed)).mul(43758.5))), float(opts.flicker ?? .6));
	const glitchBand = step(.985, fract(u.y.mul(3).add(time.mul(.35).add(seed)))).mul(.6);
	const lum = max(c.r, max(c.g, c.b));
	m.colorNode = c.mul(intensity).mul(scan).mul(flick).add(c.mul(glitchBand).mul(intensity));
	m.opacityNode = clamp(lum.mul(1.5), 0, 1);
	return m;
}
function buildHolos(ctx, tex, root, towers) {
	if (!tex.ads) return;
	ctx.layout.river;
	const panel = (i) => [
		i * .25 + .004,
		0,
		(i + 1) * .25 - .004,
		1
	];
	const place = (map, rect, w, h, x, y, z, ry, intensity, seed) => {
		const mesh = new Mesh(new PlaneGeometry(w, h), holoMaterial(map, rect, intensity, { seed }));
		mesh.position.set(x, y, z);
		mesh.rotation.y = ry;
		mesh.renderOrder = 5;
		root.add(mesh);
		return mesh;
	};
	const faceWest = -Math.PI / 2;
	place(tex.ads, panel(2), 36, 72, 244.2, 110, -330, faceWest, 4, 1);
	place(tex.ads, panel(1), 18, 36, 237.6, 110, -120, faceWest, 3.5, 2);
	place(tex.ads3 || tex.ads, panel(3), 22, 44, 280.5, 140, -40, faceWest, 3.2, 3);
	place(tex.ads, panel(3), 26, 52, 352, 180, -230, -Math.PI * .35, 3.2, 4);
	place(tex.ads, panel(2), 24, 48, 330, 230, -449, 0, 4, 5);
	place(tex.ads3 || tex.ads, panel(0), 30, 60, 60, 300, -596, 0, 3.5, 6);
	place(tex.ads3 || tex.ads, panel(2), 26, 52, -120, 220, -539, .3, 3, 7);
	towers.filter((t) => t.rot === 0 && t.h > 170 && t.z < -420 && t.x > -250 && (t.type === "box" || t.type === "stepped" || t.type === "stepped2")).slice(0, 18).forEach((t, i) => {
		const w = Math.min(t.w * .7, 46), h = w * 2;
		const top = t.type === "stepped" ? t.h * .56 : t.type === "stepped2" ? t.h * .7 : t.h;
		const y = Math.min(top - h * .6, t.h * .45 + h * .5);
		const zf = t.z + (t.type === "stepped2" ? t.d * .5 : t.d / 2) + .6;
		if (i % 3 === 2 && tex.ads2) place(tex.ads2, i % 2 ? [
			0,
			.5,
			1,
			1
		] : [
			0,
			0,
			1,
			.5
		], w * 1.6, w * .4, t.x, y, zf, 0, 3, 20 + i);
		else {
			const pool = [
				[tex.ads3, 0],
				[tex.ads, 3],
				[tex.ads3, 1],
				[tex.ads, 0],
				[tex.ads3, 2],
				[tex.ads, 1],
				[tex.ads3, 3],
				[tex.ads, 2]
			].filter((p) => p[0]);
			const pk = pool[i % pool.length];
			place(pk[0], panel(pk[1]), w, h, t.x, y, zf, 0, 3.4, 20 + i);
		}
	});
	if (tex.ads2) {
		place(tex.ads2, [
			0,
			.5,
			1,
			1
		], 48, 12, 244.5, 40, -330, faceWest, 3, 8);
		place(tex.ads2, [
			0,
			0,
			1,
			.5
		], 40, 10, 237.6, 60, -120, faceWest, 3, 9);
		place(tex.ads2, [
			0,
			.5,
			1,
			1
		], 60, 15, 180, 320, -738, 0, 3, 10);
	}
}
//#endregion
//#region src/systems/landmarks/river.js
function buildRiver(ctx, tex, root) {
	const R = ctx.layout.river;
	const P = ctx.layout.promenade;
	const W = R.waterLevel;
	const xw = R.xCenter - R.halfWidth, xe = R.xCenter + R.halfWidth;
	const zs = R.zStart, ze = R.zEnd;
	const zMid = (zs + ze) / 2, zLen = zs - ze;
	const refl = reflector({
		resolutionScale: ctx.isShot ? .6 : .5,
		bounces: false
	});
	refl.target.rotateX(-Math.PI / 2);
	refl.target.position.set(R.xCenter, W, zMid);
	root.add(refl.target);
	const pw = positionWorld;
	const flow = time.mul(.35);
	const fq = pw.xz.mul(vec2(.45, .18)).add(vec2(0, flow));
	const e = .6;
	const nA = mx_noise_float(vec3(fq.x, fq.y, time.mul(.15)));
	const nB = mx_noise_float(vec3(fq.x.add(e), fq.y, time.mul(.15)));
	const nC = mx_noise_float(vec3(fq.x, fq.y.add(e), time.mul(.15)));
	const fq2 = pw.xz.mul(vec2(1.7, .9)).add(vec2(0, flow.mul(2.3)));
	const mA = mx_noise_float(vec3(fq2.x, fq2.y, 3.3));
	const mB = mx_noise_float(vec3(fq2.x.add(.3), fq2.y, 3.3));
	const mC = mx_noise_float(vec3(fq2.x, fq2.y.add(.3), 3.3));
	const flowN = vec2(nB.sub(nA), nC.sub(nA)).mul(.22).add(vec2(mB.sub(mA), mC.sub(mA)).mul(.12));
	const rip = rainRipples(pw.xz, {
		intensity: 2.2,
		scale: 1.25
	});
	const nxy = flowN.add(rip);
	const baseUV = refl.uvNode;
	const dist = nxy.mul(vec2(.05, .035));
	let acc = vec3(0);
	const taps = [
		[0, .32],
		[-.012, .17],
		[.012, .17],
		[-.024, .08],
		[.024, .08],
		[-.04, .03],
		[.04, .03],
		[.06, .02],
		[-.06, .02]
	];
	let wsum = 0;
	for (const [dy, w] of taps) {
		acc = acc.add(refl.sample(baseUV.add(dist).add(vec2(0, dy))).rgb.mul(w));
		wsum += w;
	}
	const reflRaw = acc.div(wsum);
	const rl = dot(reflRaw, vec3(.2126, .7152, .0722));
	const reflCol = reflRaw.mul(mix(float(.3), float(1), smoothstep(.04, .5, rl)));
	const V = normalize(cameraPosition.sub(pw));
	const nW = normalize(vec3(nxy.x, 1, nxy.y));
	const cosT = clamp(dot(V, nW), 0, 1);
	const fres = float(.02).add(float(.98).mul(pow(float(1).sub(cosT), 5)));
	const water = new MeshStandardNodeMaterial();
	const bankD = min(pw.x.sub(xw), float(xe).sub(pw.x));
	water.colorNode = vec3(.004, .006, .007).mul(mix(1.6, 1, smoothstep(0, 8, bankD)));
	water.roughnessNode = float(.07);
	water.metalnessNode = float(0);
	water.normalNode = upNormalToView(nxy.mul(.7));
	water.emissiveNode = reflCol.mul(mix(float(.16), float(.85), fres));
	const waterMesh = new Mesh(new PlaneGeometry(xe - xw + 2, zLen, 1, 1).rotateX(-Math.PI / 2), water);
	waterMesh.position.set(R.xCenter, W, zMid);
	waterMesh.name = "river_water";
	root.add(waterMesh);
	const b = new Batch();
	const wallBottom = W - 4;
	for (let z = zs; z > ze; z -= 30) {
		const zc = z - 15;
		for (const [x, s] of [[xw, -1], [xe, 1]]) {
			b.box("stone", 1.2, -wallBottom - .02, 30, x + s * .6 - s * .06, wallBottom / 2 - .01, zc);
			b.box("coping", 1.35, .22, 30, x + s * .55 - s * .12, .06, zc);
		}
	}
	const rng = mulberry32(777);
	for (let z = zs - 10; z > ze; z -= 22 + rng() * 18) for (const [x, s] of [[xw, -1], [xe, 1]]) {
		const y = W + .6 + rng() * 1.2;
		b.add("darkMetal", new CylinderGeometry(.22, .22, .3, 12), x - s * .05, y, z, 0, 0, Math.PI / 2);
		b.add("hole", new CylinderGeometry(.17, .17, .32, 12), x - s * .06, y, z, 0, 0, Math.PI / 2);
	}
	const wallMat = surface({
		map: tex.stonewall,
		nmap: tex.stonewall_n,
		rmap: tex.stonewall_r
	}, {
		uvScale: 1 / 2.4,
		tint: [
			.78,
			.77,
			.75
		],
		normalScale: 1.4,
		macro: .7,
		streaks: .9,
		wetVert: .6
	});
	{
		const y = positionWorld.y;
		const band = smoothstep(W - .3, W + .15, y).mul(smoothstep(W + 1.4, W + .4, y));
		const n = mx_noise_float(positionWorld.mul(vec3(.8, 3, .8))).mul(.5).add(.5);
		const below = smoothstep(W + .2, W - .2, y);
		const base = wallMat.colorNode;
		wallMat.colorNode = mix(mix(base, base.mul(vec3(.35, .42, .3)), band.mul(n.mul(.6).add(.4))), base.mul(.25), below);
	}
	const copingMat = surface({
		map: tex.stonewall,
		nmap: tex.stonewall_n,
		rmap: tex.stonewall_r
	}, {
		uvScale: 1 / 1.2,
		tint: [
			.62,
			.61,
			.6
		],
		normalScale: .8,
		macro: .4,
		streaks: false
	});
	const lights = [];
	const railX = xw - .3;
	const railZ0 = Math.min(P.zStart, zs - 2), railZ1 = Math.max(P.zEnd, ze + 2);
	const bridgeZ = ctx.layout.bridges[0].z;
	const gaps = (z) => Math.abs(z - bridgeZ) < 9.5;
	const banks = [{
		x: railX,
		s: -1,
		z0: railZ0,
		z1: railZ1,
		lampEvery: 4
	}, {
		x: xe + .3,
		s: 1,
		z0: zs - 2,
		z1: ze + 2,
		lampEvery: 8
	}];
	for (const bank of banks) {
		let idx = 0;
		for (let z = bank.z0; z > bank.z1; z -= 2.4, idx++) {
			if (gaps(z) || gaps(z - 2.4)) continue;
			if (idx % bank.lampEvery === 0) {
				b.box("post", .46, .18, .46, bank.x, .09, z);
				b.box("post", .34, 1, .34, bank.x, .68, z);
				b.box("post", .5, .08, .5, bank.x, 1.22, z);
				b.box("lantern", .36, .42, .36, bank.x, 1.47, z);
				for (const [dx, dz] of [
					[-.17, -.17],
					[.17, -.17],
					[-.17, .17],
					[.17, .17]
				]) b.box("post", .07, .44, .07, bank.x + dx, 1.47, z + dz);
				b.add("post", new ConeGeometry(.42, .24, 4, 1), bank.x, 1.8, z, 0, Math.PI / 4, 0);
				b.box("post", .12, .08, .12, bank.x, 1.94, z);
				if (z < 45 && z > -560 && (bank.s < 0 || idx % (bank.lampEvery * 2) === 0)) {
					const l = new PointLight(16757611, bank.s < 0 ? 26 : 30, 13, 1.6);
					l.position.set(bank.x, 1.5, z);
					root.add(l);
					lights.push(l);
				}
				cuboid(ctx, bank.x, 1, z, .25, 1, .25);
			} else {
				b.box("post", .24, 1.05, .24, bank.x, .525, z);
				b.box("post", .3, .06, .3, bank.x, 1.08, z);
			}
			const zn = z - 2.4;
			if (zn > bank.z1 && !gaps(zn)) {
				for (const y of [.42, .95]) b.box("railMetal", .06, .06, 2.4, bank.x, y, z - 1.2);
				for (let k = 1; k < 6; k++) b.box("railMetal", .025, .53, .025, bank.x, .685, z - k * .4);
				b.box("post", .3, .16, 2.4, bank.x, .08, z - 1.2);
			}
		}
		const segs = [[bank.z0, bridgeZ + 9.5], [bridgeZ - 9.5, bank.z1]];
		for (const [a, c] of segs) if (a > c) cuboid(ctx, bank.x, .6, (a + c) / 2, .15, .6, (a - c) / 2);
	}
	cuboid(ctx, xw - .6, wallBottom / 2, zMid, .6, -wallBottom / 2 + .2, zLen / 2);
	cuboid(ctx, xe + .6, wallBottom / 2, zMid, .6, -wallBottom / 2 + .2, zLen / 2);
	const lanternMat = new MeshStandardNodeMaterial();
	{
		const pw2 = positionWorld;
		const grid = max(step(.88, fract(pw2.y.mul(9))), step(.9, fract(pw2.x.add(pw2.z).mul(7))));
		lanternMat.colorNode = vec3(.9, .75, .55);
		lanternMat.emissiveNode = vec3(1, .62, .3).mul(mix(float(9), float(2.5), grid));
		lanternMat.roughnessNode = float(.6);
	}
	const mats = {
		stone: wallMat,
		coping: copingMat,
		post: surface({
			map: tex.concrete,
			nmap: tex.concrete_n,
			rmap: tex.concrete_r
		}, {
			uvScale: 1 / 2.5,
			tint: [
				.62,
				.6,
				.57
			],
			normalScale: 1.4,
			macro: .5,
			streaks: .5
		}),
		lantern: lanternMat,
		railMetal: metal({
			color: [
				.1,
				.1,
				.11
			],
			rough: .3,
			metal: .9
		}),
		darkMetal: metal({
			color: [
				.12,
				.1,
				.09
			],
			rough: .5
		}),
		hole: emissiveMat([
			0,
			0,
			0
		], 0)
	};
	const g = b.build(mats, {
		worldUV: {
			stone: 1,
			coping: 1,
			post: 1
		},
		chunk: 60
	});
	g.name = "riverbanks";
	root.add(g);
	return {
		api: {
			waterLevel: W,
			xWest: xw,
			xEast: xe,
			railX
		},
		water: waterMesh,
		reflector: refl
	};
}
//#endregion
//#region src/systems/landmarks/trees.js
async function buildTrees(ctx, tex, root) {
	const P = ctx.layout.promenade;
	ctx.layout.river.waterLevel;
	const variants = await Promise.all([
		0,
		1,
		2,
		3
	].map((i) => ctx.assets.gltf(`models/landmarks/cherry_tree_${i}.glb`)));
	const rng = mulberry32(4242);
	const bridgeZ = ctx.layout.bridges[0].z;
	const rail = ctx.layout.elevatedRail, ex = ctx.layout.expressway;
	const spots = [];
	for (let z = P.zStart - 4; z > P.zEnd + 4; z -= 9 + rng() * 3.5) {
		if (Math.abs(z - bridgeZ) < 16) continue;
		if (Math.abs(z - rail.z) < 6 || Math.abs(z - ex.z) < 4) continue;
		const x = P.xMin + 1.6 + rng() * 1.4;
		spots.push({
			x,
			z,
			v: Math.floor(rng() * 4),
			rot: (rng() - .5) * .7,
			s: .85 + rng() * .3
		});
	}
	const bark = new MeshStandardNodeMaterial();
	{
		const u0 = uv();
		const alb = texture(tex.bark, u0).rgb;
		const n = mx_noise_float(positionWorld.mul(1.3)).mul(.5).add(.5);
		const up = clamp(normalWorld.y, 0, 1);
		let c = alb.mul(vec3(.62, .55, .52)).mul(mix(.6, 1.1, n)).mul(mix(float(1), float(.55), U.wet));
		c = mix(c, vec3(.05, .07, .03), up.mul(.35).mul(smoothstep(.4, .8, n)));
		bark.colorNode = c;
		const r = texture(tex.bark_r, u0).r;
		bark.roughnessNode = clamp(mix(r, r.mul(.35).add(.1), U.wet.mul(mix(.55, 1, up))), .08, 1);
		bark.metalnessNode = float(0);
		bark.normalNode = normalMap(texture(tex.bark_n, u0), vec2(1.6, 1.6));
	}
	const blossom = new MeshStandardNodeMaterial({
		side: 2,
		alphaTest: .5,
		transparent: false
	});
	{
		const u0 = uv();
		const t = texture(tex.blossom, u0);
		const u1 = attribute("uv1", "vec2");
		const pw = positionWorld;
		const tint = mix(vec3(1, .58, .74), vec3(1, .85, .9), u1.x);
		const ao = mix(float(.18), float(1), smoothstep(.2, .95, u1.y));
		const base = t.rgb.mul(tint).mul(ao);
		blossom.colorNode = base;
		const facing = abs(dot(normalFlat, normalize(positionView)));
		blossom.opacityNode = t.a.mul(smoothstep(.08, .38, facing).mul(.6).add(.4)).add(t.a.mul(0));
		blossom.roughnessNode = float(.55);
		blossom.metalnessNode = float(0);
		const lowGlow = smoothstep(9, 2.5, pw.y);
		const riverSide = smoothstep(P.xMin, P.xMax + 1, pw.x);
		const lantern = vec3(1, .55, .42).mul(lowGlow.mul(riverSide.mul(.6).add(.4))).mul(.55);
		const city = vec3(.9, .35, .65).mul(.12);
		blossom.emissiveNode = base.mul(lantern.add(city)).mul(ao);
	}
	const m4 = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3();
	const yAxis = new Vector3(0, 1, 0);
	for (let vi = 0; vi < 4; vi++) {
		const g = variants[vi];
		if (!g) continue;
		let trunkGeo = null, blossomGeo = null;
		g.scene.traverse((o) => {
			if (!o.isMesh) return;
			if (o.name.startsWith("trunk") || o.material?.name === "bark") trunkGeo = o.geometry;
			else blossomGeo = o.geometry;
		});
		const list = spots.filter((sp) => sp.v === vi);
		if (!list.length) continue;
		const mk = (geo, mat, name) => {
			const im = new InstancedMesh(geo, mat, list.length);
			list.forEach((sp, i) => {
				q.setFromAxisAngle(yAxis, sp.rot);
				p.set(sp.x, groundY(ctx, sp.x, sp.z), sp.z);
				s.setScalar(sp.s);
				m4.compose(p, q, s);
				im.setMatrixAt(i, m4);
			});
			im.computeBoundingSphere();
			im.name = name;
			im.castShadow = false;
			im.receiveShadow = true;
			root.add(im);
			return im;
		};
		if (trunkGeo) mk(trunkGeo, bark, "cherry_trunk_" + vi);
		if (blossomGeo) mk(blossomGeo, blossom, "cherry_blossom_" + vi);
	}
	for (const sp of spots) cylinderCol(ctx, sp.x, 1.5, sp.z, 1.5, .35 * sp.s);
	if (tex.petals) {
		root.add(fallingPetals(ctx, tex, spots));
		root.add(flatPetals(ctx, tex, "water", spots));
		if (!ctx.engine?.systems?.some((x) => x.name === "ground")) root.add(flatPetals(ctx, tex, "ground", spots));
	}
	const grateGeo = new CylinderGeometry(.75, .75, .025, 24);
	const grateMat = new MeshStandardNodeMaterial();
	{
		const slots = float(0);
		grateMat.colorNode = mix(vec3(.025, .022, .02), vec3(0), slots);
		grateMat.roughnessNode = float(.55);
		grateMat.metalnessNode = float(.2);
	}
	const grates = new InstancedMesh(grateGeo, grateMat, spots.length);
	spots.forEach((sp, i) => {
		m4.compose(p.set(sp.x, groundY(ctx, sp.x, sp.z) + .015, sp.z), q.identity(), s.setScalar(1));
		grates.setMatrixAt(i, m4);
	});
	grates.computeBoundingSphere();
	root.add(grates);
	return { spots };
}
function petalMaterial(tex, kind) {
	const m = new MeshStandardNodeMaterial({
		side: 2,
		alphaTest: .4
	});
	const cell = attribute("aCell", "float");
	const u0 = uv();
	const cu = vec2(fract(cell.div(4)), floor(cell.div(4)).div(4));
	const t = texture(tex.petals, u0.mul(.25).add(vec2(cu.x, float(.75).sub(cu.y))));
	const base = t.rgb.mul(vec3(1, .86, .9));
	m.colorNode = kind === "ground" ? base.mul(.75) : base;
	m.opacityNode = t.a;
	m.roughnessNode = float(kind === "falling" ? .5 : .25);
	m.metalnessNode = float(0);
	m.emissiveNode = base.mul(vec3(.9, .45, .45)).mul(kind === "falling" ? .35 : .08);
	return m;
}
function fallingPetals(ctx, tex, spots) {
	const N = 5e3;
	const rng = mulberry32(99);
	const pos = new Float32Array(N * 4 * 3), base = new Float32Array(N * 4 * 4), cellA = new Float32Array(N * 4), uvs = new Float32Array(N * 8);
	const idx = new Uint32Array(N * 6);
	const corners = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	];
	for (let i = 0; i < N; i++) {
		const sp = spots[Math.floor(rng() * spots.length)];
		const bx = sp.x + (rng() - .3) * 12, bz = sp.z + (rng() - .5) * 12, by = rng() * 9, seed = rng();
		const c = Math.floor(rng() * 16);
		for (let k = 0; k < 4; k++) {
			const vi = i * 4 + k;
			pos.set([
				corners[k][0] * .022,
				corners[k][1] * .022,
				0
			], vi * 3);
			base.set([
				bx,
				by,
				bz,
				seed
			], vi * 4);
			cellA[vi] = c;
			uvs.set([(corners[k][0] + 1) / 2, (corners[k][1] + 1) / 2], vi * 2);
		}
		idx.set([
			i * 4,
			i * 4 + 1,
			i * 4 + 2,
			i * 4,
			i * 4 + 2,
			i * 4 + 3
		], i * 6);
	}
	const g = new BufferGeometry();
	g.setAttribute("position", new BufferAttribute(pos, 3));
	g.setAttribute("aBase", new BufferAttribute(base, 4));
	g.setAttribute("aCell", new BufferAttribute(cellA, 1));
	g.setAttribute("uv", new BufferAttribute(uvs, 2));
	g.setIndex(new BufferAttribute(idx, 1));
	g.boundingSphere = new Sphere(new Vector3(134, 5, -230), 320);
	const m = petalMaterial(tex, "falling");
	const b = attribute("aBase", "vec4");
	const sd = b.w;
	const H = 9;
	const tt = time.add(sd.mul(100));
	const fallY = fract(b.y.div(H).sub(time.mul(mix(.06, .11, sd)))).mul(H).add(.02);
	const drift = vec3(sin(tt.mul(.9)).mul(.6).add(time.mul(.35).mul(mix(.5, 1, sd))), 0, cos(tt.mul(.7)).mul(.5).sub(time.mul(.12)));
	const wx = fract(drift.x.div(14)).mul(14).sub(7);
	const wz = fract(drift.z.div(14)).mul(14).sub(7);
	const ang = tt.mul(mix(2, 5, sd));
	const lp = positionLocal;
	const ca = cos(ang), sa = sin(ang);
	const rot = vec3(lp.x.mul(ca), lp.y, lp.x.mul(sa).add(lp.y.mul(cos(ang.mul(.7)).mul(.6))));
	m.positionNode = vec3(b.x.add(wx), fallY, b.z.add(wz)).add(rot);
	const mesh = new Mesh(g, m);
	mesh.name = "falling_petals";
	return mesh;
}
function flatPetals(ctx, tex, kind, spots) {
	const R = ctx.layout.river, P = ctx.layout.promenade;
	const N = kind === "water" ? 9e3 : 14e3;
	const rng = mulberry32(kind === "water" ? 5 : 6);
	const pos = new Float32Array(N * 4 * 3), cellA = new Float32Array(N * 4), uvs = new Float32Array(N * 8), base = new Float32Array(N * 4 * 4);
	const idx = new Uint32Array(N * 6);
	const xw = R.xCenter - R.halfWidth;
	for (let i = 0; i < N; i++) {
		let x, z, y;
		if (kind === "water") {
			x = xw + .5 + Math.pow(rng(), 2.2) * 30;
			z = P.zStart - rng() * (P.zStart - P.zEnd);
			if (rng() < .5) {
				z = spots[Math.floor(rng() * spots.length)].z + (rng() - .5) * 16;
				x = xw + .4 + Math.pow(rng(), 3) * 10;
			}
			y = R.waterLevel + .012;
		} else {
			const c = spots[Math.floor(rng() * spots.length)];
			const r = Math.pow(rng(), .7) * 7;
			const a = rng() * Math.PI * 2;
			x = Math.min(P.xMax - .5, Math.max(P.xMin + .2, c.x + 2 + Math.cos(a) * r));
			z = c.z + Math.sin(a) * r;
			y = groundY(ctx, x, z) + .008 + rng() * .004;
		}
		const s = .018 + rng() * .012, a = rng() * Math.PI * 2;
		const c = Math.floor(rng() * 16);
		const cs = Math.cos(a), sn = Math.sin(a);
		const corners = [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		];
		for (let k = 0; k < 4; k++) {
			const vi = i * 4 + k;
			const lx = corners[k][0] * s, lz = corners[k][1] * s;
			pos.set([
				x + lx * cs - lz * sn,
				y,
				z + lx * sn + lz * cs
			], vi * 3);
			base.set([
				x,
				y,
				z,
				rng()
			], vi * 4);
			cellA[vi] = c;
			uvs.set([(corners[k][0] + 1) / 2, (corners[k][1] + 1) / 2], vi * 2);
		}
		idx.set([
			i * 4,
			i * 4 + 1,
			i * 4 + 2,
			i * 4,
			i * 4 + 2,
			i * 4 + 3
		], i * 6);
	}
	const g = new BufferGeometry();
	g.setAttribute("position", new BufferAttribute(pos, 3));
	g.setAttribute("aCell", new BufferAttribute(cellA, 1));
	g.setAttribute("aBase", new BufferAttribute(base, 4));
	g.setAttribute("uv", new BufferAttribute(uvs, 2));
	g.setIndex(new BufferAttribute(idx, 1));
	g.computeVertexNormals();
	g.computeBoundingSphere();
	const m = petalMaterial(tex, kind);
	if (kind === "water") {
		const b = attribute("aBase", "vec4");
		const lp = positionLocal;
		m.positionNode = vec3(lp.x, lp.y.add(sin(time.mul(1.3).add(b.w.mul(30))).mul(.006)), lp.z.add(sin(time.mul(.08).add(b.w.mul(6.28))).mul(.9)));
	}
	const mesh = new Mesh(g, m);
	mesh.name = kind + "_petals";
	return mesh;
}
//#endregion
//#region src/systems/landmarks/bridge.js
function buildBridge(ctx, tex, root) {
	const R = ctx.layout.river;
	const out = [];
	for (const bd of ctx.layout.bridges) {
		const Z = bd.z, D = bd.deckY;
		const xw = R.xCenter - R.halfWidth, xe = R.xCenter + R.halfWidth;
		const xa = xw - 14, xb = xe + 14;
		const hw = 6;
		const b = new Batch();
		b.box("concrete", xb - xa, .45, 12, (xa + xb) / 2, D - .22, Z);
		b.box("paving", xb - xa, .05, 11.2, (xa + xb) / 2, D + .02, Z);
		for (const s of [-1, 1]) {
			b.box("steelPaint", xb - xa, 1.4, .5, (xa + xb) / 2, D - .9, Z + s * 5.75);
			b.box("ledCyan", xb - xa - 2, .05, .04, (xa + xb) / 2, D - 1.55, Z + s * 6.02);
			for (let x = xa + 1; x < xb; x += 2) b.box("steelPaint", .08, 1.1, .08, x, D + .55, Z + s * 5.85);
			b.box("steelPaint", xb - xa, .08, .12, (xa + xb) / 2, D + 1.1, Z + s * 5.85);
			b.box("glass", xb - xa, .9, .03, (xa + xb) / 2, D + .55, Z + s * 5.85);
		}
		for (let x = xa + 2; x < xb; x += 6) b.box("steelPaint", .4, .9, 11.4, x, D - .85, Z);
		const ax0 = xw + 2, ax1 = xe - 2;
		const archPt = (t) => new Vector3(ax0 + (ax1 - ax0) * t, D + 52 * t * (1 - t), 0);
		for (const s of [-1, 1]) {
			const zr = Z + s * 5.75;
			const N = 28;
			for (let i = 0; i < N; i++) {
				const a = archPt(i / N), c = archPt((i + 1) / N);
				a.z = zr;
				c.z = zr;
				beamBetween(b, "steelPaint", a, c, .7, 1);
				const al = a.clone(), cl = c.clone();
				al.y -= .55;
				cl.y -= .55;
				beamBetween(b, "ledArch", al, cl, .2, .06);
			}
			for (let i = 1; i < 14; i++) {
				const a = archPt(i / 14);
				b.box("cable", .06, a.y - D, .06, a.x, (a.y + D) / 2, zr);
			}
		}
		for (const t of [
			.3,
			.5,
			.7
		]) {
			const a = archPt(t);
			b.box("steelPaint", .5, .6, 11.5, a.x, a.y, Z);
		}
		for (const px of [xw - .5, xe + .5]) {
			const gy = R.waterLevel - 3;
			b.box("concrete", 3, D - 1.6 - gy, 13, px, (D - 1.6 + gy) / 2, Z);
		}
		for (const px of [xa + 1.5, xb - 1.5]) {
			const gy = groundY(ctx, px, Z);
			b.box("concrete", 3, D - 1.6 - gy, 12, px, (D - 1.6 + gy) / 2, Z);
			cuboid(ctx, px, (D + gy) / 2, Z, 1.5, (D - gy) / 2, hw);
		}
		const lights = [];
		for (let x = xa + 6; x < xb - 3; x += 16) for (const s of [-1, 1]) {
			const zz = Z + s * 5.5;
			b.box("steelPaint", .14, 5.2, .14, x, D + 2.6, zz);
			b.box("steelPaint", .5, .18, .5, x, D + 5.25, zz);
			b.box("lampWarm", .42, .06, .42, x, D + 5.13, zz);
			const l = new PointLight(16765856, 90, 20, 1.5);
			l.position.set(x, D + 4.8, zz - s * .4);
			root.add(l);
			lights.push(l);
		}
		for (const x of [
			xw + 12,
			R.xCenter,
			xe - 12
		]) {
			const l = new PointLight(10479871, 120, 22, 1.4);
			l.position.set(x, D - 2.2, Z);
			root.add(l);
		}
		const stairs = [{
			x: xw - 9,
			dir: 1
		}, {
			x: xe + 9,
			dir: -1
		}];
		for (const st of stairs) {
			const z0 = Z + hw + 1, run = 14, steps = 28;
			const gy = groundY(ctx, st.x, z0 + run);
			b.box("concrete", 3.2, .4, 3, st.x, D - .2, Z + hw + .5);
			for (let i = 0; i < steps; i++) {
				const y = D - (i + 1) * (D - gy) / steps;
				const z = z0 + (i + .5) * run / steps;
				b.box("paving", 3, .06, .52, st.x, y + (D - gy) / steps, z);
				b.box("concrete", 3, (D - gy) / steps, run / steps, st.x, y + (D - gy) / steps / 2, z);
			}
			for (const s of [-1, 1]) {
				const a = new Vector3(st.x + s * 1.6, D + .5, z0), c = new Vector3(st.x + s * 1.6, gy + .5, z0 + run);
				beamBetween(b, "concrete", a, c, .25, 1.2);
				const a2 = a.clone(), c2 = c.clone();
				a2.y += .5;
				c2.y += .5;
				beamBetween(b, "steelPaint", a2, c2, .06, .06);
				const a3 = a.clone(), c3 = c.clone();
				a3.y -= .35;
				c3.y -= .35;
				a3.x -= s * .14;
				c3.x -= s * .14;
				beamBetween(b, "ledWarm", a3, c3, .02, .04);
			}
			const len = Math.hypot(run, D - gy), ang = Math.atan2(D - gy, run);
			const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), ang);
			cuboidRot(ctx, st.x, (D + gy) / 2 - .15, z0 + run / 2, 1.5, .15, len / 2, q);
		}
		cuboid(ctx, (xa + xb) / 2, D - .25, Z, (xb - xa) / 2, .25, hw);
		for (const s of [-1, 1]) cuboid(ctx, (xa + xb) / 2, D + .6, Z + s * 5.85, (xb - xa) / 2, .6, .1);
		const steelPaint = metal({
			color: [
				.16,
				.18,
				.2
			],
			rough: .4,
			metal: .6
		});
		const glass = new MeshStandardNodeMaterial({
			transparent: true,
			depthWrite: false,
			side: 2
		});
		glass.colorNode = vec3(.3, .4, .45);
		glass.opacityNode = float(.22);
		glass.roughnessNode = float(.05);
		const ledArch = new MeshStandardNodeMaterial();
		{
			const ph = fract(positionWorld.x.mul(.02).sub(time.mul(.15)));
			ledArch.colorNode = vec3(.02);
			ledArch.emissiveNode = mix(vec3(.2, .9, 1).mul(4), vec3(1, 1, 1).mul(9), smoothstep(.9, 1, ph));
		}
		const mats = {
			concrete: surface({
				map: tex.concrete,
				nmap: tex.concrete_n,
				rmap: tex.concrete_r
			}, {
				uvScale: 1 / 3.5,
				tint: [
					.8,
					.8,
					.8
				]
			}),
			paving: surface({
				map: tex.stonewall,
				nmap: tex.stonewall_n,
				rmap: tex.stonewall_r
			}, {
				uvScale: 1 / 1.5,
				tint: [
					.5,
					.5,
					.52
				],
				streaks: false,
				wetRough: .04
			}),
			steelPaint,
			glass,
			ledArch,
			cable: metal({
				color: [
					.3,
					.3,
					.32
				],
				rough: .3
			}),
			ledCyan: emissiveMat([
				.2,
				.85,
				1
			], 6),
			ledWarm: emissiveMat([
				1,
				.7,
				.4
			], 4),
			lampWarm: emissiveMat([
				1,
				.85,
				.65
			], 25)
		};
		const g = b.build(mats, {
			worldUV: {
				concrete: 1,
				paving: 1
			},
			chunk: 60
		});
		g.name = "bridge";
		root.add(g);
		out.push({
			z: Z,
			deckY: D,
			xStart: xa,
			xEnd: xb,
			width: 12
		});
	}
	return { api: out };
}
//#endregion
//#region src/systems/landmarks/props.js
function buildProps(ctx, tex, root, treeSpots) {
	const P = ctx.layout.promenade;
	const bridgeZ = ctx.layout.bridges[0].z;
	const rng = mulberry32(3131);
	const b = new Batch();
	const occupied = treeSpots.map((t) => t.z);
	const free = (z, r) => occupied.every((oz) => Math.abs(oz - z) > r) && Math.abs(z - bridgeZ) > 20;
	const bench = (x, z, ry) => {
		const y = groundY(ctx, x, z);
		const c = Math.cos(ry), s = Math.sin(ry);
		const L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
		for (let i = 0; i < 4; i++) {
			const [px, pz] = L(-.22 + i * .13, 0);
			b.box("wood", .11, .04, 1.8, px, y + .45, pz, ry);
		}
		for (let i = 0; i < 3; i++) {
			const [px, pz] = L(-.32 - i * .025, 0);
			b.box("wood", .03, .1, 1.8, px, y + .6 + i * .13, pz, ry, 0, -.18);
		}
		for (const lz of [-.75, .75]) {
			const [px, pz] = L(0, lz);
			b.box("iron", .55, .06, .06, px, y + .42, pz, ry);
			const [ax, az] = L(.2, lz), [bx, bz] = L(-.25, lz);
			b.box("iron", .06, .44, .06, ax, y + .22, az, ry);
			b.box("iron", .06, .9, .06, bx, y + .45, bz, ry, 0, -.18);
			const [rx, rz] = L(.05, lz * 1.07);
			b.box("iron", .5, .05, .05, rx, y + .65, rz, ry);
		}
		cuboid(ctx, x, y + .4, z, .35, .4, .9, ry);
	};
	const shrubGeo = new IcosahedronGeometry(1, 3);
	{
		const p = shrubGeo.attributes.position;
		const v = new Vector3();
		for (let i = 0; i < p.count; i++) {
			v.fromBufferAttribute(p, i);
			const n = Math.sin(v.x * 7.1) * Math.cos(v.y * 6.3) * Math.sin(v.z * 8.7) * .18 + Math.sin(v.x * 17 + v.z * 13) * .06;
			v.multiplyScalar(1 + n);
			p.setXYZ(i, v.x, v.y, v.z);
		}
		shrubGeo.computeVertexNormals();
	}
	const planter = (x, z, len) => {
		const y = groundY(ctx, x, z);
		b.box("stone", 1.2, .6, len, x, y + .3, z);
		b.box("coping", 1.3, .08, len + .1, x, y + .62, z);
		for (let k = 0; k < Math.round(len / .7); k++) {
			const sz = .38 + rng() * .2;
			b.add("shrub", shrubGeo, x + (rng() - .5) * .3, y + .62 + sz * .6, z - len / 2 + .35 + k * .7, 0, rng() * 6, 0, sz * 1.2, sz, sz * 1.2);
		}
		cuboid(ctx, x, y + .35, z, .6, .35, len / 2);
	};
	const torus = new TorusGeometry(.33, .022, 6, 28);
	const hub = new CylinderGeometry(.035, .035, .1, 8);
	const bike = (x, z, ry, tilt) => {
		const y = groundY(ctx, x, z);
		const m = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(tilt, ry, 0, "YXZ")), new Vector3(1, 1, 1));
		const sub = new Batch();
		for (const wx of [-.52, .52]) {
			sub.add("tire", torus, wx, .35, 0);
			sub.add("chrome", hub, wx, .35, 0, Math.PI / 2, 0, 0);
			for (let k = 0; k < 8; k++) {
				const a = k * Math.PI / 8;
				beamBetween(sub, "chrome", new Vector3(wx - Math.cos(a) * .31, .35 - Math.sin(a) * .31, 0), new Vector3(wx + Math.cos(a) * .31, .35 + Math.sin(a) * .31, 0), .006, .006);
			}
		}
		const V = (a, bb, c) => new Vector3(a, bb, c);
		const frame = [
			[V(-.52, .35, 0), V(-.1, .38, 0)],
			[V(-.1, .38, 0), V(-.2, .85, 0)],
			[V(-.1, .38, 0), V(.42, .78, 0)],
			[V(.42, .78, 0), V(.52, .35, 0)],
			[V(-.52, .35, 0), V(-.2, .8, 0)],
			[V(.42, .78, 0), V(.38, 1, 0)]
		];
		for (const [a, c] of frame) beamBetween(sub, "frame", a, c, .035, .035);
		sub.box("tire", .24, .05, .12, -.22, .9, 0);
		sub.box("chrome", .03, .03, .55, .36, 1.02, 0);
		sub.box("basket", .3, .22, .36, .6, .92, 0);
		sub.box("frame", .55, .02, .12, -.55, .72, 0);
		for (const [key, list] of sub.parts) for (const g of list) b.addMatrix(key, g, m);
	};
	let k = 0;
	for (let z = P.zStart - 8; z > P.zEnd + 8; z -= 7) {
		if (!free(z, 2.4)) continue;
		k++;
		const r = rng();
		if (k % 3 === 0 && r < .85) bench(P.xMin + 2.6, z, Math.PI / 2 * 0 + 0);
		else if (k % 5 === 1) planter(P.xMin + .8, z, 3.2);
		else if (k % 7 === 2) {
			bike(P.xMin + 3.4, z, Math.PI / 2 + (rng() - .5) * .4, -.12);
			bike(P.xMin + 3.4, z - .7, Math.PI / 2 + (rng() - .5) * .4, .1);
		}
	}
	bike(P.xMax - .9, -32, .08, .16);
	bike(P.xMax - .9, -78, -.05, .16);
	const wood = surface({
		map: tex.wood,
		nmap: tex.wood_slats_n,
		rmap: tex.wood_slats_r
	}, {
		uvScale: 1 / 1.2,
		tint: [
			.75,
			.6,
			.5
		],
		streaks: false,
		detail: false,
		wetRough: .1
	});
	const shrub = new MeshStandardNodeMaterial();
	{
		const n = mx_noise_float(positionWorld.mul(9)).mul(.5).add(.5);
		const n2 = mx_noise_float(positionWorld.mul(2.1)).mul(.5).add(.5);
		shrub.colorNode = mix(vec3(.015, .035, .012), vec3(.05, .09, .03), n).mul(mix(.6, 1.2, n2));
		shrub.roughnessNode = mix(float(.7), float(.25), U.wet.mul(n));
		shrub.metalnessNode = float(0);
	}
	const mats = {
		wood,
		shrub,
		iron: metal({
			color: [
				.05,
				.05,
				.055
			],
			rough: .45,
			metal: .8
		}),
		stone: surface({
			map: tex.concrete,
			nmap: tex.concrete_n,
			rmap: tex.concrete_r
		}, {
			uvScale: 1 / 1.5,
			tint: [
				.6,
				.58,
				.55
			]
		}),
		coping: surface({
			map: tex.stonewall,
			nmap: tex.stonewall_n,
			rmap: tex.stonewall_r
		}, {
			uvScale: 1 / 1.2,
			tint: [
				.5,
				.5,
				.5
			],
			streaks: false
		}),
		tire: metal({
			color: [
				.02,
				.02,
				.02
			],
			rough: .5,
			metal: 0
		}),
		chrome: metal({
			color: [
				.7,
				.7,
				.72
			],
			rough: .15,
			metal: 1
		}),
		frame: metal({
			color: [
				.45,
				.05,
				.06
			],
			rough: .3,
			metal: .3
		}),
		basket: metal({
			color: [
				.3,
				.3,
				.32
			],
			rough: .35,
			metal: .9
		})
	};
	const g = b.build(mats, {
		worldUV: {
			wood: 1,
			stone: 1,
			coping: 1
		},
		chunk: 60
	});
	g.name = "promenade_props";
	root.add(g);
}
//#endregion
//#region src/systems/landmarks/index.js
var optional = async (name, fn) => {
	try {
		return await fn();
	} catch (e) {
		console.error(`[landmarks] ${name} failed`, e);
		return null;
	}
};
var landmarks_default = {
	async init(ctx) {
		const root = new Group();
		root.name = "landmarks";
		ctx.scene.add(root);
		this.root = root;
		const tex = await loadTextures(ctx);
		this.tex = tex;
		this.updaters = [];
		if (!ctx.engine?.systems?.some((s) => s.name === "ground")) {
			const R = ctx.layout.river;
			const m = new MeshStandardNodeMaterial({
				color: 789518,
				roughness: .7
			});
			const w = new Mesh(new PlaneGeometry(1400, 2e3).rotateX(-Math.PI / 2), m);
			w.position.set(R.xCenter - R.halfWidth - 700, 0, -300);
			root.add(w);
			const e = new Mesh(new PlaneGeometry(1400, 2e3).rotateX(-Math.PI / 2), m);
			e.position.set(R.xCenter + R.halfWidth + 700, 0, -300);
			root.add(e);
		}
		const api = {};
		const rail = await optional("rail", () => buildRail(ctx, tex, root));
		if (rail) {
			api.rail = rail.api;
			this.updaters.push(rail.update);
		}
		const ex = await optional("expressway", () => buildExpressway(ctx, tex, root));
		if (ex) api.expressway = ex.api;
		const river = await optional("river", () => buildRiver(ctx, tex, root));
		if (river) api.river = river.api;
		const trees = await optional("trees", () => buildTrees(ctx, tex, root));
		await optional("props", () => buildProps(ctx, tex, root, trees?.spots || []));
		const br = await optional("bridge", () => buildBridge(ctx, tex, root));
		if (br) api.bridges = br.api;
		const sky = await optional("skyline", () => buildSkyline(ctx, tex, root));
		if (sky) api.skyline = { towers: sky.towers.map((t) => ({
			x: t.x,
			z: t.z,
			w: t.w,
			d: t.d,
			h: t.h
		})) };
		ctx.api.landmarks = api;
	},
	update(dt, t, ctx) {
		U.wet.value = ctx.weather?.wetness ?? 1;
		U.lightning.value = ctx.weather?.lightning ?? 0;
		for (const u of this.updaters) u(dt, t, ctx);
	}
};
//#endregion
export { landmarks_default as default };
