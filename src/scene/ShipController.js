
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';

import Shot from './Shot';
import ShipModel from './ShipModel';

export default function ShipController({
    ship,
    ships = [],
    bodies = [],
    explore,
    paused = false,
    timeScale = 86400
}) {
    const { camera } = useThree();

    const keys = useRef(new Set());
    const cooldown = useRef(0);

    const [shots, setShots] = useState([]);
    const [points, setPoints] = useState(() => ship.getPoints());

    // Configuración inicial de cámara
    useEffect(() => {
        camera.near = 0.000000001;
        camera.far = 100;
        camera.updateProjectionMatrix();
    }, [camera]);

    // Controles de teclado
    useEffect(() => {
        const down = e => keys.current.add(e.key.toLowerCase());
        const up = e => keys.current.delete(e.key.toLowerCase());
        const clear = () => keys.current.clear();

        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', clear);

        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
            window.removeEventListener('blur', clear);
        };
    }, []);

    // Disparar
    const fire = () => {
        const { direction, position, velocity } = ship;

        const length = Math.hypot(
            direction.x,
            direction.y,
            direction.z
        );

        if (!length) return;

        const shotSpeed = 0.00001;
        const offset = 0.0000001;

        setShots(current => [
            ...current,
            {
                id: `${Date.now()}-${Math.random()}`,

                position: {
                    x: position.x + direction.x / length * offset,
                    y: position.y + direction.y / length * offset,
                    z: position.z + direction.z / length * offset
                },

                velocity: {
                    x: direction.x / length * shotSpeed + velocity.vx,
                    y: direction.y / length * shotSpeed + velocity.vy,
                    z: direction.z / length * shotSpeed + velocity.vz
                },

                life: 5
            }
        ]);
    };

    useFrame((_, delta) => {
        const pressed = keys.current;

        // Controles de vuelo y cámara
        if (explore) {
            const frame = delta * 60;

            if (pressed.has('a')) ship.rotateYAxis(frame);
            if (pressed.has('d')) ship.rotateYAxis(-frame);

            if (pressed.has('w')) ship.rotateZAxis(frame);
            if (pressed.has('s')) ship.rotateZAxis(-frame);

            if (pressed.has('q')) ship.rotateXAxis(-frame);
            if (pressed.has('e')) ship.rotateXAxis(frame);

            if (pressed.has('r')) ship.accelerate(delta);
            if (pressed.has('f')) ship.break(delta);

            cooldown.current -= delta;

            if (pressed.has('p') && cooldown.current <= 0) {
                fire();
                cooldown.current = 0.25;
            }

            camera.position.set(
                ship.view.x,
                ship.view.y,
                ship.view.z
            );

            camera.up.set(
                ship.R.uy.x,
                ship.R.uy.y,
                ship.R.uy.z
            );

            camera.lookAt(
                ship.position.x,
                ship.position.y,
                ship.position.z
            );
        }

        // Física de la nave
        if (!paused) {
            const simDelta = delta * timeScale;

            const MAX_STEP = 300;
            const MAX_SUBSTEPS = 100;

            const steps = Math.min(
                Math.max(1, Math.ceil(Math.abs(simDelta) / MAX_STEP)),
                MAX_SUBSTEPS
            );

            const dt = simDelta / steps;

            for (let i = 0; i < steps; i++) {
                ship.applyGravity(bodies, dt);
                ship.moveShip(dt);
            }
        }

        // Actualizar trayectoria
        setPoints(ship.getPoints());
    });

    return (
        <>
            {/* Modelo 3D de nuestra nave */}
            <ShipModel ship={ship} />

            {/* Trayectoria de la nave */}
            <Line
                points={points}
                color="skyblue"
                lineWidth={2}
            />

            {/* Otras naves */}
            {ships
                .filter(s => s.userId !== ship.userId)
                .map(s => (
                    <Line
                        key={s.userId}
                        points={s.getPoints()}
                        color="skyblue"
                        lineWidth={2}
                    />
                ))}

            {/* Disparos */}
            {shots.map(shot => (
                <Shot
                    key={shot.id}
                    shot={shot}
                    onRemove={id =>
                        setShots(current =>
                            current.filter(s => s.id !== id)
                        )
                    }
                />
            ))}
        </>
    );
}
