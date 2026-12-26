import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const SCALE = 1e-8;

const engines = [
    [-.00043, 0, .00016],
    [-.00043, 0, -.00016],
    [-.00043, .00016, 0],
    [-.00043, -.00016, 0]
];

const cannons = [
    [-.00043, 0, .00062],
    [-.00043, 0, -.00062],
    [-.00043, .00062, 0],
    [-.00043, -.00062, 0]
];

const wingShape = new THREE.Shape();
wingShape.moveTo(.00012, .00008);
wingShape.lineTo(-.00012, .00011);
wingShape.lineTo(-.00048, .00058);
wingShape.lineTo(-.00065, .00058);
wingShape.lineTo(-.00043, .00002);
wingShape.lineTo(-.0005, -.00008);
wingShape.lineTo(-.00012, -.00011);
wingShape.lineTo(.00012, -.00008);
wingShape.closePath();

const wing = new THREE.ShapeGeometry(wingShape);

export default function ShipModel({ ship, atmosphere, accelerating }) {
    const ref = useRef();
    const matrix = useRef(new THREE.Matrix4());

    useFrame(() => {
        if (!ref.current) return;

        const { position: p, R } = ship;

        const x = new THREE.Vector3(
            R.ux.x, R.ux.y, R.ux.z
        ).normalize();

        const y = new THREE.Vector3(
            R.uy.x, R.uy.y, R.uy.z
        );

        y.addScaledVector(x, -y.dot(x)).normalize();

        const z = new THREE.Vector3()
            .crossVectors(x, y).normalize();

        y.crossVectors(z, x).normalize();

        ref.current.position.set(p.x, p.y, p.z);

        ref.current.quaternion.setFromRotationMatrix(
            matrix.current.makeBasis(x, y, z)
        );
    });

    const material = (
        <meshStandardMaterial
            color="#65717c"
            metalness={.85}
            roughness={.35}
        />
    );

    return (
        <group ref={ref} scale={SCALE}>

            {/* Fuselaje */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[.00009, .000105, .00085, 10]} />
                {material}
            </mesh>

            {/* Nariz */}
            <mesh
                position={[.00053, 0, 0]}
                rotation={[0, 0, -Math.PI / 2]}
            >
                <coneGeometry args={[.00009, .00038, 10]} />
                {material}
            </mesh>

            {/* Parte trasera */}
            <mesh
                position={[-.00042, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
            >
                <cylinderGeometry args={[.00012, .00009, .00018, 10]} />
                {material}
            </mesh>

            {/* Cabina */}
            <mesh
                position={[.00012, .000085, 0]}
                scale={[.00019, .000065, .000065]}
            >
                <sphereGeometry args={[1, 16, 12]} />
                <meshPhysicalMaterial
                    color="#071c32"
                    metalness={.65}
                    roughness={.12}
                    clearcoat={1}
                />
            </mesh>

            {/* Alas */}
            {[1, -1].flatMap(side =>
                [false, true].map(vertical => (
                    <group
                        key={`${side}-${vertical}`}
                        position={vertical
                            ? [0, side * .00007, 0]
                            : [0, 0, side * .00007]}
                        rotation={vertical
                            ? [0, 0, 0]
                            : [Math.PI / 2, 0, 0]}
                    >
                        <mesh geometry={wing}>
                            <meshStandardMaterial
                                color="#65717c"
                                metalness={.85}
                                side={THREE.DoubleSide}
                            />
                        </mesh>

                        <mesh
                            position={[-.0002, side * .00025, .000006]}
                        >
                            <boxGeometry args={[.00035, .00024, .000008]} />
                            {material}
                        </mesh>

                        <mesh
                            position={[-.00029, side * .0004, .000012]}
                            rotation={[0, 0, -side * .55]}
                        >
                            <boxGeometry args={[.0002, .000025, .000008]} />
                            <meshBasicMaterial color="#b84a36" />
                        </mesh>
                    </group>
                ))
            )}

            {/* Atmósfera */}
            {atmosphere && <>
                {[
                    ['#36bfff', .3, .00075],
                    ['#ff7838', .2, .00062]
                ].map(([color, opacity, radius], i) => (
                    <mesh key={i}>
                        <sphereGeometry args={[radius, 24, 16]} />
                        <meshBasicMaterial
                            color={color}
                            transparent
                            opacity={opacity}
                            blending={THREE.AdditiveBlending}
                            side={THREE.BackSide}
                            depthWrite={false}
                        />
                    </mesh>
                ))}
            </>}

            {/* Motores */}
            {engines.map((p, i) => (
                <group key={i} position={p}>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry
                            args={[.000055, .000075, .00023, 12]}
                        />
                        {material}
                    </mesh>

                    {accelerating && <>
                        <mesh
                            position={[-.00022, 0, 0]}
                            rotation={[0, 0, -Math.PI / 2]}
                        >
                            <coneGeometry args={[.00009, .00065, 12]} />
                            <meshBasicMaterial
                                color="#0088ff"
                                transparent
                                blending={THREE.AdditiveBlending}
                                depthWrite={false}
                                toneMapped={false}
                            />
                        </mesh>

                        <mesh
                            position={[-.00022, 0, 0]}
                            rotation={[0, 0, -Math.PI / 2]}
                        >
                            <coneGeometry args={[.00005, .00048, 12]} />
                            <meshBasicMaterial
                                color="#55ddff"
                                transparent
                                blending={THREE.AdditiveBlending}
                                depthWrite={false}
                                toneMapped={false}
                            />
                        </mesh>
                    </>}
                </group>
            ))}

            {/* Cañones */}
            {cannons.map((p, i) => (
                <group key={i} position={p}>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry
                            args={[.000018, .000025, .00038, 8]}
                        />
                        {material}
                    </mesh>

                    <mesh position={[.00019, 0, 0]}>
                        <sphereGeometry args={[.000025, 8, 8]} />
                        <meshBasicMaterial color="#ff572b" />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

