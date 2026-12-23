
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
const SCALE = 1e11;
const WARP = [1, 5, 10, 50, 100, 1000, 10000, 100000];

const dist = (a, b) => Math.hypot(
    a.x - b.x,
    a.y - b.y,
    a.z - b.z
);

function createSystem() {
    const bodies = planetsData.map(p => ({
        ...p,
        mass: p.mass / 1e33,
        radius: p.radius / SCALE,
        position: {
            x: p.position.x / SCALE,
            y: p.position.y / SCALE,
            z: p.position.z / SCALE
        },
        velocity: {
            vx: 0,
            vy: 0,
            vz: 0
        }
    }));

    bodies.forEach(p => {
        const parent = bodies.find(
            b => b.name === (p.parent || 'sun')
        );

        if (!parent || p.name === 'sun') return;

        const dx = p.position.x - parent.position.x;
        const dz = p.position.z - parent.position.z;
        const r = Math.hypot(dx, dz);

        if (!r) return;

        const v = Math.sqrt(G * parent.mass / r);

        Object.assign(p.velocity, {
            vx: parent.velocity.vx + dz / r * v,
            vy: parent.velocity.vy,
            vz: parent.velocity.vz - dx / r * v
        });
    });

    const earth = bodies.find(p => p.name === 'earth');

    if (!earth) throw Error('Earth not found');

    const r = earth.radius + 1e7 / SCALE;
    const v = Math.sqrt(G * earth.mass / r);

    return {
        bodies,
        ship: new Ship({
            position: {
                x: earth.position.x + r,
                y: earth.position.y,
                z: earth.position.z
            },
            velocity: {
                vx: earth.velocity.vx,
                vy: earth.velocity.vy,
                vz: earth.velocity.vz + v
            }
        })
    };
}

function telemetry(ship, bodies) {
    const reference = bodies
        .filter(b =>
            b.name !== 'sun' &&
            dist(ship.position, b.position) < b.radius * 200
        )
        .sort((a, b) =>
            dist(ship.position, a.position) - a.radius -
            dist(ship.position, b.position) + b.radius
        )[0] || bodies.find(b => b.name === 'sun');

    if (!reference) return null;

    const r = {
        x: ship.position.x - reference.position.x,
        y: ship.position.y - reference.position.y,
        z: ship.position.z - reference.position.z
    };

    const v = {
        x: ship.velocity.vx - reference.velocity.vx,
        y: ship.velocity.vy - reference.velocity.vy,
        z: ship.velocity.vz - reference.velocity.vz
    };

    const d = Math.hypot(r.x, r.y, r.z);
    const speed = Math.hypot(v.x, v.y, v.z);

    const up = {
        x: r.x / (d || 1),
        y: r.y / (d || 1),
        z: r.z / (d || 1)
    };

    const radial = v.x * up.x + v.y * up.y + v.z * up.z;

    const tangent = {
        x: v.x - radial * up.x,
        y: v.y - radial * up.y,
        z: v.z - radial * up.z
    };

    const o = ship.getOrientation();

    const local = a => {
        const n = Math.hypot(a.x, a.y, a.z) || 1;

        return {
            x: (a.x * o.ux.x + a.y * o.ux.y + a.z * o.ux.z) / n,
            y: (a.x * o.uy.x + a.y * o.uy.y + a.z * o.uy.z) / n,
            z: (a.x * o.uz.x + a.y * o.uz.y + a.z * o.uz.z) / n
        };
    };

    return {
        reference: reference.name,
        velocity: speed * SCALE,
        altitude: (d - reference.radius) * SCALE,
        heading: (
            Math.atan2(tangent.x, tangent.z) * 180 / Math.PI + 360
        ) % 360,
        pitch: speed
            ? Math.asin(THREE.MathUtils.clamp(
                radial / speed,
                -1,
                1
            )) * 180 / Math.PI
            : 0,
        isSun: reference.name === 'sun',
        upLocal: local({
            x: -up.x,
            y: -up.y,
            z: -up.z
        }),
        targetLocal: local(up),
        progradeLocal: local(v)
    };
}

function PlanetView({
    planet,
    camera,
    explore,
    onClick,
    seaLevel
}) {
    const [render, setRender] = useState(
        planet.name === 'sun'
    );

    useFrame(() => {
        const p = planet.position;

        const visible = planet.name === 'sun' ||
            camera.position.distanceTo(
                new THREE.Vector3(p.x, p.y, p.z)
            ) < .6;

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
