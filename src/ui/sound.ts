export type SoundName = "chip" | "card" | "win" | "lose";

export interface Sound {
  enabled: boolean;
  /** Liga/desliga e devolve o novo estado. */
  toggle(): boolean;
  play(name: SoundName): void;
}

interface Note {
  frequency: number;
  start: number;
  duration: number;
  type: OscillatorType;
}

const NOTES: Record<SoundName, Note[]> = {
  chip: [{ frequency: 1100, start: 0, duration: 0.05, type: "square" }],
  card: [{ frequency: 240, start: 0, duration: 0.07, type: "triangle" }],
  win: [523, 659, 784].map((frequency, i) => ({ frequency, start: i * 0.1, duration: 0.14, type: "sine" as const })),
  lose: [196, 147].map((frequency, i) => ({ frequency, start: i * 0.14, duration: 0.2, type: "sawtooth" as const })),
};
const VOLUME = 0.06;
const SILENCE = 0.0001;

function scheduleNote(context: AudioContext, note: Note, now: number): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = note.type;
  oscillator.frequency.value = note.frequency;
  gain.gain.setValueAtTime(VOLUME, now + note.start);
  gain.gain.exponentialRampToValueAtTime(SILENCE, now + note.start + note.duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now + note.start);
  oscillator.stop(now + note.start + note.duration);
}

/** Sons curtos gerados pelo navegador (Web Audio): nenhum arquivo de áudio é necessário. */
export function createSound(): Sound {
  const legacy = globalThis as { webkitAudioContext?: typeof AudioContext };
  const AudioCtor: typeof AudioContext | undefined = globalThis.AudioContext ?? legacy.webkitAudioContext;
  let context: AudioContext | undefined;

  return {
    enabled: true,
    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    },
    play(name) {
      if (!this.enabled || !AudioCtor) return;
      context ??= new AudioCtor();
      if (context.state === "suspended") void context.resume();
      for (const note of NOTES[name]) scheduleNote(context, note, context.currentTime);
    },
  };
}
