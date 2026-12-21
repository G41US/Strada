import { Cn as MeshStandardNodeMaterial, xn as MeshBasicNodeMaterial } from "./three.tsl-Dun_zG8i.js";
import { Nr as PointLight, O as BoxGeometry, U as Color, ar as Mesh, pa as SphereGeometry, qt as Group } from "./three.core-BxItva8t.js";
import { i as mulberry32 } from "./common-CkViGeBF.js";
//#region src/systems/weather/testscene.js
function buildTestScene(ctx) {
	const { scene } = ctx;
	const g = new Group();
	g.name = "weather.testscene";
	const rng = mulberry32(42);
	const dark = new MeshStandardNodeMaterial({
		color: 1381916,
		roughness: .6,
		metalness: .1
	});
	const cols = [
		16722570,
		2285823,
		16752672,
		10109183,
		16724016,
		3211152
	];
	for (const side of [-1, 1]) for (let z = 50; z > -260; z -= 14 + rng() * 10) {
		const h = 12 + rng() * 40, d = 20, w = 12;
		const b = new Mesh(new BoxGeometry(d, h, w), dark);
		b.position.set(side * 21, h / 2, z);
		g.add(b);
		const aw = new Mesh(new BoxGeometry(2.2, .08, w * .7), dark);
		aw.position.set(side * 10, 3.4, z);
		g.add(aw);
		for (let k = 0; k < 2; k++) {
			const c = cols[Math.floor(rng() * cols.length)];
			const sm = new MeshBasicNodeMaterial({ color: new Color(c).multiplyScalar(6) });
			const sh = 1 + rng() * 4;
			const s = new Mesh(new BoxGeometry(.3, sh, 1.2), sm);
			const y = 5 + rng() * 10;
			s.position.set(side * 9.6, y, z + (rng() - .5) * 8);
			g.add(s);
			const L = new PointLight(c, 30, 20, 2);
			L.position.set(side * 8.8, y, s.position.z);
			g.add(L);
		}
	}
	for (let z = 40; z > -260; z -= 25) {
		const L = new PointLight(16773328, 60, 22, 2);
		L.position.set(5.5, 7, z);
		g.add(L);
		const bulb = new Mesh(new SphereGeometry(.2), new MeshBasicNodeMaterial({ color: new Color(16773328).multiplyScalar(10) }));
		bulb.position.copy(L.position);
		g.add(bulb);
	}
	const rail = new Mesh(new BoxGeometry(800, 1.5, 9), dark);
	rail.position.set(0, 14, -140);
	g.add(rail);
	const car = new Mesh(new BoxGeometry(1.9, 1.4, 4.5), dark);
	car.position.set(3, .7, -8);
	g.add(car);
	scene.add(g);
	return g;
}
//#endregion
export { buildTestScene };
