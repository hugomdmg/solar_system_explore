import { useState } from 'react';
import planets from '../../data/data_planets';

const planetsList = planets.filter(body => !body.parent);
const moons = planets.filter(body => body.parent);

function BodyButton({ body, selected, onSelect }) {
    const active = selected === body.name;

    return (
        <button
            onClick={() => onSelect(body.name)}
            style={{
                width: '100%',
                textAlign: 'left',
                padding: '7px 8px',
                marginBottom: 3,
                border: `1px solid ${active ? '#65bfff' : '#405365'}`,
                borderRadius: 4,
                background: active ? 'rgba(101,191,255,.18)' : 'transparent',
                color: active ? '#65bfff' : '#dce8f5',
                fontFamily: 'monospace',
                fontSize: 10,
                cursor: 'pointer'
            }}
        >
            {body.name.toUpperCase()}
        </button>
    );
}

export default function CelestialSelectorPanel({ selected, onSelect }) {
    const [open, setOpen] = useState(false);

    const section = (title, bodies) => (
        <div style={{ marginBottom: 12 }}>
            <div style={{
                color: '#65bfff',
                fontSize: 10,
                fontWeight: 'bold',
                letterSpacing: 1.2,
                marginBottom: 5
            }}>
                {title}
            </div>
            {bodies.map(body => (
                <BodyButton
                    key={body.name}
                    body={body}
                    selected={selected}
                    onSelect={onSelect}
                />
            ))}
        </div>
    );

    return (
        <div style={{
            position: 'fixed',
            right: 16,
            top: 16,
            zIndex: 10000,
            width: 'min(235px, calc(100vw - 32px))',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            fontFamily: 'monospace',
            color: 'white',
            pointerEvents: 'auto'
        }}>
            <button
                onClick={() => setOpen(value => !value)}
                type="button"
                style={{
                    alignSelf: 'flex-end',
                    padding: '10px 16px',
                    background: 'rgba(12,22,32,.98)',
                    border: '1px solid #405365',
                    borderRadius: 6,
                    color: '#65bfff',
                    fontFamily: 'monospace',
                    fontSize: 11,
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    marginBottom: 8
                }}
            >
                {open ? '− CLOSE SELECTOR' : '+ CELESTIAL BODIES'}
            </button>

            {open && (
                <div style={{
                    maxHeight: 'calc(100dvh - 85px)',
                    overflowY: 'auto',
                    padding: 14,
                    boxSizing: 'border-box',
                    background: 'rgba(12,22,32,.97)',
                    border: '1px solid #405365',
                    borderRadius: 8,
                    boxShadow: '0 4px 12px #000b'
                }}>
                    {section('PLANETS', planetsList)}
                    {section('MOONS', moons)}
                </div>
            )}
        </div>
    );
}
