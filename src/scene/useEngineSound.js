import { useCallback, useEffect, useRef } from 'react';

export default function useEngineSound() {
    const audio = useRef(null);

    const stop = useCallback(() => {
        if (!audio.current) return;

        const sound = audio.current;
        audio.current = null;
        sound.gain.gain.setTargetAtTime(0, sound.ctx.currentTime, .05);
        sound.osc.stop(sound.ctx.currentTime + .2);
        sound.osc.onended = () => sound.ctx.close();
    }, []);

    const start = useCallback(() => {
        if (audio.current) return;

        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.value = 75;
        gain.gain.value = 0;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        gain.gain.setTargetAtTime(.2, ctx.currentTime, .08);
        audio.current = { ctx, osc, gain };
        ctx.resume();
    }, []);

    const setEngineSound = useCallback(on => {
        if (on) start();
        else stop();
    }, [start, stop]);

    useEffect(() => stop, [stop]);

    return setEngineSound;
}
