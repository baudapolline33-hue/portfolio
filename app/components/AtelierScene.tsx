"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Props = { onReady: () => void; onMove: (moving: boolean) => void; timeOfDay: number };

const ivory = 0xfaf9f7;
const chalk = 0xf2f1ee;
const shadowWhite = 0xe9e8e4;
const warmGrey = 0xd8d7d2;

function material(color: number, roughness = 0.82) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.015 });
}

export function AtelierScene({ onReady, onMove, timeOfDay }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(timeOfDay);
  timeRef.current = timeOfDay;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0efec);
    scene.fog = new THREE.Fog(0xf0efec, 13, 26);

    const camera = new THREE.PerspectiveCamera(54, 1, 0.08, 60);
    camera.position.set(0, 1.63, 1.7);
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    host.appendChild(renderer.domElement);

    const skyLight = new THREE.HemisphereLight(0xfffdf9, 0xd3d1ca, 1.15);
    scene.add(skyLight);
    const sun = new THREE.DirectionalLight(0xfffcf6, 1.55);
    sun.position.set(-4, 8, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -9;
    sun.shadow.camera.right = 9;
    sun.shadow.camera.top = 9;
    sun.shadow.camera.bottom = -9;
    sun.shadow.bias = -0.00025;
    sun.shadow.radius = 5;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xffffff, 0.34);
    fill.position.set(5, 5, -4);
    scene.add(fill);

    const mats = {
      white: material(ivory),
      chalk: material(chalk),
      shade: material(shadowWhite),
      grey: material(warmGrey),
      metal: new THREE.MeshStandardMaterial({ color: 0xcac9c4, roughness: 0.42, metalness: 0.46 }),
      dark: material(0x9c9b95, 0.55),
      glass: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.04, emissive: 0xfaf9f5, emissiveIntensity: 0.08, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }),
    };

    function box(parent: THREE.Object3D, size: [number, number, number], pos: [number, number, number], mat: THREE.Material, cast = true) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
      mesh.position.set(...pos);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function cylinder(parent: THREE.Object3D, top: number, bottom: number, height: number, pos: [number, number, number], mat: THREE.Material, segments = 20) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, segments), mat);
      mesh.position.set(...pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function sphere(parent: THREE.Object3D, size: [number, number, number], pos: [number, number, number], mat: THREE.Material) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
      mesh.scale.set(...size);
      mesh.position.set(...pos);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function rod(parent: THREE.Object3D, start: THREE.Vector3, end: THREE.Vector3, radius: number, mat: THREE.Material, segments = 10) {
      const direction = new THREE.Vector3().subVectors(end, start);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), segments), mat);
      mesh.position.copy(start).add(end).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    }

    // The walls stop just inside the springline so the cupola can overlap them without seams.
    box(scene, [17, 0.12, 10], [0, -0.07, 0], mats.chalk, false);
    box(scene, [17.16, 5.4, 0.18], [0, 2.65, -5.08], mats.white, false);
    box(scene, [17.16, 5.4, 0.18], [0, 2.65, 5.08], mats.white, false);
    box(scene, [0.18, 5.4, 10.16], [8.58, 2.65, 0], mats.white, false);
    // Build the left wall around a real window opening to let the daylight read inside.
    box(scene, [0.18, 5.4, 2.75], [-8.58, 2.65, -3.625], mats.white, false);
    box(scene, [0.18, 5.4, 3.15], [-8.58, 2.65, 3.425], mats.white, false);
    box(scene, [0.18, 0.925, 4.1], [-8.58, 0.4125, -0.2], mats.white, false);
    box(scene, [0.18, 1.225, 4.1], [-8.58, 4.7375, -0.2], mats.white, false);
    box(scene, [17.16, 0.2, 0.08], [0, 0.12, -4.93], mats.shade, false);
    box(scene, [17.16, 0.2, 0.08], [0, 0.12, 4.93], mats.shade, false);
    box(scene, [0.08, 0.2, 10.16], [8.43, 0.12, 0], mats.shade, false);
    box(scene, [0.08, 0.2, 10.16], [-8.43, 0.12, 0], mats.shade, false);

    // A glazed elliptical cupola, with a quiet ironwork grid inspired by Parisian department-store domes.
    const domeBase = 5.32;
    const domeRise = 3.05;
    const domeX = 8.58;
    const domeZ = 5.08;
    const domeGlass = new THREE.MeshStandardMaterial({
      color: 0xd7e3df,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0xd7e3df,
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const domeFrame = new THREE.MeshStandardMaterial({ color: 0x8d8376, roughness: 0.36, metalness: 0.42 });
    const domePoint = (latitude: number, longitude: number, offset = 0) => {
      const cosine = Math.cos(longitude);
      const sine = Math.sin(longitude);
      const cornerFactor = 1 / Math.max(Math.abs(cosine), Math.abs(sine));
      const radius = Math.sin(latitude) * cornerFactor;
      return new THREE.Vector3(
        (domeX + offset) * radius * cosine,
        domeBase + domeRise * Math.cos(latitude) + offset * Math.sin(latitude),
        (domeZ + offset) * radius * sine,
      );
    };

    // One continuous inner shell seals the whole roof, including the rounded rectangular corners.
    const shellLatitudes = 32;
    const shellLongitudes = 128;
    const shellPositions: number[] = [];
    const shellIndices: number[] = [];
    for (let row = 0; row <= shellLatitudes; row += 1) {
      const latitude = (Math.PI / 2) * (row / shellLatitudes);
      for (let column = 0; column <= shellLongitudes; column += 1) {
        shellPositions.push(...domePoint(latitude, (Math.PI * 2 * column) / shellLongitudes).toArray());
      }
    }
    for (let row = 0; row < shellLatitudes; row += 1) {
      for (let column = 0; column < shellLongitudes; column += 1) {
        const first = row * (shellLongitudes + 1) + column;
        const nextRow = first + shellLongitudes + 1;
        shellIndices.push(first, nextRow, first + 1, first + 1, nextRow, nextRow + 1);
      }
    }
    const shellGeometry = new THREE.BufferGeometry();
    shellGeometry.setAttribute("position", new THREE.Float32BufferAttribute(shellPositions, 3));
    shellGeometry.setIndex(shellIndices);
    shellGeometry.computeVertexNormals();
    const shellMaterial = new THREE.MeshStandardMaterial({
      color: 0xdce7e2,
      roughness: 0.4,
      metalness: 0.02,
      emissive: 0xdce7e2,
      emissiveIntensity: 0.24,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const shell = new THREE.Mesh(shellGeometry, shellMaterial);
    shell.receiveShadow = true;
    scene.add(shell);
    const domePanels = new THREE.Group();
    const longitudeCount = 32;
    const latitudeCount = 10;
    for (let row = 0; row < latitudeCount; row += 1) {
      const top = (Math.PI / 2) * (row / latitudeCount);
      const bottom = (Math.PI / 2) * ((row + 1) / latitudeCount);
      for (let column = 0; column < longitudeCount; column += 1) {
        const left = (Math.PI * 2 * column) / longitudeCount;
        const right = (Math.PI * 2 * (column + 1)) / longitudeCount;
        const corners = [domePoint(top, left, 0.014), domePoint(bottom, left, 0.014), domePoint(top, right, 0.014), domePoint(bottom, right, 0.014)];
        const positions = new Float32Array([
          ...corners[0].toArray(), ...corners[1].toArray(), ...corners[2].toArray(),
          ...corners[2].toArray(), ...corners[1].toArray(), ...corners[3].toArray(),
        ]);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.computeVertexNormals();
        domePanels.add(new THREE.Mesh(geometry, domeGlass));
      }
    }
    scene.add(domePanels);

    // Fine curved ribs and circular bands make the glass structure legible from below.
    const ribCount = 32;
    for (let rib = 0; rib < ribCount; rib += 1) {
      const longitude = (Math.PI * 2 * rib) / ribCount;
      const points = Array.from({ length: 33 }, (_, index) => domePoint((Math.PI / 2) * (index / 32), longitude, 0.035));
      const curve = new THREE.CatmullRomCurve3(points);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 56, rib % 4 === 0 ? 0.052 : 0.032, 8, false), domeFrame);
      mesh.castShadow = true;
      scene.add(mesh);
    }
    for (let band = 1; band <= 5; band += 1) {
      const latitude = (Math.PI / 2) * (band / 6);
      const points = Array.from({ length: 97 }, (_, index) => domePoint(latitude, (Math.PI * 2 * index) / 96, 0.035));
      const curve = new THREE.CatmullRomCurve3(points);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.034, 8, true), domeFrame));
    }
    const springlinePoints = Array.from({ length: 129 }, (_, index) => domePoint(Math.PI / 2, (Math.PI * 2 * index) / 128, 0.035));
    const springline = new THREE.CatmullRomCurve3(springlinePoints);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(springline, 192, 0.055, 8, true), domeFrame));
    const oculus = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 48), domeFrame);
    oculus.position.y = domeBase + domeRise;
    oculus.rotation.x = Math.PI / 2;
    scene.add(oculus);

    // Tall atelier window on the left wall.
    box(scene, [0.1, 3.25, 4.1], [-8.42, 2.5, -0.2], mats.glass, false);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x171715, roughness: 0.42, metalness: 0.12 });
    for (const z of [-2.25, 1.85]) box(scene, [0.22, 3.55, 0.1], [-8.28, 2.5, z], frameMat);
    for (const y of [0.74, 4.26]) box(scene, [0.22, 0.1, 4.3], [-8.28, y, -0.2], frameMat);
    box(scene, [0.2, 3.45, 0.08], [-8.26, 2.5, -0.2], frameMat, false);
    box(scene, [0.2, 0.08, 4.1], [-8.26, 2.5, -0.2], frameMat, false);
    box(scene, [0.16, 0.08, 4.65], [-8.22, 0.68, -0.2], frameMat);

    // Marylebone's elegant London terraces appear through the window, with a bright blue sky above.
    const londonBrick = material(0xa56650, 0.9);
    const londonStone = material(0xd0bea5, 0.88);
    const londonSage = material(0x858d78, 0.9);
    const londonWindow = new THREE.MeshStandardMaterial({ color: 0x263e50, roughness: 0.2, metalness: 0.08 });
    const londonBuildings = [
      { z: -3.2, width: 3.3, height: 6.7, material: londonBrick },
      { z: -0.05, width: 3, height: 6.2, material: londonStone },
      { z: 2.9, width: 3.3, height: 7, material: londonSage },
    ];
    for (const building of londonBuildings) {
      const faceX = -11.65;
      box(scene, [0.38, building.height, building.width], [faceX, building.height / 2 - 0.02, building.z], building.material, false);
      for (const y of [1.55, 3.1, 4.65]) {
        if (y + 0.42 > building.height) continue;
        for (const offset of [-building.width * 0.26, building.width * 0.26]) {
          box(scene, [0.045, 0.72, 0.48], [faceX + 0.22, y, building.z + offset], londonWindow, false);
          box(scene, [0.07, 0.055, 0.56], [faceX + 0.2, y + 0.37, building.z + offset], londonStone, false);
          box(scene, [0.07, 0.76, 0.045], [faceX + 0.2, y, building.z + offset - 0.26], londonStone, false);
          box(scene, [0.07, 0.76, 0.045], [faceX + 0.2, y, building.z + offset + 0.26], londonStone, false);
        }
      }
      box(scene, [0.05, 1.55, 0.72], [faceX + 0.23, 0.77, building.z], londonWindow, false);
    }

    // A six-by-five-metre, 30 m² corner room enclosed by glazed forged-iron screens.
    const iron = new THREE.MeshStandardMaterial({ color: 0x242522, roughness: 0.34, metalness: 0.58 });
    const partitionGlass = new THREE.MeshStandardMaterial({ color: 0xc3d6e0, roughness: 0.2, metalness: 0.04, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const partitionHeight = 3.5;
    const partitionTop = partitionHeight + 0.08;
    const partitionY = partitionHeight / 2;
    box(scene, [0.035, partitionHeight, 5], [2.5, partitionY, -2.5], partitionGlass, false);
    box(scene, [3, partitionHeight, 0.035], [4, partitionY, 0], partitionGlass, false);
    box(scene, [1.8, partitionHeight, 0.035], [7.6, partitionY, 0], partitionGlass, false);
    for (const z of [-5, -4.2, -3.4, -2.6, -1.8, -1, -0.2]) {
      rod(scene, new THREE.Vector3(2.5, 0.05, z), new THREE.Vector3(2.5, partitionTop, z), 0.026, iron, 8);
    }
    for (const y of [0.08, 1.78, partitionTop]) {
      rod(scene, new THREE.Vector3(2.5, y, -5), new THREE.Vector3(2.5, y, 0), 0.032, iron, 8);
      rod(scene, new THREE.Vector3(2.5, y, 0), new THREE.Vector3(5.5, y, 0), 0.032, iron, 8);
      rod(scene, new THREE.Vector3(6.7, y, 0), new THREE.Vector3(8.5, y, 0), 0.032, iron, 8);
    }
    for (const x of [2.5, 3.4, 4.3, 5.2, 5.5, 6.7, 7.6, 8.5]) {
      rod(scene, new THREE.Vector3(x, 0.05, 0), new THREE.Vector3(x, partitionTop, 0), 0.026, iron, 8);
    }
    for (const x of [2.5, 8.5]) rod(scene, new THREE.Vector3(x, 0.05, 0), new THREE.Vector3(x, partitionTop, 0), 0.04, iron, 8);
    rod(scene, new THREE.Vector3(2.5, 0.05, -5), new THREE.Vector3(2.5, 0.05, 0), 0.045, iron, 8);
    rod(scene, new THREE.Vector3(2.5, partitionTop, -5), new THREE.Vector3(2.5, partitionTop, 0), 0.045, iron, 8);
    for (const [x1, x2] of [[2.5, 5.5], [6.7, 8.5]]) {
      rod(scene, new THREE.Vector3(x1, 0.05, 0), new THREE.Vector3(x2, 0.05, 0), 0.045, iron, 8);
      rod(scene, new THREE.Vector3(x1, partitionTop, 0), new THREE.Vector3(x2, partitionTop, 0), 0.045, iron, 8);
    }

    // Cutting table.
    const table = new THREE.Group();
    table.position.set(0, 0, 0.3);
    scene.add(table);
    box(table, [3.45, 0.16, 1.76], [0, 0.89, 0], mats.white);
    for (const x of [-1.45, 1.45]) {
      for (const z of [-0.67, 0.67]) box(table, [0.08, 0.88, 0.08], [x, 0.43, z], mats.grey);
      box(table, [0.1, 0.09, 1.5], [x, 0.13, 0], mats.grey);
    }
    box(table, [3.05, 0.08, 1.42], [0, 0.37, 0], mats.chalk);
    // A folded piece of white toile fabric and its faint selvage lines.
    box(table, [1.32, 0.025, 0.78], [-0.58, 0.99, -0.04], mats.shade);
    box(table, [1.05, 0.032, 0.58], [-0.52, 1.015, 0.03], mats.white);
    for (const x of [-1.05, 1.12]) box(table, [0.015, 0.006, 0.56], [x, 1.037, -0.04], mats.grey, false);

    // Compact sewing machine, kept in porcelain and warm grey.
    const machine = new THREE.Group();
    machine.position.set(0.82, 0.99, -0.2);
    table.add(machine);
    box(machine, [0.86, 0.1, 0.42], [0, 0.05, 0], mats.chalk);
    box(machine, [0.65, 0.34, 0.2], [0.03, 0.26, -0.02], mats.white);
    box(machine, [0.18, 0.45, 0.2], [-0.19, 0.39, -0.02], mats.white);
    box(machine, [0.5, 0.13, 0.2], [-0.02, 0.57, -0.02], mats.white);
    box(machine, [0.08, 0.045, 0.04], [-0.22, 0.18, 0.13], mats.metal);
    rod(machine, new THREE.Vector3(-0.2, 0.56, 0.13), new THREE.Vector3(-0.2, 0.24, 0.13), 0.012, mats.metal, 8);
    cylinder(machine, 0.07, 0.07, 0.09, [0.25, 0.69, -0.02], mats.grey, 16);
    cylinder(machine, 0.025, 0.025, 0.065, [0.25, 0.78, -0.02], mats.metal, 16);
    sphere(machine, [0.035, 0.035, 0.035], [0.19, 0.41, 0.105], mats.metal);

    // Dress form on a slim stand.
    const mannequin = new THREE.Group();
    mannequin.position.set(-3.35, 0, -0.6);
    scene.add(mannequin);
    cylinder(mannequin, 0.56, 0.56, 0.11, [0, 0.08, 0], mats.chalk, 32);
    cylinder(mannequin, 0.045, 0.045, 1.18, [0, 0.72, 0], mats.metal, 16);
    sphere(mannequin, [0.38, 0.63, 0.3], [0, 1.85, 0], mats.white);
    sphere(mannequin, [0.31, 0.22, 0.27], [0, 2.43, 0], mats.white);
    cylinder(mannequin, 0.1, 0.08, 0.2, [0, 2.79, 0], mats.grey, 16);
    cylinder(mannequin, 0.04, 0.04, 0.08, [0, 2.92, 0], mats.metal, 12);
    // Fitted toile seams.
    rod(mannequin, new THREE.Vector3(-0.01, 2.55, 0.24), new THREE.Vector3(-0.02, 1.4, 0.27), 0.008, mats.grey, 6);
    rod(mannequin, new THREE.Vector3(-0.24, 2.07, 0.16), new THREE.Vector3(0.24, 2.07, 0.16), 0.007, mats.grey, 6);

    // Garment rail and three simple dress silhouettes.
    const rail = new THREE.Group();
    rail.position.set(6.62, 0, -3.72);
    scene.add(rail);
    for (const x of [-1.25, 1.25]) {
      rod(rail, new THREE.Vector3(x, 0.08, 0), new THREE.Vector3(x, 2.67, 0), 0.032, mats.grey);
      rod(rail, new THREE.Vector3(x - 0.32, 0.08, 0), new THREE.Vector3(x + 0.32, 0.08, 0), 0.025, mats.grey);
    }
    rod(rail, new THREE.Vector3(-1.25, 2.67, 0), new THREE.Vector3(1.25, 2.67, 0), 0.035, mats.metal);
    const cloths = [mats.white, mats.chalk, mats.shade];
    for (let index = 0; index < 3; index += 1) {
      const x = -0.82 + index * 0.82;
      rod(rail, new THREE.Vector3(x, 2.61, 0.02), new THREE.Vector3(x, 2.45, 0.02), 0.012, mats.metal, 8);
      rod(rail, new THREE.Vector3(x - 0.16, 2.45, 0.02), new THREE.Vector3(x, 2.31, 0.02), 0.012, mats.metal, 8);
      rod(rail, new THREE.Vector3(x, 2.31, 0.02), new THREE.Vector3(x + 0.16, 2.45, 0.02), 0.012, mats.metal, 8);
      const garment = new THREE.Group();
      garment.position.set(x, 0, 0.04 + index * 0.015);
      rail.add(garment);
      const shape = new THREE.Shape();
      shape.moveTo(-0.18, 2.29);
      shape.lineTo(-0.34, 1.94);
      shape.lineTo(-0.27, 1.83);
      shape.lineTo(-0.2, 1.9);
      shape.lineTo(-0.31, 0.83);
      shape.quadraticCurveTo(0, 0.72, 0.31, 0.83);
      shape.lineTo(0.2, 1.9);
      shape.lineTo(0.27, 1.83);
      shape.lineTo(0.34, 1.94);
      shape.lineTo(0.18, 2.29);
      shape.lineTo(0.08, 2.2);
      shape.lineTo(-0.08, 2.2);
      shape.closePath();
      const fabric = new THREE.Mesh(new THREE.ShapeGeometry(shape), cloths[index]);
      fabric.castShadow = true;
      fabric.receiveShadow = true;
      garment.add(fabric);
      box(garment, [0.013, 1.12, 0.018], [-0.06, 1.43, 0.012], mats.shade, false);
    }

    // Built-in shelf with rolls, folded linens, a ceramic jar and paper patterns.
    const shelf = new THREE.Group();
    shelf.position.set(7.7, 0, -1.7);
    scene.add(shelf);
    box(shelf, [0.65, 2.72, 2.8], [0, 1.39, 0], mats.chalk);
    for (const y of [0.36, 1.22, 2.08]) box(shelf, [0.74, 0.08, 2.88], [-0.04, y, 0], mats.white);
    for (const z of [-1.38, 1.38]) box(shelf, [0.72, 2.82, 0.08], [-0.04, 1.4, z], mats.white);
    for (const y of [0.64, 1.5, 2.36]) {
      const linen = box(shelf, [0.42, 0.2, 0.72], [-0.3, y, -0.68], mats.shade);
      linen.rotation.x = -0.025;
      box(shelf, [0.45, 0.15, 0.62], [-0.31, y + 0.18, -0.68], mats.white);
      cylinder(shelf, 0.14, 0.14, 0.48, [-0.29, y + 0.17, 0.5], mats.grey, 20).rotation.x = Math.PI / 2;
      cylinder(shelf, 0.035, 0.035, 0.49, [-0.29, y + 0.17, 0.5], mats.shade, 12).rotation.x = Math.PI / 2;
    }
    cylinder(shelf, 0.22, 0.22, 0.44, [-0.28, 2.7, 0.76], mats.white, 24);

    // Small drafting stool.
    const stool = new THREE.Group();
    stool.position.set(2.58, 0, 0.68);
    scene.add(stool);
    cylinder(stool, 0.48, 0.48, 0.16, [0, 0.72, 0], mats.chalk, 32);
    cylinder(stool, 0.22, 0.28, 0.64, [0, 0.35, 0], mats.grey, 20);
    cylinder(stool, 0.43, 0.43, 0.08, [0, 0.07, 0], mats.grey, 24);
    for (let i = 0; i < 4; i += 1) {
      const angle = (Math.PI * 2 * i) / 4;
      rod(stool, new THREE.Vector3(0, 0.08, 0), new THREE.Vector3(Math.cos(angle) * 0.52, 0.045, Math.sin(angle) * 0.52), 0.022, mats.metal, 8);
    }

    // A wall-mounted pattern rail and quiet, architectural marks.
    box(scene, [3.5, 0.06, 0.1], [1.32, 2.62, -4.92], mats.grey);
    for (let i = 0; i < 5; i += 1) {
      const x = -0.08 + i * 0.7;
      const length = i % 2 === 0 ? 1.18 : 1.48;
      const pattern = box(scene, [0.55, length, 0.045], [x, 1.98 + (1.48 - length) / 2, -4.84], i % 2 ? mats.chalk : mats.shade);
      pattern.rotation.z = (i - 2) * 0.035;
    }

    const keys = new Set<string>();
    const obstacles: [number, number, number, number][] = [
      [0, 0.3, 1.77, 0.91],
      [-3.35, -0.6, 0.48, 0.48],
      [6.62, -3.72, 1.36, 0.22],
      [7.7, -1.7, 0.54, 1.48],
      [2.58, 0.68, 0.52, 0.52],
      [2.5, -2.5, 0.16, 2.56],
      [4, 0, 1.54, 0.16],
      [7.6, 0, 0.94, 0.16],
    ];
    const handledKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
    let yaw = 0;
    let yawTarget = 0;
    let pitch = 0.48;
    let pitchTarget = 0.48;
    let dragging = false;
    let pointerX = 0;
    let pointerY = 0;
    let previousTime = performance.now();
    let wasMoving = false;
    let frame = 0;

    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (handledKeys.has(key)) {
        event.preventDefault();
        keys.add(key);
      }
    };
    const keyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const blur = () => { keys.clear(); dragging = false; };
    const pointerDown = (event: PointerEvent) => {
      dragging = true;
      if (event.pointerType === "touch") keys.add("w");
      pointerX = event.clientX;
      pointerY = event.clientY;
      renderer.domElement.classList.add("is-dragging");
    };
    const pointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - pointerX;
      const dy = event.clientY - pointerY;
      pointerX = event.clientX;
      pointerY = event.clientY;
      yawTarget -= dx * 0.003;
      pitchTarget = THREE.MathUtils.clamp(pitchTarget - dy * 0.0024, -0.38, 0.55);
    };
    const pointerUp = () => { dragging = false; keys.delete("w"); renderer.domElement.classList.remove("is-dragging"); };
    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", blur);
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    window.addEventListener("pointermove", pointerMove);
    window.addEventListener("pointerup", pointerUp);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const clock = new THREE.Clock();
    const movementVelocity = new THREE.Vector2();
    const desiredVelocity = new THREE.Vector2();
    const sunriseColor = new THREE.Color(0xffa66f);
    const middayColor = new THREE.Color(0xfff8e9);
    const sunsetColor = new THREE.Color(0xf18459);
    const skyColor = new THREE.Color();
    const skyBlue = new THREE.Color(0x78baf4);
    const sunColor = new THREE.Color();
    const domeTint = new THREE.Color();
    const warmGlass = new THREE.Color(0xf0b591);
    const coolGlass = new THREE.Color(0xb7dcfb);
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const now = performance.now();
      const delta = Math.min((now - previousTime) / 1000, 0.045);
      previousTime = now;

      const daylight = THREE.MathUtils.clamp((timeRef.current - 6) / 14, 0, 1);
      const midday = 1 - Math.abs(daylight - 0.5) * 2;
      sunColor.copy(daylight < 0.5 ? sunriseColor : middayColor).lerp(daylight < 0.5 ? middayColor : sunsetColor, daylight < 0.5 ? daylight * 2 : (daylight - 0.5) * 2);
      skyColor.setHex(0xf0efec).lerp(skyBlue, midday * 0.58);
      domeTint.copy(warmGlass).lerp(coolGlass, midday);
      const lightStrength = 0.48 + midday * 1.35;
      sun.color.copy(sunColor);
      sun.intensity = lightStrength;
      sun.position.set(-5 + daylight * 10, 1.4 + midday * 7.2, 3.2 - daylight * 6.4);
      skyLight.color.copy(skyColor);
      skyLight.intensity = 0.6 + midday * 0.72;
      fill.color.copy(sunColor);
      fill.intensity = 0.12 + midday * 0.25;
      if (scene.background instanceof THREE.Color) scene.background.copy(skyColor);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(skyColor);
      domeGlass.color.copy(domeTint);
      domeGlass.emissive.copy(domeTint);
      shellMaterial.color.copy(domeTint);
      shellMaterial.emissive.copy(domeTint);

      const forward = Number(keys.has("w") || keys.has("arrowup")) - Number(keys.has("s") || keys.has("arrowdown"));
      const sideways = Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft"));
      const inputLength = Math.hypot(forward, sideways);
      const inputScale = inputLength > 1 ? 1 / inputLength : 1;
      desiredVelocity.set(
        (-Math.sin(yaw) * forward + Math.cos(yaw) * sideways) * 2.5 * inputScale,
        (-Math.cos(yaw) * forward - Math.sin(yaw) * sideways) * 2.5 * inputScale,
      );
      movementVelocity.lerp(desiredVelocity, 1 - Math.exp(-delta * 5.5));
      yaw += (yawTarget - yaw) * (1 - Math.exp(-delta * 11));
      pitch += (pitchTarget - pitch) * (1 - Math.exp(-delta * 11));
      const moving = inputLength > 0 || movementVelocity.lengthSq() > 0.012;
      const nextX = THREE.MathUtils.clamp(camera.position.x + movementVelocity.x * delta, -8, 8);
      const nextZ = THREE.MathUtils.clamp(camera.position.z + movementVelocity.y * delta, -4.45, 4.45);
      const collides = (x: number, z: number) => obstacles.some(([ox, oz, hx, hz]) => Math.abs(x - ox) < hx + 0.23 && Math.abs(z - oz) < hz + 0.23);
      if (!collides(nextX, camera.position.z)) camera.position.x = nextX;
      else movementVelocity.x = 0;
      if (!collides(camera.position.x, nextZ)) camera.position.z = nextZ;
      else movementVelocity.y = 0;
      camera.position.y = 1.63 + (moving ? Math.sin(elapsed * 8) * Math.min(movementVelocity.length() * 0.0048, 0.018) : 0);
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;
      if (moving !== wasMoving) {
        wasMoving = moving;
        onMove(moving);
      }
      renderer.render(scene, camera);
    };
    animate();
    onReady();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("pointerup", pointerUp);
      renderer.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          if (Array.isArray(object.material)) object.material.forEach((entry) => entry.dispose());
          else object.material.dispose();
        }
      });
      host.removeChild(renderer.domElement);
    };
  }, [onMove, onReady]);

  return <div ref={hostRef} className="scene-canvas" aria-label="Atelier de couture 3D. Utilisez WASD ou maintenez le doigt sur l’écran pour avancer ; glissez pour regarder autour de vous." />;
}
