/** Pronunciation (Web Speech API) + tiny feedback sounds (Web Audio). */
let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = speechSynthesis.getVoices();
  voice =
    voices.find((v) => /en-US/i.test(v.lang) && /Samantha|Google US|Jenny|Aria/i.test(v.name)) ||
    voices.find((v) => /en-US/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null;
  return voice;
}

export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\(.*?\)/g, "").replace("/", " or "));
  u.lang = "en-US";
  u.rate = 0.9;
  const v = voice ?? pickVoice();
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

let ctx: AudioContext | null = null;
function tone(freqs: number[], dur = 0.09, type: OscillatorType = "sine", gain = 0.07) {
  try {
    ctx = ctx ?? new AudioContext();
    let t = ctx.currentTime;
    for (const f of freqs) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur);
      t += dur * 0.8;
    }
  } catch {
    /* audio not available */
  }
}

export const sfx = {
  correct: () => tone([660, 880], 0.1, "triangle"),
  wrong: () => tone([220, 180], 0.14, "sawtooth", 0.04),
  win: () => tone([523, 659, 784, 1046], 0.12, "triangle"),
  tick: () => tone([1200], 0.03, "square", 0.02),
};
