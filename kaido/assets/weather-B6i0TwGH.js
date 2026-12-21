const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./testscene-BiGLgu5-.js","./three.tsl-Dun_zG8i.js","./three.core-BxItva8t.js","./common-CkViGeBF.js"])))=>i.map(i=>d[i]);
import { At as positionView, D as cross, Dt as perspectiveDepthToViewZ, E as cos, F as exp, G as instancedArray, Gt as sin, H as hash, Ht as screenUV, I as float, Jt as step, Kt as smoothstep, L as floor, Mt as pow, Ot as positionGeometry, R as fract, S as clamp, Ut as select, W as instanceIndex, X as length, Zt as texture, _n as viewportOpaqueMipTexture, at as min, b as cameraPosition, cn as varyingProperty, dn as vec4, gn as viewportDepthTexture, h as attribute, i as If, in as uniformArray, jt as positionWorld, ln as vec2, nn as uint, ot as mix, r as Fn, rn as uniform, rt as max, sn as uv, u as abs, un as vec3, v as cameraFar, xn as MeshBasicNodeMaterial, xt as normalize, y as cameraNear } from "./three.tsl-Dun_zG8i.js";
import { $r as RGBAFormat, Dr as OrthographicCamera, Hi as RenderTarget, Hn as LinearMipmapLinearFilter, Lt as Float32BufferAttribute, Rn as LinearFilter, Rt as FloatType, U as Color, _r as NearestFilter, ar as Mesh, ft as DataTexture, jr as PlaneGeometry, no as Vector3, qt as Group, ro as Vector4, to as Vector2, tr as MathUtils } from "./three.core-BxItva8t.js";
import { n as mergeGeometries } from "./BufferGeometryUtils-CZtzgo-3.js";
import { t as __vitePreload } from "./preload-helper-pLTTlFDv.js";
import { a as softClamp, i as mulberry32, n as fmod, o as streakQuad, r as makeLightFn, t as U } from "./common-CkViGeBF.js";
//#region src/systems/weather/heightfield.js
var HeightField = class {
	constructor(ctx, { size = 112, res = 1024, above = 120, depth = 260, snap = 4 } = {}) {
		this.ctx = ctx;
		this.size = size;
		this.res = res;
		this.above = above;
		this.depth = depth;
		this.snap = snap;
		this.rt = new RenderTarget(res, res, {
			type: FloatType,
			depthBuffer: true
		});
		this.rt.texture.minFilter = NearestFilter;
		this.rt.texture.magFilter = NearestFilter;
		this.rt.texture.generateMipmaps = false;
		this.rt.texture.name = "weatherHeight";
		const h = size / 2;
		this.cam = new OrthographicCamera(-h, h, h, -h, .1, depth);
		this.cam.up.set(0, 0, -1);
		this.mat = new MeshBasicNodeMaterial({ side: 2 });
		this.mat.outputNode = vec4(positionWorld.y, 0, 0, 1);
		this.mat.fog = false;
		this.mat.toneMapped = false;
		this.origin = uniform(new Vector2(1e6, 1e6));
		this.invSize = uniform(1 / size);
		this.center = new Vector2(1e6, 1e6);
		this.hideList = [];
		this.framesSince = 1e9;
		this.clearColor = new Color(-1e3, 0, 0);
	}
	sample(xz) {
		const uvn = xz.sub(this.origin).mul(this.invSize).add(.5);
		const inside = uvn.x.greaterThan(.001).and(uvn.x.lessThan(.999)).and(uvn.y.greaterThan(.001)).and(uvn.y.lessThan(.999));
		const t = texture(this.rt.texture, vec2(uvn.x, uvn.y.oneMinus())).level(0).x;
		return select(inside, t, float(0));
	}
	update(force = false) {
		const { renderer, scene, camera } = this.ctx;
		this.framesSince++;
		const s = this.snap;
		const cp = (this._cp ||= new Vector3()).setFromMatrixPosition(camera.matrixWorld);
		const cx = Math.round(cp.x / s) * s, cz = Math.round(cp.z / s) * s;
		if (!force && cx === this.center.x && cz === this.center.y && this.framesSince < 90) return false;
		this.center.set(cx, cz);
		this.framesSince = 0;
		const camY = cp.y + this.above;
		this.cam.position.set(cx, camY, cz);
		this.cam.lookAt(cx, camY - 1, cz);
		this.cam.updateMatrixWorld();
		const prevBg = scene.background, prevBgNode = scene.backgroundNode;
		const prevOverride = scene.overrideMaterial;
		const prevTarget = renderer.getRenderTarget();
		const prevMRT = renderer.getMRT();
		const prevClear = renderer.getClearColor(new Color());
		const prevAlpha = renderer.getClearAlpha();
		for (const o of this.hideList) o.visible = false;
		try {
			scene.background = null;
			scene.backgroundNode = null;
			scene.overrideMaterial = this.mat;
			renderer.setMRT(null);
			renderer.setRenderTarget(this.rt);
			renderer.setClearColor(this.clearColor, 1);
			renderer.clear();
			renderer.render(scene, this.cam);
		} finally {
			scene.background = prevBg;
			scene.backgroundNode = prevBgNode;
			scene.overrideMaterial = prevOverride;
			renderer.setRenderTarget(prevTarget);
			renderer.setMRT(prevMRT);
			renderer.setClearColor(prevClear, prevAlpha);
			for (const o of this.hideList) o.visible = true;
		}
		this.origin.value.set(cx, cz);
		return true;
	}
};
var LightGather = class {
	constructor(ctx) {
		this.ctx = ctx;
		this.lights = [];
		this.pos = Array.from({ length: 24 }, () => new Vector4(0, -9999, 0, 1));
		this.col = Array.from({ length: 24 }, () => new Vector4(0, 0, 0, 0));
		this.uPos = uniformArray(this.pos, "vec4");
		this.uCol = uniformArray(this.col, "vec4");
		this.count = uniform(0, "int");
		this.nextScan = 0;
		this._v = new Vector3();
		this._c = new Color();
	}
	scan() {
		const list = [];
		this.ctx.scene.traverse((o) => {
			if ((o.isPointLight || o.isSpotLight) && o.intensity > 0) list.push(o);
		});
		this.lights = list;
	}
	update(t) {
		if (t >= this.nextScan) {
			this.scan();
			this.nextScan = t + 2;
		}
		const cam = this.ctx.camera.position;
		const scored = [];
		for (const l of this.lights) {
			if (!l.visible) continue;
			l.getWorldPosition(this._v);
			const d2 = this._v.distanceToSquared(cam);
			const range = l.distance > 0 ? l.distance : 25;
			if (d2 > (range + 45) * (range + 45)) continue;
			scored.push({
				l,
				p: this._v.clone(),
				range,
				s: l.intensity * Math.max(range, 4) / (d2 + 25)
			});
		}
		scored.sort((a, b) => b.s - a.s);
		const n = Math.min(24, scored.length);
		for (let i = 0; i < 24; i++) if (i < n) {
			const { l, p, range } = scored[i];
			this.pos[i].set(p.x, p.y, p.z, range);
			this._c.copy(l.color).multiplyScalar(l.intensity);
			this.col[i].set(this._c.r, this._c.g, this._c.b, 1);
		} else {
			this.pos[i].set(0, -9999, 0, 1);
			this.col[i].set(0, 0, 0, 0);
		}
		this.count.value = n;
	}
};
//#endregion
//#region src/systems/weather/rain.js
var Rain = class {
	constructor(ctx, { heightField, lights, splashes, nearCount = 32768, midCount = 163840, farCount = 131072 } = {}) {
		this.ctx = ctx;
		this.N1 = nearCount;
		this.N2 = midCount;
		this.N3 = farCount;
		this.N = nearCount + midCount + farCount;
		this.hf = heightField;
		this.lights = lights;
		this.splashes = splashes;
		this.params = {
			nearR: 12,
			nearTop: 9,
			nearBot: 5,
			midR: 34,
			midTop: 20,
			midBot: 12,
			farR: 85,
			farTop: 32,
			farBot: 32
		};
		this.streakT = uniform(.055);
		this.opacity = uniform(1);
		this.lightGain = uniform(.1);
		this.ambGain = uniform(2.5);
		this.bgGain = uniform(1.8);
		this.build();
	}
	build() {
		const { N, N1, N2 } = this;
		const P = this.params;
		this.pos = instancedArray(N, "vec4");
		this.vel = instancedArray(N, "vec4");
		this.col = instancedArray(N, "vec4");
		const pos = this.pos, vel = this.vel, col = this.col;
		const hf = this.hf;
		const splashes = this.splashes;
		const layer = (i) => {
			const near = i.lessThan(uint(N1));
			const mid = i.lessThan(uint(N1 + N2));
			const pick = (a, b, c) => select(near, float(a), select(mid, float(b), float(c)));
			return {
				near,
				mid,
				R: pick(P.nearR, P.midR, P.farR),
				top: pick(P.nearTop, P.midTop, P.farTop),
				bot: pick(P.nearBot, P.midBot, P.farBot),
				A: pick(.8, .6, .45)
			};
		};
		const termSpeed = (radius) => clamp(radius.mul(2600).add(3.2), 3.5, 9.5);
		this.computeInit = Fn(() => {
			const i = instanceIndex;
			const fi = float(i);
			const { near, R, top, bot } = layer(i);
			const r1 = hash(fi.mul(1.731).add(.5)), r2 = hash(fi.mul(2.917).add(11.3)), r3 = hash(fi.mul(.613).add(71.9)), r4 = hash(fi.mul(5.11).add(3.7));
			const radius = select(near, mix(float(9e-4), float(.0024), r4.mul(r4)), mix(float(6e-4), float(.0016), r4));
			const p = vec3(U.cam.x.add(r1.sub(.5).mul(R.mul(2))), U.cam.y.sub(bot).add(r2.mul(top.add(bot))), U.cam.z.add(r3.sub(.5).mul(R.mul(2))));
			pos.element(i).assign(vec4(p, radius));
			vel.element(i).assign(vec4(U.wind.x, termSpeed(radius).negate(), U.wind.y, hash(fi.mul(9.13).add(1.1))));
			col.element(i).assign(vec4(0, 0, 0, 1));
		})().compute(N).setName("rainInit");
		const lightAt = makeLightFn(this.lights, 24, {
			g: .75,
			iso: .18
		});
		this.computeUpdate = Fn(() => {
			const i = instanceIndex;
			const fi = float(i);
			const { R, top, bot } = layer(i);
			const P4 = pos.element(i), V4 = vel.element(i);
			const p = P4.xyz.toVar();
			const v = V4.xyz.toVar();
			const radius = P4.w.toVar();
			const seed = V4.w.toVar();
			const term = termSpeed(radius);
			const wave = sin(U.time.mul(.9).add(p.x.mul(.045)).add(p.z.mul(.031))).mul(.5).add(sin(U.time.mul(2.3).add(p.z.mul(.13)).add(seed.mul(6.28))).mul(.2));
			const g = U.gust.mul(wave.mul(.35).add(1));
			const flutter = vec3(sin(U.time.mul(7).add(seed.mul(40))), 0, sin(U.time.mul(6.1).add(seed.mul(31)))).mul(.25);
			const target = vec3(U.wind.x.mul(g), term.negate(), U.wind.y.mul(g)).add(flutter).toVar();
			v.assign(mix(v, target, float(1).sub(exp(U.dt.mul(-3)))));
			const prevY = p.y.toVar();
			p.addAssign(v.mul(U.dt));
			const rel = fmod(p.xz.sub(U.cam.xz).add(R), R.mul(2)).sub(R).toVar();
			p.x.assign(U.cam.x.add(rel.x));
			p.z.assign(U.cam.z.add(rel.y));
			If(p.y.greaterThan(U.cam.y.add(top)), () => {
				p.y.subAssign(top.add(bot));
				prevY.assign(p.y.add(1));
			});
			If(p.y.lessThan(U.cam.y.sub(bot)), () => {
				p.y.addAssign(top.add(bot));
				prevY.assign(p.y.add(1));
			});
			const h = hf.sample(p.xz).toVar();
			If(p.y.lessThan(h), () => {
				const dxz = length(p.xz.sub(U.cam.xz));
				const LYs = layer(i);
				const want = select(LYs.near, dxz.lessThan(16), LYs.mid.and(dxz.lessThan(24)).and(hash(fi.add(U.frame.mul(.31))).lessThan(.45)));
				If(prevY.greaterThanEqual(h.sub(.3)).and(want).and(h.greaterThan(-50)), () => {
					splashes.emit(fi.add(U.frame.mul(.6180339)), vec3(p.x, h, p.z), col.element(i).xyz, radius, vec3(v.x, 0, v.z));
				});
				const r1 = hash(fi.add(U.frame.mul(1.618)).add(seed)), r2 = hash(fi.mul(1.3).add(U.frame.mul(2.718)).add(7)), r3 = hash(fi.mul(.7).add(U.frame.mul(.577)).add(3));
				p.assign(vec3(U.cam.x.add(r1.sub(.5).mul(R.mul(2))), U.cam.y.add(top).sub(r3.mul(2)), U.cam.z.add(r2.sub(.5).mul(R.mul(2)))));
				v.assign(target);
			});
			pos.element(i).assign(vec4(p, radius));
			vel.element(i).assign(vec4(v, seed));
			const vd = normalize(U.cam.sub(p));
			const lit = softClamp(lightAt(p, vd).mul(this.lightGain), .25);
			const c = U.ambient.mul(this.ambGain).add(vec3(.05, .056, .072)).add(lit).add(vec3(.55, .6, .75).mul(U.lightning.mul(2.5)));
			col.element(i).assign(vec4(c, 1));
		})().compute(N).setName("rainUpdate");
		const mat = new MeshBasicNodeMaterial();
		mat.transparent = true;
		mat.depthWrite = false;
		mat.depthTest = true;
		mat.side = 2;
		mat.fog = true;
		const vAlpha = varyingProperty("float", "vRainAlpha");
		const vCol = varyingProperty("vec3", "vRainCol");
		const P4a = pos.toAttribute(), V4a = vel.toAttribute(), C4a = col.toAttribute();
		const streakT = this.streakT;
		mat.positionNode = Fn(() => {
			const head = P4a.xyz;
			const radius = P4a.w;
			const relV = V4a.xyz.sub(U.camVel.mul(.7));
			const { world, coverage, dist } = streakQuad(head, relV.mul(streakT), radius, .75);
			const nearFade = smoothstep(.35, 1.2, dist);
			const LY = layer(instanceIndex);
			const R = LY.R;
			const hd = length(head.xz.sub(U.cam.xz)).div(R);
			const edgeFade = float(1).sub(smoothstep(.75, 1, hd));
			const layerA = LY.A;
			vAlpha.assign(coverage.pow(.6).mul(nearFade).mul(edgeFade).mul(layerA).mul(U.rain));
			const sd = V4a.w;
			const glint = sd.mul(sd).mul(sd).mul(1.4).add(.6);
			vCol.assign(C4a.xyz.mul(glint));
			return world;
		})();
		const bg = viewportOpaqueMipTexture(screenUV, float(5.5)).rgb;
		const u = uv();
		const across = float(1).sub(abs(u.x.mul(2).sub(1)));
		const along = smoothstep(0, .25, u.y).mul(smoothstep(1, .8, u.y)).mul(u.y.mul(.5).add(.5));
		mat.colorNode = vCol.add(bg.mul(this.bgGain));
		mat.opacityNode = vAlpha.mul(across.mul(across)).mul(along).mul(this.opacity);
		this.material = mat;
		const mesh = new Mesh(new PlaneGeometry(1, 1, 1, 1), mat);
		mesh.count = N;
		mesh.frustumCulled = false;
		mesh.renderOrder = 10;
		mesh.name = "weather.rain";
		this.mesh = mesh;
	}
	init(renderer) {
		renderer.compute(this.computeInit);
	}
	update(renderer) {
		renderer.compute(this.computeUpdate);
	}
};
//#endregion
//#region src/systems/weather/splashes.js
var SPLASH_COUNT = 32768;
var DROPLETS = 5;
var Splashes = class {
	constructor(ctx) {
		this.ctx = ctx;
		this.count = SPLASH_COUNT;
		this.life = uniform(.32);
		this.gain = uniform(1);
		this.bgGain = uniform(2.5);
		this.data = instancedArray(SPLASH_COUNT, "vec4");
		this.info = instancedArray(SPLASH_COUNT, "vec4");
		this.build();
	}
	init(renderer) {
		const d = this.data;
		renderer.compute(Fn(() => {
			d.element(instanceIndex).assign(vec4(0, -1e4, 0, -1e3));
		})().compute(SPLASH_COUNT));
	}
	emit(seed, p, color, radius, vel) {
		const slot = uint(hash(seed.mul(.7531).add(13.37)).mul(32767));
		this.data.element(slot).assign(vec4(p, U.time));
		this.info.element(slot).assign(vec4(color, radius));
	}
	build() {
		const parts = [];
		for (let k = 0; k <= DROPLETS; k++) {
			const g = new PlaneGeometry(1, 1, 1, 1);
			const n = g.attributes.position.count;
			g.setAttribute("part", new Float32BufferAttribute(new Array(n).fill(k), 1));
			parts.push(g);
		}
		const geo = mergeGeometries(parts);
		const D = this.data.toAttribute(), I = this.info.toAttribute();
		const life = this.life;
		const part = attribute("part", "float");
		const vAlpha = varyingProperty("float", "vSplA");
		const vCol = varyingProperty("vec3", "vSplC");
		const vPart = varyingProperty("float", "vSplP");
		const vSeed = varyingProperty("float", "vSplS");
		const vAge = varyingProperty("float", "vSplAge");
		const mat = new MeshBasicNodeMaterial();
		mat.transparent = true;
		mat.depthWrite = false;
		mat.side = 2;
		mat.fog = true;
		mat.positionNode = Fn(() => {
			const origin = D.xyz;
			const age = U.time.sub(D.w);
			const big = I.w.greaterThan(.0035);
			const L = select(big, life.mul(1.6), life);
			const a = clamp(age.div(L), 0, 1);
			const alive = age.greaterThanEqual(0).and(age.lessThan(L));
			const radius = I.w;
			const rs = clamp(radius.div(.002), .4, 3);
			const seed = hash(D.x.mul(12.9898).add(D.z.mul(78.233)));
			const out = vec3(0).toVar();
			const alpha = float(0).toVar();
			const dCam = length(cameraPosition.sub(origin));
			If(part.lessThan(.5), () => {
				const toCam = cameraPosition.sub(origin);
				const side = normalize(vec3(toCam.z, 0, toCam.x.negate()).add(vec3(1e-6, 0, 0)));
				const w = rs.sqrt().mul(.11).mul(a.sqrt().mul(.9).add(.3));
				const h = rs.sqrt().mul(.07).mul(smoothstep(0, .15, a)).mul(float(1).sub(a.mul(.6)));
				const pixMin = dCam.mul(U.pixK).mul(2.5);
				const ww = max(w, pixMin);
				const hh = max(h, pixMin.mul(.6));
				out.assign(origin.add(side.mul(positionGeometry.x.mul(ww))).add(vec3(0, positionGeometry.y.add(.5).mul(hh), 0)));
				alpha.assign(pow(float(1).sub(a), 1.6).mul(min(w.div(ww), 1).mul(.6).add(.4)));
			}).Else(() => {
				const k = part;
				const ang = seed.mul(6.2831).add(k.mul(6.2831 / DROPLETS)).add(hash(seed.add(k)).mul(.9));
				const hs = hash(seed.mul(3.1).add(k.mul(1.7)));
				const spd = rs.sqrt().mul(hs.mul(.9).add(.5));
				const up = rs.sqrt().mul(hash(seed.add(k.mul(5.3))).mul(1.3).add(.9));
				const v0 = vec3(cos(ang).mul(spd), up, sin(ang).mul(spd));
				const p = origin.add(v0.mul(age)).add(vec3(0, -4.9, 0).mul(age.mul(age)));
				const vel = v0.add(vec3(0, -9.8, 0).mul(age));
				const dr = radius.mul(.35).max(4e-4);
				const q = streakQuad(p, vel.mul(.03), dr, .7);
				out.assign(q.world);
				alpha.assign(q.coverage.mul(float(1).sub(a)).mul(select(p.y.greaterThan(origin.y.sub(.01)), float(1), float(0))));
			});
			const distFade = float(1).sub(smoothstep(18, 32, dCam));
			vAlpha.assign(select(alive, alpha.mul(distFade).mul(U.rain.mul(.7).add(.3)), float(0)));
			vCol.assign(I.xyz);
			vPart.assign(part);
			vSeed.assign(seed);
			vAge.assign(a);
			return select(alive, out, vec3(0, -1e4, 0));
		})();
		const u = uv();
		const bg = viewportOpaqueMipTexture(screenUV, float(4)).rgb;
		const x = u.x.mul(2).sub(1);
		abs(x);
		const rimY = float(.82).sub(vAge.mul(.25));
		const ry = float(.16);
		const e = x.mul(x).add(u.y.sub(rimY).div(ry).pow(2));
		const spikes = sin(x.mul(19).add(vSeed.mul(40))).mul(.5).add(.5);
		const rimA = smoothstep(.32, 0, abs(e.sub(1))).mul(spikes.mul(.5).add(.5));
		const wallEdge = abs(x).sub(u.y.div(rimY).pow(.7));
		const wallA = smoothstep(.18, 0, abs(wallEdge)).mul(step(u.y, rimY)).mul(.55);
		const bead = smoothstep(.35, 0, length(vec2(x.mul(1.4), u.y.mul(3)))).mul(smoothstep(.35, 0, vAge)).mul(1.5);
		const crownA = max(max(rimA, wallA), bead);
		const across = float(1).sub(abs(u.x.mul(2).sub(1)));
		const along = smoothstep(0, .3, u.y).mul(smoothstep(1, .7, u.y));
		const dropA = across.mul(across).mul(along);
		const shapeA = select(vPart.lessThan(.5), crownA, dropA);
		mat.colorNode = vCol.mul(4).add(U.ambient.mul(2)).add(bg.mul(this.bgGain)).mul(this.gain);
		mat.opacityNode = clamp(vAlpha.mul(shapeA), 0, 1);
		this.material = mat;
		const mesh = new Mesh(geo, mat);
		mesh.count = SPLASH_COUNT;
		mesh.frustumCulled = false;
		mesh.renderOrder = 11;
		mesh.name = "weather.splashes";
		this.mesh = mesh;
	}
};
//#endregion
//#region src/systems/weather/lightning.js
var Lightning = class {
	constructor(ctx) {
		this.ctx = ctx;
		this.rng = mulberry32(388817);
		this.value = 0;
		this.next = 6 + this.rng() * 10;
		this.strike = null;
		this.enabled = !ctx.isShot;
	}
	trigger(t, intensity = 1) {
		const r = this.rng;
		const pulses = [];
		let tt = 0;
		const n = 1 + Math.floor(r() * 4);
		for (let i = 0; i < n; i++) {
			pulses.push({
				t: tt,
				dur: .05 + r() * .12,
				amp: (i === 0 ? .6 : .4 + r() * .6) * intensity
			});
			tt += .06 + r() * .22;
		}
		const dist = 1500 + r() * 6e3;
		this.strike = {
			t0: t,
			pulses,
			end: tt + .6,
			dist
		};
		const delay = dist / 343;
		this.ctx.events.dispatchEvent(new CustomEvent("thunder", { detail: {
			delay,
			intensity: intensity * (1 - dist / 9e3),
			distance: dist
		} }));
	}
	update(dt, t, rain) {
		if (!this.enabled) {
			this.value = 0;
			return 0;
		}
		if (!this.strike && t >= this.next && rain > .3) {
			this.trigger(t, .6 + this.rng() * .4);
			this.next = t + 9 + this.rng() * 22;
		}
		let v = 0;
		if (this.strike) {
			const lt = t - this.strike.t0;
			for (const p of this.strike.pulses) {
				const x = lt - p.t;
				if (x >= 0) v = Math.max(v, p.amp * (x < .015 ? x / .015 : Math.exp(-(x - .015) / p.dur)));
			}
			if (lt > this.strike.end) this.strike = null;
		}
		this.value = v;
		return v;
	}
};
//#endregion
//#region src/systems/weather/drips.js
var Drips = class {
	constructor(ctx, { heightField, lights, splashes, drips = 6144, streamGroups = 14, perStream = 128 } = {}) {
		this.ctx = ctx;
		this.ND = drips;
		this.G = perStream;
		this.NSg = streamGroups;
		this.N = drips + streamGroups * perStream;
		this.hf = heightField;
		this.lights = lights;
		this.splashes = splashes;
		this.searchR = 26;
		this.lightGain = uniform(.12);
		this.build();
	}
	build() {
		const { N, ND, G } = this;
		const hf = this.hf, splashes = this.splashes;
		const pos = this.pos = instancedArray(N, "vec4");
		const vel = this.vel = instancedArray(N, "vec4");
		const emit = this.emit = instancedArray(N, "vec4");
		const col = this.col = instancedArray(N, "vec4");
		const SR = float(this.searchR);
		const dirOf = (w) => {
			const k = w.sub(1).round();
			return select(k.lessThan(.5), vec2(1, 0), select(k.lessThan(1.5), vec2(-1, 0), select(k.lessThan(2.5), vec2(0, 1), vec2(0, -1))));
		};
		this.computeInit = Fn(() => {
			const i = instanceIndex;
			const fi = float(i);
			pos.element(i).assign(vec4(0, -1e3, 0, .001));
			const isStream = i.greaterThanEqual(uint(ND));
			const k = float(i.sub(uint(ND)).mod(uint(G)));
			vel.element(i).assign(vec4(0, 0, 0, select(isStream, k.div(G).mul(2.2), hash(fi.mul(3.3)).mul(3))));
			emit.element(i).assign(vec4(0, 0, 0, 0));
			col.element(i).assign(vec4(0));
		})().compute(N).setName("dripInit");
		const lightAt = makeLightFn(this.lights, 24, {
			g: .7,
			iso: .25
		});
		this.computeUpdate = Fn(() => {
			const i = instanceIndex;
			const fi = float(i);
			const isStream = i.greaterThanEqual(uint(ND));
			const leader = select(isStream, i.sub(i.sub(uint(ND)).mod(uint(G))), i);
			const isLeader = leader.equal(i);
			const E = emit.element(i).toVar();
			If(isLeader, () => {
				If(E.w.greaterThan(.5).and(length(E.xz.sub(U.cam.xz)).greaterThan(SR.mul(1.3))), () => {
					E.w.assign(0);
				});
				If(E.w.lessThan(.5), () => {
					const a = hash(fi.mul(1.37).add(U.frame.mul(.1234)).add(.3));
					const b = hash(fi.mul(2.71).add(U.frame.mul(.3141)).add(7.7));
					const rr = select(isStream, SR.mul(1.1), SR);
					const c = U.cam.xz.add(vec2(a, b).sub(.5).mul(rr.mul(2)));
					const h0 = hf.sample(c).toVar();
					const minDrop = select(isStream, float(3.5), float(1));
					const okH = h0.greaterThan(select(isStream, float(4), float(1.4))).and(h0.lessThan(select(isStream, float(26), U.cam.y.add(22))));
					const lowPref = select(isStream, float(1), select(h0.lessThan(9), float(1), float(.25)));
					If(okH.and(hash(fi.add(U.frame.mul(.77))).lessThan(lowPref)), () => {
						const found = float(0).toVar();
						const fp = vec3(0).toVar();
						const tryDir = (d, idx) => {
							If(found.lessThan(.5), () => {
								const h1 = hf.sample(c.add(d.mul(.45)));
								If(h0.sub(h1).greaterThan(minDrop), () => {
									const hm = hf.sample(c.add(d.mul(.22)));
									const off = select(h0.sub(hm).greaterThan(minDrop), float(.16), float(.36));
									const q = c.add(d.mul(off));
									fp.assign(vec3(q.x, h0.sub(.03), q.y));
									found.assign(float(idx));
								});
							});
						};
						tryDir(vec2(1, 0), 1);
						tryDir(vec2(-1, 0), 2);
						tryDir(vec2(0, 1), 3);
						tryDir(vec2(0, -1), 4);
						If(found.greaterThan(.5), () => {
							E.assign(vec4(fp, found));
						});
					});
				});
				emit.element(i).assign(E);
			});
			If(isLeader.not(), () => {
				E.assign(emit.element(leader));
			});
			const P = pos.element(i).toVar();
			const V = vel.element(i).toVar();
			const seed = hash(fi.mul(.917).add(4.1));
			const visible = float(0).toVar();
			If(E.w.lessThan(.5), () => {
				P.assign(vec4(0, -1e3, 0, .001));
			}).Else(() => {
				If(V.w.greaterThan(0), () => {
					V.w.subAssign(U.dt);
					const grow = clamp(float(1).sub(V.w.div(2)), .25, 1);
					P.assign(vec4(E.xyz.sub(vec3(0, grow.mul(.004), 0)), select(isStream, float(0), mix(float(8e-4), float(.0026), grow))));
					V.xyz.assign(vec3(0));
					If(V.w.lessThanEqual(0), () => {
						const d = dirOf(E.w);
						const push = select(isStream, hash(fi.add(U.frame)).mul(.35).add(.45), float(.02));
						V.xyz.assign(vec3(d.x.mul(push), select(isStream, float(-.3), float(-.4)), d.y.mul(push)));
						P.w.assign(select(isStream, mix(float(.0025), float(.0055), seed), mix(float(.0018), float(.003), seed)));
					});
					visible.assign(select(isStream, float(0), float(1)));
				}).Else(() => {
					V.y.subAssign(U.dt.mul(9.81));
					V.x.assign(mix(V.x, U.wind.x.mul(.35), U.dt.mul(.4)));
					V.z.assign(mix(V.z, U.wind.y.mul(.35), U.dt.mul(.4)));
					const jit = select(isStream, float(.6), float(.05));
					V.x.addAssign(sin(U.time.mul(13).add(seed.mul(50))).mul(jit).mul(U.dt));
					V.z.addAssign(sin(U.time.mul(11).add(seed.mul(37))).mul(jit).mul(U.dt));
					P.y;
					P.xyz.addAssign(V.xyz.mul(U.dt));
					const h = hf.sample(P.xz);
					visible.assign(1);
					If(P.y.lessThan(h).or(P.y.lessThan(U.cam.y.sub(40))), () => {
						If(P.y.greaterThan(h.sub(.6)).and(length(P.xz.sub(U.cam.xz)).lessThan(30)), () => {
							splashes.emit(fi.add(U.frame.mul(.381)).add(1e3), vec3(P.x, h, P.z), col.element(i).xyz, P.w.mul(select(isStream, float(1.6), float(1.3))), V.xyz);
						});
						P.assign(vec4(E.xyz, 0));
						V.assign(vec4(0, 0, 0, select(isStream, hash(fi.add(U.frame.mul(.5))).mul(.03), mix(float(.5), float(3.5), hash(fi.add(U.frame.mul(.13)))))));
						visible.assign(0);
					});
				});
			});
			pos.element(i).assign(P);
			vel.element(i).assign(V);
			const vd = normalize(U.cam.sub(P.xyz));
			const lit = softClamp(lightAt(P.xyz, vd).mul(this.lightGain), .3);
			col.element(i).assign(vec4(U.ambient.add(lit).add(vec3(.55, .6, .75).mul(U.lightning.mul(2.5))), visible));
		})().compute(N).setName("dripUpdate");
		const P4 = pos.toAttribute(), V4 = vel.toAttribute(), C4 = col.toAttribute();
		const vA = varyingProperty("float", "vDripA");
		const vC = varyingProperty("vec3", "vDripC");
		const mat = new MeshBasicNodeMaterial();
		mat.transparent = true;
		mat.depthWrite = false;
		mat.side = 2;
		mat.fog = true;
		mat.positionNode = Fn(() => {
			const isStream = instanceIndex.greaterThanEqual(uint(ND));
			const T = select(isStream, float(.07), float(.045));
			const q = streakQuad(P4.xyz, V4.xyz.sub(U.camVel.mul(.7)).mul(T), P4.w.max(3e-4), .8);
			const hanging = V4.w.greaterThan(0);
			const distFade = float(1).sub(smoothstep(22, 34, q.dist));
			const a = q.coverage.mul(C4.w).mul(distFade).mul(select(isStream, float(.85), select(hanging, float(1), float(.8))));
			vA.assign(a.mul(U.rain.mul(.8).add(.2)));
			vC.assign(C4.xyz.mul(select(hanging, float(3), float(1.6))));
			return q.world;
		})();
		const u = uv();
		const across = float(1).sub(abs(u.x.mul(2).sub(1)));
		const along = smoothstep(0, .2, u.y).mul(smoothstep(1, .85, u.y));
		const bg = viewportOpaqueMipTexture(screenUV, float(4)).rgb;
		mat.colorNode = vC.add(bg.mul(1.6));
		mat.opacityNode = clamp(vA.mul(across.mul(across).mul(1.4)).mul(along), 0, 1);
		this.material = mat;
		const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
		mesh.count = N;
		mesh.frustumCulled = false;
		mesh.renderOrder = 12;
		mesh.name = "weather.drips";
		this.mesh = mesh;
	}
	init(renderer) {
		renderer.compute(this.computeInit);
	}
	update(renderer) {
		renderer.compute(this.computeUpdate);
	}
};
//#endregion
//#region src/systems/weather/steam.js
function makePuffAtlas(size = 256) {
	const rng = mulberry32(777);
	const N = 64;
	const grid = /* @__PURE__ */ new Float32Array(4096);
	for (let i = 0; i < grid.length; i++) grid[i] = rng();
	const vn = (x, y) => {
		const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
		const s = (t) => t * t * (3 - 2 * t);
		const g = (a, b) => grid[(b & 63) * N + (a & 63)];
		const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
		return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
	};
	const data = new Uint8Array(size * size * 4);
	const half = size / 2;
	for (let q = 0; q < 4; q++) {
		const ox = q % 2 * half, oy = Math.floor(q / 2) * half;
		const sx = q * 17.3, sy = q * 9.1;
		for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) {
			const u = x / half - .5, v = y / half - .5;
			let n = 0, amp = .5, f = 4;
			for (let o = 0; o < 5; o++) {
				n += amp * vn(u * f + sx, v * f + sy);
				f *= 2.03;
				amp *= .5;
			}
			const r = Math.sqrt(u * u + v * v) * 2;
			const fall = Math.max(0, 1 - r) ** 1.4;
			let a = fall * (.35 + 1.1 * n) - .18 * (1 - fall);
			a = Math.max(0, Math.min(1, a * 1.25));
			const idx = ((oy + y) * size + ox + x) * 4;
			data[idx] = data[idx + 1] = data[idx + 2] = 255;
			data[idx + 3] = Math.round(a * 255);
		}
	}
	const tex = new DataTexture(data, size, size, RGBAFormat);
	tex.generateMipmaps = true;
	tex.minFilter = LinearMipmapLinearFilter;
	tex.magFilter = LinearFilter;
	tex.needsUpdate = true;
	return tex;
}
var Steam = class {
	constructor(ctx, { emitters, lights, perEmitter = 48 } = {}) {
		this.ctx = ctx;
		this.M = perEmitter;
		this.E = emitters.length;
		this.N = this.E * this.M;
		this.emitters = emitters;
		this.tex = makePuffAtlas();
		this.lights = lights;
		this.build();
	}
	build() {
		const { M } = this;
		const A = this.emitters.map((e) => new Vector4(e.pos[0], e.pos[1], e.pos[2], e.type));
		const B = this.emitters.map((e) => new Vector4(e.dir?.[0] ?? 0, e.dir?.[1] ?? 1, e.dir?.[2] ?? 0, e.strength ?? 1));
		const C = this.emitters.map((e) => new Vector4(e.size ?? 1, e.spread ?? 1, e.life ?? 4, e.speed ?? 1));
		const uA = uniformArray(A, "vec4"), uB = uniformArray(B, "vec4"), uC = uniformArray(C, "vec4");
		const lightAt = makeLightFn(this.lights, 24, {
			g: .55,
			iso: .35
		});
		const vA = varyingProperty("float", "vStA");
		const vC = varyingProperty("vec3", "vStC");
		const vUV = varyingProperty("vec2", "vStUV");
		const mat = new MeshBasicNodeMaterial();
		mat.transparent = true;
		mat.depthWrite = false;
		mat.side = 2;
		mat.fog = true;
		mat.positionNode = Fn(() => {
			const i = instanceIndex;
			const e = i.div(uint(M));
			const k = float(i.mod(uint(M)));
			const a = uA.element(e), b = uB.element(e), c = uC.element(e);
			const type = a.w;
			const h1 = hash(float(i).mul(1.731).add(.37)), h2 = hash(float(i).mul(2.113).add(5.1)), h3 = hash(float(i).mul(.917).add(9.3));
			const life = c.z.mul(h3.mul(.5).add(.75));
			const phase = fract(U.time.div(life).add(k.div(M)).add(h1));
			const age = phase.mul(life);
			const isMist = type.greaterThan(1.5);
			const dir = b.xyz;
			const rise = c.w.mul(age).div(age.mul(.35).add(1));
			const drift = vec3(U.wind.x, 0, U.wind.y).mul(U.gust).mul(age.mul(age).mul(.08).add(age.mul(.15)));
			const wob = vec3(sin(age.mul(1.7).add(h2.mul(30))), sin(age.mul(1.1).add(h1.mul(20))).mul(.3), cos(age.mul(1.3).add(h3.mul(25)))).mul(age.mul(.12).mul(c.y));
			const jitter = vec3(h1.sub(.5), 0, h2.sub(.5)).mul(c.y.mul(.35));
			const plumeP = a.xyz.add(jitter).add(dir.mul(rise)).add(drift).add(wob);
			const mistP = a.xyz.add(vec3(h1.sub(.5).mul(c.y), h3.mul(.6), h2.sub(.5).mul(c.y))).add(vec3(U.wind.x, 0, U.wind.y).mul(age.mul(.25)));
			const center = select(isMist, mistP, plumeP);
			const size = select(isMist, c.x.mul(h3.mul(.6).add(.7)), c.x.mul(age.mul(.55).add(.35)).mul(h2.mul(.5).add(.75)));
			const toCam = cameraPosition.sub(center);
			const dist = length(toCam);
			const f = toCam.div(dist);
			const right = normalize(cross(vec3(0, 1, 0), f).add(vec3(1e-5, 0, 0)));
			const up = cross(f, right);
			const rot = h1.mul(6.283).add(age.mul(select(h2.greaterThan(.5), float(.25), float(-.25))));
			const cs = cos(rot), sn = sin(rot);
			const gx = positionGeometry.x.mul(cs).sub(positionGeometry.y.mul(sn));
			const gy = positionGeometry.x.mul(sn).add(positionGeometry.y.mul(cs));
			const world = center.add(right.mul(gx.mul(size))).add(up.mul(gy.mul(size)));
			const fadeIn = smoothstep(0, select(isMist, float(.3), float(.08)), phase);
			const fadeOut = pow(float(1).sub(phase), select(isMist, float(1), float(1.3)));
			const nearFade = smoothstep(.4, 2.5, dist.sub(size.mul(.3)));
			vA.assign(fadeIn.mul(fadeOut).mul(b.w).mul(nearFade));
			const lit = softClamp(lightAt(center, f).mul(.06), .8);
			vC.assign(U.ambient.mul(3).add(vec3(.05, .055, .07)).add(lit).add(vec3(.5, .55, .7).mul(U.lightning.mul(1.5))));
			const cell = floor(h2.mul(3.999));
			vUV.assign(vec2(cell.mod(2), floor(cell.div(2))).mul(.5));
			return world;
		})();
		const puff = texture(this.tex, vUV.add(uv().mul(.5))).a;
		const sceneZ = perspectiveDepthToViewZ(viewportDepthTexture(), cameraNear, cameraFar);
		const soft = clamp(positionView.z.sub(sceneZ).div(1.2), 0, 1);
		const bg = viewportOpaqueMipTexture(screenUV, float(5)).rgb;
		mat.colorNode = vC.add(bg.mul(.9));
		mat.opacityNode = clamp(puff.mul(vA).mul(soft), 0, 1);
		this.material = mat;
		const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
		mesh.count = this.N;
		mesh.frustumCulled = false;
		mesh.renderOrder = 9;
		mesh.name = "weather.steam";
		this.mesh = mesh;
	}
};
function steamEmitters(ctx) {
	const L = ctx.layout;
	const H = (x, z) => {
		try {
			const h = ctx.api.ground?.heightAt?.(x, z);
			return Number.isFinite(h) ? h : null;
		} catch {
			return null;
		}
	};
	const alleyY = (x) => {
		const h = H(x, L.alley.z);
		if (h !== null) return h;
		const s = L.alley.stairs;
		return Math.min(1, Math.max(0, (s.xStart - x) / (s.xStart - s.xEnd))) * s.rise;
	};
	const E = [];
	for (const [x, z, s] of [
		[
			-2.6,
			14,
			1
		],
		[
			2.8,
			-24,
			.9
		],
		[
			-1.8,
			-52,
			1.1
		],
		[
			3.2,
			-92,
			.9
		],
		[
			-3,
			-128,
			1
		],
		[
			1,
			-170,
			1
		]
	]) E.push({
		type: 0,
		pos: [
			x,
			(H(x, z) ?? 0) + .02,
			z
		],
		dir: [
			0,
			1,
			0
		],
		strength: .5 * s,
		size: 1.7,
		spread: .7,
		life: 5,
		speed: 1.5
	});
	for (const z of L.crossStreets.zs) E.push({
		type: 0,
		pos: [
			-24,
			(H(-24, z) ?? 0) + .02,
			z + 1.5
		],
		dir: [
			0,
			1,
			0
		],
		strength: .3,
		size: 1.4,
		spread: .6,
		life: 4.5,
		speed: 1.3
	});
	const fac = ctx.api.buildings?.facades;
	let placed = 0;
	if (Array.isArray(fac)) {
		const shops = fac.filter((f) => f.shopfront && f.center && f.normal && (f.district === "avenue" || f.district === "alley")).sort((a, b) => Math.abs(a.center.z - 5) - Math.abs(b.center.z - 5));
		const rng = mulberry32(99);
		for (const f of shops) {
			if (placed >= 3) break;
			if (rng() > .35) continue;
			const up = (f.floorHeight || 3.5) * .92;
			const off = (rng() - .5) * (f.width || 6) * .6;
			const p = [
				f.center.x + f.normal.x * .25 + f.right.x * off,
				up + (H(f.center.x, f.center.z) ?? 0),
				f.center.z + f.normal.z * .25 + f.right.z * off
			];
			E.push({
				type: 1,
				pos: p,
				dir: [
					f.normal.x * .9,
					.6,
					f.normal.z * .9
				],
				strength: .4,
				size: 1.1,
				spread: .3,
				life: 3.5,
				speed: 1.6
			});
			placed++;
		}
	}
	if (!placed) {
		E.push({
			type: 1,
			pos: [
				-10.7,
				3.3,
				16
			],
			dir: [
				.9,
				.6,
				0
			],
			strength: .3,
			size: .9,
			spread: .3,
			life: 3.5,
			speed: 1.2
		});
		E.push({
			type: 1,
			pos: [
				10.7,
				3.6,
				-36
			],
			dir: [
				-.9,
				.6,
				0
			],
			strength: .25,
			size: .9,
			spread: .3,
			life: 3.5,
			speed: 1.2
		});
	}
	for (const [x, s] of [
		[-18, 1],
		[-33, .8],
		[-47, .9],
		[-70, 1]
	]) E.push({
		type: 0,
		pos: [
			x,
			alleyY(x) + .02,
			L.alley.z + (x % 2 ? 1.2 : -1.2)
		],
		dir: [
			0,
			1,
			0
		],
		strength: .3 * s,
		size: 1.2,
		spread: .5,
		life: 4,
		speed: 1.1
	});
	for (let x = -14; x > -88; x -= 10) E.push({
		type: 2,
		pos: [
			x,
			alleyY(x) + .05,
			L.alley.z
		],
		strength: .1,
		size: 4.5,
		spread: 9,
		life: 9,
		speed: 0
	});
	for (let z = 30; z > -200; z -= 22) E.push({
		type: 2,
		pos: [
			0,
			.05,
			z
		],
		strength: .05,
		size: 6,
		spread: 16,
		life: 10,
		speed: 0
	});
	const R = L.river;
	for (let z = 40; z > -320; z -= 18) {
		E.push({
			type: 2,
			pos: [
				R.xCenter - R.halfWidth * .5,
				R.waterLevel + .15,
				z
			],
			strength: .12,
			size: 9,
			spread: 30,
			life: 12,
			speed: 0
		});
		E.push({
			type: 2,
			pos: [
				R.xCenter + R.halfWidth * .4,
				R.waterLevel + .15,
				z - 9
			],
			strength: .12,
			size: 9,
			spread: 30,
			life: 12,
			speed: 0
		});
	}
	return E;
}
//#endregion
//#region src/systems/weather/index.js
var S = {};
var weather_default = {
	async init(ctx) {
		const { scene, renderer, camera } = ctx;
		const q = ctx.quality;
		const scale = ctx.perf?.rain ?? 1;
		if (new URLSearchParams(location.search).get("wxtest")) {
			const { buildTestScene } = await __vitePreload(async () => {
				const { buildTestScene } = await import("./testscene-BiGLgu5-.js");
				return { buildTestScene };
			}, __vite__mapDeps([0,1,2,3]), import.meta.url);
			buildTestScene(ctx);
		}
		S.group = new Group();
		S.group.name = "weather";
		scene.add(S.group);
		camera.updateMatrixWorld();
		U.cam.value.setFromMatrixPosition(camera.matrixWorld);
		S.prevCam = U.cam.value.clone();
		S.hf = new HeightField(ctx);
		S.hf.hideList.push(S.group);
		S.lights = new LightGather(ctx);
		S.splashes = new Splashes(ctx);
		S.rain = new Rain(ctx, {
			heightField: S.hf,
			lights: S.lights,
			splashes: S.splashes,
			nearCount: Math.round(32768 * scale),
			midCount: Math.round(163840 * scale),
			farCount: Math.round(131072 * scale)
		});
		S.drips = new Drips(ctx, {
			heightField: S.hf,
			lights: S.lights,
			splashes: S.splashes,
			drips: Math.round(6144 * scale)
		});
		S.steam = new Steam(ctx, {
			emitters: steamEmitters(ctx),
			lights: S.lights,
			perEmitter: q === "low" ? 24 : 48
		});
		S.group.add(S.rain.mesh, S.splashes.mesh, S.drips.mesh, S.steam.mesh);
		const off = (new URLSearchParams(location.search).get("wxoff") || "").split(",");
		S.off = (k) => off.includes("1") || off.includes(k);
		if (S.off("rain")) S.rain.mesh.visible = false;
		if (S.off("splash")) S.splashes.mesh.visible = false;
		if (S.off("drips")) S.drips.mesh.visible = false;
		if (S.off("steam")) S.steam.mesh.visible = false;
		S.splashes.init?.(renderer);
		S.rain.init(renderer);
		S.drips.init(renderer);
		S.lightning = new Lightning(ctx);
		S.targetRain = ctx.weather.rain ?? 1;
		ctx.api.weather = {
			get rain() {
				return ctx.weather.rain;
			},
			setRain(v) {
				S.targetRain = Math.max(0, Math.min(1, v));
			},
			setWind(x, z) {
				ctx.weather.wind.set(x, z);
			},
			strike(intensity = 1) {
				S.lightning.enabled = true;
				S.lightning.trigger(ctx.engine.time, intensity);
			},
			uniforms: U
		};
		S.ctx = ctx;
		window.__weather = S;
	},
	update(dt, t, ctx) {
		const { renderer, camera } = ctx;
		const w = ctx.weather;
		w.rain += (S.targetRain - w.rain) * Math.min(1, dt * .5);
		w.wetness += ((w.rain > .05 ? 1 : 0) - w.wetness) * Math.min(1, dt * (w.rain > .05 ? .2 : .02));
		const gust = 1 + .35 * Math.sin(t * .37) + .25 * Math.sin(t * .91 + 1.3) + .15 * Math.sin(t * 2.3 + .4) + 1.1 * Math.max(0, Math.sin(t * .13 + 2)) ** 6;
		U.gust.value = gust;
		U.wind.value.set(w.wind.x * 2, w.wind.y * 2);
		U.rain.value = w.rain;
		w.lightning = S.lightning.update(dt, t, w.rain);
		if (ctx.api.atmosphere && "lightning" in ctx.api.atmosphere && typeof ctx.api.atmosphere.lightning !== "object") ctx.api.atmosphere.lightning = w.lightning;
		U.lightning.value = w.lightning;
		const fc = ctx.api.atmosphere?.fogColor?.value;
		if (fc && fc.isColor) U.ambient.value.copy(fc).multiplyScalar(1.6).addScalar(.006);
		else U.ambient.value.setRGB(.045, .05, .075);
		U.time.value = t;
		U.dt.value = Math.min(dt, 1 / 20);
		U.frame.value = (U.frame.value + 1) % 1e5;
	},
	postUpdate(dt, t, ctx) {
		const { renderer, camera } = ctx;
		camera.updateMatrixWorld();
		const cp = (S._cp ||= new Vector3()).setFromMatrixPosition(camera.matrixWorld);
		U.cam.value.copy(cp);
		const v = new Vector3().subVectors(cp, S.prevCam).divideScalar(Math.max(dt, .001));
		if (v.length() > 80) v.set(0, 0, 0);
		U.camVel.value.lerp(v, Math.min(1, dt * 8));
		S.prevCam.copy(cp);
		const size = renderer.getDrawingBufferSize(new Vector2());
		U.pixK.value = 2 * Math.tan(MathUtils.degToRad(camera.fov) / 2) / Math.max(1, size.y);
		if (S.off("1") || S.paused) return;
		S.hf.update();
		S.lights.update(t);
		S.rain.update(renderer);
		S.drips.update(renderer);
	}
};
//#endregion
export { weather_default as default };
