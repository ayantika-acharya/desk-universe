import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createWoodTexture,
  createDeskMatTexture,
  createBookSpineTexture,
  createNoteTexture,
  createCeramicTexture,
  createLaptopScreenTexture,
  createPhoneScreenTexture
} from './textures.js';

/**
 * Helper to recursively mark a group and its meshes with an interactive id
 * and enable shadows.
 */
function tagInteractive(group, id, label) {
  group.userData.interactiveId = id;
  group.userData.label = label;
  group.userData.baseY = group.position.y;
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData.interactiveId = id;
      child.userData.label = label;
    }
  });
}

function createHoverGlowMaterial(colorHex) {
  return new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
}

function buildDesk(woodTexture) {
  const desk = new THREE.Group();
  desk.name = 'desk';

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughness: 0.72,
    metalness: 0.04
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x7b512e,
    roughness: 0.78,
    metalness: 0.04
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a657,
    roughness: 0.34,
    metalness: 0.78
  });

  // Tabletop top surface rests at y = 0
  const topThickness = 0.22;
  const top = new THREE.Mesh(
    new RoundedBoxGeometry(6.8, topThickness, 3.6, 4, 0.06),
    woodMat
  );
  top.position.set(0, -topThickness / 2, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  desk.add(top);

  // Under-desk apron & drawer front
  const apron = new THREE.Mesh(
    new RoundedBoxGeometry(6.0, 0.32, 3.0, 3, 0.03),
    darkWoodMat
  );
  apron.position.set(0, -topThickness - 0.14, 0);
  apron.castShadow = true;
  apron.receiveShadow = true;
  desk.add(apron);

  const drawerFront = new THREE.Mesh(
    new RoundedBoxGeometry(2.2, 0.22, 0.08, 3, 0.025),
    woodMat
  );
  drawerFront.position.set(0, -topThickness - 0.14, 1.52);
  desk.add(drawerFront);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 12), brassMat);
  knob.position.set(0, -topThickness - 0.14, 1.6);
  desk.add(knob);

  // Four tapered angled legs
  const legGeo = new THREE.CylinderGeometry(0.11, 0.075, 2.4, 16);
  const legOffsets = [
    [-2.75, -1.25],
    [2.75, -1.25],
    [-2.75, 1.25],
    [2.75, 1.25]
  ];
  legOffsets.forEach(([x, z]) => {
    const leg = new THREE.Mesh(legGeo, darkWoodMat);
    leg.position.set(x, -topThickness - 1.2, z);
    leg.rotation.z = x < 0 ? -0.06 : 0.06;
    leg.rotation.x = z < 0 ? 0.05 : -0.05;
    leg.castShadow = true;
    leg.receiveShadow = true;
    desk.add(leg);
  });

  // Woven desk mat under the laptop
  const matTex = createDeskMatTexture();
  const deskMat = new THREE.Mesh(
    new RoundedBoxGeometry(3.2, 0.024, 1.9, 3, 0.012),
    new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.94,
      metalness: 0.0
    })
  );
  deskMat.position.set(0.05, 0.012, 0.18);
  deskMat.receiveShadow = true;
  desk.add(deskMat);

  return desk;
}

