
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import Shot from './Shot';


function ShipVisual({ ship, color = 'skyblue' }) {
    const group = useRef();

    // Los puntos son locales: no incluyen la posición ni la rotación.
    const points = useMemo(
        () => ship.shape.map(p => [p.x, p.y, p.z]),
        [ship]
    );

    const matrix = useMemo(() => new THREE.Matrix4(), []);
    const x = useMemo(() => new THREE.Vector3(), []);
    const y = useMemo(() => new THREE.Vector3(), []);
    const z = useMemo(() => new THREE.Vector3(), []);

    useFrame(() => {
        if (!group.current) return;

        const { position, R } = ship;

        // Traslación física de la nave.
        group.current.position.set(
            position.x,
            position.y,
            position.z
        );

        // Orientación de la nave.
        x.set(R.ux.x, R.ux.y, R.ux.z);
        y.set(R.uy.x, R.uy.y, R.uy.z);
        z.set(R.uz.x, R.uz.y, R.uz.z);

        matrix.makeBasis(x, y, z);
        group.current.quaternion.setFromRotationMatrix(matrix);
    });

    return (
        <group ref={group}>
            <Line
                points={points}
                color={color}
                lineWidth={2}
            />
        </group>
    );
}

export default function ShipController({ ship, ships = [], bodies = [], explore,
    paused = false,
    timeScale = 86400
}) {

    const { camera } = useThree();

    useEffect(() => {
        camera.near = 0.0000001;
        camera.far = 100;
        camera.updateProjectionMatrix();
    }, [camera]);

    const keys = useRef(new Set());
    const cooldown = useRef(0);

    const [shots, setShots] = useState([]);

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

    const fire = () => {
        const { direction, position, velocity } = ship;
        const length = Math.hypot(direction.x, direction.y, direction.z);

        if (!length) return;

        setShots(current => [
            ...current,
            {
                id: `${Date.now()}-${Math.random()}`,
                position: { ...position },
                velocity: {
                    x: direction.x / length * 0.3 + velocity.vx,
                    y: direction.y / length * 0.3 + velocity.vy,
                    z: direction.z / length * 0.3 + velocity.vz
                },
                life: 5
            }
        ]);
    };

    useFrame((_, delta) => {
        const pressed = keys.current;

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

            camera.near = 0.000000001;
camera.far = 100;
camera.updateProjectionMatrix();

camera.position.set(ship.view.x, ship.view.y, ship.view.z);
camera.up.set(ship.R.uy.x, ship.R.uy.y, ship.R.uy.z);
camera.lookAt(
    ship.position.x,
    ship.position.y,
    ship.position.z
);

            camera.position.set(ship.view.x, ship.view.y, ship.view.z);
            camera.up.set(ship.R.uy.x, ship.R.uy.y, ship.R.uy.z);
            camera.lookAt(ship.position.x, ship.position.y, ship.position.z);
        }

        // Física sincronizada con los planetas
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

    });
    return (
        <>
            <ShipVisual ship={ship} />

            {ships
                .filter(s => s.userId !== ship.userId)
                .map(s => (
                    <ShipVisual
                        key={s.userId}
                        ship={s}
                    />
                ))}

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
