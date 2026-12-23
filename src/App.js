
import { useState } from 'react';
import { Canvas } from '@react-three/fiber';

import Scene from './scene/core/Scene';
import FlightHUD from './ui/hud/FlightHUD';

export default function App() {
    const [seaLevel, setSeaLevel] = useState(0);
    const [selected, setSelected] = useState('earth');
    const [selectionMode, setSelectionMode] = useState('initial');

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
                        near: 0.00001,
                        far: 100
                    }}
                >
                    <Scene
                        onHUDUpdate={setHud}
                        seaLevel={seaLevel}
                        selected={selected}
                        onSelected={setSelected}
                        selectionMode={selectionMode}
                        onDirectSelected={bodyName => {
                            setSelected(bodyName);
                            setSelectionMode('direct');
                        }}
                    />
                </Canvas>

                <FlightHUD
                    telemetry={hud.telemetry}
                    speed={hud.speed}
                    direction={hud.direction}
                    paused={hud.paused}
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
