
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';

import ShipController from './ShipController';
import PlanetView from './PlanetView';
import Gravity from '../services/gravityService';
import { createSystem, telemetry, dist, G } from './system';

const WARP = [1, 5, 10, 50, 100, 1000, 10000, 100000];

export default function Scene({
    onHUDUpdate,
    seaLevel = 0
}) {
    const { camera } = useThree();

    const [run, setRun] = useState(() => ({
        system: createSystem(),
        id: 0
    }));

    const { system, id } = run;
    const ship = system.ship;

    const [bodies, setBodies] = useState(system.bodies);
    const [paused, setPaused] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [selected, setSelected] = useState('sun');
    const [explore, setExplore] = useState(false);
    const [crashed, setCrashed] = useState(false);

    const bodiesRef = useRef(system.bodies);
    const gravity = useRef(new Gravity(G));
    const controls = useRef();
    const timer = useRef(0);
    const callback = useRef(onHUDUpdate);
    const near = useRef(false);
    const crashTimer = useRef(null);
    const crashedRef = useRef(false);

    useEffect(() => {
        callback.current = onHUDUpdate;
    }, [onHUDUpdate]);

    useEffect(() => {
        bodiesRef.current = system.bodies;
        setBodies(system.bodies);

        gravity.current = new Gravity(G);
        crashedRef.current = false;
        near.current = false;
        timer.current = 0;

        setPaused(false);
        setSpeed(1);
        setSelected('sun');
        setExplore(false);
        setCrashed(false);
    }, [system]);

    useEffect(() => {
        const key = e => {
            const k = e.key.toLowerCase();

            if (crashedRef.current) return;

            if (k === ' ') {
                e.preventDefault();
                setPaused(p => !p);
            }

            if (k === 't') {
                setExplore(p => !p);
            }

            if (k === 'x') {
                setSpeed(s =>
                    WARP[Math.min(WARP.indexOf(s) + 1, 7)]
                );
            }

            if (k === 'z') {
                setSpeed(s =>
                    WARP[Math.max(WARP.indexOf(s) - 1, 0)]
                );
            }
        };

        window.addEventListener('keydown', key);

        return () => window.removeEventListener('keydown', key);
    }, []);

    useEffect(() => () => {
        clearTimeout(crashTimer.current);
    }, []);

    const crash = () => {
        if (crashedRef.current) return;

        crashedRef.current = true;
        setCrashed(true);

        crashTimer.current = setTimeout(() => {
            crashTimer.current = null;

            setRun(old => ({
                system: createSystem(),
                id: old.id + 1
            }));
        }, 2500);
    };

    useFrame((_, delta) => {
        if (crashedRef.current) return;

        const close = bodiesRef.current.some(b =>
            b.name !== 'sun' &&
            dist(ship.position, b.position) <
            b.radius * (near.current ? 12 : 10)
        );

        if (close && !near.current) setSpeed(1);
        if (close && speed > 1000) setSpeed(1000);

        near.current = close;

        const currentSpeed = Math.min(
            speed,
            close ? 1000 : 100000
        );

        if (!paused) {
            const dt = delta * currentSpeed;

            const steps = Math.min(
                100,
                Math.max(1, Math.ceil(Math.abs(dt) / 300))
            );

            let next = bodiesRef.current;

            for (let i = 0; i < steps; i++) {
                next = gravity.current.gravitationalField(
                    next,
                    dt / steps
                );
            }

            bodiesRef.current = next;
            setBodies(next);
        }

        if (!explore && controls.current) {
            const target = bodiesRef.current.find(
                b => b.name === selected
            );

            if (target) {
                controls.current.target.set(
                    target.position.x,
                    target.position.y,
                    target.position.z
                );
            }
        }

        timer.current += delta;

        if (timer.current >= .1) {
            timer.current = 0;

            callback.current?.({
                telemetry: telemetry(ship, bodiesRef.current),
                speed: currentSpeed,
                direction: 1,
                paused,
                nearPlanet: close,
                setTimeWarp: s => setSpeed(
                    WARP.includes(s)
                        ? Math.min(s, close ? 1000 : 100000)
                        : 1
                )
            });
        }
    });

    return (
        <>
            <ShipController
                key={id}
                ship={ship}
                bodies={bodies}
                explore={explore}
                paused={paused || crashed}
                timeScale={speed}
                onCrash={crash}
            />

            {bodies.map(p => (
                <PlanetView
                    key={p.name}
                    planet={p}
                    camera={camera}
                    explore={explore}
                    onClick={() => setSelected(p.name)}
                    seaLevel={seaLevel}
                />
            ))}

            <ambientLight intensity={.04} />
            <pointLight position={[0, 0, 0]} intensity={10} />

            <Environment
                files="/maps/stars.jpg"
                background
            />

            <OrbitControls
                ref={controls}
                enabled={!explore && !crashed}
                maxDistance={50}
                minDistance={.00001}
            />
        </>
    );
}
