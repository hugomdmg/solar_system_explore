import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

import planetsData from '../infrastructure/data_planets';
import Planet from './Planet';
import ShipController from './ShipController';
import Gravity from '../services/gravityService';
import Ship from "../infrastructure/ship"

const G = 6.674e-11;
const TIME = 1;
const STEP = 300;

function createPlanets() {
    const bodies = planetsData.map(p => ({
        ...p,
        mass: p.mass / 1e33,
        radius: p.radius / 1e11,
        position: {
            x: p.position.x / 1e11,
            y: p.position.y / 1e11,
            z: p.position.z / 1e11
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        }
    }));

    const sun = bodies.find(p => p.name === 'sun');

    bodies.forEach(p => {
        if (!sun || p === sun) return;

        const dx = p.position.x - sun.position.x;
        const dz = p.position.z - sun.position.z;
        const r = Math.hypot(dx, dz);

        if (!r) return;

        const v = Math.sqrt(G * sun.mass / r);

        p.velocity = {
            vx: -dz / r * v,
            vy: 0,
            vz: -dx / r * v
        };
    });

    return bodies;
}

export default function Scene() {
    const { camera } = useThree();

    const [bodies, setBodies] = useState(createPlanets);
    const [paused, setPaused] = useState(false);
    const [direction, setDirection] = useState(1);
    const [speed, setSpeed] = useState(1);
    const [selected, setSelected] = useState('sun');
    const [explore, setExplore] = useState(false);

    const bodiesRef = useRef(bodies);
    const accumulator = useRef(0);
    const controls = useRef();
    const gravity = useRef(new Gravity(G));

    const [ship] = useState(() => new Ship());
    const [ships, setShips] = useState([]);

    useEffect(() => {
        const handleKeyDown = e => {
            switch (e.key.toLowerCase()) {
                case ' ':
                    setPaused(p => !p);
                    break;
case 'x':
    setSpeed(s => s * 50);
    break;

case 'z':
    setSpeed(s => Math.max(1, s / 50));
    break;
                case 't':
                    setExplore(e => !e);
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useFrame((_, delta) => {
        if (!paused) {
            accumulator.current += delta * TIME * speed * direction;

            let next = bodiesRef.current;

            while (Math.abs(accumulator.current) >= STEP) {
                const dt = Math.sign(accumulator.current) * STEP;
                next = gravity.current.gravitationalField(next, dt);
                accumulator.current -= dt;
            }

            if (next !== bodiesRef.current) {
                bodiesRef.current = next;
                setBodies(next);
            }
        }

        if (!explore) {
            const target = bodiesRef.current.find(p => p.name === selected);

            if (target && controls.current) {
                controls.current.target.set(
                    target.position.x,
                    target.position.y,
                    target.position.z
                );
            }
        }
    });

    return (
        <>
            <ShipController
                ship={ship}
                ships={ships}
                bodies={bodies}
                explore={explore}
                paused={paused}
                timeScale={TIME * speed * direction}
            />

            {bodies.map(p => (
                <Planet
                    key={p.name}
                    planet={p}
                    render={
                        camera.position.distanceTo(
                            new THREE.Vector3(
                                p.position.x,
                                p.position.y,
                                p.position.z
                            )
                        ) < 0.6 || p.name === 'sun'
                    }
                    scale={explore ? 100 : 1}
                    onClick={() => setSelected(p.name)}
                />
            ))}

            <ambientLight intensity={0.04} />
            <pointLight position={[0, 0, 0]} intensity={10} />
            <Environment files="/maps/stars.jpg" background />

            <OrbitControls
                ref={controls}
                enabled={!explore}
                maxDistance={50}
                minDistance={0.00001}
            />
        </>
    );
}