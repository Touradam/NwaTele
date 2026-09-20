/* NwaTele - Midnight Champagne WebGL background
   Slow-drifting champagne-gold particle constellation with mouse parallax.
   Falls back to a static CSS gradient (body.no-webgl) when unavailable. */
(function () {
  "use strict";

  var canvas = document.getElementById("bg-scene");
  if (!canvas) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var smallTouch = window.matchMedia("(pointer: coarse) and (max-width: 768px)").matches;

  function useFallback() {
    document.body.classList.add("no-webgl");
  }

  if (reduceMotion || smallTouch || typeof THREE === "undefined") {
    useFallback();
    return;
  }

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
  } catch (err) {
    useFallback();
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  var PALETTE = [
    { hex: 0xc4a35a, weight: 0.5 },   // champagne gold
    { hex: 0xe2c887, weight: 0.3 },   // light champagne
    { hex: 0x9a7b3c, weight: 0.15 },  // deep gold
    { hex: 0xeceae4, weight: 0.05 },  // warm white sparkle
  ];

  function pickColor() {
    var roll = Math.random();
    var acc = 0;
    for (var i = 0; i < PALETTE.length; i++) {
      acc += PALETTE[i].weight;
      if (roll <= acc) return new THREE.Color(PALETTE[i].hex);
    }
    return new THREE.Color(PALETTE[0].hex);
  }

  function buildLayer(count, radiusMin, radiusMax, zOffset, size, opacity) {
    var positions = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);

    for (var i = 0; i < count; i++) {
      var r = radiusMin + Math.random() * (radiusMax - radiusMin);
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.6;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) + zOffset;

      var c = pickColor();
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    var material = new THREE.PointsMaterial({
      size: size,
      vertexColors: true,
      transparent: true,
      opacity: opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    return new THREE.Points(geometry, material);
  }

  var group = new THREE.Group();
  var farLayer = buildLayer(850, 4, 13, -3, 0.055, 0.8);
  var nearLayer = buildLayer(130, 2, 5, 1.5, 0.09, 0.65);
  group.add(farLayer);
  group.add(nearLayer);
  scene.add(group);

  // Mouse parallax with gentle easing
  var targetX = 0;
  var targetY = 0;
  var currentX = 0;
  var currentY = 0;

  window.addEventListener(
    "pointermove",
    function (event) {
      targetX = (event.clientX / window.innerWidth - 0.5) * 2;
      targetY = (event.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  function resize() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  var clock = new THREE.Clock();
  var rafId = null;

  function tick() {
    var t = clock.getElapsedTime();

    group.rotation.y = t * 0.02;
    group.rotation.x = Math.sin(t * 0.1) * 0.03;
    farLayer.position.y = Math.sin(t * 0.3) * 0.15;
    nearLayer.position.y = Math.cos(t * 0.24) * 0.1;

    currentX += (targetX - currentX) * 0.03;
    currentY += (targetY - currentY) * 0.03;
    camera.position.x = currentX * 0.6;
    camera.position.y = -currentY * 0.4;
    camera.lookAt(0, 0, -2);

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  start();
})();
