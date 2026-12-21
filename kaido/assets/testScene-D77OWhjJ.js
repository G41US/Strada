import { Cn as MeshStandardNodeMaterial, H as hash, I as float, Jt as step, Kt as smoothstep, L as floor, R as fract, Ut as select, Zt as texture, jt as positionWorld, ln as vec2, ot as mix, u as abs, un as vec3, xn as MeshBasicNodeMaterial, yt as normalWorld } from "./three.tsl-Dun_zG8i.js";
import { Nr as PointLight, O as BoxGeometry, Qt as IcosahedronGeometry, U as Color, Wn as LinearSRGBColorSpace, ar as Mesh, jr as PlaneGeometry, pa as SphereGeometry, qt as Group, sn as InstancedMesh, wr as Object3D } from "./three.core-BxItva8t.js";
import { o as noiseTex, t as createLightShaft } from "./lightShaft-AnDds-3_.js";
//#region src/systems/atmosphere/testScene.js
function mulberry32(a) {
	return function() {
		a |= 0;
		a = a + 1831565813 | 0;
		let t = Math.imul(a ^ a >>> 15, 1 | a);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function facadeMaterial(scale = 1, litChance = .22) {
	const m = new MeshStandardNodeMaterial({
		roughness: .75,
		metalness: .1
	});
	const P = positionWorld;
	const N = normalWorld;
	const side = abs(N.x).greaterThan(.5);
	const u = select(side, P.z, P.x).div(2.2 * scale);
	const v = P.y.div(3.4 * scale);
	const cell = floor(vec2(u, v));
	const f = fract(vec2(u, v));
	const facing0 = step(abs(N.y), .5);
	const win = step(.25, f.x).mul(step(f.x, .75)).mul(step(.35, f.y)).mul(step(f.y, .78)).mul(facing0);
	const h = hash(cell.x.mul(13.7).add(cell.y.mul(71.3)).add(floor(select(side, P.x, P.z).div(7)).mul(5.1)));
	const lit = step(1 - litChance, h);
	const warm = mix(vec3(1, .55, .25), vec3(.6, .75, 1), step(.8, hash(h.mul(91.1))));
	const facing = step(abs(N.y), .5);
	const nz = texture(noiseTex, P.xy.mul(.05).add(P.zy.mul(.05))).g;
	m.colorNode = mix(vec3(.05, .05, .055), vec3(.11, .1, .1), nz).mul(float(1).sub(win.mul(.6)));
	m.emissiveNode = warm.mul(win).mul(lit).mul(facing).mul(h.mul(.8).add(.25));
	m.roughnessNode = mix(float(.8), float(.25), win);
	return m;
}
function buildTestScene(ctx) {
	const { scene } = ctx;
	const rnd = mulberry32(99);
	const group = new Group();
	group.name = "atmotest";
	scene.add(group);
	const box = new BoxGeometry(1, 1, 1);
	const groundMat = new MeshStandardNodeMaterial({ metalness: 0 });
	const gp = positionWorld.xz;
	const puddle = smoothstep(.45, .6, texture(noiseTex, gp.mul(.02)).r);
	const grit = texture(noiseTex, gp.mul(.35)).b;
	groundMat.colorNode = mix(vec3(.035, .034, .036), vec3(.012, .012, .014), puddle).mul(grit.mul(.6).add(.7));
	groundMat.roughnessNode = mix(grit.mul(.25).add(.22), float(.03), puddle);
	const ground = new Mesh(new PlaneGeometry(3e3, 3e3).rotateX(-Math.PI / 2), groundMat);
	group.add(ground);
	const swMat = new MeshStandardNodeMaterial({
		color: 2763310,
		roughness: .3
	});
	for (const s of [-1, 1]) {
		const sw = new Mesh(box, swMat);
		sw.scale.set(4, .15, 480);
		sw.position.set(s * 8, .075, -180);
		group.add(sw);
	}
	const laneMat = new MeshStandardNodeMaterial({
		color: 7829367,
		roughness: .3
	});
	for (let z = 50; z > -400; z -= 8) {
		const l = new Mesh(box, laneMat);
		l.scale.set(.15, .01, 3);
		l.position.set(0, .005, z);
		group.add(l);
	}
	const fac = facadeMaterial();
	const facMesh = new InstancedMesh(box, fac, 600);
	let n = 0;
	const dummy = new Object3D();
	const signs = [];
	const neonPalette = [
		[
			1,
			.1,
			.5
		],
		[
			1,
			.15,
			.8
		],
		[
			.15,
			.8,
			1
		],
		[
			.1,
			1,
			.85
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
			1,
			.95,
			.85
		],
		[
			1,
			.2,
			.15
		]
	];
	const addB = (x, z, w, d, h) => {
		if (n >= 600) return;
		dummy.position.set(x, h / 2, z);
		dummy.scale.set(w, h, d);
		dummy.rotation.set(0, 0, 0);
		dummy.updateMatrix();
		facMesh.setMatrixAt(n++, dummy.matrix);
	};
	for (const s of [-1, 1]) for (let z = 50; z > -420;) {
		const w = 10 + rnd() * 14;
		const zc = z - w / 2;
		const inCross = [
			-60,
			-180,
			-300
		].some((cz) => Math.abs(zc - cz) < w / 2 + 5);
		const inAlley = s < 0 && Math.abs(zc + 100) < w / 2 + 2.5;
		if (!inCross && !inAlley) {
			const h = 14 + rnd() * 45;
			addB(s * 24, zc, 28, w - .5, h);
			if (rnd() < .8) signs.push({
				x: s * 10.6,
				y: 4 + rnd() * 10,
				z: zc + (rnd() - .5) * w * .6,
				vertical: true,
				s
			});
			if (rnd() < .7) signs.push({
				x: s * 10.15,
				y: 3 + rnd() * 2,
				z: zc + (rnd() - .5) * w * .4,
				vertical: false,
				s
			});
		}
		z -= w;
	}
	for (let x = -11; x > -95;) {
		const w = 8 + rnd() * 8;
		for (const s of [-1, 1]) {
			const h = 8 + rnd() * 16 + (x < -50 ? 7 : 0);
			addB(x - w / 2, -100 + s * 8.25, w - .3, 12, h);
			if (rnd() < .6) signs.push({
				x: x - w / 2,
				y: 3 + rnd() * 6 + (x < -50 ? 7 : 0),
				z: -100 + s * 2.4,
				vertical: true,
				s,
				alley: true
			});
		}
		x -= w;
	}
	for (let i = 0; i < 160; i++) {
		const x = (rnd() - .5) * 700, z = 60 - rnd() * 700;
		if (Math.abs(x) < 40 || x > 120 && x < 230) continue;
		addB(x, z, 15 + rnd() * 25, 15 + rnd() * 25, 15 + rnd() * 70);
	}
	facMesh.count = n;
	facMesh.instanceMatrix.needsUpdate = true;
	group.add(facMesh);
	const skyMat = facadeMaterial(1.6, .45);
	const sky = new InstancedMesh(box, skyMat, 140);
	for (let i = 0; i < 140; i++) {
		const a = rnd() * Math.PI * 2;
		const r = 450 + rnd() * 1050;
		const h = 150 + rnd() * rnd() * 370;
		const w = 30 + rnd() * 50;
		dummy.position.set(Math.sin(a) * r, h / 2, Math.cos(a) * r - 150);
		dummy.scale.set(w, h, w * (.7 + rnd() * .6));
		dummy.updateMatrix();
		sky.setMatrixAt(i, dummy.matrix);
		if (rnd() < .5) {
			const c = neonPalette[Math.floor(rnd() * 6)];
			const sm = new MeshBasicNodeMaterial();
			sm.color.setRGB(c[0] * 25, c[1] * 25, c[2] * 25, LinearSRGBColorSpace);
			const strip = new Mesh(box, sm);
			strip.scale.set(3, h * .5, w * .2);
			strip.position.set(dummy.position.x, h * .6, dummy.position.z);
			strip.lookAt(0, h * .6, -150);
			strip.translateZ(-w * .55);
			group.add(strip);
		}
	}
	sky.instanceMatrix.needsUpdate = true;
	group.add(sky);
	const signGeo = box;
	let lights = 0;
	for (const s of signs) {
		const c = neonPalette[Math.floor(rnd() * neonPalette.length)];
		const k = 6 + rnd() * 10;
		const m = new MeshBasicNodeMaterial();
		m.color.setRGB(c[0] * k, c[1] * k, c[2] * k, LinearSRGBColorSpace);
		const mesh = new Mesh(signGeo, m);
		if (s.vertical) mesh.scale.set(s.alley ? .8 : .4, s.alley ? 2 : 5 + rnd() * 5, s.alley ? .15 : 1.4);
		else mesh.scale.set(.2, 1, 4 + rnd() * 4);
		if (s.alley) mesh.scale.set(.5, 1.6, .1);
		mesh.position.set(s.x, s.y, s.z);
		group.add(mesh);
		if (lights < 120) {
			const L = new PointLight(new Color(c[0], c[1], c[2]), 12, 16, 2);
			L.position.set(s.x - Math.sign(s.x) * 1.2, s.y, s.z);
			if (s.alley) L.position.set(s.x, s.y, s.z - s.s * 1);
			group.add(L);
			lights++;
		}
	}
	const lanternMat = new MeshBasicNodeMaterial();
	lanternMat.color.setRGB(4, .5, .15, LinearSRGBColorSpace);
	const lgeo = new SphereGeometry(.3, 16, 12).scale(1, 1.4, 1);
	for (let x = -14; x > -88; x -= 4.5) {
		for (const s of [-1, 1]) {
			const y = x < -40 ? 3 + Math.min(7, (-40 - x) / 22 * 7) : 3;
			const l = new Mesh(lgeo, lanternMat);
			l.position.set(x + rnd(), y + .3, -100 + s * 1.9);
			group.add(l);
		}
		const L = new PointLight(16733488, 5, 10, 2);
		L.position.set(x, 3.2, -100);
		group.add(L);
	}
	const stairMat = new MeshStandardNodeMaterial({
		color: 3158068,
		roughness: .2
	});
	for (let i = 0; i < 40; i++) {
		const st = new Mesh(box, stairMat);
		const x0 = -40 - i * (22 / 40);
		st.scale.set(.56, (i + 1) * (7 / 40), 4.5);
		st.position.set(x0 - 11 / 40, st.scale.y / 2, -100);
		group.add(st);
	}
	const upper = new Mesh(box, stairMat);
	upper.scale.set(30, 7, 4.5);
	upper.position.set(-77, 3.5, -100);
	group.add(upper);
	const poleMat = new MeshStandardNodeMaterial({
		color: 2236966,
		roughness: .4,
		metalness: .8
	});
	const lampMat = new MeshBasicNodeMaterial();
	lampMat.color.setRGB(12, 10, 8, LinearSRGBColorSpace);
	for (let z = 40; z > -400; z -= 30) for (const s of [-1, 1]) {
		const pole = new Mesh(box, poleMat);
		pole.scale.set(.15, 7, .15);
		pole.position.set(s * 6.5, 3.5, z);
		group.add(pole);
		const head = new Mesh(box, lampMat);
		head.scale.set(.9, .12, .35);
		head.position.set(s * 5.8, 7, z);
		group.add(head);
		const L = new PointLight(16765088, 30, 20, 2);
		L.position.set(s * 5.8, 6.7, z);
		group.add(L);
		group.add(createLightShaft({
			position: [
				s * 5.8,
				6.9,
				z
			],
			length: 7.2,
			radius: 3.2,
			color: new Color(1, .8, .6),
			intensity: .05
		}));
	}
	const concrete = new MeshStandardNodeMaterial({
		color: 3816e3,
		roughness: .6
	});
	const rail = new Mesh(box, concrete);
	rail.scale.set(800, 2, 9);
	rail.position.set(0, 14, -140);
	group.add(rail);
	const expw = new Mesh(box, concrete);
	expw.scale.set(800, 2.5, 16);
	expw.position.set(0, 22, -240);
	group.add(expw);
	const stripM = new MeshBasicNodeMaterial();
	stripM.color.setRGB(.3, 2.5, 4, LinearSRGBColorSpace);
	for (const zz of [-135.4, -144.6]) {
		const st = new Mesh(box, stripM);
		st.scale.set(800, .15, .1);
		st.position.set(0, 13.2, zz);
		group.add(st);
	}
	for (let x = -380; x < 400; x += 40) for (const [zz, hh] of [[-140, 13], [-240, 21]]) {
		const p = new Mesh(box, concrete);
		p.scale.set(2, hh, 2);
		p.position.set(x + (Math.abs(x) < 10 ? 12 : 0), hh / 2, zz);
		group.add(p);
	}
	addB(46, -54, 14, 14, 25);
	facMesh.count = n;
	const waterMat = new MeshStandardNodeMaterial({
		color: 329224,
		roughness: .04,
		metalness: 0
	});
	const water = new Mesh(new PlaneGeometry(70, 900).rotateX(-Math.PI / 2), waterMat);
	water.position.set(175, -2.99, -250);
	group.add(water);
	const promMat = new MeshStandardNodeMaterial({
		color: 2762278,
		roughness: .15
	});
	const prom = new Mesh(box, promMat);
	prom.scale.set(12, .2, 540);
	prom.position.set(134, .1, -230);
	group.add(prom);
	for (let z = 30; z > -500; z -= 10) {
		const l = new Mesh(new BoxGeometry(.3, .6, .3), lampMat);
		l.position.set(139.5, .5, z);
		group.add(l);
		if (z % 20 === 0) {
			const L = new PointLight(16760960, 15, 10, 2);
			L.position.set(139, 1.2, z);
			group.add(L);
		}
	}
	const blossomMat = new MeshStandardNodeMaterial({
		color: 16738976,
		roughness: .8
	});
	blossomMat.emissive = new Color(.25, .04, .1);
	for (let z = 20; z > -400; z -= 14) {
		const b = new Mesh(new IcosahedronGeometry(3, 1), blossomMat);
		b.position.set(129 + rnd() * 2, 5 + rnd(), z);
		b.scale.set(1.3, .8, 1.3);
		group.add(b);
	}
	ground.geometry = new PlaneGeometry(3e3, 3e3).rotateX(-Math.PI / 2);
	const bankHide = new Mesh(box, concrete);
	bankHide.visible = false;
	group.remove(ground);
	const gL = new Mesh(new PlaneGeometry(1640, 3e3).rotateX(-Math.PI / 2), groundMat);
	gL.position.set(-680, 0, 0);
	const gR = new Mesh(new PlaneGeometry(1290, 3e3).rotateX(-Math.PI / 2), groundMat);
	gR.position.set(855, 0, 0);
	group.add(gL, gR);
	const bed = new Mesh(new PlaneGeometry(70, 3e3).rotateX(-Math.PI / 2), new MeshStandardNodeMaterial({ color: 328965 }));
	bed.position.set(175, -3.5, 0);
	group.add(bed);
	for (const bx of [140, 210]) {
		const wall = new Mesh(box, concrete);
		wall.scale.set(.5, 3, 3e3);
		wall.position.set(bx, -1.5, 0);
		group.add(wall);
	}
	const bridge = new Mesh(box, concrete);
	bridge.scale.set(80, 1.5, 12);
	bridge.position.set(175, 8, -260);
	group.add(bridge);
	const carMat = new MeshStandardNodeMaterial({
		color: 1052692,
		roughness: .15,
		metalness: .9
	});
	const car = new Mesh(box, carMat);
	car.scale.set(1.9, 1.2, 4.5);
	car.position.set(1.8, .7, 5);
	group.add(car);
	const tailMat = new MeshBasicNodeMaterial();
	tailMat.color.setRGB(10, .3, .2, LinearSRGBColorSpace);
	for (const s of [-1, 1]) {
		const t = new Mesh(box, tailMat);
		t.scale.set(.5, .1, .05);
		t.position.set(1.8 + s * .6, .95, 7.27);
		group.add(t);
	}
	return group;
}
//#endregion
export { buildTestScene };
