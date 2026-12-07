// Everything that needs three.js, behind one dynamic import() (see CharacterStage.tsx).
export { CharacterEngineError, createCharacterEngine } from "./engine";
export { createDirector } from "./director";
export type { Director, DirectorOptions, DirectorPhase } from "./director";
