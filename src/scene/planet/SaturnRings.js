import * as THREE from 'three';

const RING_BANDS = [
    { inner: 1.18, outer: 1.38, color: '#b5a68d', opacity: 0.7 },
    { inner: 1.40, outer: 1.48, color: '#e5d2ad', opacity: 0.95 },
    { inner: 1.50, outer: 1.72, color: '#f0dfbb', opacity: 0.95 },
    { inner: 1.76, outer: 1.82, color: '#514638', opacity: 0.35 },
    { inner: 1.85, outer: 2.08, color: '#d2bd98', opacity: 0.9 },
    { inner: 2.10, outer: 2.16, color: '#f0dfbb', opacity: 0.95 },
    { inner: 2.18, outer: 2.28, color: '#c4ae88', opacity: 0.85 },
    { inner: 2.31, outer: 2.55, color: '#e8d5b1', opacity: 0.9 },
    { inner: 2.58, outer: 2.65, color: '#a99a7d', opacity: 0.65 },
    { inner: 2.68, outer: 2.85, color: '#cbb998', opacity: 0.4 },
];

export default function SaturnRings({ radius }) {
    return (
        <group rotation={[Math.PI / 2, 0, 0]}>
            {RING_BANDS.map((band, index) => (
                <mesh key={index} receiveShadow renderOrder={index}>
                    <ringGeometry
                        args={[
                            radius * band.inner,
                            radius * band.outer,
                            256
                        ]}
                    />
                    <meshStandardMaterial
                        color={band.color}
                        side={THREE.DoubleSide}
                        transparent
                        opacity={band.opacity}
                        roughness={0.75}
                        metalness={0}
                        emissive={band.color}
                        emissiveIntensity={0.22}
                        depthTest
                        depthWrite
                        alphaTest={0.01}
                        toneMapped={false}
                    />
                </mesh>
            ))}
        </group>
    );
}