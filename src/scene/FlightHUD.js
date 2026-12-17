import { useState } from 'react';
import NavBall from './NavBall';
import InstructionsPanel from './InstructionsPanel';

const LEVELS = [1, 5, 10, 50, 100, 1000, 10000, 100000];
const panel = {
    position: 'absolute', background: 'rgba(8,15,25,.75)',
    border: '1px solid #345', borderRadius: 4, padding: 10,
    color: '#d8e5ef', font: '10px Arial', pointerEvents: 'auto'
};
const btn = { background: 'transparent', border: 0, color: '#b8cbd9', cursor: 'pointer' };
const fmt = v => Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: 1 }) : '0.0';

export default function FlightHUD({
    telemetry = {}, speed = 1, paused = false,
    nearPlanet = false, onTimeWarpChange, setTimeWarp
}) {
    const [open, setOpen] = useState(true);
    const change = onTimeWarpChange || setTimeWarp;
    const max = nearPlanet ? 1000 : 100000;
    const levels = LEVELS.filter(v => v <= max);
    const index = levels.indexOf(Math.min(speed, max));
    const row = (name, value) => (
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: 4 }}>
            <span style={{ color: '#8198aa' }}>{name}</span><b>{value}</b>
        </div>
    );

    return <div style={{ position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none' }}>
        <div style={{ ...panel, top: 16, left: 16, width: 270 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                TIME WARP <b>{Math.min(speed, max).toLocaleString()}x</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button style={{ ...btn, fontSize: 21 }} disabled={index <= 0} onClick={() => change?.(levels[index - 1])}>‹</button>
                {LEVELS.map(v => <button key={v} disabled={v > max} onClick={() => change?.(v)}
                    style={{
                        ...btn, fontSize: 9, padding: 4, opacity: v > max ? .2 : 1,
                        color: v === speed ? 'white' : '#8fa6b9',
                        background: v === speed ? 'rgba(90,155,200,.35)' : 'transparent'
                    }}>
                    {v >= 1000 ? `${v / 1000}k` : v}
                </button>)}
                <button style={{ ...btn, fontSize: 21 }} disabled={index < 0 || index === levels.length - 1}
                    onClick={() => change?.(levels[index + 1])}>›</button>
            </div>
            {nearPlanet && <small style={{ color: '#e6ad63' }}>PLANETARY PROXIMITY · MAX 1000x</small>}
        </div>

        <div style={{ ...panel, left: 16, bottom: 16, width: 245 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <b style={{ color: '#6f91aa' }}>FLIGHT INSTRUMENTS</b>
                <button style={btn} onClick={() => setOpen(!open)}>{open ? '−' : '+'}</button>
            </div>
            <div style={{
                maxHeight: open ? 500 : 0, opacity: open ? 1 : 0,
                overflow: 'hidden', transform: open ? 'translateY(0)' : 'translateY(-8px)',
                transition: 'all .3s ease'
            }}>
                <p style={{ color: '#6f91aa' }}>TELEMETRY</p>
                {row('REFERENCE', telemetry.reference || 'SPACE')}
                {row('VELOCITY', `${fmt(telemetry.velocity)} km/s`)}
                {row('ALTITUDE', `${fmt(telemetry.altitude)} km`)}
                {row('HEADING', `${fmt(telemetry.heading)}°`)}
                {row('PITCH', `${fmt(telemetry.pitch)}°`)}
                {row('FLIGHT STATUS', <span style={{ color: paused ? '#e5ad58' : '#80d6a0' }}>{paused ? 'PAUSED' : 'ACTIVE'}</span>)}
                <p style={{ color: '#6f91aa', borderTop: '1px solid #345', paddingTop: 9 }}>NAVIGATION</p>
                <NavBall {...{
                    upLocal: telemetry.upLocal,
                    progradeLocal: telemetry.progradeLocal,
                    targetLocal: telemetry.targetLocal,
                    referenceName: telemetry.reference || 'SPACE'
                }} />
            </div>
        </div>
                <InstructionsPanel />
    </div>;
}
