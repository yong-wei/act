/* tslint:disable */
/* eslint-disable */

export class VesselSimulationSession {
    free(): void;
    [Symbol.dispose](): void;
    advance(seconds: number, input_json: string): string;
    advanceCompact(seconds: number, input_json: string): string;
    constructor(configuration_json: string);
    read(): string;
    reset(): void;
    restore(snapshot: string): void;
    setPaused(paused: boolean): void;
    snapshot(): string;
    static withPackAndWaveTables(configuration_json: string, pack_bundle_json: string, first_metadata: string, first_bytes: Uint8Array, second_metadata: string, second_bytes: Uint8Array): VesselSimulationSession;
    static withPackBytesAndWaveTables(configuration_json: string, pack_bundle_bytes: Uint8Array, first_metadata: string, first_bytes: Uint8Array, second_metadata: string, second_bytes: Uint8Array): VesselSimulationSession;
    static withWaveTables(configuration_json: string, first_metadata: string, first_bytes: Uint8Array, second_metadata: string, second_bytes: Uint8Array): VesselSimulationSession;
}

export function compute_analysis(request_json: string): string;

export function compute_nonlinear_analysis(request_json: string): string;

export function compute_rl_training(request_json: string): string;

export function compute_simulation_step(request_json: string): string;

export function compute_virtual_simulation_step(request_json: string): string;

export function replay_odyssey_run(request_json: string): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_vesselsimulationsession_free: (a: number, b: number) => void;
    readonly compute_analysis: (a: number, b: number, c: number) => void;
    readonly compute_nonlinear_analysis: (a: number, b: number, c: number) => void;
    readonly compute_rl_training: (a: number, b: number, c: number) => void;
    readonly compute_simulation_step: (a: number, b: number, c: number) => void;
    readonly compute_virtual_simulation_step: (a: number, b: number, c: number) => void;
    readonly replay_odyssey_run: (a: number, b: number, c: number) => void;
    readonly vesselsimulationsession_advance: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly vesselsimulationsession_advanceCompact: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly vesselsimulationsession_new: (a: number, b: number, c: number) => void;
    readonly vesselsimulationsession_read: (a: number, b: number) => void;
    readonly vesselsimulationsession_reset: (a: number, b: number) => void;
    readonly vesselsimulationsession_restore: (a: number, b: number, c: number, d: number) => void;
    readonly vesselsimulationsession_setPaused: (a: number, b: number) => void;
    readonly vesselsimulationsession_snapshot: (a: number, b: number) => void;
    readonly vesselsimulationsession_withPackAndWaveTables: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => void;
    readonly vesselsimulationsession_withPackBytesAndWaveTables: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => void;
    readonly vesselsimulationsession_withWaveTables: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => void;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_export: (a: number, b: number) => number;
    readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_export3: (a: number, b: number, c: number) => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
