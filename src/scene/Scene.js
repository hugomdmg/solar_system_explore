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

const TIME_WARP_LEVELS = [
    1,
    5,
    10,
    50,
    100,
    1000,
    10000,
    100000
];

// Distancia de entrada y salida expresada en radios planetarios.
const PLANET_WARP_ENTRY = 10;
const PLANET_WARP_EXIT = 12;


// --------------------------------------------------
// CREACIÓN DE PLANETAS
// --------------------------------------------------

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

    // Velocidades orbitales alrededor del Sol.
    bodies.forEach(p => {
        if (!sun || p === sun || p.parent) return;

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

    // Velocidades orbitales de lunas alrededor de sus planetas.
    bodies.forEach(p => {
        if (!p.parent) return;

        const parent = bodies.find(b => b.name === p.parent);
        if (!parent) return;

        const dx = p.position.x - parent.position.x;
        const dz = p.position.z - parent.position.z;
        const r = Math.hypot(dx, dz);

        if (!r) return;

        const v = Math.sqrt(G * parent.mass / r);

        p.velocity = {
            vx: parent.velocity.vx - dz / r * v,
            vy: parent.velocity.vy,
            vz: parent.velocity.vz + dx / r * v
        };
    });

    return bodies;
}


// --------------------------------------------------
// SISTEMA INICIAL
// --------------------------------------------------

function createInitialSystem() {
    const bodies = createPlanets();
    const earth = bodies.find(p => p.name === 'earth');

    if (!earth) {
        throw new Error('No se encuentra la Tierra en planetsData');
    }

    // Altitud inicial: 10.000 km.
    const altitude = 10000000 / 1e11;
    const orbitRadius = earth.radius + altitude;

    const orbitalSpeed = Math.sqrt(
        G * earth.mass / orbitRadius
    );

    const ship = new Ship({
        position: {
            x: earth.position.x + orbitRadius,
            y: earth.position.y,
            z: earth.position.z
        },
        velocity: {
            vx: earth.velocity.vx,
            vy: earth.velocity.vy,
            vz: earth.velocity.vz + orbitalSpeed
        }
    });

    return { bodies, ship };
}


// --------------------------------------------------
// PROXIMIDAD A PLANETAS
// --------------------------------------------------

function isNearPlanet(ship, bodies, limit) {
    return bodies.some(body => {
        if (body.name === 'sun') return false;

        const dx = ship.position.x - body.position.x;
        const dy = ship.position.y - body.position.y;
        const dz = ship.position.z - body.position.z;

        const distance = Math.hypot(dx, dy, dz);

        return distance <= body.radius * limit;
    });
}


// --------------------------------------------------
// DATOS DE LA NAVBALL
// --------------------------------------------------

function getNavBallData(ship, referenceBody) {
    const R = ship.getOrientation();

    const normalize = v => {
        const length = Math.hypot(v.x, v.y, v.z);

        if (length < 1e-12) {
            return { x: 0, y: 0, z: 0 };
        }

        return {
            x: v.x / length,
            y: v.y / length,
            z: v.z / length
        };
    };

    // Transforma un vector del mundo a coordenadas locales.
    const toLocal = v => ({
        x: v.x * R.ux.x + v.y * R.ux.y + v.z * R.ux.z,
        y: v.x * R.uy.x + v.y * R.uy.y + v.z * R.uy.z,
        z: v.x * R.uz.x + v.y * R.uz.y + v.z * R.uz.z
    });

    // Dirección desde la nave hacia el cuerpo.
    const targetWorld = normalize({
        x: referenceBody.position.x - ship.position.x,
        y: referenceBody.position.y - ship.position.y,
        z: referenceBody.position.z - ship.position.z
    });

    // Dirección radial hacia fuera del cuerpo.
    const upWorld = {
        x: -targetWorld.x,
        y: -targetWorld.y,
        z: -targetWorld.z
    };

    // Velocidad relativa al cuerpo.
    const velocityWorld = normalize({
        x: ship.velocity.vx - (referenceBody.velocity?.vx ?? 0),
        y: ship.velocity.vy - (referenceBody.velocity?.vy ?? 0),
        z: ship.velocity.vz - (referenceBody.velocity?.vz ?? 0)
    });

    return {
        upLocal: normalize(toLocal(upWorld)),
        targetLocal: normalize(toLocal(targetWorld)),
        progradeLocal: normalize(toLocal(velocityWorld))
    };
}


// --------------------------------------------------
// TELEMETRÍA DE LA NAVE
// --------------------------------------------------

function calculateTelemetry(ship, bodies) {
    const SCALE = 1e11;

    const { position, velocity } = ship;
    const sun = bodies.find(body => body.name === 'sun');

    let reference = null;
    let minSurfaceDistance = Infinity;

    // Buscar el cuerpo más cercano dentro del límite.
    bodies.forEach(body => {
        if (body.name === 'sun') return;

        const dx = position.x - body.position.x;
        const dy = position.y - body.position.y;
        const dz = position.z - body.position.z;

        const distance = Math.sqrt(
            dx * dx + dy * dy + dz * dz
        );

        const surfaceDistance = distance - body.radius;

        if (
            distance < body.radius * 200 &&
            surfaceDistance < minSurfaceDistance
        ) {
            minSurfaceDistance = surfaceDistance;
            reference = body;
        }
    });

    // Si estamos lejos de otros cuerpos, usar el Sol.
    if (!reference) {
        reference = sun;
    }

    if (!reference) {
        return {
            reference: 'Unknown',
            velocity: 0,
            altitude: 0,
            heading: 0,
            pitch: 0,
            isSun: false,
            upLocal: { x: 0, y: 1, z: 0 },
            progradeLocal: { x: 0, y: 0, z: 0 },
            targetLocal: { x: 0, y: 0, z: 0 }
        };
    }

    // Posición relativa al cuerpo de referencia.
    const rx = position.x - reference.position.x;
    const ry = position.y - reference.position.y;
    const rz = position.z - reference.position.z;

    const distance = Math.sqrt(
        rx * rx + ry * ry + rz * rz
    );

    // Velocidad relativa al cuerpo de referencia.
    const vx = velocity.vx - reference.velocity.vx;
    const vy = velocity.vy - reference.velocity.vy;
    const vz = velocity.vz - reference.velocity.vz;

    const velocityMagnitude = Math.sqrt(
        vx * vx + vy * vy + vz * vz
    );

    // Vector radial normalizado.
    const upX = distance > 0 ? rx / distance : 0;
    const upY = distance > 0 ? ry / distance : 0;
    const upZ = distance > 0 ? rz / distance : 0;

    // Componente radial de la velocidad.
    const radialVelocity =
        vx * upX + vy * upY + vz * upZ;

    // Velocidad tangencial.
    const tangentX = vx - radialVelocity * upX;
    const tangentY = vy - radialVelocity * upY;
    const tangentZ = vz - radialVelocity * upZ;

    // Rumbo respecto a los ejes globales.
    let heading = Math.atan2(
        tangentX,
        tangentZ
    ) * 180 / Math.PI;

    heading = (heading + 360) % 360;

    // Ángulo de trayectoria respecto al horizonte local.
    const pitch = velocityMagnitude > 0
        ? Math.asin(
            THREE.MathUtils.clamp(
                radialVelocity / velocityMagnitude,
                -1,
                1
            )
        ) * 180 / Math.PI
        : 0;

    const navBall = getNavBallData(ship, reference);

    return {
        reference: reference.name,
        velocity: velocityMagnitude * SCALE,
        altitude: (distance - reference.radius) * SCALE,
        heading,
        pitch,
        isSun: reference.name === 'sun',
        upLocal: navBall.upLocal,
        progradeLocal: navBall.progradeLocal,
        targetLocal: navBall.targetLocal
    };
}


// --------------------------------------------------
// REPRESENTACIÓN DE PLANETAS
// --------------------------------------------------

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

        // Visibilidad según la distancia de la cámara.
        const cameraDistance = camera.position.distanceTo(position.current);
        const visible = cameraDistance < 0.6 || planet.name === 'sun';

        setRender(previous =>
            previous === visible ? previous : visible
        );

        // Relieve según la distancia de la nave a la Tierra.
        if (planet.name === 'earth') {
            const dx = ship.position.x - planet.position.x;
            const dy = ship.position.y - planet.position.y;
            const dz = ship.position.z - planet.position.z;

            const distance = Math.sqrt(
                dx * dx + dy * dy + dz * dz
            );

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
            scale={1}
            relief={relief}
            onClick={onClick}
            explore={explore}
        />
    );
}


