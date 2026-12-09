// Everything that needs three.js, behind one dynamic import() (see DeviceStage.tsx). three.js itself is the shared
// lazy chunk the 3D character uses too (vite.config.ts, `vendor-three`).
export { DeviceEngineError, createDeviceEngine } from "./engine";
export type { DeviceEngine, DeviceView } from "./engine";
