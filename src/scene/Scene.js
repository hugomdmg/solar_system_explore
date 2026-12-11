
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

import planetsData from '../infrastructure/data_planets';
import Planet from './Planet';
import ShipController from './ShipController';
import Gravity from '../services/gravityService';
import Ship from '../infrastructure/ship';

const G = 6.674e-11;
const TIME = 1;
const MAX_STEP = 300;
const MAX_SUBSTEPS = 100;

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
            vz: dx / r * v
        };
    });

    return bodies;
}

function PlanetRenderer({ planet, camera, explore, ship, onClick }) {
    const [render, setRender] = useState(planet.name === 'sun');
    const [relief, setRelief] = useState(false);

    const position = useRef(new THREE.Vector3());

    useFrame(() => {
        position.current.set(
            planet.position.x,
            planet.position.y,
            planet.position.z
        );

        // Visibilidad según la distancia de la cámara
        const cameraDistance = camera.position.distanceTo(position.current);
        const visible = cameraDistance < 0.6 || planet.name === 'sun';

        setRender(previous => previous === visible ? previous : visible);

        // Relieve según la distancia de la nave a la Tierra
        if (planet.name === 'earth') {
            const dx = ship.position.x - planet.position.x;
            const dy = ship.position.y - planet.position.y;
            const dz = ship.position.z - planet.position.z;

            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

            const nearSurface = distance < planet.radius * 1.5;

            setRelief(previous =>
                previous === nearSurface ? previous : nearSurface
            );
        }
    });

    return (
        <Planet
            planet={planet}
            render={render}
            scale={explore ? 100 : 1}
            relief={relief}
            onClick={onClick}
        />
    );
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
    const controls = useRef();
    const gravity = useRef(new Gravity(G));

    const [ship] = useState(() => new Ship());
    const [ships] = useState([]);

    useEffect(() => {
        const handleKeyDown = e => {
            switch (e.key.toLowerCase()) {
                case ' ':
                    setPaused(p => !p);
                    break;

                case 'x':
                    setSpeed(s => Math.min(s * 50, 1000000));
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

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    useFrame((_, delta) => {
        if (!paused) {
            const simDelta = delta * TIME * speed * direction;

            const steps = Math.min(
                Math.max(1, Math.ceil(Math.abs(simDelta) / MAX_STEP)),
                MAX_SUBSTEPS
            );

            const dt = simDelta / steps;

            let next = bodiesRef.current;

            for (let i = 0; i < steps; i++) {
                next = gravity.current.gravitationalField(next, dt);
            }

            bodiesRef.current = next;
            setBodies(next);
        }

        if (!explore) {
            const target = bodiesRef.current.find(
                p => p.name === selected
            );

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
                <PlanetRenderer
                    key={p.name}
                    planet={p}
                    camera={camera}
                    explore={explore}
                    ship={ship}
                    onClick={() => setSelected(p.name)}
                />
            ))}

            <ambientLight intensity={0.04} />
            <pointLight position={[0, 0, 0]} intensity={10} />

            <Environment
                files="/maps/stars.jpg"
                background
            />

            <OrbitControls
                ref={controls}
                enabled={!explore}
                maxDistance={50}
                minDistance={0.00001}
            />
        </>
    );
}
