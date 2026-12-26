
import { useState } from 'react';
import { Canvas } from '@react-three/fiber';

import Scene from './scene/core/Scene';
import FlightHUD from './ui/hud/FlightHUD';
import InstructionsPanel from './ui/hud/InstructionsPanel';
import CelestialSelectorPanel from './ui/hud/CelestialSelectorPanel';
import TimeWarpPanel from './ui/hud/TimeWarpPanel';
import SeaLevelPanel from './ui/hud/SeaLevelPanel';

export default function App() {
    const [seaLevel, setSeaLevel] = useState(0);
    const [selected, setSelected] = useState('earth');
    const [selectionMode, setSelectionMode] = useState('initial');
    const [shipStarted, setShipStarted] = useState(false);
    const [timeWarp, setTimeWarp] = useState(1);

    const [hud, setHud] = useState({
        telemetry: {
            reference: 'Earth',
            velocity: 0,
            altitude: 0,
            heading: 0,
            pitch: 0,
            isSun: false,
            upLocal: { x: 0, y: 1, z: 0 },
            progradeLocal: { x: 0, y: 0, z: 0 }
        },
        speed: 1,
        direction: 1,
        paused: false,
        nearPlanet: false,
        nearEarth: false
    });

    return (
        <div className="App" style={styles.app}>
            <div style={styles.game}>
                <Canvas
                    style={styles.canvas}
                    shadows
                    gl={{ logarithmicDepthBuffer: true }}
                    camera={{
                        position: [0.5, 0.5, 0],
                        fov: 30,
                        near: 0.000000001,
                        far: 100
                    }}
                >
                    <Scene
                        onHUDUpdate={setHud}
                        seaLevel={seaLevel}
                        selected={selected}
                        onSelected={setSelected}
                        selectionMode={selectionMode}
                        shipStarted={shipStarted}
                        timeWarp={timeWarp}
                        onTimeWarpChange={setTimeWarp}
                        onDirectSelected={bodyName => {
                            setSelected(bodyName);
                            setSelectionMode('direct');
                        }}
                    />
                </Canvas>

                {!shipStarted && (
                    <button
                        type="button"
                        onClick={() => setShipStarted(true)}
                        style={{
                            position: 'absolute',
                            left: 16,
                            bottom: 28,
                            zIndex: 10020,
                            padding: '12px 18px',
                            background: 'rgba(12,22,32,.98)',
                            border: '1px solid #65bfff',
                            borderRadius: 6,
                            color: '#65bfff',
                            fontFamily: 'monospace',
                            fontSize: 12,
                            fontWeight: 'bold',
                            cursor: 'pointer'
                        }}
                    >
                        START SHIP
                    </button>
                )}

                {shipStarted && (
                    <FlightHUD
                        telemetry={hud.telemetry}
                        speed={hud.speed}
                        direction={hud.direction}
                        paused={hud.paused}
                        onStop={() => setShipStarted(false)}
                        nearPlanet={hud.nearPlanet}
                        nearEarth={hud.nearEarth}
                        seaLevel={seaLevel}
                        onSeaLevelChange={setSeaLevel}
                        setTimeWarp={hud.setTimeWarp}
                        selected={selected}
                        onSelected={bodyName => {
                            setSelected(bodyName);
                            setSelectionMode('panel');
                        }}
                    />
                )}

                <TimeWarpPanel
                    speed={timeWarp}
                    nearPlanet={hud.nearPlanet}
                    shipStarted={shipStarted}
                    onChange={setTimeWarp}
                />
                <SeaLevelPanel
                    visible={hud.nearEarth}
                    value={seaLevel}
                    onChange={setSeaLevel}
                />
                <InstructionsPanel />
                <CelestialSelectorPanel
                    selected={selected}
                    onSelect={bodyName => {
                        setSelected(bodyName);
                        setSelectionMode('panel');
                    }}
                />
            </div>
        </div>
    );
}

const styles = {
    app: {
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        backgroundColor: '#000'
    },
    game: {
        position: 'relative',
        flex: 1,
        minHeight: 0,
        width: '100%'
    },
    canvas: {
        display: 'block',
        width: '100%',
        height: '100%'
    }
};
