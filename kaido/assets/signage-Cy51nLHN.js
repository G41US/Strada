const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./BufferGeometryUtils-C1n_4ejS.js","./BufferGeometryUtils-CZtzgo-3.js","./three.core-BxItva8t.js"])))=>i.map(i=>d[i]);
import { Cn as MeshStandardNodeMaterial, E as cos, F as exp, Gt as sin, H as hash, I as float, Jt as step, Kt as smoothstep, L as floor, N as dot, R as fract, S as clamp, Ut as select, X as length, Zt as texture, at as min, b as cameraPosition, dn as vec4, h as attribute, jt as positionWorld, kt as positionLocal, ln as vec2, ot as mix, rn as uniform, rt as max, sn as uv, u as abs, un as vec3, xn as MeshBasicNodeMaterial, yt as normalWorld } from "./three.tsl-Dun_zG8i.js";
import { n as fit } from "./mobile-BZYqmOby.js";
import { Ha as Uint32BufferAttribute, Hn as LinearMipmapLinearFilter, L as CanvasTexture, Lt as Float32BufferAttribute, Nr as PointLight, Qi as SRGBColorSpace, Rn as LinearFilter, Tn as LatheGeometry, U as Color, V as ClampToEdgeWrapping, Va as Uint16BufferAttribute, Wr as Quaternion, ar as Mesh, ct as CylinderGeometry, ia as ShapeGeometry, ir as Matrix4, j as BufferGeometry, jr as PlaneGeometry, no as Vector3, ra as Shape, rr as Matrix3, to as Vector2, tr as MathUtils } from "./three.core-BxItva8t.js";
import { t as __vitePreload } from "./preload-helper-pLTTlFDv.js";
//#region src/systems/signage/util.js
function mulberry32(seed) {
	let a = seed >>> 0;
	const f = () => {
		a = a + 1831565813 >>> 0;
		let t = a;
		t = Math.imul(t ^ t >>> 15, t | 1);
		t ^= t + Math.imul(t ^ t >>> 7, t | 61);
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
	f.range = (lo, hi) => lo + (hi - lo) * f();
	f.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
	f.pick = (arr) => arr[Math.floor(f() * arr.length) % arr.length];
	f.chance = (p) => f() < p;
	f.weighted = (items) => {
		let s = 0;
		for (const [, w] of items) s += w;
		let r = f() * s;
		for (const [v, w] of items) {
			r -= w;
			if (r <= 0) return v;
		}
		return items[items.length - 1][0];
	};
	return f;
}
var NEON = {
	magenta: [
		1,
		.08,
		.55
	],
	pink: [
		1,
		.25,
		.6
	],
	hotpink: [
		1,
		.05,
		.35
	],
	cyan: [
		.05,
		.85,
		1
	],
	ice: [
		.45,
		.85,
		1
	],
	blue: [
		.12,
		.35,
		1
	],
	violet: [
		.55,
		.15,
		1
	],
	purple: [
		.75,
		.1,
		1
	],
	red: [
		1,
		.06,
		.04
	],
	amber: [
		1,
		.45,
		.08
	],
	orange: [
		1,
		.3,
		.03
	],
	warm: [
		1,
		.7,
		.35
	],
	yellow: [
		1,
		.8,
		.15
	],
	lime: [
		.45,
		1,
		.12
	],
	green: [
		.1,
		1,
		.45
	],
	white: [
		.95,
		.95,
		1
	]
};
var NEON_WEIGHTS = [
	["magenta", 5],
	["pink", 3],
	["hotpink", 2],
	["cyan", 5],
	["ice", 2],
	["blue", 2],
	["violet", 3],
	["purple", 2],
	["red", 4],
	["amber", 3],
	["orange", 2],
	["warm", 2],
	["yellow", 1],
	["lime", .6],
	["green", .6],
	["white", 1]
];
//#endregion
//#region src/systems/signage/facades.js
var UP$4 = new Vector3(0, 1, 0);
function mk(center, normal, width, height, district, shopfront, floorHeight = 3.4) {
	const n = normal.clone().normalize();
	return {
		center,
		normal: n,
		right: new Vector3().crossVectors(UP$4, n).normalize(),
		width,
		height,
		floors: Math.max(1, Math.floor(height / floorHeight)),
		floorHeight,
		district,
		shopfront,
		virtual: true
	};
}
function alleyGroundY(L, x) {
	const s = L.alley.stairs;
	if (x > s.xStart) return 0;
	if (x < s.xEnd) return s.rise;
	return s.rise * (s.xStart - x) / (s.xStart - s.xEnd);
}
function virtualFacades(L) {
	const rnd = mulberry32(9137);
	const out = [];
	const av = L.avenue, cs = L.crossStreets, B = L.blocks;
	const fx = av.x + B.frontageOffset;
	const cuts = [
		av.zStart,
		...cs.zs.flatMap((z) => [z + cs.roadHalfWidth + cs.sidewalkWidth, z - cs.roadHalfWidth - cs.sidewalkWidth]),
		av.zEnd
	];
	for (let i = 0; i < cuts.length; i += 2) {
		const z0 = cuts[i], z1 = cuts[i + 1];
		for (const side of [-1, 1]) {
			let z = z0;
			while (z > z1 + 4) {
				let w = rnd.range(8, 18);
				if (z - w < z1) w = z - z1;
				const zc = z - w / 2;
				if (side < 0 && Math.abs(zc - L.alley.z) < w / 2 + L.alley.width / 2) {
					z -= w;
					continue;
				}
				const h = rnd.range(B.minHeight, B.maxHeight);
				out.push(mk(new Vector3(side * fx, h / 2, zc), new Vector3(-side, 0, 0), w, h, "avenue", true));
				z -= w;
			}
		}
	}
	for (const zc of cs.zs) for (const sz of [-1, 1]) {
		const fz = zc + sz * (cs.roadHalfWidth + cs.sidewalkWidth);
		for (const [xa, xb] of [[cs.xStart, -fx], [fx, cs.xEnd]]) {
			let x = xa;
			while (x < xb - 4) {
				let w = rnd.range(9, 20);
				if (x + w > xb) w = xb - x;
				const h = rnd.range(B.minHeight, B.maxHeight * .8);
				out.push(mk(new Vector3(x + w / 2, h / 2, fz), new Vector3(0, 0, -sz), w, h, "cross", true));
				x += w;
			}
		}
	}
	const al = L.alley;
	for (const sz of [-1, 1]) {
		const fz = al.z + sz * al.width / 2;
		let x = al.xStart;
		while (x > al.xEnd + 3) {
			let w = rnd.range(5, 10);
			if (x - w < al.xEnd) w = x - al.xEnd;
			const xc = x - w / 2;
			const gy = alleyGroundY(L, xc);
			const h = rnd.range(8, 22);
			out.push(mk(new Vector3(xc, gy + h / 2, fz), new Vector3(0, 0, -sz), w, h, "alley", true, 3));
			x -= w;
		}
	}
	for (let z = 30; z > -480; z -= 16) {
		if (cs.zs.some((c) => Math.abs(c - (z - 8)) < 10)) continue;
		const h = rnd.range(14, 40);
		out.push(mk(new Vector3(L.promenade.xMin - 2, h / 2, z - 8), new Vector3(1, 0, 0), 15, h, "river", rnd() < .5));
	}
	return out;
}
function getFacades(ctx) {
	const real = ctx.api?.buildings?.facades;
	if (Array.isArray(real) && real.length > 20) return real.map((f) => {
		const n = f.normal.clone().normalize();
		const right = f.right ? f.right.clone().normalize() : new Vector3().crossVectors(UP$4, n).normalize();
		return {
			...f,
			normal: n,
			right,
			floorHeight: f.floorHeight || 3.4,
			floors: f.floors || Math.floor(f.height / 3.4)
		};
	});
	console.log("[signage] buildings.facades not available — using virtual facades from LAYOUT");
	return virtualFacades(ctx.layout);
}
//#endregion
//#region src/systems/signage/atlas.js
var FONTS = {
	goth: "\"Yu Gothic\", \"YuGothic\", \"Meiryo\", sans-serif",
	meiryo: "\"Meiryo\", \"Yu Gothic\", sans-serif",
	msgoth: "\"MS Gothic\", \"Yu Gothic\", monospace",
	mincho: "\"Yu Mincho\", \"MS Mincho\", serif",
	bahn: "\"Bahnschrift\", \"Arial Narrow\", sans-serif",
	script: "\"Segoe Script\", \"Brush Script MT\", cursive",
	impact: "Impact, \"Arial Black\", sans-serif",
	arial: "\"Arial Black\", Arial, sans-serif"
};
async function loadFonts() {
	const tries = [
		"300 64px \"Yu Gothic\"",
		"700 64px \"Yu Gothic\"",
		"400 64px \"Meiryo\"",
		"700 64px \"Meiryo\"",
		"400 64px \"MS Gothic\"",
		"400 64px \"Yu Mincho\"",
		"700 64px \"Bahnschrift\"",
		"400 64px \"Segoe Script\"",
		"400 64px Impact",
		"900 64px \"Arial Black\""
	];
	try {
		await Promise.all(tries.map((f) => document.fonts.load(f, "ラーメンABC居酒屋")));
	} catch (e) {}
}
var Packer = class {
	constructor(size, pad = 6) {
		this.S = size;
		this.pad = pad;
		this.x = 0;
		this.y = 0;
		this.rowH = 0;
	}
	alloc(w, h) {
		w = Math.ceil(w);
		h = Math.ceil(h);
		const p = this.pad;
		if (this.x + w + p > this.S) {
			this.x = 0;
			this.y += this.rowH + p;
			this.rowH = 0;
		}
		if (this.y + h + p > this.S) return null;
		const r = {
			x: this.x + p,
			y: this.y + p,
			w,
			h
		};
		this.x += w + p;
		this.rowH = Math.max(this.rowH, h + p);
		r.uv = [
			r.x / this.S,
			1 - (r.y + r.h) / this.S,
			(r.x + r.w) / this.S,
			1 - r.y / this.S
		];
		return r;
	}
};
function mkCanvas(w, h) {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	return c;
}
function layoutText(it) {
	const out = [];
	const chars = [...it.text];
	if (it.vertical) {
		const step = it.size * (it.spacing ?? 1.06);
		const total = step * chars.length;
		let y = it.y - total / 2 + step / 2;
		for (const ch of chars) {
			const rot = ch === "ー" || ch === "-" || ch === "〜" || ch === "…" ? Math.PI / 2 : 0;
			const small = "ャュョッァィゥェォゃゅょっぁぃぅぇぉ".includes(ch);
			out.push({
				...it,
				ch,
				x: it.x + (small ? it.size * .1 : 0),
				y: y - (small ? it.size * .1 : 0),
				rot,
				sz: small ? it.size * .8 : it.size
			});
			y += step;
		}
	} else {
		const g = mkCanvas(8, 8).getContext("2d");
		g.font = `${it.weight || 700} ${it.size}px ${it.font}`;
		const track = it.track ?? 0;
		const widths = chars.map((c) => g.measureText(c).width);
		const total = widths.reduce((a, b) => a + b, 0) + track * it.size * (chars.length - 1);
		const sx = Math.min(1, (it.maxW || 1e9) / total);
		let x = it.x - total * sx / 2;
		chars.forEach((ch, i) => {
			out.push({
				...it,
				ch,
				x: x + widths[i] * sx / 2,
				y: it.y,
				rot: 0,
				sz: it.size,
				sx
			});
			x += (widths[i] + track * it.size) * sx;
		});
	}
	return out;
}
function drawGlyph(g, d, style, lw) {
	g.save();
	g.translate(d.x, d.y);
	if (d.rot) g.rotate(d.rot);
	if (d.sx && d.sx < 1) g.scale(d.sx, 1);
	g.font = `${d.weight || 700} ${d.sz}px ${d.font}`;
	g.textAlign = "center";
	g.textBaseline = "alphabetic";
	const m = g.measureText(d.ch);
	const yo = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
	if (style === "stroke") {
		g.lineWidth = lw;
		g.lineJoin = "round";
		g.lineCap = "round";
		g.strokeText(d.ch, 0, yo);
	} else {
		g.fillText(d.ch, 0, yo);
		if (lw > 0) {
			g.lineWidth = lw;
			g.lineJoin = "round";
			g.strokeText(d.ch, 0, yo);
		}
	}
	g.restore();
}
function roundRect(g, x, y, w, h, r) {
	g.beginPath();
	g.moveTo(x + r, y);
	g.lineTo(x + w - r, y);
	g.quadraticCurveTo(x + w, y, x + w, y + r);
	g.lineTo(x + w, y + h - r);
	g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	g.lineTo(x + r, y + h);
	g.quadraticCurveTo(x, y + h, x, y + h - r);
	g.lineTo(x, y + r);
	g.quadraticCurveTo(x, y, x + r, y);
	g.closePath();
}
var NeonAtlas = class {
	constructor(size = 4096) {
		this.S = size;
		this.canvas = mkCanvas(size, size);
		this.g = this.canvas.getContext("2d");
		this.g.fillStyle = "#000";
		this.g.fillRect(0, 0, size, size);
		this.packer = new Packer(size, 4);
		this.tmp = mkCanvas(1024, 2048);
	}
	add(spec) {
		const r = this.packer.alloc(spec.w, spec.h);
		if (!r) {
			console.warn("[signage] neon atlas full");
			return null;
		}
		const draws = [];
		let seg = 0;
		for (const it of spec.items) if (it.type === "text") for (const d of layoutText(it)) draws.push({
			kind: "glyph",
			d,
			seg: ++seg,
			it
		});
		else draws.push({
			kind: it.type,
			it,
			seg: ++seg
		});
		const T = this.tmp;
		if (T.width < spec.w || T.height < spec.h) {
			T.width = Math.max(T.width, spec.w);
			T.height = Math.max(T.height, spec.h);
		}
		const t = T.getContext("2d");
		const layer = (color, lwMul, segColor) => {
			t.setTransform(1, 0, 0, 1, 0, 0);
			t.clearRect(0, 0, T.width, T.height);
			for (const dr of draws) {
				const c = segColor ? `rgb(0,0,${dr.seg * 47 % 250 + 4})` : color;
				t.fillStyle = c;
				t.strokeStyle = c;
				const it = dr.it;
				const lw = (it.lw || 4) * lwMul;
				if (dr.kind === "glyph") drawGlyph(t, dr.d, it.style || "fill", it.style === "stroke" ? lw : lwMul > 1 ? lw * .5 : 0);
				else if (dr.kind === "rect") {
					t.lineWidth = lw;
					roundRect(t, it.x, it.y, it.w, it.h, it.r || 0);
					t.stroke();
				} else if (dr.kind === "path") {
					t.lineWidth = lw;
					t.lineJoin = "round";
					t.lineCap = "round";
					t.beginPath();
					it.pts.forEach(([x, y], i) => i ? t.lineTo(x, y) : t.moveTo(x, y));
					if (it.closed) t.closePath();
					t.stroke();
				} else if (dr.kind === "circle") {
					t.lineWidth = lw;
					t.beginPath();
					t.arc(it.x, it.y, it.r, 0, Math.PI * 2);
					t.stroke();
				}
			}
		};
		const g = this.g;
		const blit = (filter) => {
			g.save();
			g.beginPath();
			g.rect(r.x, r.y, r.w, r.h);
			g.clip();
			g.globalCompositeOperation = "lighter";
			g.filter = filter;
			g.drawImage(T, 0, 0, spec.w, spec.h, r.x, r.y, spec.w, spec.h);
			g.restore();
		};
		const lw0 = spec.items.reduce((a, it) => Math.max(a, it.lw || 4), 4);
		layer("#ff0000", 1, false);
		blit(`blur(${Math.max(.8, lw0 * .28)}px)`);
		layer("#00ff00", 1.6, false);
		blit(`blur(${lw0 * 4}px) brightness(1.6)`);
		blit(`blur(${lw0 * 1.2}px) brightness(0.6)`);
		layer(null, 2.4, true);
		blit("none");
		return r;
	}
	texture() {
		const t = new CanvasTexture(fit(this.canvas));
		t.colorSpace = "";
		t.anisotropy = 8;
		t.generateMipmaps = true;
		t.minFilter = LinearMipmapLinearFilter;
		t.magFilter = LinearFilter;
		return t;
	}
};
var ColorAtlas = class {
	constructor(size = 4096) {
		this.S = size;
		this.canvas = mkCanvas(size, size);
		this.g = this.canvas.getContext("2d");
		this.g.fillStyle = "#000";
		this.g.fillRect(0, 0, size, size);
		this.packer = new Packer(size, 4);
	}
	add(w, h, draw) {
		const r = this.packer.alloc(w, h);
		if (!r) {
			console.warn("[signage] color atlas full");
			return null;
		}
		const g = this.g;
		g.save();
		g.translate(r.x, r.y);
		g.beginPath();
		g.rect(0, 0, r.w, r.h);
		g.clip();
		draw(g, r.w, r.h);
		g.restore();
		return r;
	}
	image(img, sx, sy, sw, sh, w, h) {
		return this.add(w, h, (g) => g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h));
	}
	texture() {
		const t = new CanvasTexture(fit(this.canvas));
		t.colorSpace = SRGBColorSpace;
		t.anisotropy = 8;
		t.generateMipmaps = true;
		t.minFilter = LinearMipmapLinearFilter;
		t.magFilter = LinearFilter;
		return t;
	}
};
function fitText(g, text, font, weight, maxW, maxH) {
	let size = maxH;
	g.font = `${weight} ${size}px ${font}`;
	const w = g.measureText(text).width;
	if (w > maxW) size = size * maxW / w;
	g.font = `${weight} ${size}px ${font}`;
	return size;
}
function textCentered(g, text, x, y, font, weight, maxW, maxH, fill, stroke = null, lw = 0) {
	const size = fitText(g, text, font, weight, maxW, maxH);
	g.textAlign = "center";
	g.textBaseline = "alphabetic";
	const m = g.measureText(text);
	const yo = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
	if (stroke) {
		g.lineWidth = lw;
		g.strokeStyle = stroke;
		g.lineJoin = "round";
		g.strokeText(text, x, y + yo);
	}
	g.fillStyle = fill;
	g.fillText(text, x, y + yo);
	return size;
}
function textVertical(g, text, x, y0, y1, font, weight, maxW, fill, stroke = null, lw = 0) {
	const chars = [...text];
	const avail = y1 - y0;
	const size = Math.min(maxW, avail / chars.length / 1.04);
	const step = avail / chars.length;
	g.textAlign = "center";
	g.textBaseline = "alphabetic";
	chars.forEach((ch, i) => {
		const cy = y0 + step * (i + .5);
		g.save();
		g.translate(x, cy);
		if (ch === "ー" || ch === "-") g.rotate(Math.PI / 2);
		g.font = `${weight} ${size}px ${font}`;
		const m = g.measureText(ch);
		const yo = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
		if (stroke) {
			g.lineWidth = lw;
			g.strokeStyle = stroke;
			g.lineJoin = "round";
			g.strokeText(ch, 0, yo);
		}
		g.fillStyle = fill;
		g.fillText(ch, 0, yo);
		g.restore();
	});
}
//#endregion
//#region src/systems/signage/library.js
var JP_V = [
	"ラーメン",
	"カラオケ",
	"居酒屋",
	"やきとり",
	"飲み屋",
	"ネオン",
	"薬",
	"質",
	"ホテル",
	"カフェ",
	"パチンコ",
	"寿司",
	"酒場",
	"麻雀",
	"占い",
	"焼肉",
	"ゲーム",
	"喫茶",
	"電脳",
	"夜市",
	"スナック",
	"クラブ",
	"バー",
	"餃子",
	"うどん",
	"質屋",
	"マッサージ",
	"漫画喫茶",
	"中華",
	"銭湯",
	"本日開店",
	"整骨院",
	"立呑み",
	"串カツ"
];
var LAT_V = [
	"BAR",
	"HOTEL",
	"CLUB",
	"SUSHI",
	"SAKE",
	"GAME"
];
var H_TXT = [
	"NEON",
	"IZAKAYA",
	"HOTEL",
	"KARAOKE",
	"BAR",
	"OPEN 24H",
	"SUSHI",
	"NOODLES",
	"PACHINKO",
	"ARCADE",
	"LIQUOR",
	"CLUB NOVA",
	"RAMEN",
	"CYBER CAFE",
	"SAKE",
	"GAME CENTER",
	"ネットカフェ",
	"カラオケ館",
	"焼肉 牛角",
	"居酒屋 鳥貴",
	"HOSTEL",
	"MOTEL",
	"DRUGS",
	"24H",
	"ROBOTICA",
	"TOKYO NIGHTS",
	"LUCKY",
	"ホテル 夢"
];
var SCRIPT_TXT = [
	"Bar",
	"Open",
	"Love",
	"Sushi",
	"Cafe",
	"Dreams",
	"Neon",
	"Night"
];
var PXM = 190;
async function buildLibrary(images) {
	await loadFonts();
	const NA = new NeonAtlas(4096);
	const CA = new ColorAtlas(4096);
	const rnd = mulberry32(4242);
	const L = {
		neonV: [],
		neonH: [],
		neonIcon: [],
		chanH: [],
		boxV: [],
		boxH: [],
		boxSq: [],
		posters: [],
		screens: [],
		tenant: [],
		misc: {}
	};
	const put = (arr, rect, mode, extra = {}) => {
		if (rect) {
			const d = {
				rect,
				mode,
				aspect: rect.w / rect.h,
				natural: [rect.w / PXM, rect.h / PXM],
				...extra
			};
			arr.push(d);
			return d;
		}
		return null;
	};
	const vlist = [...JP_V, ...LAT_V];
	vlist.forEach((txt, i) => {
		const chars = [...txt].length;
		const W = 160, size = chars > 4 ? 92 : 108, step = size * 1.08;
		const H = Math.round(chars * step + 84);
		const outline = rnd() < .4;
		const font = rnd.pick([
			FONTS.goth,
			FONTS.meiryo,
			FONTS.goth,
			FONTS.mincho
		]);
		const items = [{
			type: "text",
			text: txt,
			x: W / 2,
			y: H / 2,
			size,
			font,
			weight: outline ? 800 : 300,
			vertical: true,
			style: outline ? "stroke" : "fill",
			lw: outline ? 5 : 5
		}];
		if (rnd() < .75) items.push({
			type: "rect",
			x: 14,
			y: 14,
			w: 132,
			h: H - 28,
			r: 20,
			lw: 5
		});
		if (rnd() < .3) items.push({
			type: "rect",
			x: 26,
			y: 26,
			w: 108,
			h: H - 52,
			r: 10,
			lw: 4
		});
		put(L.neonV, NA.add({
			w: W,
			h: H,
			items
		}), 0, { text: txt });
	});
	{
		const W = 230, size = 150, H = 1212;
		const items = [
			{
				type: "text",
				text: "ネオン",
				x: W / 2,
				y: 294,
				size,
				font: FONTS.goth,
				weight: 300,
				vertical: true,
				style: "fill",
				lw: 6
			},
			{
				type: "text",
				text: "NEON",
				x: W / 2,
				y: 840,
				size: size * .92,
				font: FONTS.bahn,
				weight: 300,
				vertical: true,
				style: "fill",
				lw: 6
			},
			{
				type: "rect",
				x: 16,
				y: 16,
				w: 198,
				h: 1180,
				r: 30,
				lw: 7
			}
		];
		L.misc.neonOverlook = put([], NA.add({
			w: W,
			h: Math.round(H),
			items
		}), 0, { text: "ネオンNEON" });
	}
	H_TXT.forEach((txt) => {
		const isJP = /[^\x00-\x7f]/.test(txt);
		const size = 96;
		const font = isJP ? FONTS.goth : rnd.pick([
			FONTS.bahn,
			FONTS.arial,
			FONTS.bahn,
			FONTS.impact
		]);
		const g = document.createElement("canvas").getContext("2d");
		g.font = `700 ${size}px ${font}`;
		const tw = g.measureText(txt).width * 1.08;
		const W = Math.min(1100, Math.round(tw + 90)), H = 172;
		const outline = rnd() < .55;
		const items = [{
			type: "text",
			text: txt,
			x: W / 2,
			y: H / 2,
			size,
			font,
			weight: outline ? 700 : 300,
			style: outline ? "stroke" : "fill",
			lw: 5,
			maxW: W - 76,
			track: .05
		}];
		if (rnd() < .6) items.push({
			type: "rect",
			x: 12,
			y: 12,
			w: W - 24,
			h: 148,
			r: 30,
			lw: 5
		});
		put(L.neonH, NA.add({
			w: W,
			h: H,
			items
		}), 0, { text: txt });
	});
	SCRIPT_TXT.forEach((txt) => {
		const W = 460, H = 220;
		const items = [{
			type: "text",
			text: txt,
			x: W / 2,
			y: 118,
			size: 126,
			font: FONTS.script,
			weight: 400,
			style: "fill",
			lw: 6,
			maxW: 400
		}];
		if (rnd() < .5) items.push({
			type: "path",
			pts: [[60, 170], [400, 170]],
			lw: 7
		});
		put(L.neonH, NA.add({
			w: W,
			h: H,
			items
		}), 0, {
			text: txt,
			script: true
		});
	});
	{
		const W = 400, H = 400;
		put(L.neonIcon, NA.add({
			w: W,
			h: H,
			items: [
				{
					type: "path",
					pts: [
						[90, 90],
						[310, 90],
						[200, 220],
						[90, 90]
					],
					lw: 9,
					closed: true
				},
				{
					type: "path",
					pts: [[200, 220], [200, 320]],
					lw: 9
				},
				{
					type: "path",
					pts: [[140, 325], [260, 325]],
					lw: 9
				},
				{
					type: "circle",
					x: 270,
					y: 80,
					r: 26,
					lw: 8
				},
				{
					type: "path",
					pts: [[200, 160], [300, 50]],
					lw: 6
				}
			]
		}), 0, { text: "cocktail" });
		const heart = [];
		const hp = [];
		for (let i = 0; i <= 64; i++) {
			const t = i / 64 * Math.PI * 2;
			const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
			hp.push([200 + x * 9.5, 190 - y * 9.5]);
		}
		heart.push({
			type: "path",
			pts: hp,
			lw: 10,
			closed: true
		});
		heart.push({
			type: "path",
			pts: hp.map(([x, y]) => [200 + (x - 200) * .72, 190 + (y - 190) * .72]),
			lw: 7,
			closed: true
		});
		put(L.neonIcon, NA.add({
			w: W,
			h: H,
			items: heart
		}), 0, { text: "heart" });
		const arrow = [];
		for (let k = 0; k < 4; k++) arrow.push({
			type: "path",
			pts: [
				[60 + k * 80, 110],
				[120 + k * 80, 200],
				[60 + k * 80, 290]
			],
			lw: 12
		});
		put(L.neonIcon, NA.add({
			w: W,
			h: H,
			items: arrow
		}), 0, {
			text: "arrow",
			chase: true
		});
		put(L.neonIcon, NA.add({
			w: W,
			h: H,
			items: [
				{
					type: "path",
					pts: [
						[150, 300],
						[150, 90],
						[290, 60],
						[290, 270]
					],
					lw: 10
				},
				{
					type: "circle",
					x: 120,
					y: 300,
					r: 32,
					lw: 10
				},
				{
					type: "circle",
					x: 260,
					y: 272,
					r: 32,
					lw: 10
				}
			]
		}), 0, { text: "note" });
		const eye = [];
		const ep = [];
		for (let i = 0; i <= 48; i++) {
			const t = i / 48 * Math.PI * 2;
			ep.push([200 + Math.cos(t) * 160, 200 + Math.sin(t) * 80 * Math.abs(Math.sin(t)) ** .3 * Math.sign(Math.sin(t))]);
		}
		eye.push({
			type: "path",
			pts: ep,
			lw: 9,
			closed: true
		}, {
			type: "circle",
			x: 200,
			y: 200,
			r: 44,
			lw: 9
		}, {
			type: "circle",
			x: 200,
			y: 200,
			r: 12,
			lw: 9
		});
		put(L.neonIcon, NA.add({
			w: W,
			h: H,
			items: eye
		}), 0, { text: "eye" });
	}
	[
		"KAZE TECH",
		"HOTEL",
		"ARASAKA",
		"MIRAI",
		"未来",
		"NEON",
		"ROBOTICA",
		"カラオケ",
		"TOKYO",
		"SAKURA BANK",
		"電脳",
		"KAIDO"
	].forEach((txt) => {
		const isJP = /[^\x00-\x7f]/.test(txt);
		const size = 150;
		const font = isJP ? FONTS.goth : FONTS.bahn;
		const g = document.createElement("canvas").getContext("2d");
		g.font = `700 ${size}px ${font}`;
		const W = Math.min(1600, Math.round(g.measureText(txt).width * 1.12 + 60)), H = 210;
		put(L.chanH, NA.add({
			w: W,
			h: H,
			items: [{
				type: "text",
				text: txt,
				x: W / 2,
				y: H / 2,
				size,
				font,
				weight: 700,
				style: "fill",
				lw: 4,
				maxW: W - 60,
				track: .08
			}]
		}), 4, { text: txt });
	});
	if (images.lightbox) {
		const im = images.lightbox, cw = im.width / 4, ch = im.height / 2;
		for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) put(L.boxSq, CA.image(im, i * cw + 6, j * ch + 6, cw - 12, ch - 12, 360, 360), 1, { text: "lb" + (j * 4 + i) });
	}
	const schemes = [
		{
			bg: "#f4f1ea",
			fg: "#d0101a",
			band: "#d0101a"
		},
		{
			bg: "#fff6d0",
			fg: "#101010",
			band: "#e02020"
		},
		{
			bg: "#ffd400",
			fg: "#151515",
			band: "#151515"
		},
		{
			bg: "#ffffff",
			fg: "#1840c0",
			band: "#1840c0"
		},
		{
			bg: "#d8102a",
			fg: "#ffffff",
			band: "#ffe060"
		},
		{
			bg: "#151515",
			fg: "#ffd030",
			band: "#ffd030"
		},
		{
			bg: "#1a2a8a",
			fg: "#ffffff",
			band: "#40d0ff"
		},
		{
			bg: "#ff5a9a",
			fg: "#ffffff",
			band: "#ffffff"
		},
		{
			bg: "#20a050",
			fg: "#ffffff",
			band: "#ffffff"
		},
		{
			bg: "#ffffff",
			fg: "#111111",
			band: "#ff7a00"
		},
		{
			bg: "#6a1ab0",
			fg: "#ffffff",
			band: "#ff60d0"
		},
		{
			bg: "#f07010",
			fg: "#ffffff",
			band: "#ffffff"
		}
	];
	vlist.slice(0, 30).forEach((txt, i) => {
		const s = schemes[i % schemes.length];
		const chars = [...txt].length;
		const W = 150, H = Math.max(320, Math.round(chars * 120 + 90));
		put(L.boxV, CA.add(W, H, (g) => {
			const gr = g.createLinearGradient(0, 0, W, 0);
			gr.addColorStop(0, s.bg);
			gr.addColorStop(.5, s.bg);
			gr.addColorStop(1, s.bg);
			g.fillStyle = gr;
			g.fillRect(0, 0, W, H);
			g.fillStyle = s.band;
			g.fillRect(0, 0, W, 26);
			g.fillRect(0, H - 26, W, 26);
			g.strokeStyle = s.band;
			g.lineWidth = 4;
			g.strokeRect(10, 34, 130, H - 68);
			textVertical(g, txt, W / 2, 52, H - 52, FONTS.goth, 900, 112, s.fg);
			g.fillStyle = s.bg;
			g.font = `700 15px ${FONTS.bahn}`;
			g.textAlign = "center";
			g.fillText("SINCE 2061", W / 2, 18);
		}), 1, { text: txt });
	});
	[
		["ラーメン 一番", "RAMEN · 拉麺"],
		["居酒屋 たぬき", "IZAKAYA"],
		["カラオケ", "KARAOKE 24H"],
		["ドラッグストア", "DRUG STORE 薬"],
		["寿司 まる", "SUSHI BAR"],
		["焼肉 炎", "YAKINIKU"],
		["コンビニ", "OPEN 24 HOURS"],
		["ゲームセンター", "GAME CENTER"],
		["パチンコ 銀河", "PACHINKO"],
		["中華 龍", "CHINESE"],
		["喫茶 ルナ", "COFFEE"],
		["質 大黒屋", "PAWN SHOP"],
		["ホテル 夢", "HOTEL"],
		["電脳館", "CYBER WARE"],
		["うどん 匠", "UDON"],
		["餃子の王", "GYOZA"],
		["ネットカフェ", "NET CAFE"],
		["立呑み 酔", "STANDING BAR"]
	].forEach(([a, b], i) => {
		const s = schemes[(i * 5 + 3) % schemes.length];
		const W = 720, H = 160;
		put(L.boxH, CA.add(W, H, (g) => {
			g.fillStyle = s.bg;
			g.fillRect(0, 0, W, H);
			g.fillStyle = s.band;
			g.fillRect(0, 140, W, 20);
			textCentered(g, a, W / 2 - 50, 64, FONTS.goth, 900, 560, 96, s.fg);
			textCentered(g, b, W / 2 - 50, 126, FONTS.bahn, 700, 480, 26, s.fg);
			g.fillStyle = s.band;
			g.beginPath();
			g.arc(648, 72, 52, 0, Math.PI * 2);
			g.fill();
			textCentered(g, [...a][0], 648, 72, FONTS.goth, 900, 72, 64, s.bg);
		}), 1, { text: a });
	});
	[
		"スナック 恋",
		"BAR 月",
		"麻雀 東",
		"クラブ 蝶",
		"マッサージ",
		"占い 星",
		"歯科",
		"質 屋",
		"ラウンジ 華",
		"英会話",
		"整体",
		"カラオケ",
		"BAR NOIR",
		"鍼灸",
		"PUB 23",
		"雀荘",
		"焼鳥 鳥八",
		"ダーツ",
		"SNACK MAMA",
		"ネイル"
	].forEach((t, i) => {
		const s = schemes[(i * 7 + 1) % schemes.length];
		put(L.tenant, CA.add(300, 150, (g) => {
			g.fillStyle = s.bg;
			g.fillRect(0, 0, 300, 150);
			g.strokeStyle = s.band;
			g.lineWidth = 6;
			g.strokeRect(8, 8, 284, 134);
			textCentered(g, t, 150, 78, FONTS.goth, 800, 260, 80, s.fg);
		}), 1, { text: t });
	});
	if (images.posters) {
		const im = images.posters, cw = im.width / 4, ch = im.height / 2;
		for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) put(L.posters, CA.image(im, i * cw, j * ch, cw, ch, 256, 256), 3);
	}
	if (images.ads) {
		const im = images.ads, cw = im.width / 2, ch = im.height / 2;
		for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) put(L.screens, CA.image(im, i * cw, j * ch, cw, ch, 300, 300), 5);
	}
	L.misc.parking = put([], CA.add(256, 256, (g) => {
		g.fillStyle = "#1050d0";
		roundRect(g, 0, 0, 256, 256, 28);
		g.fill();
		g.strokeStyle = "#fff";
		g.lineWidth = 8;
		roundRect(g, 12, 12, 232, 232, 20);
		g.stroke();
		textCentered(g, "P", 128, 128, FONTS.arial, 900, 200, 200, "#ffffff");
	}), 1);
	L.misc.parkingSub = put([], CA.add(256, 512, (g) => {
		g.fillStyle = "#f5f5f5";
		g.fillRect(0, 0, 256, 512);
		textVertical(g, "駐車場", 128, 30, 330, FONTS.goth, 900, 150, "#1050d0");
		g.fillStyle = "#1aa040";
		g.fillRect(28, 360, 200, 120);
		textCentered(g, "空", 128, 420, FONTS.goth, 900, 120, 100, "#ffffff");
	}), 1);
	L.misc.goodgames = put([], CA.add(1024, 384, (g) => {
		g.fillStyle = "#000";
		g.fillRect(0, 0, 1024, 384);
		textCentered(g, "GOOD GAMES", 512, 120, FONTS.bahn, 700, 960, 150, "#f4f2ee");
		textCentered(g, "GOOD PEOPLE", 512, 280, FONTS.bahn, 700, 960, 150, "#f4f2ee");
	}), 3);
	L.misc.nomiya = put([], CA.add(700, 300, (g) => {
		g.fillStyle = "#f4eee0";
		g.fillRect(0, 0, 700, 300);
		g.strokeStyle = "#a01010";
		g.lineWidth = 10;
		g.strokeRect(10, 10, 680, 280);
		textCentered(g, "飲み屋", 350, 120, FONTS.mincho, 900, 600, 170, "#151010");
		textCentered(g, "IZAKAYA", 350, 245, FONTS.bahn, 700, 400, 60, "#a01010");
	}), 1);
	L.misc.sign24 = put([], CA.add(256, 256, (g) => {
		g.fillStyle = "#101010";
		g.fillRect(0, 0, 256, 256);
		textCentered(g, "24", 128, 110, FONTS.arial, 900, 220, 150, "#ffe040");
		textCentered(g, "HOURS", 128, 210, FONTS.bahn, 700, 200, 46, "#ffffff");
	}), 1);
	L.misc.stop = put([], CA.add(256, 256, (g) => {
		g.clearRect(0, 0, 256, 256);
		g.fillStyle = "#101010";
		g.fillRect(0, 0, 256, 256);
		g.fillStyle = "#ffffff";
		g.beginPath();
		g.moveTo(10, 20);
		g.lineTo(246, 20);
		g.lineTo(128, 236);
		g.closePath();
		g.fill();
		g.fillStyle = "#d01818";
		g.beginPath();
		g.moveTo(30, 32);
		g.lineTo(226, 32);
		g.lineTo(128, 214);
		g.closePath();
		g.fill();
		textCentered(g, "止まれ", 128, 82, FONTS.goth, 900, 140, 50, "#ffffff");
	}), 3);
	L.misc.speed = put([], CA.add(256, 256, (g) => {
		g.fillStyle = "#101010";
		g.fillRect(0, 0, 256, 256);
		g.fillStyle = "#fff";
		g.beginPath();
		g.arc(128, 128, 124, 0, 7);
		g.fill();
		g.fillStyle = "#d01818";
		g.beginPath();
		g.arc(128, 128, 118, 0, 7);
		g.fill();
		g.fillStyle = "#fff";
		g.beginPath();
		g.arc(128, 128, 92, 0, 7);
		g.fill();
		textCentered(g, "40", 128, 132, FONTS.bahn, 700, 140, 110, "#1040a0");
	}), 3);
	L.misc.crossing = put([], CA.add(256, 256, (g) => {
		g.fillStyle = "#1050c0";
		g.fillRect(0, 0, 256, 256);
		g.fillStyle = "#fff";
		g.beginPath();
		g.moveTo(128, 26);
		g.lineTo(232, 214);
		g.lineTo(24, 214);
		g.closePath();
		g.fill();
		g.fillStyle = "#101010";
		g.beginPath();
		g.arc(128, 96, 14, 0, 7);
		g.fill();
		g.fillRect(118, 112, 20, 50);
		g.fillRect(100, 180, 56, 10);
	}), 3);
	L.misc.direction = put([], CA.add(768, 384, (g) => {
		g.fillStyle = "#1048b8";
		g.fillRect(0, 0, 768, 384);
		g.strokeStyle = "#fff";
		g.lineWidth = 8;
		g.strokeRect(12, 12, 744, 360);
		g.fillStyle = "#fff";
		g.fillRect(372, 60, 24, 300);
		g.beginPath();
		g.moveTo(384, 30);
		g.lineTo(430, 90);
		g.lineTo(338, 90);
		g.closePath();
		g.fill();
		g.fillRect(80, 220, 300, 24);
		g.beginPath();
		g.moveTo(50, 232);
		g.lineTo(110, 190);
		g.lineTo(110, 274);
		g.closePath();
		g.fill();
		textCentered(g, "新宿", 200, 140, FONTS.goth, 800, 220, 90, "#fff");
		textCentered(g, "Shinjuku", 200, 300, FONTS.bahn, 600, 220, 40, "#fff");
		textCentered(g, "神田川", 590, 140, FONTS.goth, 800, 260, 90, "#fff");
		textCentered(g, "Kandagawa", 590, 220, FONTS.bahn, 600, 260, 40, "#fff");
		textCentered(g, "未来港", 590, 300, FONTS.goth, 800, 260, 70, "#fff");
	}), 3);
	const pedIcon = (walk) => (g) => {
		g.fillStyle = "#050505";
		g.fillRect(0, 0, 128, 128);
		g.fillStyle = walk ? "#30ffd0" : "#ff2a18";
		g.beginPath();
		g.arc(64, 26, 12, 0, 7);
		g.fill();
		g.lineCap = "round";
		g.strokeStyle = g.fillStyle;
		g.lineWidth = 14;
		g.beginPath();
		if (walk) {
			g.moveTo(64, 44);
			g.lineTo(58, 80);
			g.lineTo(40, 112);
			g.moveTo(58, 80);
			g.lineTo(80, 110);
			g.moveTo(62, 52);
			g.lineTo(40, 72);
			g.moveTo(62, 52);
			g.lineTo(86, 70);
		} else {
			g.moveTo(64, 44);
			g.lineTo(64, 82);
			g.moveTo(56, 82);
			g.lineTo(54, 118);
			g.moveTo(72, 82);
			g.lineTo(74, 118);
			g.moveTo(60, 50);
			g.lineTo(46, 84);
			g.moveTo(68, 50);
			g.lineTo(82, 84);
		}
		g.stroke();
	};
	L.misc.pedR = put([], CA.add(128, 128, pedIcon(false)), 1);
	L.misc.pedG = put([], CA.add(128, 128, pedIcon(true)), 1);
	L.lanternCells = {};
	for (const t of /* @__PURE__ */ new Set([
		"ら",
		"ー",
		"め",
		"ん",
		"居",
		"酒",
		"屋",
		"祭",
		"焼鳥",
		"赤提灯",
		"やきとり",
		"酒",
		"提灯",
		"御食事",
		"串"
	])) {
		const n = [...t].length;
		const H = n >= 3 ? 512 : 256;
		L.lanternCells[t] = CA.add(256, H, (g) => {
			g.fillStyle = "#ffffff";
			g.fillRect(0, 0, 256, H);
			if (n === 1) textCentered(g, t, 128, 128, FONTS.mincho, 900, 200, 200, "#000");
			else textVertical(g, t, 128, 14, H - 14, FONTS.mincho, 900, n >= 3 ? 180 : 120, "#000");
		});
	}
	L.misc.holoRing = put([], CA.add(2048, 160, (g) => {
		g.fillStyle = "#000";
		g.fillRect(0, 0, 2048, 160);
		textCentered(g, "  ようこそ NEON KAIDO へ  ◆  WELCOME  ◆  未来へ  ◆  KAZE TECH  ◆ ", 1024, 80, FONTS.goth, 800, 2e3, 110, "#ffffff");
	}), 3);
	console.log(`[signage] atlas usage neon ${NA.packer.y + NA.packer.rowH}/${NA.S}px, colour ${CA.packer.y + CA.packer.rowH}/${CA.S}px`);
	return {
		L,
		neonTex: NA.texture(),
		colorTex: CA.texture(),
		NA,
		CA
	};
}
//#endregion
//#region src/systems/signage/batch.js
var _v = new Vector3();
var _n = new Vector3();
var _m3 = new Matrix3();
var Batch = class {
	constructor(schema = {}) {
		this.schema = schema;
		this.pos = [];
		this.nor = [];
		this.uv = [];
		this.idx = [];
		this.attrs = {};
		for (const k in schema) this.attrs[k] = [];
		this.count = 0;
	}
	_push(p, n, uv, a) {
		this.pos.push(p.x, p.y, p.z);
		this.nor.push(n.x, n.y, n.z);
		this.uv.push(uv[0], uv[1]);
		for (const k in this.schema) {
			const s = this.schema[k], v = a[k];
			if (v === void 0) for (let i = 0; i < s; i++) this.attrs[k].push(0);
			else if (typeof v === "number") this.attrs[k].push(v);
			else for (let i = 0; i < s; i++) this.attrs[k].push(v[i] ?? 0);
		}
		return this.count++;
	}
	quad(c, u, v, hu, hv, n, uvr = [
		0,
		0,
		1,
		1
	], a = {}) {
		const p = (su, sv) => new Vector3().copy(c).addScaledVector(u, su * hu).addScaledVector(v, sv * hv);
		const L = this.schema.luv ? (su, sv) => ({
			...a,
			luv: [
				(su + 1) * hu,
				(sv + 1) * hv,
				2 * hu,
				2 * hv
			]
		}) : () => a;
		const i0 = this._push(p(-1, -1), n, [uvr[0], uvr[1]], L(-1, -1));
		const i1 = this._push(p(1, -1), n, [uvr[2], uvr[1]], L(1, -1));
		const i2 = this._push(p(1, 1), n, [uvr[2], uvr[3]], L(1, 1));
		const i3 = this._push(p(-1, 1), n, [uvr[0], uvr[3]], L(-1, 1));
		if (new Vector3().crossVectors(u, v).dot(n) >= 0) this.idx.push(i0, i1, i2, i0, i2, i3);
		else this.idx.push(i0, i2, i1, i0, i3, i2);
	}
	box(c, ax, h, a = {}, skip = null, faceAttrs = null) {
		const [X, Y, Z] = ax;
		const faces = [
			[
				"+x",
				X,
				Z,
				Y,
				h[0],
				h[2],
				h[1]
			],
			[
				"-x",
				X.clone().negate(),
				Z,
				Y,
				h[0],
				h[2],
				h[1]
			],
			[
				"+y",
				Y,
				X,
				Z,
				h[1],
				h[0],
				h[2]
			],
			[
				"-y",
				Y.clone().negate(),
				X,
				Z,
				h[1],
				h[0],
				h[2]
			],
			[
				"+z",
				Z,
				X,
				Y,
				h[2],
				h[0],
				h[1]
			],
			[
				"-z",
				Z.clone().negate(),
				X,
				Y,
				h[2],
				h[0],
				h[1]
			]
		];
		for (const [name, n, u, v, d, hu, hv] of faces) {
			if (skip && skip.has(name)) continue;
			const cc = c.clone().addScaledVector(n, d);
			const fa = faceAttrs ? {
				...a,
				...faceAttrs(name)
			} : a;
			this.quad(cc, u, v, hu, hv, n, [
				0,
				0,
				hu * 2,
				hv * 2
			], fa);
		}
	}
	geometry(geom, matrix, a = {}) {
		const P = geom.attributes.position, N = geom.attributes.normal, U = geom.attributes.uv;
		_m3.getNormalMatrix(matrix);
		const base = this.count;
		for (let i = 0; i < P.count; i++) {
			_v.fromBufferAttribute(P, i).applyMatrix4(matrix);
			if (N) _n.fromBufferAttribute(N, i).applyMatrix3(_m3).normalize();
			else _n.set(0, 1, 0);
			const va = typeof a === "function" ? a(i) : a;
			this._push(_v, _n, U ? [U.getX(i), U.getY(i)] : [0, 0], va);
		}
		if (geom.index) for (let i = 0; i < geom.index.count; i++) this.idx.push(base + geom.index.getX(i));
		else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
	}
	build() {
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
		g.setAttribute("normal", new Float32BufferAttribute(this.nor, 3));
		g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
		for (const k in this.schema) g.setAttribute(k, new Float32BufferAttribute(this.attrs[k], this.schema[k]));
		g.setIndex(this.count > 65535 ? new Uint32BufferAttribute(this.idx, 1) : new Uint16BufferAttribute(this.idx, 1));
		g.computeBoundingSphere();
		g.computeBoundingBox();
		return g;
	}
};
//#endregion
//#region src/systems/signage/materials.js
var uTime = uniform(0);
var uWind = uniform(.6);
function flickerNode(seed, type, seg) {
	const t = uTime;
	const burstWin = hash(floor(t.mul(.7)).add(seed.mul(7919)));
	const fast = hash(floor(t.mul(23)).add(seed.mul(4999)).add(seg.mul(1597)));
	const stutter = select(burstWin.greaterThan(.72), step(.38, fast).mul(.92).add(.08), float(1));
	const segH = hash(seg.mul(613).add(seed.mul(2851)));
	const segDead = step(.16, segH);
	const segFlick = select(segH.lessThan(.3), step(.45, hash(floor(t.mul(15)).add(seg.mul(977)).add(seed.mul(31)))), float(1));
	const broken = max(segDead.mul(segFlick), float(.025));
	const ph = fract(t.mul(.45).sub(seg.mul(.11)).add(seed.mul(.137)));
	const chase = smoothstep(0, .08, ph).mul(step(ph, .72)).max(.05);
	const breathe = sin(t.mul(1.7).add(seed.mul(.4))).mul(.18).add(.86);
	return select(type.lessThan(.5), float(1), select(type.lessThan(1.5), stutter, select(type.lessThan(2.5), broken.mul(stutter.mul(.3).add(.7)), select(type.lessThan(3.5), chase, breathe))));
}
function makeFaceMaterial(neonTex, colorTex) {
	const m = new MeshStandardNodeMaterial();
	const auv = uv();
	const tint = attribute("tint", "vec3");
	const sp = attribute("sp", "vec4");
	const back = attribute("back", "vec3");
	const rawMode = sp.x, inten = sp.y, seed = sp.z, ftype = sp.w;
	const open = rawMode.greaterThan(5.5);
	const mode = select(open, rawMode.sub(6), rawMode);
	const nm = texture(neonTex, auv);
	const cm = texture(colorTex, auv);
	const tube = nm.r, halo = nm.g;
	const on = flickerNode(seed, ftype, floor(nm.b.mul(255).add(.5)));
	const onBox = flickerNode(seed, select(ftype.greaterThan(1.5).and(ftype.lessThan(2.5)), float(1), ftype), float(0));
	const edge = smoothstep(.1, .42, tube);
	const core = smoothstep(.62, .95, tube);
	const tubeCol = tint.mul(edge).mul(1).add(vec3(1, .95, .92).mul(core).mul(.55).add(tint.mul(core).mul(.6)));
	const unlitGlass = vec3(.05, .05, .055).mul(edge);
	const neonE = tubeCol.mul(inten).mul(on).add(tint.mul(halo).mul(inten).mul(on).mul(.06));
	const luv = attribute("luv", "vec4");
	const lx = luv.x, ly = luv.y, lw = max(luv.z, .01), lh = max(luv.w, .01);
	const edgeD = min(min(lx, lw.sub(lx)), min(ly, lh.sub(ly)));
	const vign = smoothstep(0, .14, edgeD).mul(.4).add(.6);
	const across = select(lw.greaterThan(lh), ly, lx);
	const band = cos(across.mul(Math.PI * 2 / .24)).mul(.07).add(.93);
	const cellN = hash(floor(lx.mul(7)).add(floor(ly.mul(7)).mul(131)).add(seed.mul(17)));
	const dirt = float(1).sub(smoothstep(.35, 0, ly).mul(.3)).mul(cellN.mul(.12).add(.88));
	const boxE = cm.rgb.mul(cm.rgb).mul(tint).mul(inten).mul(band).mul(vign).mul(dirt).mul(onBox);
	const chanE = tint.mul(smoothstep(.25, .6, tube)).mul(inten).mul(on).add(tint.mul(halo).mul(inten).mul(on).mul(.05));
	const solidE = tint.mul(inten).mul(onBox);
	const scr = cm.rgb.mul(cm.rgb).mul(inten).mul(onBox);
	const isNeon = mode.lessThan(.5);
	const isBox = mode.greaterThan(.5).and(mode.lessThan(1.5));
	const isSolid = mode.greaterThan(1.5).and(mode.lessThan(2.5));
	const isPaint = mode.greaterThan(2.5).and(mode.lessThan(3.5));
	const isChan = mode.greaterThan(3.5).and(mode.lessThan(4.5));
	const emissiveN = select(isNeon, neonE, select(isBox, boxE, select(isSolid, solidE, select(isPaint, cm.rgb.mul(cm.rgb).mul(inten), select(isChan, chanE, scr)))));
	const albedo = select(isNeon.or(isChan), back.add(unlitGlass), select(isPaint, cm.rgb.mul(cm.rgb).mul(tint), vec3(.02)));
	m.maskNode = open.not().or(tube.greaterThan(.07));
	m.colorNode = albedo;
	m.emissiveNode = emissiveN;
	m.roughnessNode = select(isPaint, float(.55), float(.35));
	m.metalnessNode = select(isNeon.or(isChan), float(.35), float(0));
	return m;
}
function makeHousingMaterial() {
	const m = new MeshStandardNodeMaterial();
	const col = attribute("col", "vec3");
	const mr = attribute("mr", "vec2");
	const pw = positionWorld;
	const n1 = hash(floor(pw.x.mul(3.1)).add(floor(pw.z.mul(3.1)).mul(17)).add(floor(pw.y.mul(.6)).mul(5)));
	const streak = hash(floor(pw.x.mul(9).add(pw.z.mul(9))));
	const grime = mix(float(.75), float(1.05), n1).mul(mix(float(.85), float(1), streak));
	m.colorNode = col.mul(grime);
	m.metalnessNode = mr.x;
	m.roughnessNode = clamp(mr.y.mul(mix(float(.7), float(1.2), streak)), .05, 1);
	return m;
}
//#endregion
//#region src/systems/signage/lights.js
function pcg(x) {
	let s = Math.max(0, Math.trunc(x)) >>> 0;
	s = Math.imul(s, 747796405) + 2891336453 >>> 0;
	const w = Math.imul((s >>> (s >>> 28) + 4 ^ s) >>> 0, 277803737) >>> 0;
	return ((w >>> 22 ^ w) >>> 0) / 4294967296;
}
function flickerJS(seed, type, t) {
	if (type < .5) return 1;
	const burst = pcg(Math.floor(t * .7) + seed * 7919);
	const fast = pcg(Math.floor(t * 23) + seed * 4999);
	const stutter = burst > .72 ? fast >= .38 ? 1 : .08 : 1;
	if (type < 1.5) return stutter;
	if (type < 2.5) return .85 * (stutter * .3 + .7);
	if (type < 3.5) return .65;
	return Math.sin(t * 1.7 + seed * .4) * .18 + .86;
}
var LightPool = class {
	constructor(scene, size = 200) {
		this.size = size;
		this.cands = [];
		this.lights = [];
		this.assign = new Array(size).fill(-1);
		for (let i = 0; i < size; i++) {
			const l = new PointLight(16777215, 0, .01, 2);
			l.position.set(0, -2e3 - i, 0);
			l.castShadow = false;
			scene.add(l);
			this.lights.push(l);
		}
		this.frame = 0;
		this._v = new Vector3();
	}
	add(c) {
		c.importance ??= 1;
		c.seed ??= 0;
		c.ftype ??= 0;
		c.color = new Color(c.color[0], c.color[1], c.color[2]);
		this.cands.push(c);
		return c;
	}
	rank(cam) {
		const cp = cam.position;
		const fwd = this._v.set(0, 0, -1).applyQuaternion(cam.quaternion);
		const scored = [];
		for (let i = 0; i < this.cands.length; i++) {
			const c = this.cands[i];
			const dx = c.pos.x - cp.x, dy = c.pos.y - cp.y, dz = c.pos.z - cp.z;
			const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
			if (d > 170) continue;
			const facing = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / Math.max(d, .001);
			const s = c.importance * c.intensity * (facing > -.2 ? 1 : .35) / (1 + d * d * .004);
			scored.push([s, i]);
		}
		scored.sort((a, b) => b[0] - a[0]);
		for (let k = 0; k < this.size; k++) this.assign[k] = k < scored.length ? scored[k][1] : -1;
	}
	update(cam, t) {
		if (this.frame++ % 20 === 0) this.rank(cam);
		for (let k = 0; k < this.size; k++) {
			const l = this.lights[k], ci = this.assign[k];
			if (ci < 0) {
				l.intensity = 0;
				l.distance = .01;
				l.position.set(0, -2e3 - k, 0);
				continue;
			}
			const c = this.cands[ci];
			l.position.copy(c.pos);
			l.color.copy(c.color);
			l.distance = c.distance;
			let f = flickerJS(c.seed, c.ftype, t);
			if (c.fn) f *= c.fn(t);
			l.intensity = c.intensity * f;
		}
	}
};
//#endregion
//#region src/systems/signage/signs.js
var UP$3 = new Vector3(0, 1, 0);
var V = (x, y, z) => new Vector3(x, y, z);
var HOUSING_COLS = [
	[[
		.025,
		.025,
		.028
	], [.5, .45]],
	[[
		.04,
		.04,
		.045
	], [.6, .4]],
	[[
		.3,
		.3,
		.32
	], [.85, .35]],
	[[
		.5,
		.5,
		.5
	], [0, .5]],
	[[
		.35,
		.03,
		.03
	], [.2, .45]],
	[[
		.03,
		.05,
		.12
	], [.3, .45]],
	[[
		.6,
		.6,
		.62
	], [.1, .4]]
];
var SignBuilder = class {
	constructor(lib, faces, housing, pool, rnd) {
		this.lib = lib;
		this.F = faces;
		this.H = housing;
		this.pool = pool;
		this.rnd = rnd;
		this.seed = 1;
		this.stats = {
			signs: 0,
			lights: 0
		};
		this.lightScale = 1;
	}
	nextSeed() {
		this.seed = this.seed % 997 + 1;
		return this.seed;
	}
	neonColor() {
		return NEON[this.rnd.weighted(NEON_WEIGHTS)];
	}
	ftype(p = {}) {
		const r = this.rnd();
		if (r < (p.broken ?? .12)) return 2;
		if (r < (p.broken ?? .12) + (p.stutter ?? .08)) return 1;
		if (r < (p.broken ?? .12) + (p.stutter ?? .08) + (p.breathe ?? .06)) return 4;
		return 0;
	}
	hbox(c, ax, h, col, mr, skip) {
		this.H.box(c, ax, h, {
			col,
			mr
		}, skip);
	}
	bar(a, b, r, col, mr = [.8, .4]) {
		const d = b.clone().sub(a);
		const L = d.length();
		if (L < 1e-4) return;
		const z = d.normalize();
		const x = Math.abs(z.y) < .9 ? new Vector3().crossVectors(UP$3, z).normalize() : V(1, 0, 0);
		const y = new Vector3().crossVectors(z, x).normalize();
		this.hbox(a.clone().add(b).multiplyScalar(.5), [
			x,
			y,
			z
		], [
			r,
			r,
			L / 2
		], col, mr);
	}
	face(c, u, v, hu, hv, n, design, tint, inten, seed, ftype, back = [
		.02,
		.02,
		.025
	]) {
		this.F.quad(c, u, v, hu, hv, n, design.rect.uv, {
			tint,
			sp: [
				design.mode,
				inten,
				seed,
				ftype
			],
			back
		});
	}
	strip(c, u, v, hu, hv, n, tint, inten, seed, ftype) {
		this.F.quad(c, u, v, hu, hv, n, [
			0,
			0,
			1e-4,
			1e-4
		], {
			tint,
			sp: [
				2,
				inten,
				seed,
				ftype
			],
			back: [
				0,
				0,
				0
			]
		});
	}
	light(pos, color, intensity, distance, seed, ftype, importance = 1) {
		this.pool.add({
			pos,
			color,
			intensity: intensity * this.lightScale,
			distance,
			seed,
			ftype,
			importance
		});
		this.stats.lights++;
	}
	blade(f, a, y0, design, o = {}) {
		const rnd = this.rnd;
		const n = f.normal, r = f.right;
		const isNeon = design.mode === 0;
		let D = o.depth ?? rnd.range(.75, 1.25);
		let Hh = D / design.aspect;
		const maxH = o.maxH ?? 9;
		if (Hh > maxH) {
			Hh = maxH;
			D = Hh * design.aspect;
		}
		const T = o.thick ?? (isNeon ? rnd.range(.18, .3) : rnd.range(.25, .4));
		const gap = o.gap ?? rnd.range(.25, .5);
		const base = f.center.clone().addScaledVector(r, a);
		base.y = y0 + Hh / 2;
		const c = base.clone().addScaledVector(n, gap + D / 2);
		const [hcol, hmr] = o.housing ?? (isNeon ? HOUSING_COLS[rnd.int(0, 2)] : rnd.pick(HOUSING_COLS));
		const fr = .05;
		this.hbox(c, [
			r,
			UP$3,
			n
		], [
			T / 2,
			Hh / 2 + fr,
			D / 2 + fr
		], hcol, hmr, /* @__PURE__ */ new Set(["+x", "-x"]));
		for (const s of [-1, 1]) {
			const fc = c.clone().addScaledVector(r, s * (T / 2 + .015));
			this.hbox(fc.clone().addScaledVector(UP$3, Hh / 2 + fr / 2), [
				r,
				UP$3,
				n
			], [
				.02,
				fr / 2,
				D / 2 + fr
			], hcol, hmr);
			this.hbox(fc.clone().addScaledVector(UP$3, -Hh / 2 - fr / 2), [
				r,
				UP$3,
				n
			], [
				.02,
				fr / 2,
				D / 2 + fr
			], hcol, hmr);
			this.hbox(fc.clone().addScaledVector(n, D / 2 + fr / 2), [
				r,
				UP$3,
				n
			], [
				.02,
				Hh / 2,
				fr / 2
			], hcol, hmr);
			this.hbox(fc.clone().addScaledVector(n, -D / 2 - fr / 2), [
				r,
				UP$3,
				n
			], [
				.02,
				Hh / 2,
				fr / 2
			], hcol, hmr);
		}
		const tint = o.tint ?? (isNeon ? this.neonColor() : [
			1,
			1,
			1
		]);
		const seed = this.nextSeed();
		const ft = o.ftype ?? this.ftype(isNeon ? {} : {
			broken: 0,
			stutter: .06,
			breathe: 0
		});
		const inten = o.inten ?? (isNeon ? rnd.range(5, 8) : rnd.range(1.6, 2.4));
		const back = isNeon ? [
			hcol[0] * .6 + .008,
			hcol[1] * .6 + .008,
			hcol[2] * .6 + .01
		] : [
			.02,
			.02,
			.02
		];
		this.face(c.clone().addScaledVector(r, T / 2 + .003), n.clone().negate(), UP$3, D / 2, Hh / 2, r, design, tint, inten, seed, ft, back);
		this.face(c.clone().addScaledVector(r, -T / 2 - .003), n.clone(), UP$3, D / 2, Hh / 2, r.clone().negate(), design, tint, inten, seed, ft, back);
		if (o.edge ?? rnd() < .45) {
			const ec = isNeon ? tint : this.neonColor();
			this.strip(c.clone().addScaledVector(n, D / 2 + fr + .004), r, UP$3, T * .32, Hh / 2 + fr, n, ec, rnd.range(2.5, 4.5), seed, ft);
		}
		const steel = [[
			.18,
			.18,
			.19
		], [.8, .45]];
		for (const yy of [Hh / 2 - .12, -Hh / 2 + .12]) {
			const p0 = base.clone().addScaledVector(UP$3, yy);
			this.bar(p0, p0.clone().addScaledVector(n, gap + .02), .03, ...steel);
			this.hbox(p0.clone().addScaledVector(n, .01), [
				r,
				UP$3,
				n
			], [
				.08,
				.08,
				.01
			], ...steel);
		}
		if (Hh > 3) {
			const mid = base.clone();
			this.bar(mid, mid.clone().addScaledVector(n, gap + .02), .025, ...steel);
		}
		const lp = c.clone().addScaledVector(n, .2);
		lp.y = Math.max(y0 + Hh * .35, y0 + .5);
		const lc = isNeon ? tint : o.lightColor ?? [
			1,
			.85,
			.7
		];
		this.light(lp, lc, (isNeon ? 9 : 7) * Math.sqrt(D * Hh) * (o.lightMul ?? 1), Math.min(20, 9 + Hh * 1.3), seed, ft, o.importance ?? 1);
		this.stats.signs++;
		return {
			c,
			D,
			Hh,
			top: y0 + Hh
		};
	}
	flat(f, a, yc, design, o = {}) {
		const rnd = this.rnd;
		const n = f.normal, r = f.right;
		const isNeon = design.mode === 0 || design.mode === 4;
		let W = o.width ?? 3;
		let Hh = W / design.aspect;
		if (o.maxH && Hh > o.maxH) {
			Hh = o.maxH;
			W = Hh * design.aspect;
		}
		const Dp = o.depth ?? (isNeon ? .12 : rnd.range(.2, .35));
		const c = f.center.clone().addScaledVector(r, a).addScaledVector(n, Dp / 2 + (o.off ?? .03));
		c.y = yc;
		const [hcol, hmr] = o.housing ?? (isNeon ? HOUSING_COLS[rnd.int(0, 1)] : rnd.pick(HOUSING_COLS));
		const fr = o.frame ?? .06;
		if (!o.noHousing) {
			this.hbox(c, [
				r,
				UP$3,
				n
			], [
				W / 2 + fr,
				Hh / 2 + fr,
				Dp / 2
			], hcol, hmr, /* @__PURE__ */ new Set(["+z"]));
			const fc = c.clone().addScaledVector(n, Dp / 2 + .012);
			this.hbox(fc.clone().addScaledVector(UP$3, Hh / 2 + fr / 2), [
				r,
				UP$3,
				n
			], [
				W / 2 + fr,
				fr / 2,
				.015
			], hcol, hmr);
			this.hbox(fc.clone().addScaledVector(UP$3, -Hh / 2 - fr / 2), [
				r,
				UP$3,
				n
			], [
				W / 2 + fr,
				fr / 2,
				.015
			], hcol, hmr);
			this.hbox(fc.clone().addScaledVector(r, W / 2 + fr / 2), [
				r,
				UP$3,
				n
			], [
				fr / 2,
				Hh / 2,
				.015
			], hcol, hmr);
			this.hbox(fc.clone().addScaledVector(r, -W / 2 - fr / 2), [
				r,
				UP$3,
				n
			], [
				fr / 2,
				Hh / 2,
				.015
			], hcol, hmr);
		}
		const tint = o.tint ?? (isNeon ? this.neonColor() : [
			1,
			1,
			1
		]);
		const seed = this.nextSeed();
		const ft = o.ftype ?? this.ftype(isNeon ? {} : {
			broken: 0,
			stutter: .05,
			breathe: 0
		});
		const inten = o.inten ?? (design.mode === 0 ? rnd.range(5, 8) : design.mode === 4 ? rnd.range(4, 6) : design.mode === 3 ? .06 : rnd.range(1.6, 2.4));
		const back = o.back ?? (isNeon ? [
			hcol[0] * .6 + .008,
			hcol[1] * .6 + .008,
			hcol[2] * .6 + .01
		] : [
			.02,
			.02,
			.02
		]);
		this.face(c.clone().addScaledVector(n, Dp / 2 + .003), r, UP$3, W / 2, Hh / 2, n, design, tint, inten, seed, ft, back);
		if (o.light !== false && design.mode !== 3) {
			const lp = c.clone().addScaledVector(n, 1 + Hh * .15);
			const lc = isNeon ? tint : o.lightColor ?? [
				1,
				.9,
				.8
			];
			this.light(lp, lc, (isNeon ? 5.5 : 4.5) * Math.sqrt(W * Hh) * (o.lightMul ?? 1), Math.min(20, 8 + W), seed, ft, o.importance ?? 1);
		}
		this.stats.signs++;
		return {
			c,
			W,
			Hh
		};
	}
	tenantStack(f, a, y0, count, o = {}) {
		const rnd = this.rnd, n = f.normal, r = f.right, D = .95, cellH = D / 2, T = .3;
		const base = f.center.clone().addScaledVector(r, a);
		const Htot = count * .515;
		base.y = y0 + Htot / 2;
		const c = base.clone().addScaledVector(n, .7749999999999999);
		const hcol = [
			.55,
			.55,
			.56
		], hmr = [.6, .4];
		this.hbox(c, [
			r,
			UP$3,
			n
		], [
			T / 2,
			Htot / 2 + .05,
			.525
		], hcol, hmr, /* @__PURE__ */ new Set(["+x", "-x"]));
		const seed0 = this.nextSeed();
		for (let i = 0; i < count; i++) {
			const d = rnd.pick(this.lib.tenant);
			const yc = y0 + (i + .5) * .515;
			const cc = c.clone();
			cc.y = yc;
			const seed = this.nextSeed();
			const ft = rnd() < .08 ? 1 : 0;
			const inten = rnd() < .12 ? .05 : rnd.range(1.5, 2.2);
			this.face(cc.clone().addScaledVector(r, .153), n.clone().negate(), UP$3, D / 2 - .02, cellH / 2, r, d, [
				1,
				1,
				1
			], inten, seed, ft);
			this.face(cc.clone().addScaledVector(r, -.3 / 2 - .003), n.clone(), UP$3, D / 2 - .02, cellH / 2, r.clone().negate(), d, [
				1,
				1,
				1
			], inten, seed, ft);
			this.hbox(cc.clone().addScaledVector(UP$3, .2575), [
				r,
				UP$3,
				n
			], [
				.16999999999999998,
				.02,
				.525
			], hcol, hmr);
		}
		const steel = [[
			.18,
			.18,
			.19
		], [.8, .45]];
		for (const yy of [Htot / 2 - .1, -Htot / 2 + .1]) {
			const p0 = base.clone().addScaledVector(UP$3, yy);
			this.bar(p0, p0.clone().addScaledVector(n, .32), .03, ...steel);
		}
		const lp = c.clone().addScaledVector(n, .2);
		lp.y = y0 + Htot * .4;
		this.light(lp, [
			1,
			.92,
			.85
		], 10 * Math.sqrt(D * Htot), Math.min(18, 8 + Htot), seed0, 0);
		this.stats.signs++;
	}
	rooftop(f, design, o = {}) {
		const rnd = this.rnd, n = f.normal, r = f.right;
		let W = Math.min(f.width * .85, o.width ?? rnd.range(8, 16));
		let Hh = W / design.aspect;
		const top = f.center.y + f.height / 2;
		const c = f.center.clone().addScaledVector(n, -.6);
		c.y = top + .8 + Hh / 2;
		const steel = [[
			.12,
			.12,
			.13
		], [.8, .5]];
		const nPosts = Math.max(2, Math.round(W / 3));
		for (let i = 0; i < nPosts; i++) {
			const x = -W / 2 + i / (nPosts - 1) * W;
			const p = c.clone().addScaledVector(r, x).addScaledVector(n, -.25);
			this.bar(V(p.x, top, p.z), V(p.x, c.y + Hh / 2, p.z), .05, ...steel);
			this.bar(V(p.x, top, p.z), V(p.x, c.y, p.z).addScaledVector(n, -1.6), .035, ...steel);
		}
		for (const yy of [-Hh / 2, Hh / 2 - .05]) {
			const p = c.clone().addScaledVector(n, -.25);
			p.y += yy;
			this.bar(p.clone().addScaledVector(r, -W / 2), p.clone().addScaledVector(r, W / 2), .04, ...steel);
		}
		const tint = o.tint ?? this.neonColor();
		const seed = this.nextSeed();
		const ft = o.ftype ?? (rnd() < .15 ? 2 : 0);
		const inten = o.inten ?? rnd.range(4, 6);
		this.F.quad(c, r, UP$3, W / 2, Hh / 2, n, design.rect.uv, {
			tint,
			sp: [
				design.mode + 6,
				inten,
				seed,
				ft
			],
			back: [
				.01,
				.01,
				.012
			]
		});
		this.light(c.clone().addScaledVector(n, 1.5), tint, 14 * Math.sqrt(W * Hh), 20, seed, ft, .6);
		this.stats.signs++;
		return {
			c,
			W,
			Hh
		};
	}
};
//#endregion
//#region src/systems/signage/populate.js
function populateFacades(sb, facades, L, layout) {
	const rnd = sb.rnd;
	const lib = sb.lib;
	const pickNeonV = () => rnd.pick(lib.neonV);
	const pickBoxV = () => rnd.pick(lib.boxV);
	const used = [];
	for (const f of facades) {
		const base = f.center.y - f.height / 2;
		const top = f.center.y + f.height / 2;
		const w = f.width;
		const d = f.district;
		if (w < 3 || f.height < 5) continue;
		const detail = f.detail || "hi";
		let dense = d === "avenue" ? 1 : d === "alley" ? .9 : d === "cross" ? .7 : .3;
		if (detail === "mid") dense *= .3;
		if (f.lane) dense *= .5;
		if (detail === "lo") {
			if (rnd() < .05 && w > 10) sb.rooftop(f, rnd.pick(lib.chanH), { width: Math.min(w * .8, rnd.range(8, 14)) });
			else if (rnd() < .05) sb.flat(f, 0, base + f.height * rnd.range(.4, .8), rnd.pick(lib.neonH), {
				width: rnd.range(4, 8),
				maxH: 2.5,
				depth: .1,
				importance: .5
			});
			continue;
		}
		if (rnd() > Math.min(1, dense * 1.6)) continue;
		const lightMul = 1;
		sb.lightScale = d === "alley" ? .5 : d === "cross" ? .8 : 1;
		if (f.shopfront && rnd() < .85 * dense + .1) {
			const yc = f.fasciaY != null ? f.fasciaY + .15 : base + (d === "alley" ? 2.9 : 3.5);
			if (rnd() < .3) {
				const ds = rnd.pick(lib.neonH);
				sb.flat(f, rnd.range(-.1, .1) * w, yc, ds, {
					width: Math.min(w * .75, 6),
					maxH: 1.1,
					depth: .15,
					housing: [[
						.02,
						.02,
						.022
					], [.4, .5]]
				});
			} else {
				const ds = rnd() < .7 ? rnd.pick(lib.boxH) : rnd.pick(lib.boxSq);
				const maxH = ds.aspect < 1.5 ? 1.6 : 1;
				sb.flat(f, rnd.range(-.1, .1) * w, yc + (maxH > 1.2 ? .3 : 0), ds, {
					width: Math.min(w * .8, 6.5),
					maxH
				});
			}
		}
		const nBlades = Math.max(0, Math.round(w / 6.5 * dense * rnd.range(.7, 1.4)));
		const slots = [];
		for (let i = 0; i < nBlades; i++) slots.push(-w / 2 + .8 + (w - 1.6) * ((i + rnd.range(.2, .8)) / Math.max(1, nBlades)));
		if (d === "avenue" && f.height > 20 && rnd() < .45) {
			const a = (rnd() < .5 ? -1 : 1) * (w / 2 - .9);
			const y0 = base + rnd.range(8, 13);
			const room = top - y0 - 1;
			if (room > 6) sb.blade(f, a, y0, rnd() < .7 ? pickNeonV() : pickBoxV(), {
				depth: rnd.range(1.5, 2.3),
				maxH: Math.min(room, rnd.range(8, 15)),
				thick: .45,
				edge: rnd() < .6,
				importance: 1.5
			});
		}
		for (const a of slots) {
			const y0 = base + (d === "alley" ? rnd.range(3.2, 4.5) : rnd.range(4.2, 6.5));
			const room = top - y0 - .8;
			if (room < 1.8) continue;
			const kind = rnd();
			if (kind < .16 && room > 3) sb.tenantStack(f, a, y0, Math.min(Math.floor(room / .55), rnd.int(4, 12)));
			else {
				const ds = kind < .6 ? pickNeonV() : pickBoxV();
				sb.blade(f, a, y0, ds, {
					maxH: Math.min(room, d === "alley" ? 4.5 : rnd.range(3.5, 9)),
					depth: d === "alley" ? rnd.range(.55, .85) : void 0,
					lightMul
				});
			}
		}
		const floors = Math.floor(f.height / f.floorHeight);
		let upperBlade = 0;
		for (let k = 2; k < floors - 1; k++) {
			if (rnd() > .32 * dense) continue;
			const yc = base + k * f.floorHeight + f.floorHeight * .5;
			const r = rnd();
			const a = rnd.range(-.3, .3) * w;
			if (r < .25 && upperBlade < 2 && top - (yc - 1) > 4) {
				upperBlade++;
				sb.blade(f, (rnd() < .5 ? -1 : 1) * rnd.range(.2, .45) * w, yc - 1, rnd() < .6 ? pickNeonV() : pickBoxV(), {
					maxH: Math.min(top - yc, rnd.range(3, 7)),
					lightMul: lightMul * .7,
					importance: .8
				});
			} else if (r < .5) sb.flat(f, a, yc, rnd.pick(lib.neonH), {
				width: rnd.range(2.5, Math.min(7, w * .8)),
				maxH: 2,
				depth: .1
			});
			else if (r < .65) sb.flat(f, a, yc, rnd.pick(lib.neonIcon), {
				width: rnd.range(1.4, 2.4),
				depth: .1
			});
			else if (r < .85) sb.flat(f, a, yc, rnd.pick(lib.boxSq), { width: rnd.range(1.6, 2.6) });
			else if (lib.screens.length && w > 8) sb.flat(f, a, yc + 1.5, rnd.pick(lib.screens), {
				width: rnd.range(4, 6.5),
				depth: .3,
				inten: 2.2,
				housing: [[
					.02,
					.02,
					.02
				], [.5, .4]],
				lightColor: [
					.8,
					.5,
					1
				]
			});
		}
		if ((d === "alley" || d === "cross") && lib.posters.length && rnd() < .6) {
			const n = rnd.int(1, 4);
			for (let i = 0; i < n; i++) {
				const p = rnd.pick(lib.posters);
				const fa = rnd.range(-.45, .45) * w;
				sb.flat(f, fa, base + rnd.range(1.2, 1.9), p, {
					width: rnd.range(.5, .75),
					depth: .004,
					off: .005,
					noHousing: true,
					light: false,
					inten: .04,
					tint: [
						.85,
						.85,
						.85
					]
				});
			}
		}
		if (d !== "alley" && f.height < 45 && w > 10 && rnd() < .18 * dense + .04) sb.rooftop(f, rnd.pick(lib.chanH), { width: Math.min(w * .8, rnd.range(8, 14)) });
		used.push(f);
	}
	sb.lightScale = 1;
	return used;
}
//#endregion
//#region src/systems/signage/lanterns.js
function meshes(gltf) {
	const out = {};
	gltf?.scene.traverse((o) => {
		if (o.isMesh) out[o.name] = o;
	});
	return out;
}
function swayPosition() {
	const pivot = attribute("pivot", "vec3");
	const lp = attribute("lp", "vec4");
	const t = uTime;
	const s = lp.x;
	const amp = lp.z.mul(uWind.mul(.6).add(.3));
	const ax = sin(t.mul(1.13).add(s.mul(2.1))).mul(.07).add(sin(t.mul(2.71).add(s.mul(5.3))).mul(.025)).mul(amp);
	const az = sin(t.mul(.93).add(s.mul(3.7))).mul(.06).add(sin(t.mul(2.3).add(s.mul(1.3))).mul(.02)).mul(amp);
	const rel = positionLocal.sub(pivot).toVar();
	const y1 = rel.y.mul(cos(ax)).sub(rel.z.mul(sin(ax)));
	const z1 = rel.y.mul(sin(ax)).add(rel.z.mul(cos(ax)));
	const x2 = rel.x.mul(cos(az)).sub(y1.mul(sin(az)));
	const y2 = rel.x.mul(sin(az)).add(y1.mul(cos(az)));
	return pivot.add(vec3(x2, y2, z1));
}
async function buildLanterns(ctx, L, colorTex, pool, featured) {
	const { scene, assets, layout } = ctx;
	const [gC, gT, gA, paperTex] = await Promise.all([
		assets.gltf("models/signage/chochin.glb"),
		assets.gltf("models/signage/chochin_tall.glb"),
		assets.gltf("models/signage/andon.glb"),
		assets.texture("textures/signage/lantern_paper.png", { srgb: true })
	]);
	const C = meshes(gC), T = meshes(gT), A = meshes(gA);
	const rnd = mulberry32(777);
	const paper = new Batch({
		pivot: 3,
		cell: 4,
		lp: 4
	});
	const caps = new Batch({
		pivot: 3,
		cell: 4,
		lp: 4
	});
	const wires = new Batch({
		pivot: 3,
		cell: 4,
		lp: 4
	});
	const m4 = new Matrix4(), q = new Quaternion(), sc = new Vector3();
	const cellOf = (t) => {
		const uvr = (L.lanternCells[t] || L.lanternCells["祭"]).uv;
		return [
			uvr[0],
			uvr[1],
			uvr[2] - uvr[0],
			uvr[3] - uvr[1]
		];
	};
	let seed = 1;
	let lightCount = 0;
	const hang = (src, pos, yaw, text, s = 1, glow = 1, kind = 0, swayAmp = 1) => {
		if (!src.paper) return;
		q.setFromAxisAngle(new Vector3(0, 1, 0), yaw);
		m4.compose(pos, q, sc.set(s, s, s));
		const a = {
			pivot: [
				pos.x,
				pos.y,
				pos.z
			],
			cell: cellOf(text),
			lp: [
				seed++,
				glow,
				swayAmp,
				kind
			]
		};
		paper.geometry(src.paper.geometry, m4, a);
		caps.geometry(src.caps.geometry, m4, a);
	};
	const wire = (a, b, sag = 0, r = .008) => {
		const N = sag > 0 ? 10 : 1;
		let prev = a.clone();
		for (let i = 1; i <= N; i++) {
			const t = i / N;
			const p = a.clone().lerp(b, t);
			p.y -= sag * 4 * t * (1 - t);
			const d = p.clone().sub(prev);
			const len = d.length();
			const z = d.clone().normalize();
			const x = Math.abs(z.y) < .9 ? new Vector3().crossVectors(new Vector3(0, 1, 0), z).normalize() : new Vector3(1, 0, 0);
			const y = new Vector3().crossVectors(z, x);
			const c = prev.clone().add(p).multiplyScalar(.5);
			wires.box(c, [
				x,
				y,
				z
			], [
				r,
				r,
				len / 2
			], {
				pivot: [
					c.x,
					c.y,
					c.z
				],
				cell: [
					0,
					0,
					0,
					0
				],
				lp: [
					0,
					0,
					0,
					0
				]
			});
			prev = p;
		}
	};
	const yawFor = (n) => Math.atan2(n.x, n.z);
	for (const row of featured.lanternRows) {
		const n = new Vector3().crossVectors(new Vector3(0, 1, 0), row.p1.clone().sub(row.p0)).normalize();
		n.negate();
		wire(row.p0.clone().setY(row.p0.y + .18), row.p1.clone().setY(row.p1.y + .18), 0, .012);
		for (let i = 0; i < row.count; i++) {
			const t = row.count === 1 ? .5 : i / (row.count - 1);
			const p = row.p0.clone().lerp(row.p1, t);
			p.y += .18;
			hang(C, p, yawFor(row.p1.clone().sub(row.p0).normalize()), row.texts[i % row.texts.length], row.scale * rnd.range(.95, 1.05), rnd.range(.9, 1.1), 0, .8);
			if (i % 2 === 0) {
				pool.add({
					pos: p.clone().add(new Vector3(0, -.5, 0)).addScaledVector(n, .3),
					color: [
						1,
						.22,
						.06
					],
					intensity: 3.5,
					distance: 7,
					seed: 1,
					ftype: 0,
					importance: 2
				});
				lightCount++;
			}
		}
	}
	const textsA = [
		"祭",
		"酒",
		"提灯",
		"居",
		"串",
		"焼鳥"
	];
	for (const s of featured.lanternStrings) {
		wire(s.a, s.b, s.sag, .006);
		for (let i = 0; i < s.count; i++) {
			const t = (i + .5) / s.count;
			const p = s.a.clone().lerp(s.b, t);
			p.y -= s.sag * 4 * t * (1 - t);
			const dir = s.b.clone().sub(s.a);
			dir.y = 0;
			dir.normalize();
			hang(C, p, yawFor(new Vector3(-dir.z, 0, dir.x)), rnd.pick(textsA), rnd.range(.75, .9), rnd.range(.8, 1.1), 0, 1.4);
		}
		const mid = s.a.clone().lerp(s.b, .5);
		mid.y -= s.sag + .6;
		pool.add({
			pos: mid,
			color: [
				1,
				.25,
				.07
			],
			intensity: 4,
			distance: 8,
			seed: 1,
			ftype: 0,
			importance: 1.6
		});
		lightCount++;
	}
	for (const tl of featured.tallLanterns) {
		const p = tl.pos.clone();
		p.y += 1.95;
		hang(T, p, Math.PI / 2, tl.text, 1, 1.1, 1, .25);
		pool.add({
			pos: tl.pos.clone().add(new Vector3(0, .6, .6)),
			color: [
				1,
				.25,
				.06
			],
			intensity: 6,
			distance: 9,
			seed: 1,
			ftype: 0,
			importance: 3
		});
		lightCount++;
	}
	const andon = new Batch({
		pivot: 3,
		cell: 4,
		lp: 4
	});
	const andonFrame = new Batch({
		pivot: 3,
		cell: 4,
		lp: 4
	});
	if (A.paper) {
		const pr = layout.promenade;
		let k = 0;
		for (let z = pr.zStart - 8.5; z > pr.zEnd; z -= 18) {
			if (layout.bridges.some((b) => Math.abs(b.z - z) < 8)) continue;
			const pos = new Vector3(pr.xMax - .9, pr.y, z);
			m4.compose(pos, q.identity(), sc.set(1, 1, 1));
			const a = {
				pivot: [
					pos.x,
					pos.y,
					pos.z
				],
				cell: cellOf("祭"),
				lp: [
					seed++,
					1,
					0,
					2
				]
			};
			andon.geometry(A.paper.geometry, m4, a);
			andonFrame.geometry(A.frame.geometry, m4, a);
			if (k++ % 1 === 0) {
				pool.add({
					pos: pos.clone().add(new Vector3(0, .55, 0)),
					color: [
						1,
						.68,
						.38
					],
					intensity: 2.5,
					distance: 7,
					seed: 1,
					ftype: 0,
					importance: 1.2
				});
				lightCount++;
			}
			ctx.physics?.RAPIER && ctx.physics.world.createCollider(ctx.physics.RAPIER.ColliderDesc.cuboid(.2, .45, .2).setTranslation(pos.x, pos.y + .45, pos.z));
		}
	}
	const lp = attribute("lp", "vec4");
	const cell = attribute("cell", "vec4");
	const u = uv();
	const paperMat = new MeshStandardNodeMaterial({ side: 2 });
	paperMat.positionNode = swayPosition();
	const kind = lp.w;
	const pt = paperTex ? texture(paperTex, vec2(u.x.mul(3), u.y.mul(select(kind.greaterThan(.5), float(2.4), float(1))))).rgb : vec3(.8, .1, .05);
	const uu = fract(u.x.mul(2)).sub(.25).div(.5);
	const v = float(1).sub(u.y);
	const vv = select(kind.greaterThan(.5).and(kind.lessThan(1.5)), v.sub(.1).div(.8), v.sub(.2).div(.6));
	const inCell = step(0, uu).mul(step(uu, 1)).mul(step(0, vv)).mul(step(vv, 1));
	const ink = float(1).sub(texture(colorTex, cell.xy.add(vec2(clamp(uu, 0, 1), clamp(vv, 0, 1)).mul(cell.zw))).r).mul(inCell).mul(select(kind.greaterThan(1.5), float(0), float(1)));
	const prof = select(kind.greaterThan(1.5), float(1), sin(v.mul(Math.PI)).pow(1.6));
	const ribN = select(kind.greaterThan(.5), float(34), float(16));
	const rib = smoothstep(0, .22, abs(fract(v.mul(ribN)).sub(.5)).mul(2)).mul(.35).add(.65);
	const ptA = select(kind.greaterThan(1.5), vec3(pt.r.mul(.35).add(.62)), pt);
	const paperLin = ptA.mul(ptA);
	const warm = select(kind.greaterThan(1.5), vec3(1, .82, .55), vec3(1, 1, 1));
	const hot = vec3(1, .42, .12).mul(prof.pow(4)).mul(.35);
	const glow = paperLin.mul(warm).mul(prof.mul(2).add(.12)).add(hot).mul(lp.y).mul(float(1).sub(ink.mul(.96))).mul(select(kind.greaterThan(1.5), float(1), rib));
	paperMat.colorNode = paperLin.mul(.25).mul(float(1).sub(ink.mul(.9)));
	paperMat.emissiveNode = glow.mul(select(kind.greaterThan(1.5), float(1.6), float(1.7)));
	paperMat.roughnessNode = float(.7);
	paperMat.metalnessNode = float(0);
	const capMat = new MeshStandardNodeMaterial();
	capMat.positionNode = swayPosition();
	capMat.colorNode = vec3(.015, .012, .01);
	capMat.roughnessNode = float(.3);
	capMat.metalnessNode = float(.1);
	const wireMat = new MeshStandardNodeMaterial({
		color: 328965,
		roughness: .6,
		metalness: .2
	});
	const frameMat = new MeshStandardNodeMaterial({
		color: 1707528,
		roughness: .55,
		metalness: 0
	});
	const add = (b, m, name) => {
		if (!b.count) return;
		const mesh = new Mesh(b.build(), m);
		mesh.name = name;
		mesh.frustumCulled = false;
		mesh.matrixAutoUpdate = false;
		scene.add(mesh);
	};
	add(paper, paperMat, "lantern_paper");
	add(caps, capMat, "lantern_caps");
	add(wires, wireMat, "lantern_wires");
	add(andon, paperMat, "andon_paper");
	add(andonFrame, frameMat, "andon_frame");
	console.log(`[signage] lanterns: ${seed - 1} (lights ${lightCount})`);
	return { update() {} };
}
//#endregion
//#region src/systems/signage/featured.js
var UP$2 = new Vector3(0, 1, 0);
function nearestFacade(facades, p, normal, minDot = .7, filter = null) {
	let best = null, bd = Infinity;
	for (const f of facades) {
		if (f.normal.dot(normal) < minDot) continue;
		if (filter && !filter(f)) continue;
		const d = f.center.clone().setY(0).distanceTo(new Vector3(p.x, 0, p.z));
		if (d < bd) {
			bd = d;
			best = f;
		}
	}
	return best;
}
function makeFacade(center, normal, width, height, district = "avenue") {
	const n = normal.clone().normalize();
	return {
		center,
		normal: n,
		right: new Vector3().crossVectors(UP$2, n).normalize(),
		width,
		height,
		floors: Math.floor(height / 3.4),
		floorHeight: 3.4,
		district,
		shopfront: true
	};
}
function alongTo(f, p) {
	return p.clone().sub(f.center).dot(f.right);
}
async function buildFeatured(ctx, sb, facades, L) {
	const lay = ctx.layout;
	const reserved = /* @__PURE__ */ new Set();
	const lanternRows = [];
	const lanternStrings = [];
	const tallLanterns = [];
	const byText = (arr, t) => arr.find((d) => d.text === t) || arr[0];
	const ramenF = nearestFacade(facades, new Vector3(-10, 0, 19), new Vector3(1, 0, 0), .8, (f) => f.district === "avenue");
	if (ramenF) {
		reserved.add(ramenF);
		const base = ramenF.center.y - ramenF.height / 2;
		const a = alongTo(ramenF, new Vector3(-10, 0, 19));
		const aa = MathUtils.clamp(a, -ramenF.width / 2 + 2, ramenF.width / 2 - 2);
		const aN = MathUtils.clamp(alongTo(ramenF, new Vector3(-10, 0, 16.5)), -ramenF.width / 2 + .3, ramenF.width / 2 - .3);
		if (L.boxSq[0]) sb.blade(ramenF, aN, (ramenF.fasciaY ?? base + 3.2) + .5, L.boxSq[0], {
			depth: 2.3,
			thick: .4,
			gap: .15,
			maxH: 2.4,
			inten: 2.3,
			housing: [[
				.55,
				.55,
				.57
			], [.7, .35]],
			edge: true,
			lightColor: [
				1,
				.55,
				.45
			],
			lightMul: 1.4,
			importance: 3
		});
		sb.blade(ramenF, aa - 2.6, base + 3.9, byText(L.boxV, "ラーメン"), {
			depth: 1.1,
			maxH: 5.5,
			housing: [[
				.45,
				.03,
				.03
			], [.2, .4]],
			edge: true,
			importance: 3
		});
		sb.blade(ramenF, aa + 3.4, base + 7.5, byText(L.neonV, "居酒屋"), {
			depth: 1,
			maxH: 6,
			tint: NEON.amber,
			ftype: 0,
			importance: 2
		});
		sb.flat(ramenF, aa, base + 3.25, byText(L.boxH, "ラーメン 一番"), {
			width: 5.2,
			maxH: .9,
			depth: .25,
			inten: 2,
			importance: 2
		});
		const p0 = ramenF.center.clone().addScaledVector(ramenF.right, aa - 2.2).addScaledVector(ramenF.normal, .7);
		p0.y = base + 2.95;
		const p1 = ramenF.center.clone().addScaledVector(ramenF.right, aa + 2.6).addScaledVector(ramenF.normal, .7);
		p1.y = base + 2.95;
		lanternRows.push({
			p0,
			p1,
			count: 6,
			texts: [
				"ら",
				"ー",
				"め",
				"ん",
				"ら",
				"ー"
			],
			scale: 1
		});
	}
	const karF = nearestFacade(facades, new Vector3(10, 0, 4), new Vector3(-1, 0, 0), .8, (f) => f.district === "avenue");
	if (karF) {
		reserved.add(karF);
		const base = karF.center.y - karF.height / 2;
		const a = MathUtils.clamp(alongTo(karF, new Vector3(10, 0, 6)), -karF.width / 2 + 1, karF.width / 2 - 1);
		sb.blade(karF, a, base + 4.5, byText(L.neonV, "カラオケ"), {
			depth: 1.5,
			maxH: 8,
			tint: NEON.magenta,
			ftype: 0,
			inten: 7.5,
			edge: true,
			importance: 3,
			lightMul: 1.5
		});
		sb.blade(karF, a - 4.2, base + 4.2, byText(L.boxV, "パチンコ"), {
			depth: 1,
			maxH: 5,
			importance: 2
		});
		sb.flat(karF, a - 1.5, base + 3.5, byText(L.boxH, "カラオケ"), {
			width: 5,
			maxH: 1,
			importance: 2
		});
		if (L.misc.sign24) sb.flat(karF, a + 2.5, base + 2.4, L.misc.sign24, {
			width: .8,
			depth: .15,
			inten: 2.2
		});
	}
	{
		const [ox, oy, oz] = lay.overlook.position;
		const f = makeFacade(new Vector3(ox + 8.2, oy, oz - 5.5), new Vector3(-1, 0, .25), 2, 20);
		const ds = L.misc.neonOverlook || byText(L.neonV, "ネオン");
		sb.blade(f, 0, oy - 2.4, ds, {
			depth: 1.35,
			maxH: 7.8,
			tint: NEON.blue,
			inten: 8,
			ftype: 0,
			edge: true,
			gap: .3,
			importance: 4
		});
		sb.bar(new Vector3(f.center.x, oy - 12, f.center.z), new Vector3(f.center.x, oy + 5, f.center.z), .12, [
			.1,
			.1,
			.11
		], [.8, .5]);
	}
	sb.lightScale = .6;
	const al = lay.alley;
	const alleyF = facades.filter((f) => f.district === "alley");
	const nomF = nearestFacade(alleyF, new Vector3(-36, 0, al.z - al.width / 2), new Vector3(0, 0, 1), .8);
	if (nomF && L.misc.nomiya) {
		reserved.add(nomF);
		const base = nomF.center.y - nomF.height / 2;
		const a = alongTo(nomF, new Vector3(-36, 0, 0));
		sb.flat(nomF, a, base + 3.1, L.misc.nomiya, {
			width: 2.2,
			depth: .3,
			inten: 2.2,
			housing: [[
				.08,
				.05,
				.03
			], [.1, .6]],
			lightColor: [
				1,
				.75,
				.5
			],
			importance: 3
		});
		sb.blade(nomF, a + 2.1, base + 3.4, byText(L.neonV, "やきとり"), {
			depth: .7,
			maxH: 3.2,
			tint: NEON.red,
			importance: 2
		});
		const tp = nomF.center.clone().addScaledVector(nomF.right, a - 1.7).addScaledVector(nomF.normal, .5);
		tp.y = base + 2.6;
		tallLanterns.push({
			pos: tp,
			text: "やきとり"
		});
	}
	const ggF = nearestFacade(alleyF, new Vector3(-46, 0, al.z + al.width / 2), new Vector3(0, 0, -1), .8);
	if (ggF && L.misc.goodgames) {
		reserved.add(ggF);
		const base = ggF.center.y - ggF.height / 2;
		const a = alongTo(ggF, new Vector3(-46, 0, 0));
		const yy = alleyGroundY(lay, -46) + 3.4;
		sb.flat(ggF, a, Math.max(base + 2.8, yy), L.misc.goodgames, {
			width: 3.2,
			depth: .003,
			off: .01,
			noHousing: true,
			inten: .35,
			tint: [
				1,
				1,
				1
			],
			light: false,
			back: [
				.03,
				.03,
				.03
			]
		});
		sb.light(ggF.center.clone().addScaledVector(ggF.right, a).addScaledVector(ggF.normal, 1.2).setY(Math.max(base + 4.5, yy + 1.2)), [
			1,
			.9,
			.8
		], 6, 7, 1, 0);
		sb.blade(ggF, a - 2.6, Math.max(base + 3.2, yy - .5), byText(L.boxV, "飲み屋"), {
			depth: .7,
			maxH: 3.5,
			importance: 2
		});
	}
	for (let x = al.xStart - 4; x > al.xEnd + 4; x -= 7.5) {
		const gy = alleyGroundY(lay, x);
		const sag = .5;
		const a = new Vector3(x, gy + 4.3, al.z - al.width / 2 + .1);
		const b = new Vector3(x - 1.5, gy + 4.5, al.z + al.width / 2 - .1);
		lanternStrings.push({
			a,
			b,
			sag,
			count: 4
		});
	}
	for (const f of alleyF) if (sb.rnd() < .5) {
		const base = f.center.y - f.height / 2;
		const a = sb.rnd.range(-f.width / 3, f.width / 3);
		const p0 = f.center.clone().addScaledVector(f.right, a - .6).addScaledVector(f.normal, .45);
		p0.y = base + 2.5;
		const p1 = f.center.clone().addScaledVector(f.right, a + .6).addScaledVector(f.normal, .45);
		p1.y = base + 2.5;
		lanternRows.push({
			p0,
			p1,
			count: 2,
			texts: sb.rnd() < .5 ? ["居", "酒"] : ["焼鳥", "酒"],
			scale: .9
		});
	}
	sb.lightScale = 1;
	const izF = nearestFacade(facades, new Vector3(10, 0, -30), new Vector3(-1, 0, 0), .8, (f) => f.district === "avenue" && !reserved.has(f));
	if (izF) {
		reserved.add(izF);
		const base = izF.center.y - izF.height / 2;
		sb.flat(izF, 0, base + 3.6, byText(L.neonH, "IZAKAYA"), {
			width: 4.2,
			maxH: 1,
			depth: .12,
			tint: NEON.amber,
			importance: 2
		});
		sb.blade(izF, -izF.width / 2 + 1.2, base + 4.5, byText(L.neonV, "居酒屋"), {
			depth: 1.2,
			maxH: 6,
			tint: NEON.red,
			importance: 2
		});
		sb.blade(izF, izF.width / 2 - 1.2, base + 5, byText(L.neonV, "ホテル"), {
			depth: 1.2,
			maxH: 7,
			tint: NEON.violet,
			importance: 2
		});
		const p0 = izF.center.clone().addScaledVector(izF.right, -2.4).addScaledVector(izF.normal, .6);
		p0.y = base + 2.9;
		const p1 = izF.center.clone().addScaledVector(izF.right, 2.4).addScaledVector(izF.normal, .6);
		p1.y = base + 2.9;
		lanternRows.push({
			p0,
			p1,
			count: 5,
			texts: [
				"居",
				"酒",
				"屋",
				"酒",
				"祭"
			],
			scale: 1
		});
	}
	return {
		reserved,
		lanternRows,
		lanternStrings,
		tallLanterns
	};
}
//#endregion
//#region src/systems/signage/billboards.js
var UP$1 = new Vector3(0, 1, 0);
function mkMiraiMaterial(tex) {
	const m = new MeshStandardNodeMaterial();
	const t = uTime;
	const u0 = uv();
	const z = sin(t.mul(.12)).mul(.015).add(.975);
	const pan = vec2(sin(t.mul(.07)).mul(.006), cos(t.mul(.05)).mul(.008));
	let u1 = u0.sub(.5).mul(z).add(.5).add(pan);
	const gwin = step(.86, hash(floor(t.mul(4)).add(17))).mul(step(.5, hash(floor(t.mul(.5)).add(3))));
	const off = hash(floor(u0.y.mul(38)).add(floor(t.mul(30)).mul(57)).add(11)).sub(.5).mul(.05).mul(gwin);
	const ca = float(.003).add(gwin.mul(.012));
	const uR = u1.add(vec2(off.add(ca), 0)), uG = u1.add(vec2(off, 0)), uB = u1.add(vec2(off.sub(ca), 0));
	const r = texture(tex, uR).r, g = texture(tex, uG).g, b = texture(tex, uB).b;
	let col = vec3(r, g, b);
	col = col.mul(col);
	const pu = u0.mul(vec2(9, 13.5)).add(vec2(sin(t.mul(.3)).mul(.6), t.mul(.55)));
	const cid = floor(pu);
	const h1 = hash(cid.x.add(cid.y.mul(97)).add(1e3));
	const h2 = hash(cid.x.add(cid.y.mul(97)).add(2e3));
	const pc = fract(pu).sub(vec2(h1.mul(.6).add(.2), h2.mul(.6).add(.2)));
	const petal = smoothstep(.07, .02, length(pc.mul(vec2(1, 1.6)))).mul(step(.55, h1));
	col = col.add(vec3(1, .55, .75).mul(petal).mul(.9));
	const sweep = smoothstep(.06, 0, abs(fract(u0.x.mul(.6).add(u0.y.mul(.4)).sub(t.mul(.07))).sub(.5))).mul(.35);
	const roll = exp(abs(fract(u0.y.sub(t.mul(.18))).sub(.5)).mul(-40)).mul(.12);
	const rows = sin(u0.y.mul(1536 * 3.14159)).mul(.06).add(.94);
	const flash = float(1).add(gwin.mul(.4));
	const e = col.mul(float(1).add(sweep).add(roll)).mul(rows).mul(flash).mul(2.6);
	m.colorNode = vec3(.01);
	m.emissiveNode = e;
	m.roughnessNode = float(.5);
	m.metalnessNode = float(0);
	return m;
}
function mkScreenMaterial(tex) {
	const m = new MeshStandardNodeMaterial();
	const t = uTime;
	const u0 = uv();
	const sd = attribute("sd", "vec2");
	const period = float(6);
	const tt = t.add(sd.x.mul(2.3));
	const idx = floor(tt.div(period));
	const ph = fract(tt.div(period));
	const cellOf = (i) => {
		const k = fract(i.mul(.25)).mul(4).add(.01).floor();
		return vec2(k.mod(2), floor(k.div(2)));
	};
	const ca = cellOf(idx.add(sd.x)), cb = cellOf(idx.add(sd.x).add(1));
	const wipe = smoothstep(.9, 1, ph);
	const showB = step(u0.x, wipe);
	const zoom = ph.mul(.04).oneMinus();
	const lu = u0.sub(.5).mul(zoom).add(.5);
	const sAf = texture(tex, vec2(ca.x.add(lu.x), float(1).sub(ca.y).add(lu.y)).mul(.5));
	const sBf = texture(tex, vec2(cb.x.add(u0.x), float(1).sub(cb.y).add(u0.y)).mul(.5));
	const c = mix(sAf.rgb, sBf.rgb, showB);
	const lin = c.mul(c);
	const scan = sin(u0.y.mul(720)).mul(.08).add(.92);
	const bar = smoothstep(.02, 0, abs(u0.x.sub(wipe))).mul(step(.9, ph)).mul(3);
	m.colorNode = vec3(.01);
	m.emissiveNode = lin.mul(scan).mul(sd.y).add(vec3(.6, .9, 1).mul(bar));
	m.roughnessNode = float(.35);
	m.metalnessNode = float(0);
	return m;
}
function mkHoloMaterial(tex, tint, cell) {
	const m = new MeshBasicNodeMaterial({
		transparent: true,
		depthWrite: false,
		blending: 2,
		side: 2
	});
	const t = uTime;
	const u0 = uv();
	const flick = step(.06, hash(floor(t.mul(14)).add(5))).mul(.25).add(.75);
	const jitter = step(.95, hash(floor(t.mul(6)).add(9))).mul(hash(floor(u0.y.mul(60)).add(floor(t.mul(40)))).sub(.5)).mul(.03);
	const s = texture(tex, vec2(float(cell[0]).add(clamp(u0.x.add(jitter), 0, 1)), float(1 - cell[1]).add(u0.y)).mul(.5));
	const lum = dot(s.rgb, vec3(.3, .55, .15));
	const lines = sin(u0.y.mul(420).sub(t.mul(6))).mul(.5).add(.5).pow(2).mul(.55).add(.45);
	const edge = smoothstep(0, .06, u0.x).mul(smoothstep(1, .94, u0.x)).mul(smoothstep(0, .05, u0.y)).mul(smoothstep(1, .95, u0.y));
	const base = mix(vec3(...tint).mul(lum), s.rgb.mul(s.rgb), .45);
	const fres = abs(dot(normalWorld, positionWorld.sub(cameraPosition).normalize())).oneMinus().mul(.5).add(.6);
	const c = base.mul(lines).mul(flick).mul(edge).mul(fres).mul(1.6);
	m.colorNode = vec4(c, 1);
	m.fog = true;
	return m;
}
function mkRingMaterial(colorTex, uvr, tint) {
	const m = new MeshBasicNodeMaterial({
		transparent: true,
		depthWrite: false,
		blending: 2,
		side: 2
	});
	const t = uTime;
	const u0 = uv();
	const uu = fract(u0.x.mul(2).add(t.mul(.02)));
	const s = texture(colorTex, vec2(mix(float(uvr[0]), float(uvr[2]), uu), mix(float(uvr[1]), float(uvr[3]), u0.y)));
	const lines = sin(u0.y.mul(60).sub(t.mul(4))).mul(.25).add(.75);
	const c = vec3(...tint).mul(s.r.mul(s.r)).mul(lines).mul(3);
	m.colorNode = vec4(c, 1);
	return m;
}
async function buildBillboards(ctx, sb, L, pool, facades) {
	const { scene, assets, layout, camera } = ctx;
	const [miraiTex, adsTex] = await Promise.all([assets.texture("textures/signage/billboard_mirai.png", { srgb: false }), assets.texture("textures/signage/ads_grid.png", { srgb: false })]);
	for (const t of [miraiTex, adsTex]) if (t) {
		t.wrapS = t.wrapT = ClampToEdgeWrapping;
		t.needsUpdate = true;
	}
	const ov = new Vector3(...layout.overlook.position);
	const fwd = new Vector3(...layout.overlook.lookAt).clone().sub(ov).setY(0).normalize();
	const right = new Vector3().crossVectors(fwd, UP$1).normalize();
	const dist = 50, lateral = -14.5;
	const bbW = 13, bbH = 19.5;
	let center = ov.clone().addScaledVector(fwd, dist).addScaledVector(right, lateral);
	let normal = ov.clone().sub(center).setY(0).normalize();
	let mounted = null;
	for (const f of facades) {
		if (f.virtual) break;
		const toCam = ov.clone().sub(f.center).setY(0);
		const d = toCam.length();
		toCam.normalize();
		if (f.normal.dot(toCam) < .75 || d < 30 || d > 90 || f.width < 14 || f.height < 24) continue;
		const dir = f.center.clone().sub(ov).setY(0).normalize();
		const ang = Math.atan2(dir.clone().cross(fwd).y, dir.dot(fwd));
		if (ang < .15 || ang > .7) continue;
		if (!mounted || Math.abs(ang - .42) < mounted.s) mounted = {
			f,
			s: Math.abs(ang - .42)
		};
	}
	if (mounted) {
		center = mounted.f.center.clone().addScaledVector(mounted.f.normal, .6);
		normal = mounted.f.normal.clone();
	}
	center.y = ov.y - 2;
	const bRight = makeFacade(center.clone(), normal, 15, 23.5).right;
	{
		const geo = new PlaneGeometry(bbW, bbH);
		const mesh = new Mesh(geo, mkMiraiMaterial(miraiTex));
		mesh.position.copy(center).addScaledVector(normal, .42);
		mesh.lookAt(mesh.position.clone().add(normal));
		mesh.name = "billboard_mirai";
		scene.add(mesh);
		const hcol = [
			.03,
			.03,
			.035
		], hmr = [.7, .45];
		sb.hbox(center, [
			bRight,
			UP$1,
			normal
		], [
			6.85,
			10.1,
			.4
		], hcol, hmr, /* @__PURE__ */ new Set(["+z"]));
		const fc = center.clone().addScaledVector(normal, .42);
		for (const s of [-1, 1]) {
			sb.hbox(fc.clone().addScaledVector(UP$1, s * 9.92), [
				bRight,
				UP$1,
				normal
			], [
				6.85,
				.17,
				.05
			], hcol, hmr);
			sb.hbox(fc.clone().addScaledVector(bRight, s * 6.67), [
				bRight,
				UP$1,
				normal
			], [
				.17,
				bbH / 2,
				.05
			], hcol, hmr);
			sb.strip(fc.clone().addScaledVector(UP$1, s * 10.11).addScaledVector(normal, 0), bRight, normal, 6.85, .04, UP$1.clone().multiplyScalar(s), NEON.pink, 5, 3, 0);
		}
		const steel = [[
			.1,
			.1,
			.11
		], [.85, .5]];
		const back = center.clone().addScaledVector(normal, -.6);
		for (const s of [-.38, .38]) {
			const top = back.clone().addScaledVector(bRight, s * bbW);
			top.y = center.y + bbH / 2;
			const bot = top.clone();
			bot.y = 0;
			sb.bar(bot, top, .32, ...steel);
		}
		for (let y = 2; y < center.y - bbH / 2; y += 4) {
			const a = back.clone().addScaledVector(bRight, -.38 * bbW);
			a.y = y;
			const b = back.clone().addScaledVector(bRight, .38 * bbW);
			b.y = y + 4;
			sb.bar(a, b, .08, ...steel);
			sb.bar(a.clone().setY(y + 4), b.clone().setY(y), .08, ...steel);
		}
		for (const [sx, sy, c] of [
			[
				-.3,
				-.3,
				[
					1,
					.3,
					.7
				]
			],
			[
				.3,
				-.3,
				[
					.7,
					.3,
					1
				]
			],
			[
				0,
				.3,
				[
					1,
					.45,
					.8
				]
			],
			[
				0,
				-.55,
				[
					.9,
					.35,
					.9
				]
			]
		]) pool.add({
			pos: center.clone().addScaledVector(bRight, sx * bbW).addScaledVector(normal, 4).add(new Vector3(0, sy * bbH, 0)),
			color: c,
			intensity: 160,
			distance: 24,
			seed: 1,
			ftype: 0,
			importance: 4
		});
		const kz = L.chanH.find((d) => d.text === "KAZE TECH");
		if (kz) {
			const kW = 15, kH = kW / kz.aspect;
			const kc = center.clone().addScaledVector(normal, .3);
			kc.y = center.y + bbH / 2 + 1.4 + kH / 2;
			sb.F.quad(kc, bRight, UP$1, kW / 2, kH / 2, normal, kz.rect.uv, {
				tint: [
					.35,
					.95,
					1
				],
				sp: [
					10,
					6,
					77,
					0
				],
				back: [
					0,
					0,
					0
				]
			});
			sb.bar(kc.clone().addScaledVector(normal, -.3).addScaledVector(bRight, -6).setY(center.y + bbH / 2), kc.clone().addScaledVector(normal, -.3).addScaledVector(bRight, -6).setY(kc.y + kH / 2), .06, ...steel);
			sb.bar(kc.clone().addScaledVector(normal, -.3).addScaledVector(bRight, kW * .4).setY(center.y + bbH / 2), kc.clone().addScaledVector(normal, -.3).addScaledVector(bRight, kW * .4).setY(kc.y + kH / 2), .06, ...steel);
			sb.bar(kc.clone().addScaledVector(normal, -.3).addScaledVector(bRight, -15 / 2), kc.clone().addScaledVector(normal, -.3).addScaledVector(bRight, kW / 2), .05, ...steel);
			pool.add({
				pos: kc.clone().addScaledVector(normal, 2),
				color: [
					.35,
					.9,
					1
				],
				intensity: 60,
				distance: 20,
				seed: 1,
				ftype: 0,
				importance: 3
			});
		}
		if (ctx.physics?.RAPIER) {
			const { RAPIER, world } = ctx.physics;
			for (const s of [-.38, .38]) {
				const p = back.clone().addScaledVector(bRight, s * bbW);
				world.createCollider(RAPIER.ColliderDesc.cuboid(.35, center.y / 2, .35).setTranslation(p.x, center.y / 2, p.z));
			}
		}
	}
	const scrBatch = {
		pos: [],
		uv: [],
		sd: [],
		idx: []
	};
	const addScreen = (c, r, up, n, w, h, seed, inten) => {
		const base = scrBatch.pos.length / 3;
		for (const [su, sv] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		]) {
			const p = c.clone().addScaledVector(r, su * w / 2).addScaledVector(up, sv * h / 2);
			scrBatch.pos.push(p.x, p.y, p.z);
			scrBatch.uv.push((su + 1) / 2, (sv + 1) / 2);
			scrBatch.sd.push(seed, inten);
		}
		scrBatch.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
	};
	const corner = facades.filter((f) => (f.district === "cross" || f.district === "avenue") && f.normal.z > .8 && Math.abs(f.center.x) < 40 && f.height > 20);
	let sIdx = 0;
	for (const f of corner) {
		if (sIdx > 6) break;
		if (!(Math.abs(f.center.x) - f.width / 2 < 14)) continue;
		const w = Math.min(f.width * .7, 9), h = w;
		const c = f.center.clone().addScaledVector(f.normal, .35);
		c.y = Math.min(f.center.y + f.height / 2 - h / 2 - 1.5, 12 + h / 2 + sIdx % 3 * 3);
		sb.hbox(c.clone().addScaledVector(f.normal, -.15), [
			f.right,
			UP$1,
			f.normal
		], [
			w / 2 + .25,
			h / 2 + .25,
			.2
		], [
			.03,
			.03,
			.035
		], [.6, .45]);
		addScreen(c.clone().addScaledVector(f.normal, .06), f.right, UP$1, f.normal, w, h, sIdx * 1.7, 2.4);
		pool.add({
			pos: c.clone().addScaledVector(f.normal, 4),
			color: [
				.8,
				.5,
				1
			],
			intensity: 70,
			distance: 22,
			seed: 1,
			ftype: 0,
			importance: 2.5
		});
		sIdx++;
	}
	console.log(`[signage] video screens: ${sIdx}`);
	if (scrBatch.idx.length && adsTex) {
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(scrBatch.pos, 3));
		g.setAttribute("uv", new Float32BufferAttribute(scrBatch.uv, 2));
		g.setAttribute("sd", new Float32BufferAttribute(scrBatch.sd, 2));
		g.setIndex(scrBatch.idx);
		g.computeVertexNormals();
		const mesh = new Mesh(g, mkScreenMaterial(adsTex));
		mesh.frustumCulled = false;
		mesh.name = "signage_screens";
		scene.add(mesh);
	}
	const holos = [];
	if (adsTex) {
		const mk = (cell, pos, w, h, tint, yaw) => {
			const mesh = new Mesh(new PlaneGeometry(w, h), mkHoloMaterial(adsTex, tint, cell));
			mesh.position.copy(pos);
			mesh.rotation.y = yaw;
			mesh.renderOrder = 10;
			mesh.name = "holo";
			scene.add(mesh);
			holos.push(mesh);
			pool.add({
				pos: pos.clone().add(new Vector3(0, -h / 2, 0)),
				color: tint,
				intensity: 30,
				distance: 18,
				seed: 1,
				ftype: 0,
				importance: 2
			});
		};
		const cz = layout.crossStreets.zs;
		mk([1, 0], new Vector3(-3, 15, cz[0] - 4), 9, 9, [
			1,
			.4,
			.9
		], .15);
		mk([0, 1], new Vector3(4, 17, cz[1] + 3), 12, 12, [
			1,
			.5,
			.25
		], -.1);
		mk([0, 0], new Vector3(-2, 14, cz[2]), 10, 10, [
			.3,
			1,
			.8
		], 0);
	}
	let ring = null;
	if (L.misc.holoRing && sb.colorTex) {
		const cz = layout.crossStreets.zs[0];
		ring = new Mesh(new CylinderGeometry(6, 6, 1.4, 96, 1, true), mkRingMaterial(sb.colorTex, L.misc.holoRing.rect.uv, [
			.3,
			.9,
			1
		]));
		ring.position.set(0, 21, cz);
		ring.renderOrder = 11;
		ring.name = "holo_ring";
		scene.add(ring);
	}
	const kois = [];
	{
		const prof = [];
		const Lk = 7;
		for (let i = 0; i <= 24; i++) {
			const s = i / 24;
			const r = .95 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.05)), .8) * (.35 + .65 * s) + .03;
			prof.push(new Vector2(r, (s - .5) * Lk));
		}
		const body = new LatheGeometry(prof, 28);
		body.rotateX(Math.PI / 2);
		body.scale(1, .75, 1);
		const fin = (pts) => {
			const sh = new Shape(pts.map(([x, y]) => new Vector2(x, y)));
			return new ShapeGeometry(sh, 6);
		};
		const tail = fin([
			[0, 0],
			[1.6, -1.8],
			[.4, -1.3],
			[0, -1.6],
			[-.4, -1.3],
			[-1.6, -1.8]
		]);
		tail.rotateX(-Math.PI / 2);
		tail.translate(0, 0, -3.3);
		tail.rotateZ(Math.PI / 2);
		const finL = fin([
			[0, 0],
			[1.4, -.6],
			[1, .4]
		]);
		finL.rotateX(-Math.PI / 2);
		finL.translate(.5, -.3, 1);
		const finR = finL.clone();
		finR.scale(-1, 1, 1);
		const { mergeGeometries } = await __vitePreload(async () => {
			const { mergeGeometries } = await import("./BufferGeometryUtils-C1n_4ejS.js");
			return { mergeGeometries };
		}, __vite__mapDeps([0,1,2]), import.meta.url);
		const strip = (g) => {
			const o = g.index ? g.toNonIndexed() : g;
			for (const k of Object.keys(o.attributes)) if (![
				"position",
				"normal",
				"uv"
			].includes(k)) o.deleteAttribute(k);
			if (!o.attributes.normal) o.computeVertexNormals();
			return o;
		};
		const koiGeo = mergeGeometries([
			strip(body),
			strip(tail),
			strip(finL),
			strip(finR)
		]);
		const mkKoiMat = (cA, cB, phase) => {
			const m = new MeshBasicNodeMaterial({
				transparent: true,
				depthWrite: false,
				blending: 2,
				side: 2
			});
			const t = uTime.add(phase);
			const p = positionLocal;
			const tailW = smoothstep(Lk * .45, -3.5, p.z).pow(1.6);
			m.positionNode = vec3(p.x.add(sin(p.z.mul(.9).sub(t.mul(3.2))).mul(.55).mul(tailW)), p.y, p.z);
			const vdir = positionWorld.sub(cameraPosition).normalize();
			const fres = abs(dot(normalWorld, vdir)).oneMinus().pow(1.5);
			const patch = smoothstep(.45, .6, hash(floor(p.z.mul(1.3)).add(floor(p.x.add(2).mul(1.6)).mul(13)).add(7)));
			const col = mix(vec3(...cA), vec3(...cB), patch);
			const scan = sin(p.z.mul(22).sub(t.mul(9))).mul(.5).add(.5).pow(3).mul(.8).add(.35);
			const flick = step(.05, hash(floor(t.mul(11)).add(23))).mul(.3).add(.7);
			m.colorNode = vec4(col.mul(fres.mul(2.6).add(.12)).mul(scan).mul(flick).mul(1.3), 1);
			return m;
		};
		const cz = layout.crossStreets.zs;
		const specs = [{
			c: new Vector3(0, 19, cz[0] + 22),
			r: 9,
			h: 2.2,
			sp: .22,
			cA: [
				1,
				.35,
				.08
			],
			cB: [
				.9,
				.95,
				1
			],
			ph: 0
		}, {
			c: new Vector3(1, 23, cz[0] - 30),
			r: 12,
			h: 3,
			sp: -.16,
			cA: [
				.2,
				.8,
				1
			],
			cB: [
				1,
				.3,
				.8
			],
			ph: 3
		}];
		for (const s of specs) {
			const mesh = new Mesh(koiGeo, mkKoiMat(s.cA, s.cB, s.ph));
			mesh.renderOrder = 12;
			mesh.frustumCulled = false;
			mesh.name = "holo_koi";
			scene.add(mesh);
			kois.push({
				mesh,
				...s
			});
			pool.add({
				pos: s.c.clone(),
				color: s.cA,
				intensity: 25,
				distance: 18,
				seed: 1,
				ftype: 0,
				importance: 1.5
			});
		}
	}
	const holoBaseY = holos.map((h) => h.position.y);
	return {
		ring,
		update(dt, t) {
			for (let i = 0; i < holos.length; i++) holos[i].position.y = holoBaseY[i] + Math.sin(t * .6 + i) * .25;
			if (ring) ring.rotation.y = t * .25;
			for (const k of kois) {
				const a = t * k.sp + k.ph;
				k.mesh.position.set(k.c.x + Math.cos(a) * k.r * .55, k.c.y + Math.sin(a * 2.1) * k.h * .5, k.c.z + Math.sin(a) * k.r);
				const dx = -Math.sin(a) * k.r * .55 * k.sp, dz = Math.cos(a) * k.r * k.sp, dy = Math.cos(a * 2.1) * k.h * .5 * 2.1 * k.sp;
				k.mesh.rotation.set(0, 0, 0);
				k.mesh.lookAt(k.mesh.position.x + dx, k.mesh.position.y + dy, k.mesh.position.z + dz);
			}
		}
	};
}
//#endregion
//#region src/systems/signage/street.js
var UP = new Vector3(0, 1, 0);
function parts(gltf) {
	const out = {};
	if (!gltf) return out;
	gltf.scene.updateMatrixWorld(true);
	for (const top of gltf.scene.children) {
		const list = [];
		top.traverse((o) => {
			if (o.isMesh) list.push(o);
		});
		if (list.length) out[top.name] = list;
	}
	return out;
}
var each = (list, fn) => {
	for (const m of list || []) fn(m.geometry, m.matrixWorld);
};
var CYCLE = 22;
function sigState(phase, t) {
	const c = ((t + 3) % CYCLE + CYCLE) % CYCLE;
	const local = phase === 0 ? c : (c + CYCLE / 2) % CYCLE;
	if (local < 8) return 0;
	if (local < 10.5) return 1;
	return 2;
}
function pedState(phase, t) {
	const c = ((t + 3) % CYCLE + CYCLE) % CYCLE;
	const local = phase === 0 ? c : (c + CYCLE / 2) % CYCLE;
	if (local < 6) return 0;
	if (local < 8) return Math.floor(local * 4) % 2 ? 1 : 0;
	return 2;
}
async function buildStreet(ctx, sb, L) {
	const { assets, layout, scene } = ctx;
	const [gL, gT, gP, gU] = await Promise.all([
		"streetlamp",
		"traffic_signal",
		"ped_signal",
		"utility_pole"
	].map((n) => assets.gltf(`models/signage/${n}.glb`)));
	const SL = parts(gL), TS = parts(gT), PS = parts(gP), UP_ = parts(gU);
	const groundY = (x, z) => {
		try {
			const h = ctx.api.ground?.heightAt?.(x, z);
			return Number.isFinite(h) ? h : null;
		} catch {
			return null;
		}
	};
	const physics = ctx.physics;
	const collider = (x, y, z, hh, r) => {
		if (physics?.RAPIER) physics.world.createCollider(physics.RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y + hh, z));
	};
	const m4 = new Matrix4(), q = new Quaternion(), one = new Vector3(1, 1, 1);
	const metal = {
		col: [
			.38,
			.39,
			.4
		],
		mr: [.85, .38]
	};
	const av = layout.avenue, cs = layout.crossStreets;
	const sideY = av.curbHeight;
	const lampAt = (x, z, yaw, warm) => {
		if (!SL.body) return;
		const y = groundY(x, z) ?? sideY;
		m4.compose(new Vector3(x, y, z), q.setFromAxisAngle(UP, yaw), one);
		each(SL.body, (g, mw) => sb.H.geometry(g, m4.clone().multiply(mw), metal));
		const col = warm ? [
			1,
			.62,
			.3
		] : [
			.85,
			.92,
			1
		];
		each(SL.lens, (g, mw) => sb.F.geometry(g, m4.clone().multiply(mw), {
			tint: col,
			sp: [
				2,
				9,
				0,
				0
			],
			back: [
				0,
				0,
				0
			]
		}));
		const lp = new Vector3(2.2, 7.75, 0).applyAxisAngle(UP, yaw).add(new Vector3(x, y, z));
		sb.light(lp, col, 55, 22, 0, 0, 1.4);
		collider(x, y, z, 4, .13);
	};
	const nearCross = (z, pad) => cs.zs.some((c) => Math.abs(z - c) < cs.roadHalfWidth + cs.sidewalkWidth + pad);
	let k = 0;
	for (let z = av.zStart - 6; z > av.zEnd + 5; z -= 26) {
		if (nearCross(z, 3)) continue;
		const warm = k++ % 5 !== 3;
		lampAt(-(av.roadHalfWidth + .55), z, 0, warm);
		lampAt(av.roadHalfWidth + .55, z - 13, Math.PI, warm);
	}
	for (const zc of cs.zs) for (let x = cs.xStart + 10; x < cs.xEnd - 5; x += 28) {
		if (Math.abs(x) < av.roadHalfWidth + av.sidewalkWidth + 4) continue;
		lampAt(x, zc - (cs.roadHalfWidth + .5), -Math.PI / 2, true);
		lampAt(x + 14, zc + (cs.roadHalfWidth + .5), Math.PI / 2, true);
	}
	const sig = {
		pos: [],
		nor: [],
		sig: [],
		uv: [],
		idx: []
	};
	const sigCands = [];
	const addLens = (geom, mat, phase, lamp, uvFn) => {
		const P = geom.attributes.position, N = geom.attributes.normal;
		const base = sig.pos.length / 3;
		const nm = new Matrix3().getNormalMatrix(mat);
		const v = new Vector3(), n = new Vector3();
		geom.computeBoundingBox();
		const bb = geom.boundingBox;
		for (let i = 0; i < P.count; i++) {
			v.fromBufferAttribute(P, i);
			const lu = (v.x - bb.min.x) / (bb.max.x - bb.min.x + 1e-6), lv = (v.y - bb.min.y) / (bb.max.y - bb.min.y + 1e-6);
			v.applyMatrix4(mat);
			n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
			sig.pos.push(v.x, v.y, v.z);
			sig.nor.push(n.x, n.y, n.z);
			sig.sig.push(phase, lamp);
			const uvv = uvFn ? uvFn(lu, lv) : [0, 0];
			sig.uv.push(uvv[0], uvv[1]);
		}
		const I = geom.index;
		if (I) for (let i = 0; i < I.count; i++) sig.idx.push(base + I.getX(i));
		else for (let i = 0; i < P.count; i++) sig.idx.push(base + i);
	};
	const signalAt = (x, z, yaw, phase) => {
		if (!TS.body) return;
		const y = groundY(x, z) ?? sideY;
		m4.compose(new Vector3(x, y, z), q.setFromAxisAngle(UP, yaw), one);
		each(TS.body, (g, mw) => sb.H.geometry(g, m4.clone().multiply(mw), {
			col: [
				.42,
				.43,
				.43
			],
			mr: [.8, .42]
		}));
		[
			"lensG",
			"lensY",
			"lensR"
		].forEach((nm, i) => each(TS[nm], (g, mw) => addLens(g, m4.clone().multiply(mw), phase, i)));
		const c = {
			pos: new Vector3(4, 5.2, 0).applyAxisAngle(UP, yaw).add(new Vector3(x, y, z)),
			color: [
				0,
				1,
				.6
			],
			intensity: 10,
			distance: 13,
			importance: 2,
			phase,
			kind: "sig"
		};
		sigCands.push(sb.pool.add(c));
		collider(x, y, z, 3, .14);
	};
	const pedAt = (x, z, yaw, phase) => {
		if (!PS.body) return;
		const y = groundY(x, z) ?? sideY;
		m4.compose(new Vector3(x, y, z), q.setFromAxisAngle(UP, yaw), one);
		each(PS.body, (g, mw) => sb.H.geometry(g, m4.clone().multiply(mw), {
			col: [
				.42,
				.43,
				.43
			],
			mr: [.8, .42]
		}));
		const R = L.misc.pedR.rect.uv, G = L.misc.pedG.rect.uv;
		each(PS.pedR, (g, mw) => addLens(g, m4.clone().multiply(mw), phase, 3, (u, v) => [R[0] + (R[2] - R[0]) * u, R[1] + (R[3] - R[1]) * v]));
		each(PS.pedG, (g, mw) => addLens(g, m4.clone().multiply(mw), phase, 4, (u, v) => [G[0] + (G[2] - G[0]) * u, G[1] + (G[3] - G[1]) * v]));
		collider(x, y, z, 1.5, .08);
	};
	const ex = av.roadHalfWidth + .6, ez = cs.roadHalfWidth + .6;
	for (const zc of cs.zs) {
		signalAt(-ex, zc - ez, 0, 0);
		signalAt(ex, zc + ez, Math.PI, 0);
		signalAt(ex, zc - ez, -Math.PI / 2, 1);
		signalAt(-ex, zc + ez, Math.PI / 2, 1);
		pedAt(-ex - 1.2, zc + ez + .4, 0, 0);
		pedAt(-ex - 1.2, zc - ez - .4, Math.PI, 0);
		pedAt(ex + 1.2, zc + ez + .4, 0, 0);
		pedAt(ex + 1.2, zc - ez - .4, Math.PI, 0);
		pedAt(-ex - .4, zc + ez + 1.4, Math.PI / 2, 1);
		pedAt(ex + .4, zc + ez + 1.4, -Math.PI / 2, 1);
		pedAt(-ex - .4, zc - ez - 1.4, Math.PI / 2, 1);
		pedAt(ex + .4, zc - ez - 1.4, -Math.PI / 2, 1);
	}
	const uSig = [
		uniform(0),
		uniform(2),
		uniform(0),
		uniform(2)
	];
	if (sig.idx.length) {
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(sig.pos, 3));
		g.setAttribute("normal", new Float32BufferAttribute(sig.nor, 3));
		g.setAttribute("uv", new Float32BufferAttribute(sig.uv, 2));
		g.setAttribute("sig", new Float32BufferAttribute(sig.sig, 2));
		g.setIndex(sig.idx);
		const mat = new MeshStandardNodeMaterial();
		const a = attribute("sig", "vec2");
		const phase = a.x, lamp = a.y;
		const isPed = lamp.greaterThan(2.5);
		const carState = select(phase.lessThan(.5), uSig[0], uSig[1]);
		const pedSt = select(phase.lessThan(.5), uSig[2], uSig[3]);
		const carOn = select(lamp.lessThan(.5), carState.lessThan(.5), select(lamp.lessThan(1.5), carState.greaterThan(.5).and(carState.lessThan(1.5)), carState.greaterThan(1.5)));
		const pedOn = select(lamp.lessThan(3.5), pedSt.greaterThan(1.5), pedSt.lessThan(.5));
		const on = select(isPed, pedOn, carOn);
		const col = select(lamp.lessThan(.5), vec3(.05, 1, .55), select(lamp.lessThan(1.5), vec3(1, .55, .05), select(lamp.lessThan(2.5), vec3(1, .06, .03), vec3(1, 1, 1))));
		const cm = texture(sb.colorTex, uv());
		const icon = cm.rgb.mul(cm.rgb);
		const e = select(isPed, icon.mul(4), col.mul(7));
		mat.colorNode = select(isPed, icon.mul(.05), col.mul(.04));
		mat.emissiveNode = e.mul(select(on, float(1), float(.02)));
		mat.roughnessNode = float(.2);
		mat.metalnessNode = float(0);
		const mesh = new Mesh(g, mat);
		mesh.name = "signals";
		mesh.frustumCulled = false;
		mesh.matrixAutoUpdate = false;
		scene.add(mesh);
	}
	const pF = nearestFacade(sb.facades || [], new Vector3(10, 0, -3), new Vector3(-1, 0, 0), .8) || makeFacade(new Vector3(av.x + layout.blocks.frontageOffset, 10, -3), new Vector3(-1, 0, 0), 4, 20);
	if (L.misc.parking) {
		const base = pF.center.y - pF.height / 2;
		sb.blade(pF, 0, base + 7.4, L.misc.parking, {
			depth: 1.2,
			thick: .35,
			maxH: 1.3,
			housing: [[
				.6,
				.6,
				.62
			], [.2, .4]],
			inten: 2.4,
			lightColor: [
				.4,
				.6,
				1
			],
			importance: 2
		});
		sb.blade(pF, 0, base + 4.9, L.misc.parkingSub, {
			depth: 1.2,
			thick: .35,
			maxH: 2.4,
			housing: [[
				.6,
				.6,
				.62
			], [.2, .4]],
			inten: 2,
			importance: 1
		});
	}
	const roadSign = (x, z, yaw, design, size, h) => {
		if (!design) return;
		const y = groundY(x, z) ?? sideY;
		const n = new Vector3(0, 0, 1).applyAxisAngle(UP, yaw), r = new Vector3().crossVectors(UP, n);
		sb.bar(new Vector3(x, y, z), new Vector3(x, y + h + size * .4, z), .035, [
			.6,
			.6,
			.6
		], [.8, .4]);
		const c = new Vector3(x, y + h, z).addScaledVector(n, .05);
		sb.hbox(c.clone().addScaledVector(n, -.01), [
			r,
			UP,
			n
		], [
			size / 2 * design.aspect,
			size / 2,
			.01
		], [
			.5,
			.5,
			.5
		], [.8, .4]);
		sb.F.quad(c.clone().addScaledVector(n, .002), r, UP, size / 2 * design.aspect, size / 2, n, design.rect.uv, {
			tint: [
				1,
				1,
				1
			],
			sp: [
				3,
				.05,
				0,
				0
			],
			back: [
				0,
				0,
				0
			]
		});
		collider(x, y, z, 1.2, .05);
	};
	for (const zc of cs.zs) {
		roadSign(-(av.roadHalfWidth + .5), zc + 12, 0, L.misc.stop, .8, 2.3);
		roadSign(av.roadHalfWidth + .5, zc + 18, 0, L.misc.speed, .6, 2.6);
		roadSign(-(av.roadHalfWidth + .5), zc + 22, 0, L.misc.crossing, .6, 2.6);
	}
	if (L.misc.direction) {
		const z = cs.zs[0] + 18, x = av.roadHalfWidth + .5;
		sb.bar(new Vector3(x, sideY, z), new Vector3(x, 6.4, z), .1, [
			.5,
			.5,
			.5
		], [.8, .4]);
		sb.bar(new Vector3(x, 6.2, z), new Vector3(x - 4.2, 6.2, z), .07, [
			.5,
			.5,
			.5
		], [.8, .4]);
		const c = new Vector3(x - 2.4, 5.4, z + .12);
		sb.hbox(c.clone().add(new Vector3(0, 0, -.04)), [
			new Vector3(1, 0, 0),
			UP,
			new Vector3(0, 0, 1)
		], [
			1.6,
			.8,
			.03
		], [
			.4,
			.4,
			.4
		], [.8, .4]);
		sb.F.quad(c, new Vector3(1, 0, 0), UP, 1.6, .8, new Vector3(0, 0, 1), L.misc.direction.rect.uv, {
			tint: [
				1,
				1,
				1
			],
			sp: [
				3,
				.08,
				0,
				0
			],
			back: [
				0,
				0,
				0
			]
		});
		collider(x, 0, z, 3.2, .1);
	}
	const al = layout.alley;
	if (UP_.body) {
		let i = 0;
		for (let x = al.xStart - 6; x > al.xEnd + 4; x -= 12) {
			const side = i++ % 2 ? 1 : -1;
			const z = al.z + side * (al.width / 2 - .35);
			const y = groundY(x, z) ?? alleyGroundY(layout, x);
			const yaw = side < 0 ? -Math.PI / 2 : Math.PI / 2;
			m4.compose(new Vector3(x, y, z), q.setFromAxisAngle(UP, yaw), one);
			each(UP_.body, (g, mw) => sb.H.geometry(g, m4.clone().multiply(mw), {
				col: [
					.36,
					.35,
					.33
				],
				mr: [0, .85]
			}));
			const col = i % 3 !== 0 ? [
				1,
				.7,
				.4
			] : [
				.8,
				.95,
				1
			];
			each(UP_.lens, (g, mw) => sb.F.geometry(g, m4.clone().multiply(mw), {
				tint: col,
				sp: [
					2,
					8,
					0,
					0
				],
				back: [
					0,
					0,
					0
				]
			}));
			const lp = new Vector3(.95, 4.5, 0).applyAxisAngle(UP, yaw).add(new Vector3(x, y, z));
			sb.light(lp, col, 14, 13, i * 7 % 997, i === 4 ? 1 : 0, 1.6);
			collider(x, y, z, 5, .17);
		}
	}
	const red = new Color(1, .06, .03), yel = new Color(1, .55, .05), grn = new Color(.05, 1, .55);
	return { update(dt, t) {
		uSig[0].value = sigState(0, t);
		uSig[1].value = sigState(1, t);
		uSig[2].value = pedState(0, t);
		uSig[3].value = pedState(1, t);
		for (const c of sigCands) {
			const s = sigState(c.phase, t);
			c.color.copy(s === 0 ? grn : s === 1 ? yel : red);
		}
	} };
}
//#endregion
//#region src/systems/signage/index.js
var state = {};
var signage_default = {
	async init(ctx) {
		const { scene, assets } = ctx;
		const t0 = performance.now();
		const img = async (p) => (await assets.texture(p, { srgb: true }))?.image || null;
		const [lightbox, posters, ads] = await Promise.all([
			img("textures/signage/lightbox_atlas.png"),
			img("textures/signage/posters_atlas.png"),
			img("textures/signage/ads_grid.png")
		]);
		const { L, neonTex, colorTex, NA, CA } = await buildLibrary({
			lightbox,
			posters,
			ads
		});
		window.__signageAtlas = {
			neon: NA.canvas,
			color: CA.canvas
		};
		state.lib = L;
		const faces = new Batch({
			tint: 3,
			sp: 4,
			back: 3,
			luv: 4
		});
		const housing = new Batch({
			col: 3,
			mr: 2
		});
		const pool = new LightPool(scene, ctx.perf?.lights ?? 190);
		state.pool = pool;
		const sb = new SignBuilder(L, faces, housing, pool, mulberry32(20771));
		const facades = getFacades(ctx);
		state.facades = facades;
		sb.facades = facades;
		sb.colorTex = colorTex;
		const featured = await buildFeatured(ctx, sb, facades, L);
		populateFacades(sb, facades.filter((f) => !featured.reserved.has(f)), L, ctx.layout);
		state.street = await buildStreet(ctx, sb, L);
		state.billboards = await buildBillboards(ctx, sb, L, pool, facades);
		const faceMat = makeFaceMaterial(neonTex, colorTex);
		const housingMat = makeHousingMaterial();
		const faceMesh = new Mesh(faces.build(), faceMat);
		const housingMesh = new Mesh(housing.build(), housingMat);
		faceMesh.name = "signage_faces";
		housingMesh.name = "signage_housing";
		for (const m of [faceMesh, housingMesh]) {
			m.frustumCulled = false;
			m.matrixAutoUpdate = false;
			m.updateMatrix();
			scene.add(m);
		}
		state.lanterns = await buildLanterns(ctx, L, colorTex, pool, featured);
		ctx.api.signage = {
			lights: pool,
			stats: sb.stats
		};
		console.log(`[signage] ${sb.stats.signs} signs, ${pool.cands.length} light candidates (${pool.size} pooled), faces ${faces.count} verts, housing ${housing.count} verts, ${(performance.now() - t0).toFixed(0)}ms`);
	},
	update(dt, t, ctx) {
		uTime.value = t;
		const w = ctx.weather?.wind;
		uWind.value = w ? Math.min(2, Math.hypot(w.x, w.y)) : .6;
		state.pool?.update(ctx.camera, t);
		state.street?.update?.(dt, t, ctx);
		state.billboards?.update?.(dt, t, ctx);
		state.lanterns?.update?.(dt, t, ctx);
	}
};
//#endregion
export { signage_default as default };
