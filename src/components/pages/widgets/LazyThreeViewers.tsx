"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface ThreeObjectViewerCanvasProps {
  modelUrl?: string;
  shapePreset?: "icosahedron" | "torus" | "torusKnot" | "cube";
  color?: string;
  autoRotate?: boolean;
  heightPx?: number;
  allowZoom?: boolean;
  wireframe?: boolean;
  fallbackImageUrl?: string;
}

export function ThreeObjectViewerCanvas({
  modelUrl = "",
  shapePreset = "torusKnot",
  color = "#D5F36A",
  autoRotate = true,
  heightPx = 360,
  allowZoom = true,
  wireframe = false,
  fallbackImageUrl = "",
}: ThreeObjectViewerCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;
    let resizeObs: ResizeObserver | null = null;
    let cleanupControls: (() => void) | null = null;
    let cancelled = false;

    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(heightPx, 220);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 3.6);

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);
    } catch {
      queueMicrotask(() => setFallbackMode(true));
      return;
    }

    const ambient = new THREE.AmbientLight(0xffffff, 1.1);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(4, 6, 5);
    const rimLight = new THREE.DirectionalLight(color || "#D5F36A", 1.4);
    rimLight.position.set(-4, -2, -3);
    scene.add(ambient, keyLight, rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const createFallbackMesh = () => {
      let geo: THREE.BufferGeometry;
      switch (shapePreset) {
        case "icosahedron":
          geo = new THREE.IcosahedronGeometry(1.05, 1);
          break;
        case "torus":
          geo = new THREE.TorusGeometry(0.85, 0.32, 24, 64);
          break;
        case "cube":
          geo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
          break;
        case "torusKnot":
        default:
          geo = new THREE.TorusKnotGeometry(0.75, 0.25, 128, 24);
          break;
      }
      const mat = new THREE.MeshStandardMaterial({
        color: color || "#D5F36A",
        roughness: 0.28,
        metalness: 0.65,
        wireframe,
      });
      const mesh = new THREE.Mesh(geo, mat);
      rootGroup.add(mesh);
    };

    const trimmedUrl = modelUrl.trim();
    if (trimmedUrl) {
      import("three/examples/jsm/loaders/GLTFLoader.js")
        .then(({ GLTFLoader }) => {
          if (cancelled) return;
          const loader = new GLTFLoader();
          loader.load(
            trimmedUrl,
            (gltf) => {
              if (cancelled) return;
              const obj = gltf.scene;
              const box = new THREE.Box3().setFromObject(obj);
              const size = box.getSize(new THREE.Vector3());
              const center = box.getCenter(new THREE.Vector3());
              const maxAxis = Math.max(size.x, size.y, size.z, 0.001);
              const scale = 2.0 / maxAxis;
              obj.scale.setScalar(scale);
              obj.position.sub(center.multiplyScalar(scale));
              rootGroup.add(obj);
              setLoadError("");
            },
            undefined,
            () => {
              if (cancelled) return;
              setLoadError("Could not load .glb/.gltf model; showing procedural mesh.");
              createFallbackMesh();
            }
          );
        })
        .catch(() => {
          if (!cancelled) createFallbackMesh();
        });
    } else {
      createFallbackMesh();
    }

    let controlsRef: {
      update: () => void;
      dispose: () => void;
      autoRotate: boolean;
      autoRotateSpeed: number;
      enableDamping: boolean;
      enableZoom: boolean;
    } | null = null;

    import("three/examples/jsm/controls/OrbitControls.js")
      .then(({ OrbitControls }) => {
        if (cancelled || !renderer) return;
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.enableZoom = allowZoom;
        controls.autoRotate = Boolean(autoRotate && !prefersReducedMotion);
        controls.autoRotateSpeed = 1.6;
        controlsRef = controls;
        cleanupControls = () => controls.dispose();
      })
      .catch(() => undefined);

    if (typeof ResizeObserver !== "undefined") {
      resizeObs = new ResizeObserver((entries) => {
        if (!renderer) return;
        for (const entry of entries) {
          const w = Math.max(entry.contentRect.width, 220);
          const h = Math.max(heightPx, 220);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
      resizeObs.observe(container);
    }

    const animate = () => {
      if (cancelled || !renderer) return;
      frameId = window.requestAnimationFrame(animate);
      if (controlsRef) {
        controlsRef.update();
      } else if (autoRotate && !prefersReducedMotion) {
        rootGroup.rotation.y += 0.008;
        rootGroup.rotation.x += 0.002;
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      if (frameId) window.cancelAnimationFrame(frameId);
      if (resizeObs) resizeObs.disconnect();
      if (cleanupControls) cleanupControls();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [modelUrl, shapePreset, color, autoRotate, heightPx, allowZoom, wireframe]);

  if (fallbackMode) {
    return (
      <div
        className="w-full rounded-2xl bg-[#000000] text-white border border-white/15 flex flex-col items-center justify-center p-6 text-center"
        style={{ height: `${heightPx}px` }}
      >
        {fallbackImageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fallbackImageUrl}
            alt="3D Fallback"
            className="max-h-full rounded-xl object-contain"
          />
        ) : (
          <div className="space-y-2">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#D5F36A]/20 border border-[#D5F36A] flex items-center justify-center font-mono text-xs text-[#D5F36A]">
              3D
            </div>
            <p className="text-xs font-semibold text-white/80">
              WebGL preview unavailable — interactive 3D renders automatically in supported browsers.
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-black/15 bg-gradient-to-br from-[#0B0C10] via-[#151821] to-[#000000]">
      <div ref={hostRef} className="w-full" style={{ height: `${heightPx}px` }} />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-white/70">
        <span>Drag to orbit{allowZoom ? " · Scroll to zoom" : ""}</span>
        {loadError ? <span className="text-amber-300">{loadError}</span> : <span>Three.js WebGL</span>}
      </div>
    </div>
  );
}

export interface ThreeSceneCanvasProps {
  scenePreset?: "orbital-rings" | "particle-field" | "glass-cubes";
  primaryColor?: string;
  accentColor?: string;
  speed?: number;
  heightPx?: number;
}

export function ThreeSceneCanvas({
  scenePreset = "orbital-rings",
  primaryColor = "#0B0C10",
  accentColor = "#D5F36A",
  speed = 1,
  heightPx = 420,
}: ThreeSceneCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;
    let resizeObs: ResizeObserver | null = null;
    const pointer = { x: 0, y: 0 };

    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(heightPx, 240);
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);
    } catch {
      queueMicrotask(() => setFallback(true));
      return;
    }

    const ambient = new THREE.AmbientLight(0xffffff, 1.0);
    const dir = new THREE.DirectionalLight(accentColor || "#D5F36A", 2.0);
    dir.position.set(5, 5, 5);
    scene.add(ambient, dir);

    const group = new THREE.Group();
    scene.add(group);

    if (scenePreset === "particle-field") {
      const count = 420;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count * 3; i += 3) {
        positions[i] = (Math.random() - 0.5) * 14;
        positions[i + 1] = (Math.random() - 0.5) * 9;
        positions[i + 2] = (Math.random() - 0.5) * 8;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const pMat = new THREE.PointsMaterial({
        color: accentColor || "#D5F36A",
        size: 0.08,
        transparent: true,
        opacity: 0.85,
      });
      group.add(new THREE.Points(pGeo, pMat));
    } else if (scenePreset === "glass-cubes") {
      const boxGeo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
      for (let i = 0; i < 8; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? accentColor || "#D5F36A" : "#FFFFFF",
          metalness: 0.5,
          roughness: 0.2,
          wireframe: i % 3 === 0,
        });
        const cube = new THREE.Mesh(boxGeo, mat);
        cube.position.set(
          ((i % 4) - 1.5) * 2.1,
          (Math.floor(i / 4) - 0.5) * 2.2,
          Math.sin(i) * 1.4
        );
        group.add(cube);
      }
    } else {
      const coreMat = new THREE.MeshStandardMaterial({
        color: accentColor || "#D5F36A",
        metalness: 0.7,
        roughness: 0.2,
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), coreMat);
      group.add(core);
      for (let r = 0; r < 3; r++) {
        const ringGeo = new THREE.TorusGeometry(2.1 + r * 0.65, 0.035, 16, 80);
        const ringMat = new THREE.MeshBasicMaterial({
          color: r === 1 ? "#FFFFFF" : accentColor || "#D5F36A",
          transparent: true,
          opacity: 0.65 - r * 0.14,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = r * 0.6 + 0.4;
        ring.rotation.y = r * 0.5;
        group.add(ring);
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener("pointermove", onPointerMove, { passive: true });

    if (typeof ResizeObserver !== "undefined") {
      resizeObs = new ResizeObserver((entries) => {
        if (!renderer) return;
        for (const entry of entries) {
          const w = Math.max(entry.contentRect.width, 220);
          const h = Math.max(heightPx, 220);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
      resizeObs.observe(container);
    }

    const renderLoop = () => {
      if (!renderer) return;
      frameId = window.requestAnimationFrame(renderLoop);
      if (!prefersReducedMotion) {
        const s = 0.004 * Math.max(0.2, speed);
        group.rotation.y += s;
        group.rotation.x += s * 0.45;
        group.rotation.y += (pointer.x * 0.35 - group.rotation.y) * 0.02;
        group.rotation.x += (pointer.y * 0.25 - group.rotation.x) * 0.02;
      }
      renderer.render(scene, camera);
    };
    renderLoop();

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      if (resizeObs) resizeObs.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [scenePreset, primaryColor, accentColor, speed, heightPx]);

  return (
    <div
      className="relative w-full overflow-hidden rounded-3xl"
      style={{ backgroundColor: primaryColor || "#0B0C10", height: `${heightPx}px` }}
    >
      {!fallback ? (
        <div ref={hostRef} className="w-full h-full" />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{
            background: `radial-gradient(circle at 30% 30%, ${accentColor}33, ${primaryColor})`,
          }}
        />
      )}
    </div>
  );
}