function buildLaptop(screenController) {
  const laptop = new THREE.Group();
  laptop.name = 'laptop';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xd9d4cb,
    roughness: 0.36,
    metalness: 0.62
  });
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.65,
    metalness: 0.12
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.48,
    metalness: 0.25
  });

  // Base chassis sitting flush on desk mat
  const baseHeight = 0.085;
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(2.05, baseHeight, 1.38, 4, 0.032),
    bodyMat
  );
  base.position.set(0, baseHeight / 2, 0);
  laptop.add(base);

  // Keyboard recess
  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(1.76, 0.015, 0.68, 2, 0.008),
    new THREE.MeshStandardMaterial({ color: 0xb7b0a6, roughness: 0.52, metalness: 0.4 })
  );
  tray.position.set(0, baseHeight + 0.003, -0.14);
  laptop.add(tray);

  // Instanced keycaps (exact count matches matrices written)
  const cols = 12;
  const rows = 4;
  const totalKeys = cols * rows;
  const keyGeo = new RoundedBoxGeometry(0.112, 0.022, 0.112, 2, 0.008);
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, totalKeys);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      dummy.position.set(
        -0.75 + c * 0.136,
        baseHeight + 0.018,
        -0.36 + r * 0.145
      );
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      keys.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  laptop.add(keys);

  // Trackpad
  const trackpad = new THREE.Mesh(
    new RoundedBoxGeometry(0.58, 0.012, 0.36, 2, 0.006),
    new THREE.MeshStandardMaterial({ color: 0xc5bfb6, roughness: 0.42, metalness: 0.45 })
  );
  trackpad.position.set(0, baseHeight + 0.004, 0.42);
  laptop.add(trackpad);

  // Hinge cylinder
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 1.56, 16),
    bezelMat
  );
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, baseHeight + 0.02, -0.66);
  laptop.add(hinge);

  // Lid pivot at hinge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, baseHeight + 0.02, -0.66);
  lidPivot.rotation.x = -0.24; // cozy open angle facing viewer

  const lid = new THREE.Mesh(
    new RoundedBoxGeometry(2.05, 1.32, 0.068, 4, 0.028),
    bodyMat
  );
  lid.position.set(0, 0.66, 0);
  lidPivot.add(lid);

  const bezel = new THREE.Mesh(
    new RoundedBoxGeometry(1.94, 1.2, 0.018, 2, 0.012),
    bezelMat
  );
  bezel.position.set(0, 0.66, 0.032);
  lidPivot.add(bezel);

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenController.texture,
    emissive: new THREE.Color(0xfff4df),
    emissiveMap: screenController.texture,
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.05
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 1.1), screenMat);
  screen.position.set(0, 0.66, 0.044);
  lidPivot.add(screen);

  laptop.add(lidPivot);

  // Subtle hover glow ring beneath the laptop
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.38, 1.72),
    createHoverGlowMaterial(0xf0b25a)
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.008, 0);
  laptop.add(glow);

  laptop.position.set(0.05, 0.024, 0.16);
  laptop.rotation.y = 0.04;
  tagInteractive(laptop, 'laptop', 'Projects');

  return { group: laptop, glowMat: glow.material, screenMat };
}

function buildBook(width, height, depth, coverColor, spineLabel) {
  const book = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({
    color: coverColor,
    roughness: 0.68,
    metalness: 0.05
  });
  const pageMat = new THREE.MeshStandardMaterial({
    color: 0xf4ecdc,
    roughness: 0.9,
    metalness: 0.0
  });

  // Top & bottom covers
  const bottomCover = new THREE.Mesh(
    new RoundedBoxGeometry(width, 0.032, depth, 2, 0.01),
    coverMat
  );
  bottomCover.position.y = 0.016;
  book.add(bottomCover);

  const topCover = new THREE.Mesh(
    new RoundedBoxGeometry(width, 0.032, depth, 2, 0.01),
    coverMat
  );
  topCover.position.y = height - 0.016;
  book.add(topCover);

  // Recessed cream page block
  const pages = new THREE.Mesh(
    new RoundedBoxGeometry(width - 0.06, height - 0.056, depth - 0.08, 2, 0.012),
    pageMat
  );
  pages.position.set(0.01, height / 2, -0.02);
  book.add(pages);

  // Spine facing forward (+Z)
  const spineTex = createBookSpineTexture(spineLabel, coverColor);
  const spineMat = new THREE.MeshStandardMaterial({
    map: spineTex,
    roughness: 0.64,
    metalness: 0.04
  });
  const spine = new THREE.Mesh(
    new RoundedBoxGeometry(width, height, 0.05, 3, 0.016),
    spineMat
  );
  spine.position.set(0, height / 2, depth / 2 - 0.02);
  book.add(spine);

  return book;
}

function buildBooksStack() {
  const stack = new THREE.Group();
  stack.name = 'books';

  const b1 = buildBook(1.36, 0.24, 0.96, '#3d5a80', 'LANGUAGES');
  b1.rotation.y = 0.14;
  stack.add(b1);

  const b2 = buildBook(1.24, 0.21, 0.88, '#c26d51', 'TOOLS & UI');
  b2.position.set(0.03, 0.24, -0.02);
  b2.rotation.y = -0.18;
  stack.add(b2);

  const b3 = buildBook(1.12, 0.19, 0.8, '#5f7d65', 'LEARNING');
  b3.position.set(-0.02, 0.45, 0.02);
  b3.rotation.y = 0.06;
  stack.add(b3);

  // Tiny fabric bookmark ribbon peeking out
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.015, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xe6a853, roughness: 0.8 })
  );
  ribbon.position.set(0.18, 0.56, 0.44);
  ribbon.rotation.x = 0.25;
  stack.add(ribbon);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 32),
    createHoverGlowMaterial(0x7ca2c9)
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.01, 0);
  stack.add(glow);

  stack.position.set(-2.02, 0, 0.45);
  stack.rotation.y = 0.34;
  tagInteractive(stack, 'books', 'Skills');

  return { group: stack, glowMat: glow.material };
}

