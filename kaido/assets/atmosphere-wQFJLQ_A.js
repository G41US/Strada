const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./testScene-D77OWhjJ.js","./three.tsl-Dun_zG8i.js","./three.core-BxItva8t.js","./lightShaft-AnDds-3_.js"])))=>i.map(i=>d[i]);
import { En as PMREMGenerator, Kt as smoothstep, kt as positionLocal, ot as mix, un as vec3, xn as MeshBasicNodeMaterial, xt as normalize } from "./three.tsl-Dun_zG8i.js";
import { B as CircleGeometry, O as BoxGeometry, Wn as LinearSRGBColorSpace, Xt as HemisphereLight, ar as Mesh, ea as Scene, pa as SphereGeometry } from "./three.core-BxItva8t.js";
import { t as __vitePreload } from "./preload-helper-pLTTlFDv.js";
import { a as hazeColor, i as fogNodeFn, n as U, r as backgroundNode, t as createLightShaft } from "./lightShaft-AnDds-3_.js";
//#region src/systems/atmosphere/environment.js
function mulberry32(a) {
	return function() {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function buildEnvironment(renderer) {
	const env = new Scene();
	const rnd = mulberry32(777);
	const domeMat = new MeshBasicNodeMaterial({
		side: 1,
		fog: false
	});
	const d = normalize(positionLocal);
	domeMat.colorNode = hazeColor(d).mul(1.3).add(vec3(.004, .006, .014));
	env.add(new Mesh(new SphereGeometry(90, 48, 24), domeMat));
	const groundMat = new MeshBasicNodeMaterial({ fog: false });
	groundMat.colorNode = mix(vec3(.03, .022, .05), vec3(.006, .006, .012), smoothstep(10, 60, positionLocal.length()));
	const ground = new Mesh(new CircleGeometry(88, 48).rotateX(-Math.PI / 2), groundMat);
	ground.position.y = -3;
	env.add(ground);
	const palette = [
		[
			1,
			.08,
			.45
		],
		[
			1,
			.1,
			.7
		],
		[
			.1,
			.75,
			1
		],
		[
			.05,
			.9,
			.8
		],
		[
			1,
			.45,
			.08
		],
		[
			.6,
			.15,
			1
		],
		[
			1,
			.85,
			.6
		],
		[
			.9,
			.2,
			.15
		]
	];
	const box = new BoxGeometry(1, 1, 1);
	const bldMat = new MeshBasicNodeMaterial({ fog: false });
	bldMat.colorNode = mix(vec3(.012, .01, .022), vec3(.03, .022, .05), smoothstep(-3, 30, positionLocal.y.negate().add(30)));
	for (let i = 0; i < 46; i++) {
		const a = i / 46 * Math.PI * 2 + rnd() * .1;
		const r = 55 + rnd() * 20;
		const mesh = new Mesh(box, bldMat);
		const h = 6 + rnd() * 22;
		mesh.scale.set(6 + rnd() * 8, h, 6);
		mesh.position.set(Math.sin(a) * r, h / 2 - 3, Math.cos(a) * r);
		mesh.lookAt(0, mesh.position.y, 0);
		env.add(mesh);
	}
	const mats = palette.map((c) => {
		const m = new MeshBasicNodeMaterial({ fog: false });
		m.color.setRGB(c[0], c[1], c[2], LinearSRGBColorSpace);
		return m;
	});
	for (let i = 0; i < 260; i++) {
		const ci = Math.floor(rnd() * palette.length);
		const mesh = new Mesh(box, mats[ci]);
		const a = rnd() * Math.PI * 2;
		const r = 30 + rnd() * 22;
		const tall = rnd() < .5;
		const k = .7 + rnd() * 1.8;
		mesh.scale.set((tall ? .25 + rnd() * .4 : .8 + rnd() * 2.2) * k, (tall ? 1.2 + rnd() * 3 : .25 + rnd() * .6) * k, .1);
		mesh.position.set(Math.sin(a) * r, -2 + rnd() * rnd() * 22, Math.cos(a) * r);
		mesh.lookAt(0, mesh.position.y, 0);
		env.add(mesh);
	}
	for (const m of mats) m.color.multiplyScalar(3.5);
	const winMat = new MeshBasicNodeMaterial({ fog: false });
	winMat.color.setRGB(.5, .32, .18, LinearSRGBColorSpace);
	for (let i = 0; i < 40; i++) {
		const mesh = new Mesh(box, winMat);
		const a = rnd() * Math.PI * 2, r = 25 + rnd() * 25;
		mesh.scale.set(1.5 + rnd() * 3, .25, .1);
		mesh.position.set(Math.sin(a) * r, rnd() * 25, Math.cos(a) * r);
		mesh.lookAt(0, mesh.position.y, 0);
		env.add(mesh);
	}
	const stripMat = new MeshBasicNodeMaterial({ fog: false });
	stripMat.color.setRGB(1.2, 1.1, 1.3, LinearSRGBColorSpace);
	for (let i = 0; i < 4; i++) {
		const mesh = new Mesh(box, stripMat);
		mesh.scale.set(.3, .1, 30);
		mesh.position.set(i < 2 ? -6 : 6, 9, i % 2 * 10 - 5);
		env.add(mesh);
	}
	const pmrem = new PMREMGenerator(renderer);
	const rt = pmrem.fromScene(env, .03, .1, 200);
	pmrem.dispose();
	env.traverse((o) => {
		o.geometry?.dispose?.();
	});
	return rt.texture;
}
//#endregion
//#region src/systems/atmosphere/index.js
var BASE = {
	envIntensity: .3,
	hemi: .12
};
var atmosphere_default = {
	async init(ctx) {
		const { scene, renderer } = ctx;
		scene.background = null;
		scene.backgroundNode = backgroundNode();
		scene.fogNode = fogNodeFn();
		try {
			scene.environment = buildEnvironment(renderer);
			scene.environmentIntensity = BASE.envIntensity;
		} catch (e) {
			console.warn("[atmosphere] environment PMREM failed", e);
		}
		this.hemi = new HemisphereLight(4872858, 1708064, BASE.hemi);
		this.hemi.name = "atmo.hemi";
		scene.add(this.hemi);
		this.ctx = ctx;
		this.forceFlash = parseFloat(new URLSearchParams(location.search).get("atmoflash") || "0");
		this.flash = 0;
		ctx.api.atmosphere = {
			fogColor: U.fogColor,
			fogDensity: U.fogDensity,
			uniforms: U,
			hazeColor,
			lightning: 0,
			createLightShaft: (opts) => createLightShaft(opts)
		};
		if (typeof location !== "undefined" && location.search.includes("atmotest")) {
			const { buildTestScene } = await __vitePreload(async () => {
				const { buildTestScene } = await import("./testScene-D77OWhjJ.js");
				return { buildTestScene };
			}, __vite__mapDeps([0,1,2,3]), import.meta.url);
			buildTestScene(ctx);
			console.log("[atmosphere] atmotest scene enabled");
		}
	},
	update(dt, t, ctx) {
		const w = ctx.weather || {};
		const wind = w.wind || {
			x: .6,
			y: -.25
		};
		U.cloudOffset.value.x += wind.x * dt * .0018;
		U.cloudOffset.value.y += wind.y * dt * .0018;
		U.rain.value = w.rain ?? 1;
		const target = this.forceFlash ? this.forceFlash : w.lightning || 0;
		this.flash = target > this.flash ? target : Math.max(target, this.flash - dt * 6);
		const f = this.flash;
		U.lightning.value = f * 1.6;
		ctx.api.atmosphere.lightning = f;
		ctx.scene.environmentIntensity = BASE.envIntensity * (1 + f * 3);
		if (this.hemi) this.hemi.intensity = BASE.hemi * (1 + f * 8);
	}
};
//#endregion
export { atmosphere_default as default };
