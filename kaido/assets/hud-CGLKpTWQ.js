//#region src/ui/minimap.js
function mulberry32(a) {
	return () => {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
var X0 = -280;
var Z0 = -740;
var S = 3;
var Minimap = class {
	constructor(L, canvas, lots) {
		this.L = L;
		this.lots = lots;
		this.canvas = canvas;
		this.g = canvas.getContext("2d");
		this.map = this.buildStatic();
		this.graph = this.buildGraph();
		this.route = null;
		this.routeT = 0;
		this.scale = 1.7;
	}
	px(x) {
		return (x - X0) * S;
	}
	pz(z) {
		return (z - Z0) * S;
	}
	buildStatic() {
		const L = this.L;
		const c = document.createElement("canvas");
		c.width = 580 * S;
		c.height = 900 * S;
		const g = c.getContext("2d");
		const R = (x0, z0, x1, z1, col) => {
			g.fillStyle = col;
			g.fillRect(this.px(Math.min(x0, x1)), this.pz(Math.min(z0, z1)), Math.abs(x1 - x0) * S, Math.abs(z1 - z0) * S);
		};
		g.fillStyle = "#050c0f";
		g.fillRect(0, 0, c.width, c.height);
		R(-230, 90, L.promenade.xMin - 2, -460, "#0a171b");
		R(L.river.xCenter + L.river.halfWidth + 4, 120, 290, -720, "#09151a");
		const rnd = mulberry32(7);
		const lot = (x0, x1, z0, z1) => {
			for (let x = x0; x < x1;) {
				const w = 12 + rnd() * 22;
				for (let z = z0; z < z1;) {
					const d = 10 + rnd() * 24;
					const v = rnd();
					g.fillStyle = v > .92 ? "#1b3940" : v > .6 ? "#14292f" : "#112328";
					g.fillRect(this.px(x + 1.4), this.pz(z + 1.4), (Math.min(w, x1 - x) - 2.8) * S, (Math.min(d, z1 - z) - 2.8) * S);
					z += d;
				}
				x += w;
			}
		};
		if (this.lots && this.lots.length > 20) {
			const sorted = [...this.lots].sort((a, b) => a.h - b.h);
			for (const b of sorted) {
				const k = Math.min(1, (b.h || 12) / 70);
				g.fillStyle = `rgb(${Math.round(16 + k * 22)},${Math.round(34 + k * 34)},${Math.round(40 + k * 36)})`;
				const x0 = Math.min(b.x0, b.x1), z0 = Math.min(b.z0, b.z1);
				const w = Math.abs(b.x1 - b.x0), d = Math.abs(b.z1 - b.z0);
				g.fillRect(this.px(x0 + .5), this.pz(z0 + .5), (w - 1) * S, (d - 1) * S);
				g.strokeStyle = `rgba(94,246,255,${.06 + k * .14})`;
				g.lineWidth = 1;
				g.strokeRect(this.px(x0 + .5), this.pz(z0 + .5), (w - 1) * S, (d - 1) * S);
			}
		} else {
			lot(-230, L.promenade.xMin - 3, -460, 90);
			lot(L.river.xCenter + L.river.halfWidth + 5, 290, -720, 120);
		}
		const rv = L.river;
		const grad = g.createLinearGradient(this.px(rv.xCenter - rv.halfWidth), 0, this.px(rv.xCenter + rv.halfWidth), 0);
		grad.addColorStop(0, "#0b3442");
		grad.addColorStop(.5, "#0e4252");
		grad.addColorStop(1, "#0b3442");
		g.fillStyle = grad;
		g.fillRect(this.px(rv.xCenter - rv.halfWidth), this.pz(rv.zEnd), rv.halfWidth * 2 * S, (rv.zStart - rv.zEnd) * S);
		g.strokeStyle = "rgba(94,246,255,.35)";
		g.lineWidth = 2;
		g.strokeRect(this.px(rv.xCenter - rv.halfWidth), this.pz(rv.zEnd), rv.halfWidth * 2 * S, (rv.zStart - rv.zEnd) * S);
		const pr = L.promenade;
		R(pr.xMin, pr.zStart, pr.xMax, pr.zEnd, "#26343a");
		g.fillStyle = "rgba(255,127,200,.55)";
		for (let z = pr.zStart - 6; z > pr.zEnd; z -= 11) {
			g.beginPath();
			g.arc(this.px(pr.xMax - 2), this.pz(z), 2.2 * S, 0, 7);
			g.fill();
		}
		const av = L.avenue, cs = L.crossStreets, al = L.alley;
		const SW = "#2a4249", RD = "#36565e";
		R(av.x - av.roadHalfWidth - av.sidewalkWidth, av.zStart, av.x + av.roadHalfWidth + av.sidewalkWidth, av.zEnd, SW);
		for (const z of cs.zs) R(cs.xStart, z - cs.roadHalfWidth - cs.sidewalkWidth, cs.xEnd, z + cs.roadHalfWidth + cs.sidewalkWidth, SW);
		R(av.x - av.roadHalfWidth, av.zStart, av.x + av.roadHalfWidth, av.zEnd, RD);
		for (const z of cs.zs) R(cs.xStart, z - cs.roadHalfWidth, cs.xEnd, z + cs.roadHalfWidth, RD);
		g.strokeStyle = "rgba(200,230,235,.18)";
		g.lineWidth = 1;
		g.setLineDash([9, 9]);
		g.beginPath();
		g.moveTo(this.px(av.x), this.pz(av.zStart));
		g.lineTo(this.px(av.x), this.pz(av.zEnd));
		g.stroke();
		for (const z of cs.zs) {
			g.beginPath();
			g.moveTo(this.px(cs.xStart), this.pz(z));
			g.lineTo(this.px(cs.xEnd), this.pz(z));
			g.stroke();
		}
		g.setLineDash([]);
		R(al.xStart, al.z - al.width / 2, al.xEnd, al.z + al.width / 2, "#3a2a2c");
		g.strokeStyle = "rgba(255,97,88,.55)";
		g.lineWidth = 1;
		for (let x = al.stairs.xStart; x > al.stairs.xEnd; x -= 1.2) {
			g.beginPath();
			g.moveTo(this.px(x), this.pz(al.z - al.width / 2));
			g.lineTo(this.px(x), this.pz(al.z + al.width / 2));
			g.stroke();
		}
		g.fillStyle = "rgba(255,90,60,.8)";
		for (let x = al.xStart - 4; x > al.xEnd; x -= 6) {
			g.beginPath();
			g.arc(this.px(x), this.pz(al.z + (x % 12 ? 1.6 : -1.6)), .6 * S, 0, 7);
			g.fill();
		}
		for (const b of L.bridges) R(pr.xMin, b.z - 5, rv.xCenter + rv.halfWidth + 10, b.z + 5, "#3d5a62");
		const er = L.elevatedRail, ex = L.expressway;
		g.fillStyle = "rgba(94,246,255,.10)";
		g.fillRect(this.px(X0), this.pz(er.z - er.width / 2), 580 * S, er.width * S);
		g.fillStyle = "rgba(94,246,255,.08)";
		g.fillRect(this.px(X0), this.pz(ex.z - ex.width / 2), 580 * S, ex.width * S);
		g.strokeStyle = "rgba(94,246,255,.35)";
		g.setLineDash([6, 4]);
		for (const [z, w] of [[er.z, er.width], [ex.z, ex.width]]) {
			g.beginPath();
			g.moveTo(0, this.pz(z - w / 2));
			g.lineTo(c.width, this.pz(z - w / 2));
			g.stroke();
			g.beginPath();
			g.moveTo(0, this.pz(z + w / 2));
			g.lineTo(c.width, this.pz(z + w / 2));
			g.stroke();
		}
		g.setLineDash([]);
		const ov = L.overlook.position;
		g.strokeStyle = "rgba(94,246,255,.6)";
		g.lineWidth = 2;
		g.strokeRect(this.px(ov[0] - 8), this.pz(ov[2] - 8), 48, 48);
		return c;
	}
	buildGraph() {
		const L = this.L;
		const nodes = [];
		const edges = [];
		const N = (x, z) => {
			const i = nodes.findIndex((n) => Math.abs(n[0] - x) < .5 && Math.abs(n[1] - z) < .5);
			if (i >= 0) return i;
			nodes.push([x, z]);
			return nodes.length - 1;
		};
		const chain = (pts) => {
			for (let i = 0; i < pts.length - 1; i++) edges.push([N(...pts[i]), N(...pts[i + 1])]);
		};
		const av = L.avenue, cs = L.crossStreets, al = L.alley, pr = L.promenade, px = (pr.xMin + pr.xMax) / 2;
		chain([
			av.zStart,
			-60,
			al.z,
			-180,
			-300,
			av.zEnd
		].sort((a, b) => b - a).map((z) => [av.x, z]));
		for (const z of cs.zs) chain([
			[cs.xStart, z],
			[al.xEnd, z],
			[av.x, z],
			[px, z],
			[cs.xEnd, z]
		]);
		chain([
			[av.x, al.z],
			[al.xStart, al.z],
			[al.stairs.xStart, al.z],
			[al.stairs.xEnd, al.z],
			[al.xEnd, al.z]
		]);
		chain([
			[px, pr.zStart],
			[px, -60],
			[px, -120],
			[px, -180],
			[px, L.bridges[0].z],
			[px, -300],
			[px, pr.zEnd]
		]);
		for (const b of L.bridges) chain([[px, b.z], [L.river.xCenter + L.river.halfWidth + 8, b.z]]);
		return {
			nodes,
			edges
		};
	}
	project(p) {
		const { nodes, edges } = this.graph;
		let best = null;
		for (let i = 0; i < edges.length; i++) {
			const [a, b] = edges[i];
			const A = nodes[a], B = nodes[b];
			const dx = B[0] - A[0], dz = B[1] - A[1];
			const l2 = dx * dx + dz * dz || 1;
			const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dz) / l2));
			const q = [A[0] + dx * t, A[1] + dz * t];
			const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
			if (!best || d < best.d) best = {
				d,
				q,
				e: i,
				a,
				b
			};
		}
		return best;
	}
	computeRoute(from, to) {
		const { nodes, edges } = this.graph;
		const s = this.project(from), t = this.project(to);
		if (!s || !t) return [from, to];
		if (s.e === t.e) return [
			from,
			s.q,
			t.q,
			to
		];
		const n = nodes.length;
		const S0 = n, T0 = n + 1;
		const pos = (i) => i === S0 ? s.q : i === T0 ? t.q : nodes[i];
		const adj = Array.from({ length: n + 2 }, () => []);
		const link = (a, b) => {
			const d = Math.hypot(pos(a)[0] - pos(b)[0], pos(a)[1] - pos(b)[1]);
			adj[a].push([b, d]);
			adj[b].push([a, d]);
		};
		edges.forEach(([a, b]) => link(a, b));
		link(S0, s.a);
		link(S0, s.b);
		link(T0, t.a);
		link(T0, t.b);
		const dist = new Array(n + 2).fill(Infinity), prev = new Array(n + 2).fill(-1), done = new Array(n + 2).fill(false);
		dist[S0] = 0;
		for (;;) {
			let u = -1;
			for (let i = 0; i < n + 2; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
			if (u < 0 || dist[u] === Infinity || u === T0) break;
			done[u] = true;
			for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) {
				dist[v] = dist[u] + w;
				prev[v] = u;
			}
		}
		const path = [];
		for (let u = T0; u >= 0; u = prev[u]) path.unshift(pos(u));
		return [
			from,
			...path,
			to
		];
	}
	draw(dt, player, yaw, target, opts = {}) {
		const cv = this.canvas, g = this.g;
		const dpr = opts.dpr || 1;
		const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
		if (!W || !H) return;
		if (cv.width !== W || cv.height !== H) {
			cv.width = W;
			cv.height = H;
		}
		const targetScale = (opts.car ? 1.05 : 1.75) * dpr;
		this.scale += (targetScale - this.scale) * Math.min(1, dt * 3);
		const k = this.scale / S;
		const rot = opts.rotate === false ? 0 : yaw;
		const cx = W / 2, cy = H * .56;
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.fillStyle = "#04090b";
		g.fillRect(0, 0, W, H);
		g.save();
		g.translate(cx, cy);
		g.rotate(rot);
		g.scale(k, k);
		g.translate(-this.px(player.x), -this.pz(player.z));
		g.imageSmoothingEnabled = true;
		g.drawImage(this.map, 0, 0);
		if (target) {
			this.routeT -= dt;
			if (!this.route || this.routeT <= 0) {
				this.route = this.computeRoute([player.x, player.z], [target.x, target.z]);
				this.routeT = .4;
			}
			this.route[0] = [player.x, player.z];
			g.strokeStyle = "rgba(252,238,10,.95)";
			g.lineWidth = 2.6 * dpr / k;
			g.lineCap = "round";
			g.lineJoin = "round";
			g.setLineDash([2 * dpr / k, 6 * dpr / k]);
			g.lineDashOffset = -performance.now() * .02 * dpr / k;
			g.shadowColor = "rgba(252,238,10,.8)";
			g.shadowBlur = 6 * dpr;
			g.beginPath();
			this.route.forEach((p, i) => i ? g.lineTo(this.px(p[0]), this.pz(p[1])) : g.moveTo(this.px(p[0]), this.pz(p[1])));
			g.stroke();
			g.setLineDash([]);
			g.shadowBlur = 0;
		}
		g.restore();
		const toScreen = (x, z) => {
			const dx = (x - player.x) * this.scale, dz = (z - player.z) * this.scale;
			const c = Math.cos(rot), s = Math.sin(rot);
			return [cx + dx * c - dz * s, cy + dx * s + dz * c];
		};
		const clampEdge = (p, m) => {
			const x = Math.max(m, Math.min(W - m, p[0])), y = Math.max(m, Math.min(H - m, p[1]));
			return [[x, y], x !== p[0] || y !== p[1]];
		};
		for (const poi of opts.pois || []) {
			const [p] = clampEdge(toScreen(poi.x, poi.z), 10 * dpr);
			g.fillStyle = poi.color || "rgba(94,246,255,.9)";
			g.beginPath();
			g.arc(p[0], p[1], 3 * dpr, 0, 7);
			g.fill();
		}
		if (target) {
			const [p, edge] = clampEdge(toScreen(target.x, target.z), 14 * dpr);
			const pulse = 1 + Math.sin(performance.now() * .006) * .15;
			g.save();
			g.translate(p[0], p[1]);
			g.rotate(Math.PI / 4);
			g.scale(pulse, pulse);
			g.shadowColor = "#fcee0a";
			g.shadowBlur = 10 * dpr;
			g.fillStyle = edge ? "rgba(252,238,10,.85)" : "#fcee0a";
			const r = 6 * dpr;
			g.fillRect(-r, -r, 2 * r, 2 * r);
			g.fillStyle = "#1a1400";
			g.fillRect(-r * .35, -r * .35, r * .7, r * .7);
			g.restore();
		}
		const heading = rot - yaw;
		g.save();
		g.translate(cx, cy);
		g.rotate(-heading);
		const cone = g.createRadialGradient(0, 0, 0, 0, 0, 70 * dpr);
		cone.addColorStop(0, "rgba(94,246,255,.28)");
		cone.addColorStop(1, "rgba(94,246,255,0)");
		g.fillStyle = cone;
		g.beginPath();
		g.moveTo(0, 0);
		g.arc(0, 0, 70 * dpr, -Math.PI / 2 - .6, -Math.PI / 2 + .6);
		g.closePath();
		g.fill();
		g.shadowColor = "rgba(94,246,255,.9)";
		g.shadowBlur = 8 * dpr;
		g.fillStyle = opts.car ? "#fcee0a" : "#e9f6f7";
		const a = 9 * dpr;
		g.beginPath();
		g.moveTo(0, -a);
		g.lineTo(a * .72, a * .8);
		g.lineTo(0, a * .38);
		g.lineTo(-a * .72, a * .8);
		g.closePath();
		g.fill();
		g.restore();
		const vg = g.createRadialGradient(cx, cy, Math.min(W, H) * .3, cx, cy, Math.max(W, H) * .75);
		vg.addColorStop(0, "rgba(4,9,11,0)");
		vg.addColorStop(1, "rgba(4,9,11,.75)");
		g.fillStyle = vg;
		g.fillRect(0, 0, W, H);
		return {
			cx,
			cy,
			rot
		};
	}
};
//#endregion
//#region src/ui/hud.js
var ICON = {
	rain: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"><path d=\"M7 15a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 7.5a3.75 3.75 0 0 1 .5 7.5H7z\"/><path d=\"M8 18l-1 3M12 18l-1 3M16 18l-1 3\"/></svg>",
	eye: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"><path d=\"M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 9v-1.5M15 12h1.5\"/></svg>",
	car: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"><path d=\"M3 15v-3l2.2-4.4A2 2 0 0 1 7 6.5h10a2 2 0 0 1 1.8 1.1L21 12v3a1 1 0 0 1-1 1h-1.5M5.5 16H4a1 1 0 0 1-1-1M8.5 16h7\"/><circle cx=\"7\" cy=\"16\" r=\"1.8\"/><circle cx=\"17\" cy=\"16\" r=\"1.8\"/><path d=\"M5 12h14\"/></svg>",
	hud: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"><path d=\"M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3\"/><path d=\"M8 12h8M12 8v8\"/></svg>",
	stand: "<svg viewBox=\"0 0 22 30\" fill=\"currentColor\"><circle cx=\"11\" cy=\"4\" r=\"3\"/><path d=\"M7 9h8l1 9h-2l-1 11h-2.2l-.8-8-.8 8H7l-1-11H4z\"/></svg>",
	run: "<svg viewBox=\"0 0 22 30\" fill=\"currentColor\"><circle cx=\"13\" cy=\"4\" r=\"3\"/><path d=\"M9 9l6 1 2 6-2 .6-1.4-3.6-1.6 5 4 4-1 6.5-2.2-.4.8-5.2-4-3.6L6 26l-2-1 3.3-8.3L8 12l-3 3-1.4-1.5z\"/></svg>",
	crouch: "<svg viewBox=\"0 0 22 30\" fill=\"currentColor\"><circle cx=\"12\" cy=\"10\" r=\"3\"/><path d=\"M7 14h9l1 6-2 .5-1 2.5 3 6h-2.4l-3-5-2 5H7l1.6-6.5L6 20z\"/></svg>"
};
var el = (tag, cls, html) => {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	if (html !== void 0) e.innerHTML = html;
	return e;
};
var fmt = (n) => Math.round(n).toLocaleString("en-US");
var fmtDist = (m) => m >= 1e3 ? `${(m / 1e3).toFixed(1)}KM` : `${Math.round(m)}M`;
var HUD = class {
	constructor(ctx, settings) {
		this.ctx = ctx;
		this.settings = settings;
		const host = document.getElementById("hud") || document.body;
		const root = el("div");
		root.id = "nk";
		this.root = root;
		host.appendChild(root);
		const hud = el("div", "hud");
		root.appendChild(hud);
		this.hudEl = hud;
		hud.appendChild(el("div", "nk-status hud-fade", `
      <div class="head"><span class="tiny">HEALTH INDICATOR</span><span class="tiny">// SYS.OK · KIROSHI MK.III</span></div>
      <div class="row">
        <div class="nk-level">12</div>
        <div class="nk-hp">
          <div class="bar"><div class="ghost"></div><div class="fill"></div></div>
          <div class="sub"><span class="tiny">BIOMON · NOMINAL</span><span class="tiny">ARMOR 214</span></div>
        </div>
        <div class="nk-hpnum">100<small>/100</small></div>
      </div>
      <div class="nk-ram"><span class="lbl">RAM</span>${"<i></i>".repeat(8)}<span class="val">8/8</span></div>
      <div class="nk-buffs"><span>NETWATCH: CLEAR</span><span class="c">OPTICS ONLINE</span></div>`));
		this.hpFill = hud.querySelector(".nk-hp .fill");
		this.hpGhost = hud.querySelector(".nk-hp .ghost");
		this.hpNum = hud.querySelector(".nk-hpnum");
		this.ramCells = [...hud.querySelectorAll(".nk-ram i")];
		this.ramVal = hud.querySelector(".nk-ram .val");
		const comp = el("div", "nk-compass");
		const strip = el("div", "strip");
		this.pxPerDeg = 4;
		const labels = {
			0: "N",
			45: "NE",
			90: "E",
			135: "SE",
			180: "S",
			225: "SW",
			270: "W",
			315: "NW"
		};
		let sh = "";
		for (let d = -360; d <= 720; d += 5) {
			const x = (d + 360) * this.pxPerDeg;
			const dd = (d % 360 + 360) % 360;
			if (labels[dd] !== void 0) sh += `<span class="lab ${dd % 90 === 0 ? "card" : ""} ${dd === 0 ? "n" : ""}" style="left:${x}px">${labels[dd]}</span>`;
			else if (dd % 15 === 0) sh += `<span class="lab" style="left:${x}px;font-size:11px;top:0;opacity:.6">${dd}</span>`;
			else sh += `<i class="tick ${dd % 15 === 0 ? "m" : ""}" style="left:${x}px"></i>`;
		}
		strip.innerHTML = sh;
		comp.append(strip, el("div", "base"), el("div", "caret"));
		this.compGig = el("div", "gig", "<div class=\"d\"></div><div class=\"m\"></div>");
		comp.appendChild(this.compGig);
		hud.appendChild(comp);
		this.compStrip = strip;
		this.heading = el("div", "nk-heading", "000°");
		hud.appendChild(this.heading);
		const mw = el("div", "nk-mapwrap");
		mw.innerHTML = `
      <div class="nk-maphead"><div class="nk-time">23:47<small>PM</small></div><div class="nk-weather">${ICON.rain}<span>HEAVY RAIN · 14°C</span></div></div>
      <div class="nk-map"><canvas></canvas><div class="scan"></div><div class="n">N</div><div class="corner">NET//KBK-09</div></div>
      <div class="nk-mapfoot"><span class="loc"><b>KABUKICHO-9</b> · NEON AVENUE</span><span class="tiny">LVL 0</span></div>
      <div class="nk-eddies"><div class="v"><small>€$</small><span>1,200</span></div><div class="delta">+0</div></div>`;
		hud.appendChild(mw);
		this.timeEl = mw.querySelector(".nk-time");
		this.weatherEl = mw.querySelector(".nk-weather span");
		this.mapNorth = mw.querySelector(".n");
		this.mapLoc = mw.querySelector(".loc");
		this.mapLevel = mw.querySelector(".nk-mapfoot .tiny");
		this.eddiesEl = mw.querySelector(".nk-eddies .v span");
		this.eddiesDelta = mw.querySelector(".nk-eddies .delta");
		this.minimap = new Minimap(ctx.layout, mw.querySelector("canvas"), ctx.api.buildings?.lots);
		this.eddiesShown = 1200;
		this.eddiesTarget = 1200;
		this.obj = el("div", "nk-obj", `<div class="tag">GIG · FIXER</div><div class="title"></div><div class="line"><span class="ic"></span><span class="txt"></span></div><div class="dist"></div>`);
		hud.appendChild(this.obj);
		this.objTag = this.obj.querySelector(".tag");
		this.objTitle = this.obj.querySelector(".title");
		this.objTxt = this.obj.querySelector(".txt");
		this.objDist = this.obj.querySelector(".dist");
		this.cross = el("div", "nk-cross", "<i class=\"dot\"></i><i class=\"t\"></i><i class=\"b\"></i><i class=\"l\"></i><i class=\"r\"></i>");
		hud.appendChild(this.cross);
		this.promptEl = el("div", "nk-prompt", "<div class=\"sub\">INTERACT</div><div class=\"opt\"><span class=\"nk-key\">F</span><span class=\"txt\"></span></div>");
		hud.appendChild(this.promptEl);
		this.promptTxt = this.promptEl.querySelector(".txt");
		this.promptKey = this.promptEl.querySelector(".nk-key");
		this.promptSub = this.promptEl.querySelector(".sub");
		this.wp = el("div", "nk-wp", "<div class=\"d\"></div><div class=\"m\"></div>");
		hud.appendChild(this.wp);
		this.wpDist = this.wp.querySelector(".m");
		this.district = el("div", "nk-district", `<div class="pre">ENTERING</div><div class="name" data-t=""></div><div class="rule"><span class="area"></span></div><span class="jp"></span>`);
		hud.appendChild(this.district);
		this.toasts = el("div", "nk-toasts");
		hud.appendChild(this.toasts);
		const bl = el("div", "nk-bl hud-fade", `
      <div class="nk-slots">
        <div class="nk-slotw" data-s="v"><div class="nk-slot">${ICON.eye}</div><span class="nk-key">V</span><span class="lb">VIEW</span></div>
        <div class="nk-slotw" data-s="f"><div class="nk-slot">${ICON.car}</div><span class="nk-key">F</span><span class="lb">VEHICLE</span></div>
        <div class="nk-slotw" data-s="h"><div class="nk-slot">${ICON.hud}</div><span class="nk-key">H</span><span class="lb">HUD</span></div>
      </div>
      <div class="tiny">CONNECTION 2077.11.04 · NODE KBK-09 · <span class="fps"></span></div>`);
		hud.appendChild(bl);
		this.slotV = bl.querySelector("[data-s=\"v\"]");
		this.slotF = bl.querySelector("[data-s=\"f\"]");
		this.fpsEl = bl.querySelector(".fps");
		const br = el("div", "nk-br hud-fade", `<div class="nk-stance"><span class="lbl">STANDING</span>${ICON.stand}</div>`);
		hud.appendChild(br);
		this.stance = br.querySelector(".nk-stance");
		this.stanceLbl = br.querySelector(".lbl");
		this.stanceKind = "stand";
		this.speedo = el("div", "nk-speedo", `<svg viewBox="0 0 300 170"></svg><div class="car">VEHICLE</div><div class="gear">D<small>GEAR</small></div><div class="hint"><span class="nk-key">F</span> EXIT <span class="nk-key">R</span> RESET <span class="nk-key">SPACE</span> HANDBRAKE</div><div class="num">0</div><div class="unit">KM/H</div>`);
		hud.appendChild(this.speedo);
		this.buildSpeedo();
		this.speedNum = this.speedo.querySelector(".num");
		this.speedGear = this.speedo.querySelector(".gear");
		this.speedCar = this.speedo.querySelector(".car");
		this.glitch = el("div", "nk-glitchbar");
		hud.appendChild(this.glitch);
		this._last = {};
		this.clock = 1427;
		this.fpsAcc = 0;
		this.fpsN = 0;
		this.applySettings();
		settings.addEventListener("change", () => this.applySettings());
		this.resize();
		addEventListener("resize", () => this.resize());
	}
	resize() {
		const z = Math.max(.55, Math.min(2.2, innerHeight / 1080));
		this.root.style.zoom = z;
		this.zoom = z;
	}
	applySettings() {
		this.root.classList.toggle("hud-hidden", !this.settings.get("hud"));
	}
	set(key, elx, val, prop = "textContent") {
		if (this._last[key] !== val) {
			this._last[key] = val;
			elx[prop] = val;
		}
	}
	buildSpeedo() {
		const svg = this.speedo.querySelector("svg");
		const N = 34;
		const cx = 230, cy = 150, r = 130;
		let s = "";
		for (let i = 0; i < N; i++) {
			const a = Math.PI * (1.02 + .5 * (i / 33));
			const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
			const deg = a * 180 / Math.PI + 90;
			const h = i % 5 === 0 ? 18 : 12;
			s += `<rect class="seg" data-i="${i}" x="${x - 3}" y="${y - h / 2}" width="6" height="${h}" transform="rotate(${deg} ${x} ${y})" fill="rgba(255,97,88,.28)"/>`;
		}
		s += `<path d="M 84 154 A 146 146 0 0 1 ${cx} 4" stroke="rgba(255,97,88,.35)" fill="none" stroke-width="1"/>`;
		s += `<path d="M 40 160 L 290 160" stroke="rgba(255,97,88,.5)" stroke-width="1"/><path d="M 280 160 L 290 150" stroke="rgba(94,246,255,.8)" stroke-width="2"/>`;
		svg.innerHTML = s;
		this.segs = [...svg.querySelectorAll(".seg")];
	}
	update(dt, st) {
		this.fpsAcc += dt;
		this.fpsN++;
		if (this.fpsAcc > .5) {
			this.set("fps", this.fpsEl, `${Math.round(this.fpsN / this.fpsAcc)} FPS`);
			this.fpsAcc = 0;
			this.fpsN = 0;
		}
		this.clock += dt / 4;
		const mins = Math.floor(this.clock) % 1440;
		const h = Math.floor(mins / 60), m = mins % 60;
		const h12 = (h + 11) % 12 + 1;
		this.set("time", this.timeEl, `${h12}:${String(m).padStart(2, "0")}<small>${h >= 12 ? "PM" : "AM"}</small>`, "innerHTML");
		const rain = st.rain ?? 1;
		this.set("wx", this.weatherEl, `${rain > .75 ? "HEAVY RAIN" : rain > .35 ? "RAIN" : rain > .05 ? "DRIZZLE" : "OVERCAST"} · ${Math.round(14 - rain * 2)}°C`);
		const hp = st.hp ?? 100;
		this.set("hp", this.hpNum, `${Math.round(hp)}<small>/100</small>`, "innerHTML");
		this.hpFill.style.transform = `scaleX(${hp / 100})`;
		this.hpGhost.style.transform = `scaleX(${hp / 100})`;
		const ram = Math.round(st.ram ?? 8);
		if (this._last.ram !== ram) {
			this._last.ram = ram;
			this.ramCells.forEach((c, i) => c.classList.toggle("off", i >= ram));
			this.ramVal.textContent = `${ram}/8`;
		}
		const heading = (-st.yaw * 180 / Math.PI % 360 + 360) % 360;
		this.compStrip.style.transform = `translateX(${280 - (heading + 360) * this.pxPerDeg}px)`;
		const card = [
			"N",
			"NE",
			"E",
			"SE",
			"S",
			"SW",
			"W",
			"NW"
		][Math.round(heading / 45) % 8];
		this.set("hd", this.heading, `${String(Math.round(heading) % 360).padStart(3, "0")}° ${card}`);
		if (st.target) {
			const dx = st.target.x - st.pos.x, dz = st.target.z - st.pos.z;
			let rel = ((Math.atan2(dx, -dz) * 180 / Math.PI - heading) % 360 + 540) % 360 - 180;
			const vis = Math.abs(rel) < 68;
			rel = Math.max(-68, Math.min(68, rel));
			this.compGig.style.left = `${280 + rel * this.pxPerDeg}px`;
			this.compGig.style.opacity = vis ? 1 : .55;
			this.set("cgd", this.compGig.lastChild, fmtDist(st.targetDist));
		}
		this.compGig.style.display = st.target ? "" : "none";
		const r = this.minimap.draw(dt, st.pos, st.yaw, st.target, {
			car: st.mode === "car",
			rotate: this.settings.get("minimapRotate"),
			dpr: (devicePixelRatio || 1) * this.zoom,
			pois: st.pois
		});
		if (r) {
			const W = 288, H = 238;
			const cx = W / 2, cy = H * .56;
			const s = Math.sin(r.rot), c = Math.cos(r.rot);
			const ix = s, iy = -c;
			const tx = ix > 0 ? 130 / ix : ix < 0 ? -130 / ix : Infinity;
			const ty = iy > 0 ? 90.72 / iy : iy < 0 ? -119.28 / iy : Infinity;
			const t = Math.min(tx, ty);
			this.mapNorth.style.left = `${cx + ix * t + 1}px`;
			this.mapNorth.style.top = `${cy + iy * t + 1}px`;
		}
		if (st.zone) this.set("loc", this.mapLoc, `<b>${st.zone.district}</b> · ${st.zone.area}`, "innerHTML");
		this.set("lvl", this.mapLevel, `ELEV ${Math.round(st.pos.y)}M`);
		if (Math.abs(this.eddiesShown - this.eddiesTarget) > .5) {
			this.eddiesShown += (this.eddiesTarget - this.eddiesShown) * Math.min(1, dt * 3);
			if (Math.abs(this.eddiesShown - this.eddiesTarget) < 1) this.eddiesShown = this.eddiesTarget;
			this.eddiesEl.textContent = fmt(this.eddiesShown);
		}
		if (st.target) this.set("od", this.objDist, `${fmtDist(st.targetDist)} · ${st.gig?.area || ""}`);
		this.cross.classList.toggle("hidden", st.mode === "car" || st.view === "tp" && st.speed > .5);
		this.cross.classList.toggle("wide", st.sprinting);
		if (st.wp) {
			this.wp.style.opacity = st.wp.visible ? 1 : 0;
			this.wp.style.transform = `translate(${st.wp.x / this.zoom}px, ${st.wp.y / this.zoom}px) translate(-50%,-50%)`;
			this.wp.classList.toggle("edge", st.wp.edge);
			this.set("wpd", this.wpDist, fmtDist(st.targetDist));
		} else this.wp.style.opacity = 0;
		const p = st.prompt;
		const pk = p ? `${p.key}|${p.text}|${p.sub || ""}` : "";
		if (this._last.prompt !== pk) {
			this._last.prompt = pk;
			if (p) {
				this.promptKey.textContent = p.key;
				this.promptTxt.textContent = p.text;
				this.promptSub.textContent = p.sub || "INTERACT";
			}
			this.promptEl.classList.toggle("show", !!p);
		}
		this.slotV.classList.toggle("active", st.view === "tp");
		this.slotF.classList.toggle("active", st.mode === "car" || !!(p && p.key === "F"));
		const kind = st.mode === "car" ? "car" : st.crouch ? "crouch" : st.sprinting ? "run" : "stand";
		if (kind !== this.stanceKind) {
			this.stanceKind = kind;
			this.stance.style.display = kind === "car" ? "none" : "";
			this.stance.classList.toggle("crouch", kind === "crouch");
			this.stance.innerHTML = `<span class="lbl">${{
				crouch: "CROUCHED · STEALTH",
				run: "SPRINTING",
				stand: "STANDING"
			}[kind] || ""}</span>${ICON[kind] || ""}`;
		}
		this.speedo.classList.toggle("show", st.mode === "car");
		if (st.mode === "car") {
			const kmh = Math.round(st.carSpeed * 3.6);
			this.set("spd", this.speedNum, String(kmh));
			const lit = Math.round(Math.min(1, kmh / 240) * this.segs.length);
			if (this._last.lit !== lit) {
				this._last.lit = lit;
				this.segs.forEach((sg, i) => sg.setAttribute("fill", i < lit ? i > this.segs.length * .8 ? "#5ef6ff" : "#ff6158" : "rgba(255,97,88,.28)"));
			}
			const gear = st.carReverse ? "R" : kmh < 2 ? "N" : String(Math.min(6, 1 + Math.floor(kmh / 38)));
			this.set("gear", this.speedGear, `${gear}<small>GEAR</small>`, "innerHTML");
			this.set("carname", this.speedCar, st.carName || "VEHICLE");
		}
	}
	newGig(g, first = false) {
		this.obj.classList.add("out");
		setTimeout(() => {
			this.objTag.textContent = `GIG · FIXER: ${g.fixer}`;
			this.objTitle.textContent = g.title;
			this.objTxt.textContent = g.text;
			this.obj.classList.remove("out");
			this.obj.classList.remove("flash");
			this.obj.offsetWidth;
			this.obj.classList.add("flash");
		}, first ? 0 : 450);
		if (!first) this.toast({
			kind: "info",
			k: `INCOMING CALL · ${g.fixer}`,
			h: "NEW GIG AVAILABLE",
			body: `<span>${g.title}</span>`
		}, 4200);
		this.sweep();
	}
	gigComplete(g, eddies) {
		this.eddiesTarget = eddies;
		this.eddiesDelta.textContent = `+${fmt(g.reward)} €$`;
		this.eddiesDelta.classList.add("show");
		setTimeout(() => this.eddiesDelta.classList.remove("show"), 3e3);
		this.objTitle.textContent = "GIG COMPLETE";
		this.objTxt.textContent = "Wait for the fixer's call";
		this.set("od", this.objDist, "TRANSFER RECEIVED · STANDBY");
		this.toast({
			k: `${g.fixer} // TRANSFER CONFIRMED`,
			h: "GIG COMPLETE",
			body: `<span><b>+${fmt(g.reward)}</b>€$</span><span><b class="c">+${g.cred}</b>STREET CRED</span>`
		}, 5200);
		this.sweep();
	}
	toast({ kind = "", k, h, body }, ms = 4500) {
		const t = el("div", `nk-toast ${kind}`, `<div class="k">${k}</div><div class="h">${h}</div><div class="rw">${body}</div>`);
		this.toasts.appendChild(t);
		while (this.toasts.children.length > 3) this.toasts.firstChild.remove();
		setTimeout(() => {
			t.classList.add("out");
			setTimeout(() => t.remove(), 600);
		}, ms);
	}
	showDistrict(z) {
		const d = this.district;
		d.className = `nk-district tint-${z.tint || "yellow"}`;
		const name = d.querySelector(".name");
		name.textContent = z.district;
		name.dataset.t = z.district;
		d.querySelector(".area").textContent = z.area;
		d.querySelector(".jp").textContent = z.jp || "";
		d.offsetWidth;
		d.classList.add("show");
	}
	sweep() {
		this.glitch.classList.remove("go");
		this.glitch.offsetWidth;
		this.glitch.classList.add("go");
	}
};
//#endregion
export { HUD };
