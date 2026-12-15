
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const particles = Array.from({ length: 24 }, (_, i) => {
    const y = 1 - 2 * i / 23;
    const a = i * 2.4;
    const r = Math.sqrt(1 - y * y);

    return [Math.cos(a) * r, y, Math.sin(a) * r];
});

export default function Explosion({ position, size = 5e-11 }) {
    const refs = useRef([]);
    const elapsed = useRef(0);

    useFrame((_, dt) => {
        elapsed.current = Math.min(elapsed.current + dt, 1.5);

        const t = elapsed.current / 1.5;
        const burst = 1 - Math.exp(-t * 12);

        refs.current.forEach((obj, i) => {
            if (!obj) return;

            if (i < 3) {
                const factor = [
                    .1 + burst * .45,
                    .2 + burst * 1.1,
                    .3 + t * 2.2
                ][i];

                obj.scale.setScalar(size * factor);
                obj.material.opacity = Math.max(
                    0, [1 - t * 2, .9 - t, .7 - t][i]
                );
            } else {
                const direction = particles[i - 3];

                obj.position.set(
                    direction[0] * size * (.4 + t * 3),
                    direction[1] * size * (.4 + t * 3),
                    direction[2] * size * (.4 + t * 3)
                );

                obj.scale.setScalar(size * .07 * (1 - t));
            }
        });
    });

    const glow = (color, opacity, wireframe = false) => (
        <meshBasicMaterial
            color={color}
            transparent
            opacity={opacity}
            wireframe={wireframe}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            side={THREE.BackSide}
        />
    );

    return (
        <group position={[position.x, position.y, position.z]}>
            {[['#fff4b0', 1], ['#ff6a18', .9], ['#ffb347', .7]].map(
                ([color, opacity], i) => (
                    <mesh key={i} ref={el => refs.current[i] = el}>
                        <sphereGeometry args={[1, 20, 16]}/>
                        {glow(color, opacity, i === 2)}
                    </mesh>
                )
            )}

            {particles.map((_, i) => (
                <mesh key={i} ref={el => refs.current[i + 3] = el}>
                    <sphereGeometry args={[1, 6, 6]}/>
                    <meshBasicMaterial
                        color={i % 3 ? '#ff8a24' : '#fff1a6'}
                        toneMapped={false}
                    />
                </mesh>
            ))}
        </group>
    );
}
