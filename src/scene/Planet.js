import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRef, useState, useEffect } from 'react';
import Orbit from './Orbit';
import { GlobeEmbedded } from './Globe';
import Dinamics from '../services/dinamicsService';
import Api from '../services/apiService';
import SaturnRings from './SaturnRigns';
import Atmosphere from './Atmosphere';

const dinamics = new Dinamics();
const api = new Api();

const Planet = ({
    scale,
    planet,
    render,
    onClick,
    explore = false
}) => {
    const meshRef = useRef();

    const [texture, setTexture] = useState(null);
    const [showGlobe, setShowGlobe] = useState(false);

    const { camera } = useThree();

    const light = planet.name === 'sun' ? 1 : 0;

    const orbitRadius = dinamics.distance(
        { x: 0, y: 0, z: 0 },
        planet.position
    );

    const position = [
        planet.position.x,
        planet.position.y,
        planet.position.z
    ];

    const effectiveScale =
        scale === 100 && planet.name === 'sun' ? 10 : scale;

    const isEarth = planet.name === 'earth';

    const planetPosition = new THREE.Vector3(...position);
    const planetRadius = effectiveScale * planet.radius;

    const distanceToCamera =
        camera.position.distanceTo(planetPosition);

    const distanceInPlanetRadii =
        planetRadius > 0
            ? distanceToCamera / planetRadius
            : Infinity;

    // Selección común para planetas y lunas
    const handleClick = (event) => {
        event.stopPropagation();
        onClick?.(planet);
    };

    // Transición a globo terrestre
    useFrame(() => {
        if (!isEarth || planetRadius <= 0) return;

        if (!showGlobe && distanceInPlanetRadii < 8) {
            setShowGlobe(true);
        } else if (
            showGlobe &&
            distanceInPlanetRadii > 10
        ) {
            setShowGlobe(false);
        }
    });

    // Carga de textura
    useEffect(() => {
        let mounted = true;
        let loadedTexture;

        const loadTexture = async () => {
            try {
                const image = await api.getImage(
                    planet.name + '.jpg'
                );

                if (!mounted) return;

                loadedTexture = new THREE.TextureLoader().load(
                    image,
                    (loaded) => {
                        if (mounted) setTexture(loaded);
                    },
                    undefined,
                    (error) => {
                        console.error(
                            'Error loading planet texture:',
                            error
                        );
                    }
                );
            } catch (error) {
                console.error('Error loading texture:', error);
            }
        };

        setTexture(null);
        loadTexture();

        return () => {
            mounted = false;
            loadedTexture?.dispose();
        };
    }, [planet.name]);

    useFrame(() => {
        if (meshRef.current) {
            meshRef.current.rotation.y += planet.rotation;
        }
    });

    return (
        <>
            {isEarth && showGlobe ? (
                <>
                    <GlobeEmbedded
                        position={position}
                        radius={planetRadius}
                        rotation={planet.rotation}
                        baseTexture={texture}
                        explore={explore}
                    />

                    {planet.atmosphere && (
                        <Atmosphere
                            position={position}
                            radius={planetRadius}
                            {...planet.atmosphere}
                        />
                    )}

                    <mesh
                        position={position}
                        onClick={handleClick}
                    >
                        <sphereGeometry
                            args={[planetRadius, 64, 64]}
                        />

                        <meshBasicMaterial
                            transparent
                            opacity={0}
                            depthWrite={false}
                        />
                    </mesh>
                </>
            ) : (
                <>
                    {/* Esfera auxiliar: solo planetas, no lunas */}
                    {effectiveScale === 1 && !planet.parent && (
                        <mesh
                            position={position}
                            onClick={handleClick}
                        >
                            <sphereGeometry
                                args={[0.1, 64, 64]}
                            />
                            <meshStandardMaterial
                                color="blue"
                                emissive="white"
                                transparent
                                opacity={0.1}
                                emissiveIntensity={1}
                            />
                        </mesh>
                    )}

                    {(render || effectiveScale === 100) && (
                        <group
                            position={position}
                            ref={meshRef}
                        >
                            {planet.atmosphere && (
                                <Atmosphere
                                    radius={planetRadius}
                                    {...planet.atmosphere}
                                />
                            )}
                            {/* Superficie visible seleccionable */}
                            <mesh onClick={handleClick}>
                                <sphereGeometry
                                    args={[
                                        planetRadius,
                                        128,
                                        128
                                    ]}
                                />

                                {texture ? (
                                    <meshStandardMaterial
                                        map={texture}
                                        color="white"
                                        emissive="white"
                                        emissiveIntensity={light}
                                    />
                                ) : (
                                    <meshStandardMaterial
                                        color={
                                            planet.name === 'sun'
                                                ? 'orange'
                                                : 'gray'
                                        }
                                    />
                                )}
                            </mesh>

                            {/* Anillos de Saturno */}
                            {planet.name === 'saturn' && (
                                <SaturnRings
                                    radius={planetRadius}
                                />
                            )}
                        </group>
                    )}
                </>
            )}

            {/* No mostrar órbitas de las lunas */}
            {!planet.parent && (
                <Orbit radius={orbitRadius} />
            )}
        </>
    );
};

export default Planet;