// map.js: an OpenStreetMap map from Leaflet, with a Three.js layer drawn
// over it. L comes from leaflet.js, which map.html loads before this file.

import * as THREE from "three";

// The map: where it opens, and how close in. Leaflet takes latitude first.
const START = [49.1579, -123.9663];   // VIU's Nanaimo campus
const START_ZOOM = 16;

const map = L.map("map").setView(START, START_ZOOM);

// The credit line is a condition of using OpenStreetMap's data and tiles.
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; <a href=\"https://www.openstreetmap.org/" +
        "copyright\">OpenStreetMap</a> contributors",
}).addTo(map);

// The 3D layer. alpha: true makes the canvas see-through wherever
// nothing is drawn, so the map shows underneath.
const canvas = document.querySelector("#scene");
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true,
});
renderer.setPixelRatio(window.devicePixelRatio);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 5, 17);
// The camera looks at the stylus's nib, so the nib sits at the centre of the
// canvas, which is also the centre of the map.
camera.lookAt(0, 0, 0);

// The model: a drawing stylus, because I colour manga. Two materials give
// two colours from my palette in style.css: pink (accent) and ink.
const STYLUS_COLOUR = "#c2255c";   // accent pink: the nib and the grip
const INK = "#1a1a1a";             // ink: the body
const material = new THREE.MeshStandardMaterial({
    color: STYLUS_COLOUR,
    roughness: 0.4,
});
const inkMaterial = new THREE.MeshStandardMaterial({
    color: INK,
    roughness: 0.6,
});

// The nib: a cone turned over so its point faces down, then raised half
// its height so the point sits at 0, the centre of the map.
const nib = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.8, 32), material);
nib.rotation.x = Math.PI;
nib.position.y = 0.4;

// The body: a tube standing on top of the nib (0.8 + half of 2.6 = 2.1).
const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 2.6, 32), inkMaterial);
body.position.y = 2.1;

// The grip: a ring around the lower body, laid flat (a quarter turn).
const grip = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 16, 48), material);
grip.rotation.x = Math.PI / 2;
grip.position.y = 1.3;

const stylus = new THREE.Group();
stylus.add(nib);
stylus.add(body);
stylus.add(grip);
stylus.rotation.z = 0.3;     // leans a little, like a hand holding it
stylus.scale.setScalar(0.5); // half size: every shape in the group shrinks
scene.add(stylus);

scene.add(new THREE.AmbientLight("#ffffff", 1.2));
const sun = new THREE.DirectionalLight("#ffffff", 2.5);
sun.position.set(3, 6, 5);
scene.add(sun);

// The canvas is drawn at its size on the page; this runs again whenever
// the window changes size, so the stylus never stretches.
function fit() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}
fit();
window.addEventListener("resize", fit);

// A visitor who asked the system for less motion gets a still stylus.
const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// About 60 times a second: turn the stylus, bob it up and down, then draw.
renderer.setAnimationLoop(() => {
    if (!still) {
        stylus.rotation.y += 0.01;
        stylus.position.y = Math.sin(Date.now() * 0.002) * 0.15;
    }
    renderer.render(scene, camera);
});

// The form: three places the map can fly to, [latitude, longitude] like
// START. The <select>'s option values (viu, maffeo, bowen) are the names.
const SPOTS = {
    viu: [49.1579, -123.9663],      // VIU's Nanaimo campus
    maffeo: [49.1712, -123.9387],   // Maffeo Sutton Park
    bowen: [49.1746, -123.9583],    // Bowen Park
};

const form = document.querySelector("#controls");

// The browser fires submit only after its own checks pass (required, min,
// max, step), so a zoom of 25 never gets this far.
form.addEventListener("submit", (event) => {
    event.preventDefault();   // stay on this page: nothing is sent anywhere
    const spot = document.querySelector("#spot").value;
    const zoom = Number(document.querySelector("#zoom").value);   // text → number
    // flyTo glides there; with reduced motion on, animate: false jumps instead.
    map.flyTo(SPOTS[spot], zoom, { animate: !still });
});

// AI disclosure: from the ITAS 191 example A. Claude wrote the stylus (from my choice of three ideas; I asked for it half the size and calmer), set START to VIU, and wrote SPOTS and the form's submit listener. Every prompt is in prompts.md.
