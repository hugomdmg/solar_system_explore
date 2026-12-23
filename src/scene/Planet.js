
import { useThree, useFrame } from '@react-three/fiber';
import { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import Orbit from './Orbit';
import { GlobeEmbedded } from './Globe';
import Dinamics from '../services/dinamicsService';
import Api from '../services/apiService';
import SaturnRings from './SaturnRigns';
import Atmosphere from './Atmosphere';

const dinamics = new Dinamics();
const api = new Api();

export default function Planet({ scale, planet, render, onClick, explore = false,  seaLevel = 0 }) {
    const mesh = useRef();
    const [texture, setTexture] = useState(null);
    const [globe, setGlobe] = useState(false);
    const { camera } = useThree();

    const sun = planet.name === 'sun';
    const earth = planet.name === 'earth';
    const radius = (sun && scale === 100 ? 10 : scale) * planet.radius;
    const pos = [planet.position.x, planet.position.y, planet.position.z];
    const visible = render || scale === 100;

    useEffect(() => {
        let active = true, tex;
        setTexture(null);
        api.getImage(`${planet.name}.jpg`).then(url => {
            if (active) tex = new THREE.TextureLoader().load(url, t => active && setTexture(t));
        }).catch(console.error);
        return () => { active = false; tex?.dispose(); };
    }, [planet.name]);

    useFrame(() => {
        if (mesh.current) mesh.current.rotation.y += planet.rotation;
        if (earth) {
            const d = camera.position.distanceTo(new THREE.Vector3(...pos)) / radius;
            setGlobe(v => v ? d <= 10 : d < 8);
        }
    });

    const click = e => {
        e.stopPropagation();
        onClick?.(planet);
    };

    return <>
        {planet.atmosphere && <Atmosphere position={pos} radius={radius} {...planet.atmosphere} />}

        {earth && globe ? <>
            <GlobeEmbedded seaLevel={seaLevel} position={pos} radius={radius} rotation={planet.rotation} baseTexture={texture} explore={explore} />
            <mesh position={pos} onClick={click}>
                <sphereGeometry args={[radius, 64, 64]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
        </> : <>
            {scale === 1 && !planet.parent && <mesh position={pos} onClick={click}>
                <sphereGeometry args={[0.1, 64, 64]} />
                <meshStandardMaterial color="blue" emissive="white" transparent opacity={0.1} />
            </mesh>}

            {visible && <group position={pos} ref={mesh}>
                <mesh onClick={click}>
                    <sphereGeometry args={[radius, 128, 128]} />
                    <meshStandardMaterial map={texture} color={texture ? 'white' : sun ? 'orange' : 'gray'} emissive="white" emissiveIntensity={sun ? 1 : 0} />
                </mesh>
                {planet.name === 'saturn' && <SaturnRings radius={radius} />}
            </group>}
        </>}

        {!planet.parent && <Orbit radius={dinamics.distance({ x: 0, y: 0, z: 0 }, planet.position)} />}
    </>;
}
