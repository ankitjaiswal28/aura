// @flow
// Codegen reads this file to build the Kotlin interface (package.json codegenConfig).
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  start(): Promise<void>;
  // The recording as base64 m4a.
  stop(): Promise<string>;
  cancel(): void;
  // Loudness since the last call, 0 to 1.
  getLevel(): Promise<number>;
  // Queues a base64 WAV; resolves when it has played or was stopped.
  play(sound: string): Promise<void>;
  stopPlayback(): void;
}

export default (TurboModuleRegistry.getEnforcing<Spec>('AuraAudio'): Spec);