function buildPhone(screenController) {
  const phoneGroup = new THREE.Group();
  phoneGroup.name = 'phone';

  const woodStandMat = new THREE.MeshStandardMaterial({
    color: 0x8f6239,
    roughness: 0.72,
    metalness: 0.05
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x262e3d,
    roughness: 0.32,
    metalness: 0.68
  });

  // Cozy wooden phone dock stand
  const standBase = new THREE.Mesh(
    new RoundedBoxGeometry(0.68, 0.09, 0.54, 3, 0.025),
    woodStandMat
  );
  standBase.position.set(0, 0.045, 0);
  phoneGroup.add(standBase);

  const standBack = new THREE.Mesh(
    new RoundedBoxGeometry(0.54, 0.42, 0.06, 3, 0.02),
    woodStandMat
  );
  standBack.position.set(0, 0.24, -0.14);
  standBack.rotation.x = -0.32;
  phoneGroup.add(standBack);

  // Angled smartphone body
  const phoneBody = new THREE.Group();
  phoneBody.position.set(0, 0.49, -0.02);
  phoneBody.rotation.x = -0.32;

  const slab = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.88, 0.052, 4, 0.024),
    chassisMat
  );
  phoneBody.add(slab);

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenController.texture,
    emissive: new THREE.Color(0xfff3de),
    emissiveMap: screenController.texture,
    emissiveIntensity: 0.34,
    roughness: 0.2,
    metalness: 0.05
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.82), screenMat);
  screen.position.z = 0.028;
  phoneBody.add(screen);

  phoneGroup.add(phoneBody);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 32),
    createHoverGlowMaterial(0xf0b25a)
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.01, 0);
  phoneGroup.add(glow);

  phoneGroup.position.set(2.08, 0, 0.56);
  phoneGroup.rotation.y = -0.46;
  tagInteractive(phoneGroup, 'phone', 'Contact');

  return { group: phoneGroup, glowMat: glow.material, screenMat };
}

