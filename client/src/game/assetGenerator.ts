import * as THREE from 'three';

// Low-poly color palette
const COLORS = {
  sand: 0xdfd3be,
  redSand: 0xc87d55,
  cactusGreen: 0x3d6e3d,
  woodDark: 0x5c4033,
  woodLight: 0x8b5a2b,
  roofRed: 0x8b0000,
  metalGrey: 0x5a5d64,
  steel: 0xb5b8ba,
  gold: 0xd4af37,
  black: 0x121212,
  yellowPaper: 0xf5f2d0,
  glass: 0xadd8e6
};

// Help create materials with clean colors and flat shading for a stylized look
function createMat(color: number, roughness = 0.8, metalness = 0.1): THREE.Material {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true
  });
}

export const assetGenerator = {
  createCactus(): THREE.Group {
    const cactus = new THREE.Group();
    const greenMat = createMat(COLORS.cactusGreen);

    // Main stem
    const stemGeom = new THREE.CylinderGeometry(0.3, 0.4, 3, 5);
    const stem = new THREE.Mesh(stemGeom, greenMat);
    stem.position.y = 1.5;
    cactus.add(stem);

    // Left arm
    const armLeftGeom = new THREE.CylinderGeometry(0.2, 0.2, 1.2, 5);
    const armLeft = new THREE.Mesh(armLeftGeom, greenMat);
    armLeft.rotation.z = Math.PI / 2;
    armLeft.position.set(-0.6, 1.7, 0);
    cactus.add(armLeft);

    const armLeftUpGeom = new THREE.CylinderGeometry(0.2, 0.2, 0.8, 5);
    const armLeftUp = new THREE.Mesh(armLeftUpGeom, greenMat);
    armLeftUp.position.set(-1.1, 2.0, 0);
    cactus.add(armLeftUp);

    // Right arm
    const armRight = new THREE.Mesh(armLeftGeom, greenMat);
    armRight.rotation.z = -Math.PI / 2;
    armRight.position.set(0.6, 1.2, 0);
    cactus.add(armRight);

    const armRightUp = new THREE.Mesh(armLeftUpGeom, greenMat);
    armRightUp.position.set(1.1, 1.5, 0);
    cactus.add(armRightUp);

    // Dynamic scale variation
    const scale = 0.8 + Math.random() * 0.4;
    cactus.scale.set(scale, scale, scale);

    return cactus;
  },

  createBarrel(): THREE.Group {
    const barrel = new THREE.Group();
    const woodMat = createMat(COLORS.woodDark);
    const steelMat = createMat(COLORS.metalGrey, 0.2, 0.8);

    // Body
    const bodyGeom = new THREE.CylinderGeometry(0.5, 0.58, 1.2, 8);
    const body = new THREE.Mesh(bodyGeom, woodMat);
    body.position.y = 0.6;
    barrel.add(body);

    // Metal rings
    const ringGeom = new THREE.CylinderGeometry(0.59, 0.59, 0.05, 8);
    const ring1 = new THREE.Mesh(ringGeom, steelMat);
    ring1.position.y = 0.9;
    const ring2 = new THREE.Mesh(ringGeom, steelMat);
    ring2.position.y = 0.3;
    barrel.add(ring1, ring2);

    return barrel;
  },

  createSaloon(): THREE.Group {
    const saloon = new THREE.Group();
    const woodMat = createMat(COLORS.woodLight);
    const darkWoodMat = createMat(COLORS.woodDark);
    const roofMat = createMat(COLORS.roofRed);
    const signMat = createMat(COLORS.gold);
    const glassMat = new THREE.MeshStandardMaterial({ color: COLORS.glass, transparent: true, opacity: 0.5, roughness: 0.1 });

    // Hollow walls
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.1, 8), darkWoodMat);
    floor.position.y = 0.05;
    floor.receiveShadow = true;
    saloon.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 5.5, 0.2), woodMat);
    backWall.position.set(0, 2.75, -3.9);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    saloon.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.5, 8), woodMat);
    leftWall.position.set(-4.9, 2.75, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    saloon.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.5, 8), woodMat);
    rightWall.position.set(4.9, 2.75, 0);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    saloon.add(rightWall);

    // Front Left Wall (leaves window gap and door gap)
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(3.5, 5.5, 0.2), woodMat);
    frontL.position.set(-3.25, 2.75, 3.9);
    frontL.castShadow = true;
    frontL.receiveShadow = true;
    
    // Front Right Wall
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(3.5, 5.5, 0.2), woodMat);
    frontR.position.set(3.25, 2.75, 3.9);
    frontR.castShadow = true;
    frontR.receiveShadow = true;
    saloon.add(frontL, frontR);

    // Porch floor
    const porchGeom = new THREE.BoxGeometry(11, 0.2, 2.5);
    const porch = new THREE.Mesh(porchGeom, darkWoodMat);
    porch.position.set(0, 0.1, 5.25);
    saloon.add(porch);

    // Porch posts
    const postGeom = new THREE.CylinderGeometry(0.1, 0.1, 3, 4);
    for (let x = -5; x <= 5; x += 3.3) {
      const post = new THREE.Mesh(postGeom, darkWoodMat);
      post.position.set(x, 1.5, 6.3);
      saloon.add(post);
    }

    // Slanted Roof
    const roofGeom = new THREE.BoxGeometry(11, 0.5, 9);
    const roof = new THREE.Mesh(roofGeom, roofMat);
    roof.rotation.x = 0.1;
    roof.position.set(0, 6.2, 0.3);
    saloon.add(roof);

    // Large Front Windows
    const winGeom = new THREE.BoxGeometry(1.8, 2.2, 0.2);
    const winL = new THREE.Mesh(winGeom, glassMat);
    winL.position.set(-2.5, 2.5, 4.05);
    const winR = new THREE.Mesh(winGeom, glassMat);
    winR.position.set(2.5, 2.5, 4.05);
    saloon.add(winL, winR);

    // Saloon Sign Board
    const signGeom = new THREE.BoxGeometry(6, 1.2, 0.3);
    const sign = new THREE.Mesh(signGeom, signMat);
    sign.position.set(0, 5, 4.25);
    saloon.add(sign);

    return saloon;
  },

  createSheriffOffice(): THREE.Group {
    const office = new THREE.Group();
    const wallMat = createMat(COLORS.woodDark);
    const stoneMat = createMat(COLORS.metalGrey);
    const ironMat = createMat(COLORS.metalGrey, 0.3, 0.9);
    const paperMat = createMat(COLORS.yellowPaper);

    // Hollow walls
    const floor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 6), stoneMat);
    floor.position.y = 0.45; // slightly raised foundation
    floor.receiveShadow = true;
    office.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 0.2), wallMat);
    backWall.position.set(0, 2.5, -2.9);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    office.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 6), wallMat);
    leftWall.position.set(-3.9, 2.5, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    office.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 6), wallMat);
    rightWall.position.set(3.9, 2.5, 0);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    office.add(rightWall);

    // Front Wall left and right segments
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5, 0.2), wallMat);
    frontL.position.set(-2.6, 2.5, 2.9);
    frontL.castShadow = true;
    frontL.receiveShadow = true;
    
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5, 0.2), wallMat);
    frontR.position.set(2.6, 2.5, 2.9);
    frontR.castShadow = true;
    frontR.receiveShadow = true;
    office.add(frontL, frontR);

    // Stone foundation
    const foundationGeom = new THREE.BoxGeometry(8.2, 0.4, 6.2);
    const foundation = new THREE.Mesh(foundationGeom, stoneMat);
    foundation.position.y = 0.2;
    office.add(foundation);

    // Jail bars (visual only inside building)
    const barGeom = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 4);
    for (let x = -1.2; x <= 1.2; x += 0.4) {
      const bar = new THREE.Mesh(barGeom, ironMat);
      bar.position.set(x, 1.5, 2.8);
      office.add(bar);
    }

    // Wanted Poster on external wall
    const posterGeom = new THREE.BoxGeometry(0.6, 0.8, 0.05);
    const poster = new THREE.Mesh(posterGeom, paperMat);
    poster.position.set(2.5, 2.0, 3.03); // Attached on front wall
    office.add(poster);

    return office;
  },

  createTrainStation(): THREE.Group {
    const station = new THREE.Group();
    const floorMat = createMat(COLORS.woodDark);
    const pillarMat = createMat(COLORS.woodLight);
    const tinMat = createMat(COLORS.metalGrey, 0.2, 0.8);

    // Platform
    const platformGeom = new THREE.BoxGeometry(16, 0.4, 5);
    const platform = new THREE.Mesh(platformGeom, floorMat);
    platform.position.set(0, 0.2, 0);
    station.add(platform);

    // Station Ticket Cabin
    const cabinGeom = new THREE.BoxGeometry(6, 4, 3.5);
    const cabin = new THREE.Mesh(cabinGeom, pillarMat);
    cabin.position.set(-4, 2.2, -0.5);
    station.add(cabin);

    // Platform posts
    const postGeom = new THREE.CylinderGeometry(0.12, 0.12, 3.8, 4);
    const postsCoords = [[3, 2], [7, 2], [3, -2], [7, -2], [-6, 2], [-6, -2]];
    postsCoords.forEach(coord => {
      const post = new THREE.Mesh(postGeom, pillarMat);
      post.position.set(coord[0], 2.1, coord[1]);
      station.add(post);
    });

    // Overhanging Roof
    const roofGeom = new THREE.BoxGeometry(18, 0.25, 6);
    const roof = new THREE.Mesh(roofGeom, tinMat);
    roof.position.set(0, 4.1, 0);
    station.add(roof);

    return station;
  },

  createTrainEngine(): THREE.Group {
    const train = new THREE.Group();
    const steelMat = createMat(COLORS.metalGrey, 0.3, 0.8);
    const redMat = createMat(COLORS.roofRed);
    const goldMat = createMat(COLORS.gold, 0.2, 0.9);
    const blackMat = createMat(COLORS.black);

    // Locomotive boiler
    const boilerGeom = new THREE.CylinderGeometry(1.2, 1.2, 6, 8);
    const boiler = new THREE.Mesh(boilerGeom, steelMat);
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(0, 2.2, 0);
    train.add(boiler);

    // Cab (Cabin)
    const cabGeom = new THREE.BoxGeometry(2.4, 3, 2.4);
    const cab = new THREE.Mesh(cabGeom, redMat);
    cab.position.set(-3.5, 3, 0);
    train.add(cab);

    // Cab roof
    const cabRoofGeom = new THREE.BoxGeometry(2.8, 0.3, 2.8);
    const cabRoof = new THREE.Mesh(cabRoofGeom, blackMat);
    cabRoof.position.set(-3.5, 4.6, 0);
    train.add(cabRoof);

    // Cowcatcher (Front grill)
    const grillGeom = new THREE.ConeGeometry(1.3, 1.5, 4);
    const grill = new THREE.Mesh(grillGeom, steelMat);
    grill.rotation.z = -Math.PI / 2;
    grill.rotation.x = Math.PI / 4;
    grill.position.set(3.8, 1.5, 0);
    train.add(grill);

    // Smokestack
    const stackGeom = new THREE.CylinderGeometry(0.3, 0.45, 1.5, 6);
    const stack = new THREE.Mesh(stackGeom, blackMat);
    stack.position.set(2.4, 3.6, 0);
    train.add(stack);

    // Brass detail
    const bellGeom = new THREE.CylinderGeometry(0.2, 0.2, 0.6, 6);
    const bell = new THREE.Mesh(bellGeom, goldMat);
    bell.position.set(0.5, 3.6, 0);
    train.add(bell);

    // Wheels (6 units)
    const wheelGeom = new THREE.CylinderGeometry(0.65, 0.65, 0.4, 8);
    const wheelPositions = [
      [-3, 0.65, 1.2], [-1.2, 0.65, 1.2], [1.2, 0.65, 1.2],
      [-3, 0.65, -1.2], [-1.2, 0.65, -1.2], [1.2, 0.65, -1.2]
    ];
    wheelPositions.forEach(pos => {
      const wheel = new THREE.Mesh(wheelGeom, blackMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(pos[0], pos[1], pos[2]);
      train.add(wheel);
    });

    return train;
  },

  // First-person view model guns
  createWeaponMesh(type: 'revolver' | 'rifle' | 'shotgun' | 'knife'): THREE.Group {
    const gun = new THREE.Group();
    const steelMat = createMat(COLORS.steel, 0.2, 0.9);
    const woodMat = createMat(COLORS.woodLight);
    const darkMat = createMat(COLORS.black);

    if (type === 'revolver') {
      // Grip
      const gripGeom = new THREE.BoxGeometry(0.08, 0.22, 0.12);
      const grip = new THREE.Mesh(gripGeom, woodMat);
      grip.position.set(0, -0.06, -0.04);
      grip.rotation.x = 0.3;
      gun.add(grip);

      // Body (Frame)
      const frameGeom = new THREE.BoxGeometry(0.09, 0.12, 0.2);
      const frame = new THREE.Mesh(frameGeom, steelMat);
      frame.position.set(0, 0.04, 0.02);
      gun.add(frame);

      // Barrel
      const barrelGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.35, 5);
      const barrel = new THREE.Mesh(barrelGeom, steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, 0.28);
      gun.add(barrel);

      // Cylinder
      const cylGeom = new THREE.CylinderGeometry(0.045, 0.045, 0.12, 6);
      const cyl = new THREE.Mesh(cylGeom, darkMat);
      cyl.rotation.x = Math.PI / 2;
      cyl.position.set(0, 0.055, 0.08);
      gun.add(cyl);

    } else if (type === 'rifle') {
      // Wood Stock / Grip
      const stockGeom = new THREE.BoxGeometry(0.08, 0.15, 0.6);
      const stock = new THREE.Mesh(stockGeom, woodMat);
      stock.position.set(0, -0.04, -0.15);
      gun.add(stock);

      // Receiver
      const recGeom = new THREE.BoxGeometry(0.07, 0.11, 0.35);
      const rec = new THREE.Mesh(recGeom, steelMat);
      rec.position.set(0, 0.05, 0.15);
      gun.add(rec);

      // Long Barrel
      const barrelGeom = new THREE.CylinderGeometry(0.025, 0.025, 1.1, 5);
      const barrel = new THREE.Mesh(barrelGeom, steelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, 0.7);
      gun.add(barrel);

      // Scope
      const scopeGeom = new THREE.CylinderGeometry(0.018, 0.018, 0.45, 5);
      const scope = new THREE.Mesh(scopeGeom, darkMat);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.13, 0.15);
      gun.add(scope);

    } else if (type === 'shotgun') {
      // Stock
      const stockGeom = new THREE.BoxGeometry(0.09, 0.16, 0.5);
      const stock = new THREE.Mesh(stockGeom, woodMat);
      stock.position.set(0, -0.04, -0.15);
      gun.add(stock);

      // Double Barrels
      const bGeom = new THREE.CylinderGeometry(0.026, 0.026, 0.75, 5);
      const b1 = new THREE.Mesh(bGeom, steelMat);
      b1.rotation.x = Math.PI / 2;
      b1.position.set(-0.025, 0.04, 0.4);
      
      const b2 = new THREE.Mesh(bGeom, steelMat);
      b2.rotation.x = Math.PI / 2;
      b2.position.set(0.025, 0.04, 0.4);
      
      gun.add(b1, b2);

    } else {
      // Knife
      const handleGeom = new THREE.BoxGeometry(0.04, 0.06, 0.22);
      const handle = new THREE.Mesh(handleGeom, woodMat);
      handle.position.set(0, 0, -0.1);
      gun.add(handle);

      const bladeGeom = new THREE.BoxGeometry(0.015, 0.09, 0.35);
      const blade = new THREE.Mesh(bladeGeom, steelMat);
      blade.position.set(0, 0.015, 0.18);
      gun.add(blade);
    }

    return gun;
  },

  createHorse(): THREE.Group {
    const horse = new THREE.Group();
    const bodyMat = createMat(0x8b5a2b); // Brown body
    const legMat = createMat(0x5c4033); // Dark brown legs
    const hairMat = createMat(0x121212); // Black mane/tail
    const blanketMat = createMat(0x8b0000); // Red blanket

    // Torso
    const bodyGeom = new THREE.BoxGeometry(0.7, 0.8, 1.6);
    const body = new THREE.Mesh(bodyGeom, bodyMat);
    body.position.y = 1.0;
    body.castShadow = true;
    body.receiveShadow = true;
    horse.add(body);

    // Blanket / Saddle
    const saddleGeom = new THREE.BoxGeometry(0.75, 0.45, 0.7);
    const saddle = new THREE.Mesh(saddleGeom, blanketMat);
    saddle.position.set(0, 1.2, -0.05);
    saddle.castShadow = true;
    horse.add(saddle);

    // Neck & Head
    const neckGeom = new THREE.BoxGeometry(0.35, 0.8, 0.45);
    const neck = new THREE.Mesh(neckGeom, bodyMat);
    neck.position.set(0, 1.5, 0.6);
    neck.rotation.x = -0.4;
    neck.castShadow = true;
    horse.add(neck);

    const headGeom = new THREE.BoxGeometry(0.35, 0.4, 0.7);
    const head = new THREE.Mesh(headGeom, bodyMat);
    head.position.set(0, 1.85, 0.95);
    head.rotation.x = 0.2;
    head.castShadow = true;
    horse.add(head);

    // Mane
    const maneGeom = new THREE.BoxGeometry(0.1, 0.7, 0.4);
    const mane = new THREE.Mesh(maneGeom, hairMat);
    mane.position.set(0, 1.7, 0.35);
    horse.add(mane);

    // Legs (4 units)
    const legGeom = new THREE.BoxGeometry(0.18, 0.7, 0.18);
    const legsCoords = [
      [-0.26, 0.35, 0.55],
      [0.26, 0.35, 0.55],
      [-0.26, 0.35, -0.55],
      [0.26, 0.35, -0.55]
    ];
    legsCoords.forEach(c => {
      const leg = new THREE.Mesh(legGeom, legMat);
      leg.position.set(c[0], c[1], c[2]);
      leg.castShadow = true;
      horse.add(leg);
    });

    // Tail
    const tailGeom = new THREE.BoxGeometry(0.1, 0.7, 0.1);
    const tail = new THREE.Mesh(tailGeom, hairMat);
    tail.position.set(0, 1.0, -0.85);
    tail.rotation.x = -0.2;
    tail.castShadow = true;
    horse.add(tail);

    // Scale variation
    const scale = 0.9 + Math.random() * 0.2;
    horse.scale.set(scale, scale, scale);

    return horse;
  },

  createGeneralStore(): THREE.Group {
    const store = new THREE.Group();
    const wallMat = createMat(0xc87d55); // Reddish orange
    const trimMat = createMat(0x5c4033); // Dark wood trim
    const roofMat = createMat(0x5a5d64); // Metal grey
    const signMat = createMat(0xd4af37); // Gold
    const glassMat = new THREE.MeshStandardMaterial({ color: COLORS.glass, transparent: true, opacity: 0.5, roughness: 0.1 });

    // Hollow walls
    const floor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.1, 7), trimMat);
    floor.position.y = 0.05;
    floor.receiveShadow = true;
    store.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9, 5.5, 0.2), wallMat);
    backWall.position.set(0, 2.75, -3.4);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    store.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.5, 7), wallMat);
    leftWall.position.set(-4.4, 2.75, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    store.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.5, 7), wallMat);
    rightWall.position.set(4.4, 2.75, 0);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    store.add(rightWall);

    // Front Wall left and right segments
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(3.0, 5.5, 0.2), wallMat);
    frontL.position.set(-3.0, 2.75, 3.4);
    frontL.castShadow = true;
    frontL.receiveShadow = true;
    
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(3.0, 5.5, 0.2), wallMat);
    frontR.position.set(3.0, 2.75, 3.4);
    frontR.castShadow = true;
    frontR.receiveShadow = true;
    store.add(frontL, frontR);

    // Front board
    const frontBoardGeom = new THREE.BoxGeometry(9.4, 1.8, 0.3);
    const frontBoard = new THREE.Mesh(frontBoardGeom, trimMat);
    frontBoard.position.set(0, 5.8, 3.4);
    frontBoard.castShadow = true;
    store.add(frontBoard);

    // Sign Board
    const signGeom = new THREE.BoxGeometry(6, 1.0, 0.15);
    const sign = new THREE.Mesh(signGeom, signMat);
    sign.position.set(0, 4.3, 3.6);
    store.add(sign);

    // Large Windows
    const winGeom = new THREE.BoxGeometry(1.6, 2.0, 0.2);
    const winL = new THREE.Mesh(winGeom, glassMat);
    winL.position.set(-2.2, 2.0, 3.51);
    const winR = new THREE.Mesh(winGeom, glassMat);
    winR.position.set(2.2, 2.0, 3.51);
    store.add(winL, winR);

    // Slanted Roof
    const roofGeom = new THREE.BoxGeometry(9.2, 0.2, 7.2);
    const roof = new THREE.Mesh(roofGeom, roofMat);
    roof.position.set(0, 5.3, 0);
    roof.rotation.x = -0.1;
    store.add(roof);

    return store;
  },

  createBank(): THREE.Group {
    const bank = new THREE.Group();
    const stoneMat = createMat(0xd3d3d3, 0.85); // Stone grey
    const goldMat = createMat(0xd4af37, 0.1, 0.9);
    const doorMat = createMat(0x5c4033);
    const pillarMat = createMat(0xffffff, 0.95);

    // Hollow walls
    const floor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 7), stoneMat);
    floor.position.y = 0.05;
    floor.receiveShadow = true;
    bank.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 0.2), stoneMat);
    backWall.position.set(0, 3, -3.4);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    bank.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6, 7), stoneMat);
    leftWall.position.set(-3.9, 3, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    bank.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6, 7), stoneMat);
    rightWall.position.set(3.9, 3, 0);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    bank.add(rightWall);

    // Front Wall left and right segments
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(2.7, 6, 0.2), stoneMat);
    frontL.position.set(-2.65, 3, 3.4);
    frontL.castShadow = true;
    frontL.receiveShadow = true;
    
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(2.7, 6, 0.2), stoneMat);
    frontR.position.set(2.65, 3, 3.4);
    frontR.castShadow = true;
    frontR.receiveShadow = true;
    bank.add(frontL, frontR);

    // Front Pillars
    const pillarGeom = new THREE.CylinderGeometry(0.18, 0.18, 5.6, 6);
    const pillarsX = [-3.4, -1.2, 1.2, 3.4];
    pillarsX.forEach(px => {
      const pillar = new THREE.Mesh(pillarGeom, pillarMat);
      pillar.position.set(px, 2.8, 3.7);
      pillar.castShadow = true;
      bank.add(pillar);
    });

    // Neoclassical pediment roof
    const pedimentGeom = new THREE.BoxGeometry(8.4, 1.0, 1.2);
    const pediment = new THREE.Mesh(pedimentGeom, stoneMat);
    pediment.position.set(0, 6.1, 3.5);
    bank.add(pediment);

    // BANK Sign Board
    const signGeom = new THREE.BoxGeometry(4.2, 0.7, 0.1);
    const sign = new THREE.Mesh(signGeom, goldMat);
    sign.position.set(0, 5.2, 3.61);
    bank.add(sign);

    // Double Door
    const doorGeom = new THREE.BoxGeometry(1.6, 2.4, 0.1);
    const door = new THREE.Mesh(doorGeom, doorMat);
    door.position.set(0, 1.2, 3.51);
    bank.add(door);

    return bank;
  }
};
