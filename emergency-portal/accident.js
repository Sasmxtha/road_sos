// ================================================================
//  RoadSOS — Accident Detection (DeviceMotion + GPS speed)
//  Mirrors Flutter's AccidentDetectionService logic
// ================================================================

const G_FORCE_THRESHOLD = 3.0 * 9.81; // 3G in m/s²
const HIGH_SPEED_KMH = 30;
const LOW_SPEED_KMH = 5;
const TRIGGER_WINDOW_MS = 3000;

let lastGForceSpikeTime = null;
let lastSpeedDropTime = null;
let lastSpeedKmh = 0;
let accidentDetected = false;
let onAccidentCallback = null;

export function initAccidentDetection(onAccident) {
  onAccidentCallback = onAccident;

  // DeviceMotion API (accelerometer)
  if (typeof DeviceMotionEvent !== 'undefined') {
    // iOS 13+ requires permission
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      // Will be triggered on first user interaction
      document.addEventListener('click', requestMotionPermission, { once: true });
    } else {
      window.addEventListener('devicemotion', handleMotion);
    }
  }

  // GPS speed monitoring
  if (navigator.geolocation) {
    navigator.geolocation.watchPosition(handlePosition, () => {}, {
      enableHighAccuracy: true, maximumAge: 3000, timeout: 10000,
    });
  }
}

function requestMotionPermission() {
  DeviceMotionEvent.requestPermission().then(state => {
    if (state === 'granted') window.addEventListener('devicemotion', handleMotion);
  }).catch(() => {});
}

function handleMotion(event) {
  const a = event.accelerationIncludingGravity;
  if (!a) return;
  const gForce = Math.sqrt(a.x**2 + a.y**2 + a.z**2);
  if (gForce > G_FORCE_THRESHOLD) {
    lastGForceSpikeTime = Date.now();
    checkTriggers();
  }
}

function handlePosition(pos) {
  const speedKmh = (pos.coords.speed || 0) * 3.6;
  if (lastSpeedKmh > HIGH_SPEED_KMH && speedKmh < LOW_SPEED_KMH) {
    lastSpeedDropTime = Date.now();
    checkTriggers();
  }
  lastSpeedKmh = speedKmh;
}

function checkTriggers() {
  if (accidentDetected) return;
  if (lastGForceSpikeTime && lastSpeedDropTime) {
    const diff = Math.abs(lastSpeedDropTime - lastGForceSpikeTime);
    if (diff <= TRIGGER_WINDOW_MS) {
      accidentDetected = true;
      onAccidentCallback?.();
    }
  }
}

export function resetAccidentDetection() {
  accidentDetected = false;
  lastGForceSpikeTime = null;
  lastSpeedDropTime = null;
}