function buildLamp() {
  const lamp = new THREE.Group();
  lamp.name = 'lamp';

  const creamMetal = new THREE.MeshStandardMaterial({
    color: 0xdfd3be,
    roughness: 0.42,
    metalness: 0.32
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a756,
    roughness: 0.32,
    metalness: 0.76
  });
  const darkBaseMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d66,
    roughness: 0.45,
    metalness: 0.42
  });

  // Weighted base
  const basePoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.46, 0),
    new THREE.Vector2(0.44, 0.08),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.12, 0.16),
    new THREE.Vector2(0.01, 0.16)
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(basePoints, 28), darkBaseMat);
  lamp.add(base);

  // Power toggle button on base
  const switchBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16),
    brassMat
  );
  switchBtn.position.set(0.24, 0.12, 0.14);
  lamp.add(switchBtn);

  // Articulated arm
  const lowerArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.036, 1.05, 14),
    creamMetal
  );
  lowerArm.position.set(-0.12, 0.62, -0.06);
  lowerArm.rotation.z = 0.24;
  lowerArm.rotation.x = -0.1;
  lamp.add(lowerArm);

  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), brassMat);
  joint.position.set(-0.24, 1.12, -0.11);
  lamp.add(joint);

  const upperArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 0.96, 14),
    creamMetal
  );
  upperArm.position.set(0.12, 1.44, 0.02);
  upperArm.rotation.z = -0.84;
  upperArm.rotation.x = 0.24;
  lamp.add(upperArm);

  // Shade pivot oriented toward center of the desk
  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(0.48, 1.72, 0.14);
  shadeGroup.rotation.z = -0.62;
  shadeGroup.rotation.x = 0.16;

  const shadeProfile = [
    new THREE.Vector2(0.02, 0.36),
    new THREE.Vector2(0.14, 0.35),
    new THREE.Vector2(0.2, 0.18),
    new THREE.Vector2(0.38, -0.06),
    new THREE.Vector2(0.42, -0.12),
    new THREE.Vector2(0.39, -0.12),
    new THREE.Vector2(0.17, 0.16),
    new THREE.Vector2(0.02, 0.31)
  ];
  const shade = new THREE.Mesh(
    new THREE.LatheGeometry(shadeProfile, 28),
    darkBaseMat
  );
  shadeGroup.add(shade);

  // Brass cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, 0.12, 18),
    brassMat
  );
  cap.position.set(0, 0.38, 0);
  shadeGroup.add(cap);

  // Warm bulb
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5de,
    emissive: new THREE.Color(0xffc870),
    emissiveIntensity: 0.45,
    roughness: 0.2
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), bulbMat);
  bulb.position.set(0, 0.04, 0);
  shadeGroup.add(bulb);

  // Cozy light cone halo visible mainly at night
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffd289,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 2.1, 28, 1, true),
    coneMat
  );
  cone.position.set(0, -1.04, 0);
  shadeGroup.add(cone);

  lamp.add(shadeGroup);

  // Focused spot light pool over the desk
  const spotLight = new THREE.SpotLight(0xffcf87, 0.8, 10, Math.PI / 3.1, 0.65, 1.3);
  spotLight.position.set(0.55, 1.72, 0.18);
  spotLight.castShadow = true;
  spotLight.shadow.mapSize.set(1024, 1024);
  spotLight.shadow.bias = -0.0005;
  spotLight.shadow.normalBias = 0.02;

  const target = new THREE.Object3D();
  target.position.set(1.65, 0, 0.35);
  lamp.add(target);
  spotLight.target = target;
  lamp.add(spotLight);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 32),
    createHoverGlowMaterial(0xf5bd69)
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, 0.01, 0);
  lamp.add(glow);

  lamp.position.set(-2.35, 0, -0.92);
  lamp.rotation.y = 0.36;
  tagInteractive(lamp, 'lamp', 'Day / Night');

  return { group: lamp, glowMat: glow.material, bulbMat, coneMat, spotLight };
}

function buildPlant() {
  const plant = new THREE.Group();
  plant.name = 'plant';

  const potMat = new THREE.MeshStandardMaterial({
    color: 0xc27051,
    roughness: 0.82,
    metalness: 0.02
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x453123,
    roughness: 0.96
  });

  // Terracotta pot with rim via LatheGeometry
  const potProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.26, 0),
    new THREE.Vector2(0.35, 0.48),
    new THREE.Vector2(0.39, 0.5),
    new THREE.Vector2(0.39, 0.59),
    new THREE.Vector2(0.32, 0.59),
    new THREE.Vector2(0.29, 0.5)
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 24), potMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  plant.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.28, 0.08, 18), soilMat);
  soil.position.y = 0.49;
  plant.add(soil);

  // Sculpted organic leaves using ExtrudeGeometry
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.14, 0.22, 0.0, 0.52);
  leafShape.quadraticCurveTo(-0.14, 0.22, 0, 0);

  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2
  });

  const greens = [0x587a59, 0x678e67, 0x4b6b4d];
  const leaves = [];
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2 + 0.2;
    const leaf = new THREE.Mesh(
      leafGeo,
      new THREE.MeshStandardMaterial({
        color: greens[i % greens.length],
        roughness: 0.72,
        metalness: 0.02
      })
    );
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.5, 0);
    pivot.rotation.y = angle;
    leaf.rotation.x = 0.34 + (i % 3) * 0.18;
    const scale = 0.78 + (i % 2) * 0.28;
    leaf.scale.setScalar(scale);
    leaf.castShadow = true;
    pivot.add(leaf);
    plant.add(pivot);
    leaves.push(pivot);
  }

  plant.position.set(2.38, 0, -0.82);
  return { group: plant, leaves };
}

