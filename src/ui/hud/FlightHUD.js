
import { useState } from 'react';
import NavBall from './NavBall';

const panel = {
    position: 'absolute',
    background: 'rgba(8,15,25,.75)',
    border: '1px solid #345',
    borderRadius: 4,
    padding: 10,
    color: '#d8e5ef',
    font: '10px Arial',
    pointerEvents: 'auto'
};

const btn = {
    background: 'transparent',
    border: 0,
    color: '#b8cbd9',
    cursor: 'pointer'
};

const fmt = v => Number.isFinite(v)
    ? v.toLocaleString('en-US', { maximumFractionDigits: 1 })
    : '0.0';

export default function FlightHUD({
    telemetry = {},
    speed = 1,
    paused = false,
    onStop
}) {
    const [open, setOpen] = useState(true);

    const row = (name, value) => (
        <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: 4
        }}>
            <span style={{ color: '#8198aa' }}>{name}</span>
            <b>{value}</b>
        </div>
    );

    return (
        <div style={{
            position: 'absolute',
            inset: 0,
            zIndex: 10,
            pointerEvents: 'none'
        }}>
            {/* FLIGHT INSTRUMENTS */}
            <div style={{
                ...panel,
                left: 16,
                bottom: 16,
                width: 245
            }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between'
                }}>
                    <b style={{ color: '#6f91aa' }}>
                        FLIGHT INSTRUMENTS
                    </b>

                    <button
                        style={btn}
                        onClick={() => setOpen(!open)}
                    >
                        {open ? '−' : '+'}
                    </button>
                </div>

                <div style={{
                    maxHeight: open ? 500 : 0,
                    opacity: open ? 1 : 0,
                    overflow: 'hidden',
                    transform: open
                        ? 'translateY(0)'
                        : 'translateY(-8px)',
                    transition: 'all .3s ease'
                }}>
                    <p style={{ color: '#6f91aa' }}>TELEMETRY</p>

                    {row('REFERENCE', telemetry.reference || 'SPACE')}
                    {row('VELOCITY', `${fmt(telemetry.velocity)} km/s`)}
                    {row('ALTITUDE', `${fmt(telemetry.altitude)} km`)}
                    {row('HEADING', `${fmt(telemetry.heading)}°`)}
                    {row('PITCH', `${fmt(telemetry.pitch)}°`)}

                    {row(
                        'FLIGHT STATUS',
                        <span style={{
                            color: paused ? '#e5ad58' : '#80d6a0'
                        }}>
                            {paused ? 'PAUSED' : 'ACTIVE'}
                        </span>
                    )}

                    <button
                        type="button"
                        onClick={onStop}
                        style={{
                            width: '100%',
                            marginTop: 6,
                            padding: '7px 8px',
                            background: 'rgba(120,30,30,.25)',
                            border: '1px solid #a54',
                            borderRadius: 4,
                            color: '#ff7777',
                            fontFamily: 'monospace',
                            fontSize: 10,
                            fontWeight: 'bold',
                            cursor: 'pointer'
                        }}
                    >
                        STOP SHIP
                    </button>

                    <p style={{
                        color: '#6f91aa',
                        borderTop: '1px solid #345',
                        paddingTop: 9
                    }}>
                        NAVIGATION
                    </p>

                    <NavBall {...{
                        upLocal: telemetry.upLocal,
                        progradeLocal: telemetry.progradeLocal,
                        targetLocal: telemetry.targetLocal,
                        referenceName: telemetry.reference || 'SPACE'
                    }} />
                </div>
            </div>

        </div>
    );
}