// --------------------------------------------------
// ESCENA PRINCIPAL
// --------------------------------------------------

export default function Scene({ onHUDUpdate }) {
    const { camera } = useThree();

    const [paused, setPaused] = useState(false);
    const [direction, setDirection] = useState(1);
    const [speed, setSpeed] = useState(1);
    const [selected, setSelected] = useState('sun');
    const [explore, setExplore] = useState(false);

    // Crear sistema inicial.
    const [initialSystem] = useState(createInitialSystem);

    const [bodies, setBodies] = useState(initialSystem.bodies);
    const [ship] = useState(initialSystem.ship);
    const [ships] = useState([]);

    // Referencias de simulación.
    const bodiesRef = useRef(initialSystem.bodies);
    const controls = useRef();
    const gravity = useRef(new Gravity(G));

    // Estado de proximidad sin provocar renders.
    const nearPlanetRef = useRef(
        isNearPlanet(ship, initialSystem.bodies, PLANET_WARP_ENTRY)
    );

    // Temporizador del HUD.
    const hudTimer = useRef(0);

    // Mantener disponible el callback más reciente.
    const onHUDUpdateRef = useRef(onHUDUpdate);

    useEffect(() => {
        onHUDUpdateRef.current = onHUDUpdate;
    }, [onHUDUpdate]);


    // ----------------------------------------------
    // CAMBIAR NIVEL DE ACELERACIÓN
    // ----------------------------------------------

    const changeTimeWarp = (requestedSpeed) => {
        const nearPlanet = nearPlanetRef.current;
        const maximum = nearPlanet ? 1000 : 100000;

        const validSpeed = TIME_WARP_LEVELS.includes(requestedSpeed)
            ? requestedSpeed
            : 1;

        setSpeed(Math.min(validSpeed, maximum));
    };


    const increaseTimeWarp = () => {
        setSpeed(current => {
            const maximum = nearPlanetRef.current ? 1000 : 100000;

            const nextIndex = TIME_WARP_LEVELS.findIndex(
                level => level > current
            );

            if (nextIndex === -1) return current;

            return Math.min(
                TIME_WARP_LEVELS[nextIndex],
                maximum
            );
        });
    };


    const decreaseTimeWarp = () => {
        setSpeed(current => {
            const previousLevels = TIME_WARP_LEVELS.filter(
                level => level < current
            );

            if (previousLevels.length === 0) return 1;

            return previousLevels[previousLevels.length - 1];
        });
    };


    // ----------------------------------------------
    // CONTROLES DE TECLADO
    // ----------------------------------------------

    useEffect(() => {
        const handleKeyDown = e => {
            switch (e.key.toLowerCase()) {
                case ' ':
                    e.preventDefault();
                    setPaused(p => !p);
                    break;

                case 'x':
                    increaseTimeWarp();
                    break;

                case 'z':
                    decreaseTimeWarp();
                    break;

                case 't':
                    setExplore(e => !e);
                    break;

                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, []);


    // ----------------------------------------------
    // SIMULACIÓN
    // ----------------------------------------------

    useFrame((_, delta) => {

        // ------------------------------------------
        // DETECTAR PROXIMIDAD A PLANETAS
        // ------------------------------------------

        const wasNearPlanet = nearPlanetRef.current;

        // Usamos un margen distinto al entrar y al salir
        // para evitar cambios repetidos en el límite.
        const nearPlanet = isNearPlanet(
            ship,
            bodiesRef.current,
            wasNearPlanet
                ? PLANET_WARP_EXIT
                : PLANET_WARP_ENTRY
        );

        // Al entrar en la zona de un planeta,
        // restablecer automáticamente el tiempo a 1x.
        if (nearPlanet && !wasNearPlanet) {
            setSpeed(1);
        }

        nearPlanetRef.current = nearPlanet;

        // Nunca permitir más de 1000x cerca de un planeta.
        if (nearPlanet && speed > 1000) {
            setSpeed(1000);
        }


        // ------------------------------------------
        // ACTUALIZAR GRAVEDAD Y POSICIONES
        // ------------------------------------------

        if (!paused) {
            // Evitar aplicar un warp superior al permitido.
            const effectiveSpeed = nearPlanet
                ? Math.min(speed, 1000)
                : speed;

            const simDelta =
                delta * TIME * effectiveSpeed * direction;

            const steps = Math.min(
                Math.max(
                    1,
                    Math.ceil(Math.abs(simDelta) / MAX_STEP)
                ),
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


        // ------------------------------------------
        // SEGUIR EL PLANETA SELECCIONADO
        // ------------------------------------------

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


        // ------------------------------------------
        // ACTUALIZAR HUD CADA 0.1 SEGUNDOS
        // ------------------------------------------

        hudTimer.current += delta;

        if (hudTimer.current >= 0.1) {
            hudTimer.current = 0;

            const effectiveSpeed = nearPlanet
                ? Math.min(speed, 1000)
                : speed;

            onHUDUpdateRef.current?.({
                telemetry: calculateTelemetry(
                    ship,
                    bodiesRef.current
                ),
                speed: effectiveSpeed,
                direction,
                paused,
                nearPlanet,

                // Permite que los botones del HUD
                // cambien el nivel de tiempo de Scene.
                setTimeWarp: changeTimeWarp
            });
        }
    });


    // ----------------------------------------------
    // ELEMENTOS 3D
    // ----------------------------------------------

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

            <pointLight
                position={[0, 0, 0]}
                intensity={10}
            />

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