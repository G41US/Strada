const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./hud-CGLKpTWQ.js","./hud-DsMU1g4b.css","./menus-CIiVZicr.js","./settings-BwpKgvb3.js"])))=>i.map(i=>d[i]);
import { C as color, Cn as MeshStandardNodeMaterial, Gt as sin, I as float, Jt as step, Kt as smoothstep, Mt as pow, R as fract, Sn as MeshPhysicalNodeMaterial, X as length, _t as normalView, en as time, kt as positionLocal, m as atan, ot as mix, rn as uniform, sn as uv, u as abs, xn as MeshBasicNodeMaterial } from "./three.tsl-Dun_zG8i.js";
import { B as CircleGeometry, Er as OctahedronGeometry, La as TorusGeometry, Nr as PointLight, O as BoxGeometry, R as CapsuleGeometry, U as Color, Wr as Quaternion, ar as Mesh, ct as CylinderGeometry, jr as PlaneGeometry, jt as Euler, no as Vector3, pa as SphereGeometry, qi as RingGeometry, qt as Group, tr as MathUtils } from "./three.core-BxItva8t.js";
import { t as __vitePreload } from "./preload-helper-pLTTlFDv.js";
import { n as Settings } from "./settings-BwpKgvb3.js";
//#region src/systems/player/controller.js
var RADIUS = .32;
var HALF_STAND = .58;
var HALF_CROUCH = .24;
var EYE_STAND = 1.66;
var EYE_CROUCH = 1.02;
var GRAVITY = 21;
var JUMP_V = 6.6;
var WALK = 4.3;
var SPRINT = 7.8;
var CROUCH = 2.1;
var damp$1 = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
var PlayerController = class {
	constructor(ctx, settings) {
		this.ctx = ctx;
		this.settings = settings;
		const { RAPIER, world } = ctx.physics;
		this.RAPIER = RAPIER;
		this.world = world;
		const sp = ctx.layout.spawn;
		this.feet = new Vector3(sp.position[0], .05, sp.position[2]);
		this.yaw = sp.yaw || 0;
		this.pitch = -.02;
		this.vel = new Vector3();
		this.vy = 0;
		this.grounded = false;
		this.crouch = false;
		this.crouchK = 0;
		this.sprinting = false;
		this.sprintK = 0;
		this.coyote = 0;
		this.jumpBuffer = 0;
		this.camY = this.feet.y;
		this.bobPhase = 0;
		this.bobAmp = 0;
		this.dip = 0;
		this.dipVel = 0;
		this.roll = 0;
		this.swayYaw = 0;
		this.lookLag = 0;
		this.fov = settings.get("fov");
		this.view = "fp";
		this.viewK = 0;
		this.armLen = 3.2;
		this.lastSafe = this.feet.clone();
		this.airTime = 0;
		this.lastStepSign = 0;
		this.shapeStand = new RAPIER.Capsule(HALF_STAND, RADIUS);
		this.shapeCrouch = new RAPIER.Capsule(HALF_CROUCH, RADIUS);
		this.collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF_STAND, RADIUS).setTranslation(this.feet.x, this.feet.y + HALF_STAND + RADIUS, this.feet.z));
		this.kcc = world.createCharacterController(.03);
		this.kcc.setUp({
			x: 0,
			y: 1,
			z: 0
		});
		this.kcc.enableAutostep(.42, .18, false);
		this.kcc.enableSnapToGround(.45);
		this.kcc.setMaxSlopeClimbAngle(52 * Math.PI / 180);
		this.kcc.setMinSlopeSlideAngle(40 * Math.PI / 180);
		this.kcc.setSlideEnabled(true);
		this.kcc.setApplyImpulsesToDynamicBodies(true);
		this.kcc.setCharacterMass(80);
		this.ball = new RAPIER.Ball(.2);
		this._v = new Vector3();
		this._q = new Quaternion();
		this._e = new Euler(0, 0, 0, "YXZ");
		this.camPos = new Vector3();
		this.camQuat = new Quaternion();
		this.placed = false;
	}
	get half() {
		return this.crouch ? HALF_CROUCH : HALF_STAND;
	}
	get speed() {
		return Math.hypot(this.vel.x, this.vel.z);
	}
	setEnabled(on) {
		this.collider.setEnabled(on);
	}
	placeAt(x, y, z, yaw) {
		const hit = this.world.castRay(new this.RAPIER.Ray({
			x,
			y: y + 2,
			z
		}, {
			x: 0,
			y: -1,
			z: 0
		}), 60, true, void 0, void 0, this.collider);
		const gy = hit ? y + 2 - hit.timeOfImpact : Math.max(0, y - 1.7);
		this.feet.set(x, gy + .05, z);
		this.camY = this.feet.y;
		this.vel.set(0, 0, 0);
		this.vy = 0;
		if (yaw !== void 0) this.yaw = yaw;
		this.syncCollider();
	}
	syncCollider() {
		const h = this.half;
		this.collider.setTranslation({
			x: this.feet.x,
			y: this.feet.y + h + RADIUS,
			z: this.feet.z
		});
	}
	look(dx, dy) {
		const s = .0021 * this.settings.get("sensitivity");
		this.yaw -= dx * s;
		this.pitch -= dy * s * (this.settings.get("invertY") ? -1 : 1);
		this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
		this.lookLag += dx * s;
	}
	hasHeadroom() {
		const top = this.feet.y + 1.12;
		const ray = new this.RAPIER.Ray({
			x: this.feet.x,
			y: top,
			z: this.feet.z
		}, {
			x: 0,
			y: 1,
			z: 0
		});
		return !this.world.castRay(ray, .7799999999999999, true, void 0, void 0, this.collider);
	}
	step(dt, inp) {
		const events = [];
		const wantCrouch = inp.crouchHeld;
		if (wantCrouch && !this.crouch) {
			this.crouch = true;
			this.collider.setShape(this.shapeCrouch);
			this.syncCollider();
		} else if (!wantCrouch && this.crouch && this.hasHeadroom()) {
			this.crouch = false;
			this.collider.setShape(this.shapeStand);
			this.syncCollider();
		}
		this.crouchK = damp$1(this.crouchK, this.crouch ? 1 : 0, 12, dt);
		const moving = inp.fwd !== 0 || inp.right !== 0;
		this.sprinting = inp.sprint && inp.fwd > 0 && !this.crouch && moving;
		this.sprintK = damp$1(this.sprintK, this.sprinting && this.speed > 4.5 ? 1 : 0, 5, dt);
		const maxSpeed = this.crouch ? CROUCH : this.sprinting ? SPRINT : WALK;
		const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
		let wx = -sy * inp.fwd + cy * inp.right;
		let wz = -cy * inp.fwd - sy * inp.right;
		const wl = Math.hypot(wx, wz);
		if (wl > 1e-4) {
			wx /= wl;
			wz /= wl;
		}
		const tx = wx * maxSpeed * (moving ? 1 : 0), tz = wz * maxSpeed * (moving ? 1 : 0);
		const accel = this.grounded ? moving ? 11 : 13 : 1.8;
		this.vel.x = damp$1(this.vel.x, tx, accel, dt);
		this.vel.z = damp$1(this.vel.z, tz, accel, dt);
		this.coyote = this.grounded ? .12 : Math.max(0, this.coyote - dt);
		this.jumpBuffer = inp.jump ? .14 : Math.max(0, this.jumpBuffer - dt);
		if (this.jumpBuffer > 0 && this.coyote > 0 && !this.crouch) {
			this.vy = JUMP_V;
			this.coyote = 0;
			this.jumpBuffer = 0;
			this.grounded = false;
			events.push({ type: "jump" });
			this.dipVel += .6;
		}
		this.vy -= GRAVITY * dt;
		if (this.vy < -40) this.vy = -40;
		const wasGrounded = this.grounded;
		const prevVy = this.vy;
		const desired = {
			x: this.vel.x * dt,
			y: this.vy * dt,
			z: this.vel.z * dt
		};
		if (this.grounded && this.vy < 0) desired.y = Math.min(desired.y, -.02);
		this.kcc.computeColliderMovement(this.collider, desired, this.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
		let m = this.kcc.computedMovement();
		this.grounded = this.kcc.computedGrounded();
		const dh = Math.hypot(desired.x, desired.z), mh = Math.hypot(m.x, m.z);
		if ((wasGrounded || this.coyote > 0) && dh > 1e-4 && mh < dh * .6 && this.vy <= .01) {
			const st = this.tryStep(desired, m);
			if (st) {
				m = st;
				this.grounded = true;
			}
		}
		this.feet.x += m.x;
		this.feet.y += m.y;
		this.feet.z += m.z;
		if (!m.stepped) {
			const n = this.kcc.numComputedCollisions();
			for (let i = 0; i < n; i++) {
				const c = this.kcc.computedCollision(i, this._col);
				if (!c) continue;
				this._col = c;
				const nx = c.normal1.x, ny = c.normal1.y, nz = c.normal1.z;
				if (Math.abs(ny) > .45) continue;
				const hl = Math.hypot(nx, nz) || 1;
				const ux = nx / hl, uz = nz / hl;
				const into = this.vel.x * ux + this.vel.z * uz;
				if (into < 0) {
					this.vel.x -= into * ux;
					this.vel.z -= into * uz;
				}
			}
		}
		if (this.vy > 0 && m.y < desired.y * .5) this.vy = 0;
		if (this.grounded && this.vy < 0) this.vy = 0;
		this.syncCollider();
		if (!this.grounded) this.airTime += dt;
		if (this.grounded && !wasGrounded) {
			const impact = Math.max(0, -prevVy);
			if (this.airTime > .12 || impact > 3) {
				this.dipVel -= Math.min(3.2, impact * .22);
				events.push({
					type: "land",
					impact
				});
			}
			this.airTime = 0;
		}
		if (this.grounded) this.lastSafe.copy(this.feet);
		if (this.feet.y < -40) {
			this.placeAt(this.lastSafe.x, this.lastSafe.y + 1, this.lastSafe.z);
			events.push({ type: "respawn" });
		}
		const dy = this.feet.y - this.camY;
		if (!this.grounded || Math.abs(dy) > 1.2) this.camY = this.feet.y;
		else this.camY = damp$1(this.camY, this.feet.y, dy > 0 ? 14 : 22, dt);
		const spd = this.grounded ? this.speed : 0;
		const targetAmp = Math.min(1, spd / WALK) * (this.sprinting ? 1.6 : 1) * (this.crouch ? .6 : 1);
		this.bobAmp = damp$1(this.bobAmp, targetAmp, 8, dt);
		const prevPhase = this.bobPhase;
		this.bobPhase += dt * (this.sprinting ? 7.4 : 5.6) * Math.min(1.2, .35 + spd / WALK * .65);
		if (spd > .8 && Math.floor(prevPhase / Math.PI) !== Math.floor(this.bobPhase / Math.PI)) events.push({
			type: "footstep",
			sprint: this.sprinting,
			crouch: this.crouch
		});
		const c = 15;
		this.dipVel += (-140 * this.dip - c * this.dipVel) * dt;
		this.dip += this.dipVel * dt;
		return events;
	}
	tryStep(desired, base) {
		const STEP = .45;
		const flags = this.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
		const h = this.half + RADIUS;
		const p0 = {
			x: this.feet.x,
			y: this.feet.y + h,
			z: this.feet.z
		};
		const set = (x, y, z) => this.collider.setTranslation({
			x,
			y,
			z
		});
		const dh = Math.hypot(desired.x, desired.z);
		const reach = Math.max(dh, .22) / dh;
		this.kcc.computeColliderMovement(this.collider, {
			x: 0,
			y: STEP,
			z: 0
		}, flags);
		const up = this.kcc.computedMovement();
		if (up.y < .1) {
			this._stepDbg = { failUp: up.y };
			return null;
		}
		set(p0.x, p0.y + up.y, p0.z);
		this.kcc.computeColliderMovement(this.collider, {
			x: desired.x * reach,
			y: 0,
			z: desired.z * reach
		}, flags);
		const fw = this.kcc.computedMovement();
		const fh = Math.hypot(fw.x, fw.z);
		if (fh < Math.hypot(base.x, base.z) + .02) {
			set(p0.x, p0.y, p0.z);
			this._stepDbg = {
				failFw: fh,
				up: up.y,
				base: Math.hypot(base.x, base.z)
			};
			return null;
		}
		const fx = fw.x, fz = fw.z;
		set(p0.x + fx, p0.y + up.y, p0.z + fz);
		this.kcc.computeColliderMovement(this.collider, {
			x: 0,
			y: -(up.y + .08),
			z: 0
		}, flags);
		const dn = this.kcc.computedMovement();
		const grounded = this.kcc.computedGrounded();
		set(p0.x, p0.y, p0.z);
		const rise = up.y + dn.y;
		this._stepDbg = {
			up: up.y,
			fh,
			base: Math.hypot(base.x, base.z),
			dn: dn.y,
			grounded
		};
		if (!grounded || rise < .02 || rise > STEP) return null;
		return {
			x: fx,
			y: rise,
			z: fz,
			stepped: true
		};
	}
	toggleView() {
		this.view = this.view === "fp" ? "tp" : "fp";
	}
	updateCamera(dt, camera, t) {
		const sw = this.settings.get("cameraSway") ? 1 : 0;
		const hb = this.settings.get("headBob") ? 1 : 0;
		this.viewK = damp$1(this.viewK, this.view === "tp" ? 1 : 0, 9, dt);
		const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
		const localRight = this.vel.x * cy - this.vel.z * sy;
		this.lookLag = damp$1(this.lookLag, 0, 10, dt);
		const targetRoll = (-localRight * .0042 - this.lookLag * .35) * sw;
		this.roll = damp$1(this.roll, targetRoll, 7, dt);
		const eye = MathUtils.lerp(EYE_STAND, EYE_CROUCH, this.crouchK);
		const bobY = Math.sin(this.bobPhase * 2) * .034 * this.bobAmp * hb;
		const bobX = Math.cos(this.bobPhase) * .026 * this.bobAmp * hb;
		const breathe = Math.sin(t * 1.3) * .004 * sw;
		const idlePitch = (Math.sin(t * .9) * .0035 + Math.sin(t * .37) * .002) * sw;
		const idleYaw = Math.sin(t * .53) * .0025 * sw;
		const fpPos = this._v.set(this.feet.x + cy * bobX, this.camY + eye + bobY + breathe + this.dip * .09, this.feet.z - sy * bobX);
		const pitch = this.pitch + idlePitch + this.dip * .035 - Math.abs(Math.sin(this.bobPhase)) * .004 * this.bobAmp * hb;
		this._e.set(pitch, this.yaw + idleYaw, this.roll + Math.cos(this.bobPhase) * .004 * this.bobAmp * hb);
		const fpQuat = this._q.setFromEuler(this._e);
		if (this.viewK < .001) {
			camera.position.copy(fpPos);
			camera.quaternion.copy(fpQuat);
		} else {
			const pivot = new Vector3(this.feet.x, this.camY + MathUtils.lerp(1.6, 1.1, this.crouchK) + this.dip * .05, this.feet.z);
			const e2 = new Euler(this.pitch * .85 - .06, this.yaw, this.roll * .4, "YXZ");
			const q2 = new Quaternion().setFromEuler(e2);
			const right = new Vector3(1, 0, 0).applyQuaternion(q2);
			const freeR = this.castBall(pivot, right, .9), freeL = this.castBall(pivot, right.clone().negate(), .9);
			if (freeR < .45 && freeL > freeR + .2) this.shoulderSide = -1;
			else if (freeL < .45 && freeR > freeL + .2) this.shoulderSide = 1;
			else if (freeR >= .85) this.shoulderSide = 1;
			this.shoulderK = damp$1(this.shoulderK ?? 1, this.shoulderSide ?? 1, 5, dt);
			const shoulder = new Vector3(.55 * this.shoulderK, .12, 0).applyQuaternion(q2);
			const start = pivot.clone().addScaledVector(shoulder, 1);
			const sl = shoulder.length();
			const sh = this.castBall(pivot, shoulder.clone().divideScalar(sl || 1), sl);
			if (sh < sl) start.copy(pivot).addScaledVector(shoulder, Math.max(0, sh - .05) / (sl || 1));
			const back = new Vector3(0, 0, 1).applyQuaternion(q2);
			const maxLen = 3.1 + this.sprintK * .6;
			const hit = this.castBall(start, back, maxLen);
			const target = Math.max(.35, hit - .08);
			this.armLen = target < this.armLen ? target : damp$1(this.armLen, target, 3.5, dt);
			const tpPos = start.addScaledVector(back, this.armLen);
			camera.position.lerpVectors(fpPos, tpPos, this.viewK);
			camera.quaternion.slerpQuaternions(fpQuat, q2, this.viewK);
		}
		const fovT = this.settings.get("fov") + this.sprintK * 8 + (this.grounded ? 0 : 2) + this.viewK * -4;
		this.fov = damp$1(this.fov, fovT, 6, dt);
		if (Math.abs(camera.fov - this.fov) > .01) {
			camera.fov = this.fov;
			camera.updateProjectionMatrix();
		}
	}
	castBall(from, dir, maxToi) {
		const hit = this.world.castShape({
			x: from.x,
			y: from.y,
			z: from.z
		}, {
			x: 0,
			y: 0,
			z: 0,
			w: 1
		}, {
			x: dir.x,
			y: dir.y,
			z: dir.z
		}, this.ball, 0, maxToi, true, this.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, void 0, this.collider);
		return hit ? hit.time_of_impact ?? hit.timeOfImpact ?? maxToi : maxToi;
	}
};
//#endregion
//#region src/systems/player/avatar.js
function std(hex, rough = .6, metal = 0, extra = {}) {
	return new MeshStandardNodeMaterial({
		color: hex,
		roughness: rough,
		metalness: metal,
		...extra
	});
}
function capsule(r, len, mat, seg = 10) {
	const g = new CapsuleGeometry(r, len, 4, seg);
	g.translate(0, -len / 2 - r, 0);
	const m = new Mesh(g, mat);
	m.castShadow = true;
	return m;
}
function createAvatar() {
	const root = new Group();
	root.name = "player-avatar";
	const skin = std(13145466, .55);
	const jacket = new MeshPhysicalNodeMaterial({
		color: 14725386,
		roughness: .38,
		metalness: 0,
		clearcoat: .6,
		clearcoatRoughness: .25
	});
	const black = std(1052948, .5, .1);
	const pants = std(1776932, .75);
	const boots = std(723725, .35, .2);
	const hair = std(1444106, .6);
	const glowRed = new MeshBasicNodeMaterial();
	glowRed.colorNode = color(16722490).mul(float(6).add(sin(time.mul(3)).mul(1.5)));
	const glowCyan = new MeshBasicNodeMaterial();
	glowCyan.colorNode = mix(color(58879), color(8454135), sin(uv().x.mul(20).add(time.mul(4))).mul(.5).add(.5)).mul(4);
	const chrome = std(10134445, .18, 1);
	const hips = new Group();
	hips.position.y = .96;
	root.add(hips);
	const pelvis = new Mesh(new CapsuleGeometry(.15, .12, 4, 10), pants);
	pelvis.rotation.z = Math.PI / 2;
	pelvis.scale.set(.9, 1, .75);
	hips.add(pelvis);
	const belt = new Mesh(new CylinderGeometry(.17, .17, .05, 14), black);
	belt.position.y = .07;
	belt.scale.z = .75;
	hips.add(belt);
	const spine = new Group();
	spine.position.y = .08;
	hips.add(spine);
	const torso = new Mesh(new CapsuleGeometry(.19, .3, 6, 14), jacket);
	torso.position.y = .3;
	torso.scale.set(1.05, 1, .72);
	torso.castShadow = true;
	spine.add(torso);
	const hem = new Mesh(new CylinderGeometry(.205, .215, .12, 16, 1, true), black);
	hem.position.y = .06;
	hem.scale.z = .74;
	spine.add(hem);
	const collar = new Mesh(new CylinderGeometry(.12, .17, .12, 14, 1, true), jacket);
	collar.position.y = .6;
	collar.scale.z = .85;
	spine.add(collar);
	const collarIn = new Mesh(new CylinderGeometry(.115, .165, .11, 14, 1, true), black);
	collarIn.material.side = 1;
	collarIn.position.y = .6;
	collarIn.scale.z = .85;
	spine.add(collarIn);
	const sigil = new Mesh(new PlaneGeometry(.16, .16), glowCyan);
	sigil.position.set(0, .38, .139);
	sigil.rotation.y = Math.PI;
	spine.add(sigil);
	const sigilFrame = new Mesh(new RingGeometry(.075, .09, 6), glowRed);
	sigilFrame.position.set(0, .38, .141);
	sigilFrame.rotation.y = Math.PI;
	spine.add(sigilFrame);
	for (const s of [-1, 1]) {
		const strip = new Mesh(new BoxGeometry(.02, .012, .2), glowCyan);
		strip.position.set(s * .16, .53, 0);
		spine.add(strip);
		const chestStripe = new Mesh(new BoxGeometry(.035, .36, .01), black);
		chestStripe.position.set(s * .07, .3, -.138);
		spine.add(chestStripe);
	}
	const neck = new Group();
	neck.position.y = .62;
	spine.add(neck);
	const neckM = new Mesh(new CylinderGeometry(.05, .06, .1, 10), skin);
	neckM.position.y = .04;
	neck.add(neckM);
	const head = new Group();
	head.position.y = .1;
	neck.add(head);
	const skull = new Mesh(new SphereGeometry(.11, 18, 14), skin);
	skull.scale.set(.9, 1.08, 1);
	skull.position.y = .1;
	skull.castShadow = true;
	head.add(skull);
	const jaw = new Mesh(new SphereGeometry(.08, 14, 10), skin);
	jaw.position.set(0, .03, -.03);
	jaw.scale.set(1, .8, 1.05);
	head.add(jaw);
	const hairCap = new Mesh(new SphereGeometry(.115, 18, 12, 0, Math.PI * 2, 0, Math.PI * .45), hair);
	hairCap.position.y = .12;
	hairCap.scale.set(.92, 1.08, 1.04);
	head.add(hairCap);
	const mohawk = new Mesh(new BoxGeometry(.035, .07, .2), new MeshStandardNodeMaterial({
		color: 13111342,
		roughness: .5
	}));
	mohawk.position.set(0, .235, .01);
	mohawk.rotation.x = -.15;
	head.add(mohawk);
	const visor = new Mesh(new BoxGeometry(.17, .022, .03), glowRed);
	visor.position.set(0, .11, -.098);
	head.add(visor);
	const jawPlate = new Mesh(new BoxGeometry(.02, .06, .07), chrome);
	jawPlate.position.set(-.085, .05, -.02);
	head.add(jawPlate);
	const arms = [];
	for (const s of [-1, 1]) {
		const shoulder = new Group();
		shoulder.position.set(s * .24, .52, 0);
		spine.add(shoulder);
		const pad = new Mesh(new SphereGeometry(.085, 12, 10), jacket);
		pad.scale.set(1.1, .9, 1);
		shoulder.add(pad);
		const upper = capsule(.062, .24, jacket);
		shoulder.add(upper);
		const elbow = new Group();
		elbow.position.y = -.36;
		shoulder.add(elbow);
		const fore = capsule(.052, .22, s < 0 ? chrome : jacket);
		elbow.add(fore);
		const cuff = new Mesh(new CylinderGeometry(.058, .058, .05, 10), black);
		cuff.position.y = -.24;
		elbow.add(cuff);
		if (s < 0) {
			const ring = new Mesh(new TorusGeometry(.055, .008, 6, 14), glowCyan);
			ring.rotation.x = Math.PI / 2;
			ring.position.y = -.14;
			elbow.add(ring);
		}
		const hand = new Mesh(new BoxGeometry(.07, .1, .04), s < 0 ? chrome : black);
		hand.position.y = -.34;
		elbow.add(hand);
		arms.push({
			s,
			shoulder,
			elbow
		});
	}
	const legs = [];
	for (const s of [-1, 1]) {
		const hip = new Group();
		hip.position.set(s * .1, -.02, 0);
		hips.add(hip);
		const thigh = capsule(.08, .3, pants);
		hip.add(thigh);
		const knee = new Group();
		knee.position.y = -.44;
		hip.add(knee);
		const shin = capsule(.065, .3, pants);
		knee.add(shin);
		const kneePad = new Mesh(new BoxGeometry(.09, .09, .03), black);
		kneePad.position.set(0, -.02, -.065);
		knee.add(kneePad);
		const ankle = new Group();
		ankle.position.y = -.43;
		knee.add(ankle);
		const boot = new Mesh(new BoxGeometry(.11, .1, .26), boots);
		boot.position.set(0, -.04, -.05);
		boot.castShadow = true;
		ankle.add(boot);
		const sole = new Mesh(new BoxGeometry(.115, .025, .27), glowCyan);
		sole.position.set(0, -.09, -.05);
		sole.scale.y = .5;
		ankle.add(sole);
		legs.push({
			s,
			hip,
			knee,
			ankle
		});
	}
	root.traverse((o) => {
		if (o.isMesh) {
			o.castShadow = true;
			o.frustumCulled = true;
		}
	});
	let phase = 0, crouchK = 0, airK = 0, speedK = 0;
	return {
		object: root,
		update(dt, st) {
			const spd = st.speed || 0;
			speedK += (Math.min(spd / 7.5, 1) - speedK) * Math.min(1, dt * 8);
			crouchK += ((st.crouch ? 1 : 0) - crouchK) * Math.min(1, dt * 10);
			airK += ((st.grounded ? 0 : 1) - airK) * Math.min(1, dt * 8);
			phase += dt * (2.2 + spd * 1.05);
			const run = speedK;
			const swing = (.35 + .55 * run) * Math.min(1, spd / 1.2) * (1 - airK * .7);
			const bob = Math.abs(Math.sin(phase)) * (.02 + .05 * run) * Math.min(1, spd);
			hips.position.y = .96 - crouchK * .34 + bob - airK * .05;
			spine.rotation.x = -(.06 + run * .22) * Math.min(1, spd / 2) - crouchK * .35;
			spine.rotation.y = Math.sin(phase) * .12 * swing;
			hips.rotation.y = -Math.sin(phase) * .08 * swing;
			neck.rotation.x = -spine.rotation.x * .7;
			for (const L of legs) {
				const p = phase + (L.s > 0 ? Math.PI : 0);
				const sw = Math.sin(p) * swing;
				L.hip.rotation.x = sw + crouchK * 1 + airK * .6 * (L.s > 0 ? 1 : .4);
				L.knee.rotation.x = -(Math.max(0, -Math.cos(p)) * swing * 1.6 + crouchK * 1.7 + airK * .9 + .05);
				L.ankle.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x) * .8;
			}
			for (const A of arms) {
				const p = phase + (A.s > 0 ? 0 : Math.PI);
				A.shoulder.rotation.x = Math.sin(p) * swing * .9 + airK * -.5;
				A.shoulder.rotation.z = A.s * (.12 + airK * .4 + crouchK * .1);
				A.elbow.rotation.x = .25 + run * 1.1 + crouchK * .4;
			}
			torso.scale.y = 1 + Math.sin(performance.now() * .002) * .01 * (1 - run);
		}
	};
}
//#endregion
//#region src/systems/player/zones.js
function createZones(L) {
	const av = L.avenue, cs = L.crossStreets, al = L.alley, pr = L.promenade, rv = L.river, ov = L.overlook;
	const zones = [
		{
			id: "overlook",
			district: "KABUKICHO-9",
			area: "SKYLINE OVERLOOK",
			jp: "展望台",
			tint: "cyan",
			test: (x, y, z) => y > 14 && Math.hypot(x - ov.position[0], z - ov.position[2]) < 30
		},
		{
			id: "bridge",
			district: "KAWABATA",
			area: "MIRAI BRIDGE",
			jp: "未来橋",
			tint: "cyan",
			test: (x, y, z) => L.bridges.some((b) => Math.abs(z - b.z) < 9) && x > rv.xCenter - rv.halfWidth - 6 && x < rv.xCenter + rv.halfWidth + 6
		},
		{
			id: "alley",
			district: "KABUKICHO-9",
			area: "LANTERN ALLEY",
			jp: "提灯横丁",
			tint: "red",
			test: (x, y, z) => x < al.xStart + 2 && x > al.xEnd - 6 && Math.abs(z - al.z) < al.width * .5 + 4
		},
		{
			id: "river",
			district: "KAWABATA",
			area: "SAKURA RIVERWALK",
			jp: "桜川遊歩道",
			tint: "pink",
			test: (x) => x > pr.xMin - 14 && x < rv.xCenter + rv.halfWidth + 20
		},
		{
			id: "cross",
			district: "SHINSEN",
			area: "MARKET CROSSING",
			jp: "市場通り",
			tint: "yellow",
			test: (x, y, z) => Math.abs(x - av.x) > av.roadHalfWidth + av.sidewalkWidth + 4 && cs.zs.some((cz) => Math.abs(z - cz) < cs.roadHalfWidth + cs.sidewalkWidth + 6)
		},
		{
			id: "avenue",
			district: "KABUKICHO-9",
			area: "NEON AVENUE",
			jp: "ネオン通り",
			tint: "yellow",
			test: (x) => Math.abs(x - av.x) < av.roadHalfWidth + av.sidewalkWidth + 14
		}
	];
	const fallback = {
		id: "district",
		district: "KABUKICHO-9",
		area: "BACKSTREETS",
		jp: "裏通り",
		tint: "red"
	};
	return {
		list: zones,
		at(x, y, z) {
			for (const zn of zones) if (zn.test(x, y, z)) return zn;
			return fallback;
		}
	};
}
//#endregion
//#region src/systems/player/gigs.js
function makeGigList(L) {
	const al = L.alley, ov = L.overlook, pr = L.promenade, br = L.bridges[0];
	return [
		{
			id: "ramen",
			fixer: "WAKAKO",
			title: "NOODLE DROP",
			area: "NEON AVENUE",
			text: "Meet the courier outside the ramen stand",
			jp: "ラーメン",
			pos: [
				-(L.avenue.roadHalfWidth + 2.2),
				0,
				-18
			],
			reward: 850,
			cred: 4,
			radius: 3.2
		},
		{
			id: "river",
			fixer: "WAKAKO",
			title: "SAKURA DEAD DROP",
			area: "SAKURA RIVERWALK",
			text: "Collect the shard hidden under the cherry trees",
			jp: "桜",
			pos: [
				(pr.xMin + pr.xMax) / 2,
				pr.y,
				-120
			],
			reward: 2400,
			cred: 9,
			radius: 3.5
		},
		{
			id: "alley",
			fixer: "REGINA",
			title: "LANTERN ALLEY HANDOFF",
			area: "LANTERN ALLEY",
			text: "Climb the alley stairs and meet the netrunner",
			jp: "提灯",
			pos: [
				al.stairs.xEnd - 6,
				al.stairs.rise,
				al.z
			],
			reward: 3100,
			cred: 12,
			radius: 3.2
		},
		{
			id: "overlook",
			fixer: "REGINA",
			title: "EYES ON THE SKYLINE",
			area: "SKYLINE OVERLOOK",
			text: "Take the service lift to the rooftop overlook",
			jp: "展望",
			pos: [
				ov.position[0],
				ov.position[1] - 1.7,
				ov.position[2]
			],
			reward: 4200,
			cred: 15,
			radius: 4,
			elevator: true
		},
		{
			id: "bridge",
			fixer: "WAKAKO",
			title: "BRIDGE RENDEZVOUS",
			area: "MIRAI BRIDGE",
			text: "Meet the fixer's driver at the river crossing",
			jp: "橋",
			pos: [
				pr.xMax + 6,
				0,
				br.z + 12
			],
			reward: 5600,
			cred: 20,
			radius: 4
		}
	];
}
var beamNear = uniform(1);
function beamMaterial(col, gain = 1, nearK = .4) {
	const m = new MeshBasicNodeMaterial({
		transparent: true,
		depthWrite: false,
		blending: 2,
		side: 2,
		fog: false
	});
	const v = uv().y;
	const edge = pow(float(1).sub(abs(normalView.z)), 1.6);
	const scan = sin(v.mul(420).sub(time.mul(9))).mul(.5).add(.5);
	const bands = smoothstep(.92, 1, fract(v.mul(14).sub(time.mul(.35))));
	const fade = smoothstep(0, .02, v).mul(float(1).sub(smoothstep(.25, 1, v)));
	const a = edge.mul(.85).add(.12).mul(scan.mul(.35).add(.65)).add(bands.mul(.6)).mul(fade);
	const g = mix(float(nearK), float(1), beamNear).mul(gain);
	m.colorNode = col.mul(a).mul(g).mul(3.2);
	m.opacityNode = a.mul(g);
	return m;
}
function ringMaterial(col) {
	const m = new MeshBasicNodeMaterial({
		transparent: true,
		depthWrite: false,
		blending: 2,
		side: 2,
		fog: false
	});
	const p = positionLocal.xy;
	const ang = atan(p.y, p.x).div(Math.PI * 2).add(.5);
	const seg = step(.35, fract(ang.mul(24).add(time.mul(.25))));
	const r = length(p);
	const pulse = fract(time.mul(.6));
	const wave = smoothstep(.12, 0, abs(r.div(2.2).sub(pulse))).mul(float(1).sub(pulse));
	const a = seg.mul(.8).add(wave.mul(1.2));
	m.colorNode = col.mul(a).mul(3);
	m.opacityNode = a;
	return m;
}
var Gigs = class {
	constructor(ctx, hud) {
		this.ctx = ctx;
		this.hud = hud;
		this.list = makeGigList(ctx.layout);
		this.index = 0;
		this.state = "active";
		this.cooldown = 0;
		this.eddies = 1200;
		this.cred = 0;
		this.completed = 0;
		this.groundY = /* @__PURE__ */ new Map();
		const col = color(16769594);
		this.marker = new Group();
		this.marker.name = "gig-marker";
		const beam = new Mesh(new CylinderGeometry(.9, .9, 260, 32, 1, true), beamMaterial(col));
		const halo = new Mesh(new CylinderGeometry(2.6, 2.6, 200, 32, 1, true), beamMaterial(col, .28, 0));
		halo.position.y = 100;
		halo.renderOrder = 9;
		halo.frustumCulled = false;
		beam.position.y = 130;
		beam.renderOrder = 10;
		beam.frustumCulled = false;
		const core = new Mesh(new CylinderGeometry(.08, .08, 260, 8, 1, true), beamMaterial(color(16774848)));
		core.position.y = 130;
		core.renderOrder = 10;
		core.frustumCulled = false;
		const ring = new Mesh(new CircleGeometry(2.2, 64), ringMaterial(col));
		ring.rotation.x = -Math.PI / 2;
		ring.position.y = .06;
		ring.renderOrder = 11;
		const inner = new Mesh(new RingGeometry(.85, .95, 6), ringMaterial(color(16726862)));
		inner.rotation.x = -Math.PI / 2;
		inner.position.y = .07;
		inner.renderOrder = 11;
		const dia = new Mesh(new OctahedronGeometry(.32, 0), new MeshBasicNodeMaterial({
			color: 16769594,
			fog: false
		}));
		dia.material.colorNode = color(16769594).mul(float(5).add(sin(time.mul(4)).mul(2)));
		dia.scale.y = 1.6;
		dia.position.y = 2.4;
		const light = new PointLight(16765514, 18, 9, 2);
		light.position.y = 1.2;
		this.marker.add(beam, halo, core, ring, inner, dia, light);
		this.dia = dia;
		this.innerRing = inner;
		ctx.scene.add(this.marker);
		this.place();
	}
	get current() {
		return this.list[this.index % this.list.length];
	}
	journal() {
		const cur = this.index % this.list.length;
		return this.list.map((g, i) => ({
			title: g.title,
			area: g.area,
			reward: g.reward,
			status: i < cur ? "done" : i === cur ? this.state === "active" ? "active" : "done" : "locked"
		}));
	}
	surfaceY(g) {
		if (this.groundY.has(g.id)) return this.groundY.get(g.id);
		const { RAPIER, world } = this.ctx.physics;
		const top = g.pos[1] + 6;
		const hit = world.castRay(new RAPIER.Ray({
			x: g.pos[0],
			y: top,
			z: g.pos[2]
		}, {
			x: 0,
			y: -1,
			z: 0
		}), 40, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
		const y = hit ? top - hit.timeOfImpact : g.pos[1];
		this.groundY.set(g.id, y);
		return y;
	}
	place() {
		const g = this.current;
		this.groundY.delete(g.id);
		this.marker.position.set(g.pos[0], g.pos[1], g.pos[2]);
		this.marker.visible = true;
		this.surfaceResolved = false;
	}
	worldPos(out = new Vector3()) {
		return out.copy(this.marker.position).setY(this.marker.position.y + 1.4);
	}
	update(dt, t, playerPos, mode) {
		if (!this.surfaceResolved) {
			this.marker.position.y = this.surfaceY(this.current);
			this.surfaceResolved = true;
		}
		const dCam = this.ctx.camera.position.distanceTo(this.marker.position);
		beamNear.value = Math.min(1, Math.max(0, (dCam - 8) / 45));
		this.dia.rotation.y += dt * 1.6;
		this.dia.position.y = 2.4 + Math.sin(t * 2) * .15;
		this.innerRing.rotation.z -= dt * .8;
		if (this.state === "cooldown") {
			this.cooldown -= dt;
			if (this.cooldown <= 0) {
				this.state = "active";
				this.index++;
				this.place();
				this.hud.newGig(this.current);
			}
			return null;
		}
		const g = this.current;
		const m = this.marker.position;
		const dx = playerPos.x - m.x, dz = playerPos.z - m.z;
		const d2 = Math.hypot(dx, dz);
		const dy = playerPos.y - m.y;
		if (mode === "foot" && d2 < g.radius && Math.abs(dy) < 2.6) {
			this.complete();
			return null;
		}
		if (g.elevator && mode === "foot" && d2 < 34 && dy < -6) return {
			key: "F",
			text: "TAKE SERVICE LIFT",
			action: "elevator",
			target: [
				m.x,
				m.y,
				m.z
			]
		};
		return null;
	}
	complete() {
		const g = this.current;
		this.state = "cooldown";
		this.cooldown = 4.5;
		this.marker.visible = false;
		this.eddies += g.reward;
		this.cred += g.cred;
		this.completed++;
		this.hud.gigComplete(g, this.eddies);
		this.ctx.events.dispatchEvent(new CustomEvent("gig-complete", { detail: {
			id: g.id,
			reward: g.reward
		} }));
	}
};
//#endregion
//#region src/systems/player/index.js
var damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
var ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function addSafetyGround(ctx) {
	const { RAPIER, world } = ctx.physics;
	const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
	const T = 150;
	for (let x = -600; x < 750; x += 300) for (let z = -900; z < 450; z += 300) world.createCollider(RAPIER.ColliderDesc.cuboid(T, .5, T).setTranslation(x, -.5, z).setFriction(.9), body);
}
function carPosition(car) {
	if (!car) return null;
	return car.position?.isVector3 ? car.position : car.object?.position || car.mesh?.position || car.group?.position || null;
}
function carObject(car) {
	return car?.object || car?.mesh || car?.group || (car?.isObject3D ? car : null);
}
var player_default = {
	async init(ctx) {
		this.ctx = ctx;
		addSafetyGround(ctx);
		const sp = ctx.layout.spawn.position;
		this.object = new Group();
		this.object.name = "player";
		this.object.position.set(sp[0], 0, sp[2]);
		ctx.scene.add(this.object);
		const api = {
			object: this.object,
			mode: "foot",
			view: "fp",
			state: ctx.isShot ? "shot" : "title",
			position: this.object.position
		};
		ctx.api.player = api;
		this.api = api;
		if (ctx.isShot) return;
		this.settings = new Settings(ctx.quality);
		ctx.settings = this.settings;
		ctx.quality = this.settings.activeQuality;
		this.ctrl = new PlayerController(ctx, this.settings);
		this.zones = createZones(ctx.layout);
		const [{ HUD }, { Menus }] = await Promise.all([__vitePreload(() => import("./hud-CGLKpTWQ.js"), __vite__mapDeps([0,1]), import.meta.url), __vitePreload(() => import("./menus-CIiVZicr.js"), __vite__mapDeps([2,3]), import.meta.url)]);
		this.hud = new HUD(ctx, this.settings);
		this.menus = new Menus(this.hud.root, this.settings, {
			start: () => this.start(),
			resume: () => this.resume(true),
			quitToTitle: () => this.toTitle(),
			state: () => this.state,
			consumeEsc: () => {}
		});
		this.fader = document.createElement("div");
		Object.assign(this.fader.style, {
			position: "absolute",
			inset: "0",
			background: "#000",
			opacity: "0",
			transition: "opacity .5s",
			pointerEvents: "none"
		});
		this.hud.root.appendChild(this.fader);
		this.dmg = document.createElement("div");
		Object.assign(this.dmg.style, {
			position: "absolute",
			inset: "0",
			opacity: "0",
			pointerEvents: "none",
			background: "radial-gradient(ellipse at center, rgba(255,0,30,0) 45%, rgba(255,20,40,.55) 100%)",
			transition: "opacity .2s"
		});
		this.hud.root.appendChild(this.dmg);
		this.avatar = null;
		try {
			const c = ctx.api.crowd?.createCharacter?.({
				sex: "male",
				outfit: "m_techwear",
				seed: 2077,
				tint: 0,
				hairTint: 5
			});
			const obj = c && (c.isObject3D ? c : c.object || c.mesh || c.group);
			if (obj) this.avatar = this.wrapCrowdCharacter(c, obj);
		} catch (e) {
			console.warn("[player] crowd.createCharacter failed, using placeholder", e);
		}
		if (!this.avatar) this.avatar = createAvatar();
		this.object.add(this.avatar.object);
		this.avatar.object.visible = false;
		this.gigs = new Gigs(ctx, this.hud);
		this.hud.newGig(this.gigs.current, true);
		this.state = "title";
		this.hud.root.classList.add("state-title");
		this.titleT = 0;
		this.blend = 0;
		this.titleCam = {
			pos: new Vector3(),
			quat: new Quaternion()
		};
		this.zone = null;
		this.zoneCand = null;
		this.zoneT = 0;
		this.prompt = null;
		this.hp = 100;
		this.ram = 8;
		this.hurtT = 10;
		this.playTime = 0;
		this.car = null;
		this.carSpeed = 0;
		this.carPrev = new Vector3();
		this.hadLock = false;
		this.pausedAt = 0;
		this._v = new Vector3();
		this._w = new Vector3();
		ctx.cameraMode = "title";
		this.ctrl.placed = false;
		document.addEventListener("pointerlockchange", () => {
			if (document.pointerLockElement === ctx.renderer.domElement) this.hadLock = true;
			else if (this.state === "playing" && this.hadLock) this.pause();
		});
		addEventListener("keydown", (e) => {
			if (e.code !== "Escape") return;
			if (this.state === "playing") this.pause();
			else if (this.state === "paused" && performance.now() - this.pausedAt > 300) this.resume(false);
		});
		addEventListener("keydown", (e) => {
			if (e.code === "Tab") e.preventDefault();
		});
		window.__player = {
			get state() {
				return api.state;
			},
			start: () => this.start(),
			pause: () => this.pause(),
			resume: () => this.resume(false),
			setYaw: (y, p = 0) => {
				this.ctrl.yaw = y;
				this.ctrl.pitch = p;
			},
			teleport: (x, y, z, yaw) => this.ctrl.placeAt(x, y, z, yaw),
			completeGig: () => this.gigs.complete(),
			ctrl: this.ctrl,
			gigs: this.gigs,
			hud: this.hud
		};
	},
	wrapCrowdCharacter(c, obj) {
		const root = new Group();
		root.name = "player-avatar";
		const lean = new Group();
		root.add(lean);
		obj.rotation.y = Math.PI;
		obj.position.y = c.sole || 0;
		lean.add(obj);
		const info = c.clipInfo || {};
		const has = (n) => !!c.actions?.[n];
		let crouchK = 0, leanK = 0, airK = 0;
		obj.traverse((o) => {
			if (o.isMesh && (o.userData.matName || o.material?.name || "").startsWith("trim")) o.userData.tint = new Color(.32, .24, .02);
		});
		let cur = has("idle") ? "idle" : Object.keys(c.actions || {})[0];
		let cand = cur, candT = 0;
		c.play?.(cur, 0);
		return {
			object: root,
			update(dt, st) {
				const s = st.speed;
				let want = "idle";
				if (s > .35) want = s < 1.6 && has("walk_slow") ? "walk_slow" : s < 3.2 || !has("walk_fast") ? "walk" : "walk_fast";
				if (!has(want)) want = has("walk") ? "walk" : want;
				if (want !== cand) {
					cand = want;
					candT = 0;
				}
				candT += dt;
				if (cand !== cur && (candT > .18 || cur === "idle")) {
					cur = cand;
					c.play?.(cur, .3);
				}
				const clip = cur;
				const a = c.actions?.[clip];
				const natural = info[clip]?.speed || 1.4;
				if (a) a.timeScale = clip.startsWith("idle") ? 1 : Math.max(.6, Math.min(2.6, s / natural));
				crouchK += ((st.crouch ? 1 : 0) - crouchK) * Math.min(1, dt * 10);
				leanK += (Math.min(1, s / 7.8) - leanK) * Math.min(1, dt * 6);
				airK += ((st.grounded ? 0 : 1) - airK) * Math.min(1, dt * 8);
				lean.rotation.x = -leanK * .22 - crouchK * .18;
				lean.position.y = -crouchK * .42 + airK * .05;
				lean.scale.y = 1 - crouchK * .12;
				c.update?.(dt);
			}
		};
	},
	lockPointer() {
		const c = this.ctx.renderer.domElement;
		try {
			(c.requestPointerLock?.())?.catch?.(() => {});
		} catch {}
	},
	start() {
		if (this.state !== "title") return;
		this.hud.root.classList.add("title-leaving");
		this.state = "starting";
		this.api.state = "playing";
		this.lockPointer();
		this.titleCam.pos.copy(this.ctx.camera.position);
		this.titleCam.quat.copy(this.ctx.camera.quaternion);
		this.blend = 1e-4;
		if (!this.ctrl.placed) {
			const sp = this.ctx.layout.spawn;
			this.ctrl.placeAt(sp.position[0], .5, sp.position[2], sp.yaw || 0);
			this.ctrl.placed = true;
		}
		setTimeout(() => {
			this.hud.root.classList.remove("state-title", "title-leaving");
			this.state = "playing";
			this.ctx.cameraMode = "player";
			this.zone = null;
			this.zoneT = .6;
		}, 1400);
	},
	pause() {
		if (this.state !== "playing") return;
		this.state = "paused";
		this.api.state = "paused";
		this.ctx.paused = true;
		this.pausedAt = performance.now();
		this.menus.openPause();
		this.menus.updateStats({
			eddies: this.gigs.eddies,
			gigs: this.gigs.completed,
			cred: this.gigs.cred,
			zone: this.zone?.area,
			gig: this.gigs.state === "active" ? this.gigs.current.title : "WAITING FOR CALL",
			time: this.playTime,
			journal: this.gigs.journal()
		});
		this.hud.root.classList.add("state-paused");
		if (document.pointerLockElement) document.exitPointerLock?.();
	},
	resume(fromClick) {
		if (this.state !== "paused") return;
		this.state = "playing";
		this.api.state = "playing";
		this.ctx.paused = false;
		this.hud.root.classList.remove("state-paused");
		if (fromClick) this.lockPointer();
	},
	toTitle() {
		if (this.car) this.exitCar();
		this.state = "title";
		this.api.state = "title";
		this.ctx.paused = false;
		this.hud.root.classList.remove("state-paused");
		this.hud.root.classList.add("state-title");
		this.ctx.cameraMode = "title";
		this.titleT = 0;
	},
	fade(cb) {
		this.fader.style.opacity = "1";
		setTimeout(() => {
			cb();
			setTimeout(() => {
				this.fader.style.opacity = "0";
			}, 250);
		}, 520);
	},
	enterCar(car) {
		const veh = this.ctx.api.vehicles;
		try {
			veh.enter(car);
		} catch (e) {
			console.warn("[player] vehicles.enter failed", e);
			return;
		}
		this.car = car;
		this.api.mode = "car";
		this.ctx.cameraMode = "car";
		this.ctrl.setEnabled(false);
		this.avatar.object.visible = false;
		const p = carPosition(veh.activeCar || car);
		if (p) this.carPrev.copy(p);
		this.carSpeed = 0;
		this.hud.toast({
			kind: "info",
			k: "VEHICLE LINK ESTABLISHED",
			h: (car.name || car.model || "VEHICLE").toString().toUpperCase(),
			body: "<span>[F] EXIT · [W/S] THROTTLE · [A/D] STEER</span>"
		}, 3e3);
	},
	exitCar() {
		const veh = this.ctx.api.vehicles;
		const car = veh?.activeCar || this.car;
		let out = null;
		try {
			out = veh?.exit?.();
		} catch (e) {
			console.warn("[player] vehicles.exit failed", e);
		}
		const obj = carObject(car);
		const p = carPosition(car);
		let x = this.ctrl.feet.x, z = this.ctrl.feet.z, y = this.ctrl.feet.y;
		if (out && (out.isVector3 || out.x !== void 0)) {
			x = out.x;
			y = out.y ?? y;
			z = out.z;
		} else if (p) {
			const q = obj ? obj.getWorldQuaternion(new Quaternion()) : new Quaternion();
			const cands = [
				[
					-2,
					0,
					.2
				],
				[
					2,
					0,
					.2
				],
				[
					0,
					0,
					3.6
				],
				[
					0,
					0,
					-3.6
				]
			];
			let chosen = null;
			for (const c of cands) {
				const off = new Vector3(...c).applyQuaternion(q);
				const from = {
					x: p.x,
					y: p.y + 1,
					z: p.z
				};
				const len = off.length();
				off.normalize();
				if (!this.ctx.physics.world.castShape(from, {
					x: 0,
					y: 0,
					z: 0,
					w: 1
				}, off, this.ctrl.ball, 0, len, true, void 0, void 0, void 0, void 0, (col) => !this.isCarCollider(col, obj))) {
					chosen = new Vector3(p.x + off.x * len, p.y, p.z + off.z * len);
					break;
				}
			}
			if (!chosen) chosen = new Vector3(p.x, p.y + 2.5, p.z);
			x = chosen.x;
			y = chosen.y;
			z = chosen.z;
			if (obj) {
				const fwd = new Vector3(0, 0, -1).applyQuaternion(q);
				this.ctrl.yaw = Math.atan2(-fwd.x, -fwd.z);
			}
		}
		this.car = null;
		this.api.mode = "foot";
		this.ctx.cameraMode = "player";
		this.ctrl.setEnabled(true);
		this.ctrl.placeAt(x, y + .5, z);
	},
	isCarCollider(col, obj) {
		const ud = (col.parent?.())?.userData || col.userData;
		if (ud && obj && (ud.object === obj || ud === obj)) return true;
		return false;
	},
	readInput(ctx) {
		const i = ctx.input;
		return {
			fwd: (i.down("KeyW") || i.down("ArrowUp") ? 1 : 0) - (i.down("KeyS") || i.down("ArrowDown") ? 1 : 0),
			right: (i.down("KeyD") || i.down("ArrowRight") ? 1 : 0) - (i.down("KeyA") || i.down("ArrowLeft") ? 1 : 0),
			sprint: i.down("ShiftLeft") || i.down("ShiftRight"),
			crouchHeld: i.down("KeyC") || i.down("ControlLeft"),
			jump: i.justPressed("Space")
		};
	},
	titleCamera(dt, cam) {
		this.titleT += dt;
		const t = this.titleT;
		const sp = this.ctx.layout.spawn.position;
		const z = sp[2] + 14 - t * .9 % 40;
		cam.position.set(sp[0] - 1.2 + Math.sin(t * .13) * 1.2, 3.2 + Math.sin(t * .21) * .4, z);
		this._v.set(.6 + Math.sin(t * .07) * 3, 7.5, z - 80);
		cam.lookAt(this._v);
		cam.rotateZ(Math.sin(t * .17) * .012);
		if (Math.abs(cam.fov - 50) > .01) {
			cam.fov = 50;
			cam.updateProjectionMatrix();
		}
	},
	update(dt, t, ctx) {
		if (ctx.isShot || !this.ctrl) return;
		const cam = ctx.camera;
		const input = ctx.input;
		const ctrl = this.ctrl;
		const veh = ctx.api.vehicles;
		if (this.state === "title") {
			this.titleCamera(dt, cam);
			this.hud.update(dt, this.hudState(ctx));
			return;
		}
		const playing = this.state === "playing" || this.state === "starting";
		if (this.state === "playing") this.playTime += dt;
		if (playing && this.api.mode === "foot") ctrl.look(input.mouse.dx, input.mouse.dy);
		if (this.state === "playing") {
			if (input.justPressed("KeyV") && this.api.mode === "foot") ctrl.toggleView();
			if (input.justPressed("KeyH")) this.settings.set("hud", !this.settings.get("hud"));
		}
		let events = [];
		if (this.api.mode === "foot") {
			const inp = playing && this.state === "playing" ? this.readInput(ctx) : {
				fwd: 0,
				right: 0,
				sprint: false,
				crouchHeld: false,
				jump: false
			};
			const n = Math.max(1, Math.min(6, Math.ceil(dt * 60 - .25)));
			for (let s = 0; s < n; s++) events = events.concat(ctrl.step(dt / n, {
				...inp,
				jump: inp.jump && s === 0
			}));
			this.object.position.copy(ctrl.feet);
			ctrl.updateCamera(dt, cam, t);
			const av = this.avatar;
			av.object.visible = ctrl.viewK > .35 && ctrl.armLen > .85;
			if (av.object.visible) {
				if (ctrl.speed > .3) this.avYaw = damp(this.avYaw ?? ctrl.yaw, this.angleNear(Math.atan2(-ctrl.vel.x, -ctrl.vel.z), this.avYaw ?? ctrl.yaw), 10, dt);
				else this.avYaw = this.avYaw ?? ctrl.yaw;
				av.object.rotation.y = this.avYaw;
				av.object.position.y = ctrl.camY - ctrl.feet.y;
				av.update(dt, {
					speed: ctrl.speed,
					grounded: ctrl.grounded,
					crouch: ctrl.crouch,
					sprint: ctrl.sprinting
				});
			}
			for (const e of events) {
				ctx.events.dispatchEvent(new CustomEvent(`player-${e.type}`, { detail: e }));
				if (e.type === "land" && e.impact > 13) this.hurt((e.impact - 13) * 7);
			}
		} else {
			const car = veh?.activeCar || this.car;
			const p = carPosition(car);
			if (p) {
				const sp = dt > 0 ? this._w.subVectors(p, this.carPrev).length() / dt : 0;
				this.carSpeed = damp(this.carSpeed, Math.min(typeof car.speed === "number" ? Math.abs(car.speed) : sp, 120), 8, dt);
				this.carPrev.copy(p);
				this.object.position.copy(p);
				ctrl.feet.copy(p);
			}
			if (typeof veh?.updateChaseCamera === "function") veh.updateChaseCamera(cam, dt);
			else if (car) this.fallbackChase(dt, cam, car);
			if (Math.abs(cam.fov - ctrl.fov) > .01 && typeof veh?.updateChaseCamera !== "function") {
				cam.fov = ctrl.fov;
				cam.updateProjectionMatrix();
			}
		}
		if (this.blend > 0 && this.blend < 1) {
			this.blend = Math.min(1, this.blend + dt / 1.6);
			const k = ease(this.blend);
			cam.position.lerpVectors(this.titleCam.pos, cam.position, k);
			cam.quaternion.slerpQuaternions(this.titleCam.quat, cam.quaternion, k);
		}
		this.prompt = null;
		if (this.state === "playing") {
			const gp = this.gigs.update(dt, t, ctrl.feet, this.api.mode);
			if (this.api.mode === "car") {
				if (input.justPressed("KeyF")) this.exitCar();
			} else if (gp) {
				this.prompt = {
					key: gp.key,
					text: gp.text,
					sub: "SERVICE ACCESS"
				};
				if (input.justPressed("KeyF")) this.fade(() => {
					ctrl.placeAt(gp.target[0] - 2, gp.target[1] + 3, gp.target[2] + 2);
				});
			} else if (veh?.nearestCar) {
				let car = null;
				try {
					car = veh.nearestCar(ctrl.feet);
				} catch {
					car = null;
				}
				const p = carPosition(car);
				const dist = car && p ? p.distanceTo(ctrl.feet) : 99;
				const fwd = cam.getWorldDirection(this._v);
				const facing = p ? ((p.x - ctrl.feet.x) * fwd.x + (p.z - ctrl.feet.z) * fwd.z) / Math.max(.01, Math.hypot(p.x - ctrl.feet.x, p.z - ctrl.feet.z) * Math.hypot(fwd.x, fwd.z)) : -1;
				if (car && p && Math.abs(p.y - ctrl.feet.y) < 2.5 && (dist < 2.6 || dist < 5 && facing > .55)) {
					const name = (car.name || car.model || "").toString().toUpperCase();
					this.prompt = {
						key: "F",
						text: "ENTER VEHICLE",
						sub: name || "VEHICLE"
					};
					if (input.justPressed("KeyF")) this.enterCar(car);
				}
			}
		} else if (this.state === "starting") this.gigs.update(dt, t, ctrl.feet, this.api.mode);
		const fp = this.object.position;
		const z = this.zones.at(fp.x, fp.y, fp.z);
		if (this.state === "playing") {
			if (z !== this.zoneCand) {
				this.zoneCand = z;
				this.zoneT = 0;
			}
			this.zoneT += dt;
			if (this.zoneT > .7 && this.zone !== z) {
				this.zone = z;
				this.hud.showDistrict(z);
			}
		}
		this.hurtT += dt;
		if (this.hurtT > 4 && this.hp < 100) this.hp = Math.min(100, this.hp + dt * 6);
		this.dmg.style.opacity = String(Math.max(0, 1 - this.hurtT * 1.5) * .9 + (this.hp < 35 ? .35 + Math.sin(t * 5) * .1 : 0));
		this.api.view = ctrl.view;
		this.hud.update(dt, this.hudState(ctx));
	},
	hurt(amount) {
		this.hp = Math.max(5, this.hp - amount);
		this.hurtT = 0;
		this.hud.sweep();
	},
	angleNear(a, ref) {
		while (a - ref > Math.PI) a -= Math.PI * 2;
		while (a - ref < -Math.PI) a += Math.PI * 2;
		return a;
	},
	fallbackChase(dt, cam, car) {
		const obj = carObject(car);
		if (!obj) return;
		const q = obj.getWorldQuaternion(new Quaternion());
		const p = obj.getWorldPosition(new Vector3());
		const want = new Vector3(0, 2.4, 6.5).applyQuaternion(q).add(p);
		cam.position.lerp(want, 1 - Math.exp(-6 * dt));
		cam.lookAt(p.x, p.y + 1.2, p.z);
	},
	hudState(ctx) {
		const ctrl = this.ctrl, cam = ctx.camera;
		const g = this.gigs;
		const active = g.state === "active" && this.state !== "title";
		let wp = null, target = null, dist = 0;
		if (active) {
			target = g.worldPos(this._w.clone());
			dist = target.distanceTo(this.object.position);
			const v = target.clone().setY(target.y + 2.5).project(cam);
			const W = innerWidth, H = innerHeight;
			let x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H;
			const behind = v.z > 1;
			let dx = x - W / 2, dy = y - H / 2;
			if (behind) {
				dx = -dx;
				dy = -dy;
				if (Math.abs(dy) < 1 && Math.abs(dx) < 1) dy = 1;
				dy = Math.abs(dy) + H;
			}
			const rx = W * .4, ry = H * .36;
			const e = Math.hypot(dx / rx, dy / ry);
			const edge = behind || e > 1;
			if (edge) {
				dx /= e;
				dy /= e;
			}
			x = W / 2 + dx;
			y = H / 2 + dy;
			wp = {
				x,
				y,
				edge,
				visible: !(dist < 6)
			};
		}
		const car = ctx.api.vehicles?.activeCar || this.car;
		return {
			pos: this.object.position,
			yaw: this.api.mode === "car" ? this.cameraYaw(cam) : ctrl.yaw,
			mode: this.api.mode,
			view: ctrl.view,
			speed: ctrl.speed,
			sprinting: ctrl.sprinting && ctrl.speed > 4.5,
			crouch: ctrl.crouch,
			zone: this.zone || this.zones.at(this.object.position.x, this.object.position.y, this.object.position.z),
			target,
			targetDist: dist,
			gig: active ? g.current : null,
			wp,
			prompt: this.prompt,
			rain: ctx.weather?.rain,
			hp: this.hp,
			ram: this.ram,
			carSpeed: this.carSpeed,
			carName: car ? (car.name || car.model || "VEHICLE").toString().toUpperCase() : "",
			carReverse: !!car?.reverse
		};
	},
	cameraYaw(cam) {
		const d = cam.getWorldDirection(this._v);
		return Math.atan2(-d.x, -d.z);
	}
};
//#endregion
export { player_default as default };
