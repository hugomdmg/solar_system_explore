import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Planet from './Planet';

export default function PlanetView({
    planet,
    camera,
    explore,
    onClick,
    seaLevel
}) {
    const [render, setRender] = useState(planet.name === 'sun');

    useFrame(() => {
        const p = planet.position;
        const visible = planet.name === 'sun' ||
            camera.position.distanceTo(new THREE.Vector3(p.x, p.y, p.z)) < .6;

        setRender(old => old === visible ? old : visible);
    });

    return (
        <Planet
            planet={planet}
            render={render}
            scale={1}
            explore={explore}
            onClick={onClick}
            seaLevel={planet.name === 'earth' ? seaLevel : 0}
        />
    );
}
