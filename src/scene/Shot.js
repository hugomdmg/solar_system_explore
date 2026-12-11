
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export default function Shot({ shot, onRemove }) {
    const mesh = useRef();

    useFrame((_, delta) => {
        if (!mesh.current) return;

        mesh.current.position.x += shot.velocity.x * delta;
        mesh.current.position.y += shot.velocity.y * delta;
        mesh.current.position.z += shot.velocity.z * delta;

        shot.life -= delta;

        if (shot.life <= 0) {
            onRemove(shot.id);
        }
    });

    return (
        <mesh
            ref={mesh}
            position={[shot.position.x, shot.position.y, shot.position.z]}
        >
            <sphereGeometry args={[0.0000001, 8, 8]} />
            <meshBasicMaterial color="orange" />
        </mesh>
    );
}
