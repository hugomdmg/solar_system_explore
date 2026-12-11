import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';

export default function ShipController({ ship, ships = [], explore }) {
    const { camera } = useThree();

    const keys = useRef(new Set());
    const [points, setPoints] = useState(() => ship.getPoints());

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

        if (pressed.has('r')) {
            ship.accelerate(delta);
        }

        if (pressed.has('f')) {
            ship.break(delta);
        }

        ship.moveShip(delta);

        camera.position.set(
            ship.view.x,
            ship.view.y + 0.01,
            ship.view.z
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
        </>
    );
}