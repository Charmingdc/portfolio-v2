let audioCtx: AudioContext | null = null;

/** Short UI click generated with the Web Audio API — no audio files. */
export function playClickSound() {
	try {
		const Ctor =
			window.AudioContext ??
			(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!Ctor) return;
		audioCtx ??= new Ctor();
		if (audioCtx.state === 'suspended') void audioCtx.resume();

		const start = audioCtx.currentTime;
		const osc = audioCtx.createOscillator();
		const gain = audioCtx.createGain();
		osc.type = 'triangle';
		osc.frequency.setValueAtTime(920, start);
		osc.frequency.exponentialRampToValueAtTime(480, start + 0.05);
		gain.gain.setValueAtTime(0.12, start);
		gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
		osc.connect(gain).connect(audioCtx.destination);
		osc.start(start);
		osc.stop(start + 0.07);
	} catch {
		// Audio unavailable (e.g. no gesture yet) — clicks stay silent.
	}
}
