import {
  Engine, Scene, HemisphericLight, DirectionalLight, Vector3, Color3, Color4,
  PointerEventTypes, CascadedShadowGenerator, MeshBuilder, Mesh, StandardMaterial, VertexBuffer, Matrix, type AbstractMesh,
} from "@babylonjs/core";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { LEAP, UnitMirror, mirrorOrder } from "./mirror/unitMirror";
import { SceneMirrorSink, SceneMirrorSource, hungBy } from "./mirror/sceneMirror";
import { Playout } from "./mirror/playout";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import { ColorCurves } from "@babylonjs/core/Materials/colorCurves";
import { polishOn } from "./render/polish";
import { drawInTurn } from "./render/drawOrder";
import { Finish } from "./render/finish";
import { LEAST, LIGHT, Pace, type PictureChoice } from "./render/pace";
import { TeamBases } from "./render/teamBases";
import { GroundSlab } from "./render/onGround";
import { Ambient, setAmbientClock } from "./render/ambient";
import { BURST, Cotton } from "./render/cotton";
import { Spells } from "./render/spells";
import { glowWhereItShows } from "./render/glowPass";
import { BattleView, Scout, type Body } from "./ui/battleView";
import { Sightlines } from "./ui/sightlines";
import { bindStick } from "./ui/touchCamera";
import { Title } from "./render/title";
import { CASCADES } from "./render/shadowLookup";
import { lampSide } from "./render/surfaces";
import { FirstSteps, type Half } from "./ui/firstSteps";
import { KeptBattles, showBattles } from "./ui/keptBattles";
import { resultWords, showMaker, type MakerHost } from "./ui/challengeBoard";
import { handOn, saysCopied, sends } from "./ui/handOn";
import { battleCode, CHALLENGE_LINK, challengeCode, LINK, readBattle, readChallenge, type Battle, type Challenge } from "./core/battleCode";
import { READY_BATTLES } from "./data/readyBattles";
import { BattleMarks } from "./render/battleMarks";
import { Yards } from "./render/yards";
import { GRASS, Grass } from "./render/grass";
import { BlockDebris } from "./render/blockDebris";
import { HighlightRecorder, Director, type Moment } from "./render/highlights";

import { GameStateMachine, GameState } from "./core/gameState";
import { BudgetSystem } from "./core/budgetSystem";
import { BATTLE_CONFIG } from "./core/battleConfig";
import type { BattleResult } from "./core/battleResult";

import { artUnitIds, loadArtStyle } from "./units/redesign/kit";
import { layoutOverlay, mapArtComing, mapArtName, sceneryStats } from "./map/redesign/kit";
let layoutOverlayOff: (() => void) | null = null;
import { ALL_UNITS, getUnit } from "./data/unitDefinitions";
import { getAttackProfile } from "./data/combatProfiles";
import type { UnitDefinition } from "./data/unitDefinitions";
import { FactionId, FACTION_NAMES, TEAM_COLORS } from "./data/factionColors";
import { FACTION_GLYPH_PATHS, isSolidGlyph, unitGlyphPath } from "./ui/trayGlyphs";
import {
  advanceCampaignSession,
  createCampaignSession,
  getCurrentCampaignDefinition,
  getCurrentCampaignScenario,
  listCampaigns as listCampaignDefinitions,
} from "./campaign/campaignController";
import { validateCampaignDefinitionsStructure } from "./campaign/campaignData";
import type {
  CampaignDefinition,
  CampaignId,
  CampaignPlacementSpec,
  CampaignScenarioDefinition,
  CampaignSessionState,
} from "./campaign/campaignTypes";

import { SimulationSystem, ridersStepOff } from "./combat/simulationSystem";
import type { SpawnUnitOptions } from "./combat/simulationSystem";
import { ProjectileSystem } from "./combat/projectileSystem";
import { VisualEffects } from "./combat/visualEffects";
import {
  IMPACT_PATHS,
  IMPACT_TIER_RANK,
  ImpactPresentation,
  type ImpactPath,
  type ImpactTier,
} from "./combat/impactPresentation";
import { UnitFactory } from "./units/unitFactory";
import { swings, BODY_REF, BODY_FALL } from "./physics/swings";
import { WeaponBodies } from "./physics/weapons";
import { swingsFor } from "./physics/mode";
swings.mode = swingsFor(physicsMode);
// (every man, unless ?swings=body asks for the four prototype types alone)
swings.everyone = new URLSearchParams(location.search).get("swings") !== "body";
import { ShadowProxies } from "./units/shadowProxy";
import { UnitRigs, pieceWorld } from "./units/unitRig";
import { DrawBatches, walkOnlyDrawn } from "./units/drawBatch";
import { keepAsPlaced } from "./units/asPlaced";
import { askOnlyWhenMarked, markMaterialsByOwnMeshes } from "./units/materialDirty";
import { RuntimeUnit } from "./units/runtimeUnit";
import { boardsBuilt } from "./units/propBuilder";
import { balanceFor, crowdPartsFor, freeFallenOn, impactFor, livingInWorld, partHitsOn, physicsMode, ragdollsOn, softLiving } from "./physics/mode";
import { balance } from "./physics/balance";
import { impact } from "./physics/impact";
import { seededRandom, withOwnRandom } from "./physics/random";
import { SoundEffects } from "./audio/sfx";
import { Music } from "./audio/music";
import { HealthBars } from "./ui/healthBars";
import { loadTypeface } from "./ui/typeface";
import { CAMPAIGN_SPOTS, CampaignRelief, cordThrough } from "./ui/campaignMap";
import { Ragdolls } from "./physics/ragdolls";
import { PartHits } from "./physics/hits";
import { PoseReader } from "./physics/pose";
import { checkFit, recordSpawn, unitFit } from "./physics/unitShapes";
import { ShapeOverlay } from "./physics/debugView";
import { measureCoverage, unshapedMeshes } from "./physics/shapes";
import { getLinkedActorPreset, type LinkedActorSpec } from "./units/linkedActorPresets";
import { getUnitVisual } from "./units/unitVisuals";
import {
  getScenario,
  listScenarioNames,
  type ScenarioAction,
  type ScenarioCapturePhase,
  type ScenarioGallerySpec,
  type ScenarioSpec,
} from "./testing/scenarios";

import { initMaterialFactory } from "./units/materialFactory";
import {
  DEFAULT_BATTLE_MAP_ID,
  loadBattleMap,
  type BattleMapId,
  type BattleMapInstance,
  setPlacementGuidesVisible,
  clampToIsland,
} from "./map/mapBuilder";
import { TABS_MAPS } from "./map/tabsMaps";
import type { Obstacle } from "./map/obstacles";
import { isPointInsideHazard } from "./map/hazards";
import { FieldEdge } from "./map/fieldEdge";
import { PLACE, PlacementValidator } from "./map/placementValidator";
import { UnitLife } from "./render/unitLife";
import { groundHeightAt, installTerrainLift, setActiveHeightField, setShutGround } from "./map/terrain";
import { applyStagePresentation, clearStagePresentation, seatOf } from "./campaign/stagePresentation";
import {
  clearedScenarioCount,
  isCampaignCleared,
  isScenarioCleared,
  loadCampaignProgress,
  markScenarioCleared,
  resetCampaignProgress,
  setLastCampaignScenario,
} from "./campaign/campaignProgress";
import {
  CameraController,
  type CameraViewState,
} from "./ui/cameraController";
import { isUpright, type Frame, type Spot } from "./ui/openingView";
import { UnitBoard, money } from "./ui/unitBoard";
import { FieldEdits, manKey, type Man } from "./ui/fieldEdits";
import { showTally } from "./ui/resultBoard";

// ─── DOM references ───
const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
const budgetAmountEl = document.getElementById("budgetAmount")!;
const budgetUnitsEl = document.getElementById("budgetUnits")!;
const budgetAmountBEl = document.getElementById("budgetAmountB")!;
const budgetUnitsBEl = document.getElementById("budgetUnitsB")!;
const selectedUnitEl = document.getElementById("selectedUnit")!;
const statusTextEl = document.getElementById("statusText")!;
const campaignStatusEl = document.getElementById("campaignStatus")!;
const factionTabsEl = document.getElementById("factionTabs")!;
const unitGridEl = document.getElementById("unitGrid")!;
const factionLabelEl = document.getElementById("factionLabel")!;
const unitSearchEl = document.getElementById("unitSearch") as HTMLInputElement;
const campaignOverlayEl = document.getElementById("campaignOverlay")!;
const campaignListEl = document.getElementById("campaignList")!;
const campaignScenarioListEl = document.getElementById("campaignScenarioList")!;
const campaignScenarioSubtitleEl = document.getElementById("campaignScenarioSubtitle")!;
const campaignCardNameEl = document.getElementById("campaignCardName")!;
const campaignRouteEl = document.getElementById("campaignRoute")!;
// Where each campaign's node stands on the campaign map, in percent of the screen, in order along the route (tabs_screenshot_04: levels as nodes on a map)
const CAMPAIGN_NODE_AT: readonly [number, number][] = [
  [12, 58], [20, 44], [30, 36], [40, 46], [47, 32], [56, 26], [64, 38], [72, 30], [80, 42], [86, 56], [76, 66], [64, 72], [52, 66], [40, 72], [28, 70],
];
/** The first sentence of a description, for the one caption line under a name */
function firstSentence(text: string): string {
  const end = text.search(/[.!?](\s|$)/);
  return end >= 0 ? text.slice(0, end + 1) : text;
}
const resultOverlayEl = document.getElementById("resultOverlay")!;
const resultTitleEl = document.getElementById("resultTitle")!;
const resultDetailEl = document.getElementById("resultDetail")!;
const titleIntroEl = document.getElementById("titleIntro");
const bodyEl = document.body;
const btnCampaignEl = document.getElementById("btnCampaign") as HTMLButtonElement | null;
const btnUnlimitedEl = document.getElementById("btnUnlimited") as HTMLButtonElement | null;
const btnHealthBarsEl = document.getElementById("btnHealthBars") as HTMLButtonElement | null;
const mapNameEl = document.getElementById("mapName") as HTMLButtonElement | null;
const mapOverlayEl = document.getElementById("mapOverlay")!;
const mapPickerGridEl = document.getElementById("mapPickerGrid")!;
const mapPickerNoteEl = document.getElementById("mapPickerNote")!;
const btnCloseMapPickerEl = document.getElementById("btnCloseMapPicker") as HTMLButtonElement | null;
const btnResultPrimaryEl = document.getElementById("btnResultPrimary") as HTMLButtonElement | null;
const btnResultHighlightsEl = document.getElementById("btnResultHighlights") as HTMLButtonElement | null;
const btnResultWordsEl = document.getElementById("btnResultWords") as HTMLButtonElement | null;
const btnResultLeaveEl = document.getElementById("btnResultLeave") as HTMLButtonElement | null;
const btnLeaveChallengeEl = document.getElementById("btnLeaveChallenge") as HTMLButtonElement | null;
const btnResultSecondaryEl = document.getElementById("btnResultSecondary") as HTMLButtonElement | null;
const btnLeaveCampaignEl = document.getElementById("btnLeaveCampaign") as HTMLButtonElement | null;
const btnCloseCampaignEl = document.getElementById("btnCloseCampaign") as HTMLButtonElement | null;
const btnResetProgressEl = document.getElementById("btnResetProgress") as HTMLButtonElement | null;
const touchCameraControlsEl = document.getElementById("touchCameraControls");
const btnRemoveEl = document.getElementById("btnRemove") as HTMLButtonElement | null;
const undoTabs = [document.getElementById("btnUndo"), document.getElementById("btnUndoTouch")];
const btnTouchRotateLeftEl = document.getElementById("btnTouchRotateLeft") as HTMLButtonElement | null;
const btnTouchRotateRightEl = document.getElementById("btnTouchRotateRight") as HTMLButtonElement | null;
const btnTouchCameraDownEl = document.getElementById("btnTouchCameraDown") as HTMLButtonElement | null;
const btnTouchCameraUpEl = document.getElementById("btnTouchCameraUp") as HTMLButtonElement | null;
const touchStickEl = document.getElementById("touchStick");
const settingsPanelEl = document.getElementById("settingsPanel");

// ─── Engine & Scene ───
// The battle runs headless in a worker (mirror=worker there) and this page draws its units (mirror/unitMirror.ts; "The worker's battle" below).
// By default that is every battle the player starts; one a script starts (startBattleImmediate, a scenario check, a capture) is stepped here, as
// scripts expect. ?mirror=1 gives the worker those that startBattleImmediate starts too; ?mirror=0 keeps every battle here.
const mirrorParams = new URLSearchParams(location.search);
const mirrorAlways = mirrorParams.get("mirror") === "1";
const mirrorRole: "page" | "worker" | null = mirrorParams.get("mirror") === "worker" ? "worker"
  : mirrorAlways ? "page"
  : mirrorParams.get("mirror") === "0" || mirrorParams.get("headless") === "1" || mirrorParams.get("step") === "frame" || physicsMode === "debug"
    || typeof Worker === "undefined" || (navigator.hardwareConcurrency ?? 4) <= 2 ? null : "page";
const unitMirror = mirrorRole ? new UnitMirror() : null;
// ?headless=1 (a spike toward a battle off the main thread): the whole game on an engine that draws nothing, to see that the battle is the same battle
const headless = new URLSearchParams(location.search).get("headless") === "1";
const engine = headless
  ? new NullEngine({ renderWidth: 1280, renderHeight: 720, textureSize: 512, deterministicLockstep: false, lockstepMaxSteps: 4 }) as unknown as Engine
  // Drawn at the screen's own pixels, not the page's: on a display scaled to 125 or 150% the page's pixels stretched over the screen's were a soft
  // picture. Capped (1.5 unless ?dpr= says otherwise), so a 200% screen does not pay for four times the pixels.
  : new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, limitDeviceRatio: Math.max(1, Number(new URLSearchParams(location.search).get("dpr")) || 1.5) }, true);
const BASE_SCALE = engine.getHardwareScalingLevel();
// Each material keeps the list of its own meshes: a change to one is told to those, not looked for among every mesh in the scene (materialDirty.ts)
const scene = new Scene(engine, { useMaterialMeshMap: true });
markMaterialsByOwnMeshes();
askOnlyWhenMarked();
walkOnlyDrawn(scene);
drawInTurn(scene);
scene.clearColor = new Color4(0.14, 0.62, 0.46, 1);
// Under the physics modes that change the battle (hits and after), a frame draws from its own random numbers, not the battle's: Babylon's
// particles emit by real elapsed time and draw Math.random as they do, so a frame drawn after a busy pause shifted every number the battle
// drew next (the phase 3 "one corpse 1 cm off under load" case, docs/physics-phase4.md). Off and debug keep drawing from the battle's.
if (partHitsOn(physicsMode)) {
  const renderScene = scene.render.bind(scene);
  const frameRandom = seededRandom(0xf4a3e);
  scene.render = (...args: Parameters<Scene["render"]>) => withOwnRandom(() => renderScene(...args), frameRandom);
}

// Material factory (PBR cache — must init before any unit/map creation)
initMaterialFactory(scene);

// Lights
const hemi = new HemisphericLight("hemi", new Vector3(0, 1, 0.3), scene);
hemi.intensity = 0.45;
hemi.groundColor = new Color3(0.30, 0.30, 0.42); // cool bounce: what the sun does not reach is tinted blue-violet and not rust
// The sky fill leans blue, so shade lit by it alone is a cool red-brown and not blood red
hemi.diffuse = new Color3(0.7, 0.9, 1.6);
// The sun stands 42 degrees up, so a man throws a shadow a little longer than himself across the grass, and the tree ring's shadows reach in over the field's edge (at 35 the lit grass went a dull rust):
// at 50 degrees a shadow was shorter than its owner and lay hidden under the crowd. It stands on the far side of the field from the battle lens, so shadows fall toward the eye
// and lie on the open grass in front of the men, not hidden behind them.
const dir = new DirectionalLight("dir", new Vector3(-0.52, -0.669, -0.53), scene);
dir.intensity = 1.0; // raised with the lowered sun, so level ground takes the light it did
// The sun stands off beyond the tree ring with its own depth range. Left at its default spot just above the field,
// everything taller than a trunk base sits behind the shadow camera and never reaches the shadow map.
dir.position = dir.direction.scale(-100);
dir.shadowMinZ = 10;
dir.shadowMaxZ = 220;

// Fog — depth fade to sky color (see the aerial perspective below)
const HAZE_LEAD = 12;
const HAZE_DEPTH = 95;
// Flung bodies draw in their own group after the blast sprites, sharing the scene's depth so solid things in front still hide them (runtimeUnit FLUNG_RENDER_GROUP)
scene.setRenderingAutoClearDepthStencil(1, false, false, false);
scene.fogMode = Scene.FOGMODE_LINEAR;
scene.fogColor = new Color3(0.62, 0.86, 0.76);
scene.fogStart = 70;
scene.fogEnd = 170;
// The haze starts behind the fight, not at a fixed distance from the eye: pulled back to the placement view,
// the board would otherwise sit a third of the way into the fog and both teams wash out to its colour.
// It is an aerial perspective keyed to the fight (tabs_screenshot_05, 01): clear out to HAZE_LEAD past what the camera is looking at, then thickening over
// HAZE_DEPTH, so the tree ring and the hills behind the field are washed toward the sky colour and the fight stands out against them; at 70 m from the eye the
// ring, 45-55 m off, never reached the haze and stood as saturated as the grass in front.
scene.onBeforeRenderObservable.add(() => {
  const radius = (scene.activeCamera as { radius?: number } | null)?.radius ?? 0;
  const pullBack = Math.max(0, radius - 14);
  scene.fogStart = radius + HAZE_LEAD;
  scene.fogEnd = radius + HAZE_LEAD + HAZE_DEPTH;
  // The shadow cascades reach as far as the fight and a little past it, however far back the eye is. Written past Babylon's setter, which marks every
  // mesh in the scene to have its shader worked out again: no shader depends on the reach, and each frame of a zoom took twice as long
  const cascades = shadowGen as unknown as { _shadowMaxZ: number; _breaksAreDirty: boolean }, reach = SHADOW_REACH + pullBack;
  if (cascades._shadowMaxZ !== reach) { cascades._shadowMaxZ = reach; cascades._breaksAreDirty = true; }
});

// Shadows
// Cascaded: the sun's map is cut along the eye's view into four maps, the nearest laid over the fight in front of the lens, so a limb, a spear and a shield
// each land on the grass as themselves. One map stretched over the whole tree ring gave a man a few texels: his shadow was a blot at his feet.
const SHADOW_REACH = 70;
const shadowGen = engine instanceof NullEngine ? new ShadowGenerator(512, dir) as unknown as CascadedShadowGenerator : new CascadedShadowGenerator(2048, dir);
shadowGen.numCascades = CASCADES;
shadowGen.lambda = 0.8;
shadowGen.stabilizeCascades = true;
shadowGen.cascadeBlendPercentage = 0.05;
shadowGen.shadowMaxZ = SHADOW_REACH;
shadowGen.usePercentageCloserFiltering = true;
shadowGen.filteringQuality = CascadedShadowGenerator.QUALITY_HIGH;
// Shadows keep a twenty-fifth of the sun (darkness is the light left in them), the sky fill and the grass's own glow lifting them to about half the lit ground: at an eighth they stayed three quarters of it,
// a faint red stain and not a shadow.
shadowGen.darkness = 0.04;
shadowGen.bias = 0.0004;
shadowGen.normalBias = 0.02;

// Camera
const camCtrl = new CameraController(scene, canvas);
const defaultCameraRadiusLimit = camCtrl.camera.upperRadiusLimit;
// Panning stops at the island's rim: every map stands on the same island
camCtrl.setGroundBounds(clampToIsland);
bodyEl.classList.toggle("touch-device", camCtrl.isTouchDevice);
// The interface in the workshop's wood and brass (index.html, body.skin-wood); ?ui=plain is the dark glass it was
const woodSkin = new URLSearchParams(location.search).get("ui") !== "plain";
bodyEl.classList.toggle("skin-wood", woodSkin);
document.documentElement?.classList?.toggle("wood", woodSkin);
if (woodSkin && mirrorRole !== "worker" && !headless) {
  void loadTypeface();
}
// Touch has no Space or Tab: a Stop tab stands at the top of the screen during the fight
document.getElementById("btnStopBattle")?.addEventListener("click", () => stopBattle());
// The tray's height changes with the width (tabs and the grid wrap): the budget badge and the touch camera buttons sit above it, never over it
{
  const unitPanel = document.getElementById("unitPanel");
  if (unitPanel && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty("--tray-h", `${Math.ceil(unitPanel.getBoundingClientRect().height)}px`);
    }).observe(unitPanel);
  }
}

type CameraMotionAction =
  | "rotateLeft"
  | "rotateRight"
  | "moveUp"
  | "moveDown";

const heldCameraKeys = new Set<string>();
const heldCameraActions = new Set<CameraMotionAction>();
const CAMERA_MOVEMENT_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "KeyZ", "KeyC"]);

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target instanceof HTMLInputElement
    || target instanceof HTMLTextAreaElement
    || target instanceof HTMLSelectElement
    || target.isContentEditable;
}

function syncCameraMotionIntent(): void {
  // a held unit takes the keys (steerManual)
  if (manual.unit) { camCtrl.clearMotionIntent(); return; }
  const panX = (heldCameraKeys.has("KeyA") ? 1 : 0)
    - (heldCameraKeys.has("KeyD") ? 1 : 0);
  const panY = (heldCameraKeys.has("KeyS") ? 1 : 0)
    - (heldCameraKeys.has("KeyW") ? 1 : 0);
  const rotate = (heldCameraKeys.has("KeyQ") ? 1 : 0)
    - (heldCameraKeys.has("KeyE") ? 1 : 0)
    + (heldCameraActions.has("rotateRight") ? 1 : 0)
    - (heldCameraActions.has("rotateLeft") ? 1 : 0);
  const lift = (heldCameraActions.has("moveUp") ? 1 : 0)
    - (heldCameraActions.has("moveDown") ? 1 : 0);
  // in the battle the arrows on the screen go with the stick and the fingers (ui/touchCamera.ts)
  const byHand = camCtrl.touch !== null && bodyEl.classList.contains("in-battle");
  if (camCtrl.touch) camCtrl.touch.lift = byHand ? lift : 0;
  const vertical = (heldCameraKeys.has("KeyC") ? 1 : 0)
    - (heldCameraKeys.has("KeyZ") ? 1 : 0)
    + (byHand ? 0 : lift);

  camCtrl.setMotionIntent({
    panX: Math.max(-1, Math.min(1, panX)),
    panY: Math.max(-1, Math.min(1, panY)),
    rotate: Math.max(-1, Math.min(1, rotate)),
    vertical: Math.max(-1, Math.min(1, vertical)),
  });
}

function setCameraActionActive(action: CameraMotionAction, active: boolean): void {
  if (active) {
    heldCameraActions.add(action);
  } else {
    heldCameraActions.delete(action);
  }
  syncCameraMotionIntent();
}

function clearHeldCameraMotion(): void {
  heldCameraKeys.clear();
  heldCameraActions.clear();
  btnTouchRotateLeftEl?.classList.remove("is-active");
  btnTouchRotateRightEl?.classList.remove("is-active");
  btnTouchCameraDownEl?.classList.remove("is-active");
  btnTouchCameraUpEl?.classList.remove("is-active");
  camCtrl.clearMotionIntent();
}

function bindHeldCameraButton(button: HTMLButtonElement | null, action: CameraMotionAction): void {
  if (!button) return;
  const setPressed = (active: boolean) => {
    button.classList.toggle("is-active", active);
    setCameraActionActive(action, active);
  };
  const activate = (event: PointerEvent) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setPressed(true);
  };
  const deactivate = (event: Event) => {
    event.preventDefault();
    setPressed(false);
  };

  button.addEventListener("pointerdown", activate);
  button.addEventListener("pointerup", deactivate);
  button.addEventListener("pointercancel", deactivate);
  button.addEventListener("lostpointercapture", deactivate);
  button.addEventListener("contextmenu", (event) => event.preventDefault());
}

touchCameraControlsEl?.classList.toggle("enabled", camCtrl.isTouchDevice);
bindHeldCameraButton(btnTouchRotateLeftEl, "rotateLeft");
bindHeldCameraButton(btnTouchRotateRightEl, "rotateRight");
bindHeldCameraButton(btnTouchCameraDownEl, "moveDown");
bindHeldCameraButton(btnTouchCameraUpEl, "moveUp");
if (touchStickEl && camCtrl.touch) bindStick(touchStickEl, camCtrl.touch.stick);

// What happens to a frame before the bloom and the grade: occlusion and bounced light, reflections, the lens (render/finish.ts). Made first, so the
// pipeline below works on what it leaves.
const EDGE_SAMPLES = engine.webGLVersion >= 2 ? 4 : 1;
const finish = headless ? null : new Finish(scene, camCtrl.camera, { shade: polishOn("shade"), mirror: polishOn("gloss"), lens: polishOn("miniature"), samples: EDGE_SAMPLES });
(window as any).__finish = finish; // for look scripts

// Bloom post-processing
const pipeline = new DefaultRenderingPipeline("default", true, scene, [camCtrl.camera]);
pipeline.bloomEnabled = true;
pipeline.bloomThreshold = 0.65;
pipeline.bloomWeight = 0.15; // slight: at 0.4 every sunlit white, clouds and snow crests first, carried a wide white rim
pipeline.bloomKernel = 64;
pipeline.bloomScale = 0.5;
// Edges are smoothed by four samples a pixel where the browser can (WebGL 2; the finish asks the prepass for them, which is what the scene is drawn
// into): FXAA smooths by blurring, and took the crispness off every outline and painted line with it (measured on the Tribal Hills overview: a third
// less edge contrast)
pipeline.samples = 1;
pipeline.fxaaEnabled = EDGE_SAMPLES === 1 || !finish?.able;

// Color grading / tone mapping
pipeline.imageProcessingEnabled = true;
pipeline.imageProcessing.toneMappingEnabled = true;
// Khronos' neutral curve: a paint keeps its hue and its white however bright the lamp on it. ACES turned the reds to orange and every white grey.
pipeline.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
pipeline.imageProcessing.vignetteEnabled = true;
pipeline.imageProcessing.vignetteWeight = 1.6; // at 0.3 the corners were no darker than the middle (tabs_screenshot_05 falls off toward every corner)
pipeline.imageProcessing.vignetteStretch = 0.5;
pipeline.imageProcessing.exposure = 1.02;
pipeline.imageProcessing.contrast = 1.28;
const grade = new ColorCurves();
grade.globalSaturation = 6;
pipeline.imageProcessing.colorCurves = grade;
pipeline.imageProcessing.colorCurvesEnabled = true;

// Glow layer — FxPreset units with emissive glow
const glowLayer = new GlowLayer("glow", scene, {
  mainTextureFixedSize: 512,
  blurKernelSize: 32,
});
glowLayer.intensity = 0.6;
{
  // What the glow leaves out, by id. The engine keeps it as an array which it searches for every mesh of every frame and never shortens, so each
  // battle's missiles and effects made every later battle draw slower.
  const dark = new Set<number>(), thin = (glowLayer as unknown as { _thinEffectLayer: { hasMesh(m: AbstractMesh): boolean; renderingGroupId: number } })._thinEffectLayer;
  glowLayer.addExcludedMesh = (mesh) => { dark.add(mesh.uniqueId); };
  glowLayer.removeExcludedMesh = (mesh) => { dark.delete(mesh.uniqueId); };
  glowLayer.hasMesh = thin.hasMesh = (mesh) => (thin.renderingGroupId === -1 || mesh.renderingGroupId === thin.renderingGroupId) && !dark.has(mesh.uniqueId);
  scene.onMeshRemovedObservable.add((mesh) => { dark.delete(mesh.uniqueId); });
}
// Only what is truly self-lit glows. Nearly every material carries a faint glow of its own as fill light (paint 0.02-0.15, skin 0.3), and the layer
// blurred all of it back over the picture: a pale veil across the whole field that greyed the colours and softened every edge. A glow under
// GLOW_FLOOR is left out, one over GLOW_FULL blooms as before, eased between.
const GLOW_FLOOR = 0.2, GLOW_FULL = 0.45;
// The battle's magic, drawn as glass and light (render/spells.ts)
const spells = Spells.able(scene) ? new Spells(scene) : null;
glowLayer.customEmissiveColorSelector = (mesh, _subMesh, material, result) => {
  if (spells?.bloom(mesh, result)) return;
  const m = material as { emissiveColor?: Color3; emissiveIntensity?: number; emissiveTexture?: { level: number } | null; alpha: number };
  const e = m.emissiveColor;
  if (!e) { result.set(0, 0, 0, 0); return; }
  const level = (m.emissiveIntensity ?? 1) * (m.emissiveTexture?.level ?? 1);
  const t = Math.min(1, Math.max(0, (Math.max(e.r, e.g, e.b) * level - GLOW_FLOOR) / (GLOW_FULL - GLOW_FLOOR)));
  const k = level * t * t * (3 - 2 * t);
  result.set(e.r * k, e.g * k, e.b * k, m.alpha);
};
const glowPass = glowWhereItShows(scene, glowLayer);
// The bloom is merged after rendering group 0 (not at the camera's end), so a mesh drawn in group 1 sits over the bloom of things beside it while still
// depth-tested against the scene (group 1 keeps the depth buffer, above): flung bodies, and small flat emblems that a nearby glow would veil (zeus 405)
glowLayer.renderingGroupId = 0;

// Sky dome: the sandbox backdrop grades from a light pastel teal overhead to a pale horizon, the fog's colour, so the far
// trees fade into what is behind them. Unlit, fog-free and out of the glow layer; campaign themes switch it off.
const skyDome = MeshBuilder.CreateSphere("skyDome", { diameter: 2000, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
{
  const positions = skyDome.getVerticesData(VertexBuffer.PositionKind) ?? [];
  const colors: number[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    // Fully deep, (0.33, 0.74, 0.65), by about 44 degrees up: a pastel teal, only a shade under the horizon side
    const t = Math.min(1, Math.max(0, positions[i + 1] / 700));
    // Horizon haze: below about 25 degrees up the teal pales toward mint cream, so the sky lightens behind the treeline
    const haze = 0.6 * Math.max(0, 1 - Math.max(0, positions[i + 1]) / 420);
    const mint = [0.74, 0.98, 0.87];
    colors.push(...[0.43 - 0.20 * t, 0.86 - 0.04 * t, 0.74 - 0.04 * t].map((c, k) => c + (mint[k] - c) * haze), 1);
  }
  skyDome.setVerticesData(VertexBuffer.ColorKind, colors);
  const skyMat = new StandardMaterial("skyDome", scene);
  skyMat.diffuseColor = Color3.Black();
  skyMat.specularColor = Color3.Black();
  skyMat.emissiveColor = Color3.White();
  skyMat.disableLighting = true;
  skyMat.fogEnabled = false;
  skyDome.material = skyMat;
  skyDome.infiniteDistance = true;
  skyDome.applyFog = false;
  skyDome.isPickable = false;
  glowLayer.addExcludedMesh(skyDome);
}

// ─── Game systems ───
const stateMachine = new GameStateMachine();
const simulation = new SimulationSystem();
const projectileSystem = new ProjectileSystem(scene);
const visualEffects = new VisualEffects(scene);
// What the worker's battle makes besides its units (mirror/sceneMirror.ts), watched in the worker and built on the page
const sceneMirrorSource = mirrorRole === "worker" ? new SceneMirrorSource(scene, (n) => unitMirror!.refOf(n), (ref) => unitMirror!.paintAt(ref), () => unitMirror!.changes()) : null;
const sceneMirrorSink = mirrorRole === "page" ? new SceneMirrorSink(scene, (ref) => unitMirror!.nodeAt(ref)) : null;
/** Worker: the spawn calls the battle made since the last frame (a summon), for the page to make too, its boards cut by the same numbers */
const mirrorSpawns: { unitId: string; team: number; at: [number, number, number]; options: Record<string, unknown>; boards: typeof boardsBuilt }[] = [];
let mirrorSpawnDepth = 0;
/** Worker: the shakes and shots since the last frame, for the page's camera and speakers */
type MirrorCue = { k: "heavy" | "explosion"; intensity: number } | { k: "blast"; at: [number, number, number]; scale: number } | { k: "cotton"; list: number[]; at: number } | { k: "launch"; shape: Parameters<SoundEffects["launch"]>[0]; at: { x: number; y: number; z: number } };
const mirrorCues: MirrorCue[] = [];
const impactPresentation = new ImpactPresentation();
impactPresentation.visualEffects = visualEffects;
impactPresentation.onShake = (intensity) => {
  if (mirrorRole === "worker") { mirrorCues.push({ k: "heavy", intensity }); return; }
  camCtrl.shake(intensity);
  sfx.heavyImpact(intensity);
};
simulation.projectileSystem = projectileSystem;
simulation.visualEffects = visualEffects;
simulation.impactPresentation = impactPresentation;
projectileSystem.onShake = (intensity) => {
  if (mirrorRole === "worker") { mirrorCues.push({ k: "explosion", intensity }); return; }
  camCtrl.shake(intensity);
  sfx.explosion(intensity);
};
// Sound effects (audio/sfx.ts): battle sounds play only while the render loop runs its own tick, never under advanceTime or a scenario check
const sfx = new SoundEffects(scene);
sfx.massOf = (id) => getUnit(id)?.mass ?? 1;
// Music (audio/music.ts), for people: a page a script drives has it only with ?music=1. It is told once a frame what the game is about (syncMusic)
const music = mirrorRole === "worker" || headless || (navigator.webdriver && mirrorParams.get("music") !== "1") ? null : new Music(() => sfx.output, battleHeat);
projectileSystem.onLaunch = (shape, origin) => {
  if (mirrorRole === "worker") mirrorCues.push({ k: "launch", shape, at: { x: origin.x, y: origin.y, z: origin.z } });
  else sfx.launch(shape, origin);
};
// Optional health bars (ui/healthBars.ts): a player setting, built and shown from the render loop only
const healthBars = new HealthBars(scene);
// A soft team-coloured disc under each man in a pulled-back view (render/teamBases.ts), from the render loop only
const teamBases = polishOn("bases") ? new TeamBases(scene, camCtrl.camera) : null;
const NO_UNITS: readonly RuntimeUnit[] = [];
// The felt marked by the battle: trampled, rutted and scuffed where men fell (render/battleMarks.ts), from the render loop only
const battleMarks = polishOn("marks") ? new BattleMarks(scene) : null;
// Static grass on every felt lawn, pressed and burnt by those marks (render/grass.ts)
const grass = polishOn("grass") ? new Grass(scene) : null;
(window as any).__grass = grass; // for look and timing scripts
// Toy blocks knocked off the scenery by a siege blast (render/blockDebris.ts): on the page from its own battle or the worker's cue
const blockDebris = polishOn("blocks") ? new BlockDebris(scene) : null;
// The battle's dust, smoke, fire and flying shavings (render/cotton.ts): the battle's effects ask for them, here or by the worker's cue
// How much of the picture this card is asked for (render/pace.ts): all of it, or on one that cannot keep up, less by steps
const setPictureLevel = (level: number): void => {
  const light = level >= LIGHT;
  finish?.ease(level >= 1 ? 1 : EDGE_SAMPLES, !light);
  pipeline.fxaaEnabled = level >= 1 || !finish?.able || EDGE_SAMPLES === 1;
  if (grass) grass.shown = !light;
  engine.setHardwareScalingLevel(level >= LEAST ? (BASE_SCALE < 0.95 ? 1 : BASE_SCALE * 1.4) : BASE_SCALE);
};
const pace = headless || mirrorRole === "worker" ? null : new Pace(engine.getGlInfo().renderer, setPictureLevel);
(window as any).__pace = pace; // for look scripts
const cotton = headless || mirrorRole === "worker" ? null : new Cotton(scene, (meshes) => { for (const m of meshes) shadowGen.addShadowCaster(m, false); });
if (cotton && finish) cotton.onFlash = (...flash) => finish.flash(...flash);
if (cotton) cotton.onScorch = (x, z, r, how) => {
  if (how === "singed") { battleMarks?.singe(x, z, r); return; }
  if (how === "burnt") battleMarks?.scorch(x, z, r); else battleMarks?.dent(x, z, r);
  grass?.gust(x, z, r, worldTimeSeconds);
};
/** Worker: the bursts asked for since the last frame */
const mirrorBursts: number[] = [];
visualEffects.burst = (kind, at, a, b, c) => {
  if (mirrorRole === "worker") mirrorBursts.push(kind, worldTimeSeconds, at.x, at.y, at.z, a, b, c.r, c.g, c.b);
  else cotton?.burst(kind, worldTimeSeconds, at.x, at.y, at.z, a, b, c.r, c.g, c.b);
};
const ANY = new Color3(1, 1, 1);
RuntimeUnit.onBurning = (at, tall, wide) => visualEffects.burst?.(BURST.burn, at, tall, wide, ANY);
// Highlights (render/highlights.ts; the machinery is with the worker's battle, below)
const recorder = new HighlightRecorder();
const director = new Director(camCtrl.camera);
director.onCut = () => camCtrl.endSwoop();
/** Finds where a fight can be seen from (ui/battleView.ts), for the battle's camera, the replay's and the result's */
const scout = polishOn("scout") ? new Scout(new Sightlines(scene), camCtrl.camera) : null;
/** Where the field ends, for the man the player steers (map/fieldEdge.ts) */
const fieldEdge = new FieldEdge(scene, () => ({
  zones: activeMapInstance.placementZones ?? activeMapInstance.zones,
  hazards: activeMapInstance.hazards,
  obstacles: RuntimeUnit.obstacles,
}));
/** Where each side may set its men down, drawn on the ground while the field is laid out (render/yards.ts) */
const yards = polishOn("yards") ? new Yards(scene, () => ({
  zones: activeMapInstance.placementZones ?? activeMapInstance.zones,
  hazards: activeMapInstance.hazards,
  obstacles: activeMapInstance.obstacles,
}), fieldEdge) : null;
/** Whether what shows where to place is to be seen now: the yards, or without them the guides of the map's old build */
let guidesOn = true;
function showGuides(on: boolean): void {
  guidesOn = on;
  setPlacementGuidesVisible(scene, on && !yards);
}
/** What stands on the field has changed, and what was worked out of its meshes no longer holds */
function forgetField(): void {
  scout?.sight.forget();
  fieldEdge.forget();
  yards?.forget();
}
/** The living as the camera sees them, on the drawn ground */
function bodiesToSee(): Body[] {
  const out: Body[] = [];
  for (const u of placedUnits) {
    if (u.linkedParent || u.isDead || u.hasLeft) continue;
    out.push({ x: u.position.x, y: groundHeightAt(u.position.x, u.position.z) + u.position.y, z: u.position.z, h: Math.max(0.8, u.body.metrics.overallHeight), r: u.collisionBodyRadius, team: u.team === 0 ? 0 : 1 });
  }
  return out;
}
/** The beasts, machines and mounts that lie dead (render/keelOver.ts), looked up once a frame */
function bodiesLying(): readonly Body[] {
  if (lyingSeen.frame === scene.getFrameId()) return lyingSeen.bodies;
  lyingSeen.frame = scene.getFrameId();
  lyingSeen.bodies = [];
  for (const u of placedUnits) {
    const lies = u.isDead && !u.hasLeft ? unitLife?.keel.lying(u) : null;
    if (lies) lyingSeen.bodies.push({ ...lies, y: groundHeightAt(lies.x, lies.z), team: u.team === 0 ? 0 : 1 });
  }
  return lyingSeen.bodies;
}
const lyingSeen = { frame: -1, bodies: [] as Body[] };
camCtrl.bodies = bodiesToSee;
camCtrl.directed = () => director.active;
if (scout) {
  camCtrl.scout = director.scout = scout;
  scout.fallen = bodiesLying;
  camCtrl.lamp = () => Math.atan2(-dir.direction.z, -dir.direction.x);
  camCtrl.view = new BattleView(scout, bodiesToSee, () => 0.65);
  director.bodies = bodiesToSee;
  (window as any).__view = { scout, view: camCtrl.view, bodies: bodiesToSee }; // for look scripts
}
const fallenNoted = new Set<RuntimeUnit>();
/** The battle that can be watched again: its seed, the field it was fought on, its moments and who won */
let replayReady: { seed: number; key: string; moments: Moment[]; winner: number | null } | null = null;
/** Asked for: the next battle handed to the worker is this one again */
let replayAsked: { seed: number; key: string; moments: Moment[]; winner: number | null } | null = null;
let replayWatched: { winner: number | null } | null = null;
/** The result is up over a level's replay that was stopped (stopBattle): no one on the field has won yet, so no one cheers */
let replayBroken = false;
let replayRate = 1;
const replayBadge = document.createElement("div");
replayBadge.id = "replayBadge";
replayBadge.style.cssText = "position:absolute;top:14px;left:50%;transform:translateX(-50%);z-index:25;padding:4px 14px;border-radius:14px;background:rgba(20,12,6,0.62);color:#f6e7c8;font:600 13px/1.4 system-ui,sans-serif;letter-spacing:0.12em;pointer-events:none;display:none";
if (mirrorRole === "page") document.body.appendChild(replayBadge);

// ─── Pause and manual control ───
// Space pauses the battle and starts it again (Tab starts and stops it). A left click on a unit in the battle takes him: WASD walk him, the
// mouse (or Q and E) turns him, the left button strikes at the man in front of him, and Tab lets him go (SimulationSystem.manual). The camera
// is his eyes, or behind him, as the settings say (manualView). A battle in the worker is sent the hold as it changes.
let battlePaused = false;
/** How fast the player has the battle run (the tab beside Stop, the keys 1 to 4). It only sets how many steps a second there are, so it is the same battle
 * at any; and each begins at its own speed */
interface BattlePace { rate: number; tab: string; says: string }
const PACES: readonly BattlePace[] = [{ rate: 0.3, tab: "Slow", says: "Slow motion" }, { rate: 1, tab: "Speed 1x", says: "" }, { rate: 2, tab: "Speed 2x", says: "Speed 2x" }, { rate: 4, tab: "Speed 4x", says: "Speed 4x" }];
let battlePace = PACES[1];
const hudBadge = document.createElement("div");
hudBadge.id = "hudBadge";
hudBadge.style.cssText = replayBadge.style.cssText;
// (the browser writes the text back with spaces, so nothing in it can be swapped by its spelling here)
hudBadge.style.top = "48px";
hudBadge.style.letterSpacing = "0.04em";
if (mirrorRole !== "worker") document.body.appendChild(hudBadge);
type ManualView = "first" | "third";
const MANUAL_VIEW_KEY = "movbattle.manualView";
let manualView: ManualView = (() => { try { return localStorage.getItem(MANUAL_VIEW_KEY) === "third" ? "third" : "first"; } catch { return "first"; } })();
const manual = { unit: null as RuntimeUnit | null, yaw: 0, pitch: 0, attack: false, queued: 0, phase: 0, used: false, sent: "", hits: 0, lastHit: null as object | null, flashUntil: 0, fellAt: -1 };
// The held unit's panel at the foot of the screen (his name, his health, the blows he has landed) and a mark at the screen's centre that
// flashes as each of his blows lands (SimulationSystem.hitLog entries marked `mine`)
const manualHud = document.createElement("div");
manualHud.id = "manualHud";
manualHud.innerHTML = `<div class="mh-name"></div><div class="mh-bar"><div class="mh-fill"></div></div><div class="mh-hits"></div>`;
const hitMark = document.createElement("div");
hitMark.id = "hitMark";
if (mirrorRole !== "worker") { document.body.appendChild(manualHud); document.body.appendChild(hitMark); }
/** How far the mouse turns the held unit, radians a pixel, and how fast Q and E do, radians a second */
const MANUAL_LOOK = 0.0025, MANUAL_TURN = 2.4;
/** The first-person lens, radians up and down: at the battle lens a man at striking distance filled the frame */
const MANUAL_EYE_FOV = 1.15;
/** How long a click waits for the held man to be ready to swing, ms */
const MANUAL_CLICK_WAIT_MS = 1500;
/** How long before he comes to the edge of the field he begins to slow, s */
const MANUAL_EDGE_SLOW = 0.4;

function setManualView(view: ManualView): void {
  manualView = view;
  try { localStorage.setItem(MANUAL_VIEW_KEY, view); } catch { /* private mode: the choice lasts the visit */ }
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=manualView]")) input.checked = input.value === view;
}

function showSettings(open: boolean): void {
  settingsPanelEl?.classList.toggle("visible", open);
  if (open) syncSoundSwitch();
}

function syncSoundSwitch(): void {
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=sound]")) input.checked = (input.value === "off") === sfx.muted;
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=volume]")) { input.value = String(Math.round(sfx.volume * 100)); input.classList.toggle("off", sfx.muted); }
  if (!music) return;
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=music]")) input.checked = (input.value === "on") === music.on;
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=musicVolume]")) { input.value = String(Math.round(music.volume * 100)); input.classList.toggle("off", !music.on); }
}

/** M: everything off, or what it turned off on again (kept, so that a page opened anew still knows which of the two that was) */
const HUSHED_KEY = "movbattle.hushed";
function toggleSound(): void {
  const on = !sfx.muted || Boolean(music?.on);
  let was = on ? `${sfx.muted ? "" : "sound"}${music?.on ? "music" : ""}` : "soundmusic";
  try { if (on) localStorage.setItem(HUSHED_KEY, was); else was = localStorage.getItem(HUSHED_KEY) || was; } catch { /* storage blocked */ }
  sfx.setMuted(on || !was.includes("sound"));
  music?.setOn(!on && was.includes("music"));
  showStatus(on ? "Sound off (M)" : "Sound on (M)");
  syncSoundSwitch();
}

/** How hot the battle is, 0 to 1, for its music: by how much of either side has fallen, or by how long it has gone on. A replay shows the best of it */
let fielded = [0, 0];
function battleHeat(): number {
  if (director.active) return 0.9;
  // (a battle in the worker has no clock until its first frame has come, seconds after the start if it is a big one)
  const at = (mirrored ? playout.at : simulation.battleDuration) || 0;
  return Math.min(1, Math.max(at / 65, ...fielded.map((had, team) => (had ? 1 - simulation.getLivingCount(team) / had : 0))));
}

function syncMusic(): void {
  const state = stateMachine.currentState, shot = Boolean(galleryCaptureSession) || bodyEl.classList.contains("capture-mode");
  music?.sync(shot ? null : state === GameState.Countdown ? "countdown" : state === GameState.Simulation ? (director.active ? "replay" : "battle") : state === GameState.Result ? "result" : "setup", battlePaused);
}

/** Whoever has never fought a battle here is told what to do next (ui/firstSteps.ts); made below, with what is kept of earlier visits */
let firstSteps: FirstSteps | null = null;
let firstBattle = false, takeSaid = false;
/** Where red's half of the field and blue's lie in the picture, however the field has been turned */
function halvesNow(): Half[] {
  const { alpha } = camCtrl.camera, aside = Math.sin(alpha), on = Math.cos(alpha);
  return [1, -1].map((k) => (Math.abs(aside) >= Math.abs(on) ? (k * aside < 0 ? "left" : "right") : k * on < 0 ? "near" : "far"));
}
/** In a level or a challenge: whether what is left to spend buys no one any more */
function buysNoOne(): boolean {
  if (challenge) return budgetSystem.getRemaining(challenge.mine) < keptBattles.known.coins.least;
  if (!campaignSession || campaignSession.unlimited) return false;
  return !getActiveCampaignScenarioDefinition()?.restrictions.allowedUnitIds.some((id) => budgetSystem.canAfford(0, getUnit(id)?.cost ?? Infinity));
}
function syncFirstSteps(): void {
  if (!firstSteps?.on) return;
  const state = stateMachine.currentState;
  if (state === GameState.Simulation) firstBattle = true;
  else if (firstBattle && state !== GameState.Countdown) { firstBattle = false; firstSteps.over(); return; }
  const here = state === GameState.Placement && !openPage() && !setCover && !bodyEl.classList.contains("title-showing") && !bodyEl.classList.contains("capture-mode");
  const count = (team: number): number => placedUnits.reduce((n, unit) => n + (unit.team === team && !unit.linkedParent ? 1 : 0), 0);
  firstSteps.sync(here ? { red: count(0), blue: count(1), level: inLevel() ? { side: mySide(), dared: challenge !== null, budget: campaignSession?.unlimited ? null : budgetSystem.getRemaining(mySide()), broke: buysNoOne() } : null, touch: camCtrl.isTouchDevice, halves: halvesNow() } : null);
  const at = firstSteps.points();
  if (at) yards?.ask(at.seconds, at.team, true);
}

function syncHud(): void {
  const parts: string[] = [], on = stateMachine.currentState === GameState.Simulation;
  if (on && timeLeft >= 0) parts.push(`0:${String(timeLeft).padStart(2, "0")} left`);
  if (battlePaused) parts.push(camCtrl.isTouchDevice ? "Paused" : "PAUSED \u00B7 Space to resume");
  if (manual.unit) parts.push(`${manual.unit.definition.displayName} \u00B7 WASD move \u00B7 mouse aim \u00B7 click to strike \u00B7 Tab to let go`);
  else if (on && !battlePaused && !director.active) {
    if (battlePace.says) parts.push(battlePace.says);
    if (takeSaid) parts.push("Click a fighter to fight as him");
  }
  hudBadge.textContent = parts.join("   \u2014   ");
  hudBadge.style.display = parts.length ? "" : "none";
  bodyEl.classList.toggle("paused", on && battlePaused);
  bodyEl.classList.toggle("holding", on && manual.unit !== null);
  const pauseTab = document.getElementById("btnPauseBattle"), paceTab = document.getElementById("btnPaceBattle");
  if (pauseTab) pauseTab.textContent = battlePaused ? "Resume" : "Pause";
  if (paceTab) paceTab.textContent = battlePace.tab;
}

/** The last half minute of a battle, counted out (-1 before it): at the end of it whoever has more men left has won (checkVictory) */
let timeLeft = -1;
function countOut(): void {
  const most = BATTLE_CONFIG.optionalTimeLimitSeconds, on = stateMachine.currentState === GameState.Simulation && !director.active && most > 0;
  const at = mirrored ? playout.at : simulation.battleDuration, left = on ? Math.max(0, Math.ceil(most - at)) : Infinity, says = left <= 30 ? left : -1;
  const take = on && !manual.used && Boolean(firstSteps?.saysTake(at, camCtrl.isTouchDevice));
  if (says === timeLeft && take === takeSaid) return;
  timeLeft = says;
  takeSaid = take;
  syncHud();
}

/** How fast the battle runs against the clock on the wall: as the player has it, or a replay as its director has it */
function battleRate(): number {
  return director.active ? replayRate : battlePace.rate;
}

// The engine's own particles go by the clock on the wall: in a battle they keep its pace, and hang still while it is paused
{
  const ratio = scene.getAnimationRatio.bind(scene);
  scene.getAnimationRatio = () => ratio() * (stateMachine.currentState !== GameState.Simulation ? 1 : battlePaused ? 1e-6 : battleRate());
}

function setBattlePace(pace: BattlePace): void {
  if (stateMachine.currentState !== GameState.Simulation || director.active || pace === battlePace) return;
  battlePace = pace;
  if (mirrored && handed) battleWorker?.postMessage({ type: "rate", id: handed.id, rate: pace.rate });
  syncHud();
}

function setBattlePaused(paused: boolean): void {
  if (paused && stateMachine.currentState !== GameState.Simulation) paused = false;
  if (paused === battlePaused) return;
  battlePaused = paused;
  if (mirrored && handed) battleWorker?.postMessage({ type: "pause", id: handed.id, paused });
  if (paused) { manual.attack = false; manual.queued = 0; }
  syncHud();
}

/** The living unit whose upright body the pointer's ray passes through first */
function unitUnderPointer(screenX: number, screenY: number): RuntimeUnit | null {
  const ray = scene.createPickingRay(screenX, screenY, Matrix.Identity(), camCtrl.camera);
  const o = ray.origin, d = ray.direction;
  let best: RuntimeUnit | null = null, bestT = Infinity;
  for (const u of placedUnits) {
    if (u.linkedParent || u.isDead || u.hasLeft || u.isBolting || !u.isTargetable) continue;
    const base = groundHeightAt(u.position.x, u.position.z) + u.position.y;
    const top = base + Math.max(0.8, u.body.metrics.overallHeight);
    const r = u.collisionBodyRadius + 0.25;
    // where along the ray it is within r of his upright axis, and whether it is between his feet and his head there
    const ox = o.x - u.position.x, oz = o.z - u.position.z;
    const a = d.x * d.x + d.z * d.z, b = 2 * (ox * d.x + oz * d.z), c = ox * ox + oz * oz - r * r;
    let t0: number, t1: number;
    if (a < 1e-9) { if (c > 0) continue; t0 = 0; t1 = 1e4; } else {
      const disc = b * b - 4 * a * c;
      if (disc < 0) continue;
      t0 = (-b - Math.sqrt(disc)) / (2 * a); t1 = (-b + Math.sqrt(disc)) / (2 * a);
    }
    if (t1 < 0) continue;
    t0 = Math.max(0, t0);
    const y0 = o.y + d.y * t0, y1 = o.y + d.y * t1;
    if (Math.max(y0, y1) < base - 0.2 || Math.min(y0, y1) > top + 0.2) continue;
    if (t0 < bestT) { bestT = t0; best = u; }
  }
  return best;
}

function takeUnit(unit: RuntimeUnit): void {
  if (director.active || galleryCaptureSession || mirrorRole === "worker") return;
  manual.unit = unit;
  manual.yaw = unit.body.root.rotation.y;
  manual.pitch = 0;
  manual.attack = false;
  manual.queued = 0;
  manual.used = true;
  manual.sent = "";
  manual.hits = 0;
  manual.fellAt = -1;
  manual.lastHit = simulation.hitLog[simulation.hitLog.length - 1] ?? null;
  manual.flashUntil = 0;
  clearHeldCameraMotion();
  canvas.requestPointerLock?.();
  syncHud();
}

function letGoUnit(): void {
  if (!manual.unit) return;
  manual.unit = null;
  manual.attack = false;
  manual.queued = 0;
  simulation.manual = null;
  if (mirrored && handed) battleWorker?.postMessage({ type: "manual", id: handed.id, control: null });
  manual.sent = "";
  camCtrl.releaseManual();
  // back up to the battle's view, from his eyes or his shoulder
  if (stateMachine.currentState === GameState.Simulation && !galleryCaptureSession) camCtrl.swoopToBattle(computeBattleFocus());
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  syncHud();
}

/** How long a fallen mount's rider is waited for, s: he steps off in the battle's next step, not in the one it fell in */
const STEPS_OFF = 0.15;

/** Each frame before the battle's steps: the held unit's walk, heading and blow, to the battle where it is fought */
function steerManual(dt: number): void {
  if (stateMachine.currentState !== GameState.Simulation) {
    if (manual.unit) letGoUnit();
    if (battlePaused) { battlePaused = false; syncHud(); }
    return;
  }
  let u = manual.unit;
  if (!u) return;
  // Knocked off his mount, or stepping off it as it falls, the man is the player's as before, on foot (the first of them who lives, where it carried several). Until
  // 2026-12-23 the hold stayed with a horse that bolted, which nothing aims at and which, steered, never left
  if (u.isBolting || u.isDead) {
    const mount = u, man = placedUnits.find((m) => m.cameOff === mount && !m.isDead);
    if (man) { u = manual.unit = man; manual.sent = ""; manual.fellAt = -1; syncHud(); }
    else if (u.isDead && ridersStepOff(u.definition.id)) {
      if (manual.fellAt < 0) manual.fellAt = worldTimeSeconds;
      if (worldTimeSeconds - manual.fellAt < STEPS_OFF) return;
    }
  }
  if (u.isDead || u.hasLeft || u.isBolting) { letGoUnit(); return; }
  const k = heldCameraKeys;
  if (!battlePaused) manual.yaw += ((k.has("KeyE") ? 1 : 0) - (k.has("KeyQ") ? 1 : 0)) * MANUAL_TURN * dt;
  const fwd = (k.has("KeyW") ? 1 : 0) - (k.has("KeyS") ? 1 : 0), side = (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0);
  const fx = Math.sin(manual.yaw), fz = Math.cos(manual.yaw);
  let moveX = fx * fwd + fz * side, moveZ = fz * fwd - fx * side;
  const l = Math.hypot(moveX, moveZ);
  if (l > 1) { moveX /= l; moveZ /= l; }
  // the shore stops him, as nothing in the battle does; and he slows to it, since the battle is a few frames ahead of where the page sees him
  fieldEdge.work(Math.max(3, dt * 300));
  if (l > 0) [moveX, moveZ] = fieldEdge.keep(u.position, moveX, moveZ, u.definition.collisionRadius, u.definition.moveSpeed * MANUAL_EDGE_SLOW);
  // a queued click holds the button down until his swing has started and finished
  const now = performance.now();
  if (manual.queued) {
    const striking = u.isStriking;
    if (manual.phase === 0 && !striking) manual.phase = 1;
    else if (manual.phase === 1 && striking) manual.phase = 2;
    else if (manual.phase === 2 && !striking) manual.queued = 0;
    if (manual.queued && manual.phase < 2 && now > manual.queued) manual.queued = 0;
  }
  const control = { moveX, moveZ, yaw: manual.yaw, attack: (manual.attack || manual.queued > 0) && !battlePaused };
  if (mirrored) {
    const index = unitMirror?.indexOf(u) ?? -1;
    const key = `${index}|${moveX.toFixed(2)}|${moveZ.toFixed(2)}|${manual.yaw.toFixed(3)}|${control.attack}`;
    if (key !== manual.sent && handed) { manual.sent = key; battleWorker?.postMessage({ type: "manual", id: handed.id, control: { index, ...control } }); }
  } else simulation.manual = { unit: u, ...control };
}

/** Each drawn frame: the held unit's health and the blows of his that landed since the last frame */
function updateManualHud(): void {
  const u = manual.unit;
  manualHud.style.display = u ? "" : "none";
  if (!u) { hitMark.className = ""; return; }
  const log = simulation.hitLog;
  // new entries are those after the last one seen (the log drops its oldest past 200)
  let from = manual.lastHit ? log.lastIndexOf(manual.lastHit as (typeof log)[number]) + 1 : 0;
  if (from === 0 && manual.lastHit && log.length >= 200) from = log.length;
  let landed = 0;
  for (let i = from; i < log.length; i++) if (log[i].mine) landed++;
  manual.lastHit = log[log.length - 1] ?? manual.lastHit;
  const now = performance.now();
  if (landed > 0) {
    manual.hits += landed;
    manual.flashUntil = now + 220;
    hitMark.className = "";
    void hitMark.offsetWidth; // restart its animation
  }
  hitMark.className = now < manual.flashUntil ? "on" : "";
  const frac = u.maxHealth > 0 ? Math.max(0, Math.min(1, u.currentHealth / u.maxHealth)) : 0;
  (manualHud.querySelector(".mh-name") as HTMLElement).textContent = u.definition.displayName;
  const fill = manualHud.querySelector(".mh-fill") as HTMLElement;
  fill.style.width = `${(frac * 100).toFixed(1)}%`;
  fill.style.background = frac > 0.5 ? "#6cc04a" : frac > 0.25 ? "#e0b23a" : "#d9493a";
  // while he is down he cannot strike: say so, or a click seems to do nothing
  const down = u.isDowned || u.isToppled ? "  \u00B7  Knocked down" : "";
  (manualHud.querySelector(".mh-hits") as HTMLElement).textContent =
    `${Math.ceil(u.currentHealth)} / ${Math.round(u.maxHealth)}  \u00B7  ${manual.hits} hit${manual.hits === 1 ? "" : "s"} landed${down}`;
}

/**
 * First person: the held unit's own body is left out of the drawn frame (the lens sits inside his head and shoulders), all but what his
 * hands hold, so his weapon is still seen to swing. Hidden for the frame and shown again after it, as the ragdolls put their pose back: the
 * battle never reads a piece's visibility. (His shadow goes with him while he is held.)
 */
const heldSelfHidden: { isVisible: boolean }[] = [];
function hideHeldSelf(): void {
  const u = manual.unit;
  if (!u || manualView !== "first") return;
  const hands = [u.body.rightHand, u.body.leftHand].filter((h): h is NonNullable<typeof h> => !!h);
  for (const m of u.body.root.getChildMeshes(false)) {
    if (!m.isVisible || hands.some((h) => m.isDescendantOf(h))) continue;
    m.isVisible = false;
    heldSelfHidden.push(m);
  }
}
function showHeldSelf(): void {
  for (const m of heldSelfHidden) m.isVisible = true;
  heldSelfHidden.length = 0;
}

/** After the steps, before the frame is drawn: the camera at the held unit's eyes, or behind him */
function aimManualCamera(): void {
  const u = manual.unit;
  if (!u) return;
  const ground = groundHeightAt(u.position.x, u.position.z) + u.position.y;
  const h = Math.max(0.8, u.body.metrics.overallHeight);
  const fx = Math.sin(manual.yaw), fz = Math.cos(manual.yaw);
  if (manualView === "first") {
    const cp = Math.cos(manual.pitch), sp = Math.sin(manual.pitch);
    // a little in front of his face, so his own head and hat are behind the lens
    const ahead = Math.max(0.3, u.collisionBodyRadius * 0.75);
    const eye = new Vector3(u.position.x + fx * ahead, ground + h * 0.9, u.position.z + fz * ahead);
    const look = new Vector3(fx * cp, sp, fz * cp);
    camCtrl.holdManual(eye.add(look.scale(0.5)), Math.atan2(-look.z, -look.x), Math.acos(-sp), 0.5, MANUAL_EYE_FOV);
  } else {
    const target = new Vector3(u.position.x, ground + h * 0.85, u.position.z);
    const radius = Math.min(30, Math.max(4, h * 2.2 + 2.5));
    const beta = Math.min(1.5, Math.max(0.45, 1.15 - manual.pitch * 0.6)), alpha = Math.atan2(-fz, -fx);
    // nearer where a wall or the hill behind him is in the way
    camCtrl.holdManual(target, alpha, beta, scout ? scout.room(target, alpha, beta, radius) : radius);
  }
}

if (mirrorRole !== "worker") {
  // Settings: the held unit's view (first or third person), kept in this browser
  setManualView(manualView);
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=manualView]")) {
    input.addEventListener("change", () => { if (input.checked) setManualView(input.value === "third" ? "third" : "first"); });
  }
  // How much of the picture is drawn: as the card can, or as the player says (render/pace.ts)
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=picture]")) {
    input.checked = input.value === pace?.choice;
    input.addEventListener("change", () => { if (input.checked) pace?.choose(input.value as PictureChoice); });
  }
  // The sound: the M key's, and all a finger has for it
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=sound]")) {
    input.addEventListener("change", () => { if (input.checked) { sfx.setMuted(input.value === "off"); syncSoundSwitch(); } });
  }
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=volume]")) {
    input.addEventListener("input", () => { sfx.setVolume(Number(input.value) / 100); if (sfx.muted) sfx.setMuted(false); syncSoundSwitch(); });
    // (let go, it is heard as loud as it now is)
    input.addEventListener("change", () => sfx.place(camCtrl.camera.target, 4));
  }
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=music]")) {
    input.addEventListener("change", () => { if (input.checked) { music?.setOn(input.value === "on"); syncSoundSwitch(); } });
  }
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=musicVolume]")) {
    input.addEventListener("input", () => { music?.setVolume(Number(input.value) / 100); music?.setOn(true); syncSoundSwitch(); });
    input.addEventListener("change", () => music?.soundOut());
  }
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=healthBars]")) {
    input.addEventListener("change", () => { if (input.checked) setHealthBarsShown(input.value === "on"); });
  }
  for (const tab of undoTabs) tab?.addEventListener("click", () => undoEdit());
  document.getElementById("btnSettings")?.addEventListener("click", () => showSettings(!settingsPanelEl?.classList.contains("visible")));
  document.getElementById("btnSettingsClose")?.addEventListener("click", () => showSettings(false));
  const steps = document.getElementById("firstSteps");
  if (steps) firstSteps = new FirstSteps(steps, clearedScenarioCount() > 0, () => battleHost.lay(READY_BATTLES[0]));
  document.getElementById("btnFirstSteps")?.addEventListener("click", () => { firstBattle = false; firstSteps?.again(); showSettings(false); });
  // The whole screen, where the browser gives a page that (an iPhone does not, but a game put on its home screen opens so: public/app.webmanifest)
  const full = document.getElementById("btnFullScreen");
  if (full && document.fullscreenEnabled) {
    full.hidden = false;
    full.addEventListener("click", () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" })).catch(() => {}); showSettings(false); });
    document.addEventListener("fullscreenchange", () => { full.textContent = document.fullscreenElement ? "Leave full screen" : "Full screen"; });
  }
  // A press beside the open settings puts them away, and on the field that is all it does: it would set a man down there besides
  window.addEventListener("pointerdown", (e) => {
    const at = e.target;
    if (!settingsPanelEl?.classList.contains("visible") || (at instanceof Element && at.closest("#settingsPanel, #btnSettings"))) return;
    showSettings(false);
    if (at === canvas) e.stopImmediatePropagation();
  }, { capture: true });
  document.getElementById("btnPauseBattle")?.addEventListener("click", () => setBattlePaused(!battlePaused));
  document.getElementById("btnPaceBattle")?.addEventListener("click", () => setBattlePace(PACES[(PACES.indexOf(battlePace) + 1) % PACES.length]));
  // The battle's tabs come with the mouse and go when it rests, unless it rests on them (as it was left by the click on Start it does not count). They show
  // themselves for a while as a battle opens
  let barTimer: ReturnType<typeof setTimeout> | undefined, mouseMoved = false;
  const wakeBar = (ms: number): void => {
    bodyEl.classList.add("bar-up");
    clearTimeout(barTimer);
    barTimer = setTimeout(() => { if (mouseMoved && document.querySelector("#battleBar:hover")) wakeBar(1000); else bodyEl.classList.remove("bar-up"); }, ms);
  };
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || manual.unit || !bodyEl.classList.contains("in-battle") || (e.movementX === 0 && e.movementY === 0)) return;
    mouseMoved = true;
    wakeBar(2500);
  });
  stateMachine.onStateChanged((state) => { if (state === GameState.Simulation) { mouseMoved = false; wakeBar(4000); } syncHud(); });
  // A button clicked is done with: left in its hands, the next Space would press it again
  document.addEventListener("click", (e) => { if (e.detail > 0 && e.target instanceof Element) e.target.closest("button")?.blur(); });
  // Chrome's first move after the pointer locks can carry the jump from where the cursor stood (hundreds of pixels): it and any move that
  // large are dropped, so taking a unit does not throw his aim at the sky
  let freshLock = false;
  document.addEventListener("pointerlockchange", () => { freshLock = document.pointerLockElement === canvas; });
  document.addEventListener("mousemove", (e) => {
    if (!manual.unit || document.pointerLockElement !== canvas || battlePaused) return;
    if (freshLock) { freshLock = false; return; }
    if (Math.abs(e.movementX) > 150 || Math.abs(e.movementY) > 150) return;
    manual.yaw += e.movementX * MANUAL_LOOK;
    manual.pitch = Math.min(1.0, Math.max(-1.2, manual.pitch - e.movementY * MANUAL_LOOK));
  });
  window.addEventListener("mouseup", (e) => { if (e.button === 0) manual.attack = false; });
}
impactPresentation.onBlast = (x, y, z, scale) => {
  if (mirrorRole === "worker") mirrorCues.push({ k: "blast", at: [x, y, z], scale });
  else blockDebris?.blast(x, y, z, scale);
};
// Dust in the lamp light and the sway of the light on the water (render/ambient.ts)
const ambient = polishOn("motes") || polishOn("shimmer") ? new Ambient(scene, camCtrl.camera, { motes: polishOn("motes"), shimmer: polishOn("shimmer") }) : null;
/**
 * Before each drawn frame, wherever it is drawn from (the loop, advanceTime, a capture's renderWhenReady). A capture shot (the capture scripts
 * and the gallery put capture-mode on the body) is of the set and the men: the bases, the dust and the edge blur, which serve the eye in
 * play, stay out of it, so thumbnails and the judges' sheets are sharp from edge to edge.
 */
function syncPolish(): void {
  const shot = bodyEl.classList.contains("capture-mode");
  unitLife?.sync(placedUnits, worldTimeSeconds, shot || stateMachine.currentState !== GameState.Result ? null : lifeWinner());
  teamBases?.sync(shot ? NO_UNITS : placedUnits, seatOf);
  yards?.sync(engine.getDeltaTime() / 1000, guidesOn && !shot && stateMachine.currentState === GameState.Placement, { red: !inLevel() || mySide() === 0, blue: !inLevel() || mySide() === 1 }, getUnit(selectedUnitId)?.collisionRadius ?? 0.5);
  if (battleMarks) battleMarks.hazards = activeMapInstance.hazards;
  battleMarks?.sync(placedUnits, stateMachine.currentState === GameState.Simulation || stateMachine.currentState === GameState.Result, !shot);
  grass?.sync(worldTimeSeconds, battleMarks?.texture ?? null);
  if (blockDebris) { blockDebris.obstacles = activeMapInstance.obstacles; blockDebris.sync(worldTimeSeconds, stateMachine.currentState === GameState.Simulation || stateMachine.currentState === GameState.Result); }
  cotton?.sync(worldTimeSeconds, stateMachine.currentState === GameState.Simulation || stateMachine.currentState === GameState.Result || worldTimeSeconds < titleWoolUntil);
  setAmbientClock(worldTimeSeconds);
  spells?.sync();
  ambient?.sync(!shot);
  if (finish) { finish.lensOn = !shot; finish.now = worldTimeSeconds; }
}
projectileSystem.visualEffects = visualEffects;
projectileSystem.impactPresentation = impactPresentation;
const unitFactory = new UnitFactory(scene);
// ?physics=debug (physics/debugView.ts): every unit's collision shapes drawn in wireframe over it
const shapeOverlay = physicsMode === "debug" ? new ShapeOverlay(scene) : null;
if (shapeOverlay) {
  scene.onBeforeRenderObservable.add(() => {
    for (const unit of placedUnits) {
      if (!shapeOverlay.has(unit)) shapeOverlay.set(unit, unit.body.root, unitFit(unitFactory, unit).shapes);
    }
    shapeOverlay.update();
  });
}
// ?physics=hits (physics/hits.ts): missiles and blows land on body parts, each unit's shapes fitted on first use
const partHits = new PartHits((unit) => unitFit(unitFactory, unit).shapes);
partHits.enabled = partHitsOn(physicsMode);
simulation.partHits = partHits;
projectileSystem.partHits = partHits;
// ?physics=ragdoll (physics/ragdolls.ts): men who fall are ragdolls, drawn onto their joints before each frame (before the terrain lift)
const ragdolls = new Ragdolls();
ragdolls.enabled = ragdollsOn(physicsMode); ragdolls.living = livingInWorld(physicsMode); ragdolls.soft = softLiving; ragdolls.freeFallen = freeFallenOn(physicsMode); simulation.crowdParts = crowdPartsFor(physicsMode); balance.mode = balanceFor(physicsMode); impact.mode = impactFor(physicsMode);
const weaponBodies = new WeaponBodies(partHits, ragdolls); weaponBodies.enabled = swings.mode === "body"; simulation.weapons = weaponBodies; ragdolls.weaponTurn = (unit) => weaponBodies.turnOf(unit);
// Falling from the body (physics/swings.ts BODY_FALL): with the weapon bodies, unless ?falls=0
swings.falls = new URLSearchParams(location.search).get("falls") !== "0";
const applyFalls = (): void => {
  const on = swings.mode === "body" && swings.falls;
  ragdolls.bodyFalls = on;
  RuntimeUnit.fallsFromBody = on ? (unit) => unit.canFallFromBody && ragdolls.hasSoft(unit) : null;
};
applyFalls();
simulation.ragdolls = ragdolls; RuntimeUnit.onBlow = (unit, x, y, z) => ragdolls.softKick(unit, x, y, z); ragdolls.fitOf = (unit) => unitFit(unitFactory, unit, true).shapes; balance.stanceOf = (unit) => ragdolls.livingShape(unit as RuntimeUnit); (window as unknown as { __balance: typeof balance }).__balance = balance;
ragdolls.install(scene);
/** The side left standing at the result, or null for a draw */
function lifeWinner(): number | null {
  const a = simulation.getLivingCount(0), b = simulation.getLivingCount(1);
  return a === b || replayBroken ? null : a > b ? 0 : 1;
}
(window as any).__ragdolls = ragdolls; // for timing scripts
(window as any).__simulation = simulation; // for measuring scripts (scenario-spread.mjs SETUP)
(window as any).__scene = scene; // for look and timing scripts
(window as any).__yards = yards;
unitFactory.shadowGenerator = shadowGen;
const unitRigs = new UnitRigs(scene);
// ?shadowproxy=0 leaves every piece of a unit as its own shadow caster, to compare against
if (new URLSearchParams(location.search).get("shadowproxy") !== "0") unitFactory.shadowProxies = new ShadowProxies(scene, shadowGen, unitRigs);
// ?batch=0 draws every piece of a unit on its own, to compare against
if (new URLSearchParams(location.search).get("batch") !== "0") unitFactory.drawBatches = new DrawBatches(scene, unitRigs);
if (new URLSearchParams(location.search).get("piecematrix") === "0") pieceWorld.plain = true;
let activeMapInstance: BattleMapInstance = loadBattleMap(scene, DEFAULT_BATTLE_MAP_ID);
showGuides(true);
// Visual terrain height (map/terrain.ts): everything in the scene so far is fixed; units, missiles and effects made from here on are drawn on the
// active map's ground. Its draw-time lift is the last before-render observer, after the sim's step.
installTerrainLift(scene);
// The drawn-only motions of the men and machines (render/unitLife.ts): written after the ragdolls' poses and the lift, over both, and put
// back before either
const lifeOptions = { wheels: polishOn("wheels"), sway: polishOn("sway"), cheer: polishOn("cheer"), nock: polishOn("nock"), gear: polishOn("gear"), wear: polishOn("wear"), faces: polishOn("faces"), carry: polishOn("carry"), heads: polishOn("heads"), falls: polishOn("falls") };
const unitLife = Object.values(lifeOptions).some(Boolean) ? new UnitLife(scene, lifeOptions) : null;
if (unitLife) {
  // A big body comes down in a ring of dust, and is heard and felt; a broken tank smokes; one cleared away goes in a cloud
  unitLife.keel.onThud = (x, y, z, size) => {
    cotton?.burst(BURST.trample, worldTimeSeconds, x, y, z, Math.min(3.2, size * 0.55), 0, 1, 1, 1);
    if (size > 3) { camCtrl.shake(0.05 + 0.012 * size); sfx.heavyImpact(0.08 + 0.02 * size); }
  };
  unitLife.keel.onSmoke = (x, y, z, size) => cotton?.burst(BURST.fume, worldTimeSeconds, x, y, z, size, 0, 0.17, 0.16, 0.155);
  unitLife.keel.onGone = (x, y, z, size) => cotton?.burst(BURST.smoke, worldTimeSeconds - 0.08, x, y, z, 1.2 + size * 1.05, 0, 0.93, 0.9, 0.84); // (at its full size as the body goes)
}
setActiveHeightField(activeMapInstance.height ?? null);
setShutGround(activeMapInstance.hazards, activeMapInstance.obstacles);
RuntimeUnit.obstacles = buildRuntimeObstacles(activeMapInstance);
ragdolls.setObstacles(RuntimeUnit.obstacles);
RuntimeUnit.hazards = activeMapInstance.hazards;
let placementValidator = new PlacementValidator(activeMapInstance.placementZones ?? activeMapInstance.zones, activeMapInstance.obstacles, activeMapInstance.hazards);
simulation.configureNavigation(
  activeMapInstance.zones,
  activeMapInstance.obstacles,
  activeMapInstance.hazards,
);

let budgetSystem = new BudgetSystem(
  BATTLE_CONFIG.teamABudget, BATTLE_CONFIG.teamBBudget, BATTLE_CONFIG.maxUnitsPerTeam,
);

let selectedUnitId = "tribal.clubber";
let selectedRosterIndex = 0;
const placedUnits: RuntimeUnit[] = [];
let countdownTimer: ReturnType<typeof setTimeout> | null = null;
let statusTimer: ReturnType<typeof setTimeout> | null = null;
let removeMode = false;
let worldTimeSeconds = 0;
let activeScenario: ScenarioSpec | null = null;
let campaignSession: CampaignSessionState | null = null;
/**
 * Someone's challenge on the field (core/battleCode.ts): his army stands locked, and the player has the other side and so many coins to beat it with. All that holds in a
 * level holds here, but that every unit may be bought and that the player may be blue. `made`: it is his own, tried out from the board it was made on, and this was the field
 */
let challenge: { it: Challenge; mine: number; made: Battle | null; words: string } | null = null;
/** Whether the field is not all the player's: a level's, or a challenge */
const inLevel = (): boolean => campaignSession !== null || challenge !== null;
/** Which side he has there */
const mySide = (): number => challenge?.mine ?? 0;
let selectedCampaignId: CampaignId | null = null;
let selectedCampaignScenarioId: string | null = null;
const lockedCampaignRootIds = new Set<number>();
let pendingCampaignResolutionTimer: ReturnType<typeof setTimeout> | null = null;
let pendingCampaignResultAction: "retry" | "advance" = "retry";
let lastBattleRecap: BattleRecap | null = null;
let galleryCaptureSession: {
  scenarioId: string;
  cameraBeforeGallery: CameraViewState;
} | null = null;
RuntimeUnit.timeNowSeconds = () => worldTimeSeconds;

/**
 * How the page opens: under a wooden cover until the set can be drawn, then on the title's own scene (render/title.ts), if there is to be one.
 * Null once it is over; loading a map, starting a battle or a script's skipTitleIntro ends it at once.
 */
let titleIntro: { scene: Title | null; timer: ReturnType<typeof setTimeout> | null } | null = titleIntroEl ? { scene: null, timer: null } : null;
/** The title's last puffs of wool are let hang this long into the placement view (world time) */
let titleWoolUntil = -Infinity;
/** How long the cover waits for a card still building shaders */
const TITLE_COVER_MOST_MS = 15000;

/**
 * Calls `then` once the card draws the whole picture at its ease, or after `most` milliseconds whatever it does. The first frame with everything in it can
 * take a second or two after the shaders are built, so it is asked when it is done with one (WebGL 2); then a few more must come quickly, or as many as
 * eight at a slow card's own pace. It stops asking once nobody is `waiting`.
 */
function oncePictureStands(waiting: () => boolean, most: number, then: () => void): void {
  const began = performance.now(), gl = (engine as unknown as { _gl?: WebGL2RenderingContext })._gl, fences = engine.webGLVersion >= 2 && !!gl?.fenceSync;
  let whole: WebGLSync | null = null, from = -1, done = -1, easy = 0;
  const look = (): void => {
    if (!waiting()) return;
    if (!scene.isReady() || !engine.areAllEffectsReady()) { whole = null; from = done = -1; easy = 0; }
    else if (from < 0) from = engine.frameId;
    else if (done >= 0) easy = engine.getDeltaTime() < 60 ? easy + 1 : 0;
    else if (engine.frameId > from) {
      if (!fences) done = engine.frameId;
      else if (!whole) whole = gl!.fenceSync(gl!.SYNC_GPU_COMMANDS_COMPLETE, 0);
      else if (gl!.getSyncParameter(whole, gl!.SYNC_STATUS) === gl!.SIGNALED) { gl!.deleteSync(whole); whole = null; done = engine.frameId; }
    }
    if ((done >= 0 && (easy >= 3 || engine.frameId > done + 8)) || performance.now() - began > most) then();
    else setTimeout(look, 16);
  };
  look();
}

async function openTitleIntro(): Promise<void> {
  await (window as any).artReady;
  if (!titleIntro) return;
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (cotton) cotton.warming = true;
  if (!headless && polishOn("title") && !calm && titleIntroEl?.isConnected && !bodyEl.classList.contains("capture-mode") && stateMachine.currentState === GameState.Placement && placedUnits.length === 0) {
    lookFromOpening(); // (where the title's camera comes to rest)
    titleIntro.scene = new Title(scene, camCtrl.camera, {
      puff: (x, y, z, size) => {
        titleWoolUntil = worldTimeSeconds + 1.6;
        cotton?.burst(size < 2 ? BURST.kick : BURST.smoke, worldTimeSeconds, x, y, z, size, 0, 0.95, 0.91, 0.82);
      },
      blast: (x, y, z, size) => {
        if (!cotton) return;
        titleWoolUntil = worldTimeSeconds + 4;
        // (the lawn is left as it was: nothing has been fought on it)
        const scorch = cotton.onScorch;
        cotton.onScorch = null;
        cotton.burst(BURST.blast, worldTimeSeconds, x, y, z, size, 0, 1, 1, 1);
        cotton.onScorch = scorch;
      },
      gust: (x, z, r) => grass?.gust(x, z, r, worldTimeSeconds),
      cast: (meshes) => { for (const m of meshes) shadowGen.addShadowCaster(m, false); },
      uncast: (meshes) => { for (const m of meshes) shadowGen.removeShadowCaster(m, false); },
    }, { lamp: lampSide(scene), solids: activeMapInstance.obstacles.map((o) => ({ x: o.center.x, z: o.center.z, r: o.type === "box" ? Math.max(o.halfX, o.halfZ) : o.radius })), grass: grass?.shown ? GRASS.tall : 0 });
    bodyEl.classList.add("title-showing");
    showGuides(false);
  }
  // A script may have taken the cover off the page meanwhile
  const covered = (): boolean => {
    if (titleIntro && (headless || !titleIntroEl?.isConnected)) dismissTitleIntro();
    return titleIntro !== null;
  };
  oncePictureStands(covered, TITLE_COVER_MOST_MS, () => {
    if (cotton) cotton.warming = false;
    titleIntroEl!.classList.add("lift");
    if (titleIntro!.scene) titleIntro!.scene.start();
    else titleIntro!.timer = setTimeout(dismissTitleIntro, 700);
  });
}

/** The title's next frame; when it has run, the page is the player's */
function stepTitleIntro(dt: number): void {
  if (!titleIntro?.scene) return;
  // a script that takes the title off the page, or the interface off the picture, wants the battlefield
  if (!titleIntroEl?.isConnected || bodyEl.classList.contains("capture-mode")) { dismissTitleIntro(); return; }
  titleIntro.scene.update(dt);
  if (titleIntro.scene.over) dismissTitleIntro();
}

function dismissTitleIntro(): void {
  if (!titleIntro) return;
  if (titleIntro.timer) clearTimeout(titleIntro.timer);
  if (titleIntro.scene) { titleIntro.scene.dispose(); showGuides(stateMachine.currentState === GameState.Placement); }
  titleIntro = null;
  if (camCtrl.atOpening) lookFromOpening(); // (the window may have been turned while it ran)
  if (cotton) cotton.warming = false;
  titleIntroEl?.remove();
  bodyEl.classList.remove("title-showing");
  spells?.warm();
  setTimeout(readyCampaignMap, 600);
}

if (titleIntro) {
  if (document.readyState === "complete") setTimeout(openTitleIntro, 0);
  else window.addEventListener("load", openTitleIntro, { once: true });
  // A click or a key while the title plays only hurries it: the ground under the cursor is still on its way
  const hurry = (e: Event): void => {
    if (!titleIntro) { for (const kind of kinds) window.removeEventListener(kind, hurry, true); return; }
    if (!titleIntro.scene || (e instanceof KeyboardEvent && /^(Shift|Control|Alt|Meta|F\d+)$/.test(e.key))) return;
    if (e.type !== "contextmenu" && e.type !== "click") titleIntro.scene.hurry();
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };
  const kinds = ["pointerdown", "mousedown", "touchstart", "click", "contextmenu", "wheel", "keydown"];
  for (const kind of kinds) window.addEventListener(kind, hurry, { capture: true, passive: false });
}

function rotateOffsetByYaw(offset: Vector3, yaw: number): Vector3 {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return new Vector3(
    offset.x * cos + offset.z * sin,
    offset.y,
    -offset.x * sin + offset.z * cos,
  );
}

function getCompositeRoot(unit: RuntimeUnit): RuntimeUnit {
  let current = unit;
  while (current.linkedParent) {
    current = current.linkedParent;
  }
  return current;
}

function collectCompositeUnits(root: RuntimeUnit, bucket = new Set<RuntimeUnit>()): Set<RuntimeUnit> {
  if (bucket.has(root)) return bucket;
  bucket.add(root);
  for (const child of root.linkedChildren) {
    collectCompositeUnits(child, bucket);
  }
  return bucket;
}

function removeRuntimeUnitTree(rootUnit: RuntimeUnit, refund = false): void {
  const root = getCompositeRoot(rootUnit);
  const units = [...collectCompositeUnits(root)];
  for (const unit of units) {
    simulation.unregisterUnit(unit);
  }
  for (const unit of units) {
    const idx = placedUnits.indexOf(unit);
    if (idx >= 0) placedUnits.splice(idx, 1);
  }
  for (const unit of [...units].reverse()) {
    unit.dispose();
  }
  if (refund) {
    budgetSystem.refund(root.team, root.definition.cost);
    updateBudgetDisplay();
  }
}

function spawnLinkedActorsForParent(parent: RuntimeUnit): void {
  const preset = getLinkedActorPreset(parent.definition.id);
  if (!preset) return;

  for (const actor of preset.actors) {
    spawnLinkedActor(parent, actor, preset.parentRoleLabel);
  }
}

function applyLinkedParentSemantics(unit: RuntimeUnit): void {
  const preset = getLinkedActorPreset(unit.definition.id);
  if (!preset || unit.linkedParent) return;
  unit.setDecorativeStandinsSuppressed(true);
  if (preset.disableParentEmitter) {
    unit.setPrimaryEmitterEnabled(false);
  }
  recordSpawn(unit, { standinsSuppressed: true, primaryEmitterOff: !!preset.disableParentEmitter });
}

function spawnLinkedActor(parent: RuntimeUnit, actor: LinkedActorSpec, parentRoleLabel?: string): RuntimeUnit | null {
  const initialPosition = parent.position.add(rotateOffsetByYaw(actor.offset, parent.body.root.rotation.y));
  const child = spawnRuntimeUnit(parent.definition.id, parent.team, initialPosition, {
    role: actor.relation === "attachment" ? "attachment" : actor.relation,
    countsTowardVictory: actor.semantics.victoryRouting === "self",
    linkedParent: parent,
    linkedRelation: actor.relation,
    visualOverride: actor.visual,
    suppressDecorativeOperators: true,
    forceArticulatedBody: true,
  });
  if (!child) return null;

  child.configureAnchoredLink({
    roleLabel: actor.label,
    parentRoleLabel,
    offset: actor.offset,
    attackOriginOffset: actor.attackOriginOffset,
    smokeOriginOffset: actor.smokeOriginOffset,
    impactOriginOffset: actor.impactOriginOffset,
    syncFacing: actor.syncFacing,
    targetable: actor.semantics.targetable,
    combatEmitter: actor.semantics.combatEmitter,
    damageRouting: actor.semantics.damageRouting,
    victoryRouting: actor.semantics.victoryRouting,
    moveMode: actor.semantics.moveMode,
    cleanupPolicy: actor.semantics.cleanupPolicy,
    detachOnParentDeath: actor.semantics.detachOnParentDeath,
    actionPreset: actor.semantics.actionPreset,
    contributionChannels: actor.semantics.contributionChannels,
    healthOverride: actor.semantics.healthOverride,
    impactOrigin: actor.semantics.impactOrigin,
  });
  parent.detachLinkedChild(child);
  parent.attachLinkedChild(child, actor.relation);
  if (actor.hideBaseBody) {
    child.setBaseBodyVisible(false);
    recordSpawn(child, { baseBodyHidden: true });
  }
  child.setHealthBarVisible(false);
  return child;
}

function spawnRuntimeUnit(
  unitId: string,
  team: number,
  position: Vector3,
  options: SpawnUnitOptions = {},
): RuntimeUnit | null {
  if (mirrorRole !== "worker") return buildRuntimeUnit(unitId, team, position, options);
  // The worker: a unit the battle makes is sent to the page as its spawn call (the page builds the same unit), and its nodes are not the scene mirror's
  if (mirrorSpawnDepth === 0 && stateMachine.currentState === GameState.Simulation) {
    const placeOf = (u?: RuntimeUnit): number => (u ? unitMirror!.indexOf(u) : -1);
    mirrorSpawns.push({ unitId, team, at: [position.x, position.y, position.z], options: { ...options, linkedParent: placeOf(options.linkedParent), cameOff: placeOf(options.cameOff) }, boards: { ...boardsBuilt } });
  }
  mirrorSpawnDepth++;
  sceneMirrorSource!.suspended++;
  try { return buildRuntimeUnit(unitId, team, position, options); } finally { mirrorSpawnDepth--; sceneMirrorSource!.suspended--; }
}

function buildRuntimeUnit(
  unitId: string,
  team: number,
  position: Vector3,
  options: SpawnUnitOptions = {},
): RuntimeUnit | null {
  const def = getUnit(unitId);
  if (!def) return null;
  const preset = !options.linkedParent ? getLinkedActorPreset(def.id) : undefined;
  const visualOverride = options.visualOverride ?? (
    preset?.suppressParentSpecial ? { ...getUnitVisual(def.id), special: "none" as const } : undefined
  );
  const unit = unitFactory.spawn(def, team, position, {
    visualOverride,
    suppressDecorativeOperators: options.suppressDecorativeOperators ?? Boolean(preset),
    forceArticulatedBody: options.forceArticulatedBody,
  });
  const role = options.role ?? "placed";
  const countsTowardVictory = options.countsTowardVictory ?? (role === "placed" || role === "summoned");
  unit.setSpawnRole(role, countsTowardVictory);
  unit.cameOff = options.cameOff ?? null;
  unit.company = (options.linkedParent ?? options.cameOff ?? unit).company;
  unit.setDecorativeStandinsSuppressed(options.suppressDecorativeOperators ?? Boolean(preset));
  recordSpawn(unit, {
    options: { visualOverride, suppressDecorativeOperators: options.suppressDecorativeOperators ?? Boolean(preset), forceArticulatedBody: options.forceArticulatedBody },
    standinsSuppressed: options.suppressDecorativeOperators ?? Boolean(preset),
  });
  if (options.expireAfterSeconds !== undefined) {
    unit.setLifetime(options.expireAfterSeconds, worldTimeSeconds);
  }
  if (options.linkedParent && options.linkedRelation) {
    options.linkedParent.attachLinkedChild(unit, options.linkedRelation);
  }
  placedUnits.push(unit);
  unit.buildMaces();
  unitMirror?.note(unit);
  simulation.registerUnit(unit);
  if (preset && !options.linkedParent) {
    applyLinkedParentSemantics(unit);
    spawnLinkedActorsForParent(unit);
  }
  return unit;
}

simulation.spawnUnitById = spawnRuntimeUnit;

// ─── Undo ───
// Ctrl+Z and the Undo tab take back what was last done to the player's men in placement, Ctrl+Y brings it back (ui/fieldEdits.ts)
const sandboxEdits = new FieldEdits(true), levelEdits = new FieldEdits(false);
const edits = (): FieldEdits => (inLevel() ? levelEdits : sandboxEdits);
/** A row being painted (the paint stroke, below): one step, however many men */
let paintStroke: { lastX: number; lastZ: number; team: number | null } | null = null;
/** An undo is moving men about, or a level is setting its own down: no step of the player's */
let settingMen = false;
/** The field that came by a link: as long as it stands so the address keeps the link, and the page opened anew has it again */
let linked: string | null = null;

function playersMen(): RuntimeUnit[] {
  return placedUnits.filter((unit) => !unit.linkedParent && unit.spawnRole === "placed" && !isCampaignUnitLocked(unit));
}

function manOf(unit: RuntimeUnit): Man {
  return { id: unit.definition.id, team: unit.team, x: unit.spawnPosition.x, z: unit.spawnPosition.z, yaw: unit.body.root.rotation.y };
}

/** Looks at the field, wherever it may have changed */
function noteField(): void {
  if (mirrorRole === "worker" || headless || settingMen || paintStroke || stateMachine.currentState !== GameState.Placement) return;
  keepLink();
  edits().note(challenge ? challengeCode(challenge.it) : campaignSession ? `${campaignSession.scenarioId}${campaignSession.unlimited ? " unlimited" : ""}` : activeMapInstance.id, playersMen().map(manOf));
  syncUndo();
}

function syncUndo(): void {
  for (const tab of undoTabs) tab?.setAttribute("aria-disabled", String(!edits().canUndo));
}

/** Has the player's men stand as `men` says: those who do stay, and the others go or come. Returns how many could not (a unit there is no more, or no money for it) */
function setMen(men: readonly Man[]): number {
  const wanted = new Map<string, number>();
  for (const m of men) wanted.set(manKey(m), (wanted.get(manKey(m)) ?? 0) + 1);
  const take = (m: Man): boolean => { const n = wanted.get(manKey(m)) ?? 0; wanted.set(manKey(m), n - 1); return n > 0; };
  let left = 0;
  settingMen = true;
  try {
    let gone: Vector3 | null = null, come: RuntimeUnit | null = null;
    for (const unit of playersMen()) if (!take(manOf(unit))) { gone = unit.position.clone(); removeRuntimeUnitTree(unit, true); }
    for (const [k, n] of wanted) if (n < 0) wanted.set(k, 0);
    for (const m of men) {
      if (!take(m)) continue;
      const def = getUnit(m.id);
      if (!def || (!campaignSession?.unlimited && !budgetSystem.trySpend(m.team, def.cost))) { left++; continue; }
      const unit = spawnRuntimeUnit(m.id, m.team, new Vector3(m.x, 0, m.z));
      if (unit) { if (!Number.isNaN(m.yaw)) unit.turnAtSpawn(m.yaw - unit.body.root.rotation.y); come = unit; }
    }
    if (come) sfx.place(come.position, come.definition.mass); else if (gone) sfx.remove(gone);
  } finally { settingMen = false; }
  updateBudgetDisplay();
  return left;
}

function undoEdit(back = true): void {
  if (stateMachine.currentState !== GameState.Placement || paintStroke || setCover) return;
  noteField();
  const field = back ? edits().undo() : edits().redo();
  if (!field) { showStatus(back ? "Nothing to undo." : "Nothing to redo."); return; }
  lookAway();
  unitBoard.hide();
  if (inLevel() || field.place === activeMapInstance.id) { setMen(field.men); return; }
  // (from before another map was laid out)
  const map = field.place as BattleMapId;
  changeSet(map, mapTitle(map), () => { standOn(map, field.men); });
}

// ─── HUD ───
function updateBudgetDisplay(): void {
  // Both sides show at once, the first on the left and the second on the right: how many men, and by the coin what they cost. In a level the player's own cost stands against what there is to spend.
  const level = inLevel(), mine = mySide();
  const roots = placedUnits.filter((unit) => !unit.linkedParent);
  const worth = (team: number): number => roots.reduce((sum, unit) => sum + (unit.team === team ? unit.definition.cost : 0), 0);
  const count = (team: number): number => roots.filter((unit) => unit.team === team).length;
  for (const [team, amountEl, unitsEl, all] of [[0, budgetAmountEl, budgetUnitsEl, BATTLE_CONFIG.teamABudget], [1, budgetAmountBEl, budgetUnitsBEl, BATTLE_CONFIG.teamBBudget]] as const) {
    if (level && team === mine) {
      const spent = document.createElement("span"), of = document.createElement("i");
      of.textContent = ` / ${campaignSession?.unlimited ? "∞" : worth(team) + budgetSystem.getRemaining(team)}`;
      spent.append(String(worth(team)), of);
      amountEl.replaceChildren(spent);
    } else amountEl.textContent = String(level ? worth(team) : all - budgetSystem.getRemaining(team));
    unitsEl.textContent = String(count(team));
  }
  updateCampaignStatusDisplay();
  markTooDear();
  noteField();
}

/** In a level, the cards of what the money left cannot buy */
function markTooDear(): void {
  const bound = inLevel() && !campaignSession?.unlimited;
  for (const card of unitGridEl.children as HTMLCollectionOf<HTMLElement>) {
    const def = getUnit(card.dataset.id ?? "");
    card.classList.toggle("too-dear", Boolean(bound && def && !budgetSystem.canAfford(mySide(), def.cost)));
  }
}

function updateSelectedUnitDisplay(): void {
  const def = getUnit(selectedUnitId);
  if (def) {
    selectedUnitEl.textContent = "";
  } else {
    selectedUnitEl.textContent = "Remove Mode";
  }
}

/** What is said there is why the last click set no one down */
let statusRefuses = false;
function showStatus(msg: string, refuses = false): void {
  statusTextEl.textContent = msg;
  statusRefuses = refuses;
  if (statusTimer) clearTimeout(statusTimer);
  // (said under the cover of a field still to come, it stays until that has been off as long: `changeSet`)
  statusTimer = bodyEl.classList.contains("set-coming") ? null : setTimeout(() => { statusTextEl.textContent = ""; }, 2500);
}

/** Where the player has come to, unless a cover with its name on it has just told him */
function sayPlace(line: string): void { showStatus(setCover ? "" : line); }

function clearPendingCampaignResolution(): void {
  if (!pendingCampaignResolutionTimer) return;
  clearTimeout(pendingCampaignResolutionTimer);
  pendingCampaignResolutionTimer = null;
}

function loadMapById(mapId: BattleMapId): void {
  if (clearStagePresentation()) forgetField();
  if (activeMapInstance.id === mapId) return;
  putUpMap(mapId);
}

function putUpMap(mapId: BattleMapId): void {
  activeMapInstance.dispose?.();
  activeMapInstance = loadBattleMap(scene, mapId);
  showGuides(guidesOn);
  setActiveHeightField(activeMapInstance.height ?? null);
  setShutGround(activeMapInstance.hazards, activeMapInstance.obstacles);
  forgetField();
  RuntimeUnit.obstacles = buildRuntimeObstacles(activeMapInstance);
  ragdolls.setObstacles(RuntimeUnit.obstacles);
  RuntimeUnit.hazards = activeMapInstance.hazards;
  placementValidator = new PlacementValidator(activeMapInstance.placementZones ?? activeMapInstance.zones, activeMapInstance.obstacles, activeMapInstance.hazards);
  simulation.configureNavigation(
    activeMapInstance.zones,
    activeMapInstance.obstacles,
    activeMapInstance.hazards,
  );
  updateCampaignStatusDisplay();
  noteField();
}

function buildRuntimeObstacles(mapInstance: BattleMapInstance): Obstacle[] {
  const hazardObstacles: Obstacle[] = mapInstance.hazards.map((hazard) => (
    hazard.shape === "box"
      ? {
          type: "box",
          center: hazard.center.clone(),
          halfX: hazard.halfX,
          halfZ: hazard.halfZ,
        }
      : {
          type: "cylinder",
          center: hazard.center.clone(),
          radius: hazard.radius,
        }
  ));
  return [
    ...mapInstance.obstacles,
    ...hazardObstacles,
  ];
}

function getActiveCampaignDefinition(): CampaignDefinition | null {
  return getCurrentCampaignDefinition(campaignSession);
}

function isCampaignUnitLocked(unit: RuntimeUnit): boolean {
  return lockedCampaignRootIds.has(getCompositeRoot(unit).runtimeId);
}

function getActiveCampaignScenarioDefinition(): CampaignScenarioDefinition | null {
  return getCurrentCampaignScenario(campaignSession);
}

function getAllowedUnitIds(): Set<string> | null {
  if (!campaignSession || campaignSession.unlimited) return null;
  const activeScenario = getActiveCampaignScenarioDefinition();
  if (!activeScenario) return null;
  return new Set(activeScenario.restrictions.allowedUnitIds);
}

function getSelectableFactionUnits(faction: FactionId): UnitDefinition[] {
  const query = unitSearchEl.value.trim().toLowerCase();
  const allowed = getAllowedUnitIds();
  return ALL_UNITS.filter((unit) => {
    if (unit.faction !== faction) return false;
    if (unit.hidden) return false;
    if (allowed && !allowed.has(unit.id)) return false;
    if (!query) return true;
    return unit.displayName.toLowerCase().includes(query) || unit.id.toLowerCase().includes(query);
  });
}

function syncSelectedUnitToRoster(): void {
  const allowed = getAllowedUnitIds();
  if (allowed && !allowed.has(selectedUnitId)) {
    const next = ALL_UNITS.find((unit) => allowed.has(unit.id));
    if (next) {
      selectedUnitId = next.id;
      activeFaction = next.faction;
    }
  }
}

function updateCampaignStatusDisplay(): void {
  const activeCampaign = getActiveCampaignDefinition();
  const activeScenario = getActiveCampaignScenarioDefinition();
  btnCampaignEl?.classList.toggle("active", campaignOverlayEl.classList.contains("visible"));
  if (btnUnlimitedEl) {
    btnUnlimitedEl.classList.toggle("active", Boolean(campaignSession?.unlimited));
    btnUnlimitedEl.disabled = !campaignSession;
    btnUnlimitedEl.textContent = campaignSession?.unlimited ? "Unlimited: On" : "Unlimited: Off";
  }
  if (mapNameEl) mapNameEl.textContent = inLevel() ? "" : activeMapInstance.displayName;
  document.getElementById("btnBattles")?.toggleAttribute("hidden", inLevel());
  btnLeaveChallengeEl?.toggleAttribute("hidden", !challenge);
  // Leaving a campaign mid-stage: only offered while a stage is loaded, and it returns to the sandbox map picked before it
  if (btnLeaveCampaignEl) btnLeaveCampaignEl.hidden = !campaignSession;
  if (challenge) {
    const { name, coins } = challenge.it, what = document.createElement("b");
    what.textContent = name || A_CHALLENGE;
    campaignStatusEl.replaceChildren(what, ` Beat this army with ${money(coins)} coins`);
    return;
  }
  if (!activeCampaign || !activeScenario) {
    campaignStatusEl.textContent = "";
    return;
  }
  // (what there is to spend stands by the coin)
  const mode = campaignSession?.unlimited ? " (Unlimited: a win is not ticked off)" : "";
  const ordinal = (campaignSession?.scenarioIndex ?? 0) + 1;
  campaignStatusEl.textContent = `${activeCampaign.displayName} — ${ordinal}/${activeCampaign.scenarios.length}: ${activeScenario.displayName}${mode}`;
}

/** A sandbox map's picture (loop/scripts/map-thumbs.mjs), relative to the page */
const mapPhoto = (mapId: string): string => `maps/thumbs/${mapId.replace(".", "_")}.jpg`;

/** (held on to, so that the browser holds on to them) */
let photosAhead: HTMLImageElement[] = [];
/** Fetches the photographs of the battlefields that a stage leads on to, for the cover they will be laid out under (changeSet) */
function fetchPhotosAhead(session: CampaignSessionState): void {
  if (headless || navigator.webdriver) return;
  photosAhead = [getCurrentCampaignScenario(advanceCampaignSession(session))?.mapId ?? sandboxMapId, sandboxMapId].map((id) => {
    const photo = new Image();
    photo.src = mapPhoto(id);
    return photo;
  });
}

/** The stage's battlefield, framed at the head of the campaign's card */
function showCampaignPhoto(mapId: string | undefined): void {
  const photo = document.getElementById("campaignCardPhoto") as HTMLImageElement | null;
  if (!photo || !woodSkin || !mapId) return;
  photo.onload = () => { photo.hidden = false; };
  photo.onerror = () => { photo.hidden = true; };
  if (!photo.src.endsWith(mapPhoto(mapId))) photo.src = mapPhoto(mapId);
}

function populateCampaignScenarioList(campaignId: CampaignId | null): void {
  campaignScenarioListEl.innerHTML = "";
  if (!campaignId) {
    campaignScenarioSubtitleEl.textContent = "Select a campaign to see its levels.";
    return;
  }
  const campaign = listCampaignDefinitions().find((entry) => entry.id === campaignId);
  if (!campaign) {
    campaignScenarioSubtitleEl.textContent = "Select a campaign to see its levels.";
    return;
  }
  campaignCardNameEl.textContent = campaign.displayName;
  campaignScenarioSubtitleEl.textContent = firstSentence(campaign.description);
  const defaultScenarioId = selectedCampaignScenarioId
    ?? (campaignSession?.campaignId === campaign.id
      ? campaignSession?.scenarioId
      : campaign.scenarios[0]?.id);
  if (defaultScenarioId) {
    selectedCampaignScenarioId = defaultScenarioId;
  }
  showCampaignPhoto((campaign.scenarios.find((s) => s.id === defaultScenarioId) ?? campaign.scenarios[0])?.mapId);

  campaign.scenarios.forEach((scenario, index) => {
    const btn = document.createElement("button");
    btn.className = "campaign-scenario-item";
    btn.classList.toggle("active", selectedCampaignScenarioId === scenario.id);
    // A stage won on a budget is kept between visits and ticked here (campaignProgress.ts)
    const cleared = isScenarioCleared(campaign.id, scenario.id);
    btn.classList.toggle("cleared", cleared);
    // One caps line per level: its number and name, the description left as the hover title
    if (woodSkin) {
      btn.innerHTML = `<b>${index + 1}</b><span class="stage-say"><span class="stage-name"></span><span class="stage-army"></span></span>${cleared ? `<i class="stage-won">\u2713</i>` : ""}`;
      btn.querySelector(".stage-name")!.textContent = scenario.displayName;
      // the enemy's army, the most numerous kinds first
      const army = new Map<string, number>();
      for (const p of scenario.placements) if (p.team === 1) army.set(p.unitId, (army.get(p.unitId) ?? 0) + 1);
      for (const [unitId, count] of [...army].sort((a, b) => b[1] - a[1]).slice(0, 5)) {
        const face = portraitOf(unitId, "stage-face");
        if (!face) continue;
        const foe = document.createElement("span");
        foe.className = "stage-foe";
        foe.title = getUnit(unitId)?.displayName ?? "";
        foe.append(face, String(count));
        btn.querySelector(".stage-army")!.appendChild(foe);
      }
      for (const kind of ["pointerenter", "focus"]) btn.addEventListener(kind, () => showCampaignPhoto(scenario.mapId));
    } else btn.textContent = `${index + 1}  ${scenario.displayName}${cleared ? "  \u2713" : ""}`;
    btn.title = scenario.description;
    btn.addEventListener("click", () => {
      const nextSession = createCampaignSession(campaign.id, campaignSession?.unlimited ?? false, scenario.id);
      if (!nextSession) return;
      changeSet(scenario.mapId, scenario.displayName, () => {
        campaignSession = nextSession;
        selectedCampaignScenarioId = scenario.id;
        toggleCampaignOverlay(false);
        loadCampaignScenario("");
      });
    });
    campaignScenarioListEl.appendChild(btn);
  });
}

function populateCampaignList(): void {
  campaignListEl.innerHTML = "";
  const campaigns = listCampaignDefinitions();
  if (!selectedCampaignId && campaigns.length > 0) {
    // Reopen where the player left off on an earlier visit, else at the first campaign
    const last = loadCampaignProgress().last;
    selectedCampaignId = last?.campaignId ?? campaigns[0].id;
    selectedCampaignScenarioId = last?.scenarioId ?? campaigns[0].scenarios[0]?.id ?? null;
  }
  // The campaigns as numbered nodes along a dashed route over the map, a tiny caps name under each
  const at = (index: number): [number, number] => (woodSkin ? CAMPAIGN_SPOTS[campaigns[index].id]?.at : undefined) ?? CAMPAIGN_NODE_AT[index % CAMPAIGN_NODE_AT.length];
  const route = woodSkin ? cordThrough(campaigns.map((_, index) => at(index))) : campaigns.map((_, index) => `${index === 0 ? "M" : "L"}${at(index)[0]} ${at(index)[1]}`).join(" ");
  for (const path of campaignRouteEl.parentElement!.children) path.setAttribute("d", route);
  campaigns.forEach((campaign, index) => {
    const btn = document.createElement("button");
    btn.className = "campaign-item";
    btn.classList.toggle("active", selectedCampaignId === campaign.id);
    btn.classList.toggle("cleared", isCampaignCleared(campaign.id));
    btn.style.left = `${at(index)[0]}%`;
    btn.style.top = `${at(index)[1]}%`;
    btn.title = campaign.description;
    if (woodSkin) {
      btn.innerHTML = `<span class="campaign-item-number">${index + 1}</span><span class="campaign-item-title">${campaign.displayName.replace(/^The /, "")}</span>`;
      const face = portraitOf(CAMPAIGN_SPOTS[campaign.id]?.face ?? "", "campaign-item-face");
      if (face) btn.prepend(face);
    } else btn.innerHTML = `${index + 1}<span class="campaign-item-title">${campaign.displayName}</span>`;
    btn.addEventListener("click", () => {
      selectedCampaignId = campaign.id;
      selectedCampaignScenarioId = campaign.scenarios[0]?.id ?? null;
      populateCampaignList();
      populateCampaignScenarioList(campaign.id);
    });
    campaignListEl.appendChild(btn);
  });
  populateCampaignScenarioList(selectedCampaignId);
}

// The sandbox's map, chosen on the map picker (the map name, top left): a campaign stage swaps it out, and leaving the campaign brings it back
let sandboxMapId: BattleMapId = DEFAULT_BATTLE_MAP_ID;

// The maps the sandbox can be played on: its own default map, then the TABS maps in TABS order
const SANDBOX_MAP_CHOICES: Array<{ id: BattleMapId; title: string }> = [
  { id: DEFAULT_BATTLE_MAP_ID, title: "Tribal Hills" },
  ...Object.entries(TABS_MAPS).map(([key, entry]) => ({ id: `map.${key}` as BattleMapId, title: entry.title })),
];

function populateMapPicker(): void {
  mapPickerGridEl.innerHTML = "";
  const onField = placedUnits.filter((unit) => !unit.linkedParent).length;
  mapPickerNoteEl.textContent = onField > 0
    ? `Changing map clears the ${onField} unit${onField === 1 ? "" : "s"} on the field.`
    : "Choose the battlefield for the sandbox.";
  for (const choice of SANDBOX_MAP_CHOICES) {
    const btn = document.createElement("button");
    btn.className = "map-picker-item";
    btn.dataset.mapId = choice.id;
    btn.classList.toggle("active", activeMapInstance.id === choice.id);
    // Thumbnails are pre-rendered by loop/scripts/map-thumbs.mjs; a missing one leaves the tile's dark backdrop
    const thumb = document.createElement("img");
    thumb.className = "map-picker-thumb";
    thumb.alt = "";
    thumb.loading = "lazy";
    // Relative to the page (served under /MOVBattle/), where vite copies web/public/
    thumb.src = mapPhoto(choice.id);
    thumb.addEventListener("error", () => thumb.remove());
    const label = document.createElement("span");
    label.className = "map-picker-label";
    label.textContent = choice.title;
    btn.append(thumb, label);
    btn.addEventListener("click", () => changeSet(choice.id, choice.title, () => pickSandboxMap(choice.id)));
    mapPickerGridEl.appendChild(btn);
  }
}

/** The page has two signs: the maps, and the battles kept (ui/keptBattles.ts), in whose place the board stands on which one is made a challenge (ui/challengeBoard.ts; `made`: one it was before) */
type PageOf = "maps" | "battles" | "challenge";
function showPageOf(what: PageOf, made?: Challenge): void {
  const field = what === "challenge" ? battleNow() : null;
  if (what === "challenge" && !field) what = "battles";
  mapPickerGridEl.hidden = what !== "maps";
  keptGridEl.hidden = what !== "battles";
  challengeBoardEl.hidden = what !== "challenge";
  document.getElementById("signMaps")?.setAttribute("aria-pressed", String(what === "maps"));
  document.getElementById("signBattles")?.setAttribute("aria-pressed", String(what !== "maps"));
  mapOverlayEl.scrollTop = 0;
  if (what === "maps") populateMapPicker();
  else if (field) showMaker(challengeBoardEl, field, battleHost, made);
  else showBattles(keptGridEl, keptBattles, READY_BATTLES, battleHost);
}

function toggleMapPicker(visible: boolean, what: PageOf = "maps", made?: Challenge): void {
  if (visible) {
    if (inLevel()) return;
    if (stateMachine.currentState !== GameState.Placement) {
      showStatus("The map can be changed before the battle starts.");
      return;
    }
    showPageOf(what, made);
    showSettings(false);
  }
  mapOverlayEl.classList.toggle("visible", visible);
  mapOverlayEl.setAttribute("aria-hidden", visible ? "false" : "true");
}

function pickSandboxMap(mapId: BattleMapId): void {
  toggleMapPicker(false);
  if (inLevel()) return;
  sandboxMapId = mapId;
  if (activeMapInstance.id === mapId) return;
  // Each map has its own placement zones, so the field is cleared before the switch (Undo goes back to the map and the men)
  standOn(mapId, []);
  sayPlace(`Map: ${activeMapInstance.displayName}.`);
}

// ─── Battles kept ───
const keptGridEl = document.getElementById("keptGrid")!, challengeBoardEl = document.getElementById("challengeBoard")!;
const prices = ALL_UNITS.filter((def) => !def.hidden).map((def) => def.cost);
const keptBattles = new KeptBattles({
  map: (id) => SANDBOX_MAP_CHOICES.some((choice) => choice.id === id),
  unit: (id) => { const def = getUnit(id); return Boolean(def && !def.hidden); },
  most: BATTLE_CONFIG.maxUnitsPerTeam,
  coins: { least: Math.min(...prices), most: Math.max(...prices) * BATTLE_CONFIG.maxUnitsPerTeam },
});
const A_CHALLENGE = "A challenge";
const mapTitle = (id: string): string => SANDBOX_MAP_CHOICES.find((choice) => choice.id === id)?.title ?? "";

/** What stands on the sandbox's field, named after whoever each side has most of */
function battleNow(): Battle | null {
  const men = playersMen().map(manOf);
  if (inLevel() || men.length === 0) return null;
  const most = [0, 1].map((team) => {
    const worth = new Map<string, number>();
    for (const m of men) if (m.team === team) worth.set(m.id, (worth.get(m.id) ?? 0) + (getUnit(m.id)?.cost ?? 0));
    return getUnit([...worth].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "")?.displayName;
  });
  return { map: activeMapInstance.id, name: most[0] && most[1] ? `${most[0]} vs ${most[1]}` : `${most[0] ?? most[1]}`, men };
}

const battleHost: MakerHost = {
  now: battleNow,
  lay: (battle) => changeSet(battle.map as BattleMapId, battle.name, () => layBattle(battle)),
  photo: (map) => mapPhoto(map as BattleMapId),
  mapTitle,
  unitTitle: (id) => getUnit(id)?.displayName ?? "",
  face: portraitOf,
  say: (line) => { mapPickerNoteEl.textContent = line; },
  touch: camCtrl.isTouchDevice,
  makeChallenge: (made) => {
    if (!made) { showPageOf("challenge"); return; }
    changeSet(made.map as BattleMapId, made.name, () => { layBattle(made); toggleMapPicker(true, "challenge", made); });
  },
  openChallenge: (it) => changeSet(it.map as BattleMapId, it.name || A_CHALLENGE, () => beginChallenge(it)),
  known: keptBattles.known,
  cost: (id) => getUnit(id)?.cost ?? 0,
  tryOut: (it) => beginChallenge(it, battleNow()),
  sent: (it) => keptBattles.noteChallenge(it, true),
  back: () => showPageOf("battles"),
};

/** Has the sandbox's field be `map`, with `men` on it and no one else: one step for Undo. Returns how many of them could not be set down */
function standOn(map: BattleMapId, men: readonly Man[]): number {
  settingMen = true;
  sandboxMapId = map;
  let left: number;
  try {
    if (inLevel()) leaveCampaignMode();
    else resetBattle({ suppressStatus: true });
    loadMapById(map);
    // (a battle that came by a link may ask for men where no one can stand)
    const fit = men.filter((m) => !stayOut(m));
    left = men.length - fit.length + setMen(fit);
  } finally { settingMen = false; }
  updateBudgetDisplay();
  return left;
}

/** Has a battle stand on the sandbox's field in place of whatever does */
function layBattle(battle: Battle): number {
  toggleMapPicker(false);
  toggleCampaignOverlay(false);
  const left = standOn(battle.map as BattleMapId, battle.men);
  lookFromOpening();
  const count = [0, 1].map((team) => placedUnits.filter((u) => u.team === team && !u.linkedParent).length);
  const men = count[0] && count[1] ? `${count[0]} against ${count[1]}` : `${count[0] + count[1]} units`;
  // (whoever has the hints is told by them what comes next)
  showStatus(left > 0 ? `${left} of its units could not be set down here.` : firstSteps?.on ? battle.name : `${battle.name ? `${battle.name}: ` : ""}${men}. Press Start.`);
  return left;
}

/** Whether a man may not stand where a battle has him. His place is kept to 256ths of a metre, so one at the very edge of his side's ground is tried a hair further in */
function stayOut(m: { id: string; x: number; z: number; team: number }): boolean {
  const r = getUnit(m.id)?.collisionRadius ?? 0.5, hair = 0.01;
  return ![[0, 0], [hair, 0], [-hair, 0], [0, hair], [0, -hair]].some(([dx, dz]) => placementValidator.validate(m.team, new Vector3(m.x + dx, 0, m.z + dz), r, []) === null);
}

// ─── A challenge ───
const NO_CHALLENGE = "That link holds no challenge this game knows.";
/** Lays a challenge out: its army, locked, and the player against it with its coins. `lost`: how many of the army were left out as its link was read */
function beginChallenge(it: Challenge, made: Battle | null = null, lost = 0): void {
  toggleMapPicker(false);
  toggleCampaignOverlay(false);
  campaignSession = null;
  selectedCampaignId = null;
  selectedCampaignScenarioId = null;
  challenge = { it, mine: 1 - it.army, made, words: "" };
  const left = loadChallenge();
  if (left === it.men.length) { leaveCampaignMode(); showStatus(NO_CHALLENGE); return; }
  // (the address holds it as long as it is on, so that the page opened anew has it again)
  if (!location.hash.startsWith(CHALLENGE_LINK)) history.replaceState(null, "", `${location.pathname}${location.search}${CHALLENGE_LINK}${challengeCode(it)}`);
  lookFromOpening();
  showStatus(left + lost > 0 ? `${left + lost} of its units could not be set down here.` : "");
  if (!made) keptBattles.noteChallenge(it, false);
}

/** The challenge as it was opened, and after Clear: its army alone, and all of its coins. Returns how many of the army could not be set down */
function loadChallenge(): number {
  const { it, mine } = challenge!;
  resetBattle({ preserveCampaignSession: true, suppressStatus: true });
  loadMapById(it.map as BattleMapId);
  budgetSystem = new BudgetSystem(mine === 0 ? it.coins : 0, mine === 1 ? it.coins : 0, BATTLE_CONFIG.maxUnitsPerTeam);
  // (a link may ask for men where no one can stand)
  const fit = it.men.filter((m) => !stayOut(m));
  applyCampaignPlacements(fit.map((m) => ({ unitId: m.id, team: it.army as 0 | 1, position: { x: m.x, z: m.z }, locked: true })));
  buildUnitPanel();
  updateBudgetDisplay();
  updateSelectedUnitDisplay();
  return it.men.length - fit.length;
}

/** The field is a challenge's no more, nor is the address */
function endChallenge(): void {
  if (!challenge) return;
  challenge = null;
  if (location.hash.startsWith(CHALLENGE_LINK)) ownAddress();
}

/** Back to the sandbox, as from a level; or, from his own that the player has tried out, to his army and the board he made it on */
function leaveChallenge(): void {
  if (!challenge) return;
  const { it, mine, made } = challenge;
  if (!made) {
    leaveCampaignBySet();
    if (mine === 1 && !setCover) lookFromOpening(); // (in an upright window it was seen from behind blue)
    return;
  }
  standOn(made.map as BattleMapId, made.men);
  lookFromOpening();
  toggleMapPicker(true, "challenge", it);
}

/** The army he has just fought a challenge with goes on the sandbox's field, to be sent back as one of his own */
function challengeBack(): void {
  if (!challenge) return;
  playAgain();
  const { map } = challenge.it, men = playersMen().map(manOf);
  standOn(map as BattleMapId, men);
  lookFromOpening();
  showStatus("");
  toggleMapPicker(true, "challenge");
}

/** How it went, to be sent back in words (ui/challengeBoard.ts) */
async function sendWords(by: HTMLButtonElement): Promise<void> {
  const words = challenge?.words;
  if (!words) return;
  const how = await handOn({ text: words }, camCtrl.isTouchDevice);
  if (how === "copied") saysCopied(by);
  else if (how === "by hand") {
    const box = document.createElement("textarea");
    box.className = "result-words";
    box.readOnly = true;
    box.rows = 3;
    box.value = words;
    clearWords();
    by.parentElement!.before(box);
    box.select();
  }
}
function clearWords(): void { document.querySelector(".result-words")?.remove(); }

// A link that holds a battle or a challenge opens the game on it, once the title has run; so does one pasted over the address of a page that is open
const holdsLink = (): boolean => location.hash.startsWith(LINK) || location.hash.startsWith(CHALLENGE_LINK);
let linkWaits = mirrorRole !== "worker" && holdsLink(), pageStands = false;
window.addEventListener("hashchange", () => { linkWaits = holdsLink(); });
function openLinked(): void {
  if (!linkWaits || !pageStands || titleIntro || setCover) return;
  linkWaits = false;
  linked = null;
  if (location.hash.startsWith(CHALLENGE_LINK)) {
    const got = readChallenge(location.hash.slice(CHALLENGE_LINK.length), keptBattles.known);
    if (!got) { ownAddress(); showStatus(NO_CHALLENGE); return; }
    const { challenge: it, lost } = got;
    changeSet(it.map as BattleMapId, it.name || A_CHALLENGE, () => beginChallenge(it, null, lost));
    return;
  }
  const got = readBattle(location.hash.slice(LINK.length), keptBattles.known);
  if (!got || got.battle.men.length === 0) { ownAddress(); showStatus("That link holds no battle this game knows."); return; }
  const { battle, lost } = got;
  changeSet(battle.map as BattleMapId, battle.name || mapTitle(battle.map), () => {
    layBattle(battle);
    linked = fieldCode();
    if (lost > 0) showStatus(`${lost} of its units are not in this game.`);
  });
}

const fieldCode = (): string => { const now = battleNow(); return now ? battleCode({ ...now, name: "" }) : ""; };
/** (once it is another the address is the game's own again: opened anew, it would undo what was done to the field) */
function keepLink(): void {
  if (linked === null || fieldCode() === linked) return;
  linked = null;
  ownAddress();
}
function ownAddress(): void { history.replaceState(null, "", location.pathname + location.search); }

// ─── How a field is first seen (ui/openingView.ts) ───
/** Of the ground a side may build on, how deep from the front and how far either way of the middle (in an upright window) it is worth seeing at once, m */
const FRONT = { deep: 14, wide: 14, upright: 9 };

/** What a field is opened to show: everyone who stands on it, and the front of the ground that is still to be built on */
function worthSeeing(wide: number): Spot[] {
  const men = placedUnits.filter((u) => !u.linkedParent), at = (x: number, z: number): Spot => ({ x, y: groundHeightAt(x, z), z });
  // (from his feet to the top of him: a mammoth's head lay under what the page had to say)
  const spots = men.flatMap((u) => { const s = at(u.position.x, u.position.z); return [s, { ...s, y: s.y + u.body.metrics.overallHeight }]; }), p = new Vector3();
  for (const team of [0, 1]) {
    // (in a level the enemy's side is his own, and the player's may already hold men the level lent him)
    if (inLevel() ? team !== mySide() : men.some((u) => u.team === team)) continue;
    const ground: Spot[] = [];
    for (const { center, size } of (activeMapInstance.placementZones ?? activeMapInstance.zones).filter((zone) => zone.team === team)) {
      for (let x = center.x - size.x / 2; x <= center.x + size.x / 2; x += 2) for (let z = center.z - size.z / 2; z <= center.z + size.z / 2; z += 2) {
        if (!activeMapInstance.hazards.some((h) => isPointInsideHazard(p.set(x, center.y, z), h, 0))) ground.push(at(x, z));
      }
    }
    const front = ground.reduce((least, s) => Math.min(least, Math.abs(s.x)), Infinity) + FRONT.deep;
    spots.push(...ground.filter((s) => Math.abs(s.x) <= front && Math.abs(s.z) <= wide));
  }
  return spots;
}

/** On a phone held upright, how far down what is said under Start reaches over the far side, which it speaks of, px: the hint with a line under it, a level's name, a challenge's with the hint under it or a line, and a battle's as it is laid out. Held sideways, a challenge's name over the army it speaks of */
const SAID = { hint: 186, level: 100, dared: 214, challenge: 150, battle: 120, aside: 92 };
/** The window, and what the interface's boards cover of it: the tabs, the tray, and a finger's buttons, which stand over the tray on a phone held upright and beside the field on one held sideways */
function openPart(): Frame {
  const width = window.innerWidth || 1600, height = window.innerHeight || 900, box = (id: string): DOMRect | undefined => document.getElementById(id)?.getBoundingClientRect?.();
  const phone = width < 600, said = !isUpright({ width, height }) ? (challenge && height < 480 ? SAID.aside : 56) : phone && firstSteps?.on ? (challenge ? SAID.dared : SAID.hint) : phone && challenge ? SAID.challenge : inLevel() ? SAID.level : phone && placedUnits.length > 0 ? SAID.battle : 56;
  const frame = { width, height, top: said, foot: (document.getElementById("unitPanel")?.offsetHeight || 150) + 12, left: 24, right: 24 };
  const own = camCtrl.isTouchDevice ? box("btnRemove") : undefined, turn = camCtrl.isTouchDevice ? box("touchCameraControls") : undefined;
  if (!own?.width || !turn?.width) return frame;
  if (isUpright(frame)) frame.foot = Math.max(frame.foot, height - Math.min(own.top, turn.top));
  else if (height < 560) { frame.left = own.right; frame.right = width - turn.left; }
  return frame;
}

function lookFromOpening(): void {
  const frame = openPart();
  camCtrl.lookFromOpening(worthSeeing(isUpright(frame) ? FRONT.upright : FRONT.wide), frame, mySide() === 1);
}

// ─── Another battlefield laid out ───
/** What stands over the page while a set is laid out for the player, or null */
let setCover: HTMLElement | null = null;
/** How long that waits for the place's photograph (without it, it shows the opening's still), and for a card still building shaders, milliseconds */
const SET_COVER = { photo: 250, most: 8000 };

/**
 * Lays out another battlefield for a player who has asked for one. The work holds the page for about a second, and the card for about as long again, so
 * the place's photograph comes up first, out of focus, with its name and a bar running; `lay` does the work behind it, and the live picture comes into
 * focus once the card draws it at its ease, from where the field is first seen, wherever the camera was left on the last one. Where the set stays as it
 * is `lay` is simply called, and on a page that a script drives there is no cover.
 */
function changeSet(mapId: BattleMapId, name: string, lay: () => void): void {
  if (setCover) return;
  if (activeMapInstance.id === mapId) { lay(); return; }
  const layAndLook = (): void => { lay(); lookFromOpening(); };
  if (headless || navigator.webdriver) { layAndLook(); return; }
  const cover = (setCover = document.createElement("div")), photo = new Image(), say = document.createElement("b"), bar = document.createElement("i");
  cover.className = "soft-focus set-cover";
  cover.setAttribute("role", "progressbar");
  cover.setAttribute("aria-label", `Loading ${name}`);
  say.textContent = name;
  bar.className = "wait-bar";
  photo.alt = "";
  photo.src = mapPhoto(mapId);
  bodyEl.classList.add("set-coming");
  const come = (): void => {
    setCover = null;
    bodyEl.classList.remove("set-coming");
    showStatus(statusTextEl.textContent ?? "", statusRefuses);
  };
  const work = (): void => {
    try { layAndLook(); } catch (e) { come(); cover.remove(); throw e; }
    oncePictureStands(() => setCover === cover, SET_COVER.most, () => {
      come();
      cover.classList.add("lift");
      setTimeout(() => cover.remove(), 700);
    });
  };
  // (two frames on it is on the screen, and its bar runs by itself while the page works; a photograph that comes later than this is left out, so that
  // the picture never changes partway)
  let up = false;
  const show = (withPhoto: boolean): void => {
    if (up) return;
    up = true;
    cover.append(...(withPhoto ? [photo] : []), say, bar);
    bodyEl.append(cover);
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(work, 0)));
  };
  photo.decode().then(() => show(true), () => show(false));
  setTimeout(() => show(false), SET_COVER.photo);
}
// nothing the player presses meanwhile is meant for the battlefield that is going or the one still to come (the browser's own keys keep working)
window.addEventListener("keydown", (e) => {
  if (!setCover) return;
  e.stopImmediatePropagation();
  if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d+$/.test(e.key)) e.preventDefault();
}, { capture: true });

const leaveCampaignBySet = (): void => changeSet(sandboxMapId, SANDBOX_MAP_CHOICES.find((c) => c.id === sandboxMapId)?.title ?? "", leaveCampaignMode);

/** The carved relief under the campaign's nodes (ui/campaignMap.ts). It is made while the page stands idle after the title, so that the screen opens
 *  onto it; asked for sooner, the screen opens at once on a bare sea, a bar running until the land is there. Where the card cannot do it, the flat
 *  land shows */
let relief: CampaignRelief | null | undefined;
function campaignRelief(): CampaignRelief | null {
  if (relief !== undefined) return relief;
  const canvas = document.getElementById("campaignRelief") as HTMLCanvasElement | null, map = canvas?.parentElement;
  relief = canvas && map && woodSkin ? CampaignRelief.on(canvas, mapArtName() === "relief") : null;
  if (!relief) return null;
  map!.classList.add("carved", "carving");
  canvas!.hidden = false;
  relief.onReady = (ok) => { map!.classList.remove("carving"); map!.classList.toggle("carved", ok); canvas!.hidden = !ok; };
  window.addEventListener("resize", () => { if (campaignOverlayEl.classList.contains("visible")) relief?.show(campaignListEl.getBoundingClientRect()); });
  return relief;
}

function carveCampaignMap(visible: boolean): void {
  if (visible) campaignRelief()?.show(campaignListEl.getBoundingClientRect());
  else relief?.hide();
}

/** Makes the campaign's map ahead of its being asked for, once the page is the player's and nothing is being fought. A page a script drives is left alone */
function readyCampaignMap(): void {
  if (headless || mirrorRole === "worker" || navigator.webdriver || relief !== undefined) return;
  if (stateMachine.currentState !== GameState.Placement || document.hidden) { setTimeout(readyCampaignMap, 1500); return; }
  const map = campaignRelief();
  if (!map) return;
  // measured as the screen will stand, without its being seen
  const { style } = campaignOverlayEl;
  style.visibility = "hidden";
  style.display = "block";
  const area = campaignListEl.getBoundingClientRect(), box = campaignOverlayEl.getBoundingClientRect();
  style.visibility = style.display = "";
  map.prepare(area, box, () => stateMachine.currentState === GameState.Placement && !document.hidden);
}

function toggleCampaignOverlay(visible: boolean): void {
  campaignOverlayEl.classList.toggle("visible", visible);
  campaignOverlayEl.setAttribute("aria-hidden", visible ? "false" : "true");
  if (visible) {
    showSettings(false);
    selectedCampaignId = campaignSession?.campaignId ?? selectedCampaignId;
    selectedCampaignScenarioId = campaignSession?.scenarioId ?? selectedCampaignScenarioId;
    populateCampaignList();
  }
  carveCampaignMap(visible);
  updateCampaignStatusDisplay();
}

function clearLockedCampaignUnits(): void {
  lockedCampaignRootIds.clear();
}

function applyCampaignPlacements(placements: CampaignPlacementSpec[]): void {
  clearLockedCampaignUnits();
  settingMen = true;
  for (const placement of placements) {
    const spawned = spawnHarnessUnit(
      placement.unitId,
      placement.team,
      placement.position,
      {
        role: "placed",
        countsTowardVictory: true,
      },
    );
    if (!spawned) continue;
    // A stage's per-unit yaw (degrees): rotation.y grows toward +z from the team's starting facing
    if (placement.yaw) spawned.turnAtSpawn((placement.yaw * Math.PI) / 180);
    if (placement.locked) {
      lockedCampaignRootIds.add(spawned.runtimeId);
    }
  }
  settingMen = false;
}

function setGalleryCaptureMode(enabled: boolean): void {
  bodyEl.classList.toggle("capture-mode", enabled);
  // The centre line is a placement guide for the high oblique view: an eye-level gallery shot has none under the units, and it comes back with the placement view
  const guidesShown = stateMachine.currentState === GameState.Placement || stateMachine.currentState === GameState.Countdown;
  showGuides(!enabled && guidesShown);
}

function renderStaticFrames(frameCount = 2): void {
  // Freshly spawned units have never been stepped and would render in the zeroed rest pose; settle them into idle
  for (const unit of placedUnits) unit.animator.update(0);
  for (let i = 0; i < frameCount; i++) {
    camCtrl.update(0);
    scene.render();
  }
}

function closeGalleryCaptureSession(restoreCamera = true): void {
  setGalleryCaptureMode(false);
  if (restoreCamera && galleryCaptureSession) {
    camCtrl.restoreViewState(galleryCaptureSession.cameraBeforeGallery);
  }
  galleryCaptureSession = null;
}

function openGalleryCaptureSession(scenario: ScenarioSpec): void {
  if (!galleryCaptureSession) {
    galleryCaptureSession = {
      scenarioId: scenario.name,
      cameraBeforeGallery: camCtrl.captureViewState(),
    };
  } else {
    galleryCaptureSession.scenarioId = scenario.name;
  }
}

function selectUnit(id: string): void {
  setRemoveMode(false); // whoever is chosen is to be set down
  selectedUnitId = id;
  selectedRosterIndex = ALL_UNITS.findIndex((u) => u.id === id);
  updateSelectedUnitDisplay();

  // Switch faction tab if needed
  const def = getUnit(id);
  if (def && def.faction !== activeFaction) {
    setFaction(def.faction);
  }

  // Update panel selection
  document.querySelectorAll(".unit-btn").forEach((el) => {
    el.classList.toggle("selected", (el as HTMLElement).dataset.id === id);
  });
}

function selectRelativeUnit(offset: number): void {
  const factionUnits = getFilteredFactionUnits();
  if (factionUnits.length === 0) return;
  const currentIndex = Math.max(0, factionUnits.findIndex((u) => u.id === selectedUnitId));
  const nextIndex = (currentIndex + offset + factionUnits.length) % factionUnits.length;
  const next = factionUnits[nextIndex];
  selectUnit(next.id);
  unitBoard.awhile(next, unitGridEl.querySelector<HTMLElement>(`[data-id="${next.id}"]`));
}

/** Taps take men off instead of setting them down (the touch Remove button) */
function setRemoveMode(on: boolean): void {
  if (removeMode === on) return;
  removeMode = on;
  btnRemoveEl?.classList.toggle("remove-active", on);
  btnRemoveEl?.setAttribute("aria-pressed", String(on));
}

function toggleRemoveMode(): void {
  setRemoveMode(!removeMode);
  showStatus(removeMode ? "Tap a unit to take it off." : "");
}
btnRemoveEl?.addEventListener("click", toggleRemoveMode);

const FACTION_TAB_COLORS: Record<number, string> = {
  [FactionId.Tribal]: "#8d5a33",
  [FactionId.Farmer]: "#d9c73e",
  [FactionId.Medieval]: "#4070d9",
  [FactionId.Ancient]: "#ccb888",
  [FactionId.Viking]: "#33bfcf",
  [FactionId.Dynasty]: "#d93333",
  [FactionId.Renaissance]: "#2a3570",
  [FactionId.Pirate]: "#808080",
  [FactionId.Spooky]: "#9c7fcc",
  [FactionId.WildWest]: "#b7722c",
  [FactionId.Legacy]: "#b9b9b9",
  [FactionId.Good]: "#e6c75a",
  [FactionId.Evil]: "#7d3434",
  [FactionId.Secret]: "#c8c8c8",
  [FactionId.Custom]: "#7a5ccc",
};

/** The same colours deepened for the wood skin's counters, whose glyphs are cream (ui/skin.css) */
const FACTION_ENAMELS: Record<number, string> = {
  [FactionId.Tribal]: "#b3521f", [FactionId.Farmer]: "#c8901a", [FactionId.Medieval]: "#2f62c8", [FactionId.Ancient]: "#b07c2e", [FactionId.Viking]: "#1b8fa6",
  [FactionId.Dynasty]: "#c42a20", [FactionId.Renaissance]: "#3b4796", [FactionId.Pirate]: "#4b5661", [FactionId.Spooky]: "#7850b8", [FactionId.WildWest]: "#a45a1c",
  [FactionId.Legacy]: "#75808b", [FactionId.Good]: "#d39c1e", [FactionId.Evil]: "#701f22", [FactionId.Secret]: "#3f8258", [FactionId.Custom]: "#6340c6",
};

let activeFaction = ALL_UNITS[0]?.faction ?? FactionId.Tribal;

function setFaction(faction: FactionId): void {
  activeFaction = faction;
  factionLabelEl.textContent = FACTION_NAMES[faction] ?? "";
  populateUnitGrid();
  // Update tab highlight
  document.querySelectorAll(".faction-tab").forEach((el) => {
    const tab = el as HTMLElement;
    const fid = Number(tab.dataset.faction);
    tab.classList.toggle("active", fid === faction);
    tab.style.borderBottomColor = fid === faction ? (FACTION_TAB_COLORS[fid] ?? "#fff") : "transparent";
    tab.style.setProperty("--enamel", FACTION_ENAMELS[fid] ?? "#8a5226");
  });
}

function getFilteredFactionUnits(): UnitDefinition[] {
  return getSelectableFactionUnits(activeFaction);
}

/**
 * The shop's unit portraits, rendered from the units themselves by loop/scripts/unit-portraits.mjs into one sheet (units/portraits.webp, its
 * index in portraits.json). A unit the sheet does not hold, or a page that cannot load it, shows the line icon as before.
 */
let portraits: { cell: number; cols: number; index: Map<string, number> } | null = null;
/** A unit's portrait on an element of its own; its size is the stylesheet's (--s). Null for a unit the sheet does not hold. */
function portraitOf(id: string, className: string): HTMLElement | null {
  const n = portraits?.index.get(id);
  if (!portraits || n === undefined) return null;
  const face = document.createElement("i");
  face.className = className;
  face.setAttribute("aria-hidden", "true");
  for (const [name, value] of [["--cols", portraits.cols], ["--col", n % portraits.cols], ["--row", Math.floor(n / portraits.cols)]] as const) face.style.setProperty(name, String(value));
  return face;
}
fetch("units/portraits.json").then((r) => (r.ok ? r.json() : null)).then((j: { cell: number; cols: number; ids: string[] } | null) => {
  if (!j?.ids?.length) return;
  portraits = { cell: j.cell, cols: j.cols, index: new Map(j.ids.map((id, n) => [id, n])) };
  populateUnitGrid();
}).catch(() => {});

/** What a unit is: over a card, by a man the mouse rests on (ui/unitBoard.ts) */
const unitBoard = new UnitBoard(document.getElementById("unitBoard")!);

function populateUnitGrid(): void {
  unitGridEl.innerHTML = "";
  const factionUnits = getFilteredFactionUnits();
  for (const def of factionUnits) {
    const btn = document.createElement("button");
    btn.className = "unit-btn";
    btn.dataset.id = def.id;
    const face = portraitOf(def.id, "unit-portrait");
    if (face) btn.appendChild(face);
    else {
      const glyph = unitGlyphPath(def.id, getUnitVisual(def.id));
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path${isSolidGlyph(glyph) ? ' class="solid"' : ""} d="${glyph}"/></svg>`;
    }
    const price = document.createElement("b");
    price.className = "unit-price";
    price.textContent = money(def.cost);
    btn.appendChild(price);
    const label = document.createElement("span");
    label.textContent = def.displayName;
    // (a word that would not fit the card at the size of the rest)
    if (def.displayName.split(" ").some((word) => word.length > 11)) label.className = "long";
    btn.appendChild(label);
    btn.setAttribute("aria-label", `${def.displayName}, ${money(def.cost)}`);
    if (def.id === selectedUnitId) btn.classList.add("selected");
    btn.addEventListener("click", () => {
      selectUnit(def.id);
      if (camCtrl.isTouchDevice) unitBoard.awhile(def);
    });
    btn.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") unitBoard.overCard(def, btn); });
    btn.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") unitBoard.hide(); });
    unitGridEl.appendChild(btn);
  }
  unitBoard.hide(); // the card it spoke of is gone
  markTooDear();

  if (factionUnits.length === 0) {
    const empty = document.createElement("div");
    empty.className = "unit-empty";
    empty.textContent = "No units match this search.";
    unitGridEl.appendChild(empty);
  }
}

// Build faction tabs + unit grid
function buildUnitPanel(): void {
  factionTabsEl.innerHTML = "";
  syncSelectedUnitToRoster();
  // Collect unique factions in order they appear
  const seen = new Set<FactionId>();
  for (const def of ALL_UNITS) {
    if (seen.has(def.faction)) continue;
    seen.add(def.faction);
    const factionUnits = getSelectableFactionUnits(def.faction);
    const hasUnits = factionUnits.length > 0;

    const tab = document.createElement("button");
    tab.className = "faction-tab";
    tab.dataset.faction = String(def.faction);
    const factionName = FACTION_NAMES[def.faction] ?? `Faction ${def.faction}`;
    const factionGlyph = FACTION_GLYPH_PATHS[def.faction];
    if (factionGlyph) {
      tab.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${factionGlyph}"/></svg>`;
      tab.title = factionName;
      tab.setAttribute("aria-label", factionName);
    } else {
      tab.textContent = factionName;
    }
    tab.disabled = !hasUnits;
    if (!hasUnits) tab.style.opacity = "0.35";
    tab.addEventListener("click", () => setFaction(def.faction));
    factionTabsEl.appendChild(tab);
  }
  if (getSelectableFactionUnits(activeFaction).length === 0) {
    const fallback = ALL_UNITS.find((unit) => getSelectableFactionUnits(unit.faction).length > 0);
    if (fallback) {
      activeFaction = fallback.faction;
    }
  }
  setFaction(activeFaction);
}

buildUnitPanel();
updateBudgetDisplay();
updateSelectedUnitDisplay();
updateCampaignStatusDisplay();
unitSearchEl.addEventListener("input", () => populateUnitGrid());
btnCampaignEl?.addEventListener("click", () => toggleCampaignOverlay(true));
function setHealthBarsShown(shown: boolean): void {
  healthBars.setEnabled(shown);
  if (btnHealthBarsEl) {
    btnHealthBarsEl.textContent = shown ? "HP Bars: On" : "HP Bars: Off";
    btnHealthBarsEl.classList.toggle("active", shown);
  }
  for (const input of document.querySelectorAll<HTMLInputElement>("input[name=healthBars]")) input.checked = (input.value === "on") === shown;
}
setHealthBarsShown(healthBars.enabled);
btnHealthBarsEl?.addEventListener("click", () => setHealthBarsShown(!healthBars.enabled));

btnUnlimitedEl?.addEventListener("click", () => {
  if (!campaignSession) {
    showStatus("Choose a level first.");
    return;
  }
  setCampaignUnlimited(!campaignSession.unlimited);
});
btnResultPrimaryEl?.addEventListener("click", () => {
  if (challengeActs) { challengeActs[0](); return; }
  if (campaignSession && pendingCampaignResultAction === "advance") {
    clearPendingCampaignResolution();
    const next = getCurrentCampaignScenario(advanceCampaignSession(campaignSession));
    if (next) changeSet(next.mapId, next.displayName, advanceCampaignAfterVictory);
    return;
  }
  playAgain();
});
btnResultSecondaryEl?.addEventListener("click", () => {
  if (challengeActs) { challengeActs[1](); return; }
  if (campaignSession) {
    if (pendingCampaignResultAction === "advance") {
      playAgain();
      return;
    }
    leaveCampaignBySet();
    return;
  }
  resetBattle();
});
btnResultHighlightsEl?.addEventListener("click", () => watchHighlights());
btnLeaveCampaignEl?.addEventListener("click", leaveCampaignBySet);
btnLeaveChallengeEl?.addEventListener("click", leaveChallenge);
btnResultWordsEl?.addEventListener("click", () => void sendWords(btnResultWordsEl));
btnResultLeaveEl?.addEventListener("click", leaveChallenge);
btnCloseCampaignEl?.addEventListener("click", () => toggleCampaignOverlay(false));
btnResetProgressEl?.addEventListener("click", () => {
  if (clearedScenarioCount() === 0 && !loadCampaignProgress().last) return;
  if (!window.confirm("Reset campaign progress? Every cleared stage will be unmarked.")) return;
  resetCampaignProgress();
  populateCampaignList();
  showStatus("Campaign progress reset.");
});
mapNameEl?.addEventListener("click", () => toggleMapPicker(true));
document.getElementById("btnBattles")?.addEventListener("click", () => toggleMapPicker(true, "battles"));
document.getElementById("signMaps")?.addEventListener("click", () => showPageOf("maps"));
document.getElementById("signBattles")?.addEventListener("click", () => showPageOf("battles"));
btnCloseMapPickerEl?.addEventListener("click", () => toggleMapPicker(false));
mapOverlayEl.addEventListener("click", (event) => {
  if (event.target === mapOverlayEl) toggleMapPicker(false);
});
campaignOverlayEl.addEventListener("click", (event) => {
  if (event.target === campaignOverlayEl) {
    toggleCampaignOverlay(false);
  }
});

// ─── Placement ───
/** Why no man can be set down where the player clicked, and for a moment where he can: on one side's ground, or on both (render/yards.ts) */
function refusePlace(why: string, ground: number | "both" | null = "both"): void {
  showStatus(why, true);
  sfx.refuse();
  if (ground !== null) yards?.ask(1.6, ground === "both" ? undefined : ground);
}

/** Past the shore, farther than this, m, no one is set down though the click found something there: the sand under a lawn's rim, or a night's mist over the river bed, with the man in the air over the one and under the other */
const PAST_SHORE = 0.5;
function whyNotThere(team: number, point: Vector3, radius: number): string | null {
  return placementValidator.validate(team, point, radius, placedUnits) ?? (fieldEdge.known && fieldEdge.at(point.x, point.z) < -PAST_SHORE ? PLACE.outside : null);
}

function refusalText(reason: string, team: number): string {
  if (reason === PLACE.outside) return `That is outside ${team === 0 ? "red" : "blue"}'s ground.`;
  if (reason === PLACE.hazard) return "No one can stand there.";
  if (reason === PLACE.blocked) return "Something stands in the way there.";
  return reason === PLACE.taken ? "There is a unit there already." : reason;
}

/**
 * Place the selected unit under a screen point. `quiet` (a paint stroke) keeps the zone and overlap refusals off the status line, which would
 * otherwise flicker on every step of the drag; `team`, when given, is the only side the point may join, so a stroke stays on the side it began on.
 */
function tryPlaceUnit(screenX: number, screenY: number, opts: { quiet?: boolean; team?: number } = {}): boolean {
  if (stateMachine.currentState !== GameState.Placement) return false;

  const def = getUnit(selectedUnitId);
  if (!def) {
    // Remove mode: try to remove
    tryRemoveUnit(screenX, screenY);
    return false;
  }

  // Raycast from screen to ground
  const pickResult = scene.pick(screenX, screenY);
  if (!pickResult || !pickResult.hit || !pickResult.pickedPoint) {
    if (!opts.quiet) refusePlace("There is nothing to stand on there.");
    return false;
  }

  const worldPoint = pickResult.pickedPoint;
  worldPoint.y = 0;

  // Auto-detect team from placement position: left half = Team A (0), right half = Team B (1)
  const team = worldPoint.x < 0 ? 0 : 1;
  if (opts.team !== undefined && opts.team !== team) return false;
  if (inLevel() && team !== mySide()) {
    if (!opts.quiet) refusePlace(`That side is the enemy's. Yours is marked in ${mySide() === 0 ? "red" : "blue"}.`, mySide());
    return false;
  }

  if (!campaignSession?.unlimited && !budgetSystem.canAddUnit(team, simulation.getLivingCount(team))) {
    showStatus(`${team === 0 ? "Red" : "Blue"} is full: ${BATTLE_CONFIG.maxUnitsPerTeam} units a side.`, true);
    return false;
  }

  const reason = whyNotThere(team, worldPoint, def.collisionRadius);
  if (reason) {
    if (!opts.quiet) refusePlace(refusalText(reason, team), reason === PLACE.taken ? null : team);
    return false;
  }

  if (!campaignSession?.unlimited && !budgetSystem.trySpend(team, def.cost)) {
    showStatus(`That costs ${money(def.cost)}, and you have ${money(budgetSystem.getRemaining(team))} left.`, true);
    sfx.refuse();
    return false;
  }

  justSet = spawnRuntimeUnit(def.id, team, worldPoint) ?? null;
  if (statusRefuses) showStatus("");
  sfx.place(worldPoint, def.mass);
  updateBudgetDisplay();
  return true;
}

// ─── Paint stroke ───
// Desktop: holding the left button and dragging paints units along the path, as in TABS. A new one goes down each time the cursor has
// moved a body's width and a little more from the last spot tried, so the row comes out evenly spaced; in remove mode the drag erases.

function groundUnder(screenX: number, screenY: number): Vector3 | null {
  const pick = scene.pick(screenX, screenY, (mesh) => mesh.isPickable && mesh.isVisible && mesh.isEnabled() && !mesh.metadata?.runtimeUnit);
  return pick?.hit && pick.pickedPoint ? pick.pickedPoint : null;
}

function beginPaintStroke(screenX: number, screenY: number): void {
  const point = groundUnder(screenX, screenY);
  paintStroke = { lastX: point?.x ?? 0, lastZ: point?.z ?? 0, team: point ? (point.x < 0 ? 0 : 1) : null };
  if (removeMode) tryRemoveUnit(screenX, screenY);
  else tryPlaceUnit(screenX, screenY);
}

function continuePaintStroke(screenX: number, screenY: number): void {
  if (!paintStroke) return;
  const point = groundUnder(screenX, screenY);
  if (!point) return;
  if (removeMode) {
    tryRemoveUnit(screenX, screenY);
    return;
  }
  const def = getUnit(selectedUnitId);
  if (!def) return;
  const spacing = Math.max(0.9, def.collisionRadius * 2.2);
  if (paintStroke.team !== null && Math.hypot(point.x - paintStroke.lastX, point.z - paintStroke.lastZ) < spacing) return;
  paintStroke.team ??= point.x < 0 ? 0 : 1;
  paintStroke.lastX = point.x;
  paintStroke.lastZ = point.z;
  tryPlaceUnit(screenX, screenY, { quiet: true, team: paintStroke.team });
}

function endPaintStroke(): void {
  if (!paintStroke) return;
  paintStroke = null;
  noteField();
}

/**
 * The unit with a piece drawn under a point of the screen, a machine's crew among them. The scene's own pick is no use for it: a man is drawn up on the
 * hill he stands on (map/terrain.ts), and between two frames he is on the flat ground under it, where the pick finds the hill over his head
 */
function unitDrawnAt(screenX: number, screenY: number): RuntimeUnit | null {
  const ray = scene.createPickingRay(screenX, screenY, Matrix.Identity(), camCtrl.camera), o = ray.origin.clone(), d = ray.direction;
  let best: RuntimeUnit | null = null, bestOff = Infinity;
  for (const unit of placedUnits) {
    if (unit.isDead) continue;
    const { x, z } = unit.position, hill = groundHeightAt(x, z), tall = unit.body.metrics.overallHeight, reach = 1 + 1.6 * Math.max(tall, unit.collisionBodyRadius);
    // (his pieces are hundreds, so they are asked only where the ray goes by him)
    const px = x - o.x, py = hill + tall / 2 - o.y, pz = z - o.z, along = px * d.x + py * d.y + pz * d.z;
    if (px * px + py * py + pz * pz - along * along > reach * reach) continue;
    ray.origin.y = o.y - hill;
    for (const mesh of unit.body.root.getChildMeshes(false)) {
      if (!mesh.isPickable || !mesh.isVisible || !mesh.isEnabled()) continue;
      const hit = ray.intersectsMesh(mesh);
      if (hit.hit && hit.distance < bestOff) { bestOff = hit.distance; best = unit; }
    }
  }
  return best;
}

/** How far beside a man a touch still means him, the page's pixels: seen from over the field he is a dozen of them tall, and a fingertip forty across */
const FINGER_REACH = 26;

/** The unit nearest a point of the screen, within a finger's reach of it */
function unitNearFinger(screenX: number, screenY: number): RuntimeUnit | null {
  const scale = engine.getHardwareScalingLevel(), view = camCtrl.camera.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight());
  let best: RuntimeUnit | null = null, bestOff = FINGER_REACH;
  for (const unit of placedUnits) {
    if (unit.isDead) continue;
    const { x, z } = unit.position;
    const at = Vector3.Project(new Vector3(x, groundHeightAt(x, z) + unit.body.metrics.overallHeight / 2, z), Matrix.IdentityReadOnly, scene.getTransformMatrix(), view);
    const off = Math.hypot(at.x * scale - screenX, at.y * scale - screenY);
    if (off < bestOff) { bestOff = off; best = unit; }
  }
  return best;
}

function tryRemoveUnit(screenX: number, screenY: number, finger = false): void {
  if (stateMachine.currentState !== GameState.Placement) return;

  const unit = unitDrawnAt(screenX, screenY) ?? unitUnderPointer(screenX, screenY) ?? (finger ? unitNearFinger(screenX, screenY) : null);
  if (!unit) return;
  const root = getCompositeRoot(unit);
  if (root.isDead) return;
  if (inLevel() && isCampaignUnitLocked(root)) {
    showStatus(challenge ? "The army you were sent stays as it is." : "The level's own units cannot be removed.");
    return;
  }

  removeRuntimeUnitTree(root, true);
  sfx.remove(root.position);
}

// ─── Placement ghost ───
// Before it is placed, the selected unit stands under the cursor as a see-through figure in the colours of the side it would join, and follows the cursor over the field.
// Where it could not be placed (off its side's ground, on top of another unit, with no coins left for it) it thins out further. It is a body only: never registered with the battle, never pickable.
const GHOST_ALPHA = 0.85;
const GHOST_BLOCKED_ALPHA = 0.22;
// The figure alone is lost against the lawn from the placement camera, so it stands on a footprint: a low six-sided slab of its side's flat, unlit colour, cut from the
// room the unit takes on the ground and never smaller than GHOST_TILE_MIN across. The slab is what marks the spot from above, lying on the ground however that folds
// (render/onGround.ts); it dims with the figure where the spot is refused.
const GHOST_TILE_OF_BODY = 1.7;
const GHOST_TILE_MIN = 1.2;
const GHOST_TILE_HEIGHT = 0.22;
const GHOST_TILE_BLOCKED_ALPHA = 0.3;
let placementGhost: { unit: RuntimeUnit; tile: GroundSlab; unitId: string; team: number } | null = null;
const ghostTileMaterials = new Map<number, StandardMaterial>();

function buildGhostTile(team: number, collisionRadius: number): GroundSlab {
  const tile = new GroundSlab(scene, "placementGhostTile", Math.max(GHOST_TILE_MIN / 2, collisionRadius * GHOST_TILE_OF_BODY), GHOST_TILE_HEIGHT);
  let material = ghostTileMaterials.get(team);
  if (!material) {
    material = new StandardMaterial(`placementGhostTile_${team}`, scene);
    material.disableLighting = true;
    material.emissiveColor = TEAM_COLORS[team] ?? new Color3(0.5, 0.5, 0.5);
    ghostTileMaterials.set(team, material);
  }
  tile.mesh.material = material;
  scene.getGlowLayerByName("glow")?.addExcludedMesh(tile.mesh);
  return tile;
}

function clearPlacementGhost(): void {
  if (!placementGhost) return;
  placementGhost.unit.dispose();
  placementGhost.tile.mesh.dispose();
  placementGhost = null;
}

function showPlacementGhost(groundPoint: Vector3 | null): void {
  const def = stateMachine.currentState === GameState.Placement && !removeMode ? getUnit(selectedUnitId) : undefined;
  const team = groundPoint && groundPoint.x >= 0 ? 1 : 0;
  if (!def || !groundPoint || (inLevel() && team !== mySide())) {
    clearPlacementGhost();
    return;
  }
  const point = new Vector3(groundPoint.x, 0, groundPoint.z);
  if (!placementGhost || placementGhost.unitId !== def.id || placementGhost.team !== team) {
    clearPlacementGhost();
    const unit = unitFactory.spawn(def, team, point);
    // A see-through body throws no shadow: the slab under it marks its place
    unitFactory.shadowProxies?.release(unit.body.root);
    unitFactory.drawBatches?.release(unit.body.root);
    for (const mesh of unit.body.root.getChildMeshes(false)) shadowGen.removeShadowCaster(mesh, false);
    placementGhost = { unit, tile: buildGhostTile(team, def.collisionRadius), unitId: def.id, team };
  }
  const ghost = placementGhost.unit;
  ghost.position.copyFrom(point);
  const blocked = Boolean((inLevel() && !campaignSession?.unlimited && !budgetSystem.canAfford(team, def.cost)) || whyNotThere(team, point, def.collisionRadius));
  for (const mesh of ghost.body.root.getChildMeshes(false)) {
    mesh.visibility = blocked ? GHOST_BLOCKED_ALPHA : GHOST_ALPHA;
    mesh.isPickable = false;
  }
  placementGhost.tile.lay(point.x, point.z);
  placementGhost.tile.mesh.visibility = blocked ? GHOST_TILE_BLOCKED_ALPHA : 1;
}

/** The ghost goes to the ground under this point of the screen, seen through any unit standing there. */
function previewPlacementAt(screenX: number, screenY: number): void {
  const pick = scene.pick(screenX, screenY, (mesh) => mesh.isPickable && mesh.isVisible && mesh.isEnabled() && !mesh.metadata?.runtimeUnit);
  showPlacementGhost(pick?.hit && pick.pickedPoint ? pick.pickedPoint : null);
}

// ─── Battle lifecycle ───
function startBattle(immediate = false): void {
  dismissTitleIntro();
  if (stateMachine.currentState !== GameState.Placement) return;

  const teamACount = simulation.getLivingCount(0);
  const teamBCount = simulation.getLivingCount(1);
  if (teamACount === 0 || teamBCount === 0) {
    const bare = teamACount === 0 ? 0 : 1;
    showStatus(inLevel() ? "Set some units of your own down first." : teamACount + teamBCount === 0 ? "Set some units down on each side first." : `Set some units down for ${bare === 0 ? "red" : "blue"} first.`);
    yards?.ask(1.6, teamACount + teamBCount === 0 ? undefined : bare);
    return;
  }

  showSettings(false);
  lookAway();
  unitBoard.hide();
  stateMachine.setState(GameState.Countdown);
  if (mirrorAlways || !immediate) handToWorker();
  showStatus("Battle starting...");
  if (!immediate && !galleryCaptureSession) sfx.countdown(BATTLE_CONFIG.countdownSeconds);

  if (immediate) {
    enterSimulation();
    return;
  }

  countdownTimer = setTimeout(() => {
    enterSimulation();
    // The horn belongs to a battle started from the countdown, not to one a scenario starts at once
    if (!galleryCaptureSession) sfx.fight();
    countdownTimer = null;
  }, BATTLE_CONFIG.countdownSeconds * 1000);
}

/** Space, Tab or the touch Stop button during the countdown or the fight: call it off and go back to placement with the armies where they were set down. */
function stopBattle(): void {
  const replay = director.active;
  if (replay) endReplay();
  endPaintStroke();
  sfx.silence();
  if (stateMachine.currentState === GameState.Countdown) {
    if (countdownTimer) {
      clearTimeout(countdownTimer);
      countdownTimer = null;
    }
    endWorkerBattle();
    stateMachine.setState(GameState.Placement);
    showStatus("");
    return;
  }
  if (stateMachine.currentState !== GameState.Simulation) return;
  simulation.endSimulation(worldTimeSeconds);
  if (replay && inLevel()) {
    // a level's replay: back to the result it was watched from, which has the way on to the next level, over the field as the replay leaves it
    if (handed) battleWorker?.postMessage({ type: "stop", id: handed.id });
    replayBroken = true;
    stateMachine.setState(GameState.Result);
    resultOverlayEl.classList.add("visible");
    return;
  }
  playAgain();
  showStatus("Battle stopped.");
}

function fitPlacedShapes(): void {
  if (partHits.enabled || ragdolls.enabled) for (const unit of placedUnits) { unitFit(unitFactory, unit); if (ragdolls.living) unitFit(unitFactory, unit, true); }
}

/** Puts back each man set down as he stood when the battle began (units/asPlaced.ts), whoever fought it */
const putBack = new Map<RuntimeUnit, () => void>();

function enterSimulation(): void {
  if (mirrorRole === "worker") unitMirror!.register(mirrorOrder(placedUnits));
  putBack.clear();
  // (the men of a battle the page gave this worker are built for it alone, and never put back; those of a scenario check are, here as on the page)
  if (!workerBattleId) for (const unit of placedUnits) if (!unit.linkedParent) putBack.set(unit, keepAsPlaced(unit));
  // a new battle's moments are noted afresh; a replay's were noted the first time
  fallenNoted.clear();
  replayBroken = false;
  if (!replayAsked) { recorder.reset(); manual.used = false; }
  battlePaused = false;
  battlePace = PACES[1];
  beginWorkerBattle();
  // Each type's shapes fitted now, not in the battle's first steps (a fit is a throwaway build, ~0.5 s for a big mixed army, and left to the
  // first step that asked it was a hitch as the battle opened). A fit takes its own random and no ids, so the battle is the same battle.
  if (!mirrored) fitPlacedShapes();
  sceneMirrorSource?.start();
  mirrorSpawns.length = 0;
  mirrorCues.length = 0;
  simulation.beginSimulation(worldTimeSeconds);
  stateMachine.setState(GameState.Simulation);
  sfx.resetBattle(simulation);
  fielded = [0, 1].map((team) => simulation.getLivingCount(team));
  bodyEl.classList.add("in-battle");
  showGuides(false);
  // the last battle fought is kept (ui/keptBattles.ts): one of the player's own, not a replay of it, nor what a script or a scenario set up
  if (mirrorRole !== "worker" && !headless && !replayAsked && !activeScenario) { const battle = battleNow(); if (battle) keptBattles.noteLast(battle); }
  // Countdown -> Simulation: swoop from the oblique placement view down to the clash line.
  if (!galleryCaptureSession) camCtrl.swoopToBattle(computeBattleFocus());
  showStatus("Fight!");
}

// ─── The worker's battle ───
// Placement is the page's alone. As the player starts a battle the page sends the worker what stands on the field (the map, and each unit
// placed, with where and which way), or has sent it already while the player paused (readyWorkerField); the worker builds the same units, fits
// their shapes and answers with how many nodes each has. At the
// countdown's end the page starts the worker's battle and from then on draws what it sends (mirrored). The page fights the battle itself, as it
// always did, when the worker is not up yet, is too slow to answer (MIRROR_WAIT_MS) or built other units than stand here.
const MIRROR_WAIT_MS = 8000;
/** The field is sent ahead once it has stood unchanged this long in placement, so a battle begins at once; looked at every MIRROR_LOOK_MS */
const MIRROR_SETTLE_MS = 900, MIRROR_LOOK_MS = 300;
/** With how long a frame unanswered the worker holds its battle: the page is in a hidden tab, and a battle drawn by the page would hold too */
const MIRROR_HOLD_MS = 500;
interface HandedBattle { id: number; army: RuntimeUnit[]; built: boolean; framed: boolean; since: number; sent: number; key: string; seed: number }
/** Page: the worker, once it can take a battle */
let battleWorker: Worker | null = null;
let battleWorkerReady = false;
let handed: HandedBattle | null = null;
/** Page: this battle is the worker's, and the units here only show it */
let mirrored = false;
/** Worker: the battle it was last given (0: none, and its loop idles), and whether the page wants the last fall slow */
let workerBattleId = 0;
let workerFinale = false;
/**
 * Worker: the result of the battle just over, until the page has been sent the step that ended it (runWorkerLoop). Sent ahead of that step it found the
 * last man standing yet: the winners' shot was framed on a battle not over, and the highlights were picked without his fall.
 */
let workerResult: unknown = null;
/** Worker: how fast the battle runs against the wall clock (a highlights replay races between its moments and slows at them) */
let workerRate = 1;
/** Worker: the page has paused the battle (Space) */
let workerPaused = false;
let nextBattleId = 1;
const mirrorChecks = new Map<number, (r: unknown) => void>();
let nextMirrorCheck = 0;
const mirrorStats: Record<string, unknown> & { ready: boolean; frames: number; worldTime: number; steps: number; busyMs: number; applyMs: number; errors: string[]; why: string } = { ready: false, frames: 0, worldTime: 0, steps: 0, busyMs: 0, applyMs: 0, errors: [], why: "" };

function startBattleWorker(): void {
  if (battleWorker || mirrorRole !== "page") return;
  const query = new URLSearchParams(location.search);
  query.set("mirror", "worker");
  query.set("headless", "1");
  if (!query.has("ground") && mapArtName()) query.set("ground", mapArtName()!); // (but for how high its ground stands, which the fallen lie on)
  query.set("mapart", "none"); // no one sees its map, and a style never changes the layout
  try { battleWorker = new Worker(new URL("./mirror/battleWorker.ts", import.meta.url), { type: "module" }); } catch (err) { mirrorStats.errors.push(String(err)); return; }
  battleWorker.onmessage = onWorkerMessage;
  battleWorker.onerror = (e) => loseWorker(String(e.message));
  battleWorker.postMessage({ type: "init", query: query.toString() });
}

/** The worker failed for good: battles are fought here from now on, and one it was fighting is called off */
function loseWorker(why: string): void {
  mirrorStats.errors.push(why);
  console.warn("battle worker:", why);
  battleWorker?.terminate();
  battleWorker = null;
  battleWorkerReady = false;
  mirrorStats.ready = false;
  withdrawHighlights();
  if (!mirrored) { handed = null; return; }
  if (!handed?.framed) { fightHere(why); return; }
  if (stateMachine.currentState !== GameState.Simulation) return;
  const replay = director.active;
  stopBattle();
  showStatus(replay ? NO_REPLAY : "The battle had to stop. Start it again.");
}

/** A countdown has begun: the worker is sent the field to build */
function handToWorker(): void {
  const roots = placedUnits.filter((u) => !u.linkedParent), field = fieldNow(roots), key = JSON.stringify(field);
  const seed = replayAsked?.seed ?? ((Math.floor(performance.now() * 1000) ^ (nextBattleId * 0x9e3779b1)) >>> 0 || 1);
  if (handed && !mirrored && handed.key === key && handed.seed === (replayAsked?.seed ?? handed.seed) && roots.every((u, i) => u === handed!.army[i])) return; // sent already
  endWorkerBattle();
  if (!battleWorker || !battleWorkerReady || galleryCaptureSession) return;
  handed = { id: nextBattleId++, army: roots, built: false, framed: false, since: 0, sent: performance.now(), key, seed };
  battleWorker.postMessage({ type: "battle", id: handed.id, finale: polishOn("finale"), seed, ...field });
}

/** What the worker needs to know of the field: the map, and each unit placed (to the millimetre: an idle man is not a changed field) */
function fieldNow(roots: RuntimeUnit[]) {
  const mm = (v: number): number => Math.round(v * 1000) / 1000;
  return {
    map: activeMapInstance.id,
    units: roots.map((u) => ({ id: u.definition.id, team: u.team, at: [mm(u.position.x), mm(u.position.y), mm(u.position.z)], yaw: mm(u.body.root.rotation.y) })),
  };
}

let fieldSeen = "", fieldSince = 0, fieldLooked = 0;
/** In placement, from the render loop: a field with both sides on it that has stood still a moment is sent ahead of the battle */
function readyWorkerField(): void {
  const now = performance.now();
  if (!battleWorkerReady || now - fieldLooked < MIRROR_LOOK_MS || stateMachine.currentState !== GameState.Placement || galleryCaptureSession) return;
  fieldLooked = now;
  const roots = placedUnits.filter((u) => !u.linkedParent);
  if (!roots.some((u) => u.team === 0) || !roots.some((u) => u.team === 1)) return;
  const key = JSON.stringify(fieldNow(roots));
  if (key !== fieldSeen) { fieldSeen = key; fieldSince = now; return; }
  if (now - fieldSince >= MIRROR_SETTLE_MS) handToWorker();
}

/** The countdown is over: the battle is the worker's if it was handed one and the field still stands as it was sent */
function beginWorkerBattle(): void {
  if (!handed || !battleWorker) return;
  const roots = placedUnits.filter((u) => !u.linkedParent);
  if (roots.length !== handed.army.length || roots.some((u, i) => u !== handed!.army[i])) { endWorkerBattle(); return; }
  mirrored = true;
  for (const m of playout.clear()) handBack(m);
  drawnFrom.nodes = null;
  mirrorStats.why = "";
  handed.since = performance.now();
  sceneMirrorSink!.clear();
  unitMirror!.register(mirrorOrder(placedUnits));
  unitMirror!.keepRest();
  if (handed.built) goWorkerBattle();
}

function goWorkerBattle(): void {
  if (!handed || !mirrored) return;
  const here = unitMirror!.counts(), there = handed.built ? handedCounts : [];
  if (here.length !== there.length || here.some((n, i) => n !== there[i])) {
    const i = here.findIndex((n, k) => n !== there[k]);
    fightHere(`the worker built other units (${here.length} here, ${there.length} there; ${unitMirror!.units[i]?.definition.id}: ${here[i]} nodes here, ${there[i]} there)`);
    return;
  }
  battleWorker!.postMessage({ type: "go", id: handed.id });
}
let handedCounts: number[] = [];

// ─── Highlights (render/highlights.ts) ───
// The page notes a worker battle's key moments as they are sent; after it the result offers to watch them, which fights the same field on the
// same seed again in the worker, the director racing between the moments and cutting the camera to each.

/** From each frame of a worker battle: the first blow, and every man who fell, weighed by what he cost */
function noteMoments(m: { worldTime: number; hits?: { x: number; z: number }[] }): void {
  if (director.active) return;
  const h = m.hits?.[0];
  if (h) recorder.clash(m.worldTime, h.x, h.z);
  for (const unit of placedUnits) {
    if (!unit.isDead || fallenNoted.has(unit) || unit.linkedParent) continue;
    fallenNoted.add(unit);
    recorder.fall(m.worldTime, unit.position.x, unit.position.z, unit.definition.cost);
  }
}

/** At a worker battle's result: its moments, if there are enough, can be watched */
function offerHighlights(winner: number | null): void {
  // a battle the player steered by hand cannot be fought again the same: his hand is not recorded
  const moments = polishOn("highlights") && handed && !manual.used ? recorder.pick() : [];
  replayReady = moments.length && handed ? { seed: handed.seed, key: handed.key, moments, winner } : null;
  if (btnResultHighlightsEl) btnResultHighlightsEl.style.display = replayReady ? "" : "none";
}

const NO_REPLAY = "This battle can no longer be replayed.";
/** The worker is gone, or could not begin the replay: the page by itself could only fight another battle */
function withdrawHighlights(): void {
  replayReady = null;
  if (btnResultHighlightsEl) btnResultHighlightsEl.style.display = "none";
}

/** Watch highlights: the field as it stood, the same seed, the battle again */
function watchHighlights(): void {
  const r = replayReady;
  if (!r || stateMachine.currentState !== GameState.Result) return;
  replayAsked = r;
  standAsPlaced();
  const roots = placedUnits.filter((u) => !u.linkedParent);
  if (JSON.stringify(fieldNow(roots)) === r.key) handToWorker();
  if (!handed) { replayAsked = null; showStatus(NO_REPLAY); return; }
  replayWatched = { winner: r.winner };
  startBattle(true);
  director.start(r.moments);
  mirrorStats.worldTime = 0; // (until its first frame comes it stood at the end of the battle, and the replay opened on its last moment)
  replayRate = 1;
  replayBadge.style.display = "";
  replayBadge.textContent = "REPLAY";
  bodyEl.classList.add("replaying");
  resultOverlayEl.classList.remove("visible");
}

/** Each page step of a replay: the worker's speed and the camera from the director */
function steerReplay(dt: number): void {
  const t = mirrorStats.worldTime;
  const rate = director.rateAt(playout.newest);
  if (rate !== replayRate && handed) { replayRate = rate; battleWorker?.postMessage({ type: "rate", id: handed.id, rate }); }
  replayBadge.textContent = director.racing(t) ? "REPLAY  \u25B6\u25B6" : rate < 1 ? "REPLAY  SLOW" : "REPLAY";
  director.update(t, dt, computeBattleFocus());
  camCtrl.markOwn();
}

function endReplay(): void {
  director.stop();
  replayAsked = null;
  replayWatched = null;
  replayRate = 1;
  replayBadge.style.display = "none";
  bodyEl.classList.remove("replaying");
}

/** The battle just begun is fought on the page after all: nothing of it has been drawn yet. A replay is called off instead */
function fightHere(why: string): void {
  const replay = director.active;
  mirrorStats.why = why;
  console.warn(replay ? "the replay is called off:" : "battle fought on the page:", why);
  endWorkerBattle();
  if (!replay) return;
  withdrawHighlights();
  stopBattle();
  showStatus(NO_REPLAY);
}

/** The worker's battle is over for this side, or was never begun: the units stand as they did before it */
function endWorkerBattle(): void {
  if (handed) battleWorker?.postMessage({ type: "stop", id: handed.id });
  handed = null;
  if (!mirrored) return;
  mirrored = false;
  for (const m of playout.clear()) handBack(m);
  drawnFrom.nodes = null;
  sceneMirrorSink!.clear();
  unitMirror!.restoreRest();
}

/** What has come of the worker's battle, and which moment of it is drawn (mirror/playout.ts) */
const playout = new Playout<any>(new URLSearchParams(location.search).get("even") !== "0");
/** The frame last reached: what is drawn between it and the next is worked out from here */
const drawnFrom = { data: new Float32Array(0), nodes: null as Float32Array | null, worldTime: 0 };

/** A frame has been written: the worker has its buffer again, and may send another */
function handBack(m: any): void {
  if (m.type === "frame") battleWorker?.postMessage({ type: "return", id: m.id, ahead: playout.ahead, frame: m.data }, [m.data.buffer]);
}

function onWorkerMessage(e: MessageEvent): void {
  const m = e.data;
  if (m.type === "ready") { battleWorkerReady = true; mirrorStats.ready = true; return; }
  if (m.type === "checked") { mirrorChecks.get(m.id)?.(m); mirrorChecks.delete(m.id); return; }
  if (m.type === "fatal") { loseWorker(m.message); return; }
  if (m.type === "error") { mirrorStats.errors.push(m.message); if (!String(m.message).startsWith("progress")) console.warn("battle worker:", m.message); return; }
  if (m.type === "frame") {
    if (!handed || !mirrored || m.id !== handed.id) { handBack(m); return; } // of a battle this side has left
    if (!handed.framed) mirrorStats.firstFrameMs = Math.round(performance.now() - handed.since);
    handed.framed = true;
    playout.take(m);
    return;
  }
  if (!handed || m.id !== handed.id) return;
  if (m.type === "built") { handed.built = true; handedCounts = m.counts; mirrorStats.builtMs = Math.round(performance.now() - handed.sent); if (mirrored) goWorkerBattle(); return; }
  if (m.type === "result") playout.take(m);
}

/** Once a drawn frame of the worker's battle: what the drawn moment has reached is made and written, and the men and missiles go on toward the step after it */
function mirrorApply(): void {
  if (handed && !handed.framed && performance.now() - handed.since > MIRROR_WAIT_MS) { fightHere("the worker was too slow to begin"); return; }
  let result: any = null;
  for (let m = playout.next(); m; m = playout.next()) {
    if (m.type === "result") { result = m; break; }
    // What the frame stands on, in the worker's order: the units it made (built here from the same calls), then the rest of what it made
    for (const s of m.spawns ?? []) {
      const unitAt = (i: number): RuntimeUnit | undefined => unitMirror!.unitAt(i) ?? undefined;
      Object.assign(boardsBuilt, s.boards);
      buildRuntimeUnit(s.unitId, s.team, new Vector3(s.at[0], s.at[1], s.at[2]), { ...s.options, linkedParent: unitAt(s.options.linkedParent), cameOff: unitAt(s.options.cameOff) });
    }
    if (m.spawns?.length) mirrorStats.summons = ((mirrorStats.summons as number) ?? 0) + unitMirror!.append(placedUnits);
    sceneMirrorSink!.events(m.scene);
    unitMirror!.applyState(m.state);
    noteMoments(m);
    for (const h of m.hits ?? []) { if (simulation.hitLog.length >= 200) simulation.hitLog.shift(); simulation.hitLog.push(h); }
    for (const a of m.abilities ?? []) { if (simulation.abilityLog.length >= 200) simulation.abilityLog.shift(); simulation.abilityLog.push(a); }
    for (const c of m.cues as MirrorCue[]) {
      if (c.k === "launch") sfx.launch(c.shape, c.at);
      else if (c.k === "blast") { blockDebris?.blast(c.at[0], c.at[1], c.at[2], c.scale); if (!director.active) recorder.blast(m.worldTime, c.at[0], c.at[2], c.scale); }
      else if (c.k === "cotton") cotton?.take(c.list, c.at, worldTimeSeconds);
      else { camCtrl.shake(c.intensity); if (c.k === "heavy") sfx.heavyImpact(c.intensity); else sfx.explosion(c.intensity); }
    }
    mirrorStats.frames++; mirrorStats.worldTime = m.worldTime; mirrorStats.steps = m.steps; mirrorStats.busyMs += m.busy;
    Object.assign(mirrorStats, m.timing);
    const t0 = performance.now();
    unitMirror!.apply(m.data);
    sceneMirrorSink!.frame(m.nodes, m.mats, m.ps);
    if (drawnFrom.data.length !== m.data.length) drawnFrom.data = new Float32Array(m.data.length);
    drawnFrom.data.set(m.data);
    drawnFrom.nodes = m.nodes;
    drawnFrom.worldTime = m.worldTime;
    mirrorStats.applyMs += performance.now() - t0;
    handBack(m);
  }
  const next = result ? undefined : playout.coming;
  if (next && drawnFrom.nodes) {
    const t0 = performance.now(), over = next.worldTime - drawnFrom.worldTime, k = Math.min(1, Math.max(0, (playout.at - drawnFrom.worldTime) / over)), held = (next.held ??= hungBy(next.scene));
    unitMirror!.apply(drawnFrom.data, next.data, k, LEAP * over, held.units);
    sceneMirrorSink!.place(drawnFrom.nodes, next.nodes, k, LEAP * over, held.scene);
    mirrorStats.applyMs += performance.now() - t0;
  }
  if (result && stateMachine.currentState === GameState.Simulation) {
    simulation.endSimulation(worldTimeSeconds);
    stateMachine.setState(GameState.Result);
    if (director.active) {
      // a replay: the result was given the first time; it is shown again as it was, and the camera is the player's again
      const same = replayWatched && JSON.stringify(result.result.winner) === JSON.stringify(replayWatched.winner);
      if (!same) console.warn("highlights: the replay came out otherwise than the battle", replayWatched?.winner, result.result.winner);
      endReplay();
      resultOverlayEl.classList.add("visible");
    } else {
      showResult(result.result, result.recap);
      offerHighlights(result.result.winner);
    }
    if (!galleryCaptureSession) frameSurvivorsForResult(result.result.isDraw ? null : result.result.winner);
    mirrorStats.result = result.result;
  }
}

/** Worker: what the page asks of it (mirror/battleWorker.ts passes it on) */
function onPageMessage(m: any): void {
  const post = (self as unknown as { postMessage(m: unknown): void }).postMessage.bind(self);
  if (m.type === "battle") {
    stopWorkerBattle();
    workerRate = 1;
    workerPaused = false;
    resetBattle({ suppressStatus: true });
    loadMapById(m.map);
    // The battle's own numbers start here, once the map stands and not before: a map new to this worker takes some 150,000 random numbers to build,
    // and for the battle's replay it stands already
    if (typeof m.seed === "number") {
      RuntimeUnit.restartIds();
      worldTimeSeconds = 0;
      landingHold = null;
      Math.random = seededRandom(m.seed);
    }
    for (const u of m.units) {
      const unit = spawnRuntimeUnit(u.id, u.team, new Vector3(u.at[0], u.at[1], u.at[2]));
      if (unit) unit.body.root.rotation.y = u.yaw;
    }
    workerFinale = m.finale;
    workerBattleId = m.id;
    unitMirror!.register(mirrorOrder(placedUnits));
    fitPlacedShapes();
    post({ type: "built", id: m.id, counts: unitMirror!.counts() });
  } else if (m.type === "go") {
    if (m.id === workerBattleId) startBattle(true);
  } else if (m.type === "rate") {
    if (m.id === workerBattleId) workerRate = Math.max(0.05, Math.min(8, m.rate));
  } else if (m.type === "pause") {
    if (m.id === workerBattleId) workerPaused = !!m.paused;
  } else if (m.type === "manual") {
    // the page's held unit, named by its place in the mirror's list (the same on both sides)
    if (m.id !== workerBattleId) return;
    const c = m.control;
    const unit = c ? unitMirror!.unitAt(c.index) : null;
    simulation.manual = unit && c ? { unit, moveX: c.moveX, moveZ: c.moveZ, yaw: c.yaw, attack: !!c.attack } : null;
  } else if (m.type === "stop") {
    if (m.id === workerBattleId) { stopWorkerBattle(); resetBattle({ suppressStatus: true }); }
  }
}
if (mirrorRole === "worker") (self as any).mirrorMessage = onPageMessage;

function stopWorkerBattle(): void {
  workerBattleId = 0;
  workerResult = null;
  mirrorSpawns.length = 0;
  mirrorCues.length = 0;
  sceneMirrorSource?.stop();
}

/** Engage range from which a unit shoots from where it stands rather than closing to melee. */
const STANDOFF_ENGAGE_RANGE = 7;

/** How far the battle focus leans from the midpoint toward the tallest giant. */
const GIANT_LEAN = 0.4;

/** Midpoint between the two teams' living formations, where the front lines will meet. */
// Where flung bodies are coming down, and the world time the battle view holds on it until (see computeBattleFocus)
let landingHold: { x: number; z: number; until: number } | null = null;
const LANDING_HOLD_SECONDS = 1.6;

function computeBattleFocus(): { x: number; z: number; halfSpan: number; depth: number; tall: number; near?: { x: number; z: number; halfWidth: number }; landing?: { x: number; z: number }; launched?: number } {
  const sums = [{ x: 0, z: 0, n: 0, ranged: 0 }, { x: 0, z: 0, n: 0, ranged: 0 }];
  for (const unit of placedUnits) {
    if (unit.linkedParent || unit.isDead) continue;
    const s = sums[unit.team === 0 ? 0 : 1];
    s.x += unit.position.x;
    s.z += unit.position.z;
    s.n += 1;
    if (unit.definition.engageRange >= STANDOFF_ENGAGE_RANGE) s.ranged += 1;
  }
  const a = sums[0].n ? { x: sums[0].x / sums[0].n, z: sums[0].z / sums[0].n } : { x: 0, z: 0 };
  const b = sums[1].n ? { x: sums[1].x / sums[1].n, z: sums[1].z / sums[1].n } : { x: 0, z: 0 };
  // A mostly-ranged army holds its ground instead of closing, so the frame has to span both formations.
  const standoff = sums.some((s) => s.n > 0 && s.ranged * 2 > s.n);
  // The camera stands behind the more ranged army, so its line is the foreground and the enemy the background.
  const ratio = (s: { n: number; ranged: number }) => (s.n ? s.ranged / s.n : 0);
  const nearTeam = ratio(sums[1]) > ratio(sums[0]) ? 1 : 0;
  const nearCentre = nearTeam === 1 ? b : a;
  // How far the holding line reaches either side of its centre, across the axis between the armies.
  const axisLength = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  let halfWidth = 0;
  for (const unit of placedUnits) {
    if (unit.linkedParent || unit.isDead || (unit.team === 0 ? 0 : 1) !== nearTeam) continue;
    const across = ((unit.position.x - nearCentre.x) * (b.z - a.z) - (unit.position.z - nearCentre.z) * (b.x - a.x)) / axisLength;
    halfWidth = Math.max(halfWidth, Math.abs(across));
  }
  const near = standoff ? { ...nearCentre, halfWidth } : undefined;
  // How far the formations reach toward the side-on battle camera (-z) from the clash point.
  const focusZ = (a.z + b.z) / 2;
  let depth = 0;
  let tall = 0; // the tallest living body: a giant over the line needs the eye further back
  let tallX = 0;
  for (const unit of placedUnits) {
    if (unit.linkedParent || unit.isDead) continue;
    depth = Math.max(depth, focusZ - unit.position.z);
    if (unit.body.metrics.overallHeight > tall) {
      tall = unit.body.metrics.overallHeight;
      tallX = unit.position.x;
    }
  }
  // A giant (over 3 m) is as long as a rank is wide: the aim leans toward it, so its hindquarters are not off the edge of the frame
  const midX = (a.x + b.x) / 2;
  const focusX = tall > 3 ? midX + (tallX - midX) * GIANT_LEAN : midX;
  // Bodies thrown by a blast are the shot while they are in the air and for LANDING_HOLD_SECONDS after: the view leans to where they come down, ahead of their
  // flight by the second their throw has left in it, so the landing and the spread of how they lie is in frame (trailer_2_sheet_02 r1c2), not out of it
  let flungX = 0;
  let flungZ = 0;
  let flung = 0;
  for (const unit of placedUnits) {
    if (unit.linkedParent || unit.position.y < 0.4) continue;
    flungX += unit.position.x;
    flungZ += unit.position.z;
    flung += 1;
  }
  if (flung > 0) landingHold = { x: flungX / flung, z: flungZ / flung, until: worldTimeSeconds + LANDING_HOLD_SECONDS };
  const landing = landingHold && worldTimeSeconds < landingHold.until ? { x: landingHold.x, z: landingHold.z } : undefined;
  return { x: focusX, z: focusZ, halfSpan: standoff ? Math.abs(a.x - b.x) / 2 : 0, depth, tall, near, landing, launched: flung };
}

function resetBattle(options: {
  preserveGallerySession?: boolean;
  preserveCampaignSession?: boolean;
  restoreSandboxMap?: boolean;
  suppressStatus?: boolean;
} = {}): void {
  if (director.active) endReplay();
  endWorkerBattle();
  // Part hits back to what ?physics says: a scenario that switched them on keeps them for its own battle only
  partHits.enabled = partHitsOn(physicsMode);
  ragdolls.enabled = ragdollsOn(physicsMode); ragdolls.living = livingInWorld(physicsMode); ragdolls.soft = softLiving; ragdolls.freeFallen = freeFallenOn(physicsMode); simulation.crowdParts = crowdPartsFor(physicsMode); balance.mode = balanceFor(physicsMode); impact.mode = impactFor(physicsMode);
  ragdolls.clear();
  dismissTitleIntro();
  lastBattleRecap = null;
  clearPendingCampaignResolution();
  if (campaignSession && !options.preserveCampaignSession) {
    reloadCurrentCampaignScenario("Level cleared.");
    return;
  }
  if (challenge && !options.preserveCampaignSession) {
    loadChallenge();
    showStatus("Your units are cleared.");
    return;
  }
  if (countdownTimer) {
    clearTimeout(countdownTimer);
    countdownTimer = null;
  }

  simulation.endSimulation(worldTimeSeconds);
  simulation.clearField();
  projectileSystem.dispose();
  visualEffects.dispose();
  impactPresentation.reset();

  const roots = placedUnits.filter((unit) => !unit.linkedParent);
  for (const unit of roots) {
    removeRuntimeUnitTree(unit);
  }
  placedUnits.length = 0;
  putBack.clear();

  budgetSystem = new BudgetSystem(
    BATTLE_CONFIG.teamABudget, BATTLE_CONFIG.teamBBudget, BATTLE_CONFIG.maxUnitsPerTeam,
  );

  setRemoveMode(false);
  camCtrl.returnToPlacementView();
  bodyEl.classList.remove("in-battle");
  showGuides(true);
  stateMachine.setState(GameState.Placement);
  activeScenario = null;
  if (!options.preserveCampaignSession) {
    clearLockedCampaignUnits();
  }
  if (options.restoreSandboxMap) loadMapById(sandboxMapId); // (where the level stood on this very map, only its own set goes)
  updateBudgetDisplay();
  resultOverlayEl.classList.remove("visible");
  if (!options.preserveGallerySession) {
    closeGalleryCaptureSession(true);
  }
  if (!options.suppressStatus) {
    showStatus("");
  }
}

function checkVictory(): void {
  if (stateMachine.currentState !== GameState.Simulation || !simulation.isRunning) return;

  if (simulation.getLivingCount(0) === 0 || simulation.getLivingCount(1) === 0) simulation.letLastRidersOff();
  const teamALiving = simulation.getLivingCount(0);
  const teamBLiving = simulation.getLivingCount(1);

  const timedOut = BATTLE_CONFIG.optionalTimeLimitSeconds > 0 &&
    simulation.battleDuration >= BATTLE_CONFIG.optionalTimeLimitSeconds;
  const battleDone = timedOut || teamALiving === 0 || teamBLiving === 0;
  if (!battleDone) return;

  let winner = 0;
  let isDraw = false;
  if (teamALiving > teamBLiving) winner = 0;
  else if (teamBLiving > teamALiving) winner = 1;
  else isDraw = true;

  simulation.endSimulation(worldTimeSeconds);
  stateMachine.setState(GameState.Result);

  const result: BattleResult = {
    winner,
    isDraw,
    durationSeconds: simulation.battleDuration,
    teamALiving,
    teamBLiving,
  };

  showResult(result);
  if (!galleryCaptureSession) frameSurvivorsForResult(isDraw ? null : winner);
  // The worker's battle is over: the page shows its result (the recap is the worker's, from the battle it played) once it has the last step of it
  if (mirrorRole === "worker") workerResult = { type: "result", id: workerBattleId, result, recap: lastBattleRecap };
}

/** Victory shot: turn the battle camera onto the winner's living units (both teams' on a draw). */
function frameSurvivorsForResult(winner: number | null): void {
  const box: Parameters<typeof camCtrl.frameSurvivors>[0] = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity, baseY: Infinity, height: 0, focus: { x: 0, z: 0 } };
  const spots: { x: number; z: number }[] = [];
  const giantSpots: { x: number; z: number }[] = [];
  // Every body on the field, standing or down, as the shot will see it: the camera picks its subject by what each frame would cut.
  const bodies: NonNullable<typeof box.bodies> = [];
  for (const unit of placedUnits) {
    // a Mammoth on its side is as much in the way as if it stood, and so is a horse by its rider
    const lies = unit.isDead && !unit.hasLeft ? unitLife?.lying(unit, worldTimeSeconds) : null;
    if (lies) bodies.push({ ...lies, y: groundHeightAt(lies.x, lies.z), standing: false, survivor: false, giant: false, fx: 0, fz: 1 });
    if (lies || unit.linkedParent || unit.hasLeft || (unit.isDead && unitLife?.keel.gone(unit))) continue;
    const bounds = unit.body.root.getHierarchyBoundingVectors();
    const ground = groundHeightAt(unit.position.x, unit.position.z); // the battle is flat; the shot is of men on a hill
    const survivor = !unit.isDead && !unit.isBolting && (winner === null || unit.team === winner); // (a horse that ran off has won nothing: the shot was of the empty lawn it had crossed)
    const giant = !unit.isDead && bounds.max.y - unit.position.y > 4.2;
    const footprint = Math.max(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z) / 2;
    bodies.push({
      x: unit.position.x,
      z: unit.position.z,
      y: ground + Math.max(0, bounds.min.y), // a corpse's folded limbs reach under the ground, where no band can cut them
      r: unit.isDead || giant ? Math.max(0.4, footprint) : survivor ? 0.5 : Math.max(0.5, unit.collisionBodyRadius), // a standing man is his body, not the reach of his spear
      h: Math.max(0.3, bounds.max.y - Math.max(0, bounds.min.y)),
      standing: !unit.isDead,
      survivor,
      giant,
      fx: Math.sin(unit.body.root.rotation.y),
      fz: Math.cos(unit.body.root.rotation.y),
    });
    if (!survivor) continue;
    // A survivor over 4.2 tall is not somewhere to point the shot: the focus is picked among the human-sized ones.
    (bounds.max.y - unit.position.y > 4.2 ? giantSpots : spots).push({ x: unit.position.x, z: unit.position.z });
    box.minX = Math.min(box.minX, unit.position.x);
    box.maxX = Math.max(box.maxX, unit.position.x);
    box.minZ = Math.min(box.minZ, unit.position.z);
    box.maxZ = Math.max(box.maxZ, unit.position.z);
    box.baseY = Math.min(box.baseY, ground + unit.position.y);
    box.height = Math.max(box.height, bounds.max.y - unit.position.y);
  }
  if (box.height <= 0) return;
  const besideGiant = spots.length > 0 && giantSpots.length > 0;
  if (spots.length === 0) spots.push(...giantSpots);
  // Focus: the survivor standing nearest the middle of the group, for when the group is too spread to frame whole.
  const midX = spots.reduce((sum, s) => sum + s.x, 0) / spots.length;
  const midZ = spots.reduce((sum, s) => sum + s.z, 0) / spots.length;
  box.focus = spots.reduce((best, s) => (Math.hypot(s.x - midX, s.z - midZ) < Math.hypot(best.x - midX, best.z - midZ) ? s : best));
  // Beside a giant the shot is a wall of its flank: with one among the survivors, the focus is the human-sized one standing farthest from any giant.
  if (besideGiant) {
    const clear = (s: { x: number; z: number }) => Math.min(...giantSpots.map((g) => Math.hypot(s.x - g.x, s.z - g.z)));
    box.focus = spots.reduce((best, s) => (clear(s) > clear(best) ? s : best));
    // The shot is taken from the giant's side of that survivor, looking away from it: the nearest giant is behind the eye and not across the frame.
    const focus = box.focus;
    box.giant = giantSpots.reduce((best, g) => (Math.hypot(g.x - focus.x, g.z - focus.z) < Math.hypot(best.x - focus.x, best.z - focus.z) ? g : best));
    // The men within 3 of that survivor are the group the shot is centred on.
    const near = spots.filter((s) => Math.hypot(s.x - focus.x, s.z - focus.z) <= 3);
    box.group = { x: near.reduce((sum, s) => sum + s.x, 0) / near.length, z: near.reduce((sum, s) => sum + s.z, 0) / near.length };
  }
  box.bodies = bodies;
  lyingSeen.frame = -1; // (the scout is to be told of them as they have just been measured)
  camCtrl.frameSurvivors(box, resultCovers());
}

/** What of the picture's height the result's boards cover, at its top and at its foot, as they are laid out (they swing in): the winners are framed in what they leave */
function resultCovers(): { top: number; foot: number } | undefined {
  const height = resultOverlayEl.offsetHeight, [sign, ways] = [".result-band-top", ".result-band-bottom"].map((s) => resultOverlayEl.querySelector<HTMLElement>(s));
  if (mirrorRole === "worker" || !height || !sign || !ways) return undefined; // (hidden for a capture)
  return { top: (sign.offsetTop + sign.offsetHeight) / height, foot: 1 - ways.offsetTop / height };
}

function formatTeamLabel(team: number | null): string {
  if (team === 0) return "Team A";
  if (team === 1) return "Team B";
  return "Draw";
}

function getRootRuntimeUnit(unit: RuntimeUnit): RuntimeUnit {
  let current = unit;
  while (current.linkedParent) current = current.linkedParent;
  return current;
}

function getRootPlacementIndex(root: RuntimeUnit): number {
  const roots = placedUnits.filter((unit) => !unit.linkedParent);
  const index = roots.indexOf(root);
  return index >= 0 ? index : Number.MAX_SAFE_INTEGER;
}

function selectPeakImpactPath(unitDebug: {
  peakByPath: Partial<Record<ImpactPath, ImpactTier>>;
  countsByPath: Partial<Record<ImpactPath, number>>;
}): { path: ImpactPath; tier: ImpactTier; eventCount: number } | null {
  let best: { path: ImpactPath; tier: ImpactTier; eventCount: number } | null = null;
  for (const path of IMPACT_PATHS) {
    const tier = unitDebug.peakByPath[path];
    if (!tier || tier === "none") continue;
    const eventCount = unitDebug.countsByPath[path] ?? 0;
    if (
      !best
      || IMPACT_TIER_RANK[tier] > IMPACT_TIER_RANK[best.tier]
      || (IMPACT_TIER_RANK[tier] === IMPACT_TIER_RANK[best.tier] && eventCount > best.eventCount)
    ) {
      best = { path, tier, eventCount };
    }
  }
  return best;
}

/** What each unit set down came to: who of it still stands, and to whom the rest fell */
function tallyBattle(): Pick<BattleRecap, "sides" | "best"> {
  const sides: BattleRecap["sides"] = [{ sent: 0, left: 0 }, { sent: 0, left: 0 }];
  const felled = new Map<RuntimeUnit, number>();
  const roots = placedUnits.filter((unit) => unit.company === unit && unit.spawnRole === "placed");
  let best: RuntimeUnit | null = null;
  for (const root of roots) {
    const men = placedUnits.filter((unit) => unit.company === root), side = sides[root.team];
    side.sent++;
    if (men.some((man) => !man.isDead && man.countsTowardVictory)) side.left++;
    else {
      const by = men.reduce((last, man) => (man.diedAt > last.diedAt ? man : last), root).struckBy?.company;
      if (by) felled.set(by, (felled.get(by) ?? 0) + 1);
    }
    if (root.harmDone > (best?.harmDone ?? 0)) best = root;
  }
  return { sides, best: best && { unitId: best.definition.id, displayName: best.definition.displayName, team: best.team, harm: Math.round(best.harmDone), felled: felled.get(best) ?? 0 } };
}

function buildBattleRecap(result: BattleResult): BattleRecap {
  const outcomeLabel = result.isDraw ? "Draw" : `${formatTeamLabel(result.winner)} Wins`;
  const impactDebug = impactPresentation.getDebugSnapshot();
  const runtimeUnits = new Map(placedUnits.map((unit) => [unit.runtimeId, unit]));
  const candidates = impactDebug.units
    .map((debug) => {
      const unit = runtimeUnits.get(debug.runtimeId);
      if (!unit) return null;
      const path = selectPeakImpactPath(debug);
      if (!path) return null;
      const root = getRootRuntimeUnit(unit);
      return {
        debug,
        unit,
        root,
        rootIndex: getRootPlacementIndex(root),
        path,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  candidates.sort((a, b) => (
    IMPACT_TIER_RANK[b.debug.peakImpactTier] - IMPACT_TIER_RANK[a.debug.peakImpactTier]
    || b.debug.impactEventCount - a.debug.impactEventCount
    || a.rootIndex - b.rootIndex
    || a.unit.runtimeId - b.unit.runtimeId
  ));

  const best = candidates[0] ?? null;
  const mostImpactedTarget = best ? {
    unitId: best.unit.definition.id,
    displayName: best.unit.definition.displayName,
    runtimeId: best.unit.runtimeId,
    team: best.unit.team as 0 | 1,
    alive: !best.unit.isDead,
    linkedParentId: best.unit.linkedParent?.runtimeId ?? null,
    rootRuntimeId: best.root.runtimeId,
    rootUnitId: best.root.definition.id,
    path: best.path.path,
    tier: best.path.tier,
    eventCount: best.path.eventCount,
  } : null;

  const summaryLines = [
    `Time: ${result.durationSeconds.toFixed(1)}s`,
    `Recap: ${outcomeLabel}.`,
    `Remaining: Team A ${result.teamALiving}, Team B ${result.teamBLiving}`,
    mostImpactedTarget
      ? `Most impacted: ${mostImpactedTarget.displayName} (${formatTeamLabel(mostImpactedTarget.team)}) took ${mostImpactedTarget.eventCount} ${mostImpactedTarget.path} ${mostImpactedTarget.eventCount === 1 ? "event" : "events"} peaking at ${mostImpactedTarget.tier}.`
      : "Most impacted: No major impact was recorded.",
  ];

  return {
    outcome: {
      label: outcomeLabel,
      winner: result.isDraw ? null : result.winner,
      isDraw: result.isDraw,
      durationSeconds: result.durationSeconds,
    },
    survivors: {
      teamA: result.teamALiving,
      teamB: result.teamBLiving,
      source: "BattleResult.teamLivingFields",
    },
    ...tallyBattle(),
    timedOut: result.teamALiving > 0 && result.teamBLiving > 0,
    mostImpactedTarget,
    summaryLines,
  };
}

function showResult(result: BattleResult, recap?: BattleRecap): void {
  lastBattleRecap = recap ?? buildBattleRecap(result);
  // offered again by a worker battle that has moments to show (offerHighlights)
  if (btnResultHighlightsEl) btnResultHighlightsEl.style.display = "none";
  const won = !result.isDraw && result.winner === mySide();
  showChallengeActs(result, won);
  if (btnResultPrimaryEl && !challenge) {
    btnResultPrimaryEl.textContent = campaignSession
      ? (!result.isDraw && result.winner === 0 ? "Play the next level" : "Retry")
      : "Continue";
  }
  if (btnResultSecondaryEl && !challenge) {
    btnResultSecondaryEl.textContent = campaignSession
      ? (!result.isDraw && result.winner === 0 ? "Fight it again" : "Sandbox")
      : "Reset";
    // Sandbox shows the one continue prompt, as TABS does; R still resets
    btnResultSecondaryEl.style.display = campaignSession ? "" : "none";
  }
  // Who has won: in a level the player or not, in the sandbox, where both sides are his, which of them
  resultOverlayEl.dataset.winner = result.isDraw ? "draw" : String(result.winner);
  resultTitleEl.textContent = result.isDraw ? "Draw" : inLevel() ? (won ? "Victory!" : "Defeat!") : (result.winner === 0 ? "Red wins!" : "Blue wins!");
  const { best, sides, timedOut } = lastBattleRecap;
  const notes = [
    timedOut ? (result.isDraw ? "Time ran out with as many left on both sides." : `Time ran out, and ${result.winner === 0 ? "red" : "blue"} had more left.`)
      : campaignSession?.unlimited && !result.isDraw && result.winner === 0 ? "Won with Unlimited on, so the level is not ticked off." : "",
    challenge ? `You spent ${money(challenge.it.coins - budgetSystem.getRemaining(challenge.mine))} of ${money(challenge.it.coins)} coins.` : "",
  ];
  showTally(document.getElementById("resultTally")!, { sides, best, seconds: result.durationSeconds }, best && portraitOf(best.unitId, "unit-portrait"), notes.filter(Boolean).join(" "));
  resultDetailEl.textContent = lastBattleRecap.summaryLines.join("\n");
  resultOverlayEl.classList.add("visible");
  // Only a battle the render loop played out gets its sting (live), not one a scenario check ran
  if (sfx.live && !galleryCaptureSession) sfx.result(result.isDraw ? "draw" : (inLevel() && !won ? "defeat" : "victory"));
  if (campaignSession) {
    const isPlayerVictory = !result.isDraw && result.winner === 0;
    pendingCampaignResultAction = isPlayerVictory ? "advance" : "retry";
    // A win on the stage's budget is kept as cleared; an Unlimited win is not
    if (isPlayerVictory && !campaignSession.unlimited) markScenarioCleared(campaignSession.campaignId, campaignSession.scenarioId);
    const outcomeText = isPlayerVictory
      ? "Click Play the next level to continue, or Fight it again to run this battle again."
      : "Click Retry to replay this campaign battle.";
    resultDetailEl.textContent += `\n${outcomeText}`;
    clearPendingCampaignResolution();
  }
}

/** A challenge's ways on from its result, for the first two buttons (Tab is the first); null outside one */
let challengeActs: [() => void, () => void] | null = null;
function showChallengeActs(result: BattleResult, won: boolean): void {
  clearWords();
  const own = Boolean(challenge?.made);
  challengeActs = null;
  btnResultWordsEl?.toggleAttribute("hidden", !challenge || own);
  btnResultLeaveEl?.toggleAttribute("hidden", !challenge || own);
  if (!challenge || !btnResultPrimaryEl || !btnResultSecondaryEl) return;
  // (from his own, tried out, the way back is to the board he made it on)
  const again: [string, () => void] = [won ? "Fight it again" : "Retry", playAgain], on: [string, () => void] = own ? ["Back to the challenge", leaveChallenge] : ["Challenge them back", challengeBack];
  const [first, second] = won ? [on, again] : [again, on];
  challengeActs = [first[1], second[1]];
  btnResultPrimaryEl.textContent = first[0];
  btnResultSecondaryEl.textContent = second[0];
  btnResultSecondaryEl.style.display = "";
  if (btnResultWordsEl) btnResultWordsEl.textContent = btnResultWordsEl.dataset.name = sends(camCtrl.isTouchDevice) ? "Send the result" : "Copy the result";
  const { it, mine } = challenge, { sides } = lastBattleRecap!;
  challenge.words = resultWords(it, { won: result.isDraw ? null : won, mine: sides[mine], theirs: sides[1 - mine], seconds: result.durationSeconds, spent: it.coins - budgetSystem.getRemaining(mine), men: playersMen().map((u) => u.definition) }, (id) => getUnit(id)?.displayName ?? id);
}

/**
 * Another go at the battle just fought, or called off: everyone back where he was set down, to be changed and sent in again. In a level that is its own men
 * and the player's, what the level stands on its map and what is left of the budget (no battle spends any): the bare level is `resetBattle`'s
 */
function playAgain(): void {
  standAsPlaced();
  if (!inLevel()) {
    // Rebuild budget from scratch, then subtract placed unit costs
    budgetSystem = new BudgetSystem(
      BATTLE_CONFIG.teamABudget, BATTLE_CONFIG.teamBBudget, BATTLE_CONFIG.maxUnitsPerTeam,
    );
    for (const unit of placedUnits) {
      if (unit.linkedParent) continue;
      budgetSystem.trySpend(unit.team, unit.definition.cost);
    }
  }
  updateBudgetDisplay();
  showStatus("Ready for another round!");
}

/** Back to placement with everyone who was set down before the battle where he stood then, a level's own men and the player's alike, and nobody else */
function standAsPlaced(): void {
  if (director.active) endReplay();
  lastBattleRecap = null;
  sfx.silence();
  ragdolls.clear();
  endWorkerBattle();
  resultOverlayEl.classList.remove("visible");

  for (let i = placedUnits.length - 1; i >= 0; i--) {
    const unit = placedUnits[i];
    if (unit.spawnRole !== "summoned" && !unit.linkedParent) continue;
    simulation.unregisterUnit(unit);
    unit.dispose();
    placedUnits.splice(i, 1);
  }

  // Everyone else back as he was: what the battle hung on him goes first, while his fields still name it, and then all of him is as it was noted. Only his
  // crew is built anew
  for (const unit of placedUnits) {
    if (unit.linkedParent) continue;
    unit.resetToSpawn();
    putBack.get(unit)?.();
    simulation.registerUnit(unit);
    applyLinkedParentSemantics(unit);
    spawnLinkedActorsForParent(unit);
  }
  putBack.clear();

  simulation.clearField();
  projectileSystem.dispose();
  visualEffects.dispose();
  impactPresentation.reset();
  // The ground mended and the fallen blocks swept up now, not by the next frame drawn in placement: a replay begins before there is one
  battleMarks?.sync(NO_UNITS, false, true);
  blockDebris?.sync(worldTimeSeconds, false);

  setRemoveMode(false);
  camCtrl.returnToPlacementView();
  bodyEl.classList.remove("in-battle");
  showGuides(true);
  stateMachine.setState(GameState.Placement);
}

function loadCampaignScenario(statusMessage?: string): void {
  const activeCampaign = getActiveCampaignDefinition();
  const activeScenario = getActiveCampaignScenarioDefinition();
  if (!campaignSession || !activeCampaign || !activeScenario) return;
  endChallenge();
  lastBattleRecap = null;
  selectedCampaignId = activeCampaign.id;
  selectedCampaignScenarioId = activeScenario.id;
  setLastCampaignScenario(activeCampaign.id, activeScenario.id);
  clearPendingCampaignResolution();
  resetBattle({
    preserveCampaignSession: true,
    suppressStatus: true,
  });
  loadMapById(activeScenario.mapId);
  budgetSystem = new BudgetSystem(
    campaignSession.unlimited ? Number.MAX_SAFE_INTEGER : activeScenario.restrictions.budget,
    0,
    BATTLE_CONFIG.maxUnitsPerTeam,
  );
  applyCampaignPlacements(activeScenario.placements);
  if (applyStagePresentation(scene, activeScenario.id, placedUnits, activeMapInstance.height ?? null)) forgetField();
  buildUnitPanel();
  updateBudgetDisplay();
  updateSelectedUnitDisplay();
  resultOverlayEl.classList.remove("visible");
  if (statusMessage === undefined) sayPlace(`${activeCampaign.displayName}: ${activeScenario.displayName}`);
  else showStatus(statusMessage);
  fetchPhotosAhead(campaignSession);
}

function reloadCurrentCampaignScenario(statusMessage?: string): void {
  if (!campaignSession) return;
  loadCampaignScenario(statusMessage);
}

function advanceCampaignAfterVictory(): void {
  if (!campaignSession) return;
  const nextSession = advanceCampaignSession(campaignSession);
  const advanced = nextSession.campaignIndex !== campaignSession.campaignIndex;
  const sameCampaignAdvance = nextSession.campaignId === campaignSession.campaignId
    && nextSession.scenarioIndex !== campaignSession.scenarioIndex;
  campaignSession = nextSession;
  loadCampaignScenario(
    advanced
      ? `On to ${getActiveCampaignDefinition()?.displayName}.`
      : sameCampaignAdvance
        ? ""
        : "That was the last level of all. Here it is again.",
  );
}

function setCampaignUnlimited(enabled: boolean): void {
  if (!campaignSession) return;
  if (campaignSession.unlimited === enabled) return;
  campaignSession = { ...campaignSession, unlimited: enabled };
  buildUnitPanel();
  updateBudgetDisplay();
  if (!enabled) {
    reloadCurrentCampaignScenario("Unlimited off. Your men are cleared.");
    return;
  }
  showStatus("Unlimited on: a level won this way is not ticked off.");
}

function leaveCampaignMode(): void {
  clearPendingCampaignResolution();
  toggleCampaignOverlay(false);
  campaignSession = null;
  endChallenge();
  clearLockedCampaignUnits();
  selectedCampaignId = null;
  selectedCampaignScenarioId = null;
  resetBattle({
    preserveCampaignSession: true,
    restoreSandboxMap: true,
    suppressStatus: true,
  });
  updateCampaignStatusDisplay();
  budgetSystem = new BudgetSystem(
    BATTLE_CONFIG.teamABudget,
    BATTLE_CONFIG.teamBBudget,
    BATTLE_CONFIG.maxUnitsPerTeam,
  );
  buildUnitPanel();
  updateBudgetDisplay();
  updateSelectedUnitDisplay();
  sayPlace(`Sandbox: ${activeMapInstance.displayName}.`);
}

function buildSuggestedCampaignPlayerPlacements(scenario: CampaignScenarioDefinition): CampaignPlacementSpec[] {
  const candidateUnits = scenario.restrictions.allowedUnitIds
    .map((unitId) => getUnit(unitId))
    .filter((unit): unit is UnitDefinition => unit !== undefined)
    .sort((a, b) => a.cost - b.cost);
  if (candidateUnits.length === 0) return [];

  const uniqueCandidates: UnitDefinition[] = [];
  for (const unit of candidateUnits) {
    if (uniqueCandidates.some((candidate) => candidate.id === unit.id)) continue;
    uniqueCandidates.push(unit);
    if (uniqueCandidates.length >= 3) break;
  }

  const teamZones = activeMapInstance.zones
    .filter((zone) => zone.team === 0)
    .sort((a, b) => a.center.z - b.center.z);
  if (teamZones.length === 0) return [];

  const targetBudget = Math.max(240, Math.min(scenario.restrictions.budget, 1200));
  const placementsOut: CampaignPlacementSpec[] = [];
  let spent = 0;
  let placementIndex = 0;

  for (const zone of teamZones) {
    const unit = uniqueCandidates[placementIndex % uniqueCandidates.length];
    if (spent + unit.cost > targetBudget && placementsOut.length > 0) break;
    placementsOut.push({
      unitId: unit.id,
      team: 0,
      position: {
        x: zone.center.x + zone.size.x * 0.18,
        z: zone.center.z,
      },
      locked: false,
    });
    spent += unit.cost;
    placementIndex += 1;
  }

  const primaryZone = teamZones[Math.floor(teamZones.length / 2)] ?? teamZones[0];
  const offsets = [-10, -5, 0, 5, 10];
  let offsetIndex = 0;
  while (spent < targetBudget && placementsOut.length < 7) {
    const unit = uniqueCandidates[placementIndex % uniqueCandidates.length];
    if (spent + unit.cost > targetBudget && placementsOut.length >= 3) break;
    placementsOut.push({
      unitId: unit.id,
      team: 0,
      position: {
        x: primaryZone.center.x + primaryZone.size.x * 0.1,
        z: primaryZone.center.z + offsets[offsetIndex % offsets.length],
      },
      locked: false,
    });
    spent += unit.cost;
    placementIndex += 1;
    offsetIndex += 1;
  }

  return placementsOut;
}

function getCampaignScenarioHazardOverlaps(scenario: CampaignScenarioDefinition): string[] {
  const failures: string[] = [];
  for (const placement of scenario.placements) {
    const unit = getUnit(placement.unitId);
    if (!unit) {
      failures.push(`Unknown unit in placement: ${placement.unitId}`);
      continue;
    }
    const point = new Vector3(placement.position.x, placement.position.y ?? 0, placement.position.z);
    const inHazard = activeMapInstance.hazards.find((hazard) => isPointInsideHazard(point, hazard, unit.collisionRadius * 0.35));
    if (inHazard) {
      failures.push(`${scenario.id}:${placement.unitId} overlaps ${inHazard.kind} at spawn`);
    }
  }
  return failures;
}

function validateCurrentCampaignScenario() {
  const campaign = getActiveCampaignDefinition();
  const scenario = getActiveCampaignScenarioDefinition();
  if (!campaign || !scenario || !campaignSession) {
    return {
      valid: false,
      reason: "No active campaign scenario loaded.",
    };
  }

  const hazardOverlaps = getCampaignScenarioHazardOverlaps(scenario);
  return {
    valid: hazardOverlaps.length === 0,
    campaignId: campaign.id,
    campaignName: campaign.displayName,
    scenarioId: scenario.id,
    scenarioName: scenario.displayName,
    scenarioIndex: campaignSession.scenarioIndex,
    scenarioCount: campaign.scenarios.length,
    budget: scenario.restrictions.budget,
    allowedUnitCount: scenario.restrictions.allowedUnitIds.length,
    lockedPlacementCount: scenario.placements.length,
    validationTier: scenario.validationTier ?? "smoke",
    validationTags: scenario.validationTags ?? [],
    hazardOverlaps,
  };
}

function countAliveUnitsInHazards(team: number): number {
  if (activeMapInstance.hazards.length === 0) return 0;
  return placedUnits.filter((unit) => (
    !unit.linkedParent
    && !unit.isDead
    && unit.team === team
    && activeMapInstance.hazards.some((hazard) => isPointInsideHazard(unit.position, hazard, Math.max(0.15, unit.definition.collisionRadius * 0.2)))
  )).length;
}

function runCampaignSmokeCheck(
  campaignId: CampaignId,
  scenarioId?: string,
  options: { advanceMs?: number; spawnPlayerSeed?: boolean } = {},
) {
  const nextSession = createCampaignSession(campaignId, campaignSession?.unlimited ?? false, scenarioId);
  if (!nextSession) {
    return { valid: false, reason: `Unknown campaign ${campaignId}` };
  }
  campaignSession = nextSession;
  loadCampaignScenario("Campaign loaded for smoke check.");
  const activeScenario = getActiveCampaignScenarioDefinition();
  if (!activeScenario) {
    return { valid: false, reason: "No active campaign scenario after load." };
  }

  const preflight = validateCurrentCampaignScenario();
  const seededPlacements = options.spawnPlayerSeed === false
    ? []
    : buildSuggestedCampaignPlayerPlacements(activeScenario);
  for (const placement of seededPlacements) {
    spawnHarnessUnit(placement.unitId, placement.team, placement.position, {
      role: "placed",
      countsTowardVictory: true,
    });
  }

  const before = buildGameStatePayload();
  if (seededPlacements.length > 0) {
    startBattle(true);
  }
  const advanceMs = options.advanceMs ?? activeScenario.smokeAdvanceMs ?? 3000;
  if (advanceMs > 0) {
    advanceSimulationTime(advanceMs);
  }
  const after = buildGameStatePayload();
  const aliveA = after.units.filter((unit) => unit.team === 0 && unit.alive && unit.linkedParentId === null).length;
  const aliveB = after.units.filter((unit) => unit.team === 1 && unit.alive && unit.linkedParentId === null).length;
  const lakeOverlapA = countAliveUnitsInHazards(0);
  const lakeOverlapB = countAliveUnitsInHazards(1);

  return {
    valid: preflight.valid && lakeOverlapA === 0 && lakeOverlapB === 0,
    preflight,
    seededPlacements,
    before: {
      mode: before.mode,
      livingA: before.units.filter((unit) => unit.team === 0 && unit.alive && unit.linkedParentId === null).length,
      livingB: before.units.filter((unit) => unit.team === 1 && unit.alive && unit.linkedParentId === null).length,
    },
    after: {
      mode: after.mode,
      livingA: aliveA,
      livingB: aliveB,
      hazardOverlapA: lakeOverlapA,
      hazardOverlapB: lakeOverlapB,
    },
  };
}

function runCampaignScenarioDeterministicCheck(campaignId: CampaignId, scenarioId?: string) {
  return runCampaignSmokeCheck(campaignId, scenarioId, { spawnPlayerSeed: true });
}

function runCampaignProgressionCheck(campaignId: CampaignId) {
  const campaign = listCampaignDefinitions().find((entry) => entry.id === campaignId);
  if (!campaign) {
    return { valid: false, reason: `Unknown campaign ${campaignId}` };
  }

  const initialSession = createCampaignSession(campaignId, false);
  if (!initialSession) {
    return { valid: false, reason: `Failed to create campaign session for ${campaignId}` };
  }

  const progression: Array<{ campaignId: string; scenarioId: string; scenarioIndex: number }> = [];
  let session = initialSession;
  progression.push({
    campaignId: session.campaignId,
    scenarioId: session.scenarioId,
    scenarioIndex: session.scenarioIndex,
  });

  for (let i = 0; i < campaign.scenarios.length; i++) {
    const next = advanceCampaignSession(session);
    progression.push({
      campaignId: next.campaignId,
      scenarioId: next.scenarioId,
      scenarioIndex: next.scenarioIndex,
    });
    session = next;
  }

  const replaySession = createCampaignSession(campaignId, false, campaign.scenarios[Math.min(1, campaign.scenarios.length - 1)].id);
  const replayStable = Boolean(replaySession && replaySession.scenarioId === campaign.scenarios[Math.min(1, campaign.scenarios.length - 1)].id);
  const firstAdvance = progression[1];
  const finalAdvance = progression[progression.length - 1];

  return {
    valid: initialSession.scenarioIndex === 0
      && firstAdvance?.campaignId === campaignId
      && firstAdvance?.scenarioIndex === 1
      && replayStable
      && Boolean(finalAdvance),
    initial: progression[0],
    firstAdvance,
    finalAdvance,
    replayStable,
    progression,
  };
}

function spawnHarnessUnit(
  unitId: string,
  team: number,
  position: { x: number; y?: number; z: number },
  options: SpawnUnitOptions = {},
): RuntimeUnit | null {
  dismissTitleIntro();
  if (stateMachine.currentState !== GameState.Placement) return null;
  const unit = spawnRuntimeUnit(unitId, team, new Vector3(position.x, position.y ?? 0, position.z), options);
  // A sandbox unit spawned here is paid for like one placed by hand, so the counter shows what the side on the field cost; a campaign scenario's own units are not bought.
  if (unit && !inLevel()) budgetSystem.trySpend(team, unit.definition.cost);
  updateBudgetDisplay();
  return unit;
}

function advanceSimulationTime(ms: number): void {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    worldTimeSeconds += 1 / 60;
    camCtrl.advanceTransition(1 / 60);
    tick(1 / 60, worldTimeSeconds);
  }
  // The loop capture sets __setupScale: its replays render each step at a fraction of the size (the same engine path, a quarter of the
  // swiftshader cost); renderWhenReady restores the full size before the shot
  const setup = (window as any).__setupScale as number | undefined;
  if (setup && engine.getHardwareScalingLevel() !== setup) engine.setHardwareScalingLevel(setup);
  // Headless there is no one to show it to: a frame here was 40% of a headless battle's time (drawing between steps leaves the battle as it is)
  if (!headless) { syncPolish(); scene.render(); }
}

function findScenarioRootRuntime(unitId: string): RuntimeUnit | null {
  return placedUnits.find((unit) => unit.definition.id === unitId && !unit.linkedParent) ?? null;
}

function applyScenarioAction(action: ScenarioAction): void {
  if (action.kind === "damage-linked-role") {
    const parentUnitId = action.parentUnitId;
    const role = action.role;
    if (!parentUnitId || !role) {
      showStatus("Scenario action is missing parentUnitId or role.");
      return;
    }
    const root = findScenarioRootRuntime(parentUnitId);
    if (!root) {
      showStatus(`Scenario action missing root ${parentUnitId}.`);
      return;
    }
    const child = root.linkedChildren.find((candidate) => candidate.linkedRoleLabel === role);
    if (!child) {
      showStatus(`Scenario action missing role ${parentUnitId}:${role}.`);
      return;
    }
    child.applyDamage(action.damage, Vector3.Zero());
    return;
  }
  if (action.kind === "damage-root-unit") {
    const root = findScenarioRootRuntime(action.unitId ?? "");
    if (!root) {
      showStatus(`Scenario action missing root ${action.unitId}.`);
      return;
    }
    const impulse = action.impulse
      ? new Vector3(action.impulse.x, action.impulse.y ?? 0, action.impulse.z)
      : Vector3.Zero();
    root.applyDamage(action.damage, impulse);
    return;
  }
  if (action.kind === "sprawl-root-unit") {
    const root = findScenarioRootRuntime(action.unitId ?? "");
    if (!root) {
      showStatus(`Scenario action missing root ${action.unitId}.`);
      return;
    }
    const i = action.impulse ?? { x: 0, z: 0 };
    const along = new Vector3(i.x, 0, i.z);
    const speed = along.length();
    if (action.damage > 0) root.applyDamage(action.damage, Vector3.Zero());
    if (speed > 1e-6) root.applyBlastLaunch(along.scale(1 / speed), speed, i.y ?? 0);
  }
}

function applyScenarioActions(scenario: ScenarioSpec): void {
  for (const action of scenario.actions ?? []) {
    applyScenarioAction(action);
  }
}

function hydrateScenario(scenario: ScenarioSpec, options: { preserveGallerySession?: boolean } = {}): void {
  endChallenge();
  resetBattle(options);
  clearPendingCampaignResolution();
  campaignSession = null;
  clearLockedCampaignUnits();
  selectedCampaignId = null;
  selectedCampaignScenarioId = null;
  loadMapById(scenario.mapId ?? DEFAULT_BATTLE_MAP_ID);
  activeScenario = scenario;
  for (const unit of scenario.units) {
    spawnHarnessUnit(unit.unitId, unit.team, unit.position);
  }
  applyScenarioActions(scenario);
}

function runScenarioSpec(
  scenario: ScenarioSpec,
  options: {
    autoStart?: boolean;
    advanceMs?: number;
    preserveGallerySession?: boolean;
  } = {},
): ScenarioSpec {
  dismissTitleIntro();
  hydrateScenario(scenario, { preserveGallerySession: options.preserveGallerySession });
  // every run reads its own ability log (an "ability-logged" assertion counted an earlier run's entries too)
  simulation.abilityLog.length = 0;
  // Part hits (physics/hits.ts): on for a scenario that asks for them (resetBattle put them back to ?physics); it reads fresh logs
  if (scenario.physics === "hits") {
    partHits.enabled = true;
    simulation.hitLog.length = 0;
  }
  const autoStart = options.autoStart ?? scenario.autoStart ?? false;
  const advanceMs = options.advanceMs ?? scenario.advanceMs ?? 0;

  if (autoStart) startBattle(true);
  if (advanceMs > 0) {
    advanceSimulationTime(advanceMs);
  }
  return scenario;
}

function runScenario(name: string): ScenarioSpec | null {
  const scenario = getScenario(name);
  if (!scenario) {
    showStatus(`Unknown scenario: ${name}`);
    return null;
  }
  return runScenarioSpec(scenario);
}

type GameTextState = ReturnType<typeof buildGameStatePayload>;
type GameTextUnitState = GameTextState["units"][number];

interface ScenarioAssertionResult {
  kind: string;
  value: string;
  passed: boolean;
  skipped?: boolean;
  details: string;
}

interface ScenarioCheckResult {
  scenario: string;
  passed: boolean;
  failures: string[];
  results: ScenarioAssertionResult[];
  state: GameTextState;
}

interface GalleryCaptureManifestEntry {
  scenario: string;
  presetId: string;
  capturePhase: ScenarioCapturePhase;
  artifactDirectory: string;
  artifactBaseName: string;
  expectedScreenshotPath: string;
  expectedManifestPath: string;
  hideUiDuringCapture: boolean;
  settledFrames: number;
  captureAdvanceMs: number;
  reviewModes: string[];
  reviewOrder: string[];
  status: "passed" | "failed";
}

interface GalleryValidationResult extends ScenarioCheckResult {
  capture: GalleryCaptureManifestEntry & {
    camera: CameraViewState;
  };
}

interface NumericExpectation {
  operator: "=" | ">=" | "<=";
  expected: number;
}

interface BattleRecap {
  outcome: {
    label: string;
    winner: number | null;
    isDraw: boolean;
    durationSeconds: number;
  };
  survivors: {
    teamA: number;
    teamB: number;
    source: "BattleResult.teamLivingFields";
  };
  /** The units each side set down, and how many of them have anyone left standing */
  sides: [{ sent: number; left: number }, { sent: number; left: number }];
  /** Whoever took the most health off the enemy, and how many of their units fell to him (combat/tally.ts) */
  best: null | { unitId: string; displayName: string; team: number; harm: number; felled: number };
  timedOut: boolean;
  mostImpactedTarget: null | {
    unitId: string;
    displayName: string;
    runtimeId: number;
    team: 0 | 1;
    alive: boolean;
    linkedParentId: number | null;
    rootRuntimeId: number;
    rootUnitId: string;
    path: ImpactPath;
    tier: ImpactTier;
    eventCount: number;
  };
  summaryLines: string[];
}

const impactPaths = new Set<ImpactPath>(IMPACT_PATHS);

const galleryManifest = new Map<string, GalleryCaptureManifestEntry>();

function buildGameStatePayload() {
  const activeCampaign = getActiveCampaignDefinition();
  const activeCampaignScenario = getActiveCampaignScenarioDefinition();
  const impactDebug = impactPresentation.getDebugSnapshot();
  return {
    coordinateSystem: "x:right, z:forward, y:up, origin:center line",
    mode: GameState[stateMachine.currentState],
    scenario: activeScenario?.name ?? null,
    campaign: campaignSession ? {
      campaignId: campaignSession.campaignId,
      scenarioId: campaignSession.scenarioId,
      scenarioIndex: campaignSession.scenarioIndex,
      campaignIndex: campaignSession.campaignIndex,
      scenarioCount: activeCampaign?.scenarios.length ?? 0,
      scenarioName: activeCampaignScenario?.displayName ?? null,
      unlimited: campaignSession.unlimited,
      mapId: activeMapInstance.id,
    } : null,
    ...(challenge ? { challenge: { name: challenge.it.name, coins: challenge.it.coins, army: challenge.it.army, side: challenge.mine, own: challenge.made !== null, words: challenge.words } } : {}),
    activeFaction: FACTION_NAMES[activeFaction],
    campaignProgress: {
      clearedCount: clearedScenarioCount(),
      last: loadCampaignProgress().last,
    },
    selectedUnitId,
    budgets: {
      teamA: budgetSystem.getRemaining(0),
      teamB: budgetSystem.getRemaining(1),
    },
    resultOverlay: {
      visible: resultOverlayEl.classList.contains("visible"),
      title: resultTitleEl.textContent ?? "",
      detail: resultDetailEl.textContent ?? "",
      detailWhiteSpace: getComputedStyle(resultDetailEl).whiteSpace,
      primaryLabel: btnResultPrimaryEl?.textContent ?? "",
      secondaryLabel: btnResultSecondaryEl?.textContent ?? "",
      pendingCampaignResultAction,
    },
    map: {
      id: activeMapInstance.id,
      displayName: activeMapInstance.displayName,
      zones: activeMapInstance.zones.length,
      hazards: activeMapInstance.hazards.length,
      obstacles: activeMapInstance.obstacles.length,
    },
    units: placedUnits.map((unit) => {
      const unitImpactDebug = impactPresentation.getUnitDebug(unit);
      const attackEmitter = unit.getAttackEmitter();
      const impactEmitter = unit.getImpactEmitter();
      const attackOrigin = unit.getAttackOrigin(false);
      const smokeOrigin = unit.getSmokeOrigin(false);
      const impactOrigin = unit.getImpactOrigin(false);
      return {
        runtimeId: unit.runtimeId,
        id: unit.definition.id,
        name: unit.definition.displayName,
        team: unit.team,
        role: unit.spawnRole,
        compositeRole: unit.linkedRoleLabel,
        linkedParentRole: unit.linkedParentRoleLabel,
        anchored: unit.isAnchoredActor,
        targetable: unit.isTargetable,
        combatEmitter: unit.isCombatEmitter,
        impactOrigin: unit.isImpactOrigin,
        damageRouting: unit.damageRouting,
        victoryRouting: unit.victoryRouting,
        moveMode: unit.moveMode,
        cleanupPolicy: unit.cleanupPolicy,
        detachOnParentDeath: unit.detachOnParentDeath,
        actionPreset: unit.actionPreset,
        contributionChannels: unit.contributionChannels,
        physicsState: unit.physicsState,
        battleFeelState: unit.battleFeelState,
        balanceState: unit.balanceState,
        contactRole: unit.contactRole,
        attackCapability: unit.hasCapability("attack") ? "enabled" : "disabled",
        moveCapability: unit.hasCapability("move") ? "enabled" : "disabled",
        disabledByRole: [
          ...unit.getMissingContributionRoles("attack"),
          ...unit.getMissingContributionRoles("move"),
        ],
        physicsDisabled: unit.getPhysicsDisabledChannels(),
        attackEmitterRole: attackEmitter === unit ? "parent" : (attackEmitter.linkedRoleLabel ?? attackEmitter.definition.displayName),
        attackEmitterId: attackEmitter.runtimeId,
        attackOriginSource: attackOrigin.source,
        attackOriginSocket: attackOrigin.socket ?? null,
        impactEmitterRole: impactEmitter === unit ? "parent" : (impactEmitter.linkedRoleLabel ?? impactEmitter.definition.displayName),
        impactEmitterId: impactEmitter.runtimeId,
        impactOriginSource: impactOrigin.source,
        impactOriginSocket: impactOrigin.socket ?? null,
        smokeOriginSource: smokeOrigin.source,
        smokeOriginSocket: smokeOrigin.socket ?? null,
        decorativeStandinsSuppressed: unit.decorativeStandinsSuppressed,
        countsTowardVictory: unit.countsTowardVictory,
        linkedParentId: unit.linkedParent?.runtimeId ?? null,
        linkedRelation: unit.linkedRelation,
        linkedEntities: unit.linkedEntities,
        alive: !unit.isDead,
        hp: Math.round(unit.currentHealth),
        maxHp: Math.round(unit.maxHealth),
        healthBarVisible: Boolean(unit.healthBarMesh?.isVisible && unit.healthBarBg?.isVisible),
        healthBarFillRatio: Number((unit.healthBarMesh?.scaling.x ?? 0).toFixed(2)),
        staggered: unit.isStaggered,
        crowdPressure: Number(unit.crowdPressure.toFixed(2)),
        balancePressure: Number(unit.balancePressure.toFixed(2)),
        pressureLoad: Number(unit.pressureLoad.toFixed(2)),
        pressureLoaded: unit.isPressureLoaded,
        pressureTransferred: Number(unit.pressureTransferred.toFixed(2)),
        attackInterrupted: unit.attackInterrupted,
        attackInterruptedCount: unit.attackInterruptedCount,
        downedBlockActive: unit.downedBlockActive,
        downedSecondsRemaining: Number(unit.downedSecondsRemaining.toFixed(2)),
        lastContactRole: unit.lastContactRole,
        toppleDirection: unit.toppleDirectionTag,
        toppleForwardness: Number(unit.toppleForwardness.toFixed(2)),
        crowdPhysicsProfileId: unit.crowdPhysicsProfileId,
        horizontalSpeed: Number(unit.horizontalSpeed.toFixed(2)),
        airborne: unit.isAirborne,
        collisionPushTotal: Number(unit.collisionPushTotal.toFixed(2)),
        collisionPushPeak: Number(unit.collisionPushPeak.toFixed(2)),
        collisionContacts: unit.collisionContactCount,
        lastImpactTier: unitImpactDebug?.lastImpactTier ?? "none",
        peakImpactTier: unitImpactDebug?.peakImpactTier ?? "none",
        impactEventCount: unitImpactDebug?.impactEventCount ?? 0,
        lastImpactPath: unitImpactDebug?.lastImpactPath ?? null,
        impactPeakByPath: unitImpactDebug?.peakByPath ?? {},
        impactCountsByPath: unitImpactDebug?.countsByPath ?? {},
        y: Number(unit.position.y.toFixed(2)),
        x: Number(unit.position.x.toFixed(2)),
        z: Number(unit.position.z.toFixed(2)),
      };
    }),
    projectiles: projectileSystem.activeCount,
    impactDebug,
    battleRecap: lastBattleRecap,
  };
}

function buildGalleryManifestEntry(
  scenario: ScenarioSpec,
  gallery: ScenarioGallerySpec,
  passed: boolean,
): GalleryCaptureManifestEntry {
  const artifactDirectory = "output/gallery-validation";
  const artifactBaseName = gallery.artifactBaseName ?? scenario.name;
  return {
    scenario: scenario.name,
    presetId: gallery.presetId,
    capturePhase: gallery.capturePhase,
    artifactDirectory,
    artifactBaseName,
    expectedScreenshotPath: `${artifactDirectory}/${artifactBaseName}.png`,
    expectedManifestPath: `${artifactDirectory}/gallery-manifest.json`,
    hideUiDuringCapture: gallery.hideUiDuringCapture ?? true,
    settledFrames: gallery.settleFrames ?? 2,
    captureAdvanceMs: gallery.captureAdvanceMs ?? 0,
    reviewModes: gallery.reviewModes ?? ["default"],
    reviewOrder: gallery.reviewOrder ?? ["default"],
    status: passed ? "passed" : "failed",
  };
}

function parseUnitClauses(value: string): Array<{ unitId: string; clause: string }> {
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
  const clauses: Array<{ unitId: string; clause: string }> = [];
  let currentUnitId: string | null = null;
  for (const part of parts) {
    const colonIndex = part.indexOf(":");
    if (colonIndex >= 0) {
      currentUnitId = part.slice(0, colonIndex).trim();
      clauses.push({ unitId: currentUnitId, clause: part.slice(colonIndex + 1).trim() });
    } else if (currentUnitId) {
      clauses.push({ unitId: currentUnitId, clause: part });
    }
  }
  return clauses;
}

function getScenarioRootUnits(state: GameTextState, unitId: string): GameTextUnitState[] {
  return state.units.filter((unit) => unit.id === unitId && unit.linkedParentId === null);
}

function getScenarioRoot(state: GameTextState, unitId: string): GameTextUnitState | null {
  return getScenarioRootUnits(state, unitId)[0] ?? null;
}

function getLinkedChildrenForRoot(state: GameTextState, root: GameTextUnitState): GameTextUnitState[] {
  return state.units.filter((unit) => unit.linkedParentId === root.runtimeId);
}

function getLinkedRoleForRoot(
  state: GameTextState,
  root: GameTextUnitState,
  role: string,
): GameTextUnitState | null {
  return getLinkedChildrenForRoot(state, root).find((unit) => unit.compositeRole === role) ?? null;
}

function evaluateReplayRestoreClauses(state: GameTextState, value: string): string[] {
  const clauses = parseUnitClauses(value);
  const failures: string[] = [];
  for (const { unitId, clause } of clauses) {
    const root = getScenarioRoot(state, unitId);
    if (!root) {
      failures.push(`Missing root unit ${unitId}`);
      continue;
    }
    const pairs = clause.split("+").map((entry) => entry.trim()).filter(Boolean);
    for (const pair of pairs) {
      const roleMatch = pair.match(/^([^=]+)=(alive|dead)$/);
      if (roleMatch) {
        const role = roleMatch[1].trim();
        const expectedAlive = roleMatch[2] === "alive";
        const linkedRole = getLinkedRoleForRoot(state, root, role);
        if (!linkedRole) {
          failures.push(`Missing role ${role} on ${unitId}`);
          continue;
        }
        if (linkedRole.alive !== expectedAlive) {
          failures.push(`${unitId}:${role} expected ${expectedAlive ? "alive" : "dead"} after replay, got ${linkedRole.alive ? "alive" : "dead"}`);
        }
        continue;
      }

      const capabilityMatch = pair.match(/^(attack|move)=(enabled|disabled)$/);
      if (capabilityMatch) {
        const capability = capabilityMatch[1];
        const expected = capabilityMatch[2];
        const actual = capability === "attack" ? root.attackCapability : root.moveCapability;
        if (actual !== expected) {
          failures.push(`${unitId}:${capability} expected ${expected} after replay, got ${actual}`);
        }
        continue;
      }

      failures.push(`Unsupported replay-restore clause: ${unitId}:${pair}`);
    }
  }
  return failures;
}

function parseNumericExpectation(clause: string): NumericExpectation | null {
  const match = clause.match(/(>=|<=|=)(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  return {
    operator: match[1] as NumericExpectation["operator"],
    expected: Number(match[2]),
  };
}

function compareNumeric(actual: number, expectation: NumericExpectation): boolean {
  switch (expectation.operator) {
    case "=":
      return actual === expectation.expected;
    case ">=":
      return actual >= expectation.expected;
    case "<=":
      return actual <= expectation.expected;
  }
}

function getInitialUnitSpec(scenario: ScenarioSpec, unitId: string): { x: number; y?: number; z: number } | null {
  return scenario.units.find((unit) => unit.unitId === unitId)?.position ?? null;
}

function evaluateSpawnedChildCountClauses(state: GameTextState, value: string): string[] {
  const clauses = parseUnitClauses(value);
  const failures: string[] = [];
  for (const { unitId, clause } of clauses) {
    const expectation = parseNumericExpectation(clause);
    const relation = clause.replace(/(>=|<=|=)-?\d+(?:\.\d+)?$/, "").trim();
    if (!expectation || relation !== "spawned-child") {
      failures.push(`Unsupported spawned-child clause: ${unitId}:${clause}`);
      continue;
    }
    const root = getScenarioRoot(state, unitId);
    if (!root) {
      failures.push(`Missing root unit ${unitId}`);
      continue;
    }
    const actual = getLinkedChildrenForRoot(state, root)
      .filter((child) => child.linkedRelation === "spawned-child" && child.alive)
      .length;
    if (!compareNumeric(actual, expectation)) {
      failures.push(`${unitId}:${relation} expected ${expectation.operator}${expectation.expected}, got ${actual}`);
    }
  }
  return failures;
}

function evaluateCrowdMetricClauses(state: GameTextState, value: string): string[] {
  const clauses = parseUnitClauses(value);
  const failures: string[] = [];
  for (const { unitId, clause } of clauses) {
    const root = getScenarioRoot(state, unitId);
    if (!root) {
      failures.push(`Missing root unit ${unitId}`);
      continue;
    }

    const checks = clause.split("+").map((entry) => entry.trim()).filter(Boolean);
    for (const check of checks) {
      const match = check.match(/^([A-Za-z]+)(>=|<=|=)(-?\d+(?:\.\d+)?)$/);
      if (!match) {
        failures.push(`Unsupported crowd-metric clause: ${unitId}:${check}`);
        continue;
      }

      const metric = match[1];
      const expectation: NumericExpectation = {
        operator: match[2] as NumericExpectation["operator"],
        expected: Number(match[3]),
      };

      let actual: number | null = null;
      switch (metric) {
        case "collisionContactCount":
        case "collisionContacts":
          actual = root.collisionContacts;
          break;
        case "collisionPushPeak":
          actual = root.collisionPushPeak;
          break;
        case "collisionPushTotal":
          actual = root.collisionPushTotal;
          break;
        case "crowdPressure":
          actual = Number((root as { crowdPressure?: number }).crowdPressure ?? 0);
          break;
        case "balancePressure":
          actual = Number((root as { balancePressure?: number }).balancePressure ?? 0);
          break;
        case "pressureLoad":
          actual = Number((root as { pressureLoad?: number }).pressureLoad ?? 0);
          break;
        case "toppleForwardness":
          actual = Number((root as { toppleForwardness?: number }).toppleForwardness ?? 0);
          break;
        case "y":
          actual = Number((root as { y?: number }).y ?? 0);
          break;
        case "horizontalSpeed":
          actual = root.horizontalSpeed;
          break;
        default:
          failures.push(`Unsupported crowd metric ${metric} on ${unitId}`);
          break;
      }

      if (actual === null) continue;
      if (!compareNumeric(actual, expectation)) {
        failures.push(`${unitId}:${metric} expected ${expectation.operator}${expectation.expected}, got ${actual}`);
      }
    }
  }
  return failures;
}

function getEmitterRoleSet(state: GameTextState, root: GameTextUnitState): Set<string> {
  const roles = new Set<string>();
  if (root.combatEmitter) roles.add("parent");
  for (const child of getLinkedChildrenForRoot(state, root)) {
    if (child.combatEmitter && child.compositeRole) roles.add(child.compositeRole);
  }
  if (roles.size === 0) roles.add(root.attackEmitterRole);
  return roles;
}

function getImpactRoleSet(state: GameTextState, root: GameTextUnitState): Set<string> {
  const roles = new Set<string>();
  if (root.impactOrigin) roles.add("parent");
  for (const child of getLinkedChildrenForRoot(state, root)) {
    if (child.impactOrigin && child.compositeRole) roles.add(child.compositeRole);
  }
  if (roles.size === 0) roles.add(root.impactEmitterRole);
  return roles;
}

function isImpactTier(value: string): value is ImpactTier {
  return Object.prototype.hasOwnProperty.call(IMPACT_TIER_RANK, value);
}

function isImpactPath(value: string): value is ImpactPath {
  return impactPaths.has(value as ImpactPath);
}

function compareImpactTier(actual: ImpactTier, operator: ">=" | "<=", expected: ImpactTier): boolean {
  return operator === ">="
    ? IMPACT_TIER_RANK[actual] >= IMPACT_TIER_RANK[expected]
    : IMPACT_TIER_RANK[actual] <= IMPACT_TIER_RANK[expected];
}

function getUnitImpactTier(root: GameTextUnitState, path: string): ImpactTier {
  if (path === "any") return ((root as { peakImpactTier?: ImpactTier }).peakImpactTier ?? "none");
  const byPath = (root as { impactPeakByPath?: Partial<Record<ImpactPath, ImpactTier>> }).impactPeakByPath ?? {};
  return byPath[path as ImpactPath] ?? "none";
}

function getGlobalImpactTier(state: GameTextState, path: string): ImpactTier {
  if (path === "any") return state.impactDebug.peakTier;
  let peak: ImpactTier = "none";
  for (const unit of state.impactDebug.units) {
    const tier = unit.peakByPath[path as ImpactPath] ?? "none";
    if (IMPACT_TIER_RANK[tier] > IMPACT_TIER_RANK[peak]) peak = tier;
  }
  return peak;
}

function evaluateImpactTierAssertion(
  state: GameTextState,
  value: string,
  operator: ">=" | "<=",
): string[] {
  const match = value.match(/^([^:]+):([^<>=]+)(>=|<=)([A-Za-z]+)$/);
  if (!match || match[3] !== operator) return [`Unsupported impact-tier clause: ${value}`];
  const scope = match[1].trim();
  const path = match[2].trim();
  const expected = match[4].trim();
  if (!isImpactTier(expected)) return [`Unsupported impact tier: ${expected}`];
  if (path !== "any" && !isImpactPath(path)) return [`Unsupported impact path: ${path}`];
  const actual = scope === "global"
    ? getGlobalImpactTier(state, path)
    : (() => {
      const root = getScenarioRoot(state, scope);
      return root ? getUnitImpactTier(root, path) : null;
    })();
  if (actual === null) return [`Missing impact context for ${scope}`];
  return compareImpactTier(actual, operator, expected)
    ? []
    : [`${scope}:${path} expected impact tier ${operator} ${expected}, got ${actual}`];
}

function evaluateImpactCountAssertion(state: GameTextState, value: string): string[] {
  const match = value.match(/^([^:]+):([^<>=]+)>=(\d+)$/);
  if (!match) return [`Unsupported impact-count clause: ${value}`];
  const scope = match[1].trim();
  const tier = match[2].trim();
  const expected = Number(match[3]);
  let actual = 0;
  if (scope === "global") {
    if (tier === "any") actual = state.impactDebug.eventCount;
    else if (isImpactTier(tier)) actual = state.impactDebug.countsByTier[tier] ?? 0;
    else return [`Unsupported impact tier: ${tier}`];
  } else {
    const root = getScenarioRoot(state, scope);
    if (!root) return [`Missing impact count context for ${scope}`];
    actual = Number((root as { impactEventCount?: number }).impactEventCount ?? 0);
    if (tier !== "any") {
      const peakTier = (root as { peakImpactTier?: ImpactTier }).peakImpactTier ?? "none";
      actual = isImpactTier(tier) && IMPACT_TIER_RANK[peakTier] >= IMPACT_TIER_RANK[tier] ? actual : 0;
    }
  }
  return actual >= expected ? [] : [`${scope}:${tier} expected impact count >= ${expected}, got ${actual}`];
}

function evaluateImpactPathCountAssertion(state: GameTextState, value: string): string[] {
  const match = value.match(/^([^:]+):([^<>=]+)>=(\d+)$/);
  if (!match) return [`Unsupported impact-path-count clause: ${value}`];
  const pathText = match[1].trim();
  const tier = match[2].trim();
  const expected = Number(match[3]);
  if (!isImpactPath(pathText)) return [`Unsupported impact path: ${pathText}`];
  const path = pathText as ImpactPath;
  if (tier !== "any" && !isImpactTier(tier)) return [`Unsupported impact tier: ${tier}`];
  let actual = 0;
  for (const unit of state.impactDebug.units) {
    const count = unit.countsByPath[path] ?? 0;
    if (tier === "any") {
      actual += count;
      continue;
    }
    const peak = unit.peakByPath[path] ?? "none";
    if (IMPACT_TIER_RANK[peak] >= IMPACT_TIER_RANK[tier]) actual += count;
  }
  return actual >= expected ? [] : [`${path}:${tier} expected impact path count >= ${expected}, got ${actual}`];
}

function evaluateBattleRecapPresentAssertion(state: GameTextState, value: string): string[] {
  const expected = value.trim();
  if (expected !== "true" && expected !== "false") return [`Unsupported battle-recap-present value: ${value}`];
  const actual = state.battleRecap !== null;
  const expectedBool = expected === "true";
  return actual === expectedBool ? [] : [`Expected battleRecap present=${expectedBool}, got ${actual}`];
}

function evaluateBattleRecapSurvivorsAssertion(state: GameTextState, value: string): string[] {
  const match = value.match(/^teamA=(\d+),teamB=(\d+)$/);
  if (!match) return [`Unsupported battle-recap-survivors clause: ${value}`];
  if (!state.battleRecap) return ["Missing battleRecap for survivor assertion"];
  const expectedA = Number(match[1]);
  const expectedB = Number(match[2]);
  const actual = state.battleRecap.survivors;
  const failures: string[] = [];
  if (actual.teamA !== expectedA) failures.push(`teamA expected ${expectedA}, got ${actual.teamA}`);
  if (actual.teamB !== expectedB) failures.push(`teamB expected ${expectedB}, got ${actual.teamB}`);
  return failures;
}

function evaluateBattleRecapTargetPathAssertion(state: GameTextState, value: string): string[] {
  const match = value.match(/^([^:]+):([^<>=]+)>=(\w+)$/);
  if (!match) return [`Unsupported battle-recap-target-path clause: ${value}`];
  if (!state.battleRecap) return ["Missing battleRecap for target-path assertion"];
  const scope = match[1].trim();
  const path = match[2].trim();
  const tier = match[3].trim();
  if (!isImpactPath(path)) return [`Unsupported impact path: ${path}`];
  if (!isImpactTier(tier)) return [`Unsupported impact tier: ${tier}`];
  const target = state.battleRecap.mostImpactedTarget;
  if (!target) return ["Expected recap target, got null"];
  const scopeMatches = scope === "global" || target.unitId === scope || target.rootUnitId === scope;
  if (!scopeMatches) return [`Expected recap target scope ${scope}, got ${target.unitId} rooted at ${target.rootUnitId}`];
  if (target.path !== path) return [`Expected recap path ${path}, got ${target.path}`];
  return compareImpactTier(target.tier, ">=", tier)
    ? []
    : [`Expected recap tier >= ${tier}, got ${target.tier}`];
}

function evaluateResultButtonLabelsAssertion(state: GameTextState, value: string): string[] {
  const match = value.match(/^primary=(.+),secondary=(.+)$/);
  if (!match) return [`Unsupported result-button-labels clause: ${value}`];
  const expectedPrimary = match[1].trim();
  const expectedSecondary = match[2].trim();
  const failures: string[] = [];
  if (state.resultOverlay.primaryLabel !== expectedPrimary) {
    failures.push(`primary expected ${expectedPrimary}, got ${state.resultOverlay.primaryLabel}`);
  }
  if (state.resultOverlay.secondaryLabel !== expectedSecondary) {
    failures.push(`secondary expected ${expectedSecondary}, got ${state.resultOverlay.secondaryLabel}`);
  }
  return failures;
}

function evaluateResultDetailPreservesNewlinesAssertion(state: GameTextState, value: string): string[] {
  const expected = value.trim();
  if (expected !== "true" && expected !== "false") return [`Unsupported result-detail-preserves-newlines value: ${value}`];
  const preservingWhiteSpaceValues = new Set(["pre", "pre-line", "pre-wrap", "break-spaces"]);
  const actual = preservingWhiteSpaceValues.has(state.resultOverlay.detailWhiteSpace);
  const expectedBool = expected === "true";
  return actual === expectedBool
    ? []
    : [`Expected result detail newline preservation=${expectedBool}, got white-space: ${state.resultOverlay.detailWhiteSpace}`];
}

function evaluateScenarioAssertion(state: GameTextState, assertion: { kind: string; value: string }, scenario?: ScenarioSpec): ScenarioAssertionResult {
  const pass = (details: string): ScenarioAssertionResult => ({ kind: assertion.kind, value: assertion.value, passed: true, details });
  const fail = (details: string): ScenarioAssertionResult => ({ kind: assertion.kind, value: assertion.value, passed: false, details });
  const skip = (details: string): ScenarioAssertionResult => ({ kind: assertion.kind, value: assertion.value, passed: true, skipped: true, details });

  switch (assertion.kind) {
    case "comparison-focus":
      return skip("Informational comparison note.");
    case "mode-is":
      return state.mode === assertion.value
        ? pass(`Mode matched ${assertion.value}.`)
        : fail(`Expected mode ${assertion.value}, got ${state.mode}.`);
    case "units-present": {
      const ids = assertion.value.split(",").map((id) => id.trim()).filter(Boolean);
      const present = new Set(state.units.map((unit) => unit.id));
      const missing = ids.filter((id) => !present.has(id));
      return missing.length === 0
        ? pass(`Found all units: ${ids.join(", ")}.`)
        : fail(`Missing units: ${missing.join(", ")}.`);
    }
    case "linked-role-count":
    case "linked-relation-count": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const match = clause.match(/^([^=]+)=(\d+)$/);
        if (!match) return fail(`Unsupported relation-count clause: ${clause}`);
        const relation = match[1].trim();
        const expected = Number(match[2]);
        const actual = state.units.filter((unit) => unit.id === unitId && unit.linkedRelation === relation).length;
        if (actual !== expected) failures.push(`${unitId}:${relation} expected ${expected}, got ${actual}`);
      }
      return failures.length === 0 ? pass("Linked relation counts matched.") : fail(failures.join("; "));
    }
    case "linked-role-targetable": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const match = clause.match(/^([^=]+)=(true|false)$/);
        if (!match) return fail(`Unsupported targetable clause: ${clause}`);
        const role = match[1].trim();
        const expected = match[2] === "true";
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const linkedRole = getLinkedRoleForRoot(state, root, role);
        if (!linkedRole) {
          failures.push(`Missing role ${role} on ${unitId}`);
          continue;
        }
        if (linkedRole.targetable !== expected) {
          failures.push(`${unitId}:${role} expected targetable=${expected}, got ${linkedRole.targetable}`);
        }
      }
      return failures.length === 0 ? pass("Linked-role targetability matched.") : fail(failures.join("; "));
    }
    case "linked-role-state": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const match = clause.match(/^([^=]+)=(alive|dead)$/);
        if (!match) return fail(`Unsupported linked-role-state clause: ${clause}`);
        const role = match[1].trim();
        const expectedAlive = match[2] === "alive";
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const linkedRole = getLinkedRoleForRoot(state, root, role);
        if (!linkedRole) {
          failures.push(`Missing role ${role} on ${unitId}`);
          continue;
        }
        if (linkedRole.alive !== expectedAlive) {
          failures.push(`${unitId}:${role} expected ${expectedAlive ? "alive" : "dead"}, got ${linkedRole.alive ? "alive" : "dead"}`);
        }
      }
      return failures.length === 0 ? pass("Linked-role liveness matched.") : fail(failures.join("; "));
    }
    case "parent-capability": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const pairs = clause.split("+").map((entry) => entry.trim()).filter(Boolean);
        for (const pair of pairs) {
          const match = pair.match(/^(attack|move)=(enabled|disabled)$/);
          if (!match) return fail(`Unsupported parent-capability clause: ${pair}`);
          const capability = match[1];
          const expected = match[2];
          const actual = capability === "attack" ? root.attackCapability : root.moveCapability;
          if (actual !== expected) {
            failures.push(`${unitId}:${capability} expected ${expected}, got ${actual}`);
          }
        }
      }
      return failures.length === 0 ? pass("Parent capability matched.") : fail(failures.join("; "));
    }
    case "spawned-child-count": {
      const failures = evaluateSpawnedChildCountClauses(state, assertion.value);
      return failures.length === 0 ? pass("Spawned child counts matched.") : fail(failures.join("; "));
    }
    case "unit-hp-at-most": {
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(<=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported hp clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        if (root.hp > expected) {
          failures.push(`${unitId} expected hp <= ${expected}, got ${root.hp}`);
        }
      }
      return failures.length === 0 ? pass("Unit HP thresholds matched.") : fail(failures.join("; "));
    }
    case "health-bar-visible": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const match = clause.match(/^(true|false)$/);
        if (!match) return fail(`Unsupported health-bar-visible clause: ${clause}`);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing health-bar context for ${unitId}`);
          continue;
        }
        const expected = match[1] === "true";
        const actual = Boolean((root as { healthBarVisible?: boolean }).healthBarVisible);
        if (actual !== expected) failures.push(`${unitId} expected healthBarVisible=${expected}, got ${actual}`);
      }
      return failures.length === 0 ? pass("Health bar visibility matched.") : fail(failures.join("; "));
    }
    case "health-bar-ratio-at-least":
    case "health-bar-ratio-at-most": {
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      const operator = assertion.kind === "health-bar-ratio-at-least" ? ">=" : "<=";
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(>=|<=)(-?\d+(?:\.\d+)?)$/);
        if (!match || match[2] !== operator) return fail(`Unsupported health-bar-ratio clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing health-bar ratio context for ${unitId}`);
          continue;
        }
        const actual = Number((root as { healthBarFillRatio?: number }).healthBarFillRatio ?? 0);
        if (operator === ">=" ? actual < expected : actual > expected) {
          failures.push(`${unitId} expected health bar ratio ${operator} ${expected}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Health bar ratios matched.") : fail(failures.join("; "));
    }
    case "unit-height-at-most": {
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(<=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported height clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing height context for ${unitId}`);
          continue;
        }
        const actual = Number((root as { y?: number }).y ?? 0);
        if (actual > expected) {
          failures.push(`${unitId} expected height <= ${expected}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Unit heights matched.") : fail(failures.join("; "));
    }
    case "position-shift-at-least": {
      if (!scenario) return fail("No scenario context for position-shift assertion.");
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(>=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported movement clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        const initial = getInitialUnitSpec(scenario, unitId);
        if (!root || !initial) {
          failures.push(`Missing movement context for ${unitId}`);
          continue;
        }
        const dx = root.x - initial.x;
        const dz = root.z - initial.z;
        const actual = Math.sqrt(dx * dx + dz * dz);
        if (actual < expected) {
          failures.push(`${unitId} expected movement >= ${expected}, got ${actual.toFixed(2)}`);
        }
      }
      return failures.length === 0 ? pass("Position shift matched.") : fail(failures.join("; "));
    }
    case "position-shift-at-most": {
      if (!scenario) return fail("No scenario context for position-shift assertion.");
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(<=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported movement clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        const initial = getInitialUnitSpec(scenario, unitId);
        if (!root || !initial) {
          failures.push(`Missing movement context for ${unitId}`);
          continue;
        }
        const dx = root.x - initial.x;
        const dz = root.z - initial.z;
        const actual = Math.sqrt(dx * dx + dz * dz);
        if (actual > expected) {
          failures.push(`${unitId} expected movement <= ${expected}, got ${actual.toFixed(2)}`);
        }
      }
      return failures.length === 0 ? pass("Position shift upper bounds matched.") : fail(failures.join("; "));
    }
    case "unit-distance-at-least": {
      const clauses = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const clause of clauses) {
        const pairMatch = clause.match(/^([^<>=]+)<->([^<>=]+)(>=)(-?\d+(?:\.\d+)?)$/);
        if (!pairMatch) return fail(`Unsupported unit-distance clause: ${clause}`);
        const left = pairMatch[1].trim();
        const right = pairMatch[2].trim();
        const expected = Number(pairMatch[4]);
        const leftRoot = getScenarioRoot(state, left);
        const rightRoot = getScenarioRoot(state, right);
        if (!leftRoot || !rightRoot) {
          failures.push(`Missing unit-distance context for ${left}<->${right}`);
          continue;
        }
        const dx = rightRoot.x - leftRoot.x;
        const dz = rightRoot.z - leftRoot.z;
        const actual = Math.sqrt(dx * dx + dz * dz);
        if (actual < expected) {
          failures.push(`${left}<->${right} expected distance >= ${expected}, got ${actual.toFixed(2)}`);
        }
      }
      return failures.length === 0 ? pass("Unit distances matched.") : fail(failures.join("; "));
    }
    case "collision-push-at-least": {
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(>=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported collision-push clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing collision-push context for ${unitId}`);
          continue;
        }
        if (root.collisionPushPeak < expected) {
          failures.push(`${unitId} expected collision push >= ${expected}, got ${root.collisionPushPeak}`);
        }
      }
      return failures.length === 0 ? pass("Collision push matched.") : fail(failures.join("; "));
    }
    case "crowd-metric-at-least": {
      const failures = evaluateCrowdMetricClauses(state, assertion.value);
      return failures.length === 0 ? pass("Crowd metrics matched.") : fail(failures.join("; "));
    }
    case "physics-state": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing physics-state context for ${unitId}`);
          continue;
        }
        const expectedStates = new Set(clause.split("|").map((entry) => entry.trim()).filter(Boolean));
        if (expectedStates.size === 0) {
          failures.push(`No expected states provided for ${unitId}`);
          continue;
        }
        if (!expectedStates.has(root.physicsState)) {
          failures.push(`${unitId} expected physics state ${[...expectedStates].join("|")}, got ${root.physicsState}`);
        }
      }
      return failures.length === 0 ? pass("Physics states matched.") : fail(failures.join("; "));
    }
    case "balance-state": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing balance-state context for ${unitId}`);
          continue;
        }
        const expectedStates = new Set(clause.split("|").map((entry) => entry.trim()).filter(Boolean));
        const actual = (root as { balanceState?: string }).balanceState ?? "steady";
        if (!expectedStates.has(actual)) {
          failures.push(`${unitId} expected balance state ${[...expectedStates].join("|")}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Balance states matched.") : fail(failures.join("; "));
    }
    case "battle-feel-state": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing battle-feel-state context for ${unitId}`);
          continue;
        }
        const expectedStates = new Set(clause.split("|").map((entry) => entry.trim()).filter(Boolean));
        const actual = (root as { battleFeelState?: string }).battleFeelState ?? "steady";
        if (!expectedStates.has(actual)) {
          failures.push(`${unitId} expected battle-feel state ${[...expectedStates].join("|")}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Battle-feel states matched.") : fail(failures.join("; "));
    }
    case "pressure-transfer-at-least": {
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(>=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported pressure-transfer clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing pressure-transfer context for ${unitId}`);
          continue;
        }
        const actual = Number((root as { pressureTransferred?: number }).pressureTransferred ?? 0);
        if (actual < expected) {
          failures.push(`${unitId} expected pressure transfer >= ${expected}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Pressure transfer matched.") : fail(failures.join("; "));
    }
    case "attack-interrupted-at-least": {
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(>=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported attack-interrupted clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing attack interruption context for ${unitId}`);
          continue;
        }
        const actual = Number((root as { attackInterruptedCount?: number }).attackInterruptedCount ?? 0);
        if (actual < expected) {
          failures.push(`${unitId} expected attack interruptions >= ${expected}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Attack interruption counts matched.") : fail(failures.join("; "));
    }
    case "downed-block-active": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const match = clause.match(/^(true|false)$/);
        if (!match) return fail(`Unsupported downed-block-active clause: ${clause}`);
        const expected = match[1] === "true";
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing downed-block context for ${unitId}`);
          continue;
        }
        const actual = Boolean((root as { downedBlockActive?: boolean }).downedBlockActive);
        if (actual !== expected) {
          failures.push(`${unitId} expected downedBlockActive=${expected}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Downed block activity matched.") : fail(failures.join("; "));
    }
    case "downed-block-seconds-at-most": {
      const parts = assertion.value.split(",").map((part) => part.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const part of parts) {
        const match = part.match(/^([^<>=]+)(<=)(-?\d+(?:\.\d+)?)$/);
        if (!match) return fail(`Unsupported downed-block-seconds clause: ${part}`);
        const unitId = match[1].trim();
        const expected = Number(match[3]);
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing downed-block duration context for ${unitId}`);
          continue;
        }
        const actual = Number((root as { downedSecondsRemaining?: number }).downedSecondsRemaining ?? 0);
        if (actual > expected) {
          failures.push(`${unitId} expected downed seconds <= ${expected}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Downed block timing matched.") : fail(failures.join("; "));
    }
    case "impact-tier-at-least": {
      const failures = evaluateImpactTierAssertion(state, assertion.value, ">=");
      return failures.length === 0 ? pass("Impact tier lower bound matched.") : fail(failures.join("; "));
    }
    case "impact-tier-at-most": {
      const failures = evaluateImpactTierAssertion(state, assertion.value, "<=");
      return failures.length === 0 ? pass("Impact tier upper bound matched.") : fail(failures.join("; "));
    }
    case "impact-count-at-least": {
      const failures = evaluateImpactCountAssertion(state, assertion.value);
      return failures.length === 0 ? pass("Impact count matched.") : fail(failures.join("; "));
    }
    case "impact-path-count-at-least": {
      const failures = evaluateImpactPathCountAssertion(state, assertion.value);
      return failures.length === 0 ? pass("Impact path count matched.") : fail(failures.join("; "));
    }
    case "impact-malformed-path-guard": {
      const failures = evaluateImpactTierAssertion(state, assertion.value, "<=");
      const hasUnsupportedPathFailure = failures.some((failure) => failure.includes("Unsupported impact path"));
      return hasUnsupportedPathFailure
        ? pass(`Malformed path failed loudly: ${failures.join("; ")}`)
        : fail(`Malformed impact path did not fail loudly; result was: ${failures.join("; ") || "no failure"}`);
    }
    case "battle-recap-present": {
      const failures = evaluateBattleRecapPresentAssertion(state, assertion.value);
      return failures.length === 0 ? pass("Battle recap presence matched.") : fail(failures.join("; "));
    }
    case "battle-recap-survivors": {
      const failures = evaluateBattleRecapSurvivorsAssertion(state, assertion.value);
      return failures.length === 0 ? pass("Battle recap survivors matched.") : fail(failures.join("; "));
    }
    case "battle-recap-target-path": {
      const failures = evaluateBattleRecapTargetPathAssertion(state, assertion.value);
      return failures.length === 0 ? pass("Battle recap target path matched.") : fail(failures.join("; "));
    }
    case "result-detail-preserves-newlines": {
      const failures = evaluateResultDetailPreservesNewlinesAssertion(state, assertion.value);
      return failures.length === 0 ? pass("Result detail preserves newlines.") : fail(failures.join("; "));
    }
    case "result-button-labels": {
      const failures = evaluateResultButtonLabelsAssertion(state, assertion.value);
      return failures.length === 0 ? pass("Result button labels matched.") : fail(failures.join("; "));
    }
    case "ability-logged": {
      // "kind:unitId[:part]>=n", several joined by ","; counts simulation.abilityLog entries
      const failures: string[] = [];
      for (const clause of assertion.value.split(",").map((c) => c.trim()).filter(Boolean)) {
        const match = clause.match(/^([^:]+):([^:>]+)(?::([^>]+))?>=(\d+)$/);
        if (!match) {
          failures.push(`Unsupported ability-logged clause: ${clause}`);
          continue;
        }
        const [, kind, unitId, part, min] = match;
        const count = simulation.abilityLog.filter((e) => e.kind === kind && e.unit === unitId && (!part || e.part === part)).length;
        if (count < Number(min)) failures.push(`${kind} on ${unitId}${part ? ` (${part})` : ""}: ${count} < ${min}`);
      }
      return failures.length === 0 ? pass("Ability log matched.") : fail(failures.join("; "));
    }
    case "chain-topple-count-at-least": {
      const match = assertion.value.match(/^(.+?)(>=)(\d+)$/);
      if (!match) return fail(`Unsupported chain-topple-count clause: ${assertion.value}`);
      const unitIds = match[1].split("+").map((entry) => entry.trim()).filter(Boolean);
      const expected = Number(match[3]);
      const activeStates = new Set(["toppled", "downed", "recovering"]);
      let actual = 0;
      for (const unitId of unitIds) {
        const root = getScenarioRoot(state, unitId);
        if (!root) continue;
        const battleFeelState = (root as { battleFeelState?: string }).battleFeelState ?? "steady";
        if (activeStates.has(battleFeelState)) actual += 1;
      }
      return actual >= expected
        ? pass(`Chain topple count matched (${actual} >= ${expected}).`)
        : fail(`Expected chain topple count >= ${expected}, got ${actual}.`);
    }
    case "topple-direction": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing topple-direction context for ${unitId}`);
          continue;
        }
        const expectedDirections = new Set(clause.split("|").map((entry) => entry.trim()).filter(Boolean));
        const actual = (root as { toppleDirection?: string }).toppleDirection ?? "none";
        if (!expectedDirections.has(actual)) {
          failures.push(`${unitId} expected topple direction ${[...expectedDirections].join("|")}, got ${actual}`);
        }
      }
      return failures.length === 0 ? pass("Topple directions matched.") : fail(failures.join("; "));
    }
    case "replay-stability":
    case "replay-restore":
      return skip("Replay stability is evaluated in runScenarioCheck.");
    case "emitter-owner": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const expected = new Set(clause.split("+").map((entry) => entry.trim()).filter(Boolean));
        const actual = getEmitterRoleSet(state, root);
        const mismatch = expected.size !== actual.size || [...expected].some((role) => !actual.has(role));
        if (mismatch) failures.push(`${unitId} expected emitters ${[...expected].join("+")}, got ${[...actual].join("+")}`);
      }
      return failures.length === 0 ? pass("Emitter ownership matched.") : fail(failures.join("; "));
    }
    case "impact-owner": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const expected = new Set(clause.split("+").map((entry) => entry.trim()).filter(Boolean));
        const actual = getImpactRoleSet(state, root);
        const mismatch = expected.size !== actual.size || [...expected].some((role) => !actual.has(role));
        if (mismatch) failures.push(`${unitId} expected impact roles ${[...expected].join("+")}, got ${[...actual].join("+")}`);
      }
      return failures.length === 0 ? pass("Impact ownership matched.") : fail(failures.join("; "));
    }
    case "damage-owner": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const match = clause.match(/^([^=]+)=([a-z-]+)$/);
        if (!match) return fail(`Unsupported damage-owner clause: ${clause}`);
        const role = match[1].trim();
        const expectedRouting = match[2].trim();
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const target = role === "parent"
          ? root
          : getLinkedChildrenForRoot(state, root).find((child) => child.compositeRole === role);
        if (!target) {
          failures.push(`Missing role ${role} on ${unitId}`);
          continue;
        }
        if (target.damageRouting !== expectedRouting) {
          failures.push(`${unitId}:${role} expected ${expectedRouting}, got ${target.damageRouting}`);
        }
      }
      return failures.length === 0 ? pass("Damage routing matched.") : fail(failures.join("; "));
    }
    case "cleanup-policy": {
      // "a+b:clause" holds the clause for each of a and b (as no-duplicate-standins reads "a+b")
      const clauses = parseUnitClauses(assertion.value).flatMap(({ unitId, clause }) => unitId.split("+").map((id) => ({ unitId: id.trim(), clause })));
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const children = getLinkedChildrenForRoot(state, root);
        let targets: GameTextUnitState[] = [];
        if (clause.includes("all linked roles")) {
          targets = children;
        } else if (clause.includes("mount removes with parent")) {
          targets = children.filter((child) => child.linkedRelation === "mount");
        } else {
          const label = clause.split(" removes")[0].trim();
          targets = children.filter((child) => child.compositeRole === label);
        }
        if (targets.length === 0) {
          failures.push(`No cleanup targets matched for ${unitId}:${clause}`);
          continue;
        }
        const wrong = targets.filter((target) => target.cleanupPolicy !== "remove-with-parent");
        if (wrong.length > 0) {
          failures.push(`${unitId} cleanup mismatch on ${wrong.map((target) => target.compositeRole ?? target.role).join(", ")}`);
        }
      }
      return failures.length === 0 ? pass("Cleanup policy matched.") : fail(failures.join("; "));
    }
    case "victory-semantics": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const children = getLinkedChildrenForRoot(state, root);
        let targets: GameTextUnitState[] = [];
        if (clause.includes("crew should not count")) {
          targets = children.filter((child) => child.linkedRelation === "crew");
        } else {
          const role = clause.split(" should")[0].trim();
          targets = children.filter((child) => child.compositeRole === role);
        }
        if (targets.length === 0) {
          failures.push(`No victory targets matched for ${unitId}:${clause}`);
          continue;
        }
        const wrong = targets.filter((target) => target.countsTowardVictory || target.victoryRouting === "self");
        if (wrong.length > 0) {
          failures.push(`${unitId} victory mismatch on ${wrong.map((target) => target.compositeRole ?? target.role).join(", ")}`);
        }
      }
      return failures.length === 0 ? pass("Victory semantics matched.") : fail(failures.join("; "));
    }
    case "no-duplicate-standins": {
      const ids = assertion.value.split("+").map((id) => id.trim()).filter(Boolean);
      const failures: string[] = [];
      for (const unitId of ids) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        if (!root.decorativeStandinsSuppressed) {
          failures.push(`${unitId} still reports decorative stand-ins enabled.`);
        }
      }
      return failures.length === 0 ? pass("Decorative stand-ins suppressed.") : fail(failures.join("; "));
    }
    case "origin-source":
    case "origin-socket": {
      const clauses = parseUnitClauses(assertion.value);
      const failures: string[] = [];
      for (const { unitId, clause } of clauses) {
        const root = getScenarioRoot(state, unitId);
        if (!root) {
          failures.push(`Missing root unit ${unitId}`);
          continue;
        }
        const pairs = clause.split("+").map((entry) => entry.trim()).filter(Boolean);
        for (const pair of pairs) {
          const match = pair.match(/^(attack|smoke|impact)=([A-Za-z-]+)$/);
          if (!match) return fail(`Unsupported origin clause: ${pair}`);
          const originKind = match[1];
          const expected = match[2];
          const actual = assertion.kind === "origin-source"
            ? (originKind === "attack" ? root.attackOriginSource : originKind === "smoke" ? root.smokeOriginSource : root.impactOriginSource)
            : (originKind === "attack" ? root.attackOriginSocket : originKind === "smoke" ? root.smokeOriginSocket : root.impactOriginSocket);
          if ((actual ?? "none") !== expected) {
            failures.push(`${unitId}:${originKind} expected ${expected}, got ${actual ?? "none"}`);
          }
        }
      }
      return failures.length === 0
        ? pass(`${assertion.kind} matched.`)
        : fail(failures.join("; "));
    }
    default:
      return fail(`Unsupported assertion kind ${assertion.kind}.`);
  }
}

function evaluateScenarioResults(
  scenario: ScenarioSpec,
  initialState: GameTextState,
  options: { includeReplayAssertions?: boolean } = {},
): ScenarioCheckResult {
  let state = initialState;
  const replayStabilityAssertions = scenario.assertions.filter((assertion) => assertion.kind === "replay-stability");
  const replayRestoreAssertions = scenario.assertions.filter((assertion) => assertion.kind === "replay-restore");
  const directAssertions = scenario.assertions.filter(
    (assertion) => assertion.kind !== "replay-stability" && assertion.kind !== "replay-restore",
  );
  const results = directAssertions.map((assertion) => evaluateScenarioAssertion(state, assertion, scenario));

  if (options.includeReplayAssertions !== false && (replayStabilityAssertions.length > 0 || replayRestoreAssertions.length > 0)) {
    playAgain();
    const postReplayPlacement = buildGameStatePayload();
    const orphanedSpawned = postReplayPlacement.units.filter((unit) => unit.role === "summoned" || unit.linkedRelation === "spawned-child");
    const expectedRoots = scenario.units.length;
    const actualRoots = postReplayPlacement.units.filter((unit) => unit.linkedParentId === null).length;
    const replayPreconditionFailure = orphanedSpawned.length > 0
      ? `playAgain() left orphaned spawned units: ${orphanedSpawned.map((unit) => `${unit.id}#${unit.runtimeId}`).join(", ")}`
      : actualRoots !== expectedRoots
        ? `playAgain() expected ${expectedRoots} root units, found ${actualRoots}.`
        : null;

    for (const assertion of replayRestoreAssertions) {
      if (replayPreconditionFailure) {
        results.push({
          kind: assertion.kind,
          value: assertion.value,
          passed: false,
          details: replayPreconditionFailure,
        });
        continue;
      }
      const failures = evaluateReplayRestoreClauses(postReplayPlacement, assertion.value);
      results.push({
        kind: assertion.kind,
        value: assertion.value,
        passed: failures.length === 0,
        details: failures.length === 0 ? "Replay restored linked-role liveness and parent capabilities." : failures.join("; "),
      });
      state = postReplayPlacement;
    }

    if (replayStabilityAssertions.length > 0) {
      if (replayPreconditionFailure) {
        for (const assertion of replayStabilityAssertions) {
          results.push({
            kind: assertion.kind,
            value: assertion.value,
            passed: false,
            details: replayPreconditionFailure,
          });
        }
        state = postReplayPlacement;
      } else {
      startBattle(true);
      if (scenario.advanceMs && scenario.advanceMs > 0) {
        advanceSimulationTime(scenario.advanceMs);
      }
      const replayState = buildGameStatePayload();
      for (const assertion of replayStabilityAssertions) {
        const failures = evaluateSpawnedChildCountClauses(replayState, assertion.value);
        results.push({
          kind: assertion.kind,
          value: assertion.value,
          passed: failures.length === 0,
          details: failures.length === 0 ? "Replay cleanup and rerun child counts matched." : failures.join("; "),
        });
      }
      state = replayState;
      }
    }
  }

  const failures = results.filter((result) => !result.passed).map((result) => `${result.kind}: ${result.details}`);
  return {
    scenario: scenario.name,
    passed: failures.length === 0,
    failures,
    results,
    state,
  };
}

/** A scenario's own seed: its name hashed (FNV-1a), so each scenario is one battle whatever ran before it */
function scenarioSeed(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Phase 4e (docs/physics-plan.md): a scenario check runs, replays included, on its own seeded Math.random, so a check is one battle
// every time and an expected value can be redrawn from it. Before, the harness drew unseeded numbers and some checks passed by luck.
// `seed` runs it on another random instead (to see how far a measure wanders from battle to battle); a check is still one battle per seed.
function runScenarioCheck(name: string, seed?: number): ScenarioCheckResult | null {
  const scenario = getScenario(name);
  if (!scenario) {
    showStatus(`Unknown scenario: ${name}`);
    return null;
  }
  return withOwnRandom(() => {
    // and on ids from 1 and the world clock from 0: ids pick sides and seed each man's noise, absolute times feed decision schedules and
    // cycle phases, and otherwise the counter keeps every unit the page has made and the clock every second it has been open
    RuntimeUnit.restartIds();
    worldTimeSeconds = 0;
    landingHold = null;
    runScenarioSpec(scenario);
    // Health bars are a player setting built by the render loop: a scenario that checks them gets them, hidden if the setting is off
    if (scenario.assertions.some((a) => a.kind.startsWith("health-bar"))) healthBars.buildFor(placedUnits);
    return evaluateScenarioResults(scenario, buildGameStatePayload());
  }, seededRandom(seed ?? scenarioSeed(scenario.name)));
}

function runScenarioGalleryValidation(name: string): GalleryValidationResult | null {
  const scenario = getScenario(name);
  if (!scenario) {
    showStatus(`Unknown scenario: ${name}`);
    return null;
  }
  if (!scenario.gallery) {
    showStatus(`Scenario ${name} has no gallery metadata.`);
    return null;
  }

  const gallery = scenario.gallery;
  runScenarioSpec(scenario, { autoStart: false, advanceMs: 0 });
  openGalleryCaptureSession(scenario);
  setGalleryCaptureMode(gallery.hideUiDuringCapture ?? true);
  let appliedCamera = camCtrl.applyGalleryPreset(gallery.presetId, gallery.cameraOverride);
  renderStaticFrames(gallery.settleFrames ?? 2);

  if (gallery.capturePhase === "simulation-mid") {
    startBattle(true);
    const captureAdvanceMs = gallery.captureAdvanceMs ?? scenario.advanceMs ?? 0;
    if (captureAdvanceMs > 0) {
      advanceSimulationTime(captureAdvanceMs);
    }
  } else if (gallery.capturePhase === "replay") {
    if (scenario.autoStart) {
      startBattle(true);
    }
    if ((scenario.advanceMs ?? 0) > 0) {
      advanceSimulationTime(scenario.advanceMs ?? 0);
    }
    playAgain();
    const replayAdvanceMs = gallery.captureAdvanceMs ?? 0;
    if (replayAdvanceMs > 0) {
      startBattle(true);
      advanceSimulationTime(replayAdvanceMs);
    }
  } else if (gallery.capturePhase === "post-reset") {
    runScenarioSpec(scenario, { autoStart: false, advanceMs: 0, preserveGallerySession: true });
    setGalleryCaptureMode(gallery.hideUiDuringCapture ?? true);
    appliedCamera = camCtrl.applyGalleryPreset(gallery.presetId, gallery.cameraOverride);
    renderStaticFrames(gallery.settleFrames ?? 2);
  }

  const checkResult = evaluateScenarioResults(scenario, buildGameStatePayload(), {
    includeReplayAssertions: false,
  });
  const manifestEntry = buildGalleryManifestEntry(scenario, gallery, checkResult.passed);
  galleryManifest.set(scenario.name, manifestEntry);
  return {
    ...checkResult,
    capture: {
      ...manifestEntry,
      camera: appliedCamera,
    },
  };
}

function getGalleryManifest(): GalleryCaptureManifestEntry[] {
  return [...galleryManifest.values()];
}

// ─── Input ───
// Every tap is one of its own, however quick: left to itself the engine makes every other one the second half of a double tap, and loses one that is let go just
// as long after the last was put down as it allows a double (300 ms)
Scene.DoubleClickDelay = -1;
scene.onPointerObservable.add((pointerInfo) => {
  const evt = pointerInfo.event as PointerEvent;
  // A mouse places with a paint stroke (press, drag, release); touch keeps its taps
  const isMouse = evt.pointerType === "mouse";
  // In the battle the left button takes a unit, and strikes with the unit held
  if (stateMachine.currentState === GameState.Simulation && isMouse && evt.button === 0 && mirrorRole !== "worker" && !galleryCaptureSession) {
    if (pointerInfo.type === PointerEventTypes.POINTERDOWN) {
      if (manual.unit) {
        manual.attack = true;
        // a click is one blow even if the button is up again before the battle's next step, or the man is still between swings: it waits
        // until his swing starts (or gives up after a while)
        manual.queued = performance.now() + MANUAL_CLICK_WAIT_MS;
        manual.phase = manual.unit.isStriking ? 0 : 1; // a swing already under way is not this click's
        if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
      } else {
        const unit = unitUnderPointer(scene.pointerX, scene.pointerY);
        if (unit) takeUnit(unit);
      }
    } else if (pointerInfo.type === PointerEventTypes.POINTERUP) manual.attack = false;
  }
  if (stateMachine.currentState !== GameState.Placement) {
    endPaintStroke();
    return;
  }

  if (pointerInfo.type === PointerEventTypes.POINTERDOWN) {
    if (isMouse && evt.button === 0) beginPaintStroke(scene.pointerX, scene.pointerY);
    // (it hangs over the field, and whoever touches that has read it)
    if (evt.pointerType === "touch") unitBoard.hide();
    return;
  }

  if (pointerInfo.type === PointerEventTypes.POINTERUP) {
    if (evt.button === 0) endPaintStroke();
    return;
  }

  if (pointerInfo.type === PointerEventTypes.POINTERMOVE) {
    // A finger has no hover: the ghost is the mouse's
    if (evt.pointerType !== "touch") {
      previewPlacementAt(scene.pointerX, scene.pointerY);
      lookAtMan(scene.pointerX, scene.pointerY);
    }
    if (paintStroke) {
      // A release off the canvas never sends the up: the held button is the truth
      if (evt.buttons & 1) continuePaintStroke(scene.pointerX, scene.pointerY);
      else endPaintStroke();
    }
    return;
  }

  if (pointerInfo.type === PointerEventTypes.POINTERTAP) {
    if (isMouse && evt.button === 0) return; // the stroke already placed it
    if (evt.button === 2) {
      // Right-click always removes (desktop)
      tryRemoveUnit(scene.pointerX, scene.pointerY);
    } else if (evt.button === 0) {
      if (removeMode) {
        tryRemoveUnit(scene.pointerX, scene.pointerY, true);
      } else {
        // (a tap on a man asks who he is: there is no room for another where he stands)
        const man = unitUnderPointer(scene.pointerX, scene.pointerY);
        if (!tryPlaceUnit(scene.pointerX, scene.pointerY, { quiet: man !== null }) && man) unitBoard.awhile(man.definition);
      }
    }
  }
});

/** The man the mouse rests on in placement, and what is known of him: the enemy of a level, or whoever stands in an army set down a while ago */
const MAN_REST_MS = 260;
let restTimer: ReturnType<typeof setTimeout> | null = null;
let lookedAt: RuntimeUnit | null = null;
/** Whom the mouse has just set down: it rests on him without asking who he is, and the board stood where the next was to go. Till it has been off him */
let justSet: RuntimeUnit | null = null;
function lookAtMan(x: number, y: number): void {
  if (restTimer) clearTimeout(restTimer);
  restTimer = null;
  const under = lookedAt || justSet ? unitUnderPointer(x, y) : null;
  if (lookedAt && (paintStroke || under !== lookedAt)) lookAway();
  if (justSet && !paintStroke && under !== justSet) justSet = null;
  if (lookedAt || paintStroke) return;
  restTimer = setTimeout(() => {
    restTimer = null;
    const man = stateMachine.currentState === GameState.Placement && !paintStroke && !openPage() ? unitUnderPointer(x, y) : null;
    if (!man || man === justSet) return;
    lookedAt = man;
    unitBoard.byPointer(man.definition, x, y);
  }, MAN_REST_MS);
}
function lookAway(): void {
  if (restTimer) clearTimeout(restTimer);
  restTimer = null;
  if (lookedAt) unitBoard.hide();
  lookedAt = null;
}
canvas.addEventListener("pointerleave", () => {
  lookAway();
  // The unit in hand goes with the mouse: left where the field was last touched, it stood there like one set down while the mouse was on the cards
  clearPlacementGhost();
});

/** The full page over the field (the maps, the levels), and how it is put away */
function openPage(): (() => void) | null {
  if (mapOverlayEl.classList.contains("visible")) return () => toggleMapPicker(false);
  if (campaignOverlayEl.classList.contains("visible")) return () => toggleCampaignOverlay(false);
  return null;
}

// Keyboard
window.addEventListener("keydown", (e) => {
  const closePage = openPage();
  if (e.code === "Escape") {
    if (closePage) closePage();
    else showSettings(false);
    return;
  }
  // The game's keys are for the field, not for one that a page hides: Space would begin its battle, R clear it. The music plays there too, and M with it
  if (closePage && e.code !== "KeyM") return;
  // (with Ctrl held a key is the browser's, but for undo and redo)
  if (e.ctrlKey || e.metaKey) {
    if (isTextEntryTarget(e.target) || (e.code !== "KeyZ" && e.code !== "KeyY")) return;
    e.preventDefault();
    undoEdit(e.code === "KeyZ" && !e.shiftKey);
    return;
  }

  if (CAMERA_MOVEMENT_KEYS.has(e.code)) {
    if (isTextEntryTarget(e.target)) return;
    e.preventDefault();
    heldCameraKeys.add(e.code);
    syncCameraMotionIntent();
    return;
  }

  if (e.repeat) return;

  switch (e.code) {
    case "Space": // starts the battle from placement; in it, pauses and resumes
      if (isTextEntryTarget(e.target)) return;
      e.preventDefault();
      if (stateMachine.currentState === GameState.Placement) startBattle();
      else if (stateMachine.currentState === GameState.Simulation) setBattlePaused(!battlePaused);
      break;
    case "Tab": // lets a held unit go; otherwise starts the battle, stops it early, and goes on from the result
      if (isTextEntryTarget(e.target)) return;
      e.preventDefault();
      if (manual.unit) letGoUnit();
      else if (stateMachine.currentState === GameState.Result) btnResultPrimaryEl?.click();
      else if (stateMachine.currentState === GameState.Placement) startBattle();
      else stopBattle();
      break;
    case "Digit1": case "Digit2": case "Digit3": case "Digit4":
      if (isTextEntryTarget(e.target)) return;
      setBattlePace(PACES[Number(e.code.slice(5)) - 1]);
      break;
    case "KeyR": // (not in a battle: it lies by E, which turns the view, and swept both armies off in the thick of it)
      if (isTextEntryTarget(e.target) || stateMachine.currentState === GameState.Simulation || stateMachine.currentState === GameState.Countdown) return;
      resetBattle();
      break;
    case "KeyN":
      selectRelativeUnit(1);
      break;
    case "KeyB":
      selectRelativeUnit(-1);
      break;
    case "KeyH":
      if (isTextEntryTarget(e.target)) return;
      setHealthBarsShown(!healthBars.enabled);
      showStatus(healthBars.enabled ? "Health bars on (H)" : "Health bars off (H)");
      break;
    case "Home": // the field whole again, as it was first seen
      if (isTextEntryTarget(e.target) || stateMachine.currentState !== GameState.Placement) return;
      e.preventDefault();
      lookFromOpening();
      break;
    case "KeyM":
      if (isTextEntryTarget(e.target)) return;
      toggleSound();
      break;
  }
});

window.addEventListener("keyup", (e) => {
  if (!heldCameraKeys.delete(e.code)) return;
  syncCameraMotionIntent();
});

window.addEventListener("blur", () => {
  clearHeldCameraMotion();
  endPaintStroke();
  manual.attack = false;
});

// Expose to HTML onclick handlers
const gameApi = {
  get sfxStats() { return sfx.stats; },
  get musicStats() { return music?.report() ?? null; },
  setMuted: (muted: boolean) => sfx.setMuted(muted),
  setHealthBarsShown,
  /** Plays a battle-end sting on its own, to hear one without fighting for it (a draw is rare). */
  previewResultSound: (kind: "victory" | "defeat" | "draw") => sfx.result(kind),
  startBattle,
  stopBattle,
  startBattleImmediate: () => startBattle(true),
  previewPlacementAt,
  previewPlacementAtGround: (x: number, z: number) => showPlacementGhost(new Vector3(x, 0, z)),
  clearPlacementPreview: clearPlacementGhost,
  resetBattle,
  playAgain,
  /** The view the field was opened on (ui/openingView.ts), and whether it is still seen so */
  openingView: () => ({ ...camCtrl.opening, now: camCtrl.atOpening }),
  openCampaignPicker: () => toggleCampaignOverlay(true),
  closeCampaignPicker: () => toggleCampaignOverlay(false),
  openMapPicker: () => toggleMapPicker(true),
  listSandboxMaps: () => SANDBOX_MAP_CHOICES.map((choice) => ({ ...choice })),
  closeMapPicker: () => toggleMapPicker(false),
  leaveCampaignMode,
  toggleCampaignUnlimited: () => {
    if (!campaignSession) {
      showStatus("Choose a level first.");
      return;
    }
    setCampaignUnlimited(!campaignSession.unlimited);
  },
  listCampaigns: () => listCampaignDefinitions().map((campaign) => ({
    id: campaign.id,
    displayName: campaign.displayName,
    scenarioCount: campaign.scenarios.length,
    scenarios: campaign.scenarios.map((scenario, index) => ({
      id: scenario.id,
      displayName: scenario.displayName,
      ladderRole: scenario.ladderRole,
      index,
    })),
  })),
  listCampaignScenarios: (campaignId: CampaignId) => {
    const campaign = listCampaignDefinitions().find((entry) => entry.id === campaignId);
    if (!campaign) return [];
    return campaign.scenarios.map((scenario, index) => ({
      id: scenario.id,
      displayName: scenario.displayName,
      description: scenario.description,
      ladderRole: scenario.ladderRole,
      validationTier: scenario.validationTier ?? "smoke",
      index,
    }));
  },
  loadCampaignScenario: (campaignId: CampaignId, scenarioId?: string) => {
    const nextSession = createCampaignSession(campaignId, campaignSession?.unlimited ?? false, scenarioId);
    if (!nextSession) return null;
    campaignSession = nextSession;
    loadCampaignScenario("Campaign loaded.");
    return {
      campaign: getActiveCampaignDefinition(),
      scenario: getActiveCampaignScenarioDefinition(),
    };
  },
  validateCampaignDefinitions: () => validateCampaignDefinitionsStructure(),
  // Loop v10 maps phase (loop/scripts/capture-world.mjs): a map alone in sandbox placement, and what it is made of.
  // The battle map's colliders, for probes that set a fight beside the scenery
  listObstacles: () => activeMapInstance.obstacles.map((o) => (o.type === "box" ? { type: o.type, x: o.center.x, z: o.center.z, hx: o.halfX, hz: o.halfZ, h: o.height ?? null } : { type: o.type, x: o.center.x, z: o.center.z, r: o.radius, h: o.height ?? null })),
  // A siege blast at (x, z), drawn as one is in battle (for probes of what a blast draws)
  presentBlast: (x: number, z: number, scale = 1) => impactPresentation.presentExplosion(new Vector3(x, 0, z), scale),
  // What a click there would do, with the unit in hand, and nothing done (loop/scripts/probes/yards-check.mjs holds the marked ground against it)
  probePlacement: (screenX: number, screenY: number, unitId = selectedUnitId) => {
    const point = groundUnder(screenX, screenY), def = getUnit(unitId);
    if (!point || !def) return null;
    point.y = 0;
    const team = point.x < 0 ? 0 : 1;
    return { x: point.x, z: point.z, team, why: whyNotThere(team, point, def.collisionRadius), radius: def.collisionRadius, marked: yards?.at(point.x, point.z) ?? null };
  },
  loadMapForCapture: (mapId: string) => {
    if (inLevel()) leaveCampaignMode();
    resetBattle();
    loadMapById(mapId as BattleMapId);
    const zones = activeMapInstance.placementZones ?? activeMapInstance.zones;
    return {
      mapId: activeMapInstance.id,
      zones: zones.map((z) => ({ team: z.team, x: z.center.x, z: z.center.z, w: z.size.x, d: z.size.z })),
      obstacles: activeMapInstance.obstacles.length,
      hazards: activeMapInstance.hazards.map((h) => h.kind),
    };
  },
  // Map redesign (loop/scripts/map-shots.mjs): everything of the loaded map the battle reads, rounded, and its ground height on a 2 m grid,
  // so the same map under two map styles can be shown to keep one layout.
  describeMapLayout: () => {
    const r = (v: number) => Math.round(v * 1000) / 1000;
    const zone = (z: { team: number; center: Vector3; size: Vector3 }) => ({ team: z.team, x: r(z.center.x), z: r(z.center.z), w: r(z.size.x), d: r(z.size.z) });
    const shape = (o: { center: Vector3 } & ({ halfX: number; halfZ: number } | { radius: number })) =>
      "radius" in o ? { x: r(o.center.x), z: r(o.center.z), radius: r(o.radius) } : { x: r(o.center.x), z: r(o.center.z), halfX: r(o.halfX), halfZ: r(o.halfZ) };
    const height: number[] = [];
    const field = activeMapInstance.height;
    if (field) for (let x = -80; x <= 80; x += 2) for (let z = -60; z <= 60; z += 2) height.push(r(field(x, z)));
    return {
      id: activeMapInstance.id,
      zones: activeMapInstance.zones.map(zone),
      placementZones: (activeMapInstance.placementZones ?? []).map(zone),
      obstacles: activeMapInstance.obstacles.map((o) => ({ type: o.type, ...shape(o) })),
      hazards: activeMapInstance.hazards.map((h) => ({ kind: h.kind, ...shape(h) })),
      height,
      // what a map style's design drew (map/redesign/kit.ts): its meshes and triangles, for the loop's budget gate
      scenery: sceneryStats(),
    };
  },
  // The loop's plan shot: the loaded map's obstacles, hazards and placement zones drawn over everything (false takes them away)
  showLayoutOverlay: (on: boolean) => {
    layoutOverlayOff?.();
    layoutOverlayOff = on ? layoutOverlay(scene, activeMapInstance) : null;
  },
  // Units of a team standing in a hazard (water, void, pit) or dead from one: a map whose men walk into its own water fails criterion c.
  countUnitsInHazards: (team: number) => countAliveUnitsInHazards(team),
  // Loop v10 stages phase (loop/scripts/capture-world.mjs): load one stage and report what the game made of it.
  checkStage: (campaignId: CampaignId, scenarioId: string) => {
    const nextSession = createCampaignSession(campaignId, false, scenarioId);
    if (!nextSession || nextSession.scenarioId !== scenarioId) return { error: `no stage ${campaignId}/${scenarioId}` };
    campaignSession = nextSession;
    loadCampaignScenario("Stage check.");
    const scenario = getActiveCampaignScenarioDefinition()!;
    const zones = activeMapInstance.placementZones ?? activeMapInstance.zones;
    // Breakout's locked enemies surround the player across the sandbox divider.
    // Validate its authored ring on the clear ice without changing map zones or
    // the player's placement rules when the same map is reused in sandbox.
    const stageZones = scenarioId === "spooky.breakout" ? [...zones, {
      team: 1 as const, center: Vector3.Zero(), size: new Vector3(52, 100, 56),
    }] : scenarioId === "fantasy_good.colossal_spike" ? [...zones, {
      // Colossal Spike's Mammoth pair stands on the player's south flank,
      // the second side of the surround (card Survey).
      team: 1 as const, center: new Vector3(-14, 0, -19), size: new Vector3(14, 100, 8),
    }] : scenarioId === "spooky.turtle" ? [...zones, {
      // Turtle's locked mixed force occupies the opposite bank (card Survey).
      team: 1 as const, center: new Vector3(-23, 0, 0), size: new Vector3(36, 100, 62),
    }] : scenarioId === "fantasy_good.vicious_terror" ? [...zones, {
      // Vicious Terror's two Reaper groups hold the central court's stair-
      // bridges, one either side of the player (card Survey).
      team: 1 as const, center: new Vector3(0, 0, 0), size: new Vector3(10, 100, 36),
    }] : scenarioId === "simulation.wall" ? [...zones, {
      // Wall's locked phalanx starts inside the clear central passage.
      // The wall colliders and void hazards still apply to every enemy.
      team: 1 as const, center: new Vector3(4.5, 0, 0), size: new Vector3(9, 100, 4),
    }] : scenarioId === "simulation.siege" || scenarioId === "legacy.siege" ? [...zones, {
      // Authored terrace parties depart through the clear inner courtyard.
      // Castle walls, terrace solids and pillar collisions remain active.
      team: 1 as const, center: new Vector3(45, 0, 0), size: new Vector3(18, 100, 52),
    }] : scenarioId === "wild_west.bullets_and_chains" ? [...zones, {
      // Bullets and Chains' Gunslingers stand in the street between the two
      // skirmish strips, behind the split wings (card Survey).
      team: 1 as const, center: new Vector3(38, 0, 0), size: new Vector3(6, 100, 18),
    }] : scenarioId === "wild_west.leading_cacti" ? [...zones, {
      // Leading Cacti's four lanes stand on the open sand in the middle of
      // the town before the back-row shopfronts (card Survey; ref image).
      team: 1 as const, center: new Vector3(13.5, 0, 18.5), size: new Vector3(11, 100, 12),
    }] : scenarioId === "wild_west.laughing_knights" ? [...zones, {
      // Laughing Knights' column holds the land bridge (x -5..5, z -3..5)
      // from its player end to the right bank (card Survey).
      team: 1 as const, center: new Vector3(2, 0, 1), size: new Vector3(14, 100, 6),
    }] : scenarioId === "fantasy_good.chaotic_cavalry" ? [...zones, {
      // Chaotic Cavalry's riders and tanks ring the player across the
      // plaza's middle (card Survey "The player is in a circle").
      team: 1 as const, center: new Vector3(-12, 0, 2), size: new Vector3(28, 100, 30),
    }] : scenarioId === "wild_west.lone_ranger_and_his_friends" ? [...zones, {
      // Lone Ranger's party stands on the open sand south-west of the chapel and
      // the red mound, squared to the player-side view (ref: church behind his left).
      team: 1 as const, center: new Vector3(25.5, 0, 18.5), size: new Vector3(16, 100, 18),
    }] : scenarioId === "fantasy_evil.storm_the_fortress" ? [...zones, {
      // Storm the Fortress holds the open ground before the castle gate (-10, 25)
      // on the gate path's side of the field (thumb: the gate right behind it).
      team: 1 as const, center: new Vector3(-8, 0, 11), size: new Vector3(22, 100, 22),
    }] : scenarioId === "fantasy_evil.encircling_tribe" ? [...zones, {
      // Encircling Tribe's two Protector rings flank the player's circle on
      // both sides (card Survey "To either side is a group of Protectors").
      team: 1 as const, center: new Vector3(-6, 0, 0), size: new Vector3(12, 100, 32),
    }] : scenarioId === "fantasy_evil.raze_the_homestead" ? [...zones, {
      // Raze the Homestead's ring stands on the stone bridge across the
      // centre line (card Survey "in a circle on the bridge").
      team: 1 as const, center: new Vector3(0, 0, 0), size: new Vector3(14, 100, 5),
    }] : scenarioId === "fantasy_evil.blasted_skirmish" ? [...zones, {
      // Blasted Skirmish's west group holds the back street on the player's
      // side of the arch (card Survey "On one side of the archway").
      team: 1 as const, center: new Vector3(-6, 0, 10), size: new Vector3(12, 100, 4),
    }] : scenarioId === "wild_west.shogun_s_samurai" ? [...zones, {
      // Shogun's Samurai hold the right-side terrace stair from its foot on
      // the middle lawn to the outer lawn above (card Survey).
      team: 1 as const, center: new Vector3(27, 0, -13.5), size: new Vector3(10, 100, 29),
    }] : zones;
    const validator = new PlacementValidator(stageZones, activeMapInstance.obstacles, activeMapInstance.hazards);
    const misplaced: string[] = [];
    // For each misplaced unit, the nearest valid spot (rings of 0.6 m out to 30 m, clear of the units already standing) as a fix suggestion
    const moves: Array<{ index: number; unitId: string; from: [number, number]; to: [number, number] | null }> = [];
    const standing: Array<{ x: number; z: number; r: number }> = [];
    const clearOfStanding = (x: number, z: number, r: number) => standing.every((s) => (s.x - x) ** 2 + (s.z - z) ** 2 >= (s.r + r) ** 2);
    scenario.placements.forEach((p, index) => {
      const r = getUnit(p.unitId)?.collisionRadius ?? 0.5;
      const ok = (x: number, z: number) => !validator.validate(p.team, new Vector3(x, 0, z), r, []) && clearOfStanding(x, z, r);
      const why = validator.validate(p.team, new Vector3(p.position.x, 0, p.position.z), r, []);
      if (!why) { standing.push({ x: p.position.x, z: p.position.z, r }); return; }
      misplaced.push(`${p.unitId}@${p.position.x},${p.position.z}: ${why}`);
      let to: [number, number] | null = null;
      for (let ring = 1; ring <= 50 && !to; ring++) {
        const d = ring * 0.6;
        const steps = Math.max(8, Math.round(ring * 6));
        for (let k = 0; k < steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const x = Math.round((p.position.x + Math.cos(a) * d) * 10) / 10, z = Math.round((p.position.z + Math.sin(a) * d) * 10) / 10;
          if (ok(x, z)) { to = [x, z]; break; }
        }
      }
      if (to) standing.push({ x: to[0], z: to[1], r });
      moves.push({ index, unitId: p.unitId, from: [p.position.x, p.position.z], to });
    });
    const spawned: Record<string, number> = {};
    for (const unit of placedUnits) {
      if (unit.team !== 1 || unit.isDead || unit.linkedParent) continue;
      spawned[unit.definition.id] = (spawned[unit.definition.id] ?? 0) + 1;
    }
    return {
      mapId: activeMapInstance.id,
      budget: scenario.restrictions.budget,
      allowedUnitIds: scenario.restrictions.allowedUnitIds,
      spawned,
      misplaced,
      moves,
    };
  },
  validateCurrentCampaignScenario,
  runCampaignSmokeCheck,
  runCampaignScenarioDeterministicCheck,
  runCampaignProgressionCheck,
  setCampaignUnlimited: (enabled: boolean) => setCampaignUnlimited(Boolean(enabled)),
  getCampaignState: () => buildGameStatePayload().campaign,
  toggleRemoveMode,
  skipTitleIntro: dismissTitleIntro,
  spawnUnit: spawnHarnessUnit,
  /** Who stands where he was set down, both sides' */
  placedMen: () => placedUnits.filter((unit) => !unit.linkedParent).map(manOf),
  readyBattles: () => READY_BATTLES,
  /** Lays a battle out as the page of battles does; how many of its men could not be set down */
  layBattle,
  /** Harness: takes the root unit at this index of placedUnits (null lets go), with the keys held, the heading and the attack button as given */
  manualHold: (index: number | null, input: { keys?: string[]; yaw?: number; attack?: boolean } = {}) => {
    if (index === null) { letGoUnit(); return null; }
    const unit = placedUnits.filter((u) => !u.linkedParent)[index];
    if (!unit) return null;
    if (manual.unit !== unit) takeUnit(unit);
    for (const k of ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"]) heldCameraKeys.delete(k);
    for (const k of input.keys ?? []) heldCameraKeys.add(k);
    if (input.yaw !== undefined) manual.yaw = input.yaw;
    manual.attack = !!input.attack;
    return { id: unit.definition.id, team: unit.team, yaw: manual.yaw };
  },
  /** Where the field ends for a held unit, worked out (loop/scripts/physics-soft/manual-edge.mjs) */
  fieldEdge: () => { fieldEdge.work(Infinity); return fieldEdge; },
  /** The drawn ground's height at a spot (loop/scripts/probes/touch-check.mjs) */
  groundHeight: (x: number, z: number) => groundHeightAt(x, z),
  setBattlePaused: (paused: boolean) => setBattlePaused(paused),
  /** Harness: the hold as the battle on this page sees it */
  /** Harness: where the root unit at this index of placedUnits stands on the page (CSS pixels, his chest), for a script's real click on him */
  unitScreenPoint: (index: number) => {
    const u = placedUnits.filter((p) => !p.linkedParent)[index];
    if (!u) return null;
    const h = Math.max(0.8, u.body.metrics.overallHeight);
    const at = new Vector3(u.position.x, groundHeightAt(u.position.x, u.position.z) + u.position.y + h * 0.6, u.position.z);
    const w = engine.getRenderWidth(), hh = engine.getRenderHeight();
    const p = Vector3.Project(at, Matrix.Identity(), scene.getTransformMatrix(), camCtrl.camera.viewport.toGlobal(w, hh));
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + (p.x / w) * rect.width, y: rect.top + (p.y / hh) * rect.height };
  },
  /** Harness: missiles spawned on this page so far (a battle fought here, not in the worker) */
  shotsFired: () => projectileSystem.spawnCount,
  manualState: () => {
    const m = simulation.manual;
    return { gallery: !!galleryCaptureSession, director: director.active, role: mirrorRole, page: manual.unit ? manual.unit.definition.id : null, sim: m ? { id: m.unit.definition.id, team: m.unit.team, moveX: m.moveX, moveZ: m.moveZ, yaw: m.yaw, attack: m.attack } : null, paused: battlePaused, mirrored };
  },
  // Capture harness: restart the world clock from zero after a reset, so a scene plays the same frames whatever ran before it in the page (absolute
  // times feed decision schedules and cycle phases). Not called by the game; a regression scenario check restarts it itself.
  resetClock: () => {
    worldTimeSeconds = 0;
    landingHold = null;
  },
  // Unit ids from 1 again (they pick sides and seed each man's noise): a harness calls it before it spawns a fight's units, so a fight is
  // the same fight whatever ran before it on the page, as runScenarioCheck does for itself
  restartIds: () => RuntimeUnit.restartIds(),
  // Capture harness: a first draw skips meshes whose shaders are still compiling, so wait and redraw.
  // Melee blows landed since the last clear, so a capture can shoot the frame a blow lands on.
  getHitLog: () => simulation.hitLog.slice(),
  clearHitLog: () => {
    simulation.hitLog.length = 0;
  },
  // The world clock the hit and ability logs stamp (seconds), so a capture can turn a log entry into a frame count from the battle's start.
  getWorldTime: () => worldTimeSeconds,
  // Abilities and special fires (teleport, leap, heal, volley, summon, lightning, throw, status) since the last clear: loop v2's criterion c evidence.
  getAbilityLog: () => simulation.abilityLog.slice(),
  clearAbilityLog: () => {
    simulation.abilityLog.length = 0;
  },
  // Changes a unit type's numbers in this page only, for units spawned after it (loop/scripts/balance: trying stats without a rebuild).
  tuneUnit: (id: string, patch: { maxHealth?: number; damageMultiplier?: number; cooldownMultiplier?: number; cost?: number }) => {
    const def = getUnit(id);
    if (!def) return false;
    Object.assign(def, patch);
    return true;
  },
  // Every roster unit's resolved numbers, for loop/scripts/stats.mjs (read out of a capture's summary.json, so the script needs no server of its own).
  listUnitDefinitions: () =>
    ALL_UNITS.map((u) => {
      const attack = getAttackProfile(u.attackProfileId);
      return {
        id: u.id,
        displayName: u.displayName,
        archetype: u.archetype,
        hidden: !!u.hidden,
        cost: u.cost,
        maxHealth: u.maxHealth,
        moveSpeed: u.moveSpeed,
        engageRange: u.engageRange,
        mass: u.mass,
        collisionRadius: u.collisionRadius,
        attackProfileId: u.attackProfileId,
        damage: attack.damage,
        cooldown: attack.cooldown,
        knockback: attack.knockback,
        splashRadius: attack.splashRadius,
        healthMultiplier: u.healthMultiplier ?? 1,
        damageMultiplier: u.damageMultiplier ?? 1,
        cooldownMultiplier: u.cooldownMultiplier ?? 1,
        giantScale: u.giantScale ?? 1,
        visualScale: getUnitVisual(u.id).proportions.scale ?? 1,
        abilities: u.abilities ?? [],
        behaviorPreset: u.behaviorPreset ?? null,
        visualPreset: u.visualPreset ?? null,
      };
    }),
  // Capture harness: frame the camera on a point (a landed blow), close, without advancing the battle.
  frameCamera: (target: { x: number; y: number; z: number }, radius: number, alpha: number, beta: number, radiusLimit = defaultCameraRadiusLimit) => {
    camCtrl.camera.upperRadiusLimit = radiusLimit;
    camCtrl.applyGalleryPreset("state_read_duel", { alpha, beta, radius, target });
  },
  // Map picker thumbnails (loop/scripts/map-thumbs.mjs): a high oblique on the loaded map, fitted to its placement zones and its terrain's
  // height there, so a small map (the Simulation ramps) fills the tile as well as a big island does
  frameMapThumbnail: (spread = 1.1, beta = 0.9) => {
    showGuides(false); // a picture of the map, not of where to place
    const zones = activeMapInstance.placementZones ?? activeMapInstance.zones;
    const xs = zones.flatMap((z) => [z.center.x - z.size.x / 2, z.center.x + z.size.x / 2]);
    const zs = zones.flatMap((z) => [z.center.z - z.size.z / 2, z.center.z + z.size.z / 2]);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const height = activeMapInstance.height;
    let lo = 0;
    let hi = 0;
    if (height) {
      for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 8; j++) {
          const h = height(x0 + ((x1 - x0) * i) / 8, z0 + ((z1 - z0) * j) / 8);
          lo = Math.min(lo, h);
          hi = Math.max(hi, h);
        }
      }
    }
    const span = Math.max(x1 - x0, z1 - z0, hi - lo, 20);
    const target = { x: (x0 + x1) / 2, y: (lo + hi) / 2, z: (z0 + z1) / 2 };
    camCtrl.applyGalleryPreset("state_read_duel", { alpha: -Math.PI / 2, beta, radius: span * spread, target });
    return { target, radius: span * spread, bounds: { x0, x1, z0, z1, lo, hi } };
  },
  // Capture harness: the living units on the field (the lineup shot turns them to face its camera), and a gallery scenario's camera as applied.
  listLiveUnits: () => placedUnits.filter((unit) => !unit.isDead),
  /** Draws every unit piece on its own (true) or joined by material (false): for comparing the two pictures of one frame */
  pauseDrawBatches: (paused: boolean) => { if (unitFactory.drawBatches) unitFactory.drawBatches.paused = paused; },
  /** The glow's picture drawn whole, as it was, or only where it shows (render/glowPass.ts): for comparing two pictures of one frame. Returned: the meshes in it */
  drawAllGlow: (all: boolean) => { glowPass.all = all; return glowPass.drawn; },
  /** Whether every piece is on the side it should be (a switch waits for the shader it needs) */
  drawBatchesSettled: () => unitFactory.drawBatches?.settled ?? true,
  // Phase 1 physics (physics/unitShapes.ts): each unit on the field with its collision shapes, how well they cover the rig they were fitted
  // to (fit) and the body as last drawn (drawn: the same under ?art=none, the design's meshes under another style). Works under any ?physics.
  // Call it outside a battle: reading a body's joints mid-battle shifts the battle (docs/physics-phase1.md).
  physicsReport: (withShapes = false) =>
    placedUnits.map((unit) => {
      const fit = unitFit(unitFactory, unit);
      const drawn = measureCoverage(unit.body.root, fit.shapes);
      const parts: Record<string, number> = {};
      for (const s of fit.shapes) parts[`${s.part} ${s.kind}`] = (parts[`${s.part} ${s.kind}`] ?? 0) + 1;
      return {
        id: unit.definition.id,
        runtimeId: unit.runtimeId,
        linkedParentId: unit.linkedParent?.runtimeId ?? null,
        shapes: fit.shapes.length,
        parts,
        fit: fit.coverage,
        drawn,
        unshaped: unshapedMeshes(unit.body.root),
        ...(withShapes ? { shapeList: fit.shapes } : {}),
      };
    }),
  // Phase 2 physics: each unit on the field against its fit (physics/unitShapes.ts checkFit). Outside a battle only, like physicsReport.
  // Part hits on or off for the battle on the field, for timing them against off in one page (resetBattle puts them back to ?physics)
  setPartHits: (on: boolean) => {
    partHits.enabled = on;
  },
  partHitTally: (clear = false) => {
    const out = Object.fromEntries(partHits.tally);
    if (clear) partHits.tally.clear();
    return out;
  },
  // Fits every unit on the field now (physics/unitShapes.ts) without reading any body's matrices: to check that fitting mid-battle moves nothing
  // Phase 3: ragdolls on or off for the next battle; their counts; and every living humanoid on the field handed over as he stands, then drawn
  // and put back, returning how far the drawn joints moved (0 when the handover and the drawing agree)
  setRagdolls: (on: boolean) => {
    ragdolls.enabled = on;
  },
  // Phase 4a: the living as kinematic bodies in the ragdolls' world, for the next battle
  setLivingInWorld: (on: boolean) => {
    ragdolls.living = on;
  },
  // Prototype: the soft living (standing men drawn from sprung bodies), and how far they are from the animation
  setSoftLiving: (on: boolean) => {
    ragdolls.soft = on;
  },
  softReport: () => ragdolls.softReport(),
  softTrace: (index: number) => ragdolls.softTrace(index),
  softFadeTune: (seconds: number) => ragdolls.softFadeTune(seconds),
  softRestoreCheck: (frames = 0) => { if (frames > 0) { ragdolls.checkRestores = frames; ragdolls.lastCheck = { worst: 0, nodes: 0, forced: 0 }; } return ragdolls.lastCheck; },
  setFastRestore: (on: boolean) => { ragdolls.fastRestore = on; },
  softKickTune: (gain: number, most: number, limp?: number, limpTime?: number) => ragdolls.softKickTune(gain, most, limp, limpTime),
  softTune: (pull: number[], omega: number[], zeta: number[], carry?: number) => ragdolls.softTune(pull, omega, zeta, carry),
  // Phase 4d: the fallen free, their bodies moving them, for the next battle
  setFreeFallen: (on: boolean) => {
    ragdolls.freeFallen = on;
  },
  // Slice 3: crowd contact from part shapes (off | shadow | on), whether arms count, and the shadow's counts
  setCrowdParts: (mode: "off" | "shadow" | "on", arms = true) => {
    simulation.crowdParts = mode;
    simulation.crowdArms = arms;
  },
  // Phase 4b: balance from the stance (off | shadow | on) for the next battle, and the shadow's counts
  setBalance: (mode: "off" | "shadow" | "on") => {
    balance.mode = mode;
  },
  // Phase 4c: impact damage (off | shadow | on) and its log of strike speeds by attacker type
  setSwings: (mode: "off" | "shadow" | "on" | "body", weaponBody = true, everyone = false, falls = true) => { swings.mode = mode; swings.everyone = everyone; swings.falls = falls; weaponBodies.enabled = mode === "body" && weaponBody; applyFalls(); },
  weaponStats: () => ({ ...weaponBodies.stats }),
  /** Falling from the body: its thresholds (physics/swings.ts BODY_FALL), for tuning */
  bodyFallTune: (fall: number, step: number) => { BODY_FALL.fall = fall; BODY_FALL.step = step; },
  setSwingRef: (id: string, speed: number) => { BODY_REF[id] = speed; },
  swingLog: (clear = false) => {
    const out = { swings: Object.fromEntries(swings.log), instant: Object.fromEntries(swings.instant), body: Object.fromEntries(swings.body), falls: { ...swings.fallLog }, softHandovers: ragdolls.stats.softHandovers };
    if (clear) swings.clearLog();
    return out;
  },
  setImpact: (mode: "off" | "shadow" | "on") => {
    impact.mode = mode;
  },
  impactLog: (clear = false) => {
    const out = { ...Object.fromEntries(impact.log), totals: { ...impact.totals } };
    if (clear) impact.clearLog();
    return out;
  },
  balanceLog: (clear = false) => {
    const out = { ...balance.log };
    if (clear) balance.clearLog();
    return out;
  },
  crowdLog: (clear = false) => {
    const out = { ...simulation.crowdLog };
    if (clear) for (const k of Object.keys(simulation.crowdLog) as (keyof typeof simulation.crowdLog)[]) simulation.crowdLog[k] = 0;
    return out;
  },
  ragdollReport: () => ragdolls.report(),
  ragdollDolls: () => ragdolls.dollInfo(),
  ragdollDrawError: () => ragdolls.drawError(),
  // Draws n frames now, with no time passing: for tests that must not depend on how long shaders take (renderWhenReady waits on them)
  renderFrames: (n: number) => { for (let i = 0; i < n; i++) scene.render(); },
  ragdollRoundTrip: (turn?: [number, number, number, number]) => {
    const was = ragdolls.enabled;
    ragdolls.enabled = true;
    ragdolls.clear();
    const units = placedUnits.filter((u) => !u.isDead);
    const n = ragdolls.handOverNow(units, worldTimeSeconds);
    const reader = new PoseReader();
    const nodes = units.flatMap((u) => u.body.allJoints);
    const before = nodes.map((node) => reader.world(node).clone());
    if (turn) ragdolls.turnAll(turn[0], turn[1], turn[2], turn[3]);
    const drawn = turn ? ragdolls.drawError() : null;
    ragdolls.drawPose();
    reader.invalidate();
    let worst = 0, worstName = "";
    nodes.forEach((node, i) => {
      const m = reader.world(node).m, b = before[i].m;
      for (let k = 0; k < 16; k++) if (Math.abs(m[k] - b[k]) > worst) { worst = Math.abs(m[k] - b[k]); worstName = node.name; }
    });
    ragdolls.restorePose();
    const skipped = ragdolls.stats.skipped;
    ragdolls.clear();
    ragdolls.enabled = was;
    return { handed: n, of: units.length, worst, worstName, skipped, drawn };
  },
  physicsPrefit: () => placedUnits.forEach((unit) => unitFit(unitFactory, unit)),
  physicsCheck: () => placedUnits.map((unit) => ({ id: unit.definition.id, runtimeId: unit.runtimeId, ...checkFit(unitFactory, unit) })),
  getGalleryCamera: (name: string) => {
    const scenario = getScenario(name);
    if (!scenario?.gallery) return null;
    return camCtrl.applyGalleryPreset(scenario.gallery.presetId, scenario.gallery.cameraOverride);
  },
  // Resolves with what still was not ready, so a capture can say which meshes a shot may miss.
  renderWhenReady: async () => {
    if (engine.getHardwareScalingLevel() !== BASE_SCALE) engine.setHardwareScalingLevel(BASE_SCALE);
    let renders = 0;
    let ready = false;
    for (let i = 0; i < 40; i++) {
      syncPolish();
      scene.render();
      renders++;
      await new Promise((resolve) => setTimeout(resolve, 50));
      // [tools 438] no floor of 5 renders: a warm swiftshader frame costs ~1.3 s and the shot is the same once the scene is ready
      if (scene.isReady() && engine.areAllEffectsReady()) {
        ready = true;
        break;
      }
    }
    scene.render();
    const unready: string[] = [];
    if (!ready) {
      // Mirror Scene.isReady's checks one by one so the culprit is named, not just "not ready".
      const s = scene as any;
      unready.push(`isReady now ${scene.isReady()}; activeCameras ${scene.activeCameras?.length ?? 0}; particles ${scene.particleSystems.filter((p) => !p.isReady()).length} unready of ${scene.particleSystems.length}; geometries loading ${scene.geometries.filter((g) => g.delayLoadState === 2).length}`);
      unready.push(`isReady(no render targets) ${scene.isReady(false)}; effect layers unready: ${(scene.effectLayers ?? []).filter((l) => !l.isLayerReady()).map((l) => l.name).join(",") || "none"}; layers unready: ${(scene.layers ?? []).filter((l) => !l.isReady()).length}`);
      if (s._pendingData?.length > 0) unready.push(`pendingData ${s._pendingData.length}`);
      for (const ps of scene.particleSystems.slice(0, 4)) {
        if (ps.isReady()) continue;
        const p = ps as any;
        unready.push(`particles ${ps.name}: emitter ${!!ps.emitter} started ${ps.isStarted()} tex ${p.particleTexture?.isReady?.()} ipc ${p._imageProcessingConfiguration?.isReady?.()} blend ${p.blendMode} effect ${p._getWrapper?.(p.blendMode)?.effect?.isReady?.()}`);
      }
      const cam = scene.activeCamera;
      if (cam && !cam.isReady(true)) {
        const pps = ((cam as any)._postProcesses ?? []).filter((p: any) => p && !p.isReady()).map((p: any) => p.name);
        unready.push(`camera ${cam.name} post-processes: ${pps.join(",") || "?"}`);
      }
      const steps: Array<{ action: (m: any, inst: boolean) => boolean; componentName?: string }> = s._isReadyForMeshStage ?? [];
      for (const m of scene.meshes) {
        if (!m.isEnabled() || !m.subMeshes || m.subMeshes.length === 0) continue;
        if (!m.isReady(true)) {
          unready.push(`${m.name} mesh`);
        } else {
          const inst = (m as any).hasThinInstances || (engine.getCaps().instancedArrays && (m as any).instances?.length > 0);
          const failed = steps.filter((st) => !st.action(m, inst)).map((st) => st.componentName ?? "step");
          if (failed.length) unready.push(`${m.name} (${m.material?.name ?? "no mat"}) ${failed.join(",")}`);
        }
        if (unready.length >= 12) break;
      }
    }
    return { ready, renders, effectsReady: engine.areAllEffectsReady(), unready };
  },
  runScenario,
  runScenarioCheck,
  runScenarioGalleryValidation,
  getGalleryManifest,
  listScenarios: listScenarioNames,
  getScenario,
};
(window as any).game = gameApi;
if (mirrorRole === "page") (gameApi as Record<string, unknown>).mirrorStats = () => ({ ...mirrorStats, mine: mirrored, mirrored: unitMirror!.size, mismatched: unitMirror!.mismatched, scene: { ...sceneMirrorSink!.counts } });
/** A regression scenario run in the worker: its pass and every unit's end state, to compare with the same check run in the page */
if (mirrorRole === "page") (gameApi as Record<string, unknown>).mirrorCheck = (name: unknown) => new Promise((done) => { const id = nextMirrorCheck++; mirrorChecks.set(id, done); battleWorker?.postMessage({ type: "check", id, name }); });
lookFromOpening();
// (a map look that is a file of its own, `?mapart=wood`, comes after the first map stands: that map is put up again in it, out of the battle's random numbers)
(window as any).artReady = Promise.all([loadArtStyle(), mapArtComing?.then(() => withOwnRandom(() => putUpMap(activeMapInstance.id)))]).then(([name]) => { (window as any).artUnits = artUnitIds(); pageStands = true; return name; });
(window as any).MOVBattle = gameApi;
// The worker is a second copy of the game: it is started at the player's first click or key, once this one is up, and is ready long before an
// army is. A page no one plays (a capture script's) never pays for it.
if (mirrorRole === "page") {
  if (mirrorAlways) startBattleWorker();
  else {
    const wake = (): void => {
      for (const kind of ["pointerdown", "keydown"]) window.removeEventListener(kind, wake, true);
      void (window as any).artReady.then(startBattleWorker);
    };
    for (const kind of ["pointerdown", "keydown"]) window.addEventListener(kind, wake, true);
  }
}

// ─── Game loop ───
// The battle runs in steps of one length (BATTLE_STEP), as advanceTime and every scenario check always have, so a battle does not play out
// differently at another frame rate and what is physical in it can be trusted. A frame runs as many steps as its time holds, at most
// MAX_STEPS_A_FRAME: below 20 frames a second the battle slows down instead of taking longer steps. A frame within STEP_SNAP of a whole
// number of steps runs that many (a 60 Hz screen is one step a frame, not none and then two). ?step=frame is the old way, one step a frame
// as long as the frame took.
const BATTLE_STEP = 1 / 60;
const MAX_STEPS_A_FRAME = 3;
const STEP_SNAP = 0.15;
const stepByFrame = new URLSearchParams(location.search).get("step") === "frame";
let stepDebt = 0;
/** The live battle steps no further than this world time (game.holdBattleAt), so two runs can be compared at the same moment */
let battleHoldAt = Infinity;
(gameApi as Record<string, unknown>).holdBattleAt = (t: number) => { battleHoldAt = t; };
const loopStats = { frames: 0, steps: 0, dropped: 0, simMs: 0, restMs: 0, ticks: 0 };
(gameApi as Record<string, unknown>).loopStats = (clear = false) => { const out = { ...loopStats }; if (clear) loopStats.frames = loopStats.steps = loopStats.dropped = loopStats.simMs = loopStats.restMs = loopStats.ticks = 0; return out; };

// The finale (render/polish.ts), in the live loop only: when the battle is decided the last man's fall plays out in slow motion, FINALE.slow of
// its speed for .hold s and back to full by .ease s, and confetti goes up over as many as .cheers of the winners still standing. It only
// draws: the result is in before it starts, and the confetti is its own effects list on its own random numbers.
const FINALE = { slow: 0.22, hold: 0.9, ease: 1.9, cheers: 8 };
let finaleClock = -1;
let finaleEffects: VisualEffects | null = null;
const finaleRandom = seededRandom(0xf17a1e);
/** The share of a frame's time the settling fallen are given, and the confetti's upkeep */
function finaleStep(dt: number): number {
  if (stateMachine.currentState !== GameState.Result) {
    if (finaleEffects) { finaleEffects.dispose(); finaleEffects = null; }
    finaleClock = -1;
    return 1;
  }
  if (!(mirrorRole === "worker" ? workerFinale : polishOn("finale")) || galleryCaptureSession) return 1;
  // (in the worker the fallen settle as slowly as the page shows them; the confetti is the page's)
  if (finaleClock < 0 && mirrorRole === "worker") finaleClock = 0;
  if (finaleClock < 0) {
    finaleClock = 0;
    const side = lifeWinner(), winners = simulation.units.filter((u) => !u.isDead && !u.hasLeft && !u.linkedParent && u.team === side);
    const every = Math.max(1, Math.ceil(winners.length / FINALE.cheers));
    const fx = finaleEffects = new VisualEffects(scene);
    withOwnRandom(() => winners.forEach((u, i) => { if (i % every === 0) fx.spawnConfetti(u.position.clone()); }), finaleRandom);
  }
  finaleClock += dt;
  if (finaleEffects) { const fx = finaleEffects; withOwnRandom(() => fx.update(dt), finaleRandom); }
  const back = Math.min(1, Math.max(0, (finaleClock - FINALE.hold) / (FINALE.ease - FINALE.hold)));
  return FINALE.slow + (1 - FINALE.slow) * back * back * (3 - 2 * back);
}

let covering = 0;
/** When this frame's work began, and how long the last one's took: what the card is not to blame for (render/pace.ts) */
let frameBegan = 0, frameWork = 0;
if (mirrorRole === "worker") runWorkerLoop();
else engine.runRenderLoop(() => {
  frameBegan = performance.now();
  const real = engine.getDeltaTime() / 1000, slowed = finaleStep(real), dt = real * slowed;
  const fighting = stateMachine.currentState === GameState.Simulation;
  const fixed = fighting && (mirrored || !stepByFrame);
  // How much of the worker's battle goes by in this frame (what is on its way still comes in when it is paused)
  const gone = mirrored ? playout.go(real, !fighting ? slowed : battlePaused ? 0 : battleRate()) : 0;
  if (!fixed) { worldTimeSeconds += dt; stepDebt = 0; }
  camCtrl.update(real);
  steerManual(real);
  sfx.beginFrame();
  sfx.live = true;
  try {
    // paused (Space): no steps, so nothing of the battle moves; the camera still does
    if (fighting && mirrored) {
      stepDebt = 0;
      loopStats.frames++;
      worldTimeSeconds += gone;
      tick(gone, worldTimeSeconds);
    } else if (fighting && battlePaused) stepDebt = 0;
    else if (fixed) {
      const rate = battleRate(), most = Math.ceil(MAX_STEPS_A_FRAME * Math.max(1, rate));
      stepDebt += dt * rate;
      let steps = Math.floor(stepDebt / BATTLE_STEP + STEP_SNAP);
      if (steps > most) { loopStats.dropped += steps - most; steps = most; stepDebt = steps * BATTLE_STEP; }
      stepDebt -= steps * BATTLE_STEP;
      loopStats.frames++; loopStats.steps += steps;
      for (let i = 0; i < steps && stateMachine.currentState === GameState.Simulation && worldTimeSeconds < battleHoldAt - 1e-9; i++) {
        worldTimeSeconds += BATTLE_STEP;
        tick(BATTLE_STEP, worldTimeSeconds);
      }
    } else tick(dt, worldTimeSeconds);
  } finally {
    sfx.live = false;
  }
  if (stateMachine.currentState === GameState.Simulation || stateMachine.currentState === GameState.Result) sfx.pollBattle(simulation);
  readyWorkerField();
  // what stands where, for the battle's camera, and where the field ends, for the marks of where to place: before there is a battle
  if (stateMachine.currentState === GameState.Placement) { scout?.sight.work(2); if (!headless) fieldEdge.work(3); }
  healthBars.sync(simulation.units);
  syncPolish();
  aimManualCamera();
  stepTitleIntro(real);
  updateManualHud();
  countOut();
  syncMusic();
  syncFirstSteps();
  openLinked();
  if (coveredFor(real) > 0.3) { pace?.rest(); return; }
  hideHeldSelf();
  scene.render();
  showHeldSelf();
  if (document.hidden || setCover || (titleIntro && !titleIntroEl?.classList.contains("lift"))) pace?.rest();
  else pace?.frame(engine.getDeltaTime(), frameWork);
  frameWork = performance.now() - frameBegan;
});

/** How long a page that hides the whole battlefield (the maps, the campaign) has been up, seconds: nothing is drawn under one */
function coveredFor(dt: number): number {
  const covered = mapOverlayEl.classList.contains("visible") || campaignOverlayEl.classList.contains("visible");
  return (covering = covered ? covering + dt : 0);
}

/**
 * The worker's loop: the battle stepped in real time in fixed steps, nothing drawn, and after the steps of each turn every
 * mirrored unit's nodes sent to the page, with the fallen and the soft bodies' poses on them as a drawn frame would have them. The page hands a frame's
 * buffer back when it has written it, and says how many may be on their way at once (mirror/playout.ts): a turn that finds as many still out sends nothing.
 */
function runWorkerLoop(): void {
  const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);
  let last = performance.now(), out = 0, most = 1, outSince = 0, lastBattle = 0, sent = 0, stepMs = 0, packMs = 0, turns = 0, idleMs = 0, timed = 0, poseMs = 0, turnEnd = performance.now();
  const spares: Float32Array[] = [];
  let lastHit: unknown = null, lastAbility: unknown = null;
  /** A log's entries after `last`, found by reference (the logs are ring buffers, as in sfx.ts) */
  const newSince = <T>(log: readonly T[], last: unknown): T[] => {
    if (last === null) return log.slice();
    for (let i = log.length - 1; i >= 0; i--) if (log[i] === last) return log.slice(i + 1);
    return log.slice();
  };
  (self as unknown as { mirrorReturn: (data: Float32Array | undefined, id: number, ahead: number) => void }).mirrorReturn = (data, id, ahead) => {
    if (id === lastBattle) { out = Math.max(0, out - 1); outSince = performance.now(); most = ahead; }
    if (data) spares.push(data);
    if (spares.length > 3) spares.shift();
  };
  const turn = (): void => {
    const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (workerBattleId === 0 || stateMachine.currentState === GameState.Placement) { stepDebt = 0; turnEnd = now; setTimeout(turn, 30); return; }
    if (workerBattleId !== lastBattle) { lastBattle = workerBattleId; out = 0; most = 1; lastHit = null; lastAbility = null; simulation.hitLog.length = 0; simulation.abilityLog.length = 0; }
    // The page has not taken a frame for a while (its tab is hidden): the battle waits for it
    if (out > 0 && now - outSince > MIRROR_HOLD_MS) { stepDebt = 0; turnEnd = now; setTimeout(turn, 30); return; }
    idleMs += now - turnEnd;
    turns++;
    let stepped = 0;
    if (stateMachine.currentState === GameState.Simulation) {
      stepDebt += workerPaused ? 0 : dt * workerRate;
      // One step a turn, so the page's handed-back buffer is seen between any two steps (a racing replay takes up to its rate's worth); more
      // than six turns behind, the rest are let go
      const atOnce = Math.max(1, Math.ceil(workerRate));
      const owed = Math.floor(stepDebt / BATTLE_STEP + STEP_SNAP);
      if (owed > 6 * atOnce) { loopStats.dropped += owed - 6 * atOnce; stepDebt = 6 * atOnce * BATTLE_STEP; }
      const steps = Math.min(owed, atOnce);
      stepDebt -= steps * BATTLE_STEP;
      for (let i = 0; i < steps && stateMachine.currentState === GameState.Simulation; i++) {
        worldTimeSeconds += BATTLE_STEP;
        tick(BATTLE_STEP, worldTimeSeconds);
        stepped++;
      }
      loopStats.steps += stepped;
      stepMs += performance.now() - now;
    } else {
      stepDebt = 0;
      if (!workerResult) { const slow = dt * finaleStep(dt); worldTimeSeconds += slow; tick(slow, worldTimeSeconds); } // (the battle's last step is sent as it is)
    }
    if ((stepped > 0 || stateMachine.currentState === GameState.Result) && out < most && unitMirror && unitMirror.size > 0) {
      const t0 = performance.now();
      const spawns = mirrorSpawns.splice(0);
      if (mirrorBursts.length) mirrorCues.push({ k: "cotton", list: mirrorBursts.splice(0), at: worldTimeSeconds });
      unitMirror.append(placedUnits);
      ragdolls.drawPose();
      const tp = performance.now();
      poseMs += tp - t0;
      const data = unitMirror.pack(spares.pop());
      ragdolls.restorePose();
      const made = sceneMirrorSource!.collect();
      const state = unitMirror.packState();
      const hits = newSince(simulation.hitLog, lastHit), abilities = newSince(simulation.abilityLog, lastAbility);
      lastHit = simulation.hitLog[simulation.hitLog.length - 1] ?? null;
      lastAbility = simulation.abilityLog[simulation.abilityLog.length - 1] ?? null;
      packMs += performance.now() - t0;
      if (out++ === 0) outSince = performance.now();
      sent++;
      const own = self as unknown as { msgMs?: number; dataMs?: number; msgN?: number };
      const timing = { stepMs, packMs, turns, idleMs, floats: data.length, poseMs, timed, msgMs: own.msgMs ?? 0, dataMs: own.dataMs ?? 0, msgN: own.msgN ?? 0, simMs: loopStats.simMs, restMs: loopStats.restMs, ticks: loopStats.ticks };
      post({ type: "frame", id: workerBattleId, spawns, cues: mirrorCues.splice(0), scene: made.events, nodes: made.nodes, mats: made.mats, ps: made.ps, state, hits, abilities, data, worldTime: worldTimeSeconds, steps: loopStats.steps, sent, busy: performance.now() - now, timing }, [data.buffer, state.buffer, ...made.transfer]);
      if (workerResult) { post(workerResult); workerResult = null; }
    }
    turnEnd = performance.now();
    // Behind the clock, the next turn comes at once (a message to itself: a timer of 0 can wait several milliseconds); else at the next step's time
    const wait = BATTLE_STEP * 1000 * (1 - stepDebt / BATTLE_STEP) - (performance.now() - now);
    if (wait > 1) { timed++; setTimeout(turn, wait); } else soon.port2.postMessage(0);
  };
  const soon = new MessageChannel();
  soon.port1.onmessage = turn;
  turn();
}

/**
 * A fallen or expired summon is taken off the field once his cleanup time passes (RuntimeUnit SUMMON_VANISH after a fall, at once when his time
 * runs out), in a puff of smoke: hiding him left his meshes in the scene, and a summoner whose men kept dying (the Void Sovereign's walkers against
 * hoplites) slowed every frame with hundreds of bodies. The ragdolls drop a disposed man's doll themselves.
 */
function removeVanishedSummons(nowSeconds: number): void {
  for (let i = placedUnits.length - 1; i >= 0; i--) {
    const unit = placedUnits[i];
    if (unit.spawnRole !== "summoned" || !unit.isDead || nowSeconds < unit.deathCleanupAt || unit.linkedChildren.length > 0) continue;
    if (unit.body.allMeshes.some((m) => m.isVisible)) visualEffects.spawnSmokePuff(unit.position.add(new Vector3(0, 0.6, 0)));
    simulation.unregisterUnit(unit);
    placedUnits.splice(i, 1);
    unit.dispose();
  }
}

const afterRandom = seededRandom(0xaf7e2);
function tick(dt: number, nowSeconds: number): void {
  if (placementGhost && (stateMachine.currentState !== GameState.Placement || removeMode || placementGhost.unitId !== selectedUnitId)) clearPlacementGhost();
  if (stateMachine.currentState === GameState.Simulation && mirrored) {
    // The battle is the worker's: this side only draws what it sends
    mirrorApply();
    if (director.active) steerReplay(battlePaused ? 0 : engine.getDeltaTime() / 1000);
    else if (!galleryCaptureSession && !manual.unit) camCtrl.followBattle(computeBattleFocus(), dt);
    return;
  }
  if (stateMachine.currentState === GameState.Simulation) {
    // Weapons with weight: the animation aims a blow from Babylon's world matrices, which it refreshes once a drawn frame, so a step with no
    // frame before it aimed from the last frame's. The battle as it is rides that out; a weapon carried on the pose does not, and played
    // another battle at another frame rate. A new render id each step has every matrix asked for worked out afresh.
    if (swings.mode === "body") scene.incrementRenderId();
    const s0 = performance.now();
    simulation.update(dt, nowSeconds);
    const s1 = performance.now();
    projectileSystem.update(dt);
    visualEffects.update(dt);
    loopStats.simMs += s1 - s0; loopStats.restMs += performance.now() - s1; loopStats.ticks++;
    removeVanishedSummons(nowSeconds);
    if (!galleryCaptureSession && !manual.unit) camCtrl.followBattle(computeBattleFocus(), dt);
    checkVictory();
  } else if (stateMachine.currentState === GameState.Result) {
    // The battle is over; the fallen still come to rest, and what was in the air or burning runs out (in the worker, if it was the worker's)
    if (mirrored) mirrorApply();
    else withOwnRandom(() => { simulation.settleFallen(dt, nowSeconds); projectileSystem.coast(dt); visualEffects.update(dt, true); }, afterRandom);
  } else if (stateMachine.currentState === GameState.Placement) {
    // Still update units for idle animation if needed
    for (const unit of placedUnits) {
      unit.update(dt, nowSeconds);
    }
  }
}

window.addEventListener("resize", () => {
  engine.resize();
  // (a phone turned on its side: a field no one has moved about yet is fitted to the window as it is now)
  if (camCtrl.atOpening && stateMachine.currentState === GameState.Placement) lookFromOpening();
});

function renderGameToText(): string {
  return JSON.stringify(buildGameStatePayload());
}

(window as any).render_game_to_text = renderGameToText;
(window as any).advanceTime = advanceSimulationTime;
