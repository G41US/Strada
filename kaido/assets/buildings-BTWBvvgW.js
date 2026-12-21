const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./wet-Cv_lg_VN.js","./wet-oVgOMK9T.js","./three.tsl-Dun_zG8i.js","./three.core-BxItva8t.js"])))=>i.map(i=>d[i]);
import { Cn as MeshStandardNodeMaterial, E as cos, Gt as sin, I as float, Jt as step, Kt as smoothstep, L as floor, N as dot, Ot as positionGeometry, R as fract, S as clamp, X as length, Zt as texture, _t as normalView, at as min, b as cameraPosition, dn as vec4, en as time, gt as normalMap, h as attribute, jt as positionWorld, ln as vec2, m as atan, ot as mix, rt as max, sn as uv, st as mod, u as abs, un as vec3, xt as normalize, z as fwidth } from "./three.tsl-Dun_zG8i.js";
import { n as fit, r as texPath } from "./mobile-BZYqmOby.js";
import { $r as RGBAFormat, A as BufferAttribute, Hn as LinearMipmapLinearFilter, L as CanvasTexture, La as TorusGeometry, Lt as Float32BufferAttribute, Nr as PointLight, O as BoxGeometry, Qi as SRGBColorSpace, Qt as IcosahedronGeometry, Rn as LinearFilter, U as Color, Wi as RepeatWrapping, Wr as Quaternion, ar as Mesh, ct as CylinderGeometry, ft as DataTexture, ir as Matrix4, j as BufferGeometry, jt as Euler, no as Vector3, pa as SphereGeometry, qt as Group, rr as Matrix3, sn as InstancedMesh } from "./three.core-BxItva8t.js";
import { t as __vitePreload } from "./preload-helper-pLTTlFDv.js";
//#region src/systems/buildings/rng.js
function mulberry32(seed) {
	let a = seed >>> 0;
	const f = () => {
		a = a + 1831565813 >>> 0;
		let t = a;
		t = Math.imul(t ^ t >>> 15, t | 1);
		t ^= t + Math.imul(t ^ t >>> 7, t | 61);
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
	f.range = (a0, b0) => a0 + (b0 - a0) * f();
	f.int = (a0, b0) => Math.floor(a0 + (b0 - a0 + 1) * f());
	f.pick = (arr) => arr[Math.floor(f() * arr.length) % arr.length];
	f.chance = (p) => f() < p;
	f.weighted = (pairs) => {
		let s = 0;
		for (const p of pairs) s += p[1];
		let r = f() * s;
		for (const p of pairs) {
			r -= p[1];
			if (r <= 0) return p[0];
		}
		return pairs[pairs.length - 1][0];
	};
	return f;
}
//#endregion
//#region src/systems/buildings/plan.js
var EPS = .05;
var STYLES = {
	tile: {
		layer: 0,
		texScale: .9,
		kind: 0,
		bay: [2.4, 3.4],
		ww: [.5, .72],
		wh: [.48, .6],
		balcony: .5,
		ac: .7,
		frame: "alu"
	},
	whitetile: {
		layer: 6,
		texScale: 1.2,
		kind: 0,
		bay: [2.6, 3.6],
		ww: [.55, .8],
		wh: [.5, .62],
		balcony: .75,
		ac: .8,
		frame: "alu"
	},
	concrete: {
		layer: 1,
		texScale: 4,
		kind: 0,
		bay: [2.8, 4.2],
		ww: [.45, .7],
		wh: [.45, .58],
		balcony: .3,
		ac: .6,
		frame: "dark"
	},
	ribbon: {
		layer: 1,
		texScale: 4,
		kind: 1,
		bay: [1.6, 2.4],
		ww: [1, 1],
		wh: [.5, .62],
		balcony: 0,
		ac: .3,
		frame: "dark"
	},
	render: {
		layer: 3,
		texScale: 3,
		kind: 0,
		bay: [2.2, 3.2],
		ww: [.4, .6],
		wh: [.42, .55],
		balcony: .25,
		ac: .9,
		frame: "alu"
	},
	corrugated: {
		layer: 2,
		texScale: 2.5,
		kind: 0,
		bay: [2.4, 3.4],
		ww: [.35, .55],
		wh: [.4, .5],
		balcony: 0,
		ac: .8,
		frame: "rust"
	},
	metal: {
		layer: 4,
		texScale: 3.6,
		kind: 1,
		bay: [1.8, 2.6],
		ww: [1, 1],
		wh: [.55, .7],
		balcony: 0,
		ac: .2,
		frame: "dark"
	},
	brick: {
		layer: 5,
		texScale: 1.6,
		kind: 0,
		bay: [2.4, 3.2],
		ww: [.45, .62],
		wh: [.48, .58],
		balcony: .35,
		ac: .7,
		frame: "dark"
	},
	glass: {
		layer: 4,
		texScale: 3.6,
		kind: 2,
		bay: [1.5, 1.8],
		ww: [1, 1],
		wh: [1, 1],
		balcony: 0,
		ac: 0,
		frame: "dark"
	}
};
var FRONT_STYLES = [
	["tile", 3],
	["whitetile", 2.5],
	["concrete", 2],
	["render", 2.5],
	["brick", 1.5],
	["metal", 1.2],
	["ribbon", 1.2],
	["corrugated", .8],
	["glass", .5]
];
var TOWER_STYLES = [
	["glass", 3],
	["metal", 2],
	["ribbon", 2],
	["concrete", 1.5],
	["whitetile", 1.5],
	["tile", 1]
];
function buildPlan(L) {
	const rng = mulberry32(49534);
	const lots = [];
	const av = L.avenue;
	const front = L.blocks.frontageOffset;
	const crossHalf = L.crossStreets.roadHalfWidth + L.crossStreets.sidewalkWidth;
	const alley = L.alley;
	const alleyHalf = alley.width / 2;
	const railHalf = L.elevatedRail.width / 2 + 1.5;
	const expHalf = L.expressway.width / 2 + 2;
	const riverBankW = L.promenade.xMin - 4;
	const riverBankE = L.river.xCenter + L.river.halfWidth + 6;
	const ov = L.overlook.position;
	const ovLook = L.overlook.lookAt;
	const ovDir = norm2([ovLook[0] - ov[0], ovLook[2] - ov[2]]);
	function heightCap(x0, x1, z0, z1) {
		const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
		let cap = 999;
		const dx = cx - ov[0], dz = cz - ov[2];
		const d = Math.hypot(dx, dz);
		if (d > 8 && d < 260) {
			const c = (dx * ovDir[0] + dz * ovDir[1]) / d;
			const side = dx * -ovDir[1] + dz * ovDir[0];
			if (c > Math.cos(.62) && !(side < -0 && c < Math.cos(.42))) cap = Math.min(cap, 12 + d * .035);
		}
		if (cz > 45) cap = Math.min(cap, 14 + Math.max(0, cz - 45) * .12);
		if (cz > -70 && cz < 45 && cx < -6 && cx > -140) cap = Math.min(cap, 30);
		const nearZ = (zc, half) => z0 < zc + half && z1 > zc - half;
		if (nearZ(L.elevatedRail.z, railHalf + 2)) cap = Math.min(cap, L.elevatedRail.height - 3);
		if (nearZ(L.expressway.z, expHalf + 2)) cap = Math.min(cap, L.expressway.height - 4);
		return cap;
	}
	function pickStyle(table, w, floors) {
		let s = rng.weighted(table);
		if (s === "corrugated" && floors > 5) s = "render";
		if (s === "glass" && (w < 9 || floors < 6)) s = "metal";
		return s;
	}
	let nextId = 0;
	function addLot(r, opts) {
		const w = Math.min(r.x1 - r.x0, r.z1 - r.z0);
		if (w < 3.5) return null;
		const floorH = opts.floorH ?? rng.range(3, 3.45);
		let floors = opts.floors;
		const groundH = opts.groundH ?? rng.range(3.9, 4.6);
		let h = groundH + (floors - 1) * floorH;
		const cap = heightCap(r.x0, r.x1, r.z0, r.z1);
		if (h > cap) {
			floors = Math.max(1, Math.floor((cap - groundH) / floorH) + 1);
			h = groundH + (floors - 1) * floorH;
		}
		const style = opts.style || pickStyle(opts.tower ? TOWER_STYLES : FRONT_STYLES, w, floors);
		const lot = {
			id: nextId++,
			x0: r.x0,
			x1: r.x1,
			z0: r.z0,
			z1: r.z1,
			baseY: opts.baseY || 0,
			floors,
			floorH,
			groundH,
			h,
			style,
			detail: opts.detail || "lo",
			fronts: [],
			tower: !!opts.tower,
			seed: rng(),
			setback: null,
			roofKind: rng()
		};
		if (floors >= 9 && rng.chance(opts.tower ? .55 : .35)) lot.setback = {
			atFloor: Math.floor(floors * rng.range(.45, .75)),
			inset: rng.range(1.5, 3.5)
		};
		lots.push(lot);
		return lot;
	}
	function carveBlock(rect, streetsIn, cfg = {}) {
		const seenSides = /* @__PURE__ */ new Set();
		const streets = streetsIn.filter((s) => seenSides.has(s.side) ? false : (seenSides.add(s.side), true));
		let rem = { ...rect };
		const made = [];
		for (const st of streets) {
			const len = st.side === "nx" || st.side === "px" ? rem.z1 - rem.z0 : rem.x1 - rem.x0;
			const maxD = st.side === "nx" || st.side === "px" ? rem.x1 - rem.x0 : rem.z1 - rem.z0;
			if (len < 4 || maxD < 4) continue;
			let d = Math.min(rng.range(st.depth[0], st.depth[1]), maxD);
			if (maxD - d < 8) d = maxD;
			let t = 0;
			const widths = [];
			while (t < len - .01) {
				let w = rng.range(st.width[0], st.width[1]);
				if (len - t - w < st.width[0]) w = len - t;
				widths.push(w);
				t += w;
			}
			t = 0;
			for (const w of widths) {
				let r;
				const dj = d >= maxD ? d : Math.max(4, Math.min(maxD, d + rng.range(-2.5, 2.5)));
				if (st.side === "nx") r = {
					x0: rem.x0,
					x1: rem.x0 + dj,
					z0: rem.z0 + t,
					z1: rem.z0 + t + w
				};
				else if (st.side === "px") r = {
					x0: rem.x1 - dj,
					x1: rem.x1,
					z0: rem.z0 + t,
					z1: rem.z0 + t + w
				};
				else if (st.side === "nz") r = {
					x0: rem.x0 + t,
					x1: rem.x0 + t + w,
					z0: rem.z0,
					z1: rem.z0 + dj
				};
				else r = {
					x0: rem.x0 + t,
					x1: rem.x0 + t + w,
					z0: rem.z1 - dj,
					z1: rem.z1
				};
				t += w;
				const lot = addLot(r, {
					floors: rng.int(st.floors[0], st.floors[1]),
					detail: st.detail,
					baseY: st.baseY,
					groundH: st.groundH,
					style: st.style
				});
				if (lot) made.push(lot);
			}
			const used = d >= maxD ? d : d + 2.5;
			if (st.side === "nx") rem.x0 += used;
			else if (st.side === "px") rem.x1 -= used;
			else if (st.side === "nz") rem.z0 += used;
			else rem.z1 -= used;
			if (rem.x1 - rem.x0 < 4 || rem.z1 - rem.z0 < 4) {
				rem = null;
				break;
			}
		}
		if (rem && cfg.interior !== false) bsp(rem, cfg.towerSize || [12, 26], (r) => {
			const lot = addLot(r, {
				floors: rng.int(...cfg.towerFloors || [8, 20]),
				detail: cfg.towerDetail || "lo",
				tower: true
			});
			if (lot) made.push(lot);
		});
		for (const lot of made) {
			for (const st of streets) if (st.side === "nx" ? Math.abs(lot.x0 - rect.x0) < EPS : st.side === "px" ? Math.abs(lot.x1 - rect.x1) < EPS : st.side === "nz" ? Math.abs(lot.z0 - rect.z0) < EPS : Math.abs(lot.z1 - rect.z1) < EPS) lot.fronts.push({
				side: st.side,
				district: st.district,
				shop: !!st.shop,
				lane: !!st.lane,
				baseY: st.baseY || 0
			});
			if (lot.fronts.length && lot.tower) lot.tower = false;
		}
		return made;
	}
	function bsp(r, size, cb) {
		const w = r.x1 - r.x0, d = r.z1 - r.z0;
		if (w < 4 || d < 4) return;
		if (w <= size[1] && d <= size[1] && (rng() < .4 || w < size[0] * 2 && d < size[0] * 2)) {
			cb(r);
			return;
		}
		if (w >= d) {
			if (w < size[0] * 2) {
				cb(r);
				return;
			}
			const s = r.x0 + w * rng.range(.35, .65);
			bsp({
				...r,
				x1: s
			}, size, cb);
			bsp({
				...r,
				x0: s
			}, size, cb);
		} else {
			if (d < size[0] * 2) {
				cb(r);
				return;
			}
			const s = r.z0 + d * rng.range(.35, .65);
			bsp({
				...r,
				z1: s
			}, size, cb);
			bsp({
				...r,
				z0: s
			}, size, cb);
		}
	}
	const zCuts = [];
	for (const z of L.crossStreets.zs) zCuts.push([
		z - crossHalf,
		z + crossHalf,
		"cross"
	]);
	zCuts.push([
		L.elevatedRail.z - railHalf,
		L.elevatedRail.z + railHalf,
		"rail"
	]);
	zCuts.push([
		L.expressway.z - expHalf,
		L.expressway.z + expHalf,
		"exp"
	]);
	function segments(zA, zB, extraCuts = []) {
		const cuts = [...zCuts, ...extraCuts].sort((a, b) => b[1] - a[1]);
		const segs = [];
		let cur = zA, curKind = "end";
		for (const c of cuts) {
			if (c[1] > cur || c[0] < zB) continue;
			if (cur - c[1] > 4) segs.push({
				z0: c[1],
				z1: cur,
				nKind: c[2],
				sKind: curKind
			});
			cur = c[0];
			curKind = c[2];
		}
		if (cur - zB > 4) segs.push({
			z0: zB,
			z1: cur,
			nKind: "end",
			sKind: curKind
		});
		return segs;
	}
	const isStreet = (k) => k === "cross" || k === "alleyS" || k === "alleyN" || k === "lane" || k === "end";
	const kindDistrict = (k) => k === "alleyS" || k === "alleyN" ? "alley" : "cross", backLaneX = 38;
	for (const sideSign of [1, -1]) {
		const extra = sideSign < 0 ? [[
			alley.z - alleyHalf,
			alley.z + alleyHalf,
			"alley"
		]] : [];
		for (const seg of segments(av.zStart, av.zEnd, extra)) {
			const rect = {
				x0: sideSign > 0 ? front : -38,
				x1: sideSign > 0 ? backLaneX : -front,
				z0: seg.z0,
				z1: seg.z1
			};
			const isAlleySeg = sideSign < 0 && (seg.nKind === "alley" || seg.sKind === "alley");
			const streets = [];
			const avSide = sideSign > 0 ? "nx" : "px";
			streets.push({
				side: avSide,
				district: "avenue",
				shop: true,
				depth: [11, 16],
				width: [6, 13],
				floors: [4, 13],
				detail: "hi"
			});
			const kN = seg.nKind === "alley" ? "alleyS" : seg.nKind;
			const kS = seg.sKind === "alley" ? "alleyN" : seg.sKind;
			if (isStreet(kN) && kN !== "end") streets.push({
				side: "nz",
				district: kindDistrict(kN),
				shop: true,
				depth: [8, 14],
				width: isAlleySeg ? [4, 7] : [6, 12],
				floors: isAlleySeg ? [2, 6] : [3, 10],
				detail: "hi"
			});
			if (isStreet(kS) && kS !== "end") streets.push({
				side: "pz",
				district: kindDistrict(kS),
				shop: true,
				depth: [8, 14],
				width: isAlleySeg ? [4, 7] : [6, 12],
				floors: isAlleySeg ? [2, 6] : [3, 10],
				detail: "hi"
			});
			if (seg.nKind === "rail" || seg.nKind === "exp") streets.push({
				side: "nz",
				district: "cross",
				shop: false,
				lane: true,
				depth: [8, 12],
				width: [6, 12],
				floors: [2, 4],
				detail: "mid"
			});
			if (seg.sKind === "rail" || seg.sKind === "exp") streets.push({
				side: "pz",
				district: "cross",
				shop: false,
				lane: true,
				depth: [8, 12],
				width: [6, 12],
				floors: [2, 4],
				detail: "mid"
			});
			streets.push({
				side: sideSign > 0 ? "px" : "nx",
				district: "cross",
				shop: false,
				lane: true,
				depth: [6, 9],
				width: [7, 14],
				floors: [3, 8],
				detail: "mid"
			});
			carveBlock(rect, streets, {
				towerFloors: [10, 22],
				towerDetail: "mid",
				towerSize: [12, 22]
			});
		}
	}
	-alley.xEnd > 0 ? alley.xEnd : alley.xEnd;
	const alleyEndX = alley.xEnd - 7;
	{
		const zs = alley.z + alleyHalf, zn = alley.z - alleyHalf;
		const south = {
			x0: alley.xEnd,
			x1: -43,
			z0: zs,
			z1: L.crossStreets.zs[0] - crossHalf
		};
		const north = {
			x0: alley.xEnd,
			x1: -43,
			z0: L.elevatedRail.z + railHalf,
			z1: zn
		};
		const st = (side, baseY) => ({
			side,
			district: "alley",
			shop: true,
			depth: [7, 11],
			width: [3.6, 6.5],
			floors: [2, 5],
			detail: "hi"
		});
		carveBlock(south, [
			st("nz"),
			{
				side: "pz",
				district: "cross",
				shop: true,
				depth: [8, 12],
				width: [6, 11],
				floors: [3, 9],
				detail: "hi"
			},
			{
				side: "px",
				district: "cross",
				shop: false,
				lane: true,
				depth: [6, 9],
				width: [6, 11],
				floors: [3, 6],
				detail: "mid"
			}
		], {
			towerFloors: [6, 14],
			towerDetail: "mid",
			towerSize: [10, 18]
		});
		carveBlock(north, [
			st("pz"),
			{
				side: "nz",
				district: "cross",
				shop: false,
				lane: true,
				depth: [8, 10],
				width: [6, 11],
				floors: [2, 4],
				detail: "mid"
			},
			{
				side: "px",
				district: "cross",
				shop: false,
				lane: true,
				depth: [6, 9],
				width: [6, 11],
				floors: [3, 6],
				detail: "mid"
			}
		], {
			towerFloors: [6, 14],
			towerDetail: "mid",
			towerSize: [10, 18]
		});
		const endLot = addLot({
			x0: alleyEndX,
			x1: alley.xEnd,
			z0: north.z1 - 8,
			z1: south.z0 + 8
		}, {
			floors: 6,
			detail: "hi",
			style: "render",
			groundH: 4.2
		});
		if (endLot) endLot.fronts.push({
			side: "px",
			district: "alley",
			shop: true,
			baseY: alley.stairs.rise
		});
	}
	for (const lot of lots) for (const f of lot.fronts) {
		if (f.district !== "alley") continue;
		const cx = (lot.x0 + lot.x1) / 2;
		const s = alley.stairs;
		if (cx < s.xEnd) f.baseY = s.rise;
		else if (cx < s.xStart) f.baseY = -1;
	}
	function fillRegion(R, laneXs, laneZs, laneW, cfgFn) {
		const xs = [
			R.x0,
			...laneXs.flatMap((x) => [x - laneW / 2, x + laneW / 2]),
			R.x1
		].sort((a, b) => a - b);
		const zsAll = [
			R.z0,
			...laneZs.flatMap((z) => [z[0], z[1]]),
			R.z1
		].sort((a, b) => a - b);
		for (let i = 0; i < xs.length - 1; i += 2) for (let j = 0; j < zsAll.length - 1; j += 2) {
			const r = {
				x0: xs[i],
				x1: xs[i + 1],
				z0: zsAll[j],
				z1: zsAll[j + 1]
			};
			if (r.x1 - r.x0 < 6 || r.z1 - r.z0 < 6) continue;
			const c = cfgFn(r);
			if (c) carveBlock(r, c.streets, c.cfg);
		}
	}
	const crossZ = L.crossStreets.zs;
	const zGap = (zc, half) => [zc - half, zc + half];
	const nearCross = (z, side) => crossZ.some((cz) => Math.abs(side === "nz" ? z - (cz + crossHalf) : cz - crossHalf - z) < .5);
	function backCfg(r, detailNear, distFn) {
		const dist = distFn(r);
		const detail = dist < detailNear ? "mid" : "lo";
		const streets = [];
		const crossShop = dist < 90;
		const wN = nearCross(r.z0, "nz"), wS = nearCross(r.z1, "pz");
		if (wN) streets.push({
			side: "nz",
			district: "cross",
			shop: crossShop,
			depth: [9, 14],
			width: [6, 13],
			floors: [3, 10],
			detail: crossShop ? "hi" : detail
		});
		if (wS) streets.push({
			side: "pz",
			district: "cross",
			shop: crossShop,
			depth: [9, 14],
			width: [6, 13],
			floors: [3, 10],
			detail: crossShop ? "hi" : detail
		});
		if (!wN) streets.push({
			side: "nz",
			district: "cross",
			shop: false,
			lane: true,
			depth: [8, 13],
			width: [6, 13],
			floors: [2, 8],
			detail
		});
		if (!wS) streets.push({
			side: "pz",
			district: "cross",
			shop: false,
			lane: true,
			depth: [8, 13],
			width: [6, 13],
			floors: [2, 8],
			detail
		});
		streets.push({
			side: "nx",
			district: "cross",
			shop: false,
			lane: true,
			depth: [8, 13],
			width: [6, 13],
			floors: [2, 9],
			detail
		});
		streets.push({
			side: "px",
			district: "cross",
			shop: false,
			lane: true,
			depth: [8, 13],
			width: [6, 13],
			floors: [2, 9],
			detail
		});
		return {
			streets,
			cfg: {
				towerFloors: dist < 120 ? [6, 18] : [8, 26],
				towerDetail: detail,
				towerSize: [12, 24]
			}
		};
	}
	const backZCuts = [
		...crossZ.map((z) => zGap(z, crossHalf)),
		zGap(L.elevatedRail.z, railHalf),
		zGap(L.expressway.z, expHalf),
		zGap(L.bridges[0].z, 6),
		zGap(-5, 3),
		zGap(-110, 3),
		zGap(-215, 3),
		zGap(-355, 3),
		zGap(-395, 3),
		zGap(25, 3)
	];
	{
		const R = {
			x0: 43,
			x1: riverBankW,
			z0: av.zEnd,
			z1: av.zStart
		};
		fillRegion(R, [84], backZCuts.filter((g) => g[0] > R.z0 && g[1] < R.z1), 6, (r) => {
			const c = backCfg(r, 160, (q) => Math.abs((q.x0 + q.x1) / 2));
			if (Math.abs(r.x1 - riverBankW) < EPS) c.streets.unshift({
				side: "px",
				district: "river",
				shop: false,
				depth: [9, 14],
				width: [7, 14],
				floors: [4, 12],
				detail: "mid"
			});
			return c;
		});
	}
	{
		const R = {
			x0: -200,
			x1: -43,
			z0: av.zEnd,
			z1: av.zStart
		};
		fillRegion(R, [-96, -150], backZCuts.filter((g) => g[0] > R.z0 && g[1] < R.z1), 6, (r) => {
			const cz = (r.z0 + r.z1) / 2, cx = (r.x0 + r.x1) / 2;
			if (cz > L.elevatedRail.z && cz < crossZ[0] && cx > alleyEndX - 1) return null;
			return backCfg(r, 140, (q) => Math.abs((q.x0 + q.x1) / 2));
		});
	}
	fillRegion({
		x0: -200,
		x1: riverBankW,
		z0: av.zStart + 6,
		z1: 170
	}, [
		-96,
		-40,
		40,
		84
	], [zGap(110, 3)], 6, (r) => backCfg(r, 0, () => 999));
	fillRegion({
		x0: -200,
		x1: riverBankW,
		z0: -560,
		z1: av.zEnd - 6
	}, [
		-96,
		-40,
		0,
		40,
		84
	], [zGap(-470, 3)], 6, (r) => backCfg(r, 0, () => 999));
	fillRegion({
		x0: riverBankE,
		x1: 400,
		z0: -700,
		z1: 170
	}, [270, 330], [
		zGap(-480, 4),
		zGap(-330, 4),
		zGap(-200, 4),
		zGap(-60, 4),
		zGap(60, 4)
	], 8, (r) => {
		const c = backCfg(r, 0, () => 999);
		c.cfg.towerFloors = [10, 34];
		if (Math.abs(r.x0 - riverBankE) < EPS) c.streets.unshift({
			side: "nx",
			district: "river",
			shop: false,
			depth: [10, 16],
			width: [8, 16],
			floors: [5, 16],
			detail: "lo"
		});
		return c;
	});
	const ovFoot = {
		x0: ov[0] - 8,
		x1: ov[0] + 9,
		z0: ov[2] + crossHalf + 0,
		z1: ov[2] + crossHalf + 22
	};
	for (let i = lots.length - 1; i >= 0; i--) {
		const l = lots[i];
		if (l.x0 < ovFoot.x1 && l.x1 > ovFoot.x0 && l.z0 < ovFoot.z1 && l.z1 > ovFoot.z0) lots.splice(i, 1);
	}
	const deckY = ov[1] - 1.6;
	const ovLot = addLot(ovFoot, {
		floors: 7,
		floorH: (deckY - 4.4) / 6,
		groundH: 4.4,
		style: "tile",
		detail: "hi"
	});
	ovLot.fronts.push({
		side: "nz",
		district: "cross",
		shop: true
	});
	ovLot.overlook = { deckY };
	ovLot.setback = null;
	const G = 32, grid = /* @__PURE__ */ new Map();
	const key = (i, j) => i * 100003 + j;
	for (const l of lots) for (let i = Math.floor(l.x0 / G); i <= Math.floor(l.x1 / G); i++) for (let j = Math.floor(l.z0 / G); j <= Math.floor(l.z1 / G); j++) {
		const k = key(i, j);
		if (!grid.has(k)) grid.set(k, []);
		grid.get(k).push(l);
	}
	for (const l of lots) {
		l.cover = {};
		const near = /* @__PURE__ */ new Set();
		for (let i = Math.floor((l.x0 - 1) / G); i <= Math.floor((l.x1 + 1) / G); i++) for (let j = Math.floor((l.z0 - 1) / G); j <= Math.floor((l.z1 + 1) / G); j++) for (const o of grid.get(key(i, j)) || []) if (o !== l) near.add(o);
		for (const side of [
			"nx",
			"px",
			"nz",
			"pz"
		]) {
			let cov = 0;
			const len = side === "nx" || side === "px" ? l.z1 - l.z0 : l.x1 - l.x0;
			for (const o of near) {
				let touch, a0, a1;
				if (side === "nx") {
					touch = Math.abs(o.x1 - l.x0) < 1;
					a0 = Math.max(o.z0, l.z0);
					a1 = Math.min(o.z1, l.z1);
				} else if (side === "px") {
					touch = Math.abs(o.x0 - l.x1) < 1;
					a0 = Math.max(o.z0, l.z0);
					a1 = Math.min(o.z1, l.z1);
				} else if (side === "nz") {
					touch = Math.abs(o.z1 - l.z0) < 1;
					a0 = Math.max(o.x0, l.x0);
					a1 = Math.min(o.x1, l.x1);
				} else {
					touch = Math.abs(o.z0 - l.z1) < 1;
					a0 = Math.max(o.x0, l.x0);
					a1 = Math.min(o.x1, l.x1);
				}
				if (touch && a1 > a0 && o.h > l.h * .6) cov += a1 - a0;
			}
			l.cover[side] = Math.min(1, cov / Math.max(len, .1));
		}
	}
	return {
		lots,
		heightCap
	};
}
function norm2(v) {
	const l = Math.hypot(v[0], v[1]);
	return [v[0] / l, v[1] / l];
}
//#endregion
//#region src/systems/buildings/geom.js
var Bucket = class {
	constructor(attrDefs = {}) {
		this.attrDefs = attrDefs;
		this.pos = [];
		this.nrm = [];
		this.tan = [];
		this.uv = [];
		this.idx = [];
		this.attrs = {};
		for (const k in attrDefs) this.attrs[k] = [];
		this.count = 0;
	}
	_pushVert(p, n, t, uv, a) {
		this.pos.push(p[0], p[1], p[2]);
		this.nrm.push(n[0], n[1], n[2]);
		this.tan.push(t[0], t[1], t[2], 1);
		this.uv.push(uv[0], uv[1]);
		for (const k in this.attrDefs) {
			const v = a && a[k] || this.attrDefs[k];
			this.attrs[k].push(v[0], v[1], v[2], v[3]);
		}
		return this.count++;
	}
	quad(p0, p1, p2, p3, uv0, uv1, uv2, uv3, a, n = null, t = null) {
		if (!n) n = norm(cross([
			p1[0] - p0[0],
			p1[1] - p0[1],
			p1[2] - p0[2]
		], [
			p3[0] - p0[0],
			p3[1] - p0[1],
			p3[2] - p0[2]
		]));
		if (!t) t = norm([
			p1[0] - p0[0],
			p1[1] - p0[1],
			p1[2] - p0[2]
		]);
		const i0 = this._pushVert(p0, n, t, uv0, a);
		this._pushVert(p1, n, t, uv1, a);
		this._pushVert(p2, n, t, uv2, a);
		this._pushVert(p3, n, t, uv3, a);
		this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
	}
	vrect(origin, right, w, h, a, u0 = 0, v0 = null) {
		const vv = v0 === null ? origin[1] : v0;
		const p0 = origin;
		const p1 = [
			origin[0] + right[0] * w,
			origin[1],
			origin[2] + right[2] * w
		];
		const p2 = [
			p1[0],
			p1[1] + h,
			p1[2]
		];
		const p3 = [
			origin[0],
			origin[1] + h,
			origin[2]
		];
		this.quad(p0, p1, p2, p3, [u0, vv], [u0 + w, vv], [u0 + w, vv + h], [u0, vv + h], a);
	}
	box(cx, cy, cz, sx, sy, sz, a, rotY = 0, skip = null, uvScale = 1) {
		const hx = sx / 2, hy = sy / 2, hz = sz / 2;
		const c = Math.cos(rotY), s = Math.sin(rotY);
		const tr = (x, y, z) => [
			cx + x * c + z * s,
			cy + y,
			cz - x * s + z * c
		];
		const rd = (x, y, z) => [
			x * c + z * s,
			y,
			-x * s + z * c
		];
		const k = uvScale;
		const F = (name, pts, n, t, uvs) => {
			if (skip && skip.has(name)) return;
			this.quad(tr(...pts[0]), tr(...pts[1]), tr(...pts[2]), tr(...pts[3]), uvs[0], uvs[1], uvs[2], uvs[3], a, rd(...n), rd(...t));
		};
		const ox = cx + cz * .37, oy = cy, oz = cz + cx * .21;
		F("pz", [
			[
				-hx,
				-hy,
				hz
			],
			[
				hx,
				-hy,
				hz
			],
			[
				hx,
				hy,
				hz
			],
			[
				-hx,
				hy,
				hz
			]
		], [
			0,
			0,
			1
		], [
			1,
			0,
			0
		], [
			[(ox - hx) * k, (oy - hy) * k],
			[(ox + hx) * k, (oy - hy) * k],
			[(ox + hx) * k, (oy + hy) * k],
			[(ox - hx) * k, (oy + hy) * k]
		]);
		F("nz", [
			[
				hx,
				-hy,
				-hz
			],
			[
				-hx,
				-hy,
				-hz
			],
			[
				-hx,
				hy,
				-hz
			],
			[
				hx,
				hy,
				-hz
			]
		], [
			0,
			0,
			-1
		], [
			-1,
			0,
			0
		], [
			[(ox - hx) * k, (oy - hy) * k],
			[(ox + hx) * k, (oy - hy) * k],
			[(ox + hx) * k, (oy + hy) * k],
			[(ox - hx) * k, (oy + hy) * k]
		]);
		F("px", [
			[
				hx,
				-hy,
				hz
			],
			[
				hx,
				-hy,
				-hz
			],
			[
				hx,
				hy,
				-hz
			],
			[
				hx,
				hy,
				hz
			]
		], [
			1,
			0,
			0
		], [
			0,
			0,
			-1
		], [
			[(oz - hz) * k, (oy - hy) * k],
			[(oz + hz) * k, (oy - hy) * k],
			[(oz + hz) * k, (oy + hy) * k],
			[(oz - hz) * k, (oy + hy) * k]
		]);
		F("nx", [
			[
				-hx,
				-hy,
				-hz
			],
			[
				-hx,
				-hy,
				hz
			],
			[
				-hx,
				hy,
				hz
			],
			[
				-hx,
				hy,
				-hz
			]
		], [
			-1,
			0,
			0
		], [
			0,
			0,
			1
		], [
			[(oz - hz) * k, (oy - hy) * k],
			[(oz + hz) * k, (oy - hy) * k],
			[(oz + hz) * k, (oy + hy) * k],
			[(oz - hz) * k, (oy + hy) * k]
		]);
		F("py", [
			[
				-hx,
				hy,
				hz
			],
			[
				hx,
				hy,
				hz
			],
			[
				hx,
				hy,
				-hz
			],
			[
				-hx,
				hy,
				-hz
			]
		], [
			0,
			1,
			0
		], [
			1,
			0,
			0
		], [
			[(ox - hx) * k, (oz + hz) * k],
			[(ox + hx) * k, (oz + hz) * k],
			[(ox + hx) * k, (oz - hz) * k],
			[(ox - hx) * k, (oz - hz) * k]
		]);
		F("ny", [
			[
				-hx,
				-hy,
				-hz
			],
			[
				hx,
				-hy,
				-hz
			],
			[
				hx,
				-hy,
				hz
			],
			[
				-hx,
				-hy,
				hz
			]
		], [
			0,
			-1,
			0
		], [
			1,
			0,
			0
		], [
			[(ox - hx) * k, (oz - hz) * k],
			[(ox + hx) * k, (oz - hz) * k],
			[(ox + hx) * k, (oz + hz) * k],
			[(ox - hx) * k, (oz + hz) * k]
		]);
	}
	beam(p0, p1, th, a, th2 = null) {
		const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
		const len = Math.hypot(dx, dy, dz);
		if (len < 1e-4) return;
		const m = new Matrix4();
		const dir = new Vector3(dx / len, dy / len, dz / len);
		const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir);
		m.compose(new Vector3((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2), q, new Vector3(1, 1, 1));
		this.geometry(unitBox(), m, a, [
			th,
			len,
			th2 ?? th
		]);
	}
	cyl(p0, p1, r, a, seg = 6, r1 = null) {
		const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
		const len = Math.hypot(dx, dy, dz);
		if (len < 1e-4) return;
		const m = new Matrix4();
		const dir = new Vector3(dx / len, dy / len, dz / len);
		const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir);
		m.compose(new Vector3((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2), q, new Vector3(1, 1, 1));
		this.geometry(unitCyl(seg), m, a, [
			r,
			len,
			r
		]);
	}
	geometry(geo, matrix, a, scale = null) {
		const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv;
		const nm = new Matrix3().getNormalMatrix(matrix);
		const v = new Vector3(), n = new Vector3();
		const base = this.count;
		for (let i = 0; i < pos.count; i++) {
			v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
			if (scale) v.set(v.x * scale[0], v.y * scale[1], v.z * scale[2]);
			v.applyMatrix4(matrix);
			n.set(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
			if (scale) n.set(n.x / scale[0], n.y / scale[1], n.z / scale[2]);
			n.applyMatrix3(nm).normalize();
			const t = Math.abs(n.y) < .9 ? norm(cross([
				0,
				1,
				0
			], [
				n.x,
				n.y,
				n.z
			])) : [
				1,
				0,
				0
			];
			this._pushVert([
				v.x,
				v.y,
				v.z
			], [
				n.x,
				n.y,
				n.z
			], t, uv ? [uv.getX(i), uv.getY(i)] : [0, 0], a);
		}
		if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i));
		else for (let i = 0; i < pos.count; i++) this.idx.push(base + i);
	}
	build() {
		if (!this.count) return null;
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
		g.setAttribute("normal", new Float32BufferAttribute(this.nrm, 3));
		g.setAttribute("tangent", new Float32BufferAttribute(this.tan, 4));
		g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
		for (const k in this.attrDefs) g.setAttribute(k, new Float32BufferAttribute(this.attrs[k], 4));
		const IndexArr = this.count > 65535 ? Uint32Array : Uint16Array;
		g.setIndex(new BufferAttribute(new IndexArr(this.idx), 1));
		g.computeBoundingSphere();
		g.computeBoundingBox();
		return g;
	}
};
var _cyls = {};
function unitCyl(seg) {
	if (!_cyls[seg]) _cyls[seg] = new CylinderGeometry(1, 1, 1, seg, 1, false);
	return _cyls[seg];
}
var _unitBox = null;
function unitBox() {
	if (!_unitBox) _unitBox = new BoxGeometry(1, 1, 1);
	return _unitBox;
}
function cross(a, b) {
	return [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0]
	];
}
function norm(a) {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [
		a[0] / l,
		a[1] / l,
		a[2] / l
	];
}
var ChunkedBuckets = class {
	constructor(chunkSize = 96) {
		this.size = chunkSize;
		this.map = /* @__PURE__ */ new Map();
	}
	get(x, z, matKey, attrDefs) {
		const cx = Math.floor(x / this.size), cz = Math.floor(z / this.size);
		const key = `${cx},${cz}|${matKey}`;
		let b = this.map.get(key);
		if (!b) {
			b = new Bucket(attrDefs);
			b.matKey = matKey;
			b.chunk = [cx, cz];
			this.map.set(key, b);
		}
		return b;
	}
};
//#endregion
//#region src/systems/buildings/architecture.js
var FACADE_ATTRS = {
	aWin: [
		0,
		3.2,
		3,
		4
	],
	aWin2: [
		.5,
		.5,
		.3,
		5
	],
	aWin3: [
		100,
		1,
		4,
		0
	]
};
var DETAIL_ATTRS = {
	aCol: [
		1,
		1,
		1,
		0
	],
	aPbr: [
		.6,
		0,
		0,
		.5
	]
};
function sideFrame(v, side, y = 0) {
	switch (side) {
		case "nx": return {
			origin: [
				v.x0,
				y,
				v.z0
			],
			right: [
				0,
				0,
				1
			],
			normal: [
				-1,
				0,
				0
			],
			width: v.z1 - v.z0
		};
		case "px": return {
			origin: [
				v.x1,
				y,
				v.z1
			],
			right: [
				0,
				0,
				-1
			],
			normal: [
				1,
				0,
				0
			],
			width: v.z1 - v.z0
		};
		case "nz": return {
			origin: [
				v.x1,
				y,
				v.z0
			],
			right: [
				-1,
				0,
				0
			],
			normal: [
				0,
				0,
				-1
			],
			width: v.x1 - v.x0
		};
		default: return {
			origin: [
				v.x0,
				y,
				v.z1
			],
			right: [
				1,
				0,
				0
			],
			normal: [
				0,
				0,
				1
			],
			width: v.x1 - v.x0
		};
	}
}
var SIDES = [
	"nx",
	"px",
	"nz",
	"pz"
];
function trimAttr(layer, texScale = 3, tint = .5, seed = .5) {
	return {
		aWin: [
			seed,
			3,
			3,
			9999
		],
		aWin2: [
			.5,
			.5,
			0,
			5
		],
		aWin3: [
			9999,
			layer,
			texScale,
			tint
		]
	};
}
function buildLotArchitecture(lot, B, out) {
	const st = STYLES[lot.style];
	const rng = mulberry32(lot.id * 7919 + 13 >>> 0);
	const tint = rng();
	const litP = lot.detail === "hi" ? rng.range(.2, .4) : rng.range(.28, .5);
	const bayT = rng.range(st.bay[0], st.bay[1]);
	const wwF = rng.range(st.ww[0], st.ww[1]);
	const whF = rng.range(st.wh[0], st.wh[1]);
	const kindFront = st.kind;
	const seed = lot.seed;
	const layer = st.layer === 0 && rng.chance(.3) ? 6 : st.layer;
	const trimLayer = rng.chance(.6) ? 1 : layer;
	lot.wallLayer = layer;
	const roofLayer = rng.weighted([
		[7, 5],
		[1, 3],
		[lot.style === "corrugated" ? 2 : 3, 1]
	]);
	const roofTint = rng();
	const vols = [];
	const base = {
		x0: lot.x0,
		x1: lot.x1,
		z0: lot.z0,
		z1: lot.z1,
		y0: 0,
		y1: lot.h
	};
	if (lot.setback) {
		const yS = lot.groundH + (lot.setback.atFloor - 1) * lot.floorH;
		base.y1 = yS;
		vols.push(base);
		const ins = lot.setback.inset;
		const frontSides = new Set(lot.fronts.map((f) => f.side));
		const up = {
			x0: lot.x0,
			x1: lot.x1,
			z0: lot.z0,
			z1: lot.z1,
			y0: yS,
			y1: lot.h,
			isSetback: true
		};
		for (const s of SIDES) {
			if (!(frontSides.has(s) || lot.tower || rng.chance(.3))) continue;
			if (s === "nx") up.x0 += ins;
			else if (s === "px") up.x1 -= ins;
			else if (s === "nz") up.z0 += ins;
			else up.z1 -= ins;
		}
		if (up.x1 - up.x0 > 5 && up.z1 - up.z0 > 5) vols.push(up);
		else base.y1 = lot.h;
	} else vols.push(base);
	const ovFront = lot.detail === "hi" && !lot.overlook && lot.fronts.find((f) => !f.lane && f.baseY === 0);
	lot.overhang = 0;
	if (ovFront && rng.chance(.45) && vols[0].y1 > lot.groundH + 3) {
		const ov = ovFront.district === "alley" ? rng.range(.25, .5) : rng.range(.3, .65);
		const b0 = vols[0];
		const g = {
			...b0,
			y1: lot.groundH
		};
		const u = {
			...b0,
			y0: lot.groundH
		};
		if (ovFront.side === "nx") u.x0 -= ov;
		else if (ovFront.side === "px") u.x1 += ov;
		else if (ovFront.side === "nz") u.z0 -= ov;
		else u.z1 += ov;
		vols.splice(0, 1, g, u);
		lot.overhang = ov;
		lot.overhangSide = ovFront.side;
	}
	lot.volumes = vols;
	const cxL = (lot.x0 + lot.x1) / 2, czL = (lot.z0 + lot.z1) / 2;
	const fac = B.get(cxL, czL, "facade", FACADE_ATTRS);
	const frontMap = new Map(lot.fronts.map((f) => [f.side, f]));
	vols.forEach((v, vi) => {
		for (const s of SIDES) {
			const fr = sideFrame(v, s, v.y0);
			if (fr.width < .5) continue;
			const front = frontMap.get(s);
			let kind = !!front || lot.tower || !!v.isSetback || lot.cover && lot.cover[s] < .45 ? kindFront : 3;
			const n = Math.max(1, Math.round(fr.width / (kind === 3 ? bayT * 1.3 : bayT)));
			const bayW = fr.width / n;
			const startY = lot.groundH;
			let y0 = v.y0;
			if (vi === 0 && front && front.shop && lot.detail === "hi" && front.baseY >= 0) y0 = (front.baseY || 0) + lot.groundH;
			if (vi === 0 && front && front.baseY > 0 && !front.shop) y0 = 0;
			const a = {
				aWin: [
					seed + vi * .13 + SIDES.indexOf(s) * .031,
					lot.floorH,
					bayW,
					startY
				],
				aWin2: [
					wwF,
					whF,
					kind === 2 ? litP * 1.3 : litP,
					kind
				],
				aWin3: [
					v.y1 - .2,
					layer,
					st.texScale,
					tint
				]
			};
			lot.sides = lot.sides || {};
			lot.sides[`${vi}:${s}`] = {
				bayW,
				n,
				kind,
				startY,
				wwF,
				whF,
				y0,
				y1: v.y1,
				front: front || null,
				fr,
				vi
			};
			if (v.y1 - y0 > .1) fac.vrect([
				fr.origin[0],
				y0,
				fr.origin[2]
			], fr.right, fr.width, v.y1 - y0, a, 0, y0);
		}
		if (lot.overhang && vi === 0) {
			out.colliders.push({
				x: (v.x0 + v.x1) / 2,
				y: (v.y0 + v.y1) / 2,
				z: (v.z0 + v.z1) / 2,
				hx: (v.x1 - v.x0) / 2,
				hy: (v.y1 - v.y0) / 2,
				hz: (v.z1 - v.z0) / 2
			});
			return;
		}
		if (lot.overhang && vi === 1) {
			const g0 = vols[0], yy = v.y0 - .005;
			const sx0 = v.x0, sx1 = v.x1, sz0 = v.z0, sz1 = v.z1;
			const ta2 = trimAttr(trimLayer, 3, tint, seed);
			const s = lot.overhangSide;
			const r0 = s === "nx" ? [
				sx0,
				g0.x0,
				sz0,
				sz1
			] : s === "px" ? [
				g0.x1,
				sx1,
				sz0,
				sz1
			] : s === "nz" ? [
				sx0,
				sx1,
				sz0,
				g0.z0
			] : [
				sx0,
				sx1,
				g0.z1,
				sz1
			];
			fac.quad([
				r0[0],
				yy,
				r0[2]
			], [
				r0[1],
				yy,
				r0[2]
			], [
				r0[1],
				yy,
				r0[3]
			], [
				r0[0],
				yy,
				r0[3]
			], [r0[0], r0[2]], [r0[1], r0[2]], [r0[1], r0[3]], [r0[0], r0[3]], ta2, [
				0,
				-1,
				0
			], [
				1,
				0,
				0
			]);
		}
		const ra = {
			aWin: [
				seed,
				3,
				3,
				9999
			],
			aWin2: [
				.5,
				.5,
				0,
				4
			],
			aWin3: [
				9999,
				roofLayer,
				roofLayer === 7 ? 4.5 : 3.5,
				roofTint
			]
		};
		const y = v.y1;
		fac.quad([
			v.x0,
			y,
			v.z1
		], [
			v.x1,
			y,
			v.z1
		], [
			v.x1,
			y,
			v.z0
		], [
			v.x0,
			y,
			v.z0
		], [v.x0, -v.z1], [v.x1, -v.z1], [v.x1, -v.z0], [v.x0, -v.z0], ra, [
			0,
			1,
			0
		], [
			1,
			0,
			0
		]);
		if (!(lot.overlook && vi === vols.length - 1)) {
			const ph = rng.range(.7, 1.2), pt = .22;
			const ta = trimAttr(trimLayer, 3, tint, seed);
			fac.box((v.x0 + v.x1) / 2, y + ph / 2, v.z0 + pt / 2, v.x1 - v.x0, ph, pt, ta);
			fac.box((v.x0 + v.x1) / 2, y + ph / 2, v.z1 - pt / 2, v.x1 - v.x0, ph, pt, ta);
			fac.box(v.x0 + pt / 2, y + ph / 2, (v.z0 + v.z1) / 2, pt, ph, v.z1 - v.z0 - pt * 2, ta);
			fac.box(v.x1 - pt / 2, y + ph / 2, (v.z0 + v.z1) / 2, pt, ph, v.z1 - v.z0 - pt * 2, ta);
			for (const f of lot.fronts) {
				if (vi !== vols.length - 1 && !lot.setback) continue;
				const fr = sideFrame(v, f.side, 0);
				const cx = fr.origin[0] + fr.right[0] * fr.width / 2 + fr.normal[0] * .08;
				const cz = fr.origin[2] + fr.right[2] * fr.width / 2 + fr.normal[2] * .08;
				const along = Math.abs(fr.right[0]) > .5;
				fac.box(cx, y + ph + .04, cz, along ? fr.width + .2 : .45, .08, along ? .45 : fr.width + .2, ta);
			}
		}
		out.colliders.push({
			x: (v.x0 + v.x1) / 2,
			y: (v.y0 + v.y1) / 2,
			z: (v.z0 + v.z1) / 2,
			hx: (v.x1 - v.x0) / 2,
			hy: (v.y1 - v.y0) / 2,
			hz: (v.z1 - v.z0) / 2
		});
	});
	if (lot.h > 30 && !lot.overlook) {
		const v = vols[vols.length - 1];
		const det = B.get(cxL, czL, "detail", DETAIL_ATTRS);
		const w = v.x1 - v.x0, d = v.z1 - v.z0;
		if (rng.chance(.65) && w > 8 && d > 8) {
			const ix = w * rng.range(.18, .3), iz = d * rng.range(.18, .3), mh = rng.range(3.2, 5.5);
			const ta = trimAttr(trimLayer, 3, tint, seed);
			const mx0 = v.x0 + ix, mx1 = v.x1 - ix, mz0 = v.z0 + iz, mz1 = v.z1 - iz;
			fac.box((mx0 + mx1) / 2, v.y1 + mh / 2, (mz0 + mz1) / 2, mx1 - mx0, mh, mz1 - mz0, {
				aWin: [
					seed + .5,
					mh,
					4,
					v.y1
				],
				aWin2: [
					.3,
					.3,
					.1,
					3
				],
				aWin3: [
					v.y1 + mh - .3,
					trimLayer,
					3,
					tint
				]
			});
			fac.box((mx0 + mx1) / 2, v.y1 + mh + .1, (mz0 + mz1) / 2, mx1 - mx0 + .3, .2, mz1 - mz0 + .3, ta);
			out.colliders.push({
				x: (mx0 + mx1) / 2,
				y: v.y1 + mh / 2,
				z: (mz0 + mz1) / 2,
				hx: (mx1 - mx0) / 2,
				hy: mh / 2,
				hz: (mz1 - mz0) / 2
			});
		}
		if (rng.chance(.35)) {
			const a = {
				aCol: [...rng.pick([
					[
						.6,
						.85,
						1
					],
					[
						1,
						.3,
						.7
					],
					[
						.3,
						1,
						.9
					],
					[
						1,
						.8,
						.5
					]
				]), rng.range(1.5, 3)],
				aPbr: [
					.5,
					0,
					0,
					0
				]
			};
			const y = v.y1 - rng.range(.4, 1.2), t = .08;
			det.box((v.x0 + v.x1) / 2, y, v.z0 - .03, w, t, .06, a);
			det.box((v.x0 + v.x1) / 2, y, v.z1 + .03, w, t, .06, a);
			det.box(v.x0 - .03, y, (v.z0 + v.z1) / 2, .06, t, d, a);
			det.box(v.x1 + .03, y, (v.z0 + v.z1) / 2, .06, t, d, a);
		}
		if (lot.h > 45) for (const [x, z] of [
			[v.x0 + .3, v.z0 + .3],
			[v.x1 - .3, v.z1 - .3],
			[v.x0 + .3, v.z1 - .3],
			[v.x1 - .3, v.z0 + .3]
		]) det.box(x, v.y1 + 1.3, z, .15, .15, .15, {
			aCol: [
				1,
				.08,
				.04,
				6
			],
			aPbr: [
				.5,
				0,
				0,
				0
			]
		});
	}
	if (lot.detail === "hi" && kindFront === 0 && rng.chance(.6)) {
		const ta = trimAttr(trimLayer, 3, tint, seed);
		for (const f of lot.fronts) {
			const v = lot.overhang ? vols[1] : vols[0];
			const fr = sideFrame(v, f.side, 0);
			const along = Math.abs(fr.right[0]) > .5;
			for (let i = 1; i < lot.floors; i++) {
				const y = lot.groundH + (i - 1) * lot.floorH + (f.baseY > 0 ? 0 : 0);
				if (y > v.y1 - .5) break;
				const cx = fr.origin[0] + fr.right[0] * fr.width / 2 + fr.normal[0] * .06;
				const cz = fr.origin[2] + fr.right[2] * fr.width / 2 + fr.normal[2] * .06;
				fac.box(cx, y - .06, cz, along ? fr.width : .12, .14, along ? .12 : fr.width, ta);
			}
		}
	}
	if (lot.detail !== "lo" && rng.chance(.5)) {
		const ta = trimAttr(trimLayer, 3, tint, seed);
		for (const f of lot.fronts) {
			const v = lot.overhang ? vols[1] : vols[0];
			const fr = sideFrame(v, f.side, 0);
			const y0 = lot.groundH, h = v.y1 - y0;
			if (h < 2) continue;
			for (const t of [.18, fr.width - .18]) {
				const px = fr.origin[0] + fr.right[0] * t + fr.normal[0] * .1;
				const pz = fr.origin[2] + fr.right[2] * t + fr.normal[2] * .1;
				fac.box(px, y0 + h / 2, pz, .36, h, .36, ta);
			}
		}
	}
}
//#endregion
//#region src/systems/buildings/shops.js
var ATLAS_SIZE = 4096;
var SLOTS = {
	ramen: [
		0,
		0,
		2048,
		1024
	],
	konbini: [
		2048,
		0,
		2048,
		1024
	],
	izakaya: [
		0,
		1024,
		2048,
		1024
	],
	pachinko: [
		2048,
		1024,
		2048,
		1024
	],
	shelves: [
		0,
		2048,
		2048,
		1024
	],
	shutter: [
		2048,
		2048,
		1024,
		1024
	],
	vending: [
		3072,
		2048,
		512,
		1024
	],
	noren: [
		3584,
		2048,
		512,
		256
	],
	posters: [
		0,
		3072,
		1024,
		1024
	]
};
var ATLAS_SOURCES = {
	ramen: "shop_ramen",
	konbini: "shop_konbini",
	izakaya: "shop_izakaya",
	pachinko: "shop_pachinko",
	shelves: "shelves",
	shutter: "shutter",
	vending: "vending",
	noren: "noren",
	posters: "posters"
};
function slotUV(name, u, v, sub = null) {
	let [x, y, w, h] = SLOTS[name];
	if (sub) {
		x += sub[0] * w;
		y += sub[1] * h;
		w *= sub[2];
		h *= sub[3];
	}
	return [(x + u * w) / ATLAS_SIZE, 1 - (y + (1 - v) * h) / ATLAS_SIZE];
}
var WOOD = [
	.32,
	.19,
	.1
];
var WOOD_L = [
	.55,
	.37,
	.2
];
var DARK = [
	.05,
	.05,
	.055
];
var STEEL$1 = [
	.55,
	.56,
	.57
];
var SHOP_WEIGHTS = {
	avenue: [
		["ramen", 2],
		["konbini", 1.2],
		["izakaya", 1.6],
		["pachinko", .7],
		["shutter", .6],
		["bar", 1.1],
		["boutique", 1.4],
		["lobby", .7]
	],
	cross: [
		["ramen", 1.2],
		["konbini", .6],
		["izakaya", 1.5],
		["shutter", 2.2],
		["bar", 1.4],
		["boutique", .8],
		["lobby", 1.2]
	],
	alley: [
		["izakaya", 3],
		["bar", 2.5],
		["ramen", 1.4],
		["shutter", .7]
	]
};
var LIGHT = {
	ramen: [
		1,
		.7,
		.42
	],
	konbini: [
		.85,
		.93,
		1
	],
	izakaya: [
		1,
		.62,
		.32
	],
	pachinko: [
		1,
		.85,
		.7
	],
	bar: [
		1,
		.6,
		.65
	],
	boutique: [
		1,
		.92,
		.82
	],
	lobby: [
		.9,
		.95,
		1
	]
};
var ShopBuilder = class {
	constructor(B, out) {
		this.B = B;
		this.out = out;
	}
	frame(fr, baseY) {
		const o = fr.origin, r = fr.right, n = fr.normal;
		return (s, y, d) => [
			o[0] + r[0] * s - n[0] * d,
			baseY + y,
			o[2] + r[2] * s - n[2] * d
		];
	}
	build(lot, front, opts = {}) {
		const rng = mulberry32(lot.id * 104729 + front.side.charCodeAt(1) * 31 >>> 0);
		const v = lot.volumes[0];
		const fr = sideFrame(v, front.side, 0);
		const baseY = front.baseY > 0 ? front.baseY : 0;
		const W = fr.width;
		const H = lot.groundH;
		const lotDepth = front.side === "nx" || front.side === "px" ? v.x1 - v.x0 : v.z1 - v.z0;
		const P = this.frame(fr, baseY);
		const cx = fr.origin[0] + fr.right[0] * W / 2, cz = fr.origin[2] + fr.right[2] * W / 2;
		const det = this.B.get(cx, cz, "detail", DETAIL_ATTRS);
		const fac = this.B.get(cx, cz, "facade", FACADE_ATTRS);
		const glass = this.B.get(cx, cz, "glass", {});
		const type = opts.type || rng.weighted(SHOP_WEIGHTS[front.district] || SHOP_WEIGHTS.cross);
		const ctx = {
			rng,
			fr,
			P,
			W,
			H,
			det,
			fac,
			glass,
			lot,
			type,
			baseY,
			depth: Math.min(5.5, lotDepth - .6)
		};
		const ta = trimAttr(lot.wallLayer ?? 1, 3, .5, lot.seed);
		const pw = W > 7 ? .45 : .3;
		this.fbox(ctx, fac, pw / 2, H / 2, -.04, pw, H, .3, ta);
		this.fbox(ctx, fac, W - pw / 2, H / 2, -.04, pw, H, .3, ta);
		const fasH = rng.range(.75, 1);
		const ho = H - fasH;
		ctx.ho = ho;
		ctx.s0 = pw;
		ctx.s1 = W - pw;
		ctx.fasH = fasH;
		const fasCol = rng.pick([
			[
				.08,
				.08,
				.09
			],
			[
				.16,
				.05,
				.04
			],
			[
				.85,
				.85,
				.82
			],
			[
				.05,
				.07,
				.1
			],
			[
				.3,
				.3,
				.3
			]
		]);
		this.dbox(ctx, W / 2, ho + fasH / 2, -.12, W - .02, fasH, .26, fasCol, 0, .45, .3, .6);
		for (let s = .8; s < W - .5; s += rng.range(1.4, 2.2)) this.dbox(ctx, s, ho - .01, -.2, .1, .025, .1, [
			1,
			.8,
			.6
		], 1.6, .5, 0, 0);
		if (type === "shutter") this.shutter(ctx);
		else {
			this.interiorShell(ctx);
			this[type](ctx);
			const lc = LIGHT[type];
			const pos = P(W / 2, ho - .35, .6);
			this.out.lights.push({
				pos,
				color: lc,
				intensity: type === "pachinko" || type === "konbini" ? 9 : 6,
				distance: 9
			});
		}
		if (rng.chance(0)) {
			const ms = rng.chance(.5) ? .2 : W - .2;
			this.dbox(ctx, ms, 1.5, -.22, .28, .4, .12, [
				.42,
				.42,
				.39
			], 0, .5, .2, .9);
			this.dbox(ctx, ms, 1.56, -.285, .12, .06, .01, [
				.5,
				.9,
				.6
			], .6, .3);
			this.dbox(ctx, ms, .65, -.2, .04, 1.3, .04, [
				.6,
				.55,
				.2
			], 0, .5, .4, .7);
		}
		return type;
	}
	dbox(c, s, y, d, sw, sh, sd, col, em, rough, metal = 0, grime = .4, tex = 0) {
		const p = c.P(s, y, d);
		const rotY = Math.atan2(c.fr.right[2], c.fr.right[0]) * -1;
		c.det.box(p[0], p[1], p[2], sw, sh, sd, {
			aCol: [
				col[0],
				col[1],
				col[2],
				em
			],
			aPbr: [
				rough,
				metal,
				tex,
				grime
			]
		}, rotY);
	}
	fbox(c, bucket, s, y, d, sw, sh, sd, a) {
		const p = c.P(s, y, d);
		const rotY = -Math.atan2(c.fr.right[2], c.fr.right[0]);
		bucket.box(p[0], p[1], p[2], sw, sh, sd, a, rotY);
	}
	tquad(c, s0, s1, y0, y1, d, slot, col, em, sub = null, rough = .6, flipFacing = false) {
		const p0 = c.P(s0, y0, d), p1 = c.P(s1, y0, d), p2 = c.P(s1, y1, d), p3 = c.P(s0, y1, d);
		const a = {
			aCol: [
				col[0],
				col[1],
				col[2],
				em
			],
			aPbr: [
				rough,
				0,
				1,
				0
			]
		};
		const u = (uu, vv) => slotUV(slot, uu, vv, sub);
		if (!flipFacing) c.det.quad(p0, p1, p2, p3, u(0, 0), u(1, 0), u(1, 1), u(0, 1), a);
		else c.det.quad(p1, p0, p3, p2, u(1, 0), u(0, 0), u(0, 1), u(1, 1), a);
	}
	lquad(c, pts, col, em, rough = .7, metal = 0) {
		const w = pts.map((q) => c.P(q[0], q[1], q[2]));
		const a = {
			aCol: [
				col[0],
				col[1],
				col[2],
				em
			],
			aPbr: [
				rough,
				metal,
				0,
				.2
			]
		};
		c.det.quad(w[0], w[1], w[2], w[3], [0, 0], [1, 0], [1, 1], [0, 1], a);
	}
	tileWall(c, A, Bp, y0, y1, slot, tint, em) {
		const len = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]);
		const th = y1 - y0;
		const [, , sw, sh] = SLOTS[slot];
		const n = Math.max(1, Math.round(len / th));
		const tw = len / n;
		const cw = Math.min(1, tw / th * (sh / sw));
		for (let i = 0; i < n; i++) {
			const t0 = i / n, t1 = (i + 1) / n;
			const sA = A[0] + (Bp[0] - A[0]) * t0, dA = A[1] + (Bp[1] - A[1]) * t0;
			const sB = A[0] + (Bp[0] - A[0]) * t1, dB = A[1] + (Bp[1] - A[1]) * t1;
			const u0 = c.rng.range(0, 1 - cw);
			const uv = (uu, vv) => slotUV(slot, u0 + uu * cw, vv);
			const p0 = c.P(sA, y0, dA), p1 = c.P(sB, y0, dB), p2 = c.P(sB, y1, dB), p3 = c.P(sA, y1, dA);
			c.det.quad(p0, p1, p2, p3, uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1), {
				aCol: [
					tint[0],
					tint[1],
					tint[2],
					em
				],
				aPbr: [
					.6,
					0,
					1,
					0
				]
			});
		}
	}
	interiorShell(c) {
		const { s0, s1, ho, depth: D, type } = c;
		const lc = LIGHT[type] || [
			1,
			.9,
			.8
		];
		const wallCol = {
			ramen: [
				.55,
				.4,
				.26
			],
			konbini: [
				.92,
				.93,
				.95
			],
			izakaya: [
				.35,
				.22,
				.12
			],
			pachinko: [
				.9,
				.75,
				.5
			],
			bar: [
				.16,
				.1,
				.07
			],
			boutique: [
				.92,
				.9,
				.86
			],
			lobby: [
				.8,
				.8,
				.78
			]
		}[type];
		const wallEm = {
			ramen: .35,
			konbini: .7,
			izakaya: .3,
			pachinko: .8,
			bar: .2,
			boutique: .6,
			lobby: .45
		}[type];
		const floorCol = {
			ramen: [
				.25,
				.16,
				.1
			],
			konbini: [
				.75,
				.75,
				.73
			],
			izakaya: [
				.2,
				.13,
				.08
			],
			pachinko: [
				.5,
				.12,
				.1
			],
			bar: [
				.1,
				.08,
				.08
			],
			boutique: [
				.55,
				.45,
				.35
			],
			lobby: [
				.4,
				.4,
				.42
			]
		}[type];
		const ceilH = ho + .25;
		const em = (k) => [
			wallCol[0] * lc[0],
			wallCol[1] * lc[1],
			wallCol[2] * lc[2]
		];
		c.det.quad(c.P(s0, .02, 0), c.P(s1, .02, 0), c.P(s1, .02, D), c.P(s0, .02, D), [0, 0], [1, 0], [1, 1], [0, 1], {
			aCol: [...floorCol, wallEm * .4],
			aPbr: [
				.25,
				0,
				0,
				.2
			]
		}, [
			0,
			1,
			0
		]);
		c.det.quad(c.P(s0, ceilH, 0), c.P(s0, ceilH, D), c.P(s1, ceilH, D), c.P(s1, ceilH, 0), [0, 0], [1, 0], [1, 1], [0, 1], {
			aCol: [...em(), wallEm * .6],
			aPbr: [
				.8,
				0,
				0,
				0
			]
		}, [
			0,
			-1,
			0
		]);
		const sideSlot = {
			ramen: "izakaya",
			konbini: "shelves",
			izakaya: "izakaya",
			pachinko: "pachinko",
			bar: "izakaya",
			boutique: "shelves",
			lobby: null
		}[type];
		if (sideSlot) {
			const k = type === "bar" ? [
				.6,
				.45,
				.5
			] : type === "ramen" ? [
				.95,
				.8,
				.65
			] : [
				.9,
				.9,
				.9
			];
			const a = {
				aCol: [
					k[0],
					k[1],
					k[2],
					type === "pachinko" ? 1.1 : .55
				],
				aPbr: [
					.6,
					0,
					1,
					0
				]
			};
			const y0 = type === "konbini" || type === "boutique" || type === "pachinko" ? 0 : .9;
			this.tileWall(c, [s0, .15], [s0, D], y0, ceilH, sideSlot, k, a.aCol[3]);
			this.tileWall(c, [s1, D], [s1, .15], y0, ceilH, sideSlot, k, a.aCol[3]);
			if (y0 > 0) {
				this.lquad(c, [
					[
						s0,
						0,
						0
					],
					[
						s0,
						0,
						D
					],
					[
						s0,
						y0,
						D
					],
					[
						s0,
						y0,
						0
					]
				], [
					.18,
					.11,
					.06
				], .12, .6);
				this.lquad(c, [
					[
						s1,
						0,
						D
					],
					[
						s1,
						0,
						0
					],
					[
						s1,
						y0,
						0
					],
					[
						s1,
						y0,
						D
					]
				], [
					.18,
					.11,
					.06
				], .12, .6);
			}
		} else {
			this.lquad(c, [
				[
					s0,
					0,
					D
				],
				[
					s0,
					0,
					0
				],
				[
					s0,
					ceilH,
					0
				],
				[
					s0,
					ceilH,
					D
				]
			].reverse(), em(), wallEm);
			this.lquad(c, [
				[
					s1,
					0,
					0
				],
				[
					s1,
					0,
					D
				],
				[
					s1,
					ceilH,
					D
				],
				[
					s1,
					ceilH,
					0
				]
			].reverse(), em(), wallEm);
		}
		const slot = {
			ramen: "ramen",
			konbini: "konbini",
			izakaya: "izakaya",
			pachinko: "pachinko",
			bar: "izakaya",
			boutique: "shelves",
			lobby: null
		}[type];
		if (slot) {
			const tc = type === "bar" ? [
				.9,
				.6,
				.75
			] : [
				1,
				1,
				1
			];
			const y0 = type === "konbini" || type === "boutique" || type === "pachinko" ? 0 : .9;
			this.tileWall(c, [s0, D], [s1, D], y0, ceilH, slot, tc, type === "pachinko" ? 1.4 : .95);
			if (y0 > 0) this.lquad(c, [
				[
					s0,
					0,
					D
				],
				[
					s1,
					0,
					D
				],
				[
					s1,
					y0,
					D
				],
				[
					s0,
					y0,
					D
				]
			], [
				.2,
				.12,
				.07
			], .15, .6);
		} else this.lquad(c, [
			[
				s0,
				0,
				D
			],
			[
				s1,
				0,
				D
			],
			[
				s1,
				ceilH,
				D
			],
			[
				s0,
				ceilH,
				D
			]
		], em(), wallEm);
		if (type !== "izakaya") this.glassFront(c);
	}
	glassFront(c) {
		const { s0, s1, ho, rng } = c;
		const g = c.glass;
		const d = .06;
		g.quad(c.P(s0, 0, d), c.P(s1, 0, d), c.P(s1, ho, d), c.P(s0, ho, d), [0, 0], [1, 0], [1, 1], [0, 1], {});
		const fcol = rng.chance(.6) ? DARK : STEEL$1;
		const n = Math.max(2, Math.round((s1 - s0) / 1.6));
		for (let i = 0; i <= n; i++) {
			const s = s0 + (s1 - s0) * i / n;
			this.dbox(c, s, ho / 2, d, .06, ho, .08, fcol, 0, .35, .7, .1);
		}
		this.dbox(c, (s0 + s1) / 2, .15, d, s1 - s0, .3, .1, fcol, 0, .4, .6, .3);
		this.dbox(c, (s0 + s1) / 2, ho - .03, d, s1 - s0, .06, .1, fcol, 0, .4, .6, .1);
		this.dbox(c, (s0 + s1) / 2, ho - .55, d, s1 - s0, .05, .08, fcol, 0, .4, .6, .1);
	}
	noren(c, s, w, top) {
		const pn = 4, gap = .03, pw = (w - gap * 3) / pn;
		for (let i = 0; i < pn; i++) {
			const a = s + i * (pw + gap);
			const u0 = [
				.012,
				.256,
				.502,
				.748
			][i];
			const sub = [
				u0,
				.075,
				u0 + .24 - u0,
				.84
			];
			const sway = i % 2 ? .02 : -.015;
			const p0 = c.P(a, top - .85, -.12 - sway), p1 = c.P(a + pw, top - .85, -.12 - sway), p2 = c.P(a + pw, top, -.1), p3 = c.P(a, top, -.1);
			const at = {
				aCol: [
					1,
					1,
					1,
					.06
				],
				aPbr: [
					.9,
					0,
					1,
					0
				]
			};
			const uv = (uu, vv) => slotUV("noren", uu, vv, sub);
			c.det.quad(p0, p1, p2, p3, uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1), at);
			c.det.quad(p1, p0, p3, p2, uv(1, 0), uv(0, 0), uv(0, 1), uv(1, 1), at);
		}
		this.dbox(c, s + w / 2, top + .02, -.1, w + .2, .03, .03, WOOD, 0, .5);
	}
	awning(c, col, stripes = false) {
		const { W, ho, rng } = c;
		const proj = rng.range(.9, 1.5), drop = rng.range(.35, .6);
		const yTop = ho + .12;
		const n = stripes ? Math.max(4, Math.round(W / .5)) : 1;
		for (let i = 0; i < n; i++) {
			const s0 = .1 + (W - .2) * i / n, s1 = .1 + (W - .2) * (i + 1) / n;
			const cc = stripes && i % 2 ? [
				.85,
				.83,
				.78
			] : col;
			const a = {
				aCol: [
					cc[0],
					cc[1],
					cc[2],
					.02
				],
				aPbr: [
					.55,
					0,
					0,
					.6
				]
			};
			const p0 = c.P(s0, yTop - drop, -proj), p1 = c.P(s1, yTop - drop, -proj), p2 = c.P(s1, yTop, -.25), p3 = c.P(s0, yTop, -.25);
			c.det.quad(p0, p1, p2, p3, [0, 0], [1, 0], [1, 1], [0, 1], a);
			c.det.quad(p1, p0, p3, p2, [0, 0], [1, 0], [1, 1], [0, 1], {
				aCol: [
					cc[0] * .5,
					cc[1] * .5,
					cc[2] * .5,
					.05
				],
				aPbr: [
					.8,
					0,
					0,
					.3
				]
			});
			const v0 = c.P(s0, yTop - drop - .22, -proj), v1 = c.P(s1, yTop - drop - .22, -proj), v2 = c.P(s1, yTop - drop, -proj), v3 = c.P(s0, yTop - drop, -proj);
			c.det.quad(v0, v1, v2, v3, [0, 0], [1, 0], [1, 1], [0, 1], a);
		}
		for (const s of [.15, W - .15]) {
			const p0 = c.P(s, yTop - drop, -proj), p1 = c.P(s, yTop - .05, -.2);
			c.det.beam(p0, p1, .025, {
				aCol: [...DARK, 0],
				aPbr: [
					.4,
					.7,
					0,
					.3
				]
			});
		}
	}
	ramen(c) {
		const { s0, s1, ho, depth: D, rng } = c;
		const cd = Math.min(D * .45, 2);
		this.dbox(c, (s0 + s1) / 2, .5, cd + .3, s1 - s0 - .6, 1, .6, WOOD, .12, .5);
		this.dbox(c, (s0 + s1) / 2, 1.03, cd + .25, s1 - s0 - .5, .06, .75, WOOD_L, .15, .25);
		for (let s = s0 + .6; s < s1 - .6; s += .65) {
			this.dbox(c, s + rng.range(-.1, .1), 1.1, cd + .12, .16, .08, .16, [
				.9,
				.88,
				.8
			], .25, .3);
			if (rng.chance(.5)) this.dbox(c, s + .25, 1.12, cd + .4, .06, .13, .06, [
				.5,
				.1,
				.05
			], .1, .3);
		}
		for (let s = s0 + .55; s < s1 - .4; s += .62) {
			this.dbox(c, s, .36, cd - .25, .05, .7, .05, STEEL$1, .05, .4, .8, .1);
			this.dbox(c, s, .72, cd - .25, .34, .07, .34, [
				.6,
				.06,
				.04
			], .12, .45);
		}
		for (let s = s0 + .8; s < s1 - .5; s += 1.25) {
			this.dbox(c, s, ho - .2, cd + .3, .01, .5, .01, DARK, 0, .5);
			this.dbox(c, s, ho - .5, cd + .3, .28, .16, .28, [
				1,
				.72,
				.4
			], 3.5, .5);
		}
		for (let s = s0 + .3; s < s1 - .3; s += .16) this.dbox(c, s, ho - .15, D - .2, .12, .35, .01, [
			.95,
			.9,
			.75
		], .5, .8);
		this.noren(c, s0 + (s1 - s0) * rng.range(.1, .45), Math.min(1.6, (s1 - s0) * .45), ho - .05);
		if (rng.chance(.7)) this.awning(c, rng.pick([
			[
				.55,
				.06,
				.05
			],
			[
				.1,
				.12,
				.2
			],
			[
				.12,
				.2,
				.1
			]
		]), rng.chance(.3));
	}
	konbini(c) {
		const { s0, s1, ho, depth: D, rng } = c;
		for (let d = .6; d < D - .3; d += 1) this.dbox(c, (s0 + s1) / 2, ho + .2, d, s1 - s0 - .4, .04, .2, [
			.95,
			.98,
			1
		], 5, .5);
		const rows = D > 4 ? [1.8, 3.2] : [2];
		for (const d of rows) {
			this.dbox(c, (s0 + s1) / 2, .75, d, (s1 - s0) * .7, 1.5, .6, [
				.9,
				.9,
				.9
			], .4, .5);
			this.tquad(c, s0 + (s1 - s0) * .15, s1 - (s1 - s0) * .15, .02, 1.5, d - .31, "shelves", [
				1,
				1,
				1
			], .9, [
				rng.range(0, .5),
				0,
				.5,
				1
			]);
		}
		this.dbox(c, (s0 + s1) / 2, .45, .35, s1 - s0 - .6, .9, .3, [
			.85,
			.85,
			.85
		], .4, .5);
		this.tquad(c, s0 + .3, s1 - .3, .5, .9, .19, "shelves", [
			1,
			1,
			1
		], .8, [
			rng.range(0, .5),
			.6,
			.5,
			.4
		]);
		this.dbox(c, s1 - .8, .5, D * .5, .8, 1, 1.6, [
			.85,
			.85,
			.85
		], .35, .4);
		const stripe = rng.pick([
			[
				.05,
				.55,
				.25
			],
			[
				.95,
				.45,
				.05
			],
			[
				.1,
				.3,
				.75
			]
		]);
		this.dbox(c, c.W / 2, c.ho + .25, -.27, c.W - .1, .18, .03, stripe, 1.2, .4);
		this.dbox(c, c.W / 2, c.ho + .55, -.27, c.W - .1, .12, .03, [
			.9,
			.9,
			.9
		], 1, .4);
	}
	izakaya(c) {
		const { s0, s1, ho, depth: D, rng } = c;
		const doorW = Math.min(1.5, (s1 - s0) * .35);
		const doorS = s0 + (s1 - s0 - doorW) * rng.range(.2, .8);
		const paperCol = [
			1,
			.72,
			.42
		];
		const segs = [[s0, doorS], [doorS + doorW, s1]];
		for (const [a, b] of segs) {
			if (b - a < .2) continue;
			this.lquad(c, [
				[
					a,
					.3,
					.12
				],
				[
					b,
					.3,
					.12
				],
				[
					b,
					ho,
					.12
				],
				[
					a,
					ho,
					.12
				]
			], paperCol, 1.4, .9);
			for (let s = a + .04; s < b; s += .09) this.dbox(c, s, (ho + .3) / 2, .06, .035, ho - .3, .05, WOOD, .02, .6, 0, .3);
			for (const y of [.9, ho - .6]) this.dbox(c, (a + b) / 2, y, .04, b - a, .05, .06, WOOD, 0, .6);
			this.dbox(c, (a + b) / 2, .15, .06, b - a, .3, .1, [
				.15,
				.1,
				.07
			], 0, .7, 0, .7);
		}
		c.glass.quad(c.P(doorS, 0, .08), c.P(doorS + doorW, 0, .08), c.P(doorS + doorW, ho, .08), c.P(doorS, ho, .08), [0, 0], [1, 0], [1, 1], [0, 1], {});
		this.dbox(c, doorS, ho / 2, .06, .08, ho, .1, WOOD, 0, .6);
		this.dbox(c, doorS + doorW, ho / 2, .06, .08, ho, .1, WOOD, 0, .6);
		this.dbox(c, (s0 + s1) / 2, .55, D * .55, s1 - s0 - .4, 1.1, .5, WOOD, .15, .5);
		for (let s = s0 + .5; s < s1 - .4; s += .7) this.dbox(c, s, .7, D * .55 - .5, .3, .06, .3, WOOD_L, .1, .5);
		this.noren(c, doorS - .1, doorW + .2, ho - .02);
		if (rng.chance(.5)) this.awning(c, [
			.12,
			.1,
			.09
		]);
	}
	pachinko(c) {
		const { s0, s1, ho, depth: D } = c;
		for (let d = .5; d < D; d += .9) this.dbox(c, (s0 + s1) / 2, ho + .2, d, s1 - s0 - .3, .05, .3, [
			1,
			.95,
			.85
		], 6, .5);
		const md = Math.min(2.4, D - 1);
		this.dbox(c, (s0 + s1) / 2, .95, md + .3, s1 - s0 - .5, 1.9, .6, [
			.7,
			.6,
			.3
		], .3, .3, .6);
		this.tquad(c, s0 + .25, s1 - .25, .1, 1.9, md - .01, "pachinko", [
			1,
			1,
			1
		], 1.5, [
			0,
			.1,
			1,
			.8
		]);
		for (let s = s0 + .5; s < s1 - .4; s += .55) this.dbox(c, s, .4, md - .45, .3, .08, .3, [
			.7,
			.1,
			.1
		], .2, .4);
		this.dbox(c, c.W / 2, c.ho + .1, -.27, c.W - .1, .08, .04, [
			1,
			.75,
			.3
		], 3, .3, .8);
	}
	bar(c) {
		const { s0, s1, ho, depth: D, rng } = c;
		const neon = rng.pick([
			[
				1,
				.15,
				.6
			],
			[
				.2,
				.7,
				1
			],
			[
				.7,
				.2,
				1
			]
		]);
		this.dbox(c, (s0 + s1) / 2, ho + .15, D - .3, s1 - s0 - .3, .04, .04, neon, 8, .4);
		this.dbox(c, (s0 + s1) / 2, .55, D * .5, s1 - s0 - .6, 1.1, .5, [
			.12,
			.08,
			.06
		], .1, .3);
		this.dbox(c, (s0 + s1) / 2, 1.12, D * .5, s1 - s0 - .5, .04, .6, [
			.4,
			.3,
			.25
		], .2, .15, .3);
		for (let s = s0 + .5; s < s1 - .4; s += .6) {
			this.dbox(c, s, .4, D * .5 - .5, .04, .8, .04, STEEL$1, .05, .3, .9);
			this.dbox(c, s, .8, D * .5 - .5, .32, .06, .32, [
				.1,
				.05,
				.05
			], .1, .4);
		}
		this.dbox(c, (s0 + s1) / 2, 1.6, D - .25, s1 - s0 - .4, .03, .3, neon, 2.5, .4);
	}
	boutique(c) {
		const { s0, s1, ho, depth: D, rng } = c;
		for (let d = .6; d < D - .3; d += 1.2) this.dbox(c, (s0 + s1) / 2, ho + .2, d, s1 - s0 - .6, .04, .16, [
			1,
			.95,
			.88
		], 4, .5);
		for (let i = 0; i < 3; i++) {
			const s = s0 + (s1 - s0) * (.2 + .3 * i), d = rng.range(1.2, D - 1);
			this.dbox(c, s, .45, d, 1, .9, .6, [
				.85,
				.82,
				.78
			], .35, .5);
			this.dbox(c, s, .95, d, .8, .12, .4, rng.pick([
				[
					.6,
					.2,
					.2
				],
				[
					.2,
					.3,
					.5
				],
				[
					.9,
					.85,
					.7
				]
			]), .3, .8);
		}
		for (const s of [s0 + .6, s1 - .6]) this.dbox(c, s, .9, .6, .35, 1.7, .25, rng.pick([[
			.85,
			.85,
			.85
		], [
			.15,
			.15,
			.15
		]]), .25, .6);
		if (rng.chance(.5)) this.awning(c, rng.pick([[
			.2,
			.2,
			.22
		], [
			.5,
			.1,
			.1
		]]), true);
	}
	lobby(c) {
		const { s0, s1, ho, depth: D } = c;
		this.dbox(c, (s0 + s1) / 2, ho + .2, D * .5, 1.2, .04, 1.2, [
			.95,
			.97,
			1
		], 5, .5);
		this.dbox(c, s0 + .15, 1.3, D * .6, .2, 1.2, 1.6, [
			.6,
			.6,
			.62
		], .3, .4, .6);
		this.dbox(c, (s0 + s1) / 2, 1.1, D - .05, 1, 2.2, .05, [
			.7,
			.7,
			.72
		], .3, .3, .8);
	}
	shutter(c) {
		const { s0, s1, ho, rng, W } = c;
		const sub = [
			rng.range(0, .4),
			0,
			.6,
			1
		];
		const open = rng.chance(.2) ? rng.range(.25, .5) : 0;
		this.tquad(c, s0, s1, open, ho, .12, "shutter", [
			.85,
			.85,
			.85
		], 0, sub, .5);
		this.dbox(c, W / 2, ho + .15, -0, s1 - s0, .3, .3, [
			.45,
			.45,
			.43
		], 0, .5, .4, .8);
		this.dbox(c, s0 + .02, ho / 2, .08, .05, ho, .08, [
			.35,
			.35,
			.34
		], 0, .5, .6, .6);
		this.dbox(c, s1 - .02, ho / 2, .08, .05, ho, .08, [
			.35,
			.35,
			.34
		], 0, .5, .6, .6);
		if (open > 0) this.lquad(c, [
			[
				s0,
				0,
				.5
			],
			[
				s1,
				0,
				.5
			],
			[
				s1,
				open,
				.5
			],
			[
				s0,
				open,
				.5
			]
		], [
			1,
			.85,
			.6
		], 1.5, .8);
		this.lquad(c, [
			[
				s0,
				0,
				.6
			],
			[
				s1,
				0,
				.6
			],
			[
				s1,
				ho,
				.6
			],
			[
				s0,
				ho,
				.6
			]
		], [
			.02,
			.02,
			.02
		], 0);
	}
};
//#endregion
//#region src/systems/buildings/materials.js
var h21 = (p) => {
	const q = fract(vec3(p.x, p.y, p.x).mul(.1031));
	const d = dot(q, vec3(q.y, q.z, q.x).add(33.33));
	const r = q.add(d);
	return fract(r.x.add(r.y).mul(r.z));
};
var vnoise = (p) => {
	const i = floor(p);
	const f = fract(p);
	const u = f.mul(f).mul(f.mul(-2).add(3));
	const a = h21(i), b = h21(i.add(vec2(1, 0))), c = h21(i.add(vec2(0, 1))), d = h21(i.add(vec2(1, 1)));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
};
function createNoiseTexture(size = 512) {
	const data = new Uint8Array(size * size * 4);
	const hashI = (x, y, s) => {
		let h = Math.imul(x * 374761393 + y * 668265263 + s * 2147483647, 1274126177) >>> 0;
		h = Math.imul(h ^ h >>> 13, 1274126177) >>> 0;
		return ((h ^ h >>> 16) >>> 0) / 4294967296;
	};
	const vn = (u, v, cx, cy, s) => {
		const x = u * cx, y = v * cy;
		const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
		const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
		const h = (a, b) => hashI((a % cx + cx) % cx, (b % cy + cy) % cy, s);
		const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
		return a + (b - a) * sx + (c + (d - c) * sx - (a + (b - a) * sx)) * sy;
	};
	const fbm = (u, v, c, s) => (vn(u, v, c, c, s) * .5 + vn(u, v, c * 2, c * 2, s + 1) * .28 + vn(u, v, c * 4, c * 4, s + 2) * .14 + vn(u, v, c * 8, c * 8, s + 3) * .08) / 1;
	for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
		const u = i / size, v = j / size, k = (j * size + i) * 4;
		data[k] = Math.min(255, fbm(u, v, 4, 11) * 255);
		data[k + 1] = Math.min(255, fbm(u, v, 16, 21) * 255);
		data[k + 2] = vn(u, v, 64, 64, 31) * 255;
		data[k + 3] = (vn(u, v, 64, 4, 41) * .7 + vn(u, v, 128, 8, 51) * .3) * 255;
	}
	const t = new DataTexture(data, size, size, RGBAFormat);
	t.wrapS = t.wrapT = RepeatWrapping;
	t.magFilter = LinearFilter;
	t.minFilter = LinearMipmapLinearFilter;
	t.generateMipmaps = true;
	t.needsUpdate = true;
	return t;
}
var aaRect = (p, x0, x1, y0, y1) => {
	const w = fwidth(p).max(vec2(1e-5));
	const mx = smoothstep(w.x.negate(), w.x, p.x.sub(x0)).mul(smoothstep(w.x.negate(), w.x, x1.sub(p.x)));
	const my = smoothstep(w.y.negate(), w.y, p.y.sub(y0)).mul(smoothstep(w.y.negate(), w.y, y1.sub(p.y)));
	return mx.mul(my);
};
function createFacadeMaterial({ albedo, normal, interior, wetness, noise }) {
	const nz = (p) => texture(noise, p);
	const m = new MeshStandardNodeMaterial();
	const A = attribute("aWin", "vec4");
	const B = attribute("aWin2", "vec4");
	const C = attribute("aWin3", "vec4");
	const seed = A.x, floorH = A.y, bayW = A.z, startY = A.w;
	const ww = B.x, wh = B.y, litP = B.z, kind = floor(B.w.add(.5));
	const topY = C.x, layer = floor(C.y.add(.5)), texScale = C.z, tint = C.w;
	const wet = wetness ?? float(1);
	const fuv = uv();
	const P = positionWorld;
	const sd = floor(seed.mul(9973).add(.5));
	const k0 = step(kind, .5);
	const k1 = step(.5, kind).mul(step(kind, 1.5));
	const k2 = step(1.5, kind).mul(step(kind, 2.5));
	const k3 = step(2.5, kind).mul(step(kind, 3.5));
	const kRoof = step(3.5, kind).mul(step(kind, 4.5));
	const kPunch = k0.add(k3);
	const col = mod(layer, 4), row = floor(layer.div(4));
	const atlasSample = (tex, t) => {
		const c = fract(t);
		const au = col.add(c.x.mul(.99).add(.005)).div(4);
		const av = float(1).sub(row.add(1).div(2)).add(c.y.mul(.99).add(.005).div(2));
		return texture(tex, vec2(au, av)).grad(t.dFdx().mul(vec2(.2475, .495)), t.dFdy().mul(vec2(.2475, .495)));
	};
	const tuv = fuv.div(texScale).add(vec2(sd.mul(.137), sd.mul(.071)));
	const tuv2 = tuv.mul(.57).add(vec2(.31, .77));
	const macro = nz(vec2(P.x.add(P.z), P.y).mul(.015).add(sd.mul(.0137))).r;
	const blendM = smoothstep(.38, .62, macro);
	const a1 = atlasSample(albedo, tuv).rgb, a2 = atlasSample(albedo, tuv2).rgb;
	let wallAlb = mix(a1, a2, blendM);
	const n1 = atlasSample(normal, tuv).rgb, n2 = atlasSample(normal, tuv2).rgb;
	const wallNrm = mix(n1, n2, blendM);
	const pal = vec3(.5).add(cos(vec3(0, 2.1, 4.2).add(tint.mul(6.283))).mul(.5));
	const tintCol = mix(vec3(1), pal, .22).mul(mix(.72, 1.12, h21(vec2(sd, 3.1))));
	const dirt = nz(vec2(P.x.add(P.z.mul(.7)), P.y.mul(1.6)).mul(.016)).g;
	wallAlb = wallAlb.mul(tintCol).mul(mix(.7, 1.05, dirt));
	const cx = fuv.x.div(bayW);
	const ix = floor(cx), fx = fract(cx);
	const ry = fuv.y.sub(startY);
	const cy = ry.div(floorH);
	const iy = floor(cy), fy = fract(cy);
	const cellId = vec2(ix.add(sd.mul(.731)), iy.add(sd.mul(.377)));
	const hA = h21(cellId), hB = h21(cellId.add(17.1)), hC = h21(cellId.add(41.7)), hD = h21(cellId.add(73.3));
	const zone = step(0, ry).mul(step(fuv.y, topY.sub(.5))).mul(step(kind, 3.5));
	const present = mix(float(1), step(hD, .42), k3).mul(zone);
	const wwE = mix(ww, ww.mul(.45), k3);
	const x0 = mix(float(.5).sub(wwE.mul(.5)), float(.025), k1.add(k2));
	const x1 = mix(float(.5).add(wwE.mul(.5)), float(.975), k1.add(k2));
	const y0 = mix(mix(float(.27), float(.42), k3), float(.12), k2);
	const y1 = min(mix(y0.add(mix(wh, wh.mul(.5), k3)), float(.97), k2), .94);
	const T = attribute("tangent", "vec4").xyz;
	const N = attribute("normal", "vec3");
	const V = P.sub(cameraPosition);
	const vz = max(dot(V, N).negate(), .001);
	const vt = vec3(dot(V, T), V.y, vz);
	const recess = mix(float(.16), float(.03), k2);
	const fc = vec2(fx, fy);
	const g = fc.add(vec2(vt.x.div(vt.z).mul(recess).div(bayW), vt.y.div(vt.z).mul(recess).div(floorH)));
	const opening = aaRect(fc, x0, x1, y0, y1).mul(present);
	const glassIn = aaRect(g, x0, x1, y0, y1);
	const reveal = opening.mul(float(1).sub(glassIn));
	const glassV = opening.mul(glassIn);
	const ex = min(g.x.sub(x0), x1.sub(g.x)).mul(bayW);
	const ey = min(g.y.sub(y0), y1.sub(g.y)).mul(floorH);
	const fw = mix(float(.05), float(.035), k2);
	const winWm = x1.sub(x0).mul(bayW);
	const midX = x0.add(x1).mul(.5);
	const mullion = abs(g.x.sub(midX)).mul(bayW).lessThan(.025).select(1, 0).mul(step(1, winWm)).mul(float(1).sub(k2));
	const transomY = y0.add(y1.sub(y0).mul(.72));
	const transom = abs(g.y.sub(transomY)).mul(floorH).lessThan(.022).select(1, 0).mul(step(.6, hB)).mul(k0.add(k2));
	const frame = max(max(float(1).sub(smoothstep(fw.mul(.8), fw, min(ex, ey))), mullion), transom).mul(glassV);
	const glass = glassV.mul(float(1).sub(frame));
	const depth = mix(float(1.8), float(3.4), hC);
	const d = vec3(vt.x.div(bayW), vt.y.div(floorH), vt.z.div(depth));
	const sx = d.x.greaterThan(0).select(1, 0), sy = d.y.greaterThan(0).select(1, 0);
	const dxs = abs(d.x).max(1e-4).mul(sx.mul(2).sub(1));
	const dys = abs(d.y).max(1e-4).mul(sy.mul(2).sub(1));
	const o = vec2(clamp(g.x, .001, .999), clamp(g.y, .001, .999));
	const tX = sx.sub(o.x).div(dxs), tY = sy.sub(o.y).div(dys), tZ = float(1).div(d.z);
	const tMin = min(min(tX, tY), tZ);
	const hit = vec3(o.x.add(d.x.mul(tMin)), o.y.add(d.y.mul(tMin)), d.z.mul(tMin));
	const isBack = step(tZ, min(tX, tY));
	const isSide = float(1).sub(isBack).mul(step(tX, tY));
	const isFC = float(1).sub(isBack).sub(isSide).max(0);
	const isFloor = isFC.mul(float(1).sub(sy));
	const isCeil = isFC.mul(sy);
	const idx = floor(hA.mul(15.999));
	const aiu = mod(idx, 4).add(hit.x.mul(.96).add(.02)).div(4);
	const aiv = float(1).sub(floor(idx.div(4)).add(1).div(4)).add(hit.y.mul(.96).add(.02).div(4));
	const gscale = vec2(.25, .25);
	const backTex = texture(interior, vec2(aiu, aiv)).grad(vec2(cx.dFdx(), cy.dFdx()).mul(gscale), vec2(cx.dFdy(), cy.dFdy()).mul(gscale)).rgb;
	const roomWall = mix(mix(vec3(.62, .56, .47), vec3(.55, .57, .58), step(.5, hB)), vec3(.42, .47, .52), step(.8, hC));
	const floorCol = mix(vec3(.28, .19, .12), vec3(.36, .38, .26), step(.7, hD));
	const lampD = length(vec2(hit.x.sub(.5), hit.z.sub(.4)));
	const lamp = smoothstep(.2, .07, lampD).mul(isCeil);
	const fall = clamp(float(1.3).sub(length(vec3(hit.x.sub(.5), hit.y.sub(.95), hit.z.sub(.4))).mul(.75)), .25, 1.2);
	const panel = mix(.75, 1, step(.05, fract(hit.x.mul(2))).mul(step(.05, fract(hit.z.mul(2.5)))));
	const interiorCol = backTex.mul(isBack).mul(.95).add(roomWall.mul(isSide).mul(.8)).add(floorCol.mul(isFloor).mul(.8)).add(roomWall.mul(isCeil).mul(.42).mul(panel).mul(float(1).sub(smoothstep(.03, 0, abs(lampD.sub(.24))).mul(.8)))).mul(fall).add(vec3(lamp.mul(3.5)));
	const lit = step(hB, litP).mul(present);
	const ht = h21(cellId.add(91.3));
	const flick = sin(time.mul(7.3).add(hA.mul(60))).mul(sin(time.mul(2.1).add(hC.mul(13)))).mul(.35).add(.6);
	const warm = vec3(1, .68, .38), cool = vec3(.72, .86, 1), tv = vec3(.35, .5, 1).mul(flick);
	const lightCol = mix(mix(warm, cool, step(.55, ht)), tv, step(.87, ht).mul(float(1).sub(k2)));
	const intensity = mix(.35, 1.1, hC.mul(hC)).mul(mix(1, 1.3, k2));
	const pxw = g.x.sub(x0).div(x1.sub(x0).max(.001));
	const pyw = g.y.sub(y0).div(y1.sub(y0).max(.001));
	const hc = h21(cellId.add(57.9));
	const c0 = mix(.08, .45, hD), c1 = c0.add(mix(.12, .5, hA));
	const tCurt = step(.45, hc).mul(step(hc, .7));
	const tBlind = step(.7, hc).mul(step(hc, .83));
	const tFrost = step(.83, hc).mul(step(hc, .93));
	const tLace = step(.93, hc);
	const curtCover = float(1).sub(step(c0, pxw).mul(step(pxw, c1)));
	const slatF = pyw.mul(14);
	const slat = mix(step(.3, fract(slatF)), float(.7), smoothstep(.25, .7, fwidth(slatF)));
	const cover = tCurt.mul(curtCover).add(tBlind.mul(slat).mul(.92)).add(tFrost).add(tLace.mul(.7)).mul(float(1).sub(k2.mul(.6)));
	const curtPal = mix(mix(vec3(.75, .68, .55), vec3(.6, .65, .75), step(.5, hA)), vec3(.7, .45, .42), step(.85, hB));
	const curtCol = mix(curtPal.mul(sin(pxw.mul(38)).mul(mix(.14, 0, smoothstep(.3, 1, fwidth(pxw.mul(6))))).add(.88)), vec3(.8, .82, .8), tBlind.add(tFrost).add(tLace).min(1));
	const seen = mix(interiorCol, curtCol.mul(.8), cover);
	const dim = step(litP, hB).mul(step(hB, litP.add(.35))).mul(present);
	const glassEm = seen.mul(lightCol).mul(intensity.mul(lit).add(dim.mul(.07)));
	const glassAlb = seen.mul(.05).add(vec3(.008, .01, .013));
	const fsel = h21(vec2(sd, 8.8));
	const frameCol = mix(mix(vec3(.5, .52, .53), vec3(.05, .05, .055), step(.45, fsel)), vec3(.24, .19, .14), step(.85, fsel));
	const sillMask = aaRect(fc, x0.sub(float(.05).div(bayW)), x1.add(float(.05).div(bayW)), y0.sub(float(.07).div(floorH)), y0).mul(present).mul(kPunch);
	const belowSill = y0.sub(fy).mul(floorH);
	const underWin = step(x0.add(.02), fx).mul(step(fx, x1.sub(.02))).mul(step(0, belowSill)).mul(present).mul(kPunch);
	const stN = nz(vec2(fuv.x.mul(.11), fuv.y.mul(.0055))).b;
	const winStreak = underWin.mul(smoothstep(1.4, 0, belowSill)).mul(smoothstep(.35, .7, stN));
	const rainN = nz(vec2(fuv.x.mul(.045).add(sd.mul(.01)), fuv.y.mul(.012))).a.mul(nz(vec2(fuv.x.mul(.01), fuv.y.mul(.004).add(sd.mul(.01)))).r).mul(1.6);
	const rainStreak = smoothstep(.18, .5, rainN);
	const topWet = smoothstep(topY.sub(4), topY.add(.5), fuv.y);
	const slab = step(fy, float(.09).div(floorH).mul(1)).mul(zone).mul(k0.add(k1));
	const groundGrime = smoothstep(1.6, 0, P.y.sub(0)).mul(.5);
	const streakAll = clamp(winStreak.add(rainStreak.mul(.7)).add(topWet.mul(.5)), 0, 1);
	let wall = wallAlb.mul(mix(1, .82, slab)).mul(float(1).sub(groundGrime.mul(.4)));
	wall = mix(wall, vec3(.42, .41, .39).mul(tintCol), sillMask.mul(.8));
	wall = wall.mul(mix(1, .68, streakAll.mul(wet)));
	const wallLum = dot(wallAlb, vec3(.3, .59, .11));
	const wallRough = mix(float(.9).sub(wallLum.mul(.2)), float(.32), clamp(wet.mul(.35).add(streakAll.mul(wet).mul(.55)), 0, 1));
	const puddle = smoothstep(.56, .62, nz(fuv.mul(.05).add(sd.mul(.01))).r);
	const roofAlb = wallAlb.mul(mix(.85, .45, puddle));
	const roofRough = mix(mix(float(.85), float(.4), wet), float(.03), puddle.mul(wet));
	const cellPx = max(fwidth(cx), fwidth(cy));
	const aaF = smoothstep(.18, .55, cellPx).mul(zone);
	const glassFrac = x1.sub(x0).mul(y1.sub(y0)).mul(present);
	const avgEm = lightCol.mul(intensity).mul(lit).mul(.42).mul(float(1).sub(cover.mul(.5))).mul(glassFrac.mul(1.4));
	const statEm = lightCol.mul(.5).mul(litP).mul(glassFrac).mul(.55).mul(present.max(zone.mul(.4)));
	const farEm = mix(avgEm, statEm, smoothstep(.7, 1.6, cellPx));
	const reveal2 = reveal.mul(float(1).sub(aaF));
	const glass2 = glass.mul(float(1).sub(aaF));
	const frame2 = frame.mul(float(1).sub(aaF));
	const wallW = float(1).sub(reveal2).sub(glass2).sub(frame2).max(0);
	let albedoC = wall.mul(wallW).add(wallAlb.mul(.4).mul(reveal2)).add(glassAlb.mul(glass2)).add(frameCol.mul(frame2));
	albedoC = mix(albedoC, mix(albedoC, vec3(.02), glassFrac.mul(.6)), aaF);
	albedoC = mix(albedoC, roofAlb, kRoof);
	let roughC = wallRough.mul(wallW.add(reveal2)).add(mix(mix(float(.06), float(.035), k2).add(stN.mul(.05)), float(.45), lit.mul(mix(.6, 1, cover))).mul(glass2)).add(float(.35).mul(frame2));
	roughC = mix(roughC, mix(roughC, float(.15), glassFrac), aaF);
	roughC = mix(roughC, roofRough, kRoof);
	const metalC = frame2.mul(step(fsel, .45)).mul(.7);
	let emC = glassEm.mul(glass2).add(farEm.mul(aaF));
	emC = emC.mul(float(1).sub(kRoof));
	m.colorNode = vec4(albedoC, 1);
	m.roughnessNode = clamp(roughC, .02, 1);
	m.metalnessNode = metalC;
	m.emissiveNode = emC;
	const wallN = normalMap(wallNrm, vec2(mix(.6, .25, streakAll.mul(wet))));
	const nMask = wallW.mul(float(1).sub(puddle.mul(kRoof)));
	m.normalNode = normalize(mix(normalView, wallN, nMask));
	return m;
}
function createDetailMaterial({ atlas, wetness, noise }) {
	const m = new MeshStandardNodeMaterial();
	const Ca = attribute("aCol", "vec4");
	const Pb = attribute("aPbr", "vec4");
	const wet = wetness ?? float(1);
	const tx = texture(atlas, uv()).rgb;
	const base = mix(vec3(1), tx, Pb.z).mul(Ca.rgb);
	const P = positionWorld;
	const N0 = texture(noise, vec2(P.x.add(P.z.mul(.83)), P.y.mul(1.7)).mul(.11));
	const N1 = texture(noise, vec2(P.x.mul(.7).add(P.z), P.y.mul(.25)).mul(.6));
	const gr = N0.g.mul(.6).add(N1.a.mul(.4));
	const grime = mix(float(1), mix(.45, 1.08, gr), Pb.w);
	const rustTint = mix(vec3(1), vec3(1.05, .85, .65), smoothstep(.55, .8, N1.a).mul(Pb.w).mul(Pb.y.add(.3).min(1)));
	const up = smoothstep(.5, .9, attribute("normal", "vec3").y);
	m.colorNode = vec4(base.mul(grime).mul(rustTint).mul(mix(1, .75, wet.mul(Pb.w))), 1);
	m.roughnessNode = clamp(mix(Pb.x, Pb.x.mul(.45), wet.mul(mix(.5, 1, up))).mul(mix(.8, 1.2, N0.b)), .03, 1);
	m.metalnessNode = Pb.y;
	m.emissiveNode = base.mul(Ca.w);
	return m;
}
function createGlassMaterial() {
	const m = new MeshStandardNodeMaterial({
		transparent: true,
		depthWrite: false
	});
	const P = positionWorld;
	const smear = vnoise(vec2(P.x.add(P.z).mul(3), P.y.mul(.6)));
	m.colorNode = vec4(vec3(.03, .04, .045), 1);
	m.opacityNode = mix(float(.12), float(.3), smear);
	m.roughnessNode = mix(float(.03), float(.12), smear);
	m.metalnessNode = float(0);
	return m;
}
//#endregion
//#region src/systems/buildings/props.js
var D = (col, em = 0, rough = .6, metal = 0, grime = .5) => ({
	aCol: [
		col[0],
		col[1],
		col[2],
		em
	],
	aPbr: [
		rough,
		metal,
		0,
		grime
	]
});
var PIPE_GREY = [
	.55,
	.55,
	.52
];
var PIPE_DARK = [
	.12,
	.12,
	.12
];
var STEEL = [
	.3,
	.3,
	.3
];
var RUST = [
	.32,
	.18,
	.1
];
var LAUNDRY = [
	[
		.85,
		.85,
		.82
	],
	[
		.2,
		.3,
		.55
	],
	[
		.7,
		.2,
		.2
	],
	[
		.9,
		.75,
		.4
	],
	[
		.3,
		.5,
		.35
	],
	[
		.15,
		.15,
		.15
	],
	[
		.85,
		.55,
		.65
	]
];
function makeACMaterials(wetness) {
	const body = new MeshStandardNodeMaterial();
	const P = positionWorld;
	const n = vnoise(vec2(P.x.add(P.z).mul(6), P.y.mul(6)));
	body.colorNode = vec4(vec3(.74, .73, .68).mul(mix(.5, 1, n)), 1);
	body.roughnessNode = mix(float(.55), float(.3), wetness);
	body.metalnessNode = float(.2);
	const dark = new MeshStandardNodeMaterial();
	const q = positionGeometry.xy.sub(vec2(-.12, .34));
	const r = length(q);
	const ring = smoothstep(.25, .1, abs(fract(r.div(.034)).sub(.5)));
	const ang = atan(q.y, q.x);
	const spoke = smoothstep(.06, 0, abs(fract(ang.div(1.5708).add(.5)).sub(.5)).mul(r).mul(6));
	const g = ring.max(spoke).mul(step(r, .232));
	dark.colorNode = vec4(mix(vec3(.015), vec3(.6, .6, .57), g), 1);
	dark.roughnessNode = mix(float(.8), float(.4), g);
	dark.metalnessNode = g.mul(.5);
	return {
		ac_body: body,
		ac_dark: dark
	};
}
function makeTankMaterials(wetness) {
	const tank = new MeshStandardNodeMaterial();
	const P = positionWorld;
	const n = vnoise(vec2(P.x.add(P.z).mul(2), P.y.mul(3)));
	const streak = vnoise(vec2(P.x.add(P.z).mul(14), P.y.mul(.8)));
	tank.colorNode = vec4(vec3(.66, .68, .62).mul(mix(.45, 1, n)).mul(mix(1, .7, smoothstep(.5, .8, streak))), 1);
	tank.roughnessNode = mix(float(.6), float(.28), wetness);
	const steel = new MeshStandardNodeMaterial();
	steel.colorNode = vec4(vec3(.16, .15, .14).mul(mix(.6, 1.3, n)), 1);
	steel.roughnessNode = float(.45);
	steel.metalnessNode = float(.7);
	return {
		tank,
		ptank: tank,
		stand: steel,
		pstand: steel,
		steel,
		psteel: steel
	};
}
async function loadPrimitives(ctx, path) {
	const g = await ctx.assets.gltf(path);
	if (!g) return [];
	const prims = [];
	g.scene.updateMatrixWorld(true);
	g.scene.traverse((o) => {
		if (!o.isMesh) return;
		const geo = o.geometry.clone();
		geo.applyMatrix4(o.matrixWorld);
		prims.push({
			geo,
			matName: o.material?.name || ""
		});
	});
	return prims;
}
async function buildProps(ctx, lots, B, out, { wetness }) {
	mulberry32(24301);
	const acM = [], tankM = [], ptankM = [];
	const m4 = new Matrix4(), q = new Quaternion(), sc = new Vector3(1, 1, 1), pv = new Vector3(), up = new Vector3(0, 1, 0);
	const place = (arr, x, y, z, rotY, s = 1) => {
		q.setFromAxisAngle(up, rotY);
		sc.set(s, s, s);
		pv.set(x, y, z);
		arr.push(m4.clone().compose(pv, q, sc));
	};
	const rotFor = (n) => Math.atan2(n[0], n[2]);
	const wallPt = (fr, s, y, off = 0) => [
		fr.origin[0] + fr.right[0] * s + fr.normal[0] * off,
		y,
		fr.origin[2] + fr.right[2] * s + fr.normal[2] * off
	];
	for (const lot of lots) {
		if (!lot.sides) continue;
		const st = STYLES[lot.style];
		const r = mulberry32(lot.id * 2654435761 >>> 0);
		const cx = (lot.x0 + lot.x1) / 2, cz = (lot.z0 + lot.z1) / 2;
		const det = B.get(cx, cz, "detail", DETAIL_ATTRS);
		const fac = B.get(cx, cz, "facade", FACADE_ATTRS);
		const near = lot.detail !== "lo";
		const hi = lot.detail === "hi";
		const trim = trimAttr(lot.wallLayer ?? 1, 3, .5, lot.seed);
		const pipeCol = r.chance(.6) ? PIPE_GREY : PIPE_DARK;
		for (const key in lot.sides) {
			const sd = lot.sides[key];
			const { fr, bayW, n, startY, front, vi } = sd;
			const rot = rotFor(fr.normal);
			const floorsHere = Math.floor((sd.y1 - .6 - Math.max(startY, sd.y0)) / lot.floorH);
			const iy0 = Math.max(0, Math.ceil((sd.y0 - startY) / lot.floorH));
			if (!near && vi === 0) continue;
			const isFrontish = !!front || lot.tower || vi > 0;
			const balcony = hi && front && !front.lane && st.balcony > 0 && lot.seed * 97 % 1 < st.balcony && fr.width > 5;
			const shopBelow = front && front.shop && hi;
			if (balcony) {
				const bd = r.range(.9, 1.3);
				const ptype = r.weighted([
					["solid", 2],
					["rail", 2],
					["frost", 1]
				]);
				const partEvery = r.chance(.5) ? 2 : 1;
				for (let iy = shopBelow ? 1 : iy0; iy < iy0 + floorsHere; iy++) {
					const y = startY + iy * lot.floorH;
					if (y < sd.y0 + .5) continue;
					const sMid = fr.width / 2;
					const slabC = wallPt(fr, sMid, y - .08, bd / 2);
					fac.box(slabC[0], slabC[1], slabC[2], ...dims(fr, fr.width - .3, .16, bd), trim);
					const pc = wallPt(fr, sMid, y + .5, bd - .05);
					if (ptype === "solid") fac.box(pc[0], pc[1], pc[2], ...dims(fr, fr.width - .3, 1, .1), trim);
					else if (ptype === "frost") {
						B.get(cx, cz, "detail", DETAIL_ATTRS).box(pc[0], pc[1] - .05, pc[2], ...dims(fr, fr.width - .4, .85, .03), D([
							.55,
							.6,
							.62
						], 0, .15, 0, .2));
						const tp = wallPt(fr, sMid, y + 1, bd - .05);
						det.box(tp[0], tp[1], tp[2], ...dims(fr, fr.width - .3, .05, .07), D(STEEL, 0, .35, .8));
					} else {
						for (const hh of [
							.98,
							.6,
							.25
						]) {
							const a = wallPt(fr, .2, y + hh, bd - .05), b = wallPt(fr, fr.width - .2, y + hh, bd - .05);
							det.beam(a, b, hh > .9 ? .05 : .025, D(STEEL, 0, .35, .8, .4));
						}
						for (let s = .2; s <= fr.width - .1; s += 1.1) det.beam(wallPt(fr, s, y, bd - .05), wallPt(fr, s, y + 1, bd - .05), .035, D(STEEL, 0, .35, .8, .4));
					}
					for (let k = partEvery; k < n; k += partEvery) {
						const pp = wallPt(fr, k * bayW, y + 1.2, bd / 2);
						fac.box(pp[0], pp[1], pp[2], ...dims(fr, .06, 2.4, bd), trim);
					}
					for (let k = 0; k < n; k += partEvery) {
						const s0 = k * bayW, s1 = Math.min(n, k + partEvery) * bayW;
						if (r() < .45) {
							const p = wallPt(fr, r.chance(.5) ? s0 + .55 : s1 - .55, y, .05);
							place(acM, p[0], p[1], p[2], rot);
						}
						if (r.chance(.35)) {
							const pa = wallPt(fr, s0 + .3, y + 2.1, bd * .6), pb = wallPt(fr, s1 - .3, y + 2.1, bd * .6);
							det.beam(pa, pb, .02, D(STEEL, 0, .4, .8));
							let s = s0 + .4;
							while (s < s1 - .6) {
								const w = r.range(.3, .7), h = r.range(.4, .9);
								const c = r.pick(LAUNDRY);
								const q0 = wallPt(fr, s, y + 2.08 - h, bd * .6 + .01), q1 = wallPt(fr, s + w, y + 2.08 - h, bd * .6 + .01);
								const q2 = wallPt(fr, s + w, y + 2.08, bd * .6 + .01), q3 = wallPt(fr, s, y + 2.08, bd * .6 + .01);
								det.quad(q0, q1, q2, q3, [0, 0], [1, 0], [1, 1], [0, 1], D(c, 0, .9, 0, .3));
								det.quad(q1, q0, q3, q2, [0, 0], [1, 0], [1, 1], [0, 1], D(c, 0, .9, 0, .3));
								s += w + r.range(.05, .3);
							}
						}
						if (r.chance(.3)) {
							const p = wallPt(fr, r.range(s0 + .4, s1 - .4), y + .3, bd - .35);
							det.box(p[0], p[1], p[2], ...dims(fr, .45, .6, .35), r.chance(.5) ? D([
								.1,
								.2,
								.07
							], 0, .6) : D([
								.6,
								.55,
								.45
							], 0, .7));
						}
						if (r.chance(.12)) {
							const p = wallPt(fr, (s0 + s1) / 2, y + lot.floorH - .25, .4);
							det.box(p[0], p[1], p[2], ...dims(fr, .25, .06, .12), D([
								1,
								.8,
								.55
							], 3, .5));
						}
					}
				}
			} else if (near && isFrontish) {
				const pAC = (st.ac || .3) * (sd.kind === 3 ? 0 : front && front.district === "alley" ? .6 : .24);
				for (let iy = iy0; iy < iy0 + floorsHere; iy++) {
					const y = startY + iy * lot.floorH + .08;
					if (y < sd.y0 + .2) continue;
					for (let ix = 0; ix < n; ix++) {
						if (!r.chance(pAC)) continue;
						const s = (ix + .5) * bayW + (r.chance(.5) ? -1 : 1) * Math.max(0, bayW * .5 - .45);
						if (s < .5 || s > fr.width - .5) continue;
						const p = wallPt(fr, s, y, .02);
						place(acM, p[0], p[1], p[2], rot);
						for (const o of [-.3, .3]) det.beam(wallPt(fr, s + o, y - .02, 0), wallPt(fr, s + o, y - .02, .34), .03, D(RUST, 0, .6, .5));
						if (r.chance(.5)) det.beam(wallPt(fr, s + .42, y + .15, .03), wallPt(fr, s + .42, y - r.range(.5, 2), .03), .018, D(PIPE_DARK, 0, .5));
					}
				}
			}
			if (near && sd.kind === 3 && !balcony) {
				const cols = r.int(0, 2);
				for (let c = 0; c < cols; c++) {
					const s = r.range(.8, fr.width - .8);
					for (let iy = iy0; iy < iy0 + floorsHere; iy++) {
						if (!r.chance(.55)) continue;
						const y = startY + iy * lot.floorH + .1;
						if (y < sd.y0 + .2) continue;
						const p = wallPt(fr, s, y, .02);
						place(acM, p[0], p[1], p[2], rot);
						for (const o of [-.3, .3]) det.beam(wallPt(fr, s + o, y - .02, 0), wallPt(fr, s + o, y - .02, .34), .03, D(RUST, 0, .6, .5));
					}
					det.cyl(wallPt(fr, s + .55, .5 + sd.y0, .08), wallPt(fr, s + .55, sd.y1 - .3, .08), .05, D([
						.75,
						.73,
						.66
					], 0, .6, 0, .7));
				}
				if (r.chance(.6)) {
					const s = r.range(.4, fr.width - .4);
					det.cyl(wallPt(fr, s, sd.y0, .1), wallPt(fr, s, sd.y1, .1), .06, D(pipeCol, 0, .45, .2, .6));
					if (r.chance(.5)) det.cyl(wallPt(fr, s + .18, sd.y0, .08), wallPt(fr, s + .18, sd.y1 * .7, .08), .035, D(RUST, 0, .5, .5, .6));
				}
			}
			if (near && front && r.chance(.75)) {
				const s = r.chance(.5) ? .22 : fr.width - .22;
				const yb = front.baseY > 0 ? front.baseY : 0;
				const po = front.shopType ? .28 : .12;
				det.cyl(wallPt(fr, s, yb + .05, po), wallPt(fr, s, sd.y1 + .3, po), .055, D(pipeCol, 0, .4, .15, .6), 8);
				for (let y = yb + 1.5; y < sd.y1; y += 2.2) det.box(...wallPt(fr, s, y, .07), ...dims(fr, .14, .04, .12), D(STEEL, 0, .5, .6));
				det.box(...wallPt(fr, s, sd.y1 + .35, .14), ...dims(fr, .22, .18, .2), D(pipeCol, 0, .4, .15, .6));
				if (hi && !front.shop && r.chance(.5)) {
					const s2 = s < 1 ? .7 : fr.width - .7;
					det.box(...wallPt(fr, s2, yb + 1.6, .1), ...dims(fr, .32, .4, .18), D([
						.68,
						.66,
						.6
					], 0, .5, .3, .8));
					det.cyl(wallPt(fr, s2, yb + .1, .07), wallPt(fr, s2, yb + 1.4, .07), .025, D([
						.75,
						.65,
						.2
					], 0, .5, .4, .7));
				}
			}
			if (near && front && !(front.shop && hi) && vi === 0 && front.baseY >= 0 && fr.width > 3) {
				const yb = front.baseY > 0 ? front.baseY : 0;
				let s = r.range(.3, 1);
				while (s < fr.width - 1.2) {
					const kind = r.weighted([
						["shutter", 3],
						["door", 2],
						["wall", 2]
					]);
					const w = kind === "door" ? 1 : Math.min(r.range(2.2, 4), fr.width - s - .3);
					if (w < .9) break;
					if (kind === "shutter") {
						const h = Math.min(lot.groundH - .6, 3);
						const sub = [
							r.range(0, .5),
							0,
							.5,
							1
						];
						const p0 = wallPt(fr, s, yb, .03), p1 = wallPt(fr, s + w, yb, .03), p2 = wallPt(fr, s + w, yb + h, .03), p3 = wallPt(fr, s, yb + h, .03);
						const u = (a, b) => slotUV("shutter", a, b, sub);
						det.quad(p0, p1, p2, p3, u(0, 0), u(1, 0), u(1, 1), u(0, 1), {
							aCol: [
								.8,
								.8,
								.8,
								0
							],
							aPbr: [
								.5,
								.2,
								1,
								.3
							]
						});
						det.box(...wallPt(fr, s + w / 2, yb + h + .15, .15), ...dims(fr, w + .1, .3, .3), D([
							.4,
							.4,
							.38
						], 0, .5, .4, .8));
					} else if (kind === "door") {
						const p = wallPt(fr, s + w / 2, yb + 1.05, .04);
						det.box(p[0], p[1], p[2], ...dims(fr, w, 2.1, .06), D(r.pick([
							[
								.25,
								.25,
								.27
							],
							[
								.3,
								.18,
								.1
							],
							[
								.5,
								.5,
								.48
							]
						]), 0, .4, .5, .6));
						det.box(...wallPt(fr, s + w / 2, yb + 2.15, .08), ...dims(fr, w + .15, .08, .1), D(STEEL, 0, .4, .6));
						det.box(...wallPt(fr, s + w / 2, yb + 2.45, .1), ...dims(fr, .2, .12, .12), D([
							1,
							.85,
							.6
						], r.chance(.6) ? 2.5 : .05, .5));
						det.box(...wallPt(fr, s + w + .25, yb + 1.3, .05), ...dims(fr, .25, .35, .06), D([
							.6,
							.6,
							.6
						], 0, .4, .5));
					}
					if (r.chance(.35)) {
						const ps = s + w + .15;
						if (ps < fr.width - .8) poster(det, fr, ps, yb + r.range(1, 1.4), r, wallPt);
					}
					s += w + r.range(.3, 1.2);
				}
			}
			if (hi && front && r.chance(.5)) {
				const yb = front.baseY > 0 ? front.baseY : 0;
				const sh = front.shop && f0shop(lot, front);
				poster(det, fr, r.chance(.5) ? .02 : fr.width - (sh ? .32 : .62), yb + r.range(.9, 1.5), r, wallPt, sh ? .3 : .6, sh ? .2 : 0);
			}
		}
		const top = lot.volumes[lot.volumes.length - 1];
		if (lot.overlook) continue;
		const rx0 = top.x0 + .8, rx1 = top.x1 - .8, rz0 = top.z0 + .8, rz1 = top.z1 - .8;
		if (rx1 - rx0 < 1.5 || rz1 - rz0 < 1.5) continue;
		const ry = top.y1;
		const rp = () => [r.range(rx0, rx1), r.range(rz0, rz1)];
		const nAC = near ? r.int(1, 5) : r.int(0, 2);
		for (let i = 0; i < nAC; i++) {
			const [x, z] = rp();
			place(acM, x, ry, z, r.int(0, 3) * Math.PI / 2);
		}
		if (r.chance(near ? .4 : .2)) {
			const [x, z] = rp();
			if (r.chance(.5)) place(tankM, x, ry, z, r() * 6.28, r.range(.8, 1.15));
			else if (rx1 - rx0 > 4 && rz1 - rz0 > 3) place(ptankM, (rx0 + rx1) / 2, ry, (rz0 + rz1) / 2, r.int(0, 3) * Math.PI / 2, 1);
		}
		if (r.chance(near ? .45 : .25) && rx1 - rx0 > 3.5 && rz1 - rz0 > 3.5) {
			const w = 2.4, d = 2.8, h = r.range(2.6, 3.4);
			const x = r.chance(.5) ? rx0 + w / 2 : rx1 - w / 2, z = r.chance(.5) ? rz0 + d / 2 : rz1 - d / 2;
			fac.box(x, ry + h / 2, z, w, h, d, trim);
			fac.box(x, ry + h + .05, z, 2.6, .1, 3, trim);
		}
		if (r.chance(near ? .5 : .25)) {
			const [x, z] = rp();
			const h = r.range(2.5, 6);
			det.cyl([
				x,
				ry,
				z
			], [
				x,
				ry + h,
				z
			], .035, D(STEEL, 0, .4, .8), 5);
			for (let k = 0; k < r.int(1, 3); k++) {
				const yy = ry + h - .3 - k * .7, a = r() * 3.14, l = r.range(.8, 1.6);
				det.beam([
					x - Math.cos(a) * l / 2,
					yy,
					z - Math.sin(a) * l / 2
				], [
					x + Math.cos(a) * l / 2,
					yy,
					z + Math.sin(a) * l / 2
				], .02, D(STEEL, 0, .4, .8));
			}
			if (r.chance(.5)) det.box(x, ry + h + .05, z, .08, .1, .08, D([
				1,
				.1,
				.05
			], 4, .5));
		}
		if (near && r.chance(.3)) {
			const [x, z] = rp();
			const a = r() * 6.28;
			const m = new Matrix4().makeRotationFromEuler(new Euler(.9, a, 0, "YXZ")).setPosition(x, ry + .9, z);
			det.geometry(dishGeo(), m, D([
				.8,
				.8,
				.78
			], 0, .5, .2, .6));
			det.cyl([
				x,
				ry,
				z
			], [
				x,
				ry + .85,
				z
			], .03, D(STEEL, 0, .4, .8));
		}
		if (near && r.chance(.25)) {
			const fh = 1.6;
			const ptsF = [
				[top.x0 + .3, top.z0 + .3],
				[top.x1 - .3, top.z0 + .3],
				[top.x1 - .3, top.z1 - .3],
				[top.x0 + .3, top.z1 - .3],
				[top.x0 + .3, top.z0 + .3]
			];
			for (let i = 0; i < 4; i++) {
				const [ax, az] = ptsF[i], [bx, bz] = ptsF[i + 1];
				for (const hh of [fh, fh * .5]) det.beam([
					ax,
					ry + hh,
					az
				], [
					bx,
					ry + hh,
					bz
				], .03, D([
					.25,
					.27,
					.25
				], 0, .4, .7));
				const len = Math.hypot(bx - ax, bz - az), nn = Math.ceil(len / 2);
				for (let k = 0; k < nn; k++) {
					const t = k / nn;
					det.beam([
						ax + (bx - ax) * t,
						ry,
						az + (bz - az) * t
					], [
						ax + (bx - ax) * t,
						ry + fh,
						az + (bz - az) * t
					], .04, D([
						.25,
						.27,
						.25
					], 0, .4, .7));
				}
			}
		}
		const avFront = lot.fronts.find((f) => f.district === "avenue" || f.district === "cross" && !f.lane);
		if (avFront && hi && r.chance(.28) && lot.h < 40) {
			const v = lot.volumes[lot.volumes.length - 1];
			const fr = sideFrameOf(v, avFront.side);
			const bw = Math.min(fr.width - 1, r.range(5, 9)), bh = bw * r.range(.4, .55);
			const y0 = ry + 1.5;
			const sMid = fr.width / 2;
			const steel = D([
				.12,
				.12,
				.12
			], 0, .45, .8, .6);
			for (const s of [sMid - bw / 2 + .3, sMid + bw / 2 - .3]) {
				det.beam(wallPt(fr, s, ry, -1.2), wallPt(fr, s, y0 + bh, -.5), .12, steel);
				det.beam(wallPt(fr, s, ry, -3), wallPt(fr, s, y0 + bh * .6, -.6), .08, steel);
			}
			for (let k = 0; k <= 3; k++) det.beam(wallPt(fr, sMid - bw / 2, y0 + bh * k / 3, -.6), wallPt(fr, sMid + bw / 2, y0 + bh * k / 3, -.6), .06, steel);
			const cell = r.int(0, 15);
			const sub = [
				cell % 4 * .25,
				Math.floor(cell / 4) * .25,
				.25,
				.25
			];
			const p0 = wallPt(fr, sMid - bw / 2, y0, -.45), p1 = wallPt(fr, sMid + bw / 2, y0, -.45), p2 = wallPt(fr, sMid + bw / 2, y0 + bh, -.45), p3 = wallPt(fr, sMid - bw / 2, y0 + bh, -.45);
			const u = (a, b) => slotUV("posters", a, b, sub);
			det.quad(p0, p1, p2, p3, u(0, 0), u(1, 0), u(1, 1), u(0, 1), {
				aCol: [
					1,
					1,
					1,
					r.range(.5, 1)
				],
				aPbr: [
					.5,
					0,
					1,
					0
				]
			});
			for (let s = sMid - bw / 2 + .6; s < sMid + bw / 2; s += 1.6) {
				det.beam(wallPt(fr, s, y0 - .1, -.45), wallPt(fr, s, y0 - .1, .4), .03, steel);
				det.box(...wallPt(fr, s, y0 - .12, .45), .18, .08, .18, D([
					1,
					.95,
					.85
				], 4, .5));
			}
		}
	}
	for (const lot of lots) {
		if (lot.detail !== "hi") continue;
		for (const f of lot.fronts) {
			if (!f.shopType || f.shopType === "pachinko") continue;
			const r = mulberry32(lot.id * 7 + f.side.length * 131 + 99 >>> 0);
			if (!r.chance(f.district === "alley" ? .3 : .22)) continue;
			const sd = lot.sides[`0:${f.side}`];
			if (!sd) continue;
			const fr = sd.fr;
			const yb = f.baseY > 0 ? f.baseY : 0;
			const n = r.chance(.3) ? 2 : 1;
			for (let k = 0; k < n; k++) {
				const s = (r.chance(.5) ? .55 : fr.width - .55) + (k ? (r.chance(.5) ? 1 : -1) * .98 : 0);
				if (s < .4 || s > fr.width - .4) continue;
				const cx = (lot.x0 + lot.x1) / 2, cz = (lot.z0 + lot.z1) / 2;
				const det = B.get(cx, cz, "detail", DETAIL_ATTRS);
				const body = r.pick([
					[
						.85,
						.85,
						.83
					],
					[
						.7,
						.08,
						.06
					],
					[
						.08,
						.2,
						.55
					],
					[
						.15,
						.15,
						.16
					]
				]);
				const c = wallPt(fr, s, yb + .93, .4);
				det.box(c[0], c[1], c[2], ...dims(fr, .95, 1.86, .75), D(body, .02, .35, .3, .5));
				const p0 = wallPt(fr, s - .42, yb + .12, .78), p1 = wallPt(fr, s + .42, yb + .12, .78);
				const p2 = wallPt(fr, s + .42, yb + 1.78, .78), p3 = wallPt(fr, s - .42, yb + 1.78, .78);
				const u = (a, b) => slotUV("vending", a, b);
				det.quad(p0, p1, p2, p3, u(0, 0), u(1, 0), u(1, 1), u(0, 1), {
					aCol: [
						1,
						1,
						1,
						1.15
					],
					aPbr: [
						.2,
						0,
						1,
						0
					]
				});
				for (const sgn of [-1, 1]) {
					const cell = r.int(0, 15);
					const sub = [
						cell % 4 * .25 + .02,
						Math.floor(cell / 4) * .25 + .02,
						.21,
						.21
					];
					const ss = s + sgn * .48;
					const a0 = wallPt(fr, ss, yb + .25, sgn > 0 ? .72 : .08), a1 = wallPt(fr, ss, yb + .25, sgn > 0 ? .08 : .72);
					const a2 = [
						a1[0],
						yb + 1.7,
						a1[2]
					], a3 = [
						a0[0],
						yb + 1.7,
						a0[2]
					];
					const uu = (x, y) => slotUV("posters", x, y, sub);
					det.quad(a0, a1, a2, a3, uu(0, 0), uu(1, 0), uu(1, 1), uu(0, 1), {
						aCol: [
							.9,
							.9,
							.9,
							.12
						],
						aPbr: [
							.3,
							0,
							1,
							.3
						]
					});
				}
				det.box(...wallPt(fr, s, yb + 1.83, .77), ...dims(fr, .9, .08, .02), D([
					1,
					1,
					1
				], 1.5, .3));
				out.colliders.push({
					x: c[0],
					y: c[1],
					z: c[2],
					hx: Math.abs(fr.right[0]) * .47 + Math.abs(fr.normal[0]) * .37,
					hy: .93,
					hz: Math.abs(fr.right[2]) * .47 + Math.abs(fr.normal[2]) * .37
				});
				if (k === 0 && r.chance(.7)) {
					const b = wallPt(fr, s + (s < 1 ? .75 : -.75), yb + .4, .3);
					det.box(b[0], b[1], b[2], ...dims(fr, .4, .8, .4), D([
						.15,
						.3,
						.6
					], 0, .4, .1, .6));
				}
			}
			out.lights.push({
				pos: wallPt(fr, fr.width / 2, yb + 1.2, 1.4),
				color: [
					.85,
					.92,
					1
				],
				intensity: 1.5,
				distance: 5,
				minor: true
			});
		}
	}
	for (const lot of lots) {
		if (lot.detail !== "hi") continue;
		for (const f of lot.fronts) {
			if (f.baseY < 0) continue;
			const sd = lot.sides[`0:${f.side}`];
			if (!sd) continue;
			const fr = sd.fr;
			const r = mulberry32(lot.id * 31337 + f.side.charCodeAt(1) >>> 0);
			const yb = f.baseY > 0 ? f.baseY : 0;
			const det = B.get((lot.x0 + lot.x1) / 2, (lot.z0 + lot.z1) / 2, "detail", DETAIL_ATTRS);
			const maxOut = f.district === "alley" ? .55 : 1.1;
			const items = r.int(0, f.district === "alley" ? 3 : 2);
			for (let i = 0; i < items; i++) {
				const s = r.range(.6, fr.width - .6);
				const kind = r.weighted([
					["bags", 3],
					["board", f.shopType && f.shopType !== "shutter" ? 3 : .2],
					["bike", 1.5],
					["plant", 1.5],
					["crates", f.district === "alley" ? 2 : .6],
					["cone", .5]
				]);
				if (kind === "bags") {
					const n = r.int(2, 6);
					for (let k = 0; k < n; k++) {
						const p = wallPt(fr, s + r.range(-.5, .5), yb + .22, r.range(.25, .7));
						const m = new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(r() * .5, r() * 6.28, r() * .5)), new Vector3(r.range(.8, 1.2), r.range(.7, 1), r.range(.8, 1.1)));
						det.geometry(bagGeo(), m, D(r.chance(.6) ? [
							.03,
							.03,
							.035
						] : [
							.55,
							.6,
							.65
						], 0, .18, 0, .1));
					}
				} else if (kind === "board") {
					const cell = r.int(0, 15);
					const sub = [
						cell % 4 * .25,
						Math.floor(cell / 4) * .25,
						.25,
						.25
					];
					const u = (a, b) => slotUV("posters", a, b, sub);
					const d0 = Math.min(maxOut, .9);
					const top = wallPt(fr, s, yb + 1, d0), b0 = wallPt(fr, s, yb, d0 - .3), b1 = wallPt(fr, s, yb, d0 + .3);
					const hw = .3;
					const off = (p, k) => [
						p[0] + fr.right[0] * k,
						p[1],
						p[2] + fr.right[2] * k
					];
					const em = r.chance(.5) ? .5 : .05;
					det.quad(off(b1, -.3), off(b1, hw), off(top, hw), off(top, -.3), u(0, 0), u(1, 0), u(1, 1), u(0, 1), {
						aCol: [
							1,
							1,
							1,
							em
						],
						aPbr: [
							.4,
							0,
							1,
							.2
						]
					});
					det.quad(off(b0, hw), off(b0, -.3), off(top, -.3), off(top, hw), u(0, 0), u(1, 0), u(1, 1), u(0, 1), {
						aCol: [
							1,
							1,
							1,
							em
						],
						aPbr: [
							.4,
							0,
							1,
							.2
						]
					});
					if (em > .3) out.lights.push({
						pos: wallPt(fr, s, yb + .6, d0 + .6),
						color: [
							1,
							.9,
							.8
						],
						intensity: .8,
						distance: 3,
						minor: true
					});
				} else if (kind === "bike") {
					const p = wallPt(fr, s, yb, Math.min(maxOut, .6));
					const rot = Math.atan2(-fr.right[2], fr.right[0]);
					bike(det, new Matrix4().compose(new Vector3(...p), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rot + r.range(-.2, .2)), new Vector3(1, 1, 1)), r.pick([
						[
							.6,
							.05,
							.05
						],
						[
							.1,
							.1,
							.1
						],
						[
							.75,
							.75,
							.75
						],
						[
							.1,
							.3,
							.5
						]
					]));
				} else if (kind === "plant") {
					const p = wallPt(fr, s, yb, .35);
					det.cyl([
						p[0],
						yb,
						p[2]
					], [
						p[0],
						yb + .45,
						p[2]
					], .22, D([
						.35,
						.22,
						.15
					], 0, .6, 0, .6), 8);
					const m = new Matrix4().compose(new Vector3(p[0], yb + .8, p[2]), new Quaternion(), new Vector3(.9, 1.1, .9));
					det.geometry(bagGeo(), m, D([
						.06,
						.13,
						.04
					], 0, .5, 0, .3));
				} else if (kind === "crates") {
					const p = wallPt(fr, s, yb, .3);
					const col = r.pick([
						[
							.7,
							.1,
							.08
						],
						[
							.1,
							.35,
							.15
						],
						[
							.75,
							.6,
							.1
						]
					]);
					const n = r.int(1, 4);
					for (let k = 0; k < n; k++) {
						det.box(p[0], yb + .15 + k * .3, p[2], .45, .28, .45, D(col, 0, .35, 0, .5));
						det.box(p[0], yb + .27 + k * .3, p[2], .38, .06, .38, D([
							.1,
							.05,
							.02
						], 0, .2, 0, .1));
					}
				} else {
					const p = wallPt(fr, s, yb, Math.min(maxOut, .8));
					det.cyl([
						p[0],
						yb,
						p[2]
					], [
						p[0],
						yb + .7,
						p[2]
					], .12, D([
						1,
						.35,
						.05
					], .05, .4, 0, .3), 8, .02);
				}
			}
		}
	}
	const meshes = [];
	const acPrims = await loadPrimitives(ctx, "models/buildings/ac_unit.glb");
	const tankPrims = await loadPrimitives(ctx, "models/buildings/water_tank.glb");
	const ptankPrims = await loadPrimitives(ctx, "models/buildings/panel_tank.glb");
	const acMats = makeACMaterials(wetness);
	const tankMats = makeTankMaterials(wetness);
	const mk = (prims, mats, list, fallback) => {
		if (!list.length) return;
		for (const p of prims) {
			const im = new InstancedMesh(p.geo, mats[p.matName] || fallback, list.length);
			for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
			im.instanceMatrix.needsUpdate = true;
			im.computeBoundingSphere();
			im.frustumCulled = false;
			meshes.push(im);
		}
	};
	mk(acPrims, acMats, acM, acMats.ac_body);
	mk(tankPrims, tankMats, tankM, tankMats.tank);
	mk(ptankPrims, tankMats, ptankM, tankMats.tank);
	console.log(`[buildings] props: ${acM.length} AC units, ${tankM.length + ptankM.length} tanks`);
	return meshes;
}
function dims(fr, w, h, d) {
	return Math.abs(fr.right[0]) > .5 ? [
		w,
		h,
		d
	] : [
		d,
		h,
		w
	];
}
function sideFrameOf(v, side) {
	switch (side) {
		case "nx": return {
			origin: [
				v.x0,
				0,
				v.z0
			],
			right: [
				0,
				0,
				1
			],
			normal: [
				-1,
				0,
				0
			],
			width: v.z1 - v.z0
		};
		case "px": return {
			origin: [
				v.x1,
				0,
				v.z1
			],
			right: [
				0,
				0,
				-1
			],
			normal: [
				1,
				0,
				0
			],
			width: v.z1 - v.z0
		};
		case "nz": return {
			origin: [
				v.x1,
				0,
				v.z0
			],
			right: [
				-1,
				0,
				0
			],
			normal: [
				0,
				0,
				-1
			],
			width: v.x1 - v.x0
		};
		default: return {
			origin: [
				v.x0,
				0,
				v.z1
			],
			right: [
				1,
				0,
				0
			],
			normal: [
				0,
				0,
				1
			],
			width: v.x1 - v.x0
		};
	}
}
function f0shop(lot, front) {
	return !!front.shopType;
}
function poster(det, fr, s, y, r, wallPt, w = .6, extra = 0) {
	const cell = r.int(0, 15);
	const sub = [
		cell % 4 * .25,
		Math.floor(cell / 4) * .25,
		.25,
		.25
	];
	const h = w * 1.35;
	const off = .035 + extra + r() * .01;
	const p0 = wallPt(fr, s, y, off), p1 = wallPt(fr, s + w, y, off), p2 = wallPt(fr, s + w, y + h, off), p3 = wallPt(fr, s, y + h, off);
	const u = (a, b) => slotUV("posters", a, b, sub);
	det.quad(p0, p1, p2, p3, u(0, 0), u(1, 0), u(1, 1), u(0, 1), {
		aCol: [
			.8,
			.8,
			.8,
			0
		],
		aPbr: [
			.45,
			0,
			1,
			.3
		]
	});
}
var _bag = null;
function bagGeo() {
	if (!_bag) {
		_bag = new IcosahedronGeometry(.28, 1);
		_bag.scale(1, .85, 1);
	}
	return _bag;
}
var _wheel = null;
function bike(det, m, col) {
	if (!_wheel) _wheel = new TorusGeometry(.32, .025, 4, 14);
	const frame = D(col, 0, .35, .6, .3), black = D([
		.03,
		.03,
		.03
	], 0, .5, 0, .1);
	const tp = (x, y) => new Vector3(x, y, 0).applyMatrix4(m).toArray();
	for (const x of [-.52, .52]) {
		const wm = new Matrix4().makeTranslation(x, .34, 0).premultiply(m);
		det.geometry(_wheel, wm, black);
	}
	det.beam(tp(-.52, .34), tp(-.05, .36), .03, frame);
	det.beam(tp(-.05, .36), tp(.38, .78), .03, frame);
	det.beam(tp(-.05, .36), tp(-.15, .82), .03, frame);
	det.beam(tp(-.15, .78), tp(.36, .78), .03, frame);
	det.beam(tp(.52, .34), tp(.4, .95), .03, frame);
	det.beam(tp(-.52, .34), tp(-.15, .78), .025, frame);
	det.beam(tp(.3, .98), tp(.5, .98), .03, black);
	det.box(...tp(-.17, .88), .22, .05, .1, black);
	det.box(...tp(.6, .85), .3, .22, .32, D([
		.5,
		.5,
		.5
	], 0, .4, .7, .3));
}
var _dish = null;
function dishGeo() {
	if (!_dish) {
		_dish = new SphereGeometry(.45, 10, 4, 0, Math.PI * 2, 0, .7);
		_dish.scale(1, .5, 1);
	}
	return _dish;
}
//#endregion
//#region src/systems/buildings/cables.js
var WIRE = {
	aCol: [
		.015,
		.015,
		.017,
		0
	],
	aPbr: [
		.35,
		.2,
		0,
		0
	]
};
var POLE = {
	aCol: [
		.42,
		.41,
		.39,
		0
	],
	aPbr: [
		.75,
		0,
		0,
		.9
	]
};
var ARM = {
	aCol: [
		.2,
		.2,
		.2,
		0
	],
	aPbr: [
		.45,
		.7,
		0,
		.6
	]
};
var INS = {
	aCol: [
		.6,
		.62,
		.6,
		0
	],
	aPbr: [
		.3,
		0,
		0,
		.3
	]
};
function buildCables(ctx, lots, B, out) {
	const L = ctx.layout;
	const rng = mulberry32(830238);
	const det = (x, z) => B.get(x, z, "detail", DETAIL_ATTRS);
	function wire(a, b, sag, th = .022, segs = 10) {
		const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
		const n = Math.max(3, Math.min(segs, Math.ceil(len / 2.5)));
		let prev = a;
		const bucket = det((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
		for (let i = 1; i <= n; i++) {
			const t = i / n;
			const p = [
				a[0] + (b[0] - a[0]) * t,
				a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
				a[2] + (b[2] - a[2]) * t
			];
			bucket.beam(prev, p, th, WIRE);
			prev = p;
		}
	}
	const sagFor = (len) => .12 + len * rng.range(.025, .05);
	function poleLine(fixed, from, to, dir, opts = {}) {
		const poles = [];
		const skip = opts.skip || (() => false);
		let t = from + rng.range(2, 8);
		const step = opts.step || 24;
		while (from < to && t < to || from > to && t > to) {
			if (!skip(t)) poles.push(dir === "z" ? [fixed, t] : [t, fixed]);
			t += (from < to ? 1 : -1) * (step + rng.range(-4, 4));
		}
		const tops = [];
		for (const [x, z] of poles) {
			const H = rng.range(10.5, 12);
			const b = det(x, z);
			b.cyl([
				x,
				0,
				z
			], [
				x,
				H,
				z
			], .17, POLE, 8);
			b.cyl([
				x,
				H,
				z
			], [
				x,
				H + .2,
				z
			], .12, POLE, 8);
			const arms = [];
			const armYs = [
				H - .4,
				H - 1.3,
				H - 2.3
			];
			for (const y of armYs) {
				const half = .95;
				const a0 = dir === "z" ? [
					x - half,
					y,
					z
				] : [
					x,
					y,
					z - half
				], a1 = dir === "z" ? [
					x + half,
					y,
					z
				] : [
					x,
					y,
					z + half
				];
				b.beam(a0, a1, .09, ARM);
				const pts = [];
				for (const f of [
					-.85,
					0,
					.85
				]) {
					const p = dir === "z" ? [
						x + f,
						y + .12,
						z
					] : [
						x,
						y + .12,
						z + f
					];
					b.box(p[0], p[1], p[2], .07, .14, .07, INS);
					pts.push([
						p[0],
						p[1] + .08,
						p[2]
					]);
				}
				arms.push(pts);
				b.beam([
					x,
					y - .5,
					z
				], dir === "z" ? [
					x + .6,
					y,
					z
				] : [
					x,
					y,
					z + .6
				], .04, ARM);
			}
			if (rng.chance(.4)) {
				const ox = dir === "z" ? 0 : .42, oz = dir === "z" ? .42 : 0;
				b.cyl([
					x + ox,
					H - 4.2,
					z + oz
				], [
					x + ox,
					H - 3.1,
					z + oz
				], .3, {
					aCol: [
						.5,
						.52,
						.5,
						0
					],
					aPbr: [
						.5,
						.3,
						0,
						.7
					]
				}, 10);
				b.beam([
					x,
					H - 3.6,
					z
				], [
					x + ox,
					H - 3.6,
					z + oz
				], .05, ARM);
			}
			b.box(x + (dir === "z" ? .25 : 0), 5.2, z + (dir === "z" ? 0 : .25), .3, .45, .3, {
				aCol: [
					.55,
					.55,
					.52,
					0
				],
				aPbr: [
					.5,
					.2,
					0,
					.8
				]
			});
			const tel = [
				x,
				6.2,
				z
			], tel2 = [
				x,
				5.8,
				z
			];
			for (let y = 2.4; y < H - 2.5; y += .45) {
				const s = (Math.round(y / .45) % 2 ? 1 : -1) * .22;
				b.beam([
					x,
					y,
					z
				], dir === "z" ? [
					x,
					y,
					z + s
				] : [
					x + s,
					y,
					z
				], .025, ARM);
			}
			b.box(x + (dir === "z" ? -.18 : 0), 2.2, z + (dir === "z" ? 0 : -.18), dir === "z" ? .02 : .22, .55, dir === "z" ? .22 : .02, {
				aCol: [
					.6,
					.55,
					.15,
					0
				],
				aPbr: [
					.5,
					0,
					0,
					.7
				]
			});
			out.colliders.push({
				x,
				y: H / 2,
				z,
				hx: .18,
				hy: H / 2,
				hz: .18
			});
			tops.push({
				x,
				z,
				arms,
				tel,
				tel2,
				H
			});
		}
		for (let i = 0; i < tops.length - 1; i++) {
			const A = tops[i], Bp = tops[i + 1];
			const len = Math.hypot(Bp.x - A.x, Bp.z - A.z);
			if (len > 45) continue;
			for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) {
				if (k === 2 && j === 1) continue;
				wire(A.arms[k][j], Bp.arms[k][j], sagFor(len) * (k === 0 ? .8 : 1), .016);
			}
			wire(A.tel, Bp.tel, sagFor(len) * 1.3, .04);
			wire(A.tel2, Bp.tel2, sagFor(len) * 1.5, .03);
			if (rng.chance(.5)) wire([
				A.x,
				6.6,
				A.z
			], [
				Bp.x,
				6.6,
				Bp.z
			], sagFor(len) * 1.2, .025);
		}
		return tops;
	}
	function drops(tops, facadeAt) {
		for (const p of tops) {
			const n = rng.int(2, 5);
			for (let k = 0; k < n; k++) {
				const tgt = facadeAt(p, rng.range(-9, 9), rng.range(4.5, 9.5));
				if (!tgt) continue;
				const src = rng.chance(.5) ? p.tel : p.arms[2][rng.int(0, 2)];
				const len = Math.hypot(tgt[0] - src[0], tgt[2] - src[2]);
				wire(src, tgt, sagFor(len) * .7, rng.chance(.5) ? .016 : .022, 6);
				det(tgt[0], tgt[2]).box(tgt[0], tgt[1], tgt[2], .1, .1, .1, ARM);
			}
		}
	}
	const av = L.avenue;
	const X = av.roadHalfWidth + .7;
	const cz = L.crossStreets.zs;
	const avSkip = (z) => cz.some((c) => Math.abs(z - c) < 10) || Math.abs(z - L.elevatedRail.z) < 8 || Math.abs(z - L.expressway.z) < 11 || Math.abs(z - L.alley.z) < 3.5;
	const front = L.blocks.frontageOffset;
	const east = poleLine(X, av.zStart - 4, av.zEnd + 4, "z", {
		skip: avSkip,
		step: 22
	});
	const west = poleLine(-X, av.zStart - 12, av.zEnd + 4, "z", {
		skip: avSkip,
		step: 22
	});
	drops(east, (p, dz, y) => [
		front - .02,
		y,
		p.z + dz
	]);
	drops(west, (p, dz, y) => [
		-front + .02,
		y,
		p.z + dz
	]);
	for (let i = 0; i < Math.min(east.length, west.length); i++) {
		const e = east[i];
		const w = west.reduce((best, q) => Math.abs(q.z - e.z) < Math.abs(best.z - e.z) ? q : best, west[0]);
		if (Math.abs(w.z - e.z) > 14) continue;
		if (rng.chance(.65)) wire(e.arms[1][0], w.arms[1][2], .9, .02);
		if (rng.chance(.5)) wire(e.tel, w.tel, 1.2, .035);
	}
	for (let z = av.zStart - 6; z > av.zEnd; z -= rng.range(10, 22)) {
		if (avSkip(z)) continue;
		const y1 = rng.range(7, 13), y2 = y1 + rng.range(-2, 2);
		wire([
			front - .05,
			y1,
			z
		], [
			-front + .05,
			y2,
			z + rng.range(-6, 6)
		], rng.range(.8, 1.8), .02, 12);
	}
	const cs = L.crossStreets;
	for (const c of cz) {
		const zN = c - cs.roadHalfWidth - .6, zS = c + cs.roadHalfWidth + .6;
		for (const sgn of [1, -1]) {
			const xa = sgn * (front + 3), xb = sgn * 125;
			const t1 = poleLine(zN, xa, xb, "x", { step: 26 });
			const t2 = poleLine(zS, xa, xb, "x", { step: 26 });
			drops(t1, (p, dx, y) => [
				p.x + dx,
				y,
				c - cs.roadHalfWidth - cs.sidewalkWidth + .02
			]);
			drops(t2, (p, dx, y) => [
				p.x + dx,
				y,
				c + cs.roadHalfWidth + cs.sidewalkWidth - .02
			]);
			for (let i = 0; i < Math.min(t1.length, t2.length); i++) if (rng.chance(.5)) wire(t1[i].tel, t2[i].tel, .9, .03);
		}
	}
	const A = L.alley, S = A.stairs;
	const zN = A.z - A.width / 2 + .02, zS = A.z + A.width / 2 - .02;
	const gY = (x) => x > S.xStart ? 0 : x < S.xEnd ? S.rise : (S.xStart - x) / (S.xStart - S.xEnd) * S.rise;
	for (let x = A.xStart - 1; x > A.xEnd + 1; x -= rng.range(.6, 1.8)) {
		const y = gY(x) + rng.range(3.4, 10);
		const x2 = x + rng.range(-3, 3);
		wire([
			x,
			y,
			zN
		], [
			x2,
			gY(x2) + rng.range(3.4, 10),
			zS
		], rng.range(.15, .7), rng.chance(.3) ? .03 : .016, 6);
		det(x, zN).box(x, y, zN + .04, .08, .08, .08, ARM);
	}
	for (let k = 0; k < 14; k++) {
		const z = rng.chance(.5) ? zN + rng.range(.05, .6) : zS - rng.range(.05, .6);
		let x = A.xStart - rng.range(0, 6);
		while (x > A.xEnd + 3) {
			const x2 = Math.max(A.xEnd + 1, x - rng.range(4, 9));
			const y1 = gY(x) + 4 + k * .35, y2 = gY(x2) + 4 + k * .35;
			wire([
				x,
				y1,
				z
			], [
				x2,
				y2,
				z + rng.range(-.3, .3)
			], rng.range(.1, .5), .018, 5);
			x = x2;
		}
	}
}
//#endregion
//#region src/systems/buildings/alley.js
var LEAF = new IcosahedronGeometry(.3, 1);
function buildAlley(ctx, lots, B, out) {
	const A = ctx.layout.alley;
	const S = A.stairs;
	const rng = mulberry32(41246);
	const zN = A.z - A.width / 2, zS = A.z + A.width / 2, zc = A.z, w = A.width;
	const fac = (x) => B.get(x, zc, "facade", FACADE_ATTRS);
	const det = (x) => B.get(x, zc, "detail", DETAIL_ATTRS);
	const pave = (x0, x1, y) => {
		fac((x0 + x1) / 2).quad([
			x0,
			y,
			zS
		], [
			x1,
			y,
			zS
		], [
			x1,
			y,
			zN
		], [
			x0,
			y,
			zN
		], [x0, -zS], [x1, -zS], [x1, -zN], [x0, -zN], {
			aWin: [
				.3,
				3,
				3,
				9999
			],
			aWin2: [
				.5,
				.5,
				0,
				4
			],
			aWin3: [
				9999,
				1,
				2.2,
				.4
			]
		}, [
			0,
			1,
			0
		], [
			1,
			0,
			0
		]);
	};
	const xEndWall = A.xEnd;
	pave(S.xStart, A.xStart, .025);
	const stone = trimAttr(1, 1.6, .35, .77);
	const flights = [];
	const midX0 = S.xStart + (S.xEnd - S.xStart) * .45, midX1 = S.xStart + (S.xEnd - S.xStart) * .55;
	flights.push({
		xa: S.xStart,
		xb: midX0,
		ya: 0,
		yb: S.rise / 2
	});
	flights.push({
		xa: midX1,
		xb: S.xEnd,
		ya: S.rise / 2,
		yb: S.rise
	});
	for (const f of flights) {
		const run = Math.abs(f.xb - f.xa), rise = f.yb - f.ya;
		const n = Math.round(rise / .165);
		const tread = run / n, riser = rise / n;
		for (let i = 0; i < n; i++) {
			const x0 = f.xa - i * tread, x1 = x0 - tread;
			const yTop = f.ya + (i + 1) * riser;
			fac(x0).box((x0 + x1) / 2 - .02, yTop / 2, zc, tread + .04, yTop, w, trimAttr(1, 1.6, .3 + rng() * .15, .77 + rng() * .2));
			det(x0).box(x0 - .03, yTop - .01, zc, .05, .025, w - .1, {
				aCol: [
					.12,
					.12,
					.11,
					0
				],
				aPbr: [
					.3,
					.8,
					0,
					.6
				]
			});
		}
		const len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
		const cx = (f.xa + f.xb) / 2, cy = (f.ya + f.yb) / 2 - .15;
		out.colliders.push({
			x: cx,
			y: cy,
			z: zc,
			hx: len / 2,
			hy: .15,
			hz: w / 2,
			rot: {
				x: 0,
				y: 0,
				z: Math.sin(-ang / 2),
				w: Math.cos(-ang / 2)
			}
		});
	}
	fac(midX0).box((midX0 + midX1) / 2, S.rise / 4, zc, midX0 - midX1, S.rise / 2, w, stone);
	out.colliders.push({
		x: (midX0 + midX1) / 2,
		y: S.rise / 4,
		z: zc,
		hx: (midX0 - midX1) / 2,
		hy: S.rise / 4,
		hz: w / 2
	});
	const ux0 = xEndWall, ux1 = S.xEnd;
	fac(ux0).box((ux0 + ux1) / 2, S.rise / 2 - .01, zc, ux1 - ux0, S.rise - .02, w, stone, 0, /* @__PURE__ */ new Set(["py"]));
	pave(ux0, ux1, S.rise);
	out.colliders.push({
		x: (ux0 + ux1) / 2,
		y: S.rise / 2,
		z: zc,
		hx: (ux1 - ux0) / 2,
		hy: S.rise / 2,
		hz: w / 2
	});
	const metal = {
		aCol: [
			.07,
			.07,
			.07,
			0
		],
		aPbr: [
			.3,
			.85,
			0,
			.5
		]
	};
	const yAt = (x) => {
		if (x > S.xStart) return 0;
		if (x > midX0) return (S.xStart - x) / (S.xStart - midX0) * S.rise / 2;
		if (x > midX1) return S.rise / 2;
		if (x > S.xEnd) return S.rise / 2 + (midX1 - x) / (midX1 - S.xEnd) * S.rise / 2;
		return S.rise;
	};
	for (const z of [
		zN + .18,
		zS - .18,
		zc
	]) {
		const pts = [];
		for (let x = S.xStart + .5; x >= S.xEnd - .5; x -= .5) pts.push([
			x,
			yAt(x) + .9,
			z
		]);
		for (let i = 0; i < pts.length - 1; i++) det(pts[i][0]).beam(pts[i], pts[i + 1], .045, metal);
		for (let i = 0; i < pts.length; i += 3) {
			const p = pts[i];
			det(p[0]).beam([
				p[0],
				yAt(p[0]),
				z
			], p, .04, metal);
		}
		if (z === zc) continue;
		for (let i = 0; i < pts.length - 1; i++) det(pts[i][0]).beam([
			pts[i][0],
			pts[i][1] - .45,
			z
		], [
			pts[i + 1][0],
			pts[i + 1][1] - .45,
			z
		], .025, metal);
	}
	for (let x = S.xStart - 1.2; x > S.xEnd + .5; x -= rng.range(1, 2.6)) {
		if (!rng.chance(.6)) continue;
		const z = rng.chance(.5) ? zN + .42 : zS - .42;
		const y = yAt(x + .25);
		const pot = {
			aCol: rng.pick([
				[
					.45,
					.25,
					.15
				],
				[
					.2,
					.2,
					.22
				],
				[
					.6,
					.6,
					.58
				]
			]),
			aPbr: [
				.6,
				0,
				0,
				.6
			]
		};
		pot.aCol = [...pot.aCol, 0];
		det(x).cyl([
			x,
			y,
			z
		], [
			x,
			y + .35,
			z
		], .16, pot, 8);
		for (let k = 0; k < 3; k++) {
			const m = new Matrix4().compose(new Vector3(x + rng.range(-.12, .12), y + .55 + k * .12, z + rng.range(-.1, .1)), new Quaternion().setFromEuler(new Euler(rng() * 3, rng() * 3, 0)), new Vector3(rng.range(.6, 1), rng.range(.6, 1.1), rng.range(.6, 1)));
			det(x).geometry(LEAF, m, {
				aCol: [
					.05,
					.11 + rng() * .07,
					.035,
					0
				],
				aPbr: [
					.45,
					0,
					0,
					.3
				]
			});
		}
	}
	for (const z of [zN + .02, zS - .02]) {
		const x = (midX0 + midX1) / 2;
		const n = z < zc ? 1 : -1;
		det(x).box(x, S.rise / 2 + 1.05, z + n * .01, .9, 2.1, .04, {
			aCol: [
				.35,
				.25,
				.15,
				0
			],
			aPbr: [
				.5,
				0,
				0,
				.6
			]
		});
		det(x).box(x, S.rise / 2 + 2.3, z + n * .1, .22, .12, .18, {
			aCol: [
				1,
				.8,
				.5,
				4
			],
			aPbr: [
				.5,
				0,
				0,
				0
			]
		});
	}
	out.lights.push({
		pos: [
			(midX0 + midX1) / 2,
			S.rise / 2 + 2.6,
			zc
		],
		color: [
			1,
			.75,
			.45
		],
		intensity: 4,
		distance: 8
	});
	const crate = (x, y, z, col) => {
		const r = rng.range(-.3, .3);
		const a = {
			aCol: [...col, .02],
			aPbr: [
				.35,
				0,
				0,
				.5
			]
		};
		for (const [dx, dz] of [
			[-.21, -.16],
			[.21, -.16],
			[-.21, .16],
			[.21, .16]
		]) det(x).box(x + dx, y + .15, z + dz, .03, .3, .03, a, r);
		for (const yy of [
			.02,
			.15,
			.28
		]) {
			det(x).box(x, y + yy, z - .16, .45, .04, .03, a, r);
			det(x).box(x, y + yy, z + .16, .45, .04, .03, a, r);
		}
		det(x).box(x, y + .02, z, .45, .04, .35, a, r);
		det(x).box(x, y + .14, z, .4, .24, .3, {
			aCol: [
				.12,
				.06,
				.02,
				0
			],
			aPbr: [
				.15,
				0,
				0,
				.1
			]
		}, r);
	};
	for (let x = A.xStart - 2; x > A.xEnd + 1; x -= rng.range(1.2, 3.5)) {
		if (x < S.xStart + .5 && x > S.xEnd - .5) continue;
		const y = yAt(x);
		const z = rng.chance(.5) ? zN + .35 : zS - .35;
		const r = rng();
		if (r < .4) {
			const col = rng.pick([
				[
					.7,
					.1,
					.08
				],
				[
					.1,
					.35,
					.15
				],
				[
					.75,
					.6,
					.1
				],
				[
					.15,
					.2,
					.5
				]
			]);
			const n = rng.int(1, 4);
			for (let k = 0; k < n; k++) crate(x, y + k * .3, z, col);
		} else if (r < .6) {
			const bc = rng.pick([
				[
					.12,
					.22,
					.14
				],
				[
					.15,
					.2,
					.35
				],
				[
					.3,
					.3,
					.3
				]
			]);
			det(x).box(x, y + .5, z, .58, .8, .62, {
				aCol: [...bc, 0],
				aPbr: [
					.35,
					.1,
					0,
					.8
				]
			});
			det(x).box(x, y + .93, z + .02, .64, .06, .7, {
				aCol: [
					bc[0] * .8,
					bc[1] * .8,
					bc[2] * .8,
					0
				],
				aPbr: [
					.3,
					.1,
					0,
					.6
				]
			});
			det(x).box(x, y + .85, z - .35, .5, .04, .04, {
				aCol: [
					.05,
					.05,
					.05,
					0
				],
				aPbr: [
					.4,
					0,
					0,
					.3
				]
			});
			for (const dx of [-.22, .22]) det(x).cyl([
				x + dx,
				y + .08,
				z - .25
			], [
				x + dx,
				y + .08,
				z - .33
			], .08, {
				aCol: [
					.03,
					.03,
					.03,
					0
				],
				aPbr: [
					.6,
					0,
					0,
					.2
				]
			}, 8);
			det(x).box(x, y + .55, z + (z < zc ? .315 : -.315), .3, .2, .01, {
				aCol: [
					.9,
					.85,
					.2,
					.05
				],
				aPbr: [
					.4,
					0,
					0,
					.5
				]
			});
		} else if (r < .75) {
			det(x).box(x, y + .2, z, .6, .4, .4, {
				aCol: [
					.33,
					.24,
					.15,
					0
				],
				aPbr: [
					.85,
					0,
					0,
					.7
				]
			});
			det(x).box(x + .1, y + .55, z, .5, .3, .35, {
				aCol: [
					.36,
					.27,
					.17,
					0
				],
				aPbr: [
					.85,
					0,
					0,
					.7
				]
			});
		} else if (r < .88) {
			const m2 = {
				aCol: [
					.05,
					.05,
					.05,
					0
				],
				aPbr: [
					.4,
					.6,
					0,
					.3
				]
			};
			for (const dx of [-.5, .5]) det(x).box(x + dx, y + .33, z, .66, .66, .04, m2);
			det(x).beam([
				x - .5,
				y + .33,
				z
			], [
				x + .1,
				y + .8,
				z
			], .035, {
				aCol: [
					.5,
					.05,
					.05,
					0
				],
				aPbr: [
					.3,
					.5,
					0,
					.3
				]
			});
			det(x).beam([
				x + .1,
				y + .8,
				z
			], [
				x + .5,
				y + .33,
				z
			], .035, {
				aCol: [
					.5,
					.05,
					.05,
					0
				],
				aPbr: [
					.3,
					.5,
					0,
					.3
				]
			});
		} else for (let k = 0; k < 2; k++) det(x).box(x + k * .35, y + .6, z, .3, 1.2, .3, {
			aCol: [
				.6,
				.6,
				.58,
				0
			],
			aPbr: [
				.4,
				.5,
				0,
				.6
			]
		});
	}
}
//#endregion
//#region src/systems/buildings/overlook.js
function buildOverlook(ctx, lots, B, out) {
	const ov = ctx.layout.overlook.position;
	const lot = lots.find((l) => l.overlook);
	if (!lot) return;
	const y = lot.overlook.deckY;
	const x0 = lot.x0 + .5, x1 = lot.x1 - .5;
	const zFront = lot.z0;
	const zEdge = ov[2] - 1.35;
	const fac = B.get(ov[0], ov[2], "facade", FACADE_ATTRS);
	const det = B.get(ov[0], ov[2], "detail", DETAIL_ATTRS);
	const slab = trimAttr(1, 3, .45, .31);
	fac.box((x0 + x1) / 2, y - .2, (zFront + zEdge) / 2, x1 - x0, .4, zFront - zEdge, slab);
	fac.quad([
		x0,
		y + .005,
		zFront
	], [
		x1,
		y + .005,
		zFront
	], [
		x1,
		y + .005,
		zEdge
	], [
		x0,
		y + .005,
		zEdge
	], [x0, -zFront], [x1, -zFront], [x1, -zEdge], [x0, -zEdge], {
		aWin: [
			.2,
			3,
			3,
			9999
		],
		aWin2: [
			.5,
			.5,
			0,
			4
		],
		aWin3: [
			9999,
			7,
			3,
			.4
		]
	}, [
		0,
		1,
		0
	], [
		1,
		0,
		0
	]);
	const steel = {
		aCol: [
			.06,
			.06,
			.065,
			0
		],
		aPbr: [
			.4,
			.8,
			0,
			.5
		]
	};
	for (let x = x0 + .3; x <= x1; x += (x1 - x0 - .6) / 3) {
		det.beam([
			x,
			y - .4,
			zEdge + .3
		], [
			x,
			y - 3.8,
			zFront
		], .18, steel);
		det.beam([
			x,
			y - .45,
			zEdge + .1
		], [
			x,
			y - .45,
			zFront
		], .25, steel);
	}
	out.colliders.push({
		x: (x0 + x1) / 2,
		y: y - .2,
		z: (zFront + zEdge) / 2,
		hx: (x1 - x0) / 2,
		hy: .2,
		hz: (zFront - zEdge) / 2
	});
	const rail = {
		aCol: [
			.035,
			.035,
			.04,
			0
		],
		aPbr: [
			.28,
			.85,
			0,
			.35
		]
	};
	const H = 1.12;
	const edge = [
		[x0 + .05, zFront - .05],
		[x0 + .05, zEdge + .05],
		[x1 - .05, zEdge + .05],
		[x1 - .05, zFront - .05]
	];
	for (let i = 0; i < 3; i++) {
		const [ax, az] = edge[i], [bx, bz] = edge[i + 1];
		det.beam([
			ax,
			y + H,
			az
		], [
			bx,
			y + H,
			bz
		], .075, rail, .06);
		det.beam([
			ax,
			y + H - .07,
			az
		], [
			bx,
			y + H - .07,
			bz
		], .03, rail);
		for (const hh of [.35, .65]) det.beam([
			ax,
			y + hh,
			az
		], [
			bx,
			y + hh,
			bz
		], .028, rail);
		det.beam([
			ax,
			y + .08,
			az
		], [
			bx,
			y + .08,
			bz
		], .06, rail, .12);
		const len = Math.hypot(bx - ax, bz - az);
		const n = Math.ceil(len / 1.4);
		for (let k = 0; k <= n; k++) {
			const t = k / n, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
			det.beam([
				px,
				y,
				pz
			], [
				px,
				y + H,
				pz
			], .055, rail);
		}
		const nb = Math.ceil(len / .14);
		for (let k = 0; k < nb; k++) {
			const t = (k + .5) / nb, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
			det.beam([
				px,
				y + .08,
				pz
			], [
				px,
				y + H - .07,
				pz
			], .014, rail);
		}
		const cx = (ax + bx) / 2, cz = (az + bz) / 2;
		out.colliders.push({
			x: cx,
			y: y + H / 2,
			z: cz,
			hx: Math.max(Math.abs(bx - ax) / 2, .05),
			hy: H / 2,
			hz: Math.max(Math.abs(bz - az) / 2, .05)
		});
	}
	const planter = {
		aCol: [
			.25,
			.25,
			.24,
			0
		],
		aPbr: [
			.7,
			0,
			0,
			.8
		]
	};
	const leaf = {
		aCol: [
			.08,
			.16,
			.06,
			0
		],
		aPbr: [
			.6,
			0,
			0,
			.3
		]
	};
	for (const px of [x0 + .6, x1 - .6]) {
		det.box(px, y + .3, zEdge + .6, .7, .6, .7, planter);
		det.box(px, y + .8, zEdge + .6, .6, .5, .6, leaf);
	}
	det.box(x1 - .5, y + .22, (zFront + zEdge) / 2, .5, .44, 1.8, {
		aCol: [
			.3,
			.2,
			.12,
			0
		],
		aPbr: [
			.5,
			0,
			0,
			.5
		]
	});
	const hx = x0 + 2.2, hz = zFront + 3;
	fac.box(hx, y + 1.4, hz, 3.2, 2.8, 3, trimAttr(lot.wallLayer ?? 1, 3, .5, .6));
	det.box(hx, y + 1.05, hz - 1.51, .95, 2.1, .04, {
		aCol: [
			.3,
			.3,
			.32,
			0
		],
		aPbr: [
			.4,
			.7,
			0,
			.4
		]
	});
	det.box(hx, y + 2.3, hz - 1.6, .3, .12, .15, {
		aCol: [
			1,
			.85,
			.6,
			3
		],
		aPbr: [
			.5,
			0,
			0,
			0
		]
	});
	out.colliders.push({
		x: hx,
		y: y + 1.4,
		z: hz,
		hx: 1.6,
		hy: 1.4,
		hz: 1.5
	});
	out.lights.push({
		pos: [
			hx,
			y + 2.1,
			hz - 2
		],
		color: [
			1,
			.8,
			.55
		],
		intensity: 3,
		distance: 7
	});
}
//#endregion
//#region src/systems/buildings/index.js
async function loadImage(url) {
	const r = await fetch(url);
	if (!r.ok) throw new Error("missing " + url);
	return createImageBitmap(await r.blob());
}
async function buildShopAtlas() {
	const cv = document.createElement("canvas");
	cv.width = cv.height = ATLAS_SIZE;
	const g = cv.getContext("2d");
	g.fillStyle = "#808080";
	g.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
	await Promise.all(Object.entries(ATLAS_SOURCES).map(async ([slot, file]) => {
		try {
			const img = await loadImage("./" + texPath(`textures/buildings/${file}.png`));
			const [x, y, w, h] = SLOTS[slot];
			g.drawImage(img, x, y, w, h);
			img.close?.();
		} catch (e) {
			console.warn("[buildings] atlas slot missing", slot, e.message);
		}
	}));
	const t = new CanvasTexture(fit(cv));
	t.colorSpace = SRGBColorSpace;
	t.anisotropy = 8;
	t.generateMipmaps = true;
	t.minFilter = LinearMipmapLinearFilter;
	t.needsUpdate = true;
	return t;
}
var buildings_default = {
	async init(ctx) {
		const { scene, layout: L, physics } = ctx;
		const t0 = performance.now();
		let wetness = float(1);
		try {
			const w = await __vitePreload(() => import("./wet-Cv_lg_VN.js"), __vite__mapDeps([0,1,2,3]), import.meta.url);
			if (w?.wetUniforms?.wetness) wetness = w.wetUniforms.wetness;
		} catch {}
		const [albedo, normal, interior, shopAtlas] = await Promise.all([
			ctx.assets.texture("textures/buildings/atlas_albedo.png", {
				srgb: true,
				anisotropy: 8
			}),
			ctx.assets.texture("textures/buildings/atlas_normal.png", {
				srgb: false,
				anisotropy: 8
			}),
			ctx.assets.texture("textures/buildings/interior_atlas.png", {
				srgb: true,
				anisotropy: 4
			}),
			buildShopAtlas()
		]);
		const noise = createNoiseTexture(512);
		const mats = {
			facade: createFacadeMaterial({
				albedo,
				normal,
				interior,
				wetness,
				noise
			}),
			detail: createDetailMaterial({
				atlas: shopAtlas,
				wetness,
				noise
			}),
			glass: createGlassMaterial()
		};
		this.mats = mats;
		const { lots } = buildPlan(L);
		const B = new ChunkedBuckets(96);
		const out = {
			colliders: [],
			lights: [],
			facades: [],
			props: null
		};
		for (const lot of lots) buildLotArchitecture(lot, B, out);
		const shops = new ShopBuilder(B, out);
		const OPEN = [
			"izakaya",
			"ramen",
			"bar",
			"boutique",
			"konbini",
			"izakaya",
			"ramen"
		];
		let prev = null;
		for (const lot of lots) for (const f of lot.fronts) {
			if (!(f.shop && lot.detail === "hi" && f.baseY >= 0)) continue;
			const cx = (lot.x0 + lot.x1) / 2, cz = (lot.z0 + lot.z1) / 2;
			let type = null;
			if (f.district === "avenue" && lot.x1 <= -9 && lot.z0 < 26 && lot.z1 > 18) type = "ramen";
			else if (prev && prev.closed && Math.hypot(prev.x - cx, prev.z - cz) < 16) type = OPEN[lot.id % OPEN.length];
			f.shopType = shops.build(lot, f, { type });
			prev = {
				x: cx,
				z: cz,
				closed: f.shopType === "shutter" || f.shopType === "lobby"
			};
		}
		const inst = await buildProps(ctx, lots, B, out, { wetness });
		buildAlley(ctx, lots, B, out);
		buildOverlook(ctx, lots, B, out);
		buildCables(ctx, lots, B, out);
		const group = new Group();
		group.name = "buildings";
		let tris = 0, meshes = 0;
		for (const b of B.map.values()) {
			const geo = b.build();
			if (!geo) continue;
			const mesh = new Mesh(geo, mats[b.matKey]);
			mesh.matrixAutoUpdate = false;
			mesh.receiveShadow = true;
			mesh.castShadow = false;
			if (b.matKey === "glass") mesh.renderOrder = 2;
			group.add(mesh);
			tris += geo.index.count / 3;
			meshes++;
		}
		for (const m of inst) group.add(m);
		scene.add(group);
		this.group = group;
		const kept = [];
		const cand = out.lights.filter((l) => !l.minor).sort((a, b) => b.intensity - a.intensity);
		for (const l of cand) {
			if (kept.some((k) => (k.pos[0] - l.pos[0]) ** 2 + (k.pos[1] - l.pos[1]) ** 2 + (k.pos[2] - l.pos[2]) ** 2 < 121)) continue;
			kept.push(l);
		}
		out.lights = kept;
		for (const l of out.lights) {
			const pl = new PointLight(new Color(...l.color), l.intensity, l.distance, 2);
			pl.position.set(...l.pos);
			pl.castShadow = false;
			group.add(pl);
		}
		if (physics?.world && physics.RAPIER) {
			const { RAPIER, world } = physics;
			for (const c of out.colliders) {
				const d = RAPIER.ColliderDesc.cuboid(c.hx, c.hy, c.hz).setTranslation(c.x, c.y, c.z);
				if (c.rotY) d.setRotation({
					x: 0,
					y: Math.sin(c.rotY / 2),
					z: 0,
					w: Math.cos(c.rotY / 2)
				});
				if (c.rot) d.setRotation(c.rot);
				world.createCollider(d);
			}
		}
		const facades = [];
		for (const lot of lots) for (const f of lot.fronts) {
			const fr = sideFrame(lot.overhang && f.side === lot.overhangSide ? lot.volumes[1] : lot.volumes[0], f.side, 0);
			const baseY = f.baseY > 0 ? f.baseY : 0;
			const height = lot.h - baseY;
			const center = new Vector3(fr.origin[0] + fr.right[0] * fr.width / 2, baseY + height / 2, fr.origin[2] + fr.right[2] * fr.width / 2);
			facades.push({
				center,
				normal: new Vector3(...fr.normal),
				right: new Vector3(...fr.right),
				width: fr.width,
				height,
				floors: lot.floors,
				floorHeight: lot.floorH,
				district: f.district,
				shopfront: !!f.shopType,
				baseY,
				groundFloorHeight: lot.groundH,
				shopType: f.shopType || null,
				lane: !!f.lane,
				detail: lot.detail,
				style: lot.style,
				lotId: lot.id,
				overhang: lot.overhang && f.side === lot.overhangSide ? lot.overhang : 0,
				fasciaY: baseY + lot.groundH - .45,
				totalHeight: lot.h
			});
		}
		ctx.api.buildings = {
			facades,
			lots,
			group
		};
		console.log(`[buildings] ${lots.length} lots, ${facades.length} facades, ${meshes} meshes, ${(tris / 1e6).toFixed(2)}M tris, ${out.lights.length} lights, ${out.colliders.length} colliders, ${(performance.now() - t0).toFixed(0)}ms`);
	},
	update() {}
};
//#endregion
export { buildings_default as default };
