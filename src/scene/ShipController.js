
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';

import Shot from './Shot';

export default function ShipController({ ship, ships = [], explore }) {
    const { camera } = useThree();

    const keys = useRef(new Set());
    const cooldown = useRef(0);

    const [points, setPoints] = useState(() => ship.getPoints());
    const [shots, setShots] = useState([]);

    const removeShot = id => {
        setShots(current => current.filter(s => s.id !== id));
    };

    const fire = () => {
        const direction = ship.direction;
        const length = Math.hypot(
            direction.x,
            direction.y,
            direction.z
        );

        if (!length) return;

        const velocity = {
            x: direction.x / length * 0.3 + ship.velocity.vx,
            y: direction.y / length * 0.3 + ship.velocity.vy,
            z: direction.z / length * 0.3 + ship.velocity.vz
        };

        setShots(current => [
            ...current,
            {
                id: `${Date.now()}-${Math.random()}`,
                position: { ...ship.position },
                velocity,
                life: 5
            }
        ]);
    };

    useEffect(() => {
        const down = e => {
            const key = e.key.toLowerCase();

            if (key === 'p' && !keys.current.has('p')) {
                // Se procesa el disparo en useFrame.
            }

            keys.current.add(key);
        };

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

    useFrame((_, delta) => {
        if (!explore) return;

        const pressed = keys.current;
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

        ship.moveShip(delta);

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

        setPoints(ship.getPoints());
    });

    return (
        <>
            <Line points={points} color="skyblue" lineWidth={2} />

            {ships.map(s => (
                s.userId !== ship.userId && (
                    <Line
                        key={s.userId}
                        points={s.getPoints()}
                        color="skyblue"
                        lineWidth={2}
                    />
                )
            ))}

            {shots.map(shot => (
                <Shot
                    key={shot.id}
                    shot={shot}
                    onRemove={removeShot}
                />
            ))}
        </>
    );
}
