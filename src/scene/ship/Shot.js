
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

export default function Shot({ shot, onRemove }) {
    const group = useRef();
    const removed = useRef(false);
    const direction = useRef(new THREE.Vector3());

    useFrame((_, delta) => {
        if (!group.current || removed.current) return;

        // Avanzar el disparo
        shot.position.x += shot.velocity.x * delta;
        shot.position.y += shot.velocity.y * delta;
        shot.position.z += shot.velocity.z * delta;

        group.current.position.set(
            shot.position.x,
            shot.position.y,
            shot.position.z
        );

        // Orientar el láser según su velocidad
        direction.current.set(
            shot.velocity.x,
            shot.velocity.y,
            shot.velocity.z
        );

        if (direction.current.lengthSq() > 0) {
            direction.current.normalize();

            group.current.quaternion.setFromUnitVectors(
                UP,
                direction.current
            );
        }

        // Duración
        shot.life -= delta;

        if (shot.life <= 0) {
            removed.current = true;
            onRemove(shot.id);
        }
    });

    return (
        <group
            ref={group}
            position={[
                shot.position.x,
                shot.position.y,
                shot.position.z
            ]}
        >
            {/* Halo exterior */}
            <mesh position={[0, 0.000000025, 0]}>
                <cylinderGeometry
                    args={[0.000000008, 0.000000008, 0.00000005, 8]}
                />
                <meshBasicMaterial
                    color="#ff3300"
                    transparent
                    opacity={0.25}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>

            {/* Núcleo brillante */}
            <mesh position={[0, 0.000000025, 0]}>
                <cylinderGeometry
                    args={[0.000000002, 0.000000002, 0.00000005, 8]}
                />
                <meshBasicMaterial
                    color="#ffffff"
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                />
            </mesh>
        </group>
    );
}
