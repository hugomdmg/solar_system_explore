
import { useState } from 'react';

const sections = [
    {
        title: 'SYSTEM CONTROLS',
        color: '#65bfff',
        controls: [
            ['T', 'EXPLORE', 'Modo exploración'],
            ['SPACE', 'PAUSE', 'Pausar / Reanudar'],
            ['X', 'WARP +', 'Aumentar velocidad temporal'],
            ['Z', 'WARP -', 'Reducir velocidad temporal'],
            ['P', 'FIRE', 'Disparar']
        ]
    },
    {
        title: 'FLIGHT CONTROLS',
        color: '#ffe45c',
        controls: [
            ['W / S', 'PITCH', 'Inclinar nave'],
            ['A / D', 'YAW', 'Girar nave'],
            ['Q / E', 'ROLL', 'Rotar nave']
        ]
    },
    {
        title: 'PROPULSION',
        color: '#65ff9a',
        controls: [
            ['R', 'THRUST', 'Acelerar motores'],
            ['F', 'BRAKE', 'Frenar nave']
        ]
    }
];

function ControlRow({ control, color }) {
    const [key, action, description] = control;

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '6px 0'
        }}>
            <div style={{
                minWidth: 48,
                padding: '5px 3px',
                textAlign: 'center',
                background: '#263746',
                border: '1px solid #53677a',
                borderRadius: 4,
                color,
                fontSize: 10,
                fontWeight: 'bold'
            }}>
                {key}
            </div>

            <div>
                <div style={{
                    color,
                    fontSize: 9,
                    fontWeight: 'bold',
                    letterSpacing: 1
                }}>
                    {action}
                </div>

                <div style={{
                    color: '#dce8f5',
                    fontSize: 10,
                    marginTop: 2
                }}>
                    {description}
                </div>
            </div>
        </div>
    );
}

export default function InstructionsPanel() {
    const [open, setOpen] = useState(false);


    return (
        <div style={{
            position: 'fixed',
            right: 16,
            bottom: 16,
            zIndex: 10000,
            width: 'min(235px, calc(100vw - 32px))',
            maxHeight: 'calc(100dvh - 32px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            fontFamily: 'monospace',
            color: 'white',
            pointerEvents: 'auto'
        }}>

            {/* BOTÓN SIEMPRE VISIBLE */}
            <button
                onClick={() => setOpen(prev => !prev)}
                style={{
                    alignSelf: 'flex-end',
                    flexShrink: 0,
                    padding: '10px 16px',
                    background: 'rgba(12, 22, 32, .98)',
                    border: '1px solid #405365',
                    borderRadius: 6,
                    color: '#65bfff',
                    fontFamily: 'monospace',
                    fontSize: 11,
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    marginBottom: 8,
                    boxShadow: '0 4px 12px #000b'
                }}
            >
                {open ? '− CLOSE MANUAL' : '+ INSTRUCTIONS'}
            </button>

            {/* PANEL CON SCROLL */}
            {open && (
                <div style={{
                    minHeight: 0,
                    maxHeight: 'calc(100dvh - 85px)',
                    overflowY: 'auto',
                    overscrollBehavior: 'contain',
                    boxSizing: 'border-box',
                    padding: 14,
                    background: 'rgba(12, 22, 32, .97)',
                    border: '1px solid #405365',
                    borderRadius: 8,
                    boxShadow: '0 4px 12px #000b',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#53677a transparent'
                }}>

                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <span style={{
                            fontSize: 13,
                            fontWeight: 'bold',
                            letterSpacing: 1.5
                        }}>
                            FLIGHT MANUAL
                        </span>

                        <span style={{
                            fontSize: 9,
                            color: '#65ff9a'
                        }}>
                            ● ONLINE
                        </span>
                    </div>

                    <div style={{
                        fontSize: 9,
                        color: '#65bfff',
                        marginTop: 5,
                        letterSpacing: 1
                    }}>
                        SPACECRAFT CONTROL SYSTEM
                    </div>

                    <div style={{
                        height: 1,
                        background: '#405365',
                        margin: '12px 0'
                    }} />

                    {sections.map(section => (
                        <div key={section.title}
                            style={{ marginBottom: 12 }}>

                            <div style={{
                                color: section.color,
                                fontSize: 10,
                                fontWeight: 'bold',
                                letterSpacing: 1.2,
                                marginBottom: 5
                            }}>
                                {section.title}
                            </div>

                            {section.controls.map(control => (
                                <ControlRow
                                    key={control[0]}
                                    control={control}
                                    color={section.color}
                                />
                            ))}
                        </div>
                    ))}

                    <div style={{
                        borderTop: '1px solid #405365',
                        paddingTop: 10
                    }}>
                        <div style={{
                            color: '#ff6666',
                            fontSize: 10,
                            fontWeight: 'bold'
                        }}>
                            ⚠ FLIGHT WARNING
                        </div>

                        <p style={{
                            color: '#b9c9d8',
                            fontSize: 9,
                            lineHeight: 1.5,
                            marginBottom: 0
                        }}>
                            Avoid collisions with celestial bodies.
                            Impact will destroy the spacecraft and
                            restart the simulation.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );

}
