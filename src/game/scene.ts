import * as THREE from "three";

const WHITE = 0xf4f7f5;

function line(points: Array<[number, number]>, color = WHITE, opacity = 0.9) {
  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map(([x, z]) => new THREE.Vector3(x, 0.045, z)),
  );
  return new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}

function circle(x: number, z: number, radius: number, segments = 72) {
  const points: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    points.push([x + Math.cos(angle) * radius, z + Math.sin(angle) * radius]);
  }
  return line(points);
}

function cylinderBetween(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 10), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  return mesh;
}

function createGoal(z: number, direction: number) {
  const group = new THREE.Group();
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.18 });
  const left = -7.32;
  const right = 7.32;
  const height = 2.44;
  const back = z + direction * 2.2;

  group.add(cylinderBetween(new THREE.Vector3(left, 0, z), new THREE.Vector3(left, height, z), 0.075, postMaterial));
  group.add(cylinderBetween(new THREE.Vector3(right, 0, z), new THREE.Vector3(right, height, z), 0.075, postMaterial));
  group.add(cylinderBetween(new THREE.Vector3(left, height, z), new THREE.Vector3(right, height, z), 0.075, postMaterial));

  const netMaterial = new THREE.LineBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.32 });
  const netPoints: THREE.Vector3[] = [];
  for (let x = left; x <= right + 0.01; x += 1.1) {
    netPoints.push(new THREE.Vector3(x, 0, back), new THREE.Vector3(x, height, back));
    netPoints.push(new THREE.Vector3(x, height, back), new THREE.Vector3(x, height, z));
  }
  for (let y = 0; y <= height + 0.01; y += 0.45) {
    netPoints.push(new THREE.Vector3(left, y, back), new THREE.Vector3(right, y, back));
  }
  for (let x = left; x <= right + 0.01; x += 1.1) {
    netPoints.push(new THREE.Vector3(x, 0, back), new THREE.Vector3(x, height, back));
  }
  for (let depth = 0; depth <= 1; depth += 0.25) {
    const zz = THREE.MathUtils.lerp(z, back, depth);
    netPoints.push(new THREE.Vector3(left, height * depth, zz), new THREE.Vector3(right, height * depth, zz));
  }
  const sideDepths = [0, 0.25, 0.5, 0.75, 1];
  for (const d of sideDepths) {
    const zz = THREE.MathUtils.lerp(z, back, d);
    const yy = THREE.MathUtils.lerp(height, height, d);
    netPoints.push(new THREE.Vector3(left, 0, zz), new THREE.Vector3(left, yy, zz));
    netPoints.push(new THREE.Vector3(right, 0, zz), new THREE.Vector3(right, yy, zz));
  }
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(netPoints), netMaterial);
  group.add(net);
  return group;
}

function createBoard(text: string, width: number, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 42px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 50);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, 1.15), material);
}

