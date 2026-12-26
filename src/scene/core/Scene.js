
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

import ShipController from '../ship/ShipController';
import PlanetView from '../planet/PlanetView';
import Gravity from '../../services/gravityService';
import { createSystem, telemetry, dist, G, SCALE } from './system';

const WARP = [0, 1, 5, 10, 50, 100, 1000, 10000, 100000, 1000000];

const MIN_ALTITUDE_KM = 10;
const ZOOM_BRAKING_KM = 30;
const EARTH_SURFACE_FACTOR = 1.001;

export default function Scene({
    onHUDUpdate,
    seaLevel = 0,
    selected = 'earth',
    onSelected,
    onDirectSelected,
    selectionMode = 'initial',
    shipStarted = false,
    timeWarp = 1,
    onTimeWarpChange
}) {
    const { camera, gl } = useThree();

    const [run, setRun] = useState(() => ({
        system: createSystem(),
        id: 0
    }));

    const { system, id } = run;
    const ship = system.ship;

    const [bodies, setBodies] = useState(system.bodies);
    const [paused, setPaused] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [explore, setExplore] = useState(false);
    const [crashed, setCrashed] = useState(false);
    const [nearAnyBody, setNearAnyBody] = useState(false);

    const bodiesRef = useRef(system.bodies);
    const gravity = useRef(new Gravity(G));
    const controls = useRef();
    const timer = useRef(0);
    const callback = useRef(onHUDUpdate);
    const near = useRef(false);
    const crashTimer = useRef(null);
    const crashedRef = useRef(false);
    const nearAnyRef = useRef(false);
    const nearEarthRef = useRef(false);

    useEffect(() => {
        callback.current = onHUDUpdate;
    }, [onHUDUpdate]);

    useEffect(() => {
        setSpeed(timeWarp);
    }, [timeWarp]);

    useEffect(() => {
        setExplore(Boolean(shipStarted));
    }, [shipStarted]);

    useEffect(() => {
        bodiesRef.current = system.bodies;
        setBodies(system.bodies);

        gravity.current = new Gravity(G);
        crashedRef.current = false;
        near.current = false;
        timer.current = 0;

        setPaused(false);
        setSpeed(1);
        setExplore(false);
        setCrashed(false);
    }, [system]);

    // Colocar la cámara al seleccionar un cuerpo.
    useEffect(() => {
        const targetBody = system.bodies.find(
            body => body.name === selected
        );

        if (!targetBody) return;

        const target = targetBody.position;

        if (selectionMode !== 'direct') {
            const distance = Math.max(
                targetBody.radius * 5,
                1e-5
            );

            camera.position.set(
                target.x,
                target.y,
                target.z + distance
            );
        }

        camera.lookAt(
            target.x,
            target.y,
            target.z
        );

        if (controls.current) {
            controls.current.target.set(
                target.x,
                target.y,
                target.z
            );

            controls.current.update();
        }
    }, [camera, system, selected, selectionMode]);

    // Ajustar el zoom antes de que OrbitControls
    // procese cada movimiento de la rueda.
    useEffect(() => {
        const handleWheel = () => {
            if (!controls.current || explore || crashed) return;

            const body = bodiesRef.current.find(
                b => b.name === selected
            );

            if (!body) return;

            const surfaceFactor = body.name === 'earth'
                ? EARTH_SURFACE_FACTOR
                : 1;

            const surfaceRadius = body.radius * surfaceFactor;

            const minimumAltitude =
                MIN_ALTITUDE_KM * 1000 / SCALE;

            const minimumDistance =
                surfaceRadius + minimumAltitude;

            const target = controls.current.target;

            const distance = camera.position.distanceTo(target);

            const altitudeKm = Math.max(
                0,
                (distance - surfaceRadius) * SCALE / 1000
            );

            controls.current.zoomSpeed = THREE.MathUtils.clamp(
                1 - Math.exp(-altitudeKm / ZOOM_BRAKING_KM),
                0,
                1
            );

            controls.current.minDistance = minimumDistance;
        };

        const element = gl.domElement;

        element.addEventListener('wheel', handleWheel, {
            capture: true,
            passive: true
        });

        return () => {
            element.removeEventListener('wheel', handleWheel, true);
        };
    }, [camera, gl, selected, explore, crashed]);

    useEffect(() => {
        const key = e => {
            const k = e.key.toLowerCase();

            if (!shipStarted) return;
            if (crashedRef.current) return;

            if (k === ' ') {
                e.preventDefault();
                setPaused(p => !p);
            }

            if (k === 't') {
                setExplore(p => !p);
            }

            if (k === 'x') {
                setSpeed(current => {
                    const index = WARP.indexOf(current);
                    const next = WARP[
                        Math.min(index + 1, WARP.length - 1)
                    ];

                    onTimeWarpChange?.(next);
                    return next;
                });
            }

            if (k === 'z') {
                setSpeed(current => {
                    const index = WARP.indexOf(current);
                    const next = WARP[
                        Math.max(index - 1, 0)
                    ];

                    onTimeWarpChange?.(next);
                    return next;
                });
            }
        };

        window.addEventListener('keydown', key);

        return () => window.removeEventListener('keydown', key);
    }, [shipStarted, onTimeWarpChange]);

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

        const nearAny = bodiesRef.current.some(body => {
            const distance = dist(camera.position, body.position);
            const threshold = nearAnyRef.current ? 14 : 10;

            return distance < body.radius * threshold;
        });

        if (nearAny !== nearAnyRef.current) {
            nearAnyRef.current = nearAny;
            setNearAnyBody(nearAny);
        }

        const earth = bodiesRef.current.find(
            body => body.name === 'earth'
        );

        const earthDistance = earth
            ? dist(camera.position, earth.position)
            : Infinity;

        const nearEarth = earth
            ? earthDistance < earth.radius * (
                nearEarthRef.current ? 14 : 10
            )
            : false;

        nearEarthRef.current = nearEarth;

        const close = bodiesRef.current.some(b =>
            b.name !== 'sun' &&
            dist(ship.position, b.position) <
            b.radius * (near.current ? 12 : 10)
        );

        if (close && !near.current && speed !== 0) {
            setSpeed(1);
            onTimeWarpChange?.(1);
        }

        if (close && speed > 1000) {
            setSpeed(1000);
            onTimeWarpChange?.(1000);
        }

        near.current = close;

        const currentSpeed = speed === 0
            ? 0
            : shipStarted
                ? Math.min(speed, close ? 1000 : 100000)
                : speed;

        const simulationPaused =
            paused || crashed || currentSpeed === 0;

        if (!simulationPaused) {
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

        // Mantener el target en el cuerpo seleccionado.
        if (!explore && controls.current) {
            const targetBody = bodiesRef.current.find(
                b => b.name === selected
            );

            if (targetBody) {
                controls.current.target.set(
                    targetBody.position.x,
                    targetBody.position.y,
                    targetBody.position.z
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
                paused: simulationPaused,
                nearPlanet: close,
                nearEarth,

                setTimeWarp: s => {
                    const next = WARP.includes(s)
                        ? (
                            s === 0
                                ? 0
                                : shipStarted
                                    ? Math.min(s, close ? 1000 : 100000)
                                    : s
                        )
                        : 1;

                    onTimeWarpChange?.(next);
                    setSpeed(next);
                }
            });
        }
    });

    const currentSpeed = speed === 0
        ? 0
        : shipStarted
            ? Math.min(speed, near.current ? 1000 : 100000)
            : speed;

    const simulationPaused =
        paused || crashed || currentSpeed === 0;

    return (
        <>
            {shipStarted && (
                <ShipController
                    key={id}
                    ship={ship}
                    bodies={bodies}
                    explore={explore}
                    paused={simulationPaused}
                    timeScale={currentSpeed}
                    onCrash={crash}
                />
            )}

            {bodies.map(p => (
                <PlanetView
                    key={p.name}
                    planet={p}
                    bodies={bodies}
                    camera={camera}
                    nearAnyBody={nearAnyBody}
                    explore={explore}
                    paused={simulationPaused}
                    timeScale={currentSpeed}
                    onClick={() => onDirectSelected?.(p.name)}
                    seaLevel={seaLevel}
                />
            ))}

            <ambientLight intensity={.025} />

            <pointLight
                position={[0, 0, 0]}
                intensity={10}
                decay={0.5}
                castShadow
                shadow-mapSize-width={1024}
                shadow-mapSize-height={1024}
                shadow-bias={-0.0005}
            />

            <Environment
                files="/maps/stars.jpg"
                background
            />

            <OrbitControls
                ref={controls}
                enabled={!explore && !crashed}
                maxDistance={50}
                minDistance={0.00001}
                zoomSpeed={1}
            />
        </>
    );
}
