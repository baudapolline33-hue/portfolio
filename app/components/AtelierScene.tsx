"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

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

    // A narrower lens reduces the exaggerated perspective that made the room feel like a game.
    const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 60);
    camera.position.set(0, 1.63, 3.15);
    camera.rotation.order = "YXZ";

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    host.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnvironment = new RoomEnvironment();
    const environmentTarget = pmremGenerator.fromScene(roomEnvironment, 0.04);
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = 0.32;
    roomEnvironment.dispose();
    pmremGenerator.dispose();

    const skyLight = new THREE.HemisphereLight(0xfffdf9, 0xd3d1ca, 1.15);
    scene.add(skyLight);
    const sun = new THREE.DirectionalLight(0xfffcf6, 1.55);
    sun.position.set(-4, 8, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -9;
    sun.shadow.camera.right = 9;
    sun.shadow.camera.top = 9;
    sun.shadow.camera.bottom = -9;
    sun.shadow.bias = -0.00025;
    sun.shadow.radius = 7;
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
    function roundedBox(parent: THREE.Object3D, size: [number, number, number], pos: [number, number, number], mat: THREE.Material, radius = 0.035) {
      const maxRadius = Math.min(size[0], size[1], size[2]) * 0.45;
      const geometry = new RoundedBoxGeometry(...size, 4, Math.min(radius, maxRadius));
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(...pos);
      mesh.castShadow = true;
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

    // Warm oak chevron parquet, drawn as individual pointe-de-Hongrie boards.
    const parquetCanvas = document.createElement("canvas");
    parquetCanvas.width = 2048;
    parquetCanvas.height = 1200;
    const parquetContext = parquetCanvas.getContext("2d");
    if (parquetContext) {
      parquetContext.fillStyle = "#a97950";
      parquetContext.fillRect(0, 0, parquetCanvas.width, parquetCanvas.height);
      const boardLength = 78;
      const boardWidth = 14;
      const diagonal = boardLength / Math.sqrt(2);
      const inset = boardWidth / Math.sqrt(2);
      const woodTones = ["#ad8058", "#b3835a", "#a5754d", "#b78961", "#a97a52"];
      const drawBoard = (points: [number, number][], tone: string, seed: number) => {
        parquetContext!.beginPath();
        parquetContext!.moveTo(points[0][0], points[0][1]);
        for (const point of points.slice(1)) parquetContext!.lineTo(point[0], point[1]);
        parquetContext!.closePath();
        parquetContext!.fillStyle = tone;
        parquetContext!.fill();
        parquetContext!.strokeStyle = "rgba(88, 52, 29, .52)";
        parquetContext!.lineWidth = 1.3;
        parquetContext!.stroke();
        parquetContext!.save();
        parquetContext!.clip();
        parquetContext!.strokeStyle = seed % 2 ? "rgba(242, 207, 165, .20)" : "rgba(90, 52, 29, .14)";
        parquetContext!.lineWidth = 1;
        for (let grain = 0; grain < 4; grain += 1) {
          const shift = (grain + 1) * boardWidth / 5;
          parquetContext!.beginPath();
          parquetContext!.moveTo(points[0][0] + shift, points[0][1] + shift);
          parquetContext!.lineTo(points[1][0] + shift, points[1][1] + shift);
          parquetContext!.stroke();
        }
        parquetContext!.restore();
      };
      for (let y = -100, row = 0; y < parquetCanvas.height + 100; y += diagonal + inset, row += 1) {
        for (let x = -100, column = 0; x < parquetCanvas.width + 100; x += diagonal * 2, column += 1) {
          const tone = (row * 3 + column * 2) % woodTones.length;
          drawBoard([[x, y], [x - diagonal, y + diagonal], [x - diagonal + inset, y + diagonal + inset], [x + inset, y + inset]], woodTones[tone], row + column);
          drawBoard([[x, y], [x + diagonal, y + diagonal], [x + diagonal - inset, y + diagonal + inset], [x - inset, y + inset]], woodTones[(tone + 2) % woodTones.length], row + column + 1);
        }
      }
    }
    const parquetTexture = new THREE.CanvasTexture(parquetCanvas);
    parquetTexture.colorSpace = THREE.SRGBColorSpace;
    parquetTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const parquetMat = new THREE.MeshPhysicalMaterial({ map: parquetTexture, bumpMap: parquetTexture, bumpScale: 0.008, roughness: 0.58, clearcoat: 0.06, clearcoatRoughness: 0.72 });

    // Hand-laid irregular stone courses, repeated at masonry scale on the two solid walls.
    const stoneCanvas = document.createElement("canvas");
    stoneCanvas.width = 1200;
    stoneCanvas.height = 480;
    const stoneContext = stoneCanvas.getContext("2d");
    if (stoneContext) {
      stoneContext.fillStyle = "#514e47";
      stoneContext.fillRect(0, 0, stoneCanvas.width, stoneCanvas.height);
      const stones = ["#77736a", "#8a8479", "#69665e", "#999184", "#726d64", "#817a6e", "#5f5c55"];
      const noise = (seed: number) => {
        const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
        return value - Math.floor(value);
      };
      for (let row = -1; row < 14; row += 1) {
        const y = row * 40;
        const offset = Math.abs(row % 2) * 60;
        for (let column = -2; column < 12; column += 1) {
          const seed = row * 31 + column * 7;
          const x = column * 120 + offset;
          const width = 103 + noise(seed) * 15;
          const height = 33 + noise(seed + 3) * 6;
          const top = y + 3 + noise(seed + 5) * 3;
          stoneContext.beginPath();
          stoneContext.moveTo(x + 3, top + noise(seed + 1) * 2);
          stoneContext.lineTo(x + width * 0.28, top - 1 + noise(seed + 2) * 3);
          stoneContext.lineTo(x + width * 0.56, top + noise(seed + 4) * 2);
          stoneContext.lineTo(x + width - 2, top + 2 + noise(seed + 6) * 2);
          stoneContext.lineTo(x + width - 1 + noise(seed + 8) * 2, top + height * 0.48);
          stoneContext.lineTo(x + width - 4, top + height - 2);
          stoneContext.lineTo(x + width * 0.62, top + height + noise(seed + 9) * 2);
          stoneContext.lineTo(x + width * 0.3, top + height - 1);
          stoneContext.lineTo(x + 2, top + height - 3);
          stoneContext.closePath();
          stoneContext.fillStyle = stones[Math.floor(noise(seed + 11) * stones.length)];
          stoneContext.fill();
          stoneContext.strokeStyle = "#48453f";
          stoneContext.lineWidth = 3;
          stoneContext.stroke();
          stoneContext.save();
          stoneContext.clip();
          stoneContext.strokeStyle = "rgba(220, 211, 194, .13)";
          stoneContext.lineWidth = 1.5;
          for (let mark = 0; mark < 4; mark += 1) {
            const markX = x + noise(seed + 20 + mark) * width;
            const markY = top + noise(seed + 25 + mark) * height;
            stoneContext.beginPath();
            stoneContext.moveTo(markX, markY);
            stoneContext.lineTo(markX + 8 + noise(seed + 30 + mark) * 12, markY - 1 + noise(seed + 35 + mark) * 3);
            stoneContext.stroke();
          }
          stoneContext.restore();
        }
      }
    }
    const makeStoneMaterial = (repeatX: number) => {
      const map = new THREE.CanvasTexture(stoneCanvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(repeatX, 1.2);
      map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.045, roughness: 0.96 });
    };
    const frontStone = makeStoneMaterial(2.42);
    const rightStone = makeStoneMaterial(1.45);

    const worktopCanvas = document.createElement("canvas");
    worktopCanvas.width = 1024;
    worktopCanvas.height = 512;
    const worktopContext = worktopCanvas.getContext("2d");
    if (worktopContext) {
      worktopContext.fillStyle = "#8c613f";
      worktopContext.fillRect(0, 0, worktopCanvas.width, worktopCanvas.height);
      for (let grain = 0; grain < 230; grain += 1) {
        const y = grain * 2.3;
        const shade = grain % 3 === 0 ? "rgba(54, 29, 16, .11)" : "rgba(232, 190, 139, .08)";
        worktopContext.beginPath();
        worktopContext.moveTo(0, y);
        worktopContext.bezierCurveTo(240, y + Math.sin(grain * 0.6) * 5, 720, y + Math.cos(grain * 0.38) * 6, 1024, y + Math.sin(grain * 0.2) * 4);
        worktopContext.strokeStyle = shade;
        worktopContext.lineWidth = grain % 11 === 0 ? 2 : 1;
        worktopContext.stroke();
      }
      for (const [x, y] of [[188, 143], [744, 360], [488, 78]]) {
        worktopContext.beginPath();
        worktopContext.ellipse(x, y, 34, 7, 0.02, 0, Math.PI * 2);
        worktopContext.strokeStyle = "rgba(61, 34, 20, .2)";
        worktopContext.lineWidth = 2;
        worktopContext.stroke();
      }
    }
    const worktopTexture = new THREE.CanvasTexture(worktopCanvas);
    worktopTexture.colorSpace = THREE.SRGBColorSpace;
    worktopTexture.wrapS = THREE.RepeatWrapping;
    worktopTexture.wrapT = THREE.RepeatWrapping;
    worktopTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const tableWood = new THREE.MeshPhysicalMaterial({ map: worktopTexture, bumpMap: worktopTexture, bumpScale: 0.006, roughness: 0.56, clearcoat: 0.05, clearcoatRoughness: 0.68 });

    const plasterCanvas = document.createElement("canvas");
    plasterCanvas.width = 512;
    plasterCanvas.height = 512;
    const plasterContext = plasterCanvas.getContext("2d");
    if (plasterContext) {
      plasterContext.fillStyle = "#eeeae2";
      plasterContext.fillRect(0, 0, 512, 512);
      for (let patch = 0; patch < 2400; patch += 1) {
        const x = (patch * 73) % 512;
        const y = (patch * 193) % 512;
        const radius = 1 + (patch % 5);
        plasterContext.beginPath();
        plasterContext.ellipse(x, y, radius * 2.4, radius, (patch % 9) * 0.2, 0, Math.PI * 2);
        plasterContext.fillStyle = patch % 2 ? "rgba(255,255,255,.055)" : "rgba(139,126,108,.035)";
        plasterContext.fill();
      }
    }
    const plasterTexture = new THREE.CanvasTexture(plasterCanvas);
    plasterTexture.colorSpace = THREE.SRGBColorSpace;
    plasterTexture.wrapS = THREE.RepeatWrapping;
    plasterTexture.wrapT = THREE.RepeatWrapping;
    plasterTexture.repeat.set(2.4, 1.3);
    const plasterMat = new THREE.MeshStandardMaterial({ map: plasterTexture, bumpMap: plasterTexture, bumpScale: 0.012, roughness: 0.91 });

    const textileCanvas = document.createElement("canvas");
    textileCanvas.width = 1024;
    textileCanvas.height = 1024;
    const textileContext = textileCanvas.getContext("2d");
    if (textileContext) {
      textileContext.fillStyle = "#e9e3d8";
      textileContext.fillRect(0, 0, 1024, 1024);
      for (let thread = 0; thread < 1024; thread += 1) {
        const opacity = 0.018 + (thread % 4) * 0.006;
        textileContext.strokeStyle = thread % 2 ? `rgba(255,255,255,${opacity})` : `rgba(112,98,79,${opacity})`;
        textileContext.lineWidth = thread % 6 === 0 ? 1.4 : 0.7;
        textileContext.beginPath();
        textileContext.moveTo(thread, 0);
        textileContext.lineTo(thread + Math.sin(thread * 0.14) * 1.2, 1024);
        textileContext.stroke();
        textileContext.beginPath();
        textileContext.moveTo(0, thread);
        textileContext.lineTo(1024, thread + Math.cos(thread * 0.17) * 1.2);
        textileContext.stroke();
      }
    }
    const textileTexture = new THREE.CanvasTexture(textileCanvas);
    textileTexture.colorSpace = THREE.SRGBColorSpace;
    textileTexture.wrapS = THREE.RepeatWrapping;
    textileTexture.wrapT = THREE.RepeatWrapping;
    textileTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const textileMat = new THREE.MeshPhysicalMaterial({ map: textileTexture, bumpMap: textileTexture, bumpScale: 0.004, roughness: 0.94, sheen: 0.28, sheenRoughness: 0.86, sheenColor: 0xe7dfd1, side: THREE.DoubleSide });

    const fabricPatch = (parent: THREE.Object3D, size: [number, number], position: [number, number, number], seed: number) => {
      const geometry = new THREE.PlaneGeometry(size[0], size[1], 24, 24);
      const vertices = geometry.attributes.position;
      for (let index = 0; index < vertices.count; index += 1) {
        const x = vertices.getX(index);
        const y = vertices.getY(index);
        vertices.setZ(index, 0.005 * Math.sin(x * 28 + seed) * Math.cos(y * 19 - seed) + 0.0025 * Math.sin(y * 41 + seed));
      }
      geometry.computeVertexNormals();
      const fabric = new THREE.Mesh(geometry, textileMat);
      fabric.rotation.x = -Math.PI / 2;
      fabric.position.set(...position);
      fabric.castShadow = true;
      fabric.receiveShadow = true;
      parent.add(fabric);
      return fabric;
    };

    // The room stays closed on four sides; the rear wall has six tall French windows.
    // A clean oval opening is cut into the right stone wall for the recessed light.
    const recessedLightZ = -2.4;
    const recessedLightY = 2.59;
    const rightWallShape = new THREE.Shape();
    rightWallShape.moveTo(-5.08, 0);
    rightWallShape.lineTo(5.08, 0);
    rightWallShape.lineTo(5.08, 5.4);
    rightWallShape.lineTo(-5.08, 5.4);
    rightWallShape.closePath();
    const lightOpening = new THREE.Path();
    lightOpening.absellipse(recessedLightZ, recessedLightY, 0.96, 1.54, 0, Math.PI * 2, true);
    lightOpening.closePath();
    rightWallShape.holes.push(lightOpening);
    const rightWallGeometry = new THREE.ExtrudeGeometry(rightWallShape, { depth: 0.18, bevelEnabled: false, curveSegments: 32 });
    const rightWall = new THREE.Mesh(rightWallGeometry, rightStone);
    rightWall.position.set(8.67, 0, 0);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    scene.add(rightWall);
    box(scene, [17, 0.12, 10], [0, -0.07, 0], parquetMat, false);
    box(scene, [17.16, 5.4, 0.18], [0, 2.65, 5.08], frontStone, false);
    box(scene, [0.18, 5.4, 10.16], [-8.58, 2.65, 0], plasterMat, false);
    const windowCenters = [-6.875, -4.125, -1.375, 1.375, 4.125, 6.875];
    const windowWidth = 2.1;
    const windowBottom = 0.6;
    const windowTop = 4.78;
    const windowHeight = windowTop - windowBottom;
    let wallCursor = -8.58;
    for (const center of windowCenters) {
      const openingLeft = center - windowWidth / 2;
      const pierWidth = openingLeft - wallCursor;
      if (pierWidth > 0) box(scene, [pierWidth, 5.4, 0.18], [wallCursor + pierWidth / 2, 2.65, -5.08], plasterMat, false);
      wallCursor = center + windowWidth / 2;
    }
    const lastPier = 8.58 - wallCursor;
    if (lastPier > 0) box(scene, [lastPier, 5.4, 0.18], [wallCursor + lastPier / 2, 2.65, -5.08], plasterMat, false);
    box(scene, [17.16, 0.6, 0.18], [0, 0.3, -5.08], plasterMat, false);
    box(scene, [17.16, 5.4 - windowTop, 0.18], [0, windowTop + (5.4 - windowTop) / 2, -5.08], plasterMat, false);

    const trimMat = material(0xe4d9c7, 0.66);
    const brass = new THREE.MeshStandardMaterial({ color: 0x9a8058, roughness: 0.48, metalness: 0.54 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x181a19, roughness: 0.38, metalness: 0.24 });
    const windowGlass = new THREE.MeshPhysicalMaterial({ color: 0xb9d8ed, roughness: 0.08, metalness: 0.01, transmission: 0.82, thickness: 0.012, emissive: 0xa2c8e5, emissiveIntensity: 0.035, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    const heavyCurtainMat = new THREE.MeshPhysicalMaterial({ color: 0x70675e, map: textileTexture, bumpMap: textileTexture, bumpScale: 0.009, roughness: 0.96, sheen: 0.4, sheenRoughness: 0.88, sheenColor: 0xb6a895, side: THREE.DoubleSide });
    const sheerCurtainMat = new THREE.MeshPhysicalMaterial({ color: 0xf8f6f0, map: textileTexture, bumpMap: textileTexture, bumpScale: 0.002, roughness: 0.98, transmission: 0.32, thickness: 0.003, transparent: true, opacity: 0.58, depthWrite: false, side: THREE.DoubleSide });
    const makeCurtainGeometry = (
      topCenterX: number,
      topWidth: number,
      top: number,
      bottom: number,
      z: number,
      phase: number,
      pull?: { y: number; centerX: number; width: number; bottomCenterX: number; bottomWidth: number },
    ) => {
      const columns = 40;
      const rows = 56;
      const positions = new Float32Array((columns + 1) * (rows + 1) * 3);
      const uvs = new Float32Array((columns + 1) * (rows + 1) * 2);
      const indices: number[] = [];
      for (let row = 0; row <= rows; row += 1) {
        const v = row / rows;
        const baseY = top - (top - bottom) * v;
        const pinch = pull ? Math.exp(-Math.pow((baseY - pull.y) / 0.2, 2)) : 0;
        let centerAtRow = topCenterX;
        let widthAtRow = topWidth;
        if (pull && baseY >= pull.y) {
          const progress = THREE.MathUtils.clamp((top - baseY) / (top - pull.y), 0, 1);
          const drift = progress * progress * (3 - 2 * progress);
          const gather = THREE.MathUtils.clamp((progress - 0.64) / 0.36, 0, 1);
          const gatherCurve = gather * gather * (3 - 2 * gather);
          centerAtRow = THREE.MathUtils.lerp(topCenterX, pull.centerX, drift);
          widthAtRow = THREE.MathUtils.lerp(topWidth, pull.width, gatherCurve);
        } else if (pull) {
          const progress = THREE.MathUtils.clamp((pull.y - baseY) / (pull.y - bottom), 0, 1);
          const settle = THREE.MathUtils.clamp(progress / 0.18, 0, 1);
          const settleCurve = settle * settle * (3 - 2 * settle);
          centerAtRow = THREE.MathUtils.lerp(pull.centerX, pull.bottomCenterX, progress * progress * (3 - 2 * progress));
          widthAtRow = THREE.MathUtils.lerp(pull.width, pull.bottomWidth, settleCurve);
        }
        const hemWave = Math.pow(v, 12) * Math.sin(phase + 4 * Math.PI * v) * 0.035;
        for (let column = 0; column <= columns; column += 1) {
          const u = column / columns;
          const index = row * (columns + 1) + column;
          const pleat = Math.cos(u * Math.PI * 18 + phase) * (0.03 + 0.012 * pinch)
            + Math.cos(u * Math.PI * 34 + phase * 0.7) * 0.009;
          const x = centerAtRow + (u - 0.5) * widthAtRow + Math.sin(u * Math.PI * 8 + phase) * 0.018;
          const y = baseY + hemWave;
          const foldZ = z + pleat + Math.sin(v * Math.PI * 2 + phase) * 0.007 + Math.pow(v, 6) * Math.sin(u * Math.PI * 10 + phase) * 0.018;
          positions[index * 3] = x;
          positions[index * 3 + 1] = y;
          positions[index * 3 + 2] = foldZ;
          uvs[index * 2] = u * 1.6;
          uvs[index * 2 + 1] = v * 1.6;
          if (row < rows && column < columns) {
            const a = index;
            const b = index + columns + 1;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    };
    for (const center of windowCenters) {
      box(scene, [windowWidth, windowHeight, 0.035], [center, (windowBottom + windowTop) / 2, -4.96], windowGlass, false);
      for (const x of [center - windowWidth / 2, center, center + windowWidth / 2]) {
        box(scene, [x === center ? 0.055 : 0.09, windowHeight + 0.08, 0.1], [x, (windowBottom + windowTop) / 2, -4.87], frameMat, false);
      }
      for (const y of [windowBottom, 1.88, 3.23, windowTop]) {
        box(scene, [windowWidth + 0.08, y === windowBottom || y === windowTop ? 0.1 : 0.06, 0.1], [center, y, -4.87], frameMat, false);
      }
      box(scene, [windowWidth + 0.34, 0.14, 0.28], [center, windowBottom - 0.04, -4.84], trimMat);
      for (const side of [-1, 1]) {
        const casingX = center + side * (windowWidth / 2 + 0.1);
        box(scene, [0.07, windowHeight + 0.24, 0.14], [casingX, (windowBottom + windowTop) / 2, -4.82], trimMat, false);
        box(scene, [0.2, 0.12, 0.18], [casingX, windowTop + 0.08, -4.81], trimMat, false);
        box(scene, [0.18, 0.12, 0.18], [casingX, windowBottom - 0.08, -4.81], trimMat, false);
      }
      box(scene, [windowWidth + 0.4, 0.1, 0.16], [center, windowTop + 0.12, -4.82], trimMat, false);
      // French wrought-iron balcony rail, visible just beyond the lower window sash.
      const balconyZ = -5.38;
      const railY = 1.17;
      rod(scene, new THREE.Vector3(center - 1.03, 0.72, balconyZ), new THREE.Vector3(center + 1.03, 0.72, balconyZ), 0.027, frameMat, 8);
      rod(scene, new THREE.Vector3(center - 1.03, railY, balconyZ), new THREE.Vector3(center + 1.03, railY, balconyZ), 0.035, frameMat, 8);
      for (let bar = 0; bar <= 8; bar += 1) {
        const x = center - 1.02 + bar * 0.255;
        rod(scene, new THREE.Vector3(x, 0.73, balconyZ), new THREE.Vector3(x, railY, balconyZ), 0.018, frameMat, 8);
      }
      for (const side of [-1, 1]) {
        const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 20, Math.PI), frameMat);
        scroll.position.set(center + side * 0.52, 0.96, balconyZ);
        scroll.rotation.z = side === -1 ? Math.PI : 0;
        scene.add(scroll);
      }
    }
    for (let index = 0; index < windowCenters.length - 1; index += 1) {
      const pilasterX = (windowCenters[index] + windowCenters[index + 1]) / 2;
      box(scene, [0.13, 3.92, 0.16], [pilasterX, 2.68, -4.81], trimMat, false);
      box(scene, [0.25, 0.12, 0.2], [pilasterX, 4.7, -4.8], brass, false);
      box(scene, [0.22, 0.12, 0.2], [pilasterX, 0.72, -4.8], brass, false);
    }

    // Small plaster panels and layered cornices bring the classical Parisian room into focus.
    for (const side of [-1]) {
      const wallX = side * 8.46;
      box(scene, [0.12, 0.2, 10.16], [wallX, 0.14, 0], trimMat, false);
      box(scene, [0.12, 0.08, 10.16], [wallX, 1.02, 0], trimMat, false);
      box(scene, [0.12, 0.12, 10.16], [wallX, 5.02, 0], trimMat, false);
      for (let panel = 0; panel < 6; panel += 1) {
        const z = -4.15 + panel * 1.66;
        const panelMat = panel % 2 ? mats.chalk : mats.white;
        box(scene, [0.035, 2.68, 0.035], [wallX, 2.5, z - 0.68], trimMat, false);
        box(scene, [0.035, 2.68, 0.035], [wallX, 2.5, z + 0.68], trimMat, false);
        box(scene, [0.035, 0.035, 1.36], [wallX, 1.16, z], trimMat, false);
        box(scene, [0.035, 0.035, 1.36], [wallX, 3.84, z], trimMat, false);
        box(scene, [0.018, 2.52, 1.28], [wallX + side * 0.012, 2.5, z], panelMat, false);
      }
    }
    for (const z of [-4.94, 4.94]) {
      box(scene, [17.16, 0.2, 0.08], [0, 0.12, z], trimMat, false);
      box(scene, [17.16, 0.12, 0.08], [0, 5.05, z], trimMat, false);
    }

    // Replace the previous curtain treatment with full-height sheers and two swept, floor-length drapes.
    const curtainTop = windowTop + 0.04;
    for (let index = 0; index < windowCenters.length; index += 1) {
      const center = windowCenters[index];
      const left = center - windowWidth / 2;
      const right = center + windowWidth / 2;
      const sheerZ = -4.76;
      const heavyZ = -4.57;
      rod(scene, new THREE.Vector3(left - 0.04, curtainTop + 0.015, sheerZ), new THREE.Vector3(right + 0.04, curtainTop + 0.015, sheerZ), 0.006, mats.metal, 8);
      rod(scene, new THREE.Vector3(left - 0.08, curtainTop + 0.045, heavyZ), new THREE.Vector3(right + 0.08, curtainTop + 0.045, heavyZ), 0.011, frameMat, 8);
      for (const side of [-1, 1]) {
        const sheer = new THREE.Mesh(makeCurtainGeometry(center + side * 0.55, 1.12, curtainTop, 0.02, sheerZ, index * 0.81 + side * 0.9), sheerCurtainMat);
        sheer.castShadow = false;
        sheer.receiveShadow = true;
        scene.add(sheer);

        const topCenter = center + side * 0.62;
        const tieCenter = center + side * 0.91;
        const drape = new THREE.Mesh(makeCurtainGeometry(topCenter, 1.12, curtainTop, 0.01, heavyZ, index * 0.93 + side * 1.2, {
          y: 1.42,
          centerX: tieCenter,
          width: 0.16,
          bottomCenterX: tieCenter,
          bottomWidth: 0.58,
        }), heavyCurtainMat);
        drape.castShadow = true;
        drape.receiveShadow = true;
        scene.add(drape);
      }
    }

    // Parisian limestone façades, slate mansard roofs and tall blue-grey windows beyond the glass.
    const facadeMaterials = [material(0xd7c9b2, 0.92), material(0xe2d6c3, 0.9), material(0xcbbca8, 0.92), material(0xd9cbb8, 0.9)];
    const facadeStone = material(0xe9dfd0, 0.84);
    const facadeGlass = new THREE.MeshStandardMaterial({ color: 0x71899a, roughness: 0.2, metalness: 0.08 });
    const slateRoof = material(0x545e60, 0.76);
    const buildings = [
      { x: -11, width: 8, height: 8.3 },
      { x: -3, width: 8, height: 8.8 },
      { x: 5, width: 8, height: 8.45 },
      { x: 13, width: 8, height: 8.2 },
    ];
    for (let index = 0; index < buildings.length; index += 1) {
      const building = buildings[index];
      const faceZ = -10.8;
      const left = building.x - building.width / 2;
      box(scene, [building.width, building.height, 0.38], [building.x, building.height / 2 - 0.02, faceZ], facadeMaterials[index], false);
      for (const y of [0.32, 1.23, 3.05, 4.88, 6.7]) {
        box(scene, [building.width + 0.08, 0.11, 0.52], [building.x, y, faceZ + 0.22], facadeStone, false);
      }
      for (let floor = 0; floor < 4; floor += 1) {
        const y = 1.75 + floor * 1.48;
        for (const offset of [-2.7, -0.9, 0.9, 2.7]) {
          box(scene, [0.73, 1.04, 0.045], [building.x + offset, y, faceZ + 0.225], facadeGlass, false);
          for (const frameX of [building.x + offset - 0.4, building.x + offset + 0.4]) {
            box(scene, [0.07, 1.12, 0.07], [frameX, y, faceZ + 0.26], facadeStone, false);
          }
          for (const frameY of [y - 0.56, y + 0.56]) {
            box(scene, [0.86, 0.07, 0.07], [building.x + offset, frameY, faceZ + 0.26], facadeStone, false);
          }
          box(scene, [0.06, 1.02, 0.065], [building.x + offset, y, faceZ + 0.27], facadeStone, false);
          box(scene, [0.92, 0.055, 0.24], [building.x + offset, y - 0.58, faceZ + 0.36], facadeStone, false);
        }
      }
      box(scene, [building.width + 0.3, 0.22, 0.6], [building.x, building.height, faceZ + 0.02], facadeStone, false);
      const roofShape = new THREE.Shape();
      roofShape.moveTo(0, 0);
      roofShape.lineTo(0.5, 0.68);
      roofShape.lineTo(building.width * 0.28, 0.68);
      roofShape.lineTo(building.width * 0.5, 1.45);
      roofShape.lineTo(building.width * 0.72, 0.68);
      roofShape.lineTo(building.width - 0.5, 0.68);
      roofShape.lineTo(building.width, 0);
      roofShape.closePath();
      const roof = new THREE.Mesh(new THREE.ShapeGeometry(roofShape), slateRoof);
      roof.position.set(left, building.height + 0.08, faceZ + 0.25);
      roof.material.side = THREE.DoubleSide;
      scene.add(roof);
    }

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

    // The oval diffuser is recessed just behind the stone surface, with no decorative surround.
    const nicheBackingShape = new THREE.Shape();
    nicheBackingShape.absellipse(recessedLightZ, recessedLightY, 0.96, 1.54, 0, Math.PI * 2, false);
    nicheBackingShape.closePath();
    const nicheBacking = new THREE.Mesh(
      new THREE.ShapeGeometry(nicheBackingShape, 32),
      new THREE.MeshStandardMaterial({ color: 0x33262b, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide }),
    );
    nicheBacking.position.set(8.57, 0, 0);
    nicheBacking.rotation.y = -Math.PI / 2;
    nicheBacking.receiveShadow = true;
    scene.add(nicheBacking);

    const lightCanvas = document.createElement("canvas");
    lightCanvas.width = 512;
    lightCanvas.height = 768;
    const lightContext = lightCanvas.getContext("2d");
    if (lightContext) {
      const lens = lightContext.createRadialGradient(256, 370, 28, 256, 370, 360);
      lens.addColorStop(0, "#c84ce8");
      lens.addColorStop(0.42, "#ef329e");
      lens.addColorStop(0.78, "#fa536e");
      lens.addColorStop(1, "#ffb56f");
      lightContext.fillStyle = lens;
      lightContext.fillRect(0, 0, 512, 768);
    }
    const lightTexture = new THREE.CanvasTexture(lightCanvas);
    lightTexture.colorSpace = THREE.SRGBColorSpace;
    const lensMaterial = new THREE.MeshBasicMaterial({ map: lightTexture, side: THREE.DoubleSide, toneMapped: false });
    const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 64), lensMaterial);
    lensMesh.position.set(8.535, recessedLightY, recessedLightZ);
    lensMesh.rotation.y = -Math.PI / 2;
    lensMesh.scale.set(0.94, 1.52, 1);
    scene.add(lensMesh);

    // Brass-and-glass wall lights add the warm notes from the reference atelier.
    const sconceGlass = new THREE.MeshStandardMaterial({ color: 0xfff2dc, roughness: 0.3, emissive: 0xffd8a6, emissiveIntensity: 0.38, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      for (const z of [-2.4, 1.65]) {
        // The right-wall sconce at this point is replaced by the recessed light above.
        if (side === 1 && z === recessedLightZ) continue;
        const x = side * 8.38;
        rod(scene, new THREE.Vector3(x, 3.08, z), new THREE.Vector3(x - side * 0.25, 3.08, z), 0.026, brass);
        rod(scene, new THREE.Vector3(x - side * 0.25, 3.08, z), new THREE.Vector3(x - side * 0.29, 3.34, z), 0.022, brass);
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.21, 0.31, 16), sconceGlass);
        shade.position.set(x - side * 0.29, 3.51, z);
        shade.rotation.z = Math.PI / 2;
        scene.add(shade);
        const glow = new THREE.PointLight(0xffe4c4, 0.2, 4, 2);
        glow.position.set(x - side * 0.45, 3.55, z);
        scene.add(glow);
      }
    }

    // A six-by-five-metre, 30 m² corner room enclosed by glazed forged-iron screens.
    const iron = new THREE.MeshStandardMaterial({ color: 0x242522, roughness: 0.34, metalness: 0.58 });
    const partitionGlass = new THREE.MeshPhysicalMaterial({ color: 0xd8e5eb, roughness: 0.08, metalness: 0.02, transmission: 0.76, thickness: 0.025, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
    const partitionHeight = 3.5;
    const partitionTop = partitionHeight + 0.08;
    const partitionY = partitionHeight / 2;
    // The 30 m² glazed room now occupies the opposite front corner, against the two solid walls.
    box(scene, [0.035, partitionHeight, 5], [2.58, partitionY, 2.58], partitionGlass, false);
    box(scene, [3, partitionHeight, 0.035], [4.08, partitionY, 0.08], partitionGlass, false);
    box(scene, [1.8, partitionHeight, 0.035], [7.68, partitionY, 0.08], partitionGlass, false);
    for (const z of [0.08, 0.88, 1.68, 2.48, 3.28, 4.08, 4.88, 5.08]) {
      rod(scene, new THREE.Vector3(2.58, 0.05, z), new THREE.Vector3(2.58, partitionTop, z), 0.026, iron, 8);
    }
    for (const y of [0.08, 1.78, partitionTop]) {
      rod(scene, new THREE.Vector3(2.58, y, 0.08), new THREE.Vector3(2.58, y, 5.08), 0.032, iron, 8);
      rod(scene, new THREE.Vector3(2.58, y, 0.08), new THREE.Vector3(5.58, y, 0.08), 0.032, iron, 8);
      rod(scene, new THREE.Vector3(6.78, y, 0.08), new THREE.Vector3(8.58, y, 0.08), 0.032, iron, 8);
    }
    for (const x of [2.58, 3.4, 4.3, 5.2, 5.58, 6.78, 7.6, 8.58]) {
      rod(scene, new THREE.Vector3(x, 0.05, 0.08), new THREE.Vector3(x, partitionTop, 0.08), 0.026, iron, 8);
    }
    for (const x of [2.58, 8.58]) rod(scene, new THREE.Vector3(x, 0.05, 0.08), new THREE.Vector3(x, partitionTop, 0.08), 0.04, iron, 8);
    rod(scene, new THREE.Vector3(2.58, 0.05, 0.08), new THREE.Vector3(2.58, 0.05, 5.08), 0.045, iron, 8);
    rod(scene, new THREE.Vector3(2.58, partitionTop, 0.08), new THREE.Vector3(2.58, partitionTop, 5.08), 0.045, iron, 8);
    for (const [x1, x2] of [[2.58, 5.58], [6.78, 8.58]]) {
      rod(scene, new THREE.Vector3(x1, 0.05, 0.08), new THREE.Vector3(x2, 0.05, 0.08), 0.045, iron, 8);
      rod(scene, new THREE.Vector3(x1, partitionTop, 0.08), new THREE.Vector3(x2, partitionTop, 0.08), 0.045, iron, 8);
    }

    // A quiet atelier with empty walkways and several vintage sewing stations.
    const machineEnamel = new THREE.MeshPhysicalMaterial({ color: 0x242522, roughness: 0.26, metalness: 0.48, clearcoat: 0.34, clearcoatRoughness: 0.28 });
    const stationPositions = [
      { x: -6.05, z: -2.8, rotation: 0 },
      { x: -3.28, z: -2.8, rotation: 0 },
      { x: -6.45, z: 1.75, rotation: Math.PI / 2 },
      { x: -3.55, z: 1.75, rotation: Math.PI / 2 },
    ];
    for (const station of stationPositions) {
      const workbench = new THREE.Group();
      workbench.position.set(station.x, 0, station.z);
      workbench.rotation.y = station.rotation;
      scene.add(workbench);
      roundedBox(workbench, [1.72, 0.12, 0.9], [0, 0.94, 0], tableWood, 0.045);
      roundedBox(workbench, [1.56, 0.12, 0.78], [0, 0.8, 0], tableWood, 0.035);
      for (const x of [-0.73, 0.73]) {
        for (const z of [-0.34, 0.34]) roundedBox(workbench, [0.055, 0.79, 0.055], [x, 0.41, z], frameMat, 0.022);
        rod(workbench, new THREE.Vector3(x, 0.16, -0.34), new THREE.Vector3(x, 0.16, 0.34), 0.025, frameMat, 8);
      }
      const treadle = roundedBox(workbench, [0.72, 0.035, 0.34], [0, 0.27, 0], frameMat, 0.016);
      treadle.rotation.x = -0.08;

      const sewingMachine = new THREE.Group();
      sewingMachine.position.set(-0.18, 0, -0.02);
      workbench.add(sewingMachine);
      roundedBox(sewingMachine, [0.84, 0.08, 0.4], [0, 1.04, 0], machineEnamel, 0.04);
      const machineProfile = new THREE.Shape();
      machineProfile.moveTo(-0.4, 0.02);
      machineProfile.lineTo(-0.4, 0.43);
      machineProfile.quadraticCurveTo(-0.4, 0.65, -0.2, 0.65);
      machineProfile.lineTo(0.35, 0.65);
      machineProfile.quadraticCurveTo(0.47, 0.65, 0.47, 0.53);
      machineProfile.lineTo(0.47, 0.48);
      machineProfile.lineTo(-0.08, 0.48);
      machineProfile.lineTo(-0.08, 0.15);
      machineProfile.lineTo(0.42, 0.15);
      machineProfile.lineTo(0.42, 0.04);
      machineProfile.quadraticCurveTo(0.42, 0, 0.34, 0);
      machineProfile.closePath();
      const machineBody = new THREE.Mesh(new THREE.ExtrudeGeometry(machineProfile, { depth: 0.2, steps: 1, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.018, bevelThickness: 0.018 }), machineEnamel);
      machineBody.geometry.translate(0, 1.04, -0.1);
      machineBody.castShadow = true;
      machineBody.receiveShadow = true;
      sewingMachine.add(machineBody);
      rod(sewingMachine, new THREE.Vector3(0.27, 1.56, 0.13), new THREE.Vector3(0.27, 1.12, 0.13), 0.011, mats.metal, 8);
      roundedBox(sewingMachine, [0.18, 0.07, 0.04], [0.27, 1.14, 0.15], brass, 0.018);
      cylinder(sewingMachine, 0.07, 0.07, 0.09, [0.26, 1.77, -0.02], brass, 24);
      cylinder(sewingMachine, 0.024, 0.024, 0.07, [0.26, 1.85, -0.02], mats.metal, 20);
      cylinder(sewingMachine, 0.09, 0.09, 0.04, [-0.46, 1.38, 0.07], brass, 24).rotation.x = Math.PI / 2;
      sphere(sewingMachine, [0.025, 0.025, 0.025], [0.22, 1.35, 0.115], brass);
      // Fine cloth samples, thread and shears give each machine a believable working context.
      fabricPatch(workbench, [0.4, 0.34], [0.55, 1.014, 0.02], station.x * 7);
      const threadColors = [0x9a6751, 0x87908a, 0xc3a77b, 0x6f777d, 0xa08887, 0xd0c7b5];
      const thread = new THREE.MeshStandardMaterial({ color: threadColors[Math.abs(Math.round(station.x * 10)) % threadColors.length], roughness: 0.96 });
      cylinder(workbench, 0.043, 0.036, 0.115, [0.66, 1.075, -0.3], thread, 18);
      cylinder(workbench, 0.052, 0.052, 0.016, [0.66, 1.016, -0.3], brass, 18);
      cylinder(workbench, 0.052, 0.052, 0.016, [0.66, 1.134, -0.3], brass, 18);
      if (Math.round(station.x * 10) % 2 === 0) {
        const shears = new THREE.Group();
        shears.position.set(0.27, 1.018, -0.26);
        workbench.add(shears);
        for (const offset of [-0.052, 0.052]) {
          const handle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 6, 18), mats.metal);
          handle.position.set(-0.08, 0, offset);
          handle.rotation.x = Math.PI / 2;
          shears.add(handle);
        }
        rod(shears, new THREE.Vector3(-0.03, 0, -0.04), new THREE.Vector3(0.21, 0, 0.035), 0.008, mats.metal, 8);
        rod(shears, new THREE.Vector3(-0.03, 0, 0.04), new THREE.Vector3(0.21, 0, -0.035), 0.008, mats.metal, 8);
      }

      const stool = new THREE.Group();
      stool.position.set(0.05, 0, 0.88);
      workbench.add(stool);
      cylinder(stool, 0.28, 0.3, 0.12, [0, 0.67, 0], tableWood, 24);
      cylinder(stool, 0.05, 0.05, 0.57, [0, 0.34, 0], frameMat, 12);
      for (let leg = 0; leg < 4; leg += 1) {
        const angle = Math.PI / 4 + (Math.PI / 2) * leg;
        rod(stool, new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(Math.cos(angle) * 0.34, 0.04, Math.sin(angle) * 0.34), 0.025, frameMat, 8);
      }
    }

    const keys = new Set<string>();
    const obstacles: [number, number, number, number][] = [
      ...stationPositions.map(({ x, z, rotation }) => [x, z, rotation === 0 ? 1.08 : 0.64, rotation === 0 ? 0.62 : 1.08] as [number, number, number, number]),
      [2.58, 2.58, 0.16, 2.56],
      [4.08, 0.08, 1.54, 0.16],
      [7.68, 0.08, 0.94, 0.16],
    ];
    const handledKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
    let yaw = 0;
    let yawTarget = 0;
    let pitch = 0.2;
    let pitchTarget = 0.2;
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
      windowGlass.color.copy(domeTint);
      windowGlass.emissive.copy(domeTint);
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
      parquetTexture.dispose();
      worktopTexture.dispose();
      plasterTexture.dispose();
      textileTexture.dispose();
      lightTexture.dispose();
      environmentTarget.dispose();
      frontStone.map?.dispose();
      rightStone.map?.dispose();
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