export function createStadium(scene: THREE.Scene) {
  const world = new THREE.Group();
  const grassA = new THREE.MeshStandardMaterial({ color: 0x17633c, roughness: 0.94 });
  const grassB = new THREE.MeshStandardMaterial({ color: 0x196c41, roughness: 0.94 });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(68, 105), grassA);
  base.rotation.x = -Math.PI / 2;
  base.receiveShadow = true;
  world.add(base);

  const stripeDepth = 105 / 14;
  for (let i = 0; i < 14; i++) {
    if (i % 2 === 0) continue;
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(68, stripeDepth), grassB);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.008, -52.5 + stripeDepth * (i + 0.5));
    stripe.receiveShadow = true;
    world.add(stripe);
  }

  const outer = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 145),
    new THREE.MeshStandardMaterial({ color: 0x0c2d24, roughness: 1 }),
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.035;
  outer.receiveShadow = true;
  world.add(outer);

  const markings = new THREE.Group();
  markings.add(line([[-34, -52.5], [34, -52.5], [34, 52.5], [-34, 52.5], [-34, -52.5]]));
  markings.add(line([[-34, 0], [34, 0]]));
  markings.add(circle(0, 0, 9.15));
  const spotMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const [x, z] of [[0, 0], [0, -41.5], [0, 41.5]] as Array<[number, number]>) {
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), spotMaterial);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(x, 0.05, z);
    markings.add(spot);
  }
  for (const direction of [-1, 1]) {
    const goalLine = direction * 52.5;
    const penaltyLine = direction * 36;
    const sixLine = direction * 47;
    markings.add(line([[-20.16, goalLine], [-20.16, penaltyLine], [20.16, penaltyLine], [20.16, goalLine]]));
    markings.add(line([[-9.16, goalLine], [-9.16, sixLine], [9.16, sixLine], [9.16, goalLine]]));
  }
  world.add(markings);
  world.add(createGoal(-52.5, -1));
  world.add(createGoal(52.5, 1));

  const standMaterial = new THREE.MeshStandardMaterial({ color: 0x111c2c, roughness: 0.88 });
  const standMaterial2 = new THREE.MeshStandardMaterial({ color: 0x16243a, roughness: 0.9 });
  const stands = [
    { p: [-48, 5, 0], s: [12, 10, 126], m: standMaterial },
    { p: [48, 5, 0], s: [12, 10, 126], m: standMaterial },
    { p: [0, 5, -67], s: [104, 10, 12], m: standMaterial2 },
    { p: [0, 5, 67], s: [104, 10, 12], m: standMaterial2 },
  ];
  for (const stand of stands) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...(stand.s as [number, number, number])), stand.m);
    mesh.position.set(...(stand.p as [number, number, number]));
    mesh.receiveShadow = true;
    world.add(mesh);
  }

  const crowdPositions: number[] = [];
  const crowdColors: number[] = [];
  const palette = [new THREE.Color(0x38bdf8), new THREE.Color(0xef4444), new THREE.Color(0xf8fafc), new THREE.Color(0xf59e0b), new THREE.Color(0x64748b)];
  for (let i = 0; i < 1800; i++) {
    const side = i % 4;
    let x: number;
    let z: number;
    if (side < 2) {
      x = (side === 0 ? -1 : 1) * (42.5 + Math.random() * 8);
      z = (Math.random() - 0.5) * 122;
    } else {
      x = (Math.random() - 0.5) * 100;
      z = (side === 2 ? -1 : 1) * (61.5 + Math.random() * 8);
    }
    crowdPositions.push(x, 2.5 + Math.random() * 8.5, z);
    const color = palette[Math.floor(Math.random() * palette.length)];
    crowdColors.push(color.r, color.g, color.b);
  }
  const crowdGeometry = new THREE.BufferGeometry();
  crowdGeometry.setAttribute("position", new THREE.Float32BufferAttribute(crowdPositions, 3));
  crowdGeometry.setAttribute("color", new THREE.Float32BufferAttribute(crowdColors, 3));
  const crowd = new THREE.Points(crowdGeometry, new THREE.PointsMaterial({ size: 0.34, vertexColors: true, transparent: true, opacity: 0.82 }));
  world.add(crowd);

  const boardColors = ["#0e7490", "#be123c", "#1d4ed8", "#15803d"];
  const boardTexts = ["PITCH PRO", "FOOTBALL WITHOUT LIMITS", "MATCHDAY", "PITCH PRO"];
  for (let i = 0; i < 10; i++) {
    const board = createBoard(boardTexts[i % 4], 9.8, boardColors[i % 4]);
    board.position.set(-45 + i * 10, 0.75, -58.2);
    world.add(board);
    const board2 = createBoard(boardTexts[(i + 2) % 4], 9.8, boardColors[(i + 1) % 4]);
    board2.position.set(-45 + i * 10, 0.75, 58.2);
    board2.rotation.y = Math.PI;
    world.add(board2);
  }

  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 });
  const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  for (const x of [-42, 42]) {
    for (const z of [-56, 56]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 20, 8), poleMaterial);
      pole.position.set(x, 10, z);
      world.add(pole);
      const lamps = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.6, 0.25), lampMaterial);
      lamps.position.set(x, 20, z);
      world.add(lamps);
    }
  }

  scene.add(world);
}

export interface PlayerModel {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  ring: THREE.Mesh;
  indicator: THREE.Mesh;
}

export function createPlayerModel(primary: string, secondary: string, goalkeeper = false) {
  const group = new THREE.Group();
  const jersey = new THREE.MeshStandardMaterial({ color: goalkeeper ? "#facc15" : primary, roughness: 0.76 });
  const trim = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.8 });
  const shorts = new THREE.MeshStandardMaterial({ color: goalkeeper ? "#172554" : secondary, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc98d68, roughness: 0.9 });
  const socks = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.9 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.82, 8), jersey);
  torso.position.y = 1.35;
  torso.castShadow = true;
  group.add(torso);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.03), trim);
  stripe.position.set(0, 1.35, 0.355);
  group.add(stripe);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), skin);
  head.position.y = 2.02;
  head.castShadow = true;
  group.add(head);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({ color: 0x201713, roughness: 1 }),
  );
  hair.position.y = 2.055;
  group.add(hair);

  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.91, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.68, 7), shorts);
    leg.position.y = -0.32;
    leg.castShadow = true;
    pivot.add(leg);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.34, 7), socks);
    sock.position.y = -0.76;
    pivot.add(sock);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.32), boot);
    shoe.position.set(0, -0.94, 0.07);
    pivot.add(shoe);
    group.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);

  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.65, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.66, 7), skin);
    arm.position.y = -0.28;
    arm.castShadow = true;
    pivot.add(arm);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.25, 7), jersey);
    sleeve.position.y = -0.07;
    pivot.add(sleeve);
    group.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.43);
  const rightArm = makeArm(0.43);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.72, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.035;
  ring.visible = false;
  group.add(ring);

  const indicator = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.36, 4),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
  );
  indicator.position.y = 2.75;
  indicator.rotation.x = Math.PI;
  indicator.visible = false;
  group.add(indicator);

  return { group, leftLeg, rightLeg, leftArm, rightArm, ring, indicator };
}

export function createBallModel() {
  const group = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.22, 2),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.56 }),
  );
  ball.castShadow = true;
  group.add(ball);
  const patches = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.224, 1),
    new THREE.MeshBasicMaterial({ color: 0x172033, wireframe: true, transparent: true, opacity: 0.72 }),
  );
  group.add(patches);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.35, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.19;
  group.add(shadow);
  return group;
}