function buildMug() {
  const mugGroup = new THREE.Group();
  mugGroup.name = 'mug';

  // Cork coaster
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.032, 24),
    new THREE.MeshStandardMaterial({ color: 0xa47a52, roughness: 0.92 })
  );
  coaster.position.y = 0.016;
  coaster.castShadow = true;
  coaster.receiveShadow = true;
  mugGroup.add(coaster);

  // Speckled ceramic mug body
  const ceramicTex = createCeramicTexture();
  const mugMat = new THREE.MeshStandardMaterial({
    map: ceramicTex,
    roughness: 0.32,
    metalness: 0.04
  });

  const mugProfile = [
    new THREE.Vector2(0.01, 0.032),
    new THREE.Vector2(0.21, 0.032),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.25, 0.44),
    new THREE.Vector2(0.23, 0.46),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.2, 0.08),
    new THREE.Vector2(0.01, 0.08)
  ];
  const mugBody = new THREE.Mesh(new THREE.LatheGeometry(mugProfile, 28), mugMat);
  mugBody.castShadow = true;
  mugBody.receiveShadow = true;
  mugGroup.add(mugBody);

  // Curved handle via TubeGeometry
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.23, 0.38, 0),
    new THREE.Vector3(0.37, 0.34, 0),
    new THREE.Vector3(0.37, 0.16, 0),
    new THREE.Vector3(0.23, 0.13, 0)
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 18, 0.034, 10, false),
    mugMat
  );
  handle.castShadow = true;
  mugGroup.add(handle);

  // Coffee surface
  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.205, 24),
    new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.16, metalness: 0.05 })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.39;
  mugGroup.add(coffee);

  // Subtle steam puffs animated gently in render loop
  const steamGroup = new THREE.Group();
  const steamGeo = new THREE.SphereGeometry(0.06, 12, 10);
  const steamPuffs = [];
  for (let i = 0; i < 3; i += 1) {
    const puff = new THREE.Mesh(
      steamGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    puff.position.set((i - 1) * 0.05, 0.52 + i * 0.14, 0);
    steamGroup.add(puff);
    steamPuffs.push({ mesh: puff, phase: i * 2.1 });
  }
  mugGroup.add(steamGroup);

  mugGroup.position.set(1.48, 0, -0.78);
  mugGroup.rotation.y = -0.65;
  return { group: mugGroup, steamPuffs };
}

function buildMemoPad() {
  const memo = new THREE.Group();
  memo.name = 'memo';

  const pad = new THREE.Mesh(
    new RoundedBoxGeometry(0.76, 0.045, 0.94, 2, 0.01),
    new THREE.MeshStandardMaterial({ map: createNoteTexture(), roughness: 0.9 })
  );
  pad.position.y = 0.0225;
  pad.castShadow = true;
  pad.receiveShadow = true;
  memo.add(pad);

  // Hexagonal pencil resting beside pad
  const pencil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6),
    new THREE.MeshStandardMaterial({ color: 0xe6ad52, roughness: 0.58 })
  );
  pencil.rotation.z = Math.PI / 2;
  pencil.rotation.y = 0.35;
  pencil.position.set(0.04, 0.068, 0.28);
  pencil.castShadow = true;
  memo.add(pencil);

  memo.position.set(-1.35, 0, -0.98);
  memo.rotation.y = 0.22;
  return memo;
}

export function buildDeskWorld() {
  const root = new THREE.Group();
  const woodTexture = createWoodTexture();

  const laptopScreen = createLaptopScreenTexture();
  const phoneScreen = createPhoneScreenTexture();

  const desk = buildDesk(woodTexture);
  const laptop = buildLaptop(laptopScreen);
  const books = buildBooksStack();
  const phone = buildPhone(phoneScreen);
  const lamp = buildLamp();
  const plant = buildPlant();
  const mug = buildMug();
  const memo = buildMemoPad();

  root.add(desk, laptop.group, books.group, phone.group, lamp.group, plant.group, mug.group, memo);

  // Soft floor plane beneath the desk to ground shadows
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 48),
    new THREE.ShadowMaterial({ opacity: 0.14 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.6;
  floor.receiveShadow = true;
  root.add(floor);

  const interactables = {
    laptop: { ...laptop, label: 'Projects' },
    books: { ...books, label: 'Skills' },
    phone: { ...phone, label: 'Contact' },
    lamp: { ...lamp, label: 'Day / Night' }
  };

  return {
    root,
    interactables,
    interactiveGroups: [laptop.group, books.group, phone.group, lamp.group],
    laptopScreen,
    phoneScreen,
    lamp,
    mug,
    plant
  };
}
