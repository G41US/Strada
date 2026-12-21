import { Cn as MeshStandardNodeMaterial, E as cos, Gt as sin, I as float, J as ivec2, L as floor, Qt as textureLoad, S as clamp, Sn as MeshPhysicalNodeMaterial, Zt as texture, dn as vec4, h as attribute, ht as normalLocal, ot as mix, pn as vertexIndex, q as int, r as Fn, rn as uniform, sn as uv, st as mod, un as vec3, yt as normalWorld } from "./three.tsl-Dun_zG8i.js";
import { $r as RGBAFormat, A as BufferAttribute, Dt as DynamicDrawUsage, U as Color, Wr as Quaternion, Yt as HalfFloatType, _r as NearestFilter, an as InstancedBufferGeometry, ar as Mesh, ft as DataTexture, in as InstancedBufferAttribute, ir as Matrix4, mt as DataUtils, no as Vector3, qt as Group, s as AnimationMixer, sn as InstancedMesh, to as Vector2 } from "./three.core-BxItva8t.js";
import { n as mergeGeometries } from "./BufferGeometryUtils-CZtzgo-3.js";
import { t as clone } from "./SkeletonUtils-De7ECfWH.js";
//#region src/systems/crowd/characters.js
var CROWD_U = {
	wetness: uniform(1),
	rain: uniform(1),
	lightning: uniform(0)
};
var ACCESSORIES = [
	"umbrella_black",
	"umbrella_clear",
	"umbrella_led",
	"phone"
];
var PALETTES = {
	cloth_msuit: [
		[
			1,
			1,
			1
		],
		[
			.55,
			.58,
			.7
		],
		[
			.45,
			.42,
			.4
		],
		[
			.35,
			.35,
			.38
		]
	],
	cloth_mjacket: [
		[
			1,
			1,
			1
		],
		[
			.45,
			.45,
			.5
		],
		[
			.6,
			.45,
			.35
		],
		[
			.3,
			.32,
			.38
		]
	],
	cloth_mshirt: [
		[
			1,
			1,
			1
		],
		[
			.5,
			.6,
			.8
		],
		[
			.35,
			.35,
			.35
		]
	],
	cloth_mtee: [
		[
			.35,
			.35,
			.38
		],
		[
			.18,
			.18,
			.2
		],
		[
			.6,
			.62,
			.65
		]
	],
	cloth_felegant: [
		[
			1,
			1,
			1
		],
		[
			.5,
			.55,
			.75
		],
		[
			.35,
			.3,
			.3
		]
	],
	cloth_fcasual: [
		[
			1,
			1,
			1
		],
		[
			.35,
			.35,
			.4
		],
		[
			.75,
			.55,
			.6
		]
	],
	cloth_fsport: [
		[
			1,
			1,
			1
		],
		[
			.6,
			.4,
			.5
		],
		[
			.35,
			.4,
			.45
		]
	],
	hair: [
		[
			.16,
			.13,
			.12
		],
		[
			.09,
			.08,
			.08
		],
		[
			.3,
			.22,
			.16
		],
		[
			.12,
			.1,
			.1
		],
		[
			.5,
			.2,
			.55
		],
		[
			.15,
			.45,
			.6
		],
		[
			.1,
			.09,
			.09
		],
		[
			.75,
			.72,
			.7
		]
	]
};
var GARMENT = {
	rain_black: [
		[
			.012,
			.012,
			.014
		],
		[
			.01,
			.014,
			.03
		],
		[
			.02,
			.025,
			.015
		],
		[
			.08,
			.006,
			.01
		],
		[
			.03,
			.03,
			.032
		]
	],
	rain_red: [
		[
			.22,
			.012,
			.02
		],
		[
			.012,
			.012,
			.014
		],
		[
			.35,
			.22,
			.01
		],
		[
			.01,
			.07,
			.07
		],
		[
			.06,
			.012,
			.09
		]
	],
	trench_tan: [
		[
			.3,
			.24,
			.15
		],
		[
			.16,
			.15,
			.12
		],
		[
			.05,
			.05,
			.055
		],
		[
			.04,
			.05,
			.08
		]
	],
	trench_beige: [
		[
			.42,
			.34,
			.24
		],
		[
			.2,
			.17,
			.13
		],
		[
			.06,
			.06,
			.065
		],
		[
			.25,
			.09,
			.06
		]
	],
	tech_black: [
		[
			.025,
			.026,
			.03
		],
		[
			.05,
			.055,
			.045
		],
		[
			.06,
			.06,
			.065
		],
		[
			.015,
			.02,
			.035
		]
	],
	tech_white: [
		[
			.55,
			.56,
			.58
		],
		[
			.28,
			.29,
			.31
		],
		[
			.03,
			.03,
			.035
		],
		[
			.35,
			.3,
			.38
		]
	],
	knit_charcoal: [
		[
			.06,
			.06,
			.065
		],
		[
			.02,
			.02,
			.022
		],
		[
			.15,
			.15,
			.16
		],
		[
			.02,
			.03,
			.07
		],
		[
			.12,
			.02,
			.03
		],
		[
			.05,
			.06,
			.035
		]
	],
	knit_grey: [
		[
			.22,
			.21,
			.23
		],
		[
			.03,
			.03,
			.035
		],
		[
			.35,
			.22,
			.3
		],
		[
			.04,
			.08,
			.12
		],
		[
			.5,
			.48,
			.45
		]
	],
	skirt_black: [
		[
			.02,
			.02,
			.022
		],
		[
			.12,
			.03,
			.035
		],
		[
			.05,
			.05,
			.06
		]
	],
	tights_black: [[
		.03,
		.03,
		.035
	], [
		.015,
		.015,
		.018
	]],
	boots_black: [[
		.02,
		.018,
		.017
	], [
		.05,
		.035,
		.025
	]],
	trim_cyan: [
		[
			.1,
			.9,
			1
		],
		[
			1,
			.2,
			.65
		],
		[
			1,
			.45,
			.08
		],
		[
			.5,
			1,
			.2
		]
	],
	trim_magenta: [
		[
			1,
			.15,
			.6
		],
		[
			.1,
			.9,
			1
		],
		[
			.75,
			.3,
			1
		]
	]
};
var FABRIC = {
	rain: [
		"fab_pvc",
		2.5,
		.6
	],
	trench: [
		"fab_twill",
		9,
		.7
	],
	tech: [
		"fab_nylon",
		5,
		.8
	],
	knit: [
		"fab_knit",
		9,
		.9
	],
	skirt: [
		"fab_twill",
		10,
		.6
	],
	boots: [
		"fab_pvc",
		4,
		.3
	]
};
var CharacterLibrary = class {
	constructor(ctx) {
		this.ctx = ctx;
		this.sexes = {};
		this.matCache = /* @__PURE__ */ new Map();
		this.textures = /* @__PURE__ */ new Map();
	}
	async load() {
		const ctx = this.ctx;
		const load = async (sex) => {
			const [gltf, meta] = await Promise.all([ctx.assets.gltf(`models/crowd/${sex}.glb`), fetch(`./models/crowd/${sex}.json`).then((r) => r.ok ? r.json() : null).catch(() => null)]);
			if (!gltf || !meta) return;
			await this.prepareTextures(meta);
			const clips = {};
			for (const c of gltf.animations) clips[c.name] = c;
			const entry = {
				sex,
				gltf,
				meta,
				clips,
				templates: {},
				lodTemplates: {},
				outfits: Object.keys(meta.outfits)
			};
			this.sexes[sex] = entry;
			this.buildTemplates(entry);
		};
		await Promise.all([...["male", "female"].map(load), this.loadFabrics()]);
		this.outfitList = [];
		for (const s of Object.values(this.sexes)) for (const o of s.outfits) this.outfitList.push({
			sex: s.sex,
			outfit: o
		});
		return this.outfitList.length > 0;
	}
	async prepareTextures(meta) {
		const jobs = [];
		for (const [mname, t] of Object.entries(meta.textures || {})) for (const [slot, path] of Object.entries(t)) {
			if (this.textures.has(path)) continue;
			const p = this.ctx.assets.texture(path, { srgb: slot === "map" }).then((tex) => {
				if (tex) {
					tex.flipY = false;
					tex.anisotropy = 8;
					tex.needsUpdate = true;
				}
				this.textures.set(path, tex);
			});
			this.textures.set(path, null);
			jobs.push(p);
		}
		await Promise.all(jobs);
	}
	tintFor(name, meta, tintIdx) {
		const kind = name.startsWith("hair") ? "hair" : name;
		const gpal = GARMENT[name];
		if (gpal) {
			const c = gpal[tintIdx % gpal.length];
			return new Color(c[0], c[1], c[2]);
		}
		const pal = PALETTES[kind];
		if (pal) {
			const c = pal[tintIdx % pal.length];
			return new Color(c[0], c[1], c[2]);
		}
		if ((meta.textures?.[name])?.map) return new Color(1, 1, 1);
		const c = (meta.materials?.[name])?.color || [
			1,
			1,
			1
		];
		return new Color(c[0], c[1], c[2]);
	}
	material(name, meta) {
		if (this.matCache.has(name)) return this.matCache.get(name);
		const mm = meta.materials?.[name] || {};
		const tex = meta.textures?.[name] || {};
		const map = tex.map ? this.textures.get(tex.map) : null;
		const nmap = tex.normal ? this.textures.get(tex.normal) : null;
		const kind = name.startsWith("hair") ? "hair" : name;
		let m;
		const W = CROWD_U.wetness;
		const isUmbrella = name.startsWith("umb_");
		const glossy = isUmbrella || name.startsWith("rain") || name.startsWith("boots") || name === "phone_body";
		const fab = FABRIC[name.split("_")[0]];
		const tintU = uniform(new Color(1, 1, 1)).onObjectUpdate(({ object }) => object.userData.tint);
		if (name === "umb_clear") {
			m = new MeshPhysicalNodeMaterial({
				color: 14674160,
				roughness: .04,
				metalness: 0,
				transparent: true,
				opacity: .42,
				side: 2,
				depthWrite: false
			});
			m.clearcoat = 1;
			m.clearcoatRoughness = .02;
		} else if (glossy) {
			m = new MeshPhysicalNodeMaterial({
				roughness: mm.roughness ?? .3,
				metalness: mm.metalness ?? 0
			});
			m.clearcoat = mm.coat ?? .8;
			m.clearcoatRoughness = .06;
			if (isUmbrella) m.side = 2;
		} else m = new MeshStandardNodeMaterial({
			roughness: mm.roughness ?? .7,
			metalness: mm.metalness ?? 0
		});
		m.name = "crowd_" + name;
		let detail = null, detailRep = 1;
		if (fab && !map) {
			detail = this.fabric(fab[0] + "_d.jpg", true, fab[1]);
			detailRep = fab[1];
			const nrm = this.fabric(fab[0] + "_n.jpg", false, fab[1]);
			if (nrm) {
				m.normalMap = nrm;
				m.normalScale = new Vector2(fab[2], fab[2]);
			}
		}
		if (map) m.map = map;
		if (nmap) {
			m.normalMap = nmap;
			m.normalScale = new Vector2(1, 1);
		}
		if (kind === "hair" || name === "brow" || name === "lash") {
			m.alphaTest = .45;
			m.side = 2;
			m.roughness = .45;
		}
		if (name === "skin") m.roughness = .5;
		if (name === "eyes") m.roughness = .08;
		if (mm.emissiveIntensity > 0) {
			const k = name.startsWith("trim") ? 5 : mm.emissiveIntensity;
			m.emissiveNode = name.startsWith("trim") ? tintU.mul(k) : vec3(...mm.emissive).mul(k);
		}
		if (name !== "umb_clear") {
			let colorBase = map ? texture(map).rgb.mul(tintU) : tintU;
			if (detail) colorBase = colorBase.mul(texture(detail, uv().mul(detailRep)).r.mul(2));
			const alpha = map ? texture(map).a : float(1);
			if (name !== "umb_led" && name !== "phone_screen" && name !== "eyes") {
				const baseRough = m.roughness;
				const porosity = name === "skin" ? .15 : glossy ? .05 : kind === "hair" ? .5 : .45;
				const up = clamp(normalWorld.y.mul(.6).add(.55), 0, 1);
				const wetAmt = W.mul(up);
				m.colorNode = vec4(colorBase.mul(mix(float(1), float(1 - porosity * .6), wetAmt)), alpha);
				const wetRough = glossy ? .08 : name === "skin" ? .3 : .42;
				m.roughnessNode = mix(float(baseRough), float(Math.min(baseRough, wetRough)), wetAmt);
			} else m.colorNode = vec4(colorBase, alpha);
		}
		this.matCache.set(name, m);
		return m;
	}
	fabric(file, srgb, repeat) {
		const k = "textures/crowd/" + file + "|" + repeat;
		if (this.textures.has(k)) return this.textures.get(k);
		return this.fabricTex?.[k] ?? null;
	}
	async loadFabrics() {
		this.fabricTex = {};
		const jobs = [];
		for (const [f, rep] of Object.values(FABRIC).map((x) => [x[0], x[1]])) for (const suf of ["_d.jpg", "_n.jpg"]) {
			const path = "textures/crowd/" + f + suf;
			const k = path + "|" + rep;
			if (k in this.fabricTex) continue;
			this.fabricTex[k] = null;
			jobs.push(this.ctx.assets.texture(path, {
				srgb: suf === "_d.jpg",
				repeat: [rep, rep]
			}).then((t) => {
				if (t) {
					t.flipY = false;
					t.needsUpdate = true;
				}
				this.fabricTex[k] = t;
			}));
		}
		await Promise.all(jobs);
	}
	buildTemplates(entry) {
		const root = entry.gltf.scene;
		root.updateMatrixWorld(true);
		const byName = {};
		root.traverse((o) => {
			if (o.isMesh || o.isSkinnedMesh) byName[o.name] = o;
			if (o.isGroup && o.children.some((c) => c.isMesh)) byName[o.name] = o;
		});
		entry.byName = byName;
		for (const outfit of entry.outfits) {
			entry.templates[outfit] = this.makeTemplate(entry, ["outfit_" + outfit, ...ACCESSORIES]);
			entry.lodTemplates[outfit] = byName["outfit_" + outfit + "_lod1"];
		}
	}
	makeTemplate(entry, keep) {
		const c = clone(entry.gltf.scene);
		const remove = [];
		c.traverse((o) => {
			if ((o.isMesh || o.isSkinnedMesh) && o.parent) {
				const nm = (o.parent.isGroup && o.parent.name.startsWith("outfit_") || o.parent.name.startsWith("umbrella_") || o.parent.name === "phone" ? o.parent : o).name;
				if (!keep.includes(nm)) remove.push(o);
			}
		});
		for (const o of remove) o.parent.remove(o);
		return c;
	}
	/**
	* variant: string 'male:m_suit' | { sex, outfit, tint, hairTint, umbrella: 'black'|'clear'|'led'|null, phone, seed }
	* Returns { object, mixer, actions, play(name, fade), setAccessory(umbrella, phone), meta }
	*/
	createCharacter(variant = {}) {
		if (typeof variant === "string") {
			const [sex, outfit] = variant.split(":");
			variant = {
				sex,
				outfit
			};
		}
		const sexes = Object.keys(this.sexes);
		if (!sexes.length) return null;
		const seed = variant.seed ?? 1;
		const sex = this.sexes[variant.sex] ? variant.sex : sexes[seed % sexes.length];
		const entry = this.sexes[sex];
		const outfit = entry.templates[variant.outfit] ? variant.outfit : entry.outfits[seed % entry.outfits.length];
		const obj = clone(entry.templates[outfit]);
		obj.name = `crowd_${sex}_${outfit}`;
		const tint = variant.tint ?? seed >>> 3;
		const hairTint = variant.hairTint ?? seed >>> 7;
		const acc = {};
		obj.traverse((o) => {
			if (o.isMesh) {
				o.frustumCulled = false;
				o.castShadow = true;
				o.receiveShadow = true;
				const nm = (o.material?.name || "").replace(/^crowd_/, "");
				const isHair = nm.startsWith("hair");
				o.material = this.material(nm, entry.meta);
				o.userData.matName = nm;
				o.userData.tint = this.tintFor(nm, entry.meta, isHair ? hairTint : tint);
				const top = o.parent && (o.parent.name.startsWith("umbrella_") || o.parent.name === "phone") ? o.parent : o;
				if (ACCESSORIES.includes(top.name)) {
					(acc[top.name] ||= []).push(o);
					o.visible = false;
				}
			}
		});
		const mixer = new AnimationMixer(obj);
		const actions = {};
		for (const [n, clip] of Object.entries(entry.clips)) {
			const a = mixer.clipAction(clip);
			a.enabled = true;
			a.setEffectiveWeight(0);
			a.play();
			actions[n] = a;
		}
		const sole = entry.meta.outfits[outfit]?.sole ?? 0;
		const lib = this;
		const ch = {
			object: obj,
			mixer,
			actions,
			sex,
			outfit,
			sole,
			meta: entry.meta,
			setTint(t, h) {
				obj.traverse((o) => {
					if (o.isMesh && o.userData.matName) o.userData.tint = lib.tintFor(o.userData.matName, entry.meta, o.userData.matName.startsWith("hair") ? h : t);
				});
			},
			current: null,
			clipInfo: entry.meta.clips,
			setAccessory(umbrella, phone) {
				for (const k of ACCESSORIES) for (const m of acc[k] || []) m.visible = false;
				if (umbrella) for (const m of acc["umbrella_" + umbrella] || []) m.visible = true;
				if (phone) for (const m of acc.phone || []) m.visible = true;
			},
			play(name, fade = .3) {
				const a = actions[name];
				if (!a || ch.current === a) return;
				if (ch.current && fade > 0) {
					a.setEffectiveWeight(1);
					ch.current.crossFadeTo(a, fade, false);
				} else {
					for (const x of Object.values(actions)) x.setEffectiveWeight(0);
					a.setEffectiveWeight(1);
				}
				a.time = ch.current ? ch.current.time / ch.current.getClip().duration * a.getClip().duration : 0;
				ch.current = a;
			},
			update(dt) {
				mixer.update(dt);
			}
		};
		ch.setAccessory(variant.umbrella, variant.phone);
		if (variant.clip) ch.play(variant.clip, 0);
		return ch;
	}
};
//#endregion
//#region src/systems/crowd/vat.js
var VAT_CLIPS = {
	walk: 16,
	umbrella_walk: 16,
	idle: 28,
	phone_idle: 20,
	umbrella_idle: 20
};
var VAT_MAP = {
	walk: "walk",
	walk_slow: "walk",
	walk_fast: "walk",
	phone_walk: "walk",
	umbrella_walk: "umbrella_walk",
	idle: "idle",
	idle_b: "idle",
	phone_idle: "phone_idle",
	umbrella_idle: "umbrella_idle"
};
function toHalf(v) {
	return DataUtils.toHalfFloat(v);
}
var VatOutfit = class {
	/**
	* lodGroup: Group/SkinnedMesh of the outfit LOD1 (from gltf, original, not cloned), clips: {name: AnimationClip}
	*/
	constructor(lib, entry, outfit, maxInstances) {
		this.max = maxInstances;
		const lod = entry.lodTemplates[outfit];
		const meshes = [];
		lod.traverse((o) => {
			if (o.isSkinnedMesh) meshes.push(o);
		});
		if (!meshes.length) throw new Error("no lod meshes for " + outfit);
		const geos = meshes.map((m) => {
			const g = m.geometry.clone();
			for (const k of Object.keys(g.attributes)) if (![
				"position",
				"normal",
				"color",
				"skinIndex",
				"skinWeight"
			].includes(k)) g.deleteAttribute(k);
			if (!g.attributes.color) {
				const n = g.attributes.position.count;
				const c = new Float32Array(n * 4).fill(.5);
				g.setAttribute("color", new BufferAttribute(c, 4));
			}
			if (g.attributes.color.itemSize === 3) {
				const src = g.attributes.color;
				const n = src.count;
				const c = new Float32Array(n * 4);
				for (let i = 0; i < n; i++) {
					c[i * 4] = src.getX(i);
					c[i * 4 + 1] = src.getY(i);
					c[i * 4 + 2] = src.getZ(i);
					c[i * 4 + 3] = 0;
				}
				g.setAttribute("color", new BufferAttribute(c, 4));
			} else if (!(g.attributes.color.array instanceof Float32Array)) {
				const src = g.attributes.color;
				const n = src.count;
				const c = new Float32Array(n * 4);
				for (let i = 0; i < n; i++) {
					c[i * 4] = src.getX(i);
					c[i * 4 + 1] = src.getY(i);
					c[i * 4 + 2] = src.getZ(i);
					c[i * 4 + 3] = src.getW(i);
				}
				g.setAttribute("color", new BufferAttribute(c, 4));
			}
			g.clearGroups();
			return g;
		});
		const geo = mergeGeometries(geos, false);
		const mesh0 = meshes[0];
		const skeleton = mesh0.skeleton;
		const nV = geo.attributes.position.count;
		this.nV = nV;
		const W = Math.min(4096, nV);
		const R = Math.ceil(nV / W);
		this.W = W;
		this.R = R;
		const clipRows = {};
		let total = 0;
		for (const [name, nf] of Object.entries(VAT_CLIPS)) if (entry.clips[name]) {
			clipRows[name] = {
				start: total,
				frames: nf
			};
			total += nf;
		}
		this.clipRows = clipRows;
		const H = total * R;
		const pos = new Uint16Array(W * H * 4);
		const nrm = new Uint16Array(W * H * 4);
		const bakeRoot = lod.parent ? findRoot(lod) : lod;
		const mixer = new AnimationMixer(bakeRoot);
		const P = geo.attributes.position.array, N = geo.attributes.normal.array;
		const SI = geo.attributes.skinIndex.array, SW = geo.attributes.skinWeight.array;
		const bones = skeleton.bones, binv = skeleton.boneInverses;
		const bind = mesh0.bindMatrix, bindInv = mesh0.bindMatrixInverse;
		const boneM = new Float32Array(bones.length * 16);
		const tmp = new Matrix4();
		this.handMats = {};
		const handIdx = bones.findIndex((b) => b.name === "hand_r");
		for (const [name, cr] of Object.entries(clipRows)) {
			const clip = entry.clips[name];
			const action = mixer.clipAction(clip);
			mixer.stopAllAction();
			action.reset().play();
			action.setEffectiveWeight(1);
			const hm = new Float32Array(cr.frames * 16);
			for (let f = 0; f < cr.frames; f++) {
				action.time = f / cr.frames * clip.duration;
				mixer.update(0);
				bakeRoot.updateMatrixWorld(true);
				for (let b = 0; b < bones.length; b++) {
					tmp.multiplyMatrices(bones[b].matrixWorld, binv[b]);
					tmp.premultiply(bindInv).multiply(bind);
					tmp.toArray(boneM, b * 16);
				}
				if (handIdx >= 0) {
					tmp.fromArray(boneM, handIdx * 16);
					tmp.toArray(hm, f * 16);
				}
				const rowBase = (cr.start + f) * R * W;
				for (let v = 0; v < nV; v++) {
					const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
					const nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2];
					let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
					for (let k = 0; k < 4; k++) {
						const w = SW[v * 4 + k];
						if (w <= 0) continue;
						const o = SI[v * 4 + k] * 16, e = boneM;
						px += w * (e[o] * x + e[o + 4] * y + e[o + 8] * z + e[o + 12]);
						py += w * (e[o + 1] * x + e[o + 5] * y + e[o + 9] * z + e[o + 13]);
						pz += w * (e[o + 2] * x + e[o + 6] * y + e[o + 10] * z + e[o + 14]);
						qx += w * (e[o] * nx + e[o + 4] * ny + e[o + 8] * nz);
						qy += w * (e[o + 1] * nx + e[o + 5] * ny + e[o + 9] * nz);
						qz += w * (e[o + 2] * nx + e[o + 6] * ny + e[o + 10] * nz);
					}
					const il = 1 / Math.max(1e-6, Math.hypot(qx, qy, qz));
					const t = (rowBase + v) * 4;
					pos[t] = toHalf(px);
					pos[t + 1] = toHalf(py);
					pos[t + 2] = toHalf(pz);
					pos[t + 3] = toHalf(1);
					nrm[t] = toHalf(qx * il);
					nrm[t + 1] = toHalf(qy * il);
					nrm[t + 2] = toHalf(qz * il);
					nrm[t + 3] = toHalf(0);
				}
			}
			this.handMats[name] = hm;
		}
		mixer.stopAllAction();
		mixer.uncacheRoot(bakeRoot);
		const mk = (arr) => {
			const t = new DataTexture(arr, W, H, RGBAFormat, HalfFloatType);
			t.minFilter = t.magFilter = NearestFilter;
			t.generateMipmaps = false;
			t.needsUpdate = true;
			return t;
		};
		this.posTex = mk(pos);
		this.nrmTex = mk(nrm);
		const ig = new InstancedBufferGeometry();
		ig.index = geo.index;
		ig.setAttribute("position", geo.attributes.position);
		ig.setAttribute("normal", geo.attributes.normal);
		ig.setAttribute("color", geo.attributes.color);
		this.iA = new InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
		this.iB = new InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
		this.iC = new InstancedBufferAttribute(new Float32Array(maxInstances * 4), 4);
		this.iA.setUsage(DynamicDrawUsage);
		this.iB.setUsage(DynamicDrawUsage);
		this.iC.setUsage(DynamicDrawUsage);
		ig.setAttribute("iA", this.iA);
		ig.setAttribute("iB", this.iB);
		ig.setAttribute("iC", this.iC);
		ig.instanceCount = 0;
		this.geometry = ig;
		this.material = this.makeMaterial();
		this.mesh = new Mesh(ig, this.material);
		this.mesh.frustumCulled = false;
		this.mesh.castShadow = false;
		this.mesh.receiveShadow = true;
		this.mesh.name = "crowd_vat_" + outfit;
		this.count = 0;
	}
	makeMaterial() {
		const m = new MeshStandardNodeMaterial({
			roughness: .7,
			metalness: 0
		});
		const posTex = this.posTex, nrmTex = this.nrmTex, W = this.W, R = this.R;
		const iA = attribute("iA", "vec4"), iB = attribute("iB", "vec4"), iC = attribute("iC", "vec4");
		m.positionNode = Fn(() => {
			const vid = int(vertexIndex);
			const f = iB.x;
			const f0 = floor(f);
			const a = f.sub(f0);
			const n = iB.z;
			const r0 = int(iB.y.add(mod(f0, n))).mul(R);
			const r1 = int(iB.y.add(mod(f0.add(1), n))).mul(R);
			const x = vid.mod(W), yo = vid.div(W);
			const p = mix(textureLoad(posTex, ivec2(x, r0.add(yo))).xyz, textureLoad(posTex, ivec2(x, r1.add(yo))).xyz, a);
			const q = mix(textureLoad(nrmTex, ivec2(x, r0.add(yo))).xyz, textureLoad(nrmTex, ivec2(x, r1.add(yo))).xyz, a);
			const c = cos(iA.w), s = sin(iA.w);
			const sc = iB.w;
			const pr = vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s))).mul(sc).add(iA.xyz);
			normalLocal.assign(vec3(q.x.mul(c).add(q.z.mul(s)), q.y, q.z.mul(c).sub(q.x.mul(s))).normalize());
			return pr;
		})();
		const col = attribute("color", "vec4");
		const up = clamp(normalWorld.y.mul(.6).add(.55), 0, 1);
		const wet = CROWD_U.wetness.mul(up);
		m.colorNode = vec4(col.rgb.mul(iC.rgb).mul(float(1).sub(wet.mul(.25))), 1);
		m.roughnessNode = mix(float(.72), float(.4), wet);
		m.emissiveNode = col.rgb.mul(col.a).mul(2.5);
		return m;
	}
	begin() {
		this.count = 0;
	}
	push(x, y, z, yaw, clip, time, scale, tint) {
		if (this.count >= this.max) return false;
		const cr = this.clipRows[clip] || this.clipRows.walk;
		const i = this.count++;
		const A = this.iA.array, B = this.iB.array, Cc = this.iC.array;
		A[i * 4] = x;
		A[i * 4 + 1] = y;
		A[i * 4 + 2] = z;
		A[i * 4 + 3] = yaw;
		B[i * 4] = time * cr.frames;
		B[i * 4 + 1] = cr.start;
		B[i * 4 + 2] = cr.frames;
		B[i * 4 + 3] = scale;
		Cc[i * 4] = tint[0];
		Cc[i * 4 + 1] = tint[1];
		Cc[i * 4 + 2] = tint[2];
		return true;
	}
	handMatrix(clip, time, out) {
		const hm = this.handMats[clip];
		const cr = this.clipRows[clip];
		if (!hm) return null;
		const f = Math.floor((time % 1 + 1) % 1 * cr.frames) % cr.frames;
		return out.fromArray(hm, f * 16);
	}
	end() {
		this.geometry.instanceCount = this.count;
		this.iA.needsUpdate = true;
		this.iB.needsUpdate = true;
		this.iC.needsUpdate = true;
		this.iA.clearUpdateRanges();
		this.iA.addUpdateRange(0, this.count * 4);
		this.iB.clearUpdateRanges();
		this.iB.addUpdateRange(0, this.count * 4);
		this.iC.clearUpdateRanges();
		this.iC.addUpdateRange(0, this.count * 4);
		this.mesh.visible = this.count > 0;
	}
};
function findRoot(o) {
	while (o.parent) o = o.parent;
	return o;
}
//#endregion
//#region src/systems/crowd/agents.js
function mulberry32(a) {
	return function() {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function buildLanes(L) {
	const lanes = [];
	const A = L.avenue, C = L.crossStreets, P = L.promenade, AL = L.alley;
	const add = (ax, az, bx, bz, hw, density, district) => {
		const len = Math.hypot(bx - ax, bz - az);
		lanes.push({
			ax,
			az,
			bx,
			bz,
			len,
			hw,
			density,
			district,
			dx: (bx - ax) / len,
			dz: (bz - az) / len
		});
	};
	const sx = A.roadHalfWidth + A.sidewalkWidth / 2;
	add(sx + .15, A.zStart, sx + .15, A.zEnd, A.sidewalkWidth / 2 - .55, 1 / 2.6, "avenue");
	add(-sx - .15, A.zStart, -sx - .15, A.zEnd, A.sidewalkWidth / 2 - .55, 1 / 2.6, "avenue");
	const cz = C.roadHalfWidth + C.sidewalkWidth / 2;
	const xIn = A.roadHalfWidth + A.sidewalkWidth + .5;
	for (const z of C.zs) for (const s of [1, -1]) {
		add(-xIn, z + s * cz, C.xStart, z + s * cz, C.sidewalkWidth / 2 - .45, 1 / 9, "cross");
		add(xIn, z + s * cz, P.xMin - 1, z + s * cz, C.sidewalkWidth / 2 - .45, 1 / 9, "cross");
	}
	const pc = (P.xMin + P.xMax) / 2;
	add(pc - 1.2, P.zStart, pc - 1.2, P.zEnd, (P.xMax - P.xMin) / 2 - 2.2, 1 / 4.5, "river");
	add(AL.xStart - 1.5, AL.z, AL.xEnd + 4, AL.z, AL.width / 2 - .7, 1 / 5, "alley");
	return lanes;
}
var WALK_CLIPS = [
	"walk_slow",
	"walk",
	"walk",
	"walk",
	"walk_fast"
];
var Population = class {
	constructor(ctx, lib, seed = 1337) {
		this.ctx = ctx;
		this.lib = lib;
		this.rnd = mulberry32(seed);
		this.agents = [];
		this.lanes = buildLanes(ctx.layout);
		this.grid = /* @__PURE__ */ new Map();
	}
	pickLook(r) {
		const list = this.lib.outfitList;
		const o = list[Math.floor(r() * list.length)];
		return {
			sex: o.sex,
			outfit: o.outfit,
			tint: Math.floor(r() * 997),
			hairTint: Math.floor(r() * 991),
			scale: .95 + r() * .09
		};
	}
	rainGear(r, ag) {
		const u = r();
		if (u < .22) ag.umbrella = "black";
		else if (u < .36) ag.umbrella = "clear";
		else if (u < .45) ag.umbrella = "led";
		else ag.umbrella = null;
		ag.phone = !ag.umbrella && r() < .18;
	}
	spawn() {
		const r = this.rnd;
		for (let li = 0; li < this.lanes.length; li++) {
			const ln = this.lanes[li];
			const n = Math.floor(ln.len * ln.density);
			for (let i = 0; i < n; i++) {
				const s = r() * ln.len;
				const dir = r() < .5 ? 1 : -1;
				const ag = {
					id: this.agents.length,
					kind: "walk",
					lane: li,
					s,
					dir,
					lat: (dir > 0 ? -.35 : .35) * ln.hw + (r() - .5) * ln.hw * 1.1,
					...this.pickLook(r),
					x: 0,
					y: 0,
					z: 0,
					yaw: 0,
					vx: 0,
					vz: 0,
					phase: r(),
					pause: 0
				};
				ag.lat = Math.max(-ln.hw, Math.min(ln.hw, ag.lat));
				this.rainGear(r, ag);
				ag.clip = ag.umbrella ? "umbrella_walk" : ag.phone ? "phone_walk" : WALK_CLIPS[Math.floor(r() * WALK_CLIPS.length)];
				ag.speedK = .93 + r() * .14;
				this.placeOnLane(ag);
				ag.yaw = Math.atan2(ln.dx * dir, ln.dz * dir);
				this.agents.push(ag);
			}
		}
		this.spawnIdlers();
	}
	spawnIdlers() {
		const r = this.rnd;
		const ctx = this.ctx;
		const facades = ctx.api.buildings?.facades || [];
		const spots = [];
		for (const f of facades) {
			if (!f.shopfront) continue;
			if (f.district === "river") continue;
			spots.push(f);
		}
		const idleClip = (ag) => ag.umbrella ? "umbrella_idle" : ag.phone ? "phone_idle" : r() < .5 ? "idle" : "idle_b";
		const addIdler = (x, z, yaw, look) => {
			const ag = {
				id: this.agents.length,
				kind: "idle",
				x,
				z,
				y: 0,
				yaw,
				phase: r(),
				...look,
				vx: 0,
				vz: 0
			};
			this.rainGear(r, ag);
			if (r() < .25) ag.phone = !ag.umbrella;
			ag.clip = idleClip(ag);
			this.agents.push(ag);
			return ag;
		};
		if (spots.length) for (const f of spots) {
			if (r() > .55) continue;
			const n = r() < .3 ? 2 : 1;
			const nx = f.normal.x, nz = f.normal.z, rx = f.right.x, rz = f.right.z;
			const off = (r() - .5) * Math.min(f.width, 10) * .7;
			const d = .55 + r() * .5;
			const x = f.center.x + nx * d + rx * off, z = f.center.z + nz * d + rz * off;
			const outYaw = Math.atan2(nx, nz);
			if (n === 2) {
				const yaw = outYaw + Math.PI / 2 + (r() - .5) * .4;
				const fx = Math.sin(yaw), fz = Math.cos(yaw);
				addIdler(x - fx * .5, z - fz * .5, yaw, this.pickLook(r));
				addIdler(x + fx * .5, z + fz * .5, yaw + Math.PI, this.pickLook(r));
			} else addIdler(x, z, (r() < .3 ? outYaw + Math.PI : outYaw) + (r() - .5) * .8, this.pickLook(r));
		}
		else {
			const A = ctx.layout.avenue;
			for (let z = A.zStart; z > A.zEnd; z -= 7 + r() * 10) for (const s of [1, -1]) {
				if (r() < .5) continue;
				addIdler(s * (A.roadHalfWidth + A.sidewalkWidth - .45), z + r() * 3, s > 0 ? -Math.PI / 2 + (r() - .5) : Math.PI / 2 + (r() - .5), this.pickLook(r));
			}
		}
	}
	placeOnLane(ag) {
		const ln = this.lanes[ag.lane];
		ag.x = ln.ax + ln.dx * ag.s + ln.dz * ag.lat;
		ag.z = ln.az + ln.dz * ag.s - ln.dx * ag.lat;
	}
	update(dt, clipInfo) {
		const grid = this.grid;
		grid.clear();
		const cell = 2;
		const key = (x, z) => (Math.floor(x / cell) + 4096) * 8192 + (Math.floor(z / cell) + 4096);
		for (const ag of this.agents) {
			const k = key(ag.x, ag.z);
			let a = grid.get(k);
			if (!a) grid.set(k, a = []);
			a.push(ag);
		}
		for (const ag of this.agents) {
			const info = clipInfo(ag);
			if (ag.kind === "idle") {
				ag.phase = (ag.phase + dt / info.period) % 1;
				continue;
			}
			const ln = this.lanes[ag.lane];
			const fx = ln.dx * ag.dir, fz = ln.dz * ag.dir;
			let v = info.speed * ag.speedK;
			let steer = 0;
			const cx = Math.floor(ag.x / cell), cz = Math.floor(ag.z / cell);
			for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
				const a = grid.get((cx + i + 4096) * 8192 + (cz + j + 4096));
				if (!a) continue;
				for (const o of a) {
					if (o === ag) continue;
					const dx = o.x - ag.x, dz = o.z - ag.z;
					const ahead = dx * fx + dz * fz;
					if (ahead < -.2 || ahead > 2.6) continue;
					const side = dx * fz - dz * fx;
					const rad = ag.umbrella && o.umbrella ? 1.05 : .62;
					if (Math.abs(side) > rad) continue;
					const sameDir = o.kind === "walk" && o.lane === ag.lane && o.dir === ag.dir;
					const urgency = 1 - Math.max(0, ahead) / 2.6;
					steer += (side >= 0 ? -1 : 1) * urgency * 1.1;
					if (ahead < 1.1) {
						if (sameDir) v = Math.min(v, (o.v ?? v) * .98);
						else v *= .85;
					}
				}
			}
			const pref = (ag.dir > 0 ? -.35 : .35) * ln.hw;
			steer += (pref - ag.lat) * .12;
			const latVel = Math.max(-.6, Math.min(.6, steer)) * ag.dir * -1;
			ag.lat = Math.max(-ln.hw, Math.min(ln.hw, ag.lat + latVel * dt * .8));
			ag.v = v;
			ag.s += ag.dir * v * dt;
			if (ag.s < 0 || ag.s > ln.len) {
				ag.dir *= -1;
				ag.s = Math.max(0, Math.min(ln.len, ag.s));
			}
			const ox = ag.x, oz = ag.z;
			this.placeOnLane(ag);
			const mvx = (ag.x - ox) / Math.max(dt, 1e-4), mvz = (ag.z - oz) / Math.max(dt, 1e-4);
			let dy = Math.atan2(mvx * .5 + fx * v, mvz * .5 + fz * v) - ag.yaw;
			dy = Math.atan2(Math.sin(dy), Math.cos(dy));
			ag.yaw += dy * Math.min(1, dt * 6);
			const stride = info.speed * info.period;
			ag.phase = (ag.phase + v * dt / stride) % 1;
			ag.timeScale = v / info.speed;
		}
	}
};
//#endregion
//#region src/systems/crowd/index.js
var NEAR_R = 34;
var MAX_SKINNED = 40;
var FAR_R = 170;
var VAT_MAX = 260;
new Vector3();
var _f = new Vector3();
var _m = new Matrix4();
var _m2 = new Matrix4();
var _q = new Quaternion();
var _s = new Vector3();
var _p = new Vector3();
var _up = new Vector3(0, 1, 0);
var crowd_default = {
	async init(ctx) {
		MAX_SKINNED = ctx.perf?.skinned ?? 40;
		this.ctx = ctx;
		const lib = new CharacterLibrary(ctx);
		this.lib = lib;
		ctx.api.crowd = {
			createCharacter: (variant) => lib.createCharacter(variant),
			library: lib,
			ready: false
		};
		if (!await lib.load()) {
			console.warn("[crowd] no character assets found");
			return;
		}
		this.group = new Group();
		this.group.name = "crowd";
		ctx.scene.add(this.group);
		const qs = new URLSearchParams(location.search);
		this.pop = new Population(ctx, lib, 20771);
		this.pop.spawn();
		this.vats = {};
		const t0 = performance.now();
		for (const { sex, outfit } of lib.outfitList) try {
			const v = new VatOutfit(lib, lib.sexes[sex], outfit, VAT_MAX);
			this.vats[sex + ":" + outfit] = v;
			this.group.add(v.mesh);
		} catch (e) {
			console.warn("[crowd] VAT bake failed", outfit, e);
		}
		this.farUmb = {};
		const anySex = Object.values(lib.sexes)[0];
		for (const kind of [
			"black",
			"clear",
			"led"
		]) {
			const src = anySex.byName["umbrella_" + kind];
			if (!src) continue;
			const parts = [];
			src.traverse((o) => {
				if (!o.isMesh) return;
				const im = new InstancedMesh(o.geometry, lib.material(o.material.name.replace(/^crowd_/, ""), anySex.meta), VAT_MAX);
				im.userData.tint = lib.tintFor(o.material.name.replace(/^crowd_/, ""), anySex.meta, 0);
				im.frustumCulled = false;
				im.count = 0;
				im.name = "crowd_far_umbrella_" + kind;
				im.instanceMatrix.setUsage(DynamicDrawUsage);
				this.group.add(im);
				parts.push(im);
			});
			this.farUmb[kind] = {
				parts,
				count: 0
			};
		}
		if (qs.has("crowdtest")) {
			this.initTest(ctx, qs.get("crowdtest"));
			return;
		}
		console.log(`[crowd] ${this.pop.agents.length} agents, ${Object.keys(this.vats).length} VAT outfits baked in ${(performance.now() - t0).toFixed(0)}ms`);
		this.pool = /* @__PURE__ */ new Map();
		this.skinnedCount = 0;
		this.frame = 0;
		for (const { sex, outfit } of lib.outfitList) for (let i = 0; i < 3; i++) this.release(this.makeChar(sex, outfit));
		ctx.api.crowd.ready = true;
		ctx.api.crowd.agents = this.pop.agents;
		this.clipInfoFn = (ag) => lib.sexes[ag.sex].meta.clips[ag.clip] || lib.sexes[ag.sex].meta.clips.walk;
	},
	initTest(ctx, mode) {
		const lib = this.lib;
		this.test = [];
		const items = [];
		if (mode === "outfits") for (const o of lib.outfitList) items.push({
			...o,
			clip: "walk"
		});
		else [
			[
				"walk",
				null,
				false
			],
			[
				"walk_fast",
				null,
				false
			],
			[
				"umbrella_walk",
				"black",
				false
			],
			[
				"umbrella_walk",
				"clear",
				false
			],
			[
				"umbrella_walk",
				"led",
				false
			],
			[
				"phone_walk",
				null,
				true
			],
			[
				"idle",
				null,
				false
			],
			[
				"phone_idle",
				null,
				true
			],
			[
				"umbrella_idle",
				"black",
				false
			]
		].forEach(([clip, umbrella, phone], i) => items.push({
			sex: i % 2 ? "female" : "male",
			outfit: null,
			clip,
			umbrella,
			phone,
			seed: i * 7 + 3
		}));
		const n = items.length;
		if (mode === "vat") {
			for (const o of lib.outfitList) items.push({
				...o,
				clip: "walk"
			});
			this.test = null;
			this.testVat = items.filter((it) => it.outfit).map((it, i) => ({
				...it,
				x: 1.5 + (i % 6 - 2.5) * .95,
				z: 24.5 - Math.floor(i / 6) * 2.2,
				yaw: .35,
				phase: .3,
				clip: [
					"walk",
					"umbrella_walk",
					"umbrella_idle",
					"idle"
				][i % 4],
				umbrella: i % 4 === 1 ? "black" : i % 4 === 2 ? "led" : null
			}));
			ctx.api.crowd.ready = true;
			return;
		}
		items.forEach((it, i) => {
			const ch = lib.createCharacter({
				...it,
				seed: it.seed ?? i * 5 + 1
			});
			if (!ch) return;
			const row = mode === "outfits" ? Math.floor(i / 6) : 0;
			const col = mode === "outfits" ? i % 6 : i;
			const cols = mode === "outfits" ? 6 : n;
			ch.object.position.set(1.5 + (col - (cols - 1) / 2) * .95, ctx.api.ground?.heightAt?.(0, 24) ?? 0, 24.5 - row * 2.2);
			ch.object.rotation.y = .35;
			ch.object.position.y += ch.sole;
			ch.play(it.clip, 0);
			ch.current.time = .3 * ch.current.getClip().duration;
			this.group.add(ch.object);
			this.test.push(ch);
		});
		ctx.api.crowd.ready = true;
	},
	drawFar(far) {
		for (const v of Object.values(this.vats)) v.begin();
		for (const u of Object.values(this.farUmb)) u.count = 0;
		for (const ag of far) {
			const v = this.vats[ag.sex + ":" + ag.outfit];
			if (!v) continue;
			const clip = VAT_MAP[ag.clip] || "walk";
			const sole = this.lib.sexes[ag.sex].meta.outfits[ag.outfit].sole;
			const sc = ag.scale ?? 1;
			const tint = TINTS[(ag.tint ?? 0) % TINTS.length];
			if (!v.push(ag.x, ag.y + sole * sc, ag.z, ag.yaw, clip, ag.phase ?? 0, sc, tint)) continue;
			if (ag.umbrella && this.farUmb[ag.umbrella]) {
				const u = this.farUmb[ag.umbrella];
				if (v.handMatrix(clip, ag.phase ?? 0, _m2)) {
					_q.setFromAxisAngle(_up, ag.yaw);
					_s.setScalar(sc);
					_p.set(ag.x, ag.y + sole * sc, ag.z);
					_m.compose(_p, _q, _s).multiply(_m2);
					for (const im of u.parts) im.setMatrixAt(u.count, _m);
					u.count++;
				}
			}
		}
		for (const v of Object.values(this.vats)) v.end();
		for (const u of Object.values(this.farUmb)) for (const im of u.parts) {
			im.count = u.count;
			im.instanceMatrix.needsUpdate = true;
		}
	},
	makeChar(sex, outfit) {
		const ch = this.lib.createCharacter({
			sex,
			outfit,
			seed: 1
		});
		ch.key = sex + ":" + outfit;
		this.skinnedCount++;
		return ch;
	},
	acquire(ag) {
		const key = ag.sex + ":" + ag.outfit;
		let arr = this.pool.get(key);
		let ch = arr && arr.pop();
		if (!ch) ch = this.makeChar(ag.sex, ag.outfit);
		ch.setTint(ag.tint, ag.hairTint);
		ch.setAccessory(ag.umbrella, ag.phone && (ag.clip === "phone_idle" || ag.clip === "phone_walk"));
		ch.current = null;
		ch.play(ag.clip, 0);
		ch.current.time = ag.phase * ch.current.getClip().duration;
		ch.object.scale.setScalar(ag.scale);
		ch.mixer.update(0);
		this.group.add(ch.object);
		ch.acc = 0;
		return ch;
	},
	release(ch) {
		if (ch.object.parent) ch.object.parent.remove(ch.object);
		let arr = this.pool.get(ch.key);
		if (!arr) this.pool.set(ch.key, arr = []);
		arr.push(ch);
	},
	update(dt, t, ctx) {
		if (this.test) {
			for (const ch of this.test) ch.mixer.update(dt);
			return;
		}
		if (this.testVat) {
			for (const a of this.testVat) a.y = ctx.api.ground?.heightAt?.(a.x, a.z) ?? 0;
			this.drawFar(this.testVat);
			return;
		}
		if (!this.pop) return;
		const w = ctx.weather || {};
		CROWD_U.wetness.value = w.wetness ?? 1;
		CROWD_U.rain.value = w.rain ?? 1;
		this.frame++;
		const cam = ctx.camera;
		this.pop.update(dt, this.clipInfoFn);
		const heightAt = ctx.api.ground?.heightAt;
		cam.getWorldDirection(_f);
		const cx = cam.position.x, cz = cam.position.z;
		const near = [];
		const far = [];
		for (const ag of this.pop.agents) {
			const dx = ag.x - cx, dz = ag.z - cz;
			const d2 = dx * dx + dz * dz;
			ag.dist = Math.sqrt(d2);
			if (ag.dist > FAR_R) {
				ag.vis = false;
				continue;
			}
			const fd = (dx * _f.x + dz * _f.z) / Math.max(.001, ag.dist * Math.hypot(_f.x, _f.z));
			if (ag.dist > 4 && fd < -.25) {
				ag.vis = false;
				continue;
			}
			ag.vis = true;
			ag.y = heightAt ? heightAt(ag.x, ag.z) : 0;
			const hyst = ag.char ? 4 : 0;
			if (ag.dist < NEAR_R + hyst) near.push(ag);
			else far.push(ag);
		}
		near.sort((a, b) => a.dist - b.dist);
		const chosen = new Set(near.slice(0, MAX_SKINNED));
		for (let i = MAX_SKINNED; i < near.length; i++) far.push(near[i]);
		for (const ag of this.pop.agents) if (ag.char && !chosen.has(ag)) {
			this.release(ag.char);
			ag.char = null;
		}
		let k = 0;
		for (const ag of chosen) {
			if (!ag.char) ag.char = this.acquire(ag);
			const ch = ag.char;
			ch.object.position.set(ag.x, ag.y + ch.sole * ag.scale, ag.z);
			ch.object.rotation.y = ag.yaw;
			if (ch.current?.getClip().name !== ag.clip) ch.play(ag.clip, .4);
			const every = ag.dist < 14 ? 1 : ag.dist < 24 ? 2 : 3;
			ch.acc += dt;
			if ((this.frame + ag.id) % every === 0) {
				ch.mixer.timeScale = ag.kind === "walk" ? ag.timeScale || 1 : 1;
				ch.mixer.update(ch.acc);
				ch.acc = 0;
				const cur = ch.current;
				if (cur && cur.getEffectiveWeight() > .99) cur.time = ag.phase * cur.getClip().duration;
			}
			k++;
		}
		this.drawFar(far);
		this.stats = {
			skinned: chosen.size,
			far: far.length
		};
		if (ctx.isShot && this.frame === 60) console.log(`[crowd] skinned ${chosen.size}, far ${far.length}, total ${this.pop.agents.length}`);
	}
};
var TINTS = [
	[
		1,
		1,
		1
	],
	[
		.8,
		.82,
		.9
	],
	[
		.7,
		.68,
		.66
	],
	[
		.9,
		.85,
		.8
	],
	[
		.6,
		.62,
		.7
	],
	[
		1,
		.95,
		.95
	]
];
//#endregion
export { crowd_default as default };
