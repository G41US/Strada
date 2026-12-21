import { At as positionView, Cn as MeshStandardNodeMaterial, Gt as sin, H as hash, I as float, Jt as step, Kt as smoothstep, L as floor, Mt as pow, N as dot, Ot as positionGeometry, R as fract, S as clamp, Sn as MeshPhysicalNodeMaterial, U as instanceColor, W as instanceIndex, X as length, _t as normalView, b as cameraPosition, dn as vec4, en as time, jt as positionWorld, ln as vec2, mt as normalGeometry, ot as mix, rn as uniform, rt as max, sn as uv, u as abs, un as vec3, x as cameraViewMatrix, xn as MeshBasicNodeMaterial, xt as normalize } from "./three.tsl-Dun_zG8i.js";
import { Dt as DynamicDrawUsage, E as Box3, Ht as Frustum, Lt as Float32BufferAttribute, Nr as PointLight, U as Color, Wr as Quaternion, Z as ConeGeometry, _a as SpotLight, ar as Mesh, fa as Sphere, in as InstancedBufferAttribute, ir as Matrix4, j as BufferGeometry, jr as PlaneGeometry, jt as Euler, no as Vector3, pa as SphereGeometry, qt as Group, sn as InstancedMesh, tr as MathUtils } from "./three.core-BxItva8t.js";
import { n as mergeGeometries } from "./BufferGeometryUtils-CZtzgo-3.js";
import { d as hash21, f as hash23, s as wetUniforms, y as vnoise } from "./wet-oVgOMK9T.js";
//#region src/systems/vehicles/models.js
var TYPES = [
	"hero",
	"kei",
	"taxi",
	"van",
	"av"
];
var LOD_SUFFIX = [
	"",
	"_lod1",
	"_lod2",
	"_lod3"
];
var FLIP = new Matrix4().makeRotationY(Math.PI);
function cleanGeom(g, m) {
	const out = new BufferGeometry();
	out.setAttribute("position", g.getAttribute("position").clone());
	if (g.getAttribute("normal")) out.setAttribute("normal", g.getAttribute("normal").clone());
	if (g.index) out.setIndex(g.index.clone());
	out.applyMatrix4(m);
	if (!out.getAttribute("normal")) out.computeVertexNormals();
	return out.index ? out : out;
}
function ensureIndexed(list) {
	if (!list.some((g) => !g.index)) return list;
	return list.map((g) => g.index ? g.toNonIndexed() : g);
}
function extract(gltf) {
	const scene = gltf.scene;
	scene.updateMatrixWorld(true);
	const body = /* @__PURE__ */ new Map();
	const wheelGeo = /* @__PURE__ */ new Map();
	const slots = [];
	let wheelRadius = .33;
	const wheelNodes = [];
	scene.traverse((o) => {
		if (/^wheel_/.test(o.name) && !wheelNodes.includes(o) && !/^wheel_/.test(o.parent?.name || "")) wheelNodes.push(o);
	});
	const isWheelDesc = (o) => {
		for (let p = o; p; p = p.parent) if (wheelNodes.includes(p)) return p;
		return null;
	};
	scene.traverse((o) => {
		if (!o.isMesh) return;
		const wn = isWheelDesc(o);
		const name = (o.material?.name || "trim").replace(/\.\d+$/, "");
		if (wn) {
			if (wn.name !== "wheel_FR") return;
			const local = new Matrix4().copy(wn.matrixWorld).invert().multiply(o.matrixWorld);
			const g = cleanGeom(o.geometry, local);
			if (!wheelGeo.has(name)) wheelGeo.set(name, []);
			wheelGeo.get(name).push(g);
		} else {
			const g = cleanGeom(o.geometry, new Matrix4().multiplyMatrices(FLIP, o.matrixWorld));
			if (!body.has(name)) body.set(name, []);
			body.get(name).push(g);
		}
	});
	for (const wn of wheelNodes) {
		const m = new Matrix4().multiplyMatrices(FLIP, wn.matrixWorld);
		const pos = new Vector3(), quat = new Quaternion(), scl = new Vector3();
		m.decompose(pos, quat, scl);
		slots.push({
			name: wn.name,
			pos,
			quat,
			front: /F[LR]$/.test(wn.name)
		});
		wheelRadius = pos.y;
	}
	const merge = (map) => {
		const out = [];
		for (const [mat, list] of map) {
			const g = list.length === 1 ? list[0] : mergeGeometries(ensureIndexed(list), false);
			if (!g) continue;
			g.computeBoundingSphere();
			out.push({
				mat,
				geom: g
			});
		}
		return out;
	};
	const parts = merge(body);
	const box = new Box3();
	for (const p of parts) {
		p.geom.computeBoundingBox();
		box.union(p.geom.boundingBox);
	}
	return {
		parts,
		wheel: merge(wheelGeo),
		slots,
		wheelRadius,
		box
	};
}
async function loadModels(ctx) {
	const models = {};
	await Promise.all(TYPES.map(async (type) => {
		const data = (await Promise.all(LOD_SUFFIX.map((s) => ctx.assets.gltf(`models/vehicles/${type}${s}.glb`)))).map((g) => g ? extract(g) : null);
		for (let i = 1; i < data.length; i++) if (!data[i]) data[i] = data[i - 1];
		if (!data[0]) {
			console.warn("[vehicles] missing model", type);
			return;
		}
		const box = data[0].box;
		const size = box.getSize(new Vector3());
		models[type] = {
			type,
			lods: data,
			slots: data[0].slots,
			wheelRadius: data[0].wheelRadius,
			box,
			size,
			length: size.z,
			width: size.x,
			height: size.y,
			axleF: data[0].slots.find((s) => s.front)?.pos.z ?? -size.z * .3,
			axleR: data[0].slots.find((s) => !s.front)?.pos.z ?? size.z * .3
		};
	}));
	return models;
}
//#endregion
//#region src/systems/vehicles/materials.js
var vehUniforms = {
	rain: wetUniforms.rain,
	wet: wetUniforms.wetness,
	headBoost: uniform(1),
	tailBoost: uniform(1)
};
function dropLayer(uv, scale, seed, density) {
	const q = uv.mul(scale).add(seed);
	const id = floor(q);
	const f = fract(q).sub(.5);
	const h = hash23(id.add(seed * 3.1));
	const c = h.xy.sub(.5).mul(.45);
	const r = h.z.mul(.2).add(.1);
	const d = f.sub(c);
	const dl = length(d);
	const on = step(float(1).sub(density), hash21(id.add(seed + 7.7)));
	const m = smoothstep(r, r.mul(.55), dl).mul(on);
	return {
		m,
		slope: d.div(r).mul(m)
	};
}
function rainNodes({ beadScale = 1, streaks = true, strength = 1 } = {}) {
	const p = positionGeometry;
	const n = normalGeometry;
	const wet = vehUniforms.wet;
	const up = smoothstep(.3, .75, n.y);
	const side = float(1).sub(up).mul(smoothstep(-.35, 0, n.y));
	const uvTop = vec2(p.x, p.z);
	const a = dropLayer(uvTop, 26 * beadScale, 0, .55);
	const b = dropLayer(uvTop, 41 * beadScale, 13, .5);
	const c = dropLayer(uvTop, 67 * beadScale, 31, .45);
	const beadM = max(max(a.m, b.m), c.m).mul(up);
	const beadS = a.slope.add(b.slope).add(c.slope.mul(.7)).mul(up);
	const d = dropLayer(vec2(p.x.add(p.z), p.y), 48 * beadScale, 5, .35);
	let mask = beadM.add(d.m.mul(side));
	let off = vec3(beadS.x, 0, beadS.y).add(vec3(d.slope.x, d.slope.y, d.slope.x).mul(side).mul(.6));
	if (streaks) {
		const sx = p.x.add(p.z).mul(34);
		const sid = floor(sx);
		const hs = hash21(vec2(sid, 3.7));
		const speed = hs.mul(.5).add(.25);
		const fy = fract(p.y.mul(1.6).add(time.mul(speed)).add(hs.mul(9)));
		const fx = fract(sx).sub(.5).add(hs.sub(.5).mul(.5));
		const line = smoothstep(.16, .02, abs(fx)).mul(smoothstep(0, .05, fy)).mul(smoothstep(.55, .2, fy)).mul(step(.62, hs));
		const head = smoothstep(.08, 0, abs(fy.sub(.06))).mul(smoothstep(.3, 0, abs(fx)));
		const st = line.max(head).mul(side);
		mask = mask.add(st);
		off = off.add(vec3(fx.sign().mul(st).mul(.4), 0, 0));
	}
	const k = wet.mul(strength);
	return {
		mask: clamp(mask, 0, 1).mul(k),
		offset: off.mul(k)
	};
}
function perturbView(offsetGeom, amount) {
	const ov = cameraViewMatrix.mul(vec4(offsetGeom, 0)).xyz;
	return normalize(normalView.add(ov.mul(amount)));
}
function makePaint({ metalness = .55, roughness = .34, flake = 1, coatRough = .035, solid = false } = {}, paintNode = null) {
	const m = new MeshPhysicalNodeMaterial();
	const p = positionGeometry;
	const fc = p.mul(520);
	const fh = hash23(floor(vec2(fc.x.add(fc.z.mul(.71)), fc.y.add(fc.z.mul(.43)))));
	const flakeB = fh.x.sub(.5).mul(.22 * flake).add(1);
	const grime = smoothstep(.55, .12, p.y).mul(vnoise(vec2(p.x.add(p.z), p.y).mul(6)).mul(.6).add(.4));
	const rain = rainNodes({});
	m.colorNode = vec3(flakeB).mul(float(1).sub(grime.mul(.35)));
	if (paintNode) m.colorNode = m.colorNode.mul(paintNode);
	m.metalnessNode = float(solid ? .05 : metalness).mul(float(1).sub(grime.mul(.4)));
	m.roughnessNode = float(Math.max(roughness, .48)).add(grime.mul(.2)).add(fh.y.sub(.5).mul(.08 * flake));
	m.normalNode = perturbView(vec3(fh.x.sub(.5), fh.y.sub(.5), fh.z.sub(.5)).mul(.18 * flake).add(rain.offset.mul(.8)), 1);
	m.clearcoat = 1;
	m.clearcoatRoughnessNode = mix(float(coatRough), float(.012), rain.mask).add(grime.mul(.2));
	m.clearcoatNormalNode = perturbView(rain.offset, 1.1);
	m.envMapIntensity = 1;
	m.name = "veh_paint";
	return m;
}
function makeGlass({ opacity = .86 } = {}) {
	const m = new MeshPhysicalNodeMaterial({
		transparent: true,
		depthWrite: true,
		side: 0
	});
	const rain = rainNodes({
		beadScale: 1.4,
		strength: 1
	});
	m.colorNode = vec3(.012, .014, .018);
	m.metalnessNode = float(0);
	m.roughnessNode = mix(float(.03), float(0), rain.mask);
	m.opacityNode = float(opacity).add(rain.mask.mul(.1));
	m.normalNode = perturbView(rain.offset, 1.4);
	m.specularIntensity = 1;
	m.ior = 1.52;
	m.name = "veh_glass";
	return m;
}
function makeStd(name, { color = 1052688, metalness = 0, roughness = .5, wetRough = null, rain = false, emissive = null } = {}) {
	const m = new MeshStandardNodeMaterial();
	m.colorNode = vec3(new Color(color).r, new Color(color).g, new Color(color).b);
	m.metalnessNode = float(metalness);
	if (rain) {
		const r = rainNodes({
			strength: .7,
			streaks: false
		});
		m.roughnessNode = mix(float(roughness), float(wetRough ?? roughness), vehUniforms.wet).mul(float(1).sub(r.mask.mul(.7)));
		m.normalNode = perturbView(r.offset, .8);
	} else m.roughnessNode = wetRough != null ? mix(float(roughness), float(wetRough), vehUniforms.wet) : float(roughness);
	if (emissive) m.emissiveNode = emissive;
	m.name = "veh_" + name;
	return m;
}
function makeHeadLight(L = instanceColor) {
	const m = new MeshStandardNodeMaterial();
	m.colorNode = vec3(.02);
	m.roughnessNode = float(.1);
	m.metalnessNode = float(0);
	const s = L.x.mul(vehUniforms.headBoost);
	m.emissiveNode = vec3(.86, .93, 1).mul(s.mul(38));
	m.name = "veh_head";
	return m;
}
function makeTailLight(L = instanceColor) {
	const m = new MeshStandardNodeMaterial();
	m.colorNode = vec3(.06, 0, 0);
	m.roughnessNode = float(.15);
	m.metalnessNode = float(0);
	const ledMod = smoothstep(0, .25, fract(positionGeometry.x.mul(55))).mul(smoothstep(1, .75, fract(positionGeometry.x.mul(55)))).mul(.35).add(.65);
	const s = L.y.mul(3.2).add(L.z.mul(11)).mul(vehUniforms.tailBoost).mul(ledMod);
	m.emissiveNode = vec3(1, .035, .02).mul(s).add(vec3(.5, .02, .02).mul(s.mul(.08).pow(2)));
	m.name = "veh_tail";
	return m;
}
function makeTurn(L = instanceColor) {
	const m = new MeshStandardNodeMaterial();
	m.colorNode = vec3(.3, .12, 0);
	m.roughnessNode = float(.2);
	m.emissiveNode = vec3(1, .42, .02).mul(L.y.mul(.6));
	m.name = "veh_turn";
	return m;
}
function makeAux(kind, L = instanceColor) {
	const m = new MeshStandardNodeMaterial();
	m.colorNode = vec3(.05);
	m.roughnessNode = float(.3);
	if (kind === "taxi") m.emissiveNode = vec3(1, .75, .35).mul(L.y.mul(4));
	else if (kind === "av") {
		const pulse = sin(time.mul(6).add(positionGeometry.x.mul(3))).mul(.15).add(.85);
		m.emissiveNode = vec3(.15, .75, 1).mul(L.y.mul(14).mul(pulse));
	} else m.emissiveNode = vec3(.2, .7, 1).mul(L.y.mul(3));
	m.name = "veh_aux_" + kind;
	return m;
}
function makePlate(L = instanceColor) {
	const m = new MeshStandardNodeMaterial();
	const p = positionGeometry;
	const g = vec2(p.x.mul(60), p.y.mul(30));
	const ch = step(.45, hash21(floor(g))).mul(step(.25, fract(g.x))).mul(step(.2, fract(g.y)));
	smoothstep(0, .01, abs(fract(p.y.mul(6)).sub(.5)).sub(.2));
	m.colorNode = mix(vec3(.72, .74, .68), vec3(.05, .25, .1), ch.mul(.85));
	m.roughnessNode = float(.4);
	m.emissiveNode = vec3(.06, .06, .055).mul(L.y);
	m.name = "veh_plate";
	return m;
}
function buildMaterialSet(type, solo = null) {
	const L = solo ? solo.light : instanceColor;
	const paintCfg = {
		hero: {
			metalness: .7,
			roughness: .3,
			flake: 1
		},
		kei: {
			metalness: .35,
			roughness: .36,
			flake: .6
		},
		taxi: {
			metalness: .05,
			roughness: .32,
			flake: .2,
			solid: true
		},
		van: {
			metalness: .1,
			roughness: .42,
			flake: .2,
			solid: true
		},
		av: {
			metalness: .75,
			roughness: .26,
			flake: 1
		}
	}[type] || {};
	const rimCfg = {
		hero: {
			color: 723724,
			metalness: 1,
			roughness: .32
		},
		kei: {
			color: 10132640,
			metalness: 1,
			roughness: .38
		},
		taxi: {
			color: 12106429,
			metalness: 1,
			roughness: .25
		},
		van: {
			color: 13158596,
			metalness: .6,
			roughness: .45
		},
		av: {
			color: 2105378,
			metalness: 1,
			roughness: .3
		}
	}[type];
	return {
		paint: makePaint(paintCfg, solo ? solo.paint : null),
		glass: makeGlass({ opacity: type === "av" ? .78 : .86 }),
		chrome: makeStd("chrome", {
			color: 15921908,
			metalness: 1,
			roughness: .06
		}),
		rubber: makeStd("rubber", {
			color: 723724,
			roughness: .82,
			wetRough: .5
		}),
		lights_head: makeHeadLight(L),
		lights_tail: makeTailLight(L),
		interior: makeStd("interior", {
			color: 920844,
			roughness: .8
		}),
		trim: makeStd("trim", {
			color: 328966,
			roughness: .32,
			wetRough: .12,
			rain: true
		}),
		rim: makeStd("rim", rimCfg),
		metal: makeStd("metal", {
			color: 6974060,
			metalness: 1,
			roughness: .42
		}),
		caliper: makeStd("caliper", {
			color: type === "hero" ? 11538448 : 2763308,
			roughness: .4
		}),
		plate: makePlate(L),
		lights_aux: makeAux(type, L),
		lights_turn: makeTurn(L)
	};
}
var PAINT_MATS = /* @__PURE__ */ new Set(["paint"]);
var LIGHT_MATS = /* @__PURE__ */ new Set([
	"lights_head",
	"lights_tail",
	"lights_turn",
	"lights_aux",
	"plate"
]);
//#endregion
//#region src/systems/vehicles/fleet.js
var _m$1 = new Matrix4();
var _w = new Matrix4();
var _q$1 = new Quaternion();
var _q2 = new Quaternion();
var _v$2 = new Vector3();
var _s = new Vector3(1, 1, 1);
var _c = new Color();
var _sphere = new Sphere();
var _frustum = new Frustum();
var _pm = new Matrix4();
var AX = new Vector3(1, 0, 0);
var AY = new Vector3(0, 1, 0);
var Fleet = class {
	constructor(scene, models, capacity) {
		this.scene = scene;
		this.models = models;
		this.group = new Group();
		this.group.name = "vehicles_fleet";
		scene.add(this.group);
		this.sets = {};
		this.mats = {};
		this.lodDist = [
			16,
			45,
			110
		];
		this.maxLod0 = 4;
		for (const type in models) {
			const M = models[type];
			const mats = buildMaterialSet(type);
			this.mats[type] = mats;
			const cap = Math.max(1, capacity[type] || 0);
			this.sets[type] = M.lods.map((L, lod) => {
				const mk = (geom, matName, count) => {
					const mat = mats[matName] || mats.trim;
					const mesh = new InstancedMesh(geom, mat, count);
					mesh.instanceMatrix.setUsage(DynamicDrawUsage);
					if (PAINT_MATS.has(matName) || LIGHT_MATS.has(matName)) {
						mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
						mesh.instanceColor.setUsage(DynamicDrawUsage);
					}
					mesh.frustumCulled = false;
					mesh.count = 1;
					mesh.visible = true;
					mesh.castShadow = false;
					mesh.receiveShadow = lod === 0;
					mesh.name = `veh_${type}_l${lod}_${matName}`;
					mesh.userData.matName = matName;
					this.group.add(mesh);
					return mesh;
				};
				return {
					body: L.parts.map((p) => mk(p.geom, p.mat, cap)),
					wheel: L.wheel.map((p) => mk(p.geom, p.mat, cap * 4)),
					n: 0,
					cap,
					slots: /* @__PURE__ */ new Map(),
					seen: /* @__PURE__ */ new Map(),
					free: [],
					hi: 0
				};
			});
		}
		this.initSoloPool({
			hero: 3,
			kei: 3,
			taxi: 3,
			van: 2,
			av: 1
		});
	}
	makeSolo(type) {
		const M = this.models[type];
		const solo = {
			paint: uniform(new Color(1, 1, 1)),
			light: uniform(new Vector3(1, 1, 0))
		};
		const mats = buildMaterialSet(type, solo);
		const g = new Group();
		g.name = "veh_solo_" + type;
		for (const p of M.lods[0].parts) {
			const m = new Mesh(p.geom, mats[p.mat] || mats.trim);
			m.receiveShadow = true;
			m.frustumCulled = false;
			g.add(m);
		}
		const wheels = M.slots.map(() => {
			const w = new Group();
			for (const p of M.lods[0].wheel) {
				const m = new Mesh(p.geom, mats[p.mat] || mats.trim);
				m.frustumCulled = false;
				w.add(m);
			}
			g.add(w);
			return w;
		});
		this.group.add(g);
		return {
			g,
			wheels,
			solo,
			mats,
			type,
			car: null
		};
	}
	initSoloPool(perType) {
		this.soloPool = {};
		for (const type in this.models) {
			const n = perType[type] ?? 3;
			this.soloPool[type] = Array.from({ length: n }, () => this.makeSolo(type));
		}
		this.soloMax = 7;
	}
	applySolo(S, c) {
		S.car = c;
		c._soloR = S;
		S.g.visible = true;
		S.g.position.copy(c.pos);
		S.g.quaternion.copy(c.quat);
		S.solo.paint.value.copy(c.paint);
		S.solo.light.value.copy(c.light);
		this.models[c.type].slots.forEach((sl, w) => {
			const W = S.wheels[w];
			_q$1.setFromAxisAngle(AY, sl.front ? c.steer || 0 : 0);
			_q2.setFromAxisAngle(AX, c.spin || 0);
			W.quaternion.copy(_q$1).multiply(_q2).multiply(sl.quat);
			W.position.copy(sl.pos);
			if (c.susp) W.position.y += c.susp[w] || 0;
		});
	}
	update(cars, camera) {
		this.frame = (this.frame || 0) + 1;
		const F = this.frame;
		_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
		_frustum.setFromProjectionMatrix(_pm, camera.coordinateSystem);
		const cp = camera.position;
		const list = this._list || (this._list = []);
		list.length = 0;
		for (const c of cars) {
			if (!this.sets[c.type] || c.visible === false) continue;
			c._d2 = cp.distanceToSquared(c.pos);
			if (!c.solo) {
				_sphere.center.copy(c.pos);
				_sphere.center.y += .8;
				_sphere.radius = c.radius || 3.5;
				if (!_frustum.intersectsSphere(_sphere)) continue;
			}
			list.push(c);
		}
		list.sort((a, b) => a._d2 - b._d2);
		let soloN = 0;
		const wantSolo = (c) => c.solo || c.kind !== "flying" && c._d2 < 900;
		for (const c of list) {
			if (!wantSolo(c)) continue;
			if (!c.solo && soloN >= this.soloMax) continue;
			if (c._soloR && c._soloR.car === c) {
				c._soloR.frame = F;
				if (!c.solo) soloN++;
				continue;
			}
			const pool = this.soloPool[c.type];
			let S = pool.find((x) => !x.car || x.frame !== F && !wantSolo(x.car));
			if (!S && c.solo) {
				S = this.makeSolo(c.type);
				pool.push(S);
			}
			if (!S) continue;
			if (S.car && S.car._soloR === S) S.car._soloR = null;
			S.car = c;
			c._soloR = S;
			S.frame = F;
			if (!c.solo) soloN++;
		}
		for (const type in this.soloPool) for (const S of this.soloPool[type]) if (S.car && S.frame === F) this.applySolo(S, S.car);
		else {
			if (S.car && S.car._soloR === S) S.car._soloR = null;
			S.car = null;
			S.g.visible = false;
		}
		for (const c of list) {
			if (c._soloR) continue;
			const d = Math.sqrt(c._d2);
			const ld = this.lodDist;
			const lod = c.forceLod ?? (d < ld[0] ? 0 : d < ld[1] ? 1 : d < ld[2] ? 2 : 3);
			const set = this.sets[c.type][lod];
			let i = set.slots.get(c);
			if (i === void 0) {
				if (set.free.length) i = set.free.pop();
				else if (set.hi < set.cap) i = set.hi++;
				else continue;
				set.slots.set(c, i);
			}
			set.seen.set(c, F);
			this.writeInstance(set, i, c);
		}
		for (const type in this.sets) for (const s of this.sets[type]) {
			for (const [c, i] of s.slots) if (s.seen.get(c) !== F) {
				s.slots.delete(c);
				s.seen.delete(c);
				s.free.push(i);
				this.writeHidden(s, i);
			}
			while (s.hi > 0 && s.free.includes(s.hi - 1)) {
				s.free.splice(s.free.indexOf(s.hi - 1), 1);
				s.hi--;
			}
			const n = s.hi;
			for (const mesh of s.body) {
				mesh.count = n;
				mesh.visible = n > 0;
				if (n) {
					mesh.instanceMatrix.needsUpdate = true;
					if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
				}
			}
			for (const mesh of s.wheel) {
				mesh.count = n * 4;
				mesh.visible = n > 0;
				if (n) mesh.instanceMatrix.needsUpdate = true;
			}
		}
		return list;
	}
	writeHidden(set, i) {
		_m$1.makeScale(0, 0, 0);
		for (const mesh of set.body) mesh.setMatrixAt(i, _m$1);
		for (const mesh of set.wheel) for (let w = 0; w < 4; w++) mesh.setMatrixAt(i * 4 + w, _m$1);
	}
	writeInstance(set, i, c) {
		_m$1.compose(c.pos, c.quat, _s);
		for (const mesh of set.body) {
			mesh.setMatrixAt(i, _m$1);
			if (mesh.instanceColor) {
				if (mesh.userData.matName === "paint") mesh.setColorAt(i, c.paint);
				else {
					_c.setRGB(c.light.x, c.light.y, c.light.z);
					mesh.setColorAt(i, _c);
				}
			}
		}
		if (set.wheel.length) {
			const M = this.models[c.type];
			for (let w = 0; w < M.slots.length; w++) {
				const sl = M.slots[w];
				_q$1.setFromAxisAngle(AY, sl.front ? c.steer || 0 : 0);
				_q2.setFromAxisAngle(AX, c.spin || 0);
				_q$1.multiply(_q2).multiply(sl.quat);
				_v$2.copy(sl.pos);
				if (c.susp) _v$2.y += c.susp[w] || 0;
				_w.compose(_v$2, _q$1, _s);
				_w.premultiply(_m$1);
				for (const mesh of set.wheel) mesh.setMatrixAt(i * 4 + w, _w);
			}
		}
	}
};
//#endregion
//#region src/systems/vehicles/traffic.js
function mulberry32(a) {
	return function() {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
var PALETTE = {
	hero: [657932],
	kei: [
		14210768,
		2767442,
		9051170,
		1052690,
		12040636,
		5991242,
		13218954,
		1919580
	],
	taxi: [
		15774234,
		1185306,
		1851178,
		15262938
	],
	van: [
		11842736,
		11184290,
		8225674,
		2376286,
		12369078
	],
	av: [
		789520,
		2830136,
		14277085,
		4853012,
		928314
	]
};
var SIGNAL_CYCLE = 30;
function signalState(t, offset) {
	const p = ((t + offset) % SIGNAL_CYCLE + SIGNAL_CYCLE) % SIGNAL_CYCLE;
	return {
		avenue: p < 14 ? "g" : p < 17 ? "y" : "r",
		cross: p >= 18 && p < 27 ? "g" : p >= 27 && p < 30 ? "y" : "r"
	};
}
var Lane = class {
	constructor(o) {
		Object.assign(this, o);
		this.dir = o.dir.clone().normalize();
		this.cars = [];
		this.yaw = Math.atan2(-this.dir.x, -this.dir.z);
		this.quat = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.yaw);
		this.stops = o.stops || [];
	}
	point(s, out) {
		return out.copy(this.p0).addScaledVector(this.dir, s);
	}
};
var Traffic = class {
	constructor(ctx, models, opts) {
		this.ctx = ctx;
		this.models = models;
		this.lanes = [];
		this.cars = [];
		this.rng = mulberry32(opts.seed || 1234);
		const L = ctx.layout;
		const av = L.avenue, cs = L.crossStreets;
		const crossZs = cs.zs;
		const offs = (z) => -z / 60 * 3;
		const yA = 0;
		const aStops = (sign) => crossZs.map((z) => ({
			pos: z + sign * (cs.roadHalfWidth + 2.2),
			group: "avenue",
			off: offs(z)
		}));
		this.addLane({
			kind: "avenue",
			p0: new Vector3(-1.5, yA, av.zStart),
			dir: new Vector3(0, 0, -1),
			length: av.zStart - av.zEnd,
			v0: 12,
			stopsAt: aStops(1),
			axis: "z"
		});
		this.addLane({
			kind: "avenue",
			p0: new Vector3(1.5, yA, av.zEnd),
			dir: new Vector3(0, 0, 1),
			length: av.zStart - av.zEnd,
			v0: 12,
			stopsAt: aStops(-1),
			axis: "z"
		});
		for (const z of crossZs) {
			const hw = av.roadHalfWidth + 2.2;
			this.addLane({
				kind: "cross",
				p0: new Vector3(cs.xStart, yA, z - 2.2),
				dir: new Vector3(1, 0, 0),
				length: cs.xEnd - cs.xStart,
				v0: 10,
				stopsAt: [{
					pos: -hw,
					group: "cross",
					off: offs(z)
				}],
				axis: "x"
			});
			this.addLane({
				kind: "cross",
				p0: new Vector3(cs.xEnd, yA, z + 2.2),
				dir: new Vector3(-1, 0, 0),
				length: cs.xEnd - cs.xStart,
				v0: 10,
				stopsAt: [{
					pos: hw,
					group: "cross",
					off: offs(z)
				}],
				axis: "x"
			});
		}
		const ex = opts.expressway;
		if (ex) (ex.lanes?.length ? ex.lanes : [
			{
				z: ex.z - 5.25,
				dir: 1
			},
			{
				z: ex.z - 1.75,
				dir: 1
			},
			{
				z: ex.z + 1.75,
				dir: -1
			},
			{
				z: ex.z + 5.25,
				dir: -1
			}
		]).forEach((ln, i) => {
			const v0 = (ex.speedLimit || 22) * (i % 2 ? 1.12 : .92);
			this.addLane({
				kind: "express",
				p0: new Vector3(ln.dir > 0 ? ex.xStart : ex.xEnd, ex.deckY, ln.z),
				dir: new Vector3(ln.dir, 0, 0),
				length: ex.xEnd - ex.xStart,
				v0,
				stopsAt: [],
				axis: "x"
			});
		});
		const typeFor = (kind) => {
			const r = this.rng();
			if (kind === "express") return r < .35 ? "van" : r < .65 ? "kei" : r < .85 ? "taxi" : "hero";
			return r < .38 ? "kei" : r < .66 ? "taxi" : r < .86 ? "van" : "hero";
		};
		for (const lane of this.lanes) {
			const spacing = lane.kind === "express" ? 34 : lane.kind === "avenue" ? 26 : 32;
			let s = this.rng() * spacing;
			while (s < lane.length - 8) {
				const type = typeFor(lane.kind);
				if (!models[type]) {
					s += spacing;
					continue;
				}
				const pal = PALETTE[type];
				const car = this.makeCar(type, new Color(pal[Math.floor(this.rng() * pal.length)]));
				car.lane = lane;
				car.s = s;
				car.v = lane.v0 * (.75 + this.rng() * .3);
				car.v0 = lane.v0 * (.85 + this.rng() * .3);
				lane.cars.push(car);
				this.cars.push(car);
				s += spacing * (.6 + this.rng() * 1.1);
			}
			this.placeLaneCars(lane);
		}
	}
	addLane(o) {
		const lane = new Lane(o);
		lane.stops = (o.stopsAt || []).map((st) => {
			const p = o.axis === "z" ? st.pos - lane.p0.z : st.pos - lane.p0.x;
			return {
				s: o.axis === "z" ? p / lane.dir.z : p / lane.dir.x,
				group: st.group,
				off: st.off
			};
		}).filter((st) => st.s > 0 && st.s < lane.length);
		this.lanes.push(lane);
		return lane;
	}
	makeCar(type, paint) {
		const M = this.models[type];
		return {
			type,
			kind: "traffic",
			paint,
			pos: new Vector3(),
			quat: new Quaternion(),
			light: new Vector3(1, 1, 0),
			spin: 0,
			steer: 0,
			v: 0,
			s: 0,
			len: M.length,
			radius: M.length * .6,
			position: null,
			speed: 0
		};
	}
	placeLaneCars(lane) {
		for (const c of lane.cars) {
			lane.point(c.s, c.pos);
			c.quat.copy(lane.quat);
			c.position = c.pos;
			c.speed = c.v;
		}
	}
	update(dt, t, obstacles) {
		const tmp = this._tmp || (this._tmp = new Vector3());
		for (const lane of this.lanes) {
			const cars = lane.cars;
			cars.sort((a, b) => b.s - a.s);
			const obsS = [];
			for (const o of obstacles) {
				tmp.subVectors(o, lane.p0);
				const s = tmp.dot(lane.dir);
				const lat = tmp.addScaledVector(lane.dir, -s);
				if (Math.abs(lat.x) + Math.abs(lat.z) < 2 && Math.abs(lat.y) < 3 && s > 0 && s < lane.length) obsS.push(s);
			}
			for (let i = 0; i < cars.length; i++) {
				const c = cars[i];
				let gap = 1e9, vLead = c.v0;
				if (i > 0) {
					const L = cars[i - 1];
					gap = L.s - c.s - (L.len + c.len) * .5;
					vLead = L.v;
				} else if (cars.length > 1) {
					const L = cars[cars.length - 1];
					gap = L.s + lane.length - c.s - (L.len + c.len) * .5;
					vLead = L.v;
				}
				for (const st of lane.stops) {
					const ds = st.s - c.s - c.len * .5;
					if (ds < -.5 || ds > 60) continue;
					const sig = signalState(t, st.off)[st.group];
					const stopDist = c.v * c.v / 8;
					if (sig === "r" || sig === "y" && ds > stopDist + 1) {
						if (ds < gap) {
							gap = Math.max(ds, .01);
							vLead = 0;
						}
					}
				}
				for (const s of obsS) {
					const ds = s - c.s - c.len * .5 - 1.2;
					if (ds > -1 && ds < gap) {
						gap = Math.max(ds, .01);
						vLead = 0;
					}
				}
				const a = 2.2, b = 3.5, s0 = 2.2, T = 1.2;
				const dv = c.v - vLead;
				const sStar = s0 + Math.max(0, c.v * T + c.v * dv / (2 * Math.sqrt(a * b)));
				let acc = a * (1 - Math.pow(c.v / c.v0, 4) - Math.pow(sStar / Math.max(gap, .01), 2));
				acc = Math.max(acc, -9);
				c.v = Math.max(0, c.v + acc * dt);
				c.s += c.v * dt;
				c.brake = acc < -.8 || c.v < .3 ? 1 : 0;
				if (c.s > lane.length) c.s -= lane.length;
				c.spin -= c.v * dt / (this.models[c.type].wheelRadius || .33);
				c.light.set(1, 1, c.brake);
				c.speed = c.v;
			}
			this.placeLaneCars(lane);
		}
	}
};
var SkyTraffic = class {
	constructor(models, opts = {}) {
		this.cars = [];
		if (!models.av) return;
		const rng = mulberry32(opts.seed || 777);
		const center = opts.center || new Vector3(20, 0, -160);
		for (const L of [
			{
				h: 48,
				rx: 150,
				rz: 210,
				n: 10,
				w: .06
			},
			{
				h: 64,
				rx: 210,
				rz: 260,
				n: 12,
				w: -.05
			},
			{
				h: 85,
				rx: 120,
				rz: 300,
				n: 9,
				w: .045
			},
			{
				h: 112,
				rx: 280,
				rz: 340,
				n: 12,
				w: -.035
			},
			{
				h: 140,
				rx: 360,
				rz: 420,
				n: 10,
				w: .03
			}
		]) for (let i = 0; i < L.n; i++) {
			const pal = PALETTE.av;
			this.cars.push({
				type: "av",
				kind: "flying",
				paint: new Color(pal[Math.floor(rng() * pal.length)]),
				pos: new Vector3(),
				quat: new Quaternion(),
				light: new Vector3(1, 1, 0),
				spin: 0,
				steer: 0,
				radius: 4,
				loop: L,
				th0: i / L.n * Math.PI * 2 + rng() * .3,
				hOff: (rng() - .5) * 8,
				bob: rng() * 6,
				lane: (rng() - .5) * 10,
				position: null,
				speed: 0
			});
		}
		for (let k = 0; k < 4; k++) {
			const x = [
				-70,
				-40,
				60,
				95
			][k], h = [
				58,
				74,
				96,
				66
			][k], dir = k % 2 ? 1 : -1;
			for (let i = 0; i < 8; i++) this.cars.push({
				type: "av",
				kind: "flying",
				paint: new Color(PALETTE.av[Math.floor(rng() * 5)]),
				pos: new Vector3(),
				quat: new Quaternion(),
				light: new Vector3(1, 1, 0),
				spin: 0,
				steer: 0,
				radius: 4,
				sky: {
					x,
					h,
					dir,
					v: 30 + rng() * 15,
					s0: i * 120 + rng() * 60
				},
				bob: rng() * 6,
				position: null,
				speed: 0
			});
		}
		this.center = center;
		this._e = new Euler(0, 0, 0, "YXZ");
	}
	update(t) {
		const c0 = this.center, e = this._e;
		for (const c of this.cars) {
			if (c.loop) {
				const L = c.loop;
				const th = c.th0 + L.w * t;
				const rx = L.rx + c.lane, rz = L.rz + c.lane;
				c.pos.set(c0.x + Math.cos(th) * rx, L.h + c.hOff + Math.sin(t * .6 + c.bob) * .8, c0.z + Math.sin(th) * rz);
				const tx = -Math.sin(th) * rx * Math.sign(L.w), tz = Math.cos(th) * rz * Math.sign(L.w);
				e.set(-.03, Math.atan2(-tx, -tz), Math.sign(L.w) * .12);
				c.quat.setFromEuler(e);
				c.speed = Math.abs(L.w) * (rx + rz) * .5;
			} else {
				const S = c.sky, span = 960;
				const s = ((S.s0 + S.v * t) % span + span) % span - span / 2;
				c.pos.set(S.x, S.h + Math.sin(t * .5 + c.bob) * .7, -160 + s * S.dir);
				e.set(-.02, S.dir > 0 ? Math.PI : 0, 0);
				c.quat.setFromEuler(e);
				c.speed = S.v;
			}
			c.position = c.pos;
		}
	}
};
//#endregion
//#region src/systems/vehicles/lights.js
var _v$1 = new Vector3();
var _v2$1 = new Vector3();
var _m = new Matrix4();
new Quaternion();
var _s1 = new Vector3(1, 1, 1);
var VehicleLights = class {
	constructor(scene, models, { tailCount = 28, headCount = 14, beamCap = 220, navCap = 200 } = {}) {
		this.scene = scene;
		this.models = models;
		this.group = new Group();
		this.group.name = "vehicle_lights";
		scene.add(this.group);
		this.tail = [];
		for (let i = 0; i < tailCount; i++) {
			const l = new PointLight(16716296, 0, 7, 2);
			l.castShadow = false;
			this.group.add(l);
			this.tail.push(l);
		}
		this.head = [];
		for (let i = 0; i < headCount; i++) {
			const l = new PointLight(16769728, 0, 16, 2);
			l.castShadow = false;
			this.group.add(l);
			this.head.push(l);
		}
		const cone = (x) => {
			const g = new ConeGeometry(2.4, 14, 20, 1, true);
			g.translate(0, -7, 0);
			g.rotateX(-Math.PI / 2);
			g.rotateX(-.06);
			g.translate(x, 0, 0);
			return g;
		};
		const merge = (a, b) => {
			const g = new BufferGeometry();
			const pa = a.getAttribute("position").array, pb = b.getAttribute("position").array;
			const ua = a.getAttribute("uv").array, ub = b.getAttribute("uv").array;
			g.setAttribute("position", new Float32BufferAttribute([...pa, ...pb], 3));
			g.setAttribute("uv", new Float32BufferAttribute([...ua, ...ub], 2));
			const ia = Array.from(a.index.array), ib = Array.from(b.index.array).map((i) => i + pa.length / 3);
			g.setIndex([...ia, ...ib]);
			g.computeVertexNormals();
			return g;
		};
		const beamGeo = merge(cone(-.62), cone(.62));
		const bm = new MeshBasicNodeMaterial({
			transparent: true,
			depthWrite: false,
			blending: 2,
			side: 2
		});
		bm.fog = false;
		const along = uv().y;
		const nv = normalize(normalView);
		const vdir = normalize(positionView).negate();
		const edge = pow(clamp(abs(dot(nv, vdir)), 0, 1), 1.6);
		const camD = length(positionWorld.sub(cameraPosition));
		const distFade = smoothstep(260, 60, camD).mul(smoothstep(1.5, 6, camD));
		bm.colorNode = vec3(1, .86, .66).mul(along.pow(2.2)).mul(edge).mul(distFade).mul(instanceColor.x).mul(.05);
		this.beams = new InstancedMesh(beamGeo, bm, beamCap);
		this.beams.instanceColor = new InstancedBufferAttribute(new Float32Array(beamCap * 3).fill(1), 3);
		this.beams.frustumCulled = false;
		this.beams.count = 0;
		this.beams.renderOrder = 5;
		this.group.add(this.beams);
		const poolGeo = new PlaneGeometry(5.5, 11).rotateX(-Math.PI / 2).translate(0, .03, -7.5);
		const pm = new MeshBasicNodeMaterial({
			transparent: true,
			depthWrite: false,
			blending: 2
		});
		pm.fog = false;
		const pu = uv().sub(vec2(.5, .15)).mul(vec2(2, 1.1));
		const pf = smoothstep(1, 0, length(pu)).pow(1.8);
		const pd = length(positionWorld.sub(cameraPosition));
		pm.colorNode = vec3(1, .88, .7).mul(pf).mul(smoothstep(220, 40, pd)).mul(instanceColor.x).mul(.12);
		pm.polygonOffset = true;
		pm.polygonOffsetFactor = -2;
		this.pools = new InstancedMesh(poolGeo, pm, beamCap);
		this.pools.instanceColor = new InstancedBufferAttribute(new Float32Array(beamCap * 3).fill(1), 3);
		this.pools.frustumCulled = false;
		this.pools.count = 0;
		this.pools.renderOrder = 4;
		this.group.add(this.pools);
		const navGeo = new SphereGeometry(.11, 8, 6);
		const nm = new MeshBasicNodeMaterial();
		const ph = hash(instanceIndex.div(3).toFloat().add(.5));
		const kind = instanceIndex.mod(3).toFloat();
		const blinkRG = step(.55, fract(time.mul(.9).add(ph)));
		const strobe = step(.92, fract(time.mul(1.3).add(ph.mul(3))));
		const k = mix(float(.35).add(blinkRG.mul(.65)), strobe, step(1.5, kind));
		nm.colorNode = instanceColor.mul(k).mul(40);
		this.nav = new InstancedMesh(navGeo, nm, navCap * 3);
		this.nav.instanceColor = new InstancedBufferAttribute(new Float32Array(navCap * 9), 3);
		this.nav.frustumCulled = false;
		this.nav.count = 0;
		this.group.add(this.nav);
		this.navCap = navCap;
		this.spots = [];
		for (let i = 0; i < 2; i++) {
			const s = new SpotLight(16773340, 0, 55, .42, .55, 1.6);
			s.castShadow = false;
			this.group.add(s);
			this.group.add(s.target);
			this.spots.push(s);
		}
	}
	update(ground, all, sky, camera, spotCar) {
		const cp = camera.position;
		let ti = 0, hi = 0;
		for (const c of ground) {
			if (c.kind === "flying") continue;
			const M = this.models[c.type];
			if (!M) continue;
			if ((c._d2 ?? cp.distanceToSquared(c.pos)) > 19600) break;
			if (ti < this.tail.length && c.light.y > 0) {
				const l = this.tail[ti++];
				_v$1.set(0, .3, M.length * .5 + 1.5).applyQuaternion(c.quat).add(c.pos);
				l.position.copy(_v$1);
				l.intensity = (.9 + c.light.z * 2.5) * c.light.y;
			}
			if (hi < this.head.length && c.light.x > 0 && c !== spotCar) {
				const l = this.head[hi++];
				_v$1.set(0, .7, -M.length * .5 - 2.6).applyQuaternion(c.quat).add(c.pos);
				l.position.copy(_v$1);
				l.intensity = 9 * c.light.x;
			}
		}
		for (; ti < this.tail.length; ti++) this.tail[ti].intensity = 0;
		for (; hi < this.head.length; hi++) this.head[hi].intensity = 0;
		let bi = 0;
		for (const c of ground) {
			if (c.kind === "flying" || c.kind === "parked" || c.light.x <= 0) continue;
			if (bi >= this.beams.instanceMatrix.count) break;
			const M = this.models[c.type];
			_v2$1.set(0, 0, -1).applyQuaternion(c.quat);
			_v$1.subVectors(cp, c.pos).normalize();
			const facing = Math.max(0, _v2$1.dot(_v$1));
			const beamK = c.light.x * Math.pow(1 - facing, 3);
			_v$1.set(0, M.height * .42 + .05, -M.length * .5 + .1).applyQuaternion(c.quat).add(c.pos);
			_m.compose(_v$1, c.quat, _s1);
			this.beams.setMatrixAt(bi, _m);
			this.beams.instanceColor.setXYZ(bi, beamK, 0, 0);
			_v$1.set(0, 0, -M.length * .5).applyQuaternion(c.quat).add(c.pos);
			_m.compose(_v$1, c.quat, _s1);
			this.pools.setMatrixAt(bi, _m);
			this.pools.instanceColor.setXYZ(bi, c.light.x, 0, 0);
			bi++;
		}
		this.beams.count = bi;
		this.pools.count = bi;
		this.beams.instanceMatrix.needsUpdate = true;
		this.beams.instanceColor.needsUpdate = true;
		this.pools.instanceMatrix.needsUpdate = true;
		this.pools.instanceColor.needsUpdate = true;
		let ni = 0;
		const cols = [
			[
				1,
				.05,
				.03
			],
			[
				.05,
				1,
				.2
			],
			[
				1,
				1,
				1
			]
		];
		const offs = [
			[
				-1.25,
				.75,
				-1.55
			],
			[
				1.25,
				.75,
				-1.55
			],
			[
				0,
				.95,
				2.62
			]
		];
		for (const c of sky) {
			if (ni >= this.navCap) break;
			for (let k = 0; k < 3; k++) {
				_v$1.set(...offs[k]).applyQuaternion(c.quat).add(c.pos);
				_m.makeTranslation(_v$1.x, _v$1.y, _v$1.z);
				const d = Math.sqrt(cp.distanceToSquared(c.pos));
				const sc = Math.max(1, d / 110);
				_m.scale(_v2$1.set(sc, sc, sc));
				this.nav.setMatrixAt(ni * 3 + k, _m);
				this.nav.instanceColor.setXYZ(ni * 3 + k, ...cols[k]);
			}
			ni++;
		}
		this.nav.count = ni * 3;
		this.nav.instanceMatrix.needsUpdate = true;
		this.nav.instanceColor.needsUpdate = true;
		for (let i = 0; i < 2; i++) {
			const s = this.spots[i];
			if (!spotCar || spotCar.light.x <= 0) {
				s.intensity = 0;
				continue;
			}
			const M = this.models[spotCar.type];
			const x = i ? .62 : -.62;
			s.position.set(x, M.height * .42, -M.length * .5 - .05).applyQuaternion(spotCar.quat).add(spotCar.pos);
			s.target.position.set(x * 1.6, -.4, -M.length * .5 - 22).applyQuaternion(spotCar.quat).add(spotCar.pos);
			s.intensity = 260 * spotCar.light.x;
		}
	}
};
//#endregion
//#region src/systems/vehicles/drive.js
var _v = new Vector3();
var _v2 = new Vector3();
var _q = new Quaternion();
var _e = new Euler();
var UP = new Vector3(0, 1, 0);
var ENGINE_SIGN = -1;
var STEER_SIGN = 1;
var TUNE = {
	hero: {
		mass: 1550,
		engine: 7800,
		brake: 95,
		maxSteer: .55,
		grip: 2.4,
		rearGrip: 2.15,
		drift: .75,
		top: 68
	},
	kei: {
		mass: 850,
		engine: 3200,
		brake: 55,
		maxSteer: .6,
		grip: 2.1,
		rearGrip: 2,
		drift: .8,
		top: 40
	},
	taxi: {
		mass: 1350,
		engine: 5200,
		brake: 80,
		maxSteer: .55,
		grip: 2.2,
		rearGrip: 2.05,
		drift: .8,
		top: 50
	},
	van: {
		mass: 3200,
		engine: 9500,
		brake: 160,
		maxSteer: .5,
		grip: 2,
		rearGrip: 2,
		drift: .85,
		top: 36
	}
};
var DrivenCar = class {
	constructor(ctx, car, model) {
		this.ctx = ctx;
		this.car = car;
		this.M = model;
		const { RAPIER, world } = ctx.physics;
		const T = this.T = TUNE[car.type] || TUNE.hero;
		const L = model.length, W = model.width, H = model.height;
		const R = model.wheelRadius;
		this.R = R;
		const desc = RAPIER.RigidBodyDesc.dynamic().setTranslation(car.pos.x, car.pos.y + .05, car.pos.z).setRotation({
			x: car.quat.x,
			y: car.quat.y,
			z: car.quat.z,
			w: car.quat.w
		}).setLinearDamping(.05).setAngularDamping(.6).setCanSleep(false).setCcdEnabled(true);
		this.body = world.createRigidBody(desc);
		this.body.userData = {
			object: car.object,
			vehicle: car
		};
		const hy = Math.min(.38, H * .3);
		const vol = W * .92 * (2 * hy) * (L * .96);
		const cDesc = RAPIER.ColliderDesc.cuboid(W * .46, hy, L * .48).setTranslation(0, R + hy * .7, 0).setDensity(T.mass / vol).setFriction(.4).setRestitution(.05);
		this.collider = world.createCollider(cDesc, this.body);
		this.cabin = world.createCollider(RAPIER.ColliderDesc.cuboid(W * .38, H * .18, L * .26).setTranslation(0, H * .78, L * .04).setDensity(0).setFriction(.3), this.body);
		this.body.setAdditionalMassProperties(0, {
			x: 0,
			y: R + .05,
			z: 0
		}, {
			x: T.mass * .4,
			y: T.mass * .5,
			z: T.mass * .15
		}, {
			x: 0,
			y: 0,
			z: 0,
			w: 1
		}, true);
		const vc = this.vc = world.createVehicleController(this.body);
		try {
			vc.indexUpAxis = 1;
		} catch {}
		try {
			vc.setIndexForwardAxis = 2;
		} catch {}
		const rest = .22;
		this.rest = rest;
		model.slots.forEach((sl, i) => {
			const conn = {
				x: sl.pos.x,
				y: sl.pos.y + rest * .55,
				z: sl.pos.z
			};
			vc.addWheel(conn, {
				x: 0,
				y: -1,
				z: 0
			}, {
				x: -1,
				y: 0,
				z: 0
			}, rest, R);
			vc.setWheelSuspensionStiffness(i, 26);
			vc.setWheelSuspensionCompression(i, 2.6);
			vc.setWheelSuspensionRelaxation(i, 3.2);
			vc.setWheelMaxSuspensionTravel(i, .18);
			vc.setWheelMaxSuspensionForce(i, T.mass * 40);
			vc.setWheelFrictionSlip(i, sl.front ? T.grip : T.rearGrip);
			vc.setWheelSideFrictionStiffness(i, 1);
		});
		this.front = model.slots.map((s) => s.front);
		this.steer = 0;
		this.speed = 0;
		this.spin = 0;
		this.reverse = false;
		this.susp = model.slots.map(() => 0);
		car.susp = this.susp;
		this.camYaw = null;
		this.camPos = new Vector3();
		this.camLook = new Vector3();
		this.camInit = false;
		this.camYawOff = 0;
		this.camPitchOff = 0;
		this.lookIdle = 0;
	}
	dispose() {
		const { world } = this.ctx.physics;
		try {
			world.removeVehicleController(this.vc);
		} catch {}
		try {
			world.removeRigidBody(this.body);
		} catch {}
		this.car.susp = null;
	}
	step(dt, input) {
		const vc = this.vc, T = this.T, car = this.car;
		const tr = this.body.translation(), rot = this.body.rotation();
		car.pos.set(tr.x, tr.y, tr.z);
		car.quat.set(rot.x, rot.y, rot.z, rot.w);
		if (car.object) {
			car.object.position.copy(car.pos);
			car.object.quaternion.copy(car.quat);
			car.object.updateMatrixWorld();
		}
		const lv = this.body.linvel();
		const fwd = _v.set(0, 0, -1).applyQuaternion(car.quat);
		const vF = lv.x * fwd.x + lv.y * fwd.y + lv.z * fwd.z;
		this.speed = vF;
		car.speed = Math.abs(vF);
		const sp = Math.abs(vF);
		const maxSteer = T.maxSteer / (1 + sp * .045);
		const target = -input.steer * maxSteer;
		this.steer += (target - this.steer) * Math.min(1, dt * (input.steer ? 7 : 10));
		let engine = 0, brake = 0;
		if (input.throttle > 0) {
			if (vF < -.8) brake = T.brake;
			else engine = T.engine * input.throttle * (input.boost ? 1.45 : 1);
		} else if (input.throttle < 0) {
			if (vF > .8) brake = T.brake;
			else engine = T.engine * .55 * input.throttle;
		} else brake = 1.2;
		if (sp > T.top * (input.boost ? 1.2 : 1)) engine = 0;
		this.reverse = vF < -.5 && input.throttle < 0;
		car.reverse = this.reverse;
		const n = vc.numWheels();
		for (let i = 0; i < n; i++) {
			const isF = this.front[i];
			vc.setWheelSteering(i, isF ? this.steer * STEER_SIGN : 0);
			vc.setWheelEngineForce(i, ENGINE_SIGN * (isF ? engine * .25 : engine * .75));
			let b = brake * (isF ? .6 : .4);
			if (input.handbrake && !isF) b = T.brake * 1.6;
			vc.setWheelBrake(i, b);
			vc.setWheelFrictionSlip(i, isF ? T.grip : input.handbrake ? T.rearGrip * T.drift * .6 : T.rearGrip);
			vc.setWheelSideFrictionStiffness(i, !isF && input.handbrake ? .45 : 1);
		}
		const down = sp * sp * .9;
		this.body.addForce({
			x: 0,
			y: -down,
			z: 0
		}, true);
		const upv = _v2.set(0, 1, 0).applyQuaternion(car.quat);
		if (upv.y < .75) {
			const ax = new Vector3().crossVectors(upv, UP).multiplyScalar(T.mass * 6);
			this.body.applyTorqueImpulse({
				x: ax.x * dt,
				y: 0,
				z: ax.z * dt
			}, true);
		}
		vc.updateVehicle(dt);
		this.spin -= vF * dt / this.R;
		car.spin = this.spin;
		car.steer = this.steer;
		for (let i = 0; i < n; i++) {
			const sl = vc.wheelSuspensionLength(i);
			this.susp[i] = sl != null ? this.rest * .55 - sl + 0 : 0;
		}
		car.light.set(1, 1, brake > 2 || input.throttle < 0 && vF > .5 || input.handbrake ? 1 : 0);
	}
	reset() {
		const p = this.car.pos;
		_e.setFromQuaternion(this.car.quat, "YXZ");
		_q.setFromEuler(_e.set(0, _e.y, 0, "YXZ"));
		this.body.setTranslation({
			x: p.x,
			y: p.y + 1,
			z: p.z
		}, true);
		this.body.setRotation({
			x: _q.x,
			y: _q.y,
			z: _q.z,
			w: _q.w
		}, true);
		this.body.setLinvel({
			x: 0,
			y: 0,
			z: 0
		}, true);
		this.body.setAngvel({
			x: 0,
			y: 0,
			z: 0
		}, true);
	}
	chase(camera, dt, mouse) {
		const car = this.car;
		_e.setFromQuaternion(car.quat, "YXZ");
		const yaw = _e.y;
		const lv = this.body.linvel();
		const sp = Math.hypot(lv.x, lv.z);
		let wantYaw = yaw;
		if (sp > 4) {
			const vy = Math.atan2(-lv.x, -lv.z);
			if (Math.cos(vy - yaw) > 0) wantYaw = yaw + Math.atan2(Math.sin(vy - yaw), Math.cos(vy - yaw)) * .45;
		}
		if (this.camYaw == null) this.camYaw = wantYaw;
		let d = wantYaw - this.camYaw;
		d = Math.atan2(Math.sin(d), Math.cos(d));
		this.camYaw += d * Math.min(1, dt * 4.5);
		if (mouse && (mouse.dx || mouse.dy)) {
			this.camYawOff -= mouse.dx * .003;
			this.camPitchOff = MathUtils.clamp(this.camPitchOff - mouse.dy * .002, -.25, .5);
			this.lookIdle = 0;
		} else {
			this.lookIdle += dt;
			if (this.lookIdle > 1.2) {
				this.camYawOff *= Math.exp(-dt * 2.5);
				this.camPitchOff *= Math.exp(-dt * 2.5);
			}
		}
		const M = this.M;
		const dist = M.length * 1.18 + 1.6 + sp * .025;
		const height = M.height * 1.05 + .55;
		const cy = this.camYaw + this.camYawOff;
		const want = _v.set(Math.sin(cy) * dist, height + this.camPitchOff * dist, Math.cos(cy) * dist).add(car.pos);
		if (!this.camInit) {
			this.camPos.copy(want);
			this.camInit = true;
		}
		this.camPos.lerp(want, 1 - Math.exp(-dt * 9));
		const { world, RAPIER } = this.ctx.physics;
		const origin = _v2.set(car.pos.x, car.pos.y + M.height * .8, car.pos.z);
		const dir = new Vector3().subVectors(this.camPos, origin);
		const len = dir.length();
		dir.normalize();
		try {
			const ray = new RAPIER.Ray(origin, dir);
			const hit = world.castRay(ray, len, true, void 0, void 0, void 0, this.body);
			if (hit && hit.timeOfImpact < len) camera.position.copy(origin).addScaledVector(dir, Math.max(.8, hit.timeOfImpact - .25));
			else camera.position.copy(this.camPos);
		} catch {
			camera.position.copy(this.camPos);
		}
		this.camLook.set(car.pos.x, car.pos.y + M.height * .72, car.pos.z).addScaledVector(_v.set(-Math.sin(yaw), 0, -Math.cos(yaw)), 2.5);
		camera.lookAt(this.camLook);
		const fov = 62 + Math.min(sp, 60) * .22;
		if (Math.abs(camera.fov - fov) > .05) {
			camera.fov += (fov - camera.fov) * Math.min(1, dt * 3);
			camera.updateProjectionMatrix();
		}
	}
};
//#endregion
//#region src/systems/vehicles/index.js
var NAMES = {
	hero: "KUROGANE GT-R",
	kei: "MIZUCHI KEI",
	taxi: "KAIDO CAB",
	van: "ISUZU-ELF FREIGHT",
	av: "ARASAKA AV"
};
new Quaternion();
new Vector3();
var Y = new Vector3(0, 1, 0);
function yawQuat(yaw) {
	return new Quaternion().setFromAxisAngle(Y, yaw);
}
var vehicles_default = {
	async init(ctx) {
		this.ctx = ctx;
		const t0 = performance.now();
		this.dbgFreeze = new URLSearchParams(location.search).get("vdbg") === "freeze";
		const models = this.models = await loadModels(ctx);
		if (!Object.keys(models).length) {
			console.warn("[vehicles] no models");
			return;
		}
		const L = ctx.layout;
		const rng = mulberry32(90210);
		this.proxyRoot = new Group();
		this.proxyRoot.name = "vehicle_proxies";
		ctx.scene.add(this.proxyRoot);
		this.parked = [];
		const parkTypes = () => {
			const r = rng();
			return r < .4 ? "kei" : r < .6 ? "taxi" : r < .82 ? "van" : "hero";
		};
		const addParked = (type, x, z, yaw, colorHex) => {
			if (!models[type]) return null;
			const pal = PALETTE[type];
			const car = this.makeRecord(type, "parked", new Vector3(x, 0, z), yaw, new Color(colorHex ?? pal[Math.floor(rng() * pal.length)]));
			car.light.set(0, 0, 0);
			this.parked.push(car);
			return car;
		};
		const av = L.avenue, cs = L.crossStreets;
		const curbX = av.roadHalfWidth - 1.15;
		for (const side of [-1, 1]) for (let z = av.zStart - 8; z > av.zEnd + 10; z -= 6.4 + rng() * 1.6) {
			if (cs.zs.some((zc) => Math.abs(z - zc) < cs.roadHalfWidth + 8)) continue;
			if (side < 0 && Math.abs(z - L.alley.z) < L.alley.width + 4) continue;
			if (side > 0 && z > 6 && z < 30) continue;
			if (side < 0 && z > -4 && z < 34) continue;
			if (rng() > .62) continue;
			addParked(parkTypes(), side * (curbX + (rng() - .5) * .15), z, side < 0 ? 0 : Math.PI + (rng() - .5) * .04);
		}
		for (const zc of cs.zs) for (const side of [-1, 1]) for (let x = cs.xStart + 15; x < cs.xEnd - 10; x += 6.6 + rng() * 2) {
			if (Math.abs(x) < av.roadHalfWidth + av.sidewalkWidth + 8) continue;
			if (rng() > .4) continue;
			addParked(rng() < .6 ? "kei" : "taxi", x, zc + side * (cs.roadHalfWidth - .92), side < 0 ? -Math.PI / 2 : Math.PI / 2);
		}
		const heroPos = ctx.isShot ? new Vector3(-1.4, 0, 16.4) : new Vector3(curbX, 0, 15);
		this.hero = this.makeRecord("hero", ctx.isShot ? "hero" : "parked", heroPos, ctx.isShot ? 0 : 0, new Color(460554));
		this.hero.light.set(1, 1, 0);
		this.hero.solo = true;
		this.parked.push(this.hero);
		const lm = ctx.api.landmarks?.expressway;
		const E = L.expressway;
		const expressway = lm ? {
			z: lm.z ?? E.z,
			deckY: lm.surfaceY ?? lm.height ?? E.height,
			xStart: lm.xStart ?? E.xStart,
			xEnd: lm.xEnd ?? E.xEnd,
			lanes: lm.lanes,
			speedLimit: lm.speedLimit
		} : {
			z: E.z,
			deckY: E.height,
			xStart: E.xStart,
			xEnd: E.xEnd
		};
		this.traffic = new Traffic(ctx, models, {
			seed: 4242,
			expressway
		});
		this.sky = new SkyTraffic(models, { seed: 777 });
		for (let i = 0; i < 600; i++) this.traffic.update(1 / 30, -20 + i / 30, []);
		const cap = {};
		const count = (c) => {
			cap[c.type] = (cap[c.type] || 0) + 1;
		};
		this.parked.forEach(count);
		this.traffic.cars.forEach(count);
		this.sky.cars.forEach(count);
		for (const k in cap) cap[k] += 2;
		this.fleet = new Fleet(ctx.scene, models, cap);
		this.lights = new VehicleLights(ctx.scene, models, { navCap: this.sky.cars.length + 4 });
		const { RAPIER, world } = ctx.physics;
		for (const car of this.parked) this.addParkedCollider(car);
		this.kin = [];
		for (let i = 0; i < 18; i++) {
			const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -100 - i * 5, 0));
			const c = world.createCollider(RAPIER.ColliderDesc.cuboid(.9, .7, 2.2).setTranslation(0, .75, 0), b);
			this.kin.push({
				b,
				c,
				type: null
			});
		}
		this.driven = null;
		this.loose = [];
		this.allGround = [...this.parked, ...this.traffic.cars];
		this.all = [...this.allGround, ...this.sky.cars];
		const self = this;
		ctx.api.vehicles = {
			handlesInput: true,
			get activeCar() {
				return self.driven ? self.driven.car : null;
			},
			get traffic() {
				return self.traffic.cars;
			},
			get cars() {
				return self.allGround;
			},
			get flying() {
				return self.sky.cars;
			},
			get hero() {
				return self.hero;
			},
			nearestCar: (pos) => self.nearestCar(pos),
			enter: (car) => self.enter(car),
			exit: () => self.exit(),
			updateChaseCamera: (camera, dt) => self.driven?.chase(camera, dt, ctx.input.mouse),
			resetCar: () => self.driven?.reset()
		};
		console.log(`[vehicles] ${this.parked.length} parked, ${this.traffic.cars.length} traffic, ${this.sky.cars.length} flying, init ${(performance.now() - t0).toFixed(0)}ms`);
	},
	makeRecord(type, kind, pos, yaw, paint) {
		const M = this.models[type];
		const obj = new Group();
		obj.name = "car_" + type;
		obj.position.copy(pos);
		obj.quaternion.copy(yawQuat(yaw));
		this.proxyRoot.add(obj);
		return {
			type,
			kind,
			name: NAMES[type],
			model: type,
			object: obj,
			pos: obj.position,
			position: obj.position,
			quat: obj.quaternion,
			paint,
			light: new Vector3(0, 0, 0),
			spin: 0,
			steer: 0,
			speed: 0,
			reverse: false,
			radius: M.length * .6
		};
	},
	addParkedCollider(car) {
		const { RAPIER, world } = this.ctx.physics;
		const M = this.models[car.type];
		const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(car.pos.x, car.pos.y, car.pos.z).setRotation({
			x: car.quat.x,
			y: car.quat.y,
			z: car.quat.z,
			w: car.quat.w
		}));
		b.userData = {
			object: car.object,
			vehicle: car
		};
		const cy = M.box.min.y + (M.box.max.y - M.box.min.y) * .5;
		world.createCollider(RAPIER.ColliderDesc.cuboid(M.width * .46, (M.box.max.y - M.box.min.y) * .45, M.length * .48).setTranslation(0, cy, (M.box.min.z + M.box.max.z) * .5), b);
		car.fixedBody = b;
	},
	nearestCar(pos) {
		let best = null, bd = Infinity;
		const cands = this.parked.concat(this.loose.map((d) => d.car));
		for (const c of cands) {
			if (c.kind === "driven" && c === this.driven?.car) continue;
			const d = c.pos.distanceToSquared(pos);
			if (d < bd) {
				bd = d;
				best = c;
			}
		}
		return best;
	},
	enter(car) {
		if (!car || !this.models[car.type] || car.type === "av") throw new Error("not drivable");
		if (this.driven) this.exit();
		const { world } = this.ctx.physics;
		let d = this.loose.find((x) => x.car === car);
		if (d) this.loose.splice(this.loose.indexOf(d), 1);
		else {
			if (car.fixedBody) {
				world.removeRigidBody(car.fixedBody);
				car.fixedBody = null;
			}
			d = new DrivenCar(this.ctx, car, this.models[car.type]);
		}
		car.kind = "driven";
		car.solo = true;
		car.light.set(1, 1, 0);
		this.driven = d;
		return car;
	},
	exit() {
		const d = this.driven;
		if (!d) return void 0;
		this.driven = null;
		d.car.kind = "parked";
		d.car.light.set(0, .25, 0);
		this.loose.push(d);
	},
	update(dt, t, ctx) {
		if (!this.fleet) return;
		const paused = ctx.paused;
		const sdt = paused ? 0 : dt;
		if (this.driven) {
			const i = ctx.input;
			const playing = !paused && (ctx.api.player?.state ?? "playing") === "playing";
			const inp = playing ? {
				throttle: (i.down("KeyW") || i.down("ArrowUp") ? 1 : 0) - (i.down("KeyS") || i.down("ArrowDown") ? 1 : 0),
				steer: (i.down("KeyD") || i.down("ArrowRight") ? 1 : 0) - (i.down("KeyA") || i.down("ArrowLeft") ? 1 : 0),
				handbrake: i.down("Space"),
				boost: i.down("ShiftLeft") || i.down("ShiftRight")
			} : {
				throttle: 0,
				steer: 0,
				handbrake: true,
				boost: false
			};
			if (playing && i.justPressed("KeyR")) this.driven.reset();
			this.driven.step(dt, inp);
		}
		for (const d of this.loose) d.step(dt, {
			throttle: 0,
			steer: 0,
			handbrake: true,
			boost: false
		});
		if (this.hero.kind === "hero") {
			const v = 2.2;
			this.hero.pos.set(-1.4, 0, 16.4 - v * t);
			this.hero.spin = -(v * t) / this.models.hero.wheelRadius;
			this.hero.light.set(1, 1, .2);
		}
		const obstacles = this._obs || (this._obs = []);
		obstacles.length = 0;
		if (this.driven) obstacles.push(this.driven.car.pos);
		for (const d of this.loose) obstacles.push(d.car.pos);
		if (this.hero.kind === "hero") obstacles.push(this.hero.pos);
		const pp = ctx.api.player?.object?.position;
		if (pp && ctx.api.player.mode === "foot") obstacles.push(pp);
		if (sdt > 0 && !this.dbgFreeze) this.traffic.update(sdt, t, obstacles);
		this.sky.update(t);
		const focus = this.driven ? this.driven.car.pos : pp || ctx.camera.position;
		const near = this._near || (this._near = []);
		near.length = 0;
		for (const c of this.traffic.cars) {
			c._fd = c.pos.distanceToSquared(focus);
			if (c._fd < 3600) near.push(c);
		}
		near.sort((a, b) => a._fd - b._fd);
		for (let k = 0; k < this.kin.length; k++) {
			const K = this.kin[k], c = near[k];
			if (c) {
				K.b.setNextKinematicTranslation({
					x: c.pos.x,
					y: c.pos.y,
					z: c.pos.z
				});
				K.b.setNextKinematicRotation({
					x: c.quat.x,
					y: c.quat.y,
					z: c.quat.z,
					w: c.quat.w
				});
			} else K.b.setNextKinematicTranslation({
				x: 0,
				y: -100 - k * 5,
				z: 0
			});
		}
	},
	postUpdate(dt, t, ctx) {
		if (!this.fleet) return;
		const cam = ctx.camera;
		cam.updateMatrixWorld();
		const visible = this.fleet.update(this.all, cam);
		const spotCar = this.driven ? this.driven.car : this.hero.kind === "hero" ? this.hero : null;
		this.lights.update(visible, this.allGround, this.sky.cars, cam, spotCar);
	}
};
//#endregion
export { vehicles_default as default };
