/**
 * Screenshot to Anything: read screenshots of business software read-only, turn what a reader saw into
 * evidence, draft a Clone Everything business document with the questions only a person can answer, and
 * gate the build on that person's confirmation. The app is then built on OpenSilk by Clone Everything.
 *
 * Deterministic and offline: nothing here calls a model or the network. The reading itself (vision) is done by
 * the user's coding agent, an OCR tool or a person, and handed in as `observations` (contracts/observations.schema.json).
 *
 * @module
 */
export { VERSION } from './src/version.ts';
export { probe, RefusedError, DEFAULT_LIMITS } from './src/image/probe.ts';
export type { ImageInfo, ImageLimits, ImageType } from './src/image/probe.ts';
export { inspect, sourceChanges, coverageOf } from './src/inspect/inspect.ts';
export type { Manifest, ManifestImage, CaptureProfile, Coverage, InspectResult, InspectOptions } from './src/inspect/inspect.ts';
export { parseNotes, NOTES_TEMPLATE, STATES } from './src/inspect/notes.ts';
export type { CaptureNotes, NoteRow, CaptureState, DataKind } from './src/inspect/notes.ts';
export { redact, confirmRedaction } from './src/redact/redact.ts';
export type { RedactionPlan, RedactionReport } from './src/redact/redact.ts';
export { extract } from './src/evidence/extract.ts';
export type { Observations, Region, Evidence, EvidenceFile, Screen, ScreenMap, Workflow, Transition, Hypothesis, AuditReport, AuditFinding, ContextPack, Extraction, Status } from './src/evidence/extract.ts';
export { parseNum, typeOf, masterOf, entityTitle, instructionLike, sensitiveKind } from './src/evidence/values.ts';
export type { ValueType } from './src/evidence/values.ts';
export { draft, draftBusinessDoc, BLOCKING } from './src/draft/draft.ts';
export type { Draft, Question, Impact, Traceability, TraceLink, UiSpec } from './src/draft/draft.ts';
export { gate, spec, confirm, confirmCode, parseQuestions, hashes, traceFromDoc } from './src/gate/gate.ts';
export type { GateResult, GateFinding, Confirmation, SpecResult } from './src/gate/gate.ts';
export { verify, parseJUnit } from './src/verify/verify.ts';
export type { VerificationReport, VerifyStatus, VerifyMap, VerifyOptions, CoverageItem, TestCase } from './src/verify/verify.ts';
export { validate, loadSchema } from './src/schema.ts';
