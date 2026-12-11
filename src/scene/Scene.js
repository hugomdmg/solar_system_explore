
import { useEffect, useRef, useState, useCallback } from 'react';
import { useFrame, useThree, useLoader } from '@react-three/fiber';
import { OrbitControls, Environment, Line } from '@react-three/drei';
import * as THREE from 'three';

import planetsData from '../infrastructure/data_planets';
import Planet from './Planet';
import Gravity from '../services/gravityService';
import Ship from '../infrastructure/ship';
import Shot from '../infrastructure/shot';
import Api from '../services/apiService';

const G = 6.674e-11;
const TIME = 86400;
const STEP = 300;

const api = new Api();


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
    const texture = useLoader(THREE.TextureLoader, '/maps/ship.jpg');

    const [bodies, setBodies] = useState(createPlanets);
    const [ships, setShips] = useState([]);
    const [shots, setShots] = useState([]);

    const [paused, setPaused] = useState(false);
    const [direction, setDirection] = useState(1);
    const [speed, setSpeed] = useState(1);
    const [selected, setSelected] = useState('sun');
    const [explore, setExplore] = useState(false);

    const [ship] = useState(() => new Ship());

    const bodiesRef = useRef(bodies);
    const accumulator = useRef(0);
    const controls = useRef();
    const gravity = useRef(new Gravity(G));

    const updateShips = useCallback(async () => {
        try {
            const [shotData, shipData] = await Promise.all([
                api.getShotsData(),
                api.getShips(ship.getData())
            ]);

            setShots(shotData);

            setShips(shipData.map(data => {
                const newShip = new Ship(data);
                newShip.setShipHorientation();
                return newShip;
            }));
        } catch (error) {
            console.error('Error actualizando naves:', error);
        }
    }, [ship]);

    const handleKeyDown = useCallback(e => {
        if (e.repeat) return;

        switch (e.key.toLowerCase()) {
            case ' ':
                e.preventDefault();
                setPaused(p => !p);
                break;
            case 'r':
                setDirection(d => -d);
                break;
            case 'x':
                setSpeed(s => Math.min(s * 2, 64));
                break;
            case 'z':
                setSpeed(s => Math.max(s / 2, 0.125));
                break;
            case 't':
                setExplore(v => !v);
                break;
            case 'p':
                api.sendShots(new Shot(ship));
                break;
            default:
                ship.actionShip(e);
        }
    }, [ship]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    useFrame((_, delta) => {
        // Física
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

        // Nave y cámara
        if (explore) {
            ship.moveShip();

            camera.position.set(
                ship.view.x,
                ship.view.y + 0.01,
                ship.view.z
            );

            camera.lookAt(
                ship.position.x,
                ship.position.y,
                ship.position.z
            );
        } else {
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

    // Actualización de datos externos a intervalos controlados
    const lastApiUpdate = useRef(0);

    useFrame(({ clock }) => {
        if (clock.elapsedTime - lastApiUpdate.current > 1) {
            lastApiUpdate.current = clock.elapsedTime;
            updateShips();
        }
    });

    return (
        <>
            <mesh position={[1, 0.1, 1]}>
                <sphereGeometry args={[0.01, 32, 32]} />
                <meshStandardMaterial map={texture} />
            </mesh>

            {shots.map((shot, i) => (
                <mesh key={i} position={[
                    shot.position.x,
                    shot.position.y,
                    shot.position.z
                ]}>
                    <sphereGeometry args={[0.0004, 16, 16]} />
                    <meshStandardMaterial color="red" emissive="red" />
                </mesh>
            ))}

            {ships.map((s, i) => (
                s.userId !== ship.userId && (
                    <Line key={i} points={s.getPoints()} color="skyblue" lineWidth={2} />
                )
            ))}

            <Line points={ship.getPoints()} color="skyblue" lineWidth={2} />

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
                maxDistance={explore ? 500 : 50}
                minDistance={explore ? 1 : 0.00001}
            />
        </>
    );
}
