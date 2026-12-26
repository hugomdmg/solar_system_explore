
import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Planet from './Planet';

export default function PlanetView({
    planet,
    bodies = [],
    camera,
    nearAnyBody = false,
    explore,
    onClick,
    seaLevel,
    paused = false,
    timeScale = 1
}) {
    const [render, setRender] = useState(planet.name === 'sun');
    const [nearThisBody, setNearThisBody] = useState(false);

    useFrame(() => {
        const p = planet.position;

        const ownDistance = camera.position.distanceTo(
            new THREE.Vector3(p.x, p.y, p.z)
        );

        const nearOwn = ownDistance < planet.radius * 14;

        const nearParent = planet.parent
            ? (() => {
                const parent = bodies.find(
                    body => body.name === planet.parent
                );

                if (!parent) return false;

                const parentDistance = camera.position.distanceTo(
                    new THREE.Vector3(
                        parent.position.x,
                        parent.position.y,
                        parent.position.z
                    )
                );

                return parentDistance < parent.radius * 14;
            })()
            : false;

        const nearMoon = bodies.some(body =>
            body.parent === planet.name &&
            camera.position.distanceTo(
                new THREE.Vector3(
                    body.position.x,
                    body.position.y,
                    body.position.z
                )
            ) < body.radius * 14
        );

        const visible = planet.name === 'sun' ||
            nearOwn ||
            nearParent ||
            nearMoon ||
            ownDistance < .6;

        setRender(old => old === visible ? old : visible);

        setNearThisBody(old => {
            const close = nearOwn || nearParent || nearMoon;
            return old === close ? old : close;
        });
    });

    return (
        <Planet
            planet={planet}
            render={render}
            scale={1}
            explore={explore}
            onClick={onClick}
            seaLevel={planet.name === 'earth' ? seaLevel : 0}
            nearAnyBody={nearAnyBody}
            nearThisBody={nearThisBody}
            paused={paused}
            timeScale={timeScale}
        />
    );
}
