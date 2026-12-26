
import { useThree, useFrame } from '@react-three/fiber';
import { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import Orbit from './Orbit';
import { GlobeEmbedded } from '../globe/Globe';
import Dinamics from '../../services/dinamicsService';
import SaturnRings from './SaturnRings';
import Atmosphere from './Atmosphere';

console.log("COMPONENTES:", {
    Orbit,
    GlobeEmbedded,
    SaturnRings,
    Atmosphere
});
const dinamics = new Dinamics();

const localImageUrl = name =>
    `${process.env.PUBLIC_URL || ''}/${name}.jpg`.replace(/([^:]\/)\/+/g, '$1');

export default function Planet({
    scale,
    planet,
    render,
    onClick,
    explore = false,
    seaLevel = 0,
    nearAnyBody = false,
    nearThisBody = false,
    paused = false,
    timeScale = 1
}) {
    const mesh = useRef();

    const [texture, setTexture] = useState(null);
    const [globe, setGlobe] = useState(() => planet.name === 'earth');
    const [near, setNear] = useState(false);

    const { camera } = useThree();

    const sun = planet.name === 'sun';
    const earth = planet.name === 'earth';

    const radius = (sun && scale === 100 ? 10 : scale) * planet.radius;

    const pos = [
        planet.position.x,
        planet.position.y,
        planet.position.z
    ];

    const visible = render || scale === 100;

    // Carga de texturas
    useEffect(() => {
        let active = true;
        let loadedTexture;

        setTexture(null);

        new THREE.TextureLoader().load(
            localImageUrl(planet.name),
            texture => {
                loadedTexture = texture;
                texture.colorSpace = THREE.SRGBColorSpace;

                if (active) {
                    setTexture(texture);
                } else {
                    texture.dispose();
                }
            },
            undefined,
            () => {
                if (active) setTexture(null);
            }
        );

        return () => {
            active = false;
            loadedTexture?.dispose();
        };
    }, [planet.name]);

    // Movimiento, rotación y distancia de cámara
    useFrame((_, delta) => {
        if (!paused && timeScale > 0 && mesh.current) {
            mesh.current.rotation.y +=
                planet.rotation * delta * 60 * timeScale;
        }

        const distance = camera.position.distanceTo(
            new THREE.Vector3(...pos)
        );

        setNear(current =>
            current
                ? distance <= radius * 8
                : distance <= radius * 6
        );

        if (earth) {
            const d = distance / radius;

            setGlobe(v => v ? d <= 20 : d < 12);
        }
    });

    // Evento de selección
    const click = e => {
        e.stopPropagation();
        onClick?.(planet);
    };

    return (
        <>
            {visible && near && planet.atmosphere && !(earth && globe) && (
                <Atmosphere
                    position={pos}
                    radius={radius}
                    {...planet.atmosphere}
                />
            )}

            {earth && globe ? (
                <>
                    <GlobeEmbedded
                        seaLevel={seaLevel}
                        position={pos}
                        radius={radius}
                        rotation={planet.rotation}
                        baseTexture={texture}
                        textureUrl={localImageUrl(planet.name)}
                        explore={explore}
                        paused={paused || timeScale === 0}
                        timeScale={timeScale}
                    />

                    {planet.atmosphere && (
                        <Atmosphere
                            position={pos}
                            radius={radius}
                            {...planet.atmosphere}
                        />
                    )}

                    <mesh position={pos} onClick={click}>
                        <sphereGeometry args={[radius, 64, 64]} />
                        <meshBasicMaterial
                            transparent
                            opacity={0}
                            depthWrite={false}
                        />
                    </mesh>
                </>
            ) : (
                <>
                    {scale === 1 && !planet.parent && !nearAnyBody && (
                        <mesh position={pos} onClick={click}>
                            <sphereGeometry args={[0.1, 64, 64]} />
                            <meshStandardMaterial
                                color="blue"
                                emissive="white"
                                transparent
                                opacity={0.1}
                            />
                        </mesh>
                    )}

                    {visible &&
                        (planet.name === 'sun' || !nearAnyBody || nearThisBody) && (
                            <group
                                position={pos}
                                ref={mesh}
                                rotation-y={
                                    planet.name === 'moon' ? Math.PI : 0
                                }
                            >
                                <mesh
                                    onClick={click}
                                    castShadow
                                    receiveShadow
                                >
                                    <sphereGeometry
                                        args={[radius, 128, 128]}
                                    />

                                    <meshStandardMaterial
                                        map={texture}
                                        color={
                                            texture
                                                ? 'white'
                                                : sun
                                                    ? 'orange'
                                                    : 'gray'
                                        }
                                        emissive="white"
                                        emissiveIntensity={sun ? 1 : 0}
                                    />
                                </mesh>

                                {planet.name === 'saturn' && (
                                    <SaturnRings radius={radius} />
                                )}
                            </group>
                        )}
                </>
            )}

            {!planet.parent && !nearAnyBody && (
                <Orbit
                    radius={dinamics.distance(
                        { x: 0, y: 0, z: 0 },
                        planet.position
                    )}
                />
            )}
        </>
    );
}
