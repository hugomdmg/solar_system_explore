
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRef, useState, useEffect } from 'react';
import Orbit from './Orbit';
import { GlobeEmbedded } from './Globe';
import Dinamics from '../services/dinamicsService';
import Api from '../services/apiService';
import SaturnRings from './SaturnRigns';

const dinamics = new Dinamics();
const api = new Api();

const Planet = ({ scale, planet, render, onClick, explore = false }) => {
    const meshRef = useRef();
    const [texture, setTexture] = useState(null);
    const [mapLoaded, setMapLoaded] = useState(false);

    // Estado para controlar la transición entre esfera y terreno.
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

    const earthPosition = new THREE.Vector3(...position);

    const earthRadius = effectiveScale * planet.radius;

    // Distancia real desde la cámara al centro de la Tierra.
    const distanceToCamera = camera.position.distanceTo(earthPosition);

    // Distancia expresada en radios terrestres.
    const distanceInEarthRadii =
        earthRadius > 0
            ? distanceToCamera / earthRadius
            : Infinity;

    // Histéresis: entra a 8 radios y sale a 10.
    useFrame(() => {
        if (!isEarth || earthRadius <= 0) return;

        if (!showGlobe && distanceInEarthRadii < 8) {
            setShowGlobe(true);
        } else if (showGlobe && distanceInEarthRadii > 10) {
            setShowGlobe(false);
        }
    });

    useEffect(() => {
        let mounted = true;
        let loadedTexture;

        const loadTexture = async () => {
            try {
                const image = await api.getImage(planet.name + '.jpg');

                if (!mounted) return;

                loadedTexture = new THREE.TextureLoader().load(
                    image,
                    (loaded) => {
                        if (mounted) {
                            setTexture(loaded);
                        }
                    },
                    undefined,
                    (error) => {
                        console.error('Error loading planet texture:', error);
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
                <GlobeEmbedded
                    position={position}
                    radius={earthRadius}
                    rotation={planet.rotation}
                    baseTexture={texture}
                    explore={explore}
                />

            ) : (
                <>
                    {effectiveScale === 1 && (
                        <mesh
                            position={position}
                            onClick={() => onClick?.(planet)}
                        >
                            <sphereGeometry args={[0.1, 64, 64]} />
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
                            {/* Planeta */}
                            <mesh>
                                <sphereGeometry
                                    args={[
                                        earthRadius,
                                        128,
                                        128
                                    ]}
                                />

                                {texture && (
                                    <meshStandardMaterial
                                        map={texture}
                                        color="white"
                                        emissive="white"
                                        emissiveIntensity={light}
                                    />
                                )}
                            </mesh>

                            {/* Anillos de Saturno */}
                            {planet.name === 'saturn' && (
                                <SaturnRings radius={earthRadius} />
                            )}
                        </group>
                    )}
                </>
            )}

            <Orbit radius={orbitRadius} />
        </>
    );
};

export default Planet;
