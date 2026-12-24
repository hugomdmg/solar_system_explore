import { useState } from 'react';

const LEVELS = [1, 5, 10, 50, 100, 1000, 10000, 100000, 1000000];

const panel = {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 270,
    background: 'rgba(8,15,25,.75)',
    border: '1px solid #345',
    borderRadius: 4,
    padding: 10,
    color: '#d8e5ef',
    font: '10px Arial',
    pointerEvents: 'auto'
};

export default function TimeWarpPanel({
    speed = 1,
    nearPlanet = false,
    shipStarted = false,
    onChange
}) {
    const [open, setOpen] = useState(true);
    const max = shipStarted && nearPlanet
        ? 1000
        : shipStarted
            ? 100000
            : 1000000;
    const levels = LEVELS.filter(level => level <= max);
    const index = levels.indexOf(Math.min(speed, max));

    return (
        <div style={panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>
                    TIME WARP
                    <button
                        type="button"
                        onClick={() => setOpen(value => !value)}
                        style={{ marginLeft: 8, background: 'transparent', border: 0, color: '#65bfff', cursor: 'pointer' }}
                    >
                        {open ? '−' : '+'}
                    </button>
                </span>
                <b>{Math.min(speed, max).toLocaleString()}x</b>
            </div>
            {open && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                        type="button"
                        disabled={index <= 0}
                        onClick={() => onChange?.(levels[index - 1])}
                        style={{ background: 'transparent', border: 0, color: '#b8cbd9', fontSize: 21, cursor: 'pointer' }}
                    >
                        ‹
                    </button>
                    {LEVELS.map(level => (
                        <button
                            key={level}
                            type="button"
                            disabled={level > max}
                            onClick={() => onChange?.(level)}
                            style={{
                                background: level === speed ? 'rgba(90,155,200,.35)' : 'transparent',
                                border: 0,
                                color: level === speed ? 'white' : '#8fa6b9',
                                opacity: level > max ? .2 : 1,
                                fontSize: 9,
                                padding: 4,
                                cursor: 'pointer'
                            }}
                        >
                            {level >= 1000000
                                ? `${level / 1000000}m`
                                : level >= 1000
                                    ? `${level / 1000}k`
                                    : level}
                        </button>
                    ))}
                    <button
                        type="button"
                        disabled={index < 0 || index === levels.length - 1}
                        onClick={() => onChange?.(levels[index + 1])}
                        style={{ background: 'transparent', border: 0, color: '#b8cbd9', fontSize: 21, cursor: 'pointer' }}
                    >
                        ›
                    </button>
                </div>
            )}
        </div>
    );
}
