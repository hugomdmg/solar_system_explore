
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const SCALE = 1e-7;

// Perfil de un ala: morro, raíz, punta y borde trasero.
function createWingShape() {
    const shape = new THREE.Shape();

    shape.moveTo(0.00012, 0.00008);
    shape.lineTo(-0.00012, 0.00011);
    shape.lineTo(-0.00048, 0.00058);
    shape.lineTo(-0.00065, 0.00058);
    shape.lineTo(-0.00043, 0.00002);
    shape.lineTo(-0.0005, -0.00008);
    shape.lineTo(-0.00012, -0.00011);
    shape.lineTo(0.00012, -0.00008);
    shape.closePath();

    return shape;
}

function Wing({ vertical = false, side = 1 }) {
    const geometry = useMemo(() => {
        const g = new THREE.ShapeGeometry(createWingShape());
        g.computeVertexNormals();
        return g;
    }, []);

    return (
        <group
            position={vertical ? [0, side * 0.00007, 0] : [0, 0, side * 0.00007]}
            rotation={vertical ? [0, 0, 0] : [Math.PI / 2, 0, 0]}
        >
            {/* Superficie del ala */}
            <mesh geometry={geometry}>
                <meshStandardMaterial
                    color="#65717c"
                    metalness={0.85}
                    roughness={0.38}
                    side={THREE.DoubleSide}
                />
            </mesh>

            {/* Panel central */}
            <mesh position={[-0.0002, side * 0.00025, 0.000006]}>
                <boxGeometry args={[0.00035, 0.00024, 0.000008]} />
                <meshStandardMaterial
                    color="#303c48"
                    metalness={0.75}
                    roughness={0.4}
                />
            </mesh>

            {/* Línea de identificación */}
            <mesh
                position={[-0.00029, side * 0.0004, 0.000012]}
                rotation={[0, 0, -side * 0.55]}
            >
                <boxGeometry args={[0.0002, 0.000025, 0.000008]} />
                <meshBasicMaterial color="#b84a36" />
            </mesh>
        </group>
    );
}

function Engine({ position }) {
    return (
        <group position={position}>
            {/* Carcasa */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.000055, 0.000075, 0.00023, 12]} />
                <meshStandardMaterial
                    color="#26323c"
                    metalness={0.9}
                    roughness={0.25}
                />
            </mesh>

            {/* Anillo trasero */}
            <mesh
                position={[-0.00012, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
            >
                <torusGeometry args={[0.000052, 0.000012, 8, 16]} />
                <meshStandardMaterial
                    color="#9ba8b1"
                    metalness={0.9}
                    roughness={0.2}
                />
            </mesh>

            {/* Núcleo luminoso */}
            <mesh position={[-0.000125, 0, 0]}>
                <sphereGeometry args={[0.000043, 12, 10]} />
                <meshBasicMaterial
                    color="#00aaff"
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
}

function Cannon({ position }) {
    return (
        <group position={position}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.000018, 0.000025, 0.00038, 8]} />
                <meshStandardMaterial
                    color="#222b33"
                    metalness={0.9}
                    roughness={0.25}
                />
            </mesh>

            <mesh position={[0.00019, 0, 0]}>
                <sphereGeometry args={[0.000025, 8, 8]} />
                <meshBasicMaterial color="#ff572b" />
            </mesh>
        </group>
    );
}

export default function ShipModel({ ship }) {
    const group = useRef();

    const x = useRef(new THREE.Vector3());
    const y = useRef(new THREE.Vector3());
    const z = useRef(new THREE.Vector3());
    const matrix = useRef(new THREE.Matrix4());

    useFrame(() => {
        if (!group.current) return;

        group.current.position.set(
            ship.position.x,
            ship.position.y,
            ship.position.z
        );

        // Construir una base ortogonal a partir de la orientación.
        x.current.set(
            ship.R.ux.x,
            ship.R.ux.y,
            ship.R.ux.z
        ).normalize();

        y.current.set(
            ship.R.uy.x,
            ship.R.uy.y,
            ship.R.uy.z
        );

        y.current.addScaledVector(
            x.current,
            -y.current.dot(x.current)
        ).normalize();

        z.current.crossVectors(x.current, y.current).normalize();
        y.current.crossVectors(z.current, x.current).normalize();

        matrix.current.makeBasis(
            x.current,
            y.current,
            z.current
        );

        group.current.quaternion.setFromRotationMatrix(matrix.current);
    });

    return (
        <group ref={group} scale={SCALE}>

            {/* FUSELAJE PRINCIPAL */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.00009, 0.000105, 0.00085, 10]} />
                <meshStandardMaterial
                    color="#89949d"
                    metalness={0.85}
                    roughness={0.35}
                />
            </mesh>

            {/* MORRO PUNTIAGUDO */}
            <mesh
                position={[0.00053, 0, 0]}
                rotation={[0, 0, -Math.PI / 2]}
            >
                <coneGeometry args={[0.00009, 0.00038, 10]} />
                <meshStandardMaterial
                    color="#aab2b8"
                    metalness={0.85}
                    roughness={0.3}
                />
            </mesh>

            {/* SECCIÓN TRASERA */}
            <mesh
                position={[-0.00042, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
            >
                <cylinderGeometry args={[0.00012, 0.00009, 0.00018, 10]} />
                <meshStandardMaterial
                    color="#303b46"
                    metalness={0.9}
                    roughness={0.3}
                />
            </mesh>

            {/* CABINA ALARGADA */}
            <mesh position={[0.00012, 0.000085, 0]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshPhysicalMaterial
                    color="#071c32"
                    metalness={0.65}
                    roughness={0.12}
                    clearcoat={1}
                />
                <mesh scale={[0.00019, 0.000065, 0.000065]} />
            </mesh>

            {/* CUATRO ALAS EN CRUZ */}
            <Wing side={1} />
            <Wing side={-1} />
            <Wing vertical side={1} />
            <Wing vertical side={-1} />

            {/* CUATRO MOTORES */}
            {[
                [-0.00043, 0, 0.00016],
                [-0.00043, 0, -0.00016],
                [-0.00043, 0.00016, 0],
                [-0.00043, -0.00016, 0]
            ].map((position, i) => (
                <Engine key={i} position={position} />
            ))}

            {/* CUATRO CAÑONES EN LAS PUNTAS */}
            <Cannon position={[-0.00043, 0, 0.00062]} />
            <Cannon position={[-0.00043, 0, -0.00062]} />
            <Cannon position={[-0.00043, 0.00062, 0]} />
            <Cannon position={[-0.00043, -0.00062, 0]} />

            {/* PANEL SUPERIOR */}
            <mesh position={[-0.0001, 0.000105, 0]}>
                <boxGeometry args={[0.00042, 0.000025, 0.00012]} />
                <meshStandardMaterial
                    color="#424f5b"
                    metalness={0.85}
                    roughness={0.35}
                />
            </mesh>

        </group>
    );
}
