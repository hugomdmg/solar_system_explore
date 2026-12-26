import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Shot from './Shot';
import Explosion from './Explosion';
import ShipModel from './ShipModel';
import useEngineSound from './useEngineSound';

export default function ShipController({
    ship,
    bodies = [],
    explore,
    paused = false,
    timeScale = 86400,
    onCrash
}) {
    const { camera, gl } = useThree();

    const keys = useRef(new Set());
    const cooldown = useRef(0);
    const crashed = useRef(false);
    const atmosphereRef = useRef(false);
    const engineSound = useEngineSound();

    // Cámara orbital
    const mouse = useRef({
        dragging: false,
        lastX: 0,
        lastY: 0,
        yaw: 0,
        pitch: 0
    });

    const [shots, setShots] = useState([]);
    const [atmosphere, setAtmosphere] = useState(false);
    const [crashData, setCrashData] = useState(null);
    const [accelerating, setAccelerating] = useState(false);

    // Teclado
    useEffect(() => {
        const down = e => {
            const key = e.key.toLowerCase();
            keys.current.add(key);

            if (
                key === 'r' &&
                explore &&
                !paused &&
                !crashed.current
            ) {
                setAccelerating(true);
                engineSound(true);
            }
        };

        const up = e => {
            const key = e.key.toLowerCase();
            keys.current.delete(key);

            if (key === 'r') {
                setAccelerating(false);
                engineSound(false);
            }
        };

        const clear = () => {
            keys.current.clear();
            setAccelerating(false);
            engineSound(false);
        };

        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', clear);

        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
            window.removeEventListener('blur', clear);
            clear();
        };
    }, [explore, paused, engineSound]);

    // Configuración de cámara
    useEffect(() => {
        camera.near = 1e-10;
        camera.far = 100;
        camera.updateProjectionMatrix();
    }, [camera]);

    // Ratón: botón derecho para orbitar
    useEffect(() => {
        const canvas = gl.domElement;

        const down = e => {
            if (e.button !== 2) return;

            e.preventDefault();

            if (!explore || paused) return;

            mouse.current.dragging = true;
            mouse.current.lastX = e.clientX;
            mouse.current.lastY = e.clientY;
        };

        const move = e => {
            if (!mouse.current.dragging) return;

            const dx = e.clientX - mouse.current.lastX;
            const dy = e.clientY - mouse.current.lastY;

            mouse.current.lastX = e.clientX;
            mouse.current.lastY = e.clientY;

            mouse.current.yaw -= dx * 0.005;
            mouse.current.pitch -= dy * 0.005;

            mouse.current.pitch = THREE.MathUtils.clamp(
                mouse.current.pitch,
                -Math.PI / 2 + 0.05,
                Math.PI / 2 - 0.05
            );
        };

        const up = () => {
            mouse.current.dragging = false;
        };

        const contextMenu = e => e.preventDefault();

        canvas.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        canvas.addEventListener('contextmenu', contextMenu);

        return () => {
            canvas.removeEventListener('pointerdown', down);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            canvas.removeEventListener('contextmenu', contextMenu);
        };
    }, [gl, explore, paused]);

    // Reinicio
    useEffect(() => {
        crashed.current = false;
        atmosphereRef.current = false;
        keys.current.clear();
        cooldown.current = 0;

        mouse.current.yaw = 0;
        mouse.current.pitch = 0;
        mouse.current.dragging = false;

        setCrashData(null);
        setAtmosphere(false);
        setShots([]);
        setAccelerating(false);

        engineSound(false);
    }, [ship, engineSound]);

    // Pausa
    useEffect(() => {
        if (!explore || paused) {
            keys.current.delete('r');
            setAccelerating(false);
            engineSound(false);
            mouse.current.dragging = false;
        }
    }, [explore, paused, engineSound]);

    // Actualización
    useFrame((_, delta) => {
        if (crashed.current) return;

        // Colisiones
        const checkCollision = () => {
            let inAtmosphere = false;

            for (const body of bodies) {
                const d = Math.hypot(
                    ship.position.x - body.position.x,
                    ship.position.y - body.position.y,
                    ship.position.z - body.position.z
                );

                if (d <= body.radius) {
                    crashed.current = true;
                    keys.current.clear();

                    setAccelerating(false);
                    engineSound(false);
                    setShots([]);

                    setCrashData({
                        position: { ...ship.position },
                        size: Math.max(body.radius * .55, 5e-11)
                    });

                    onCrash?.();
                    return true;
                }

                if (d < body.radius * 1.03) {
                    inAtmosphere = true;
                }
            }

            if (inAtmosphere !== atmosphereRef.current) {
                atmosphereRef.current = inAtmosphere;
                setAtmosphere(inAtmosphere);
            }

            return false;
        };

        if (checkCollision()) return;

        const k = keys.current;

        if (explore && !paused) {
            const f = delta * 60;

            // Movimiento de nave
            if (k.has('a')) ship.rotateYAxis(f);
            if (k.has('d')) ship.rotateYAxis(-f);
            if (k.has('w')) ship.rotateZAxis(f);
            if (k.has('s')) ship.rotateZAxis(-f);
            if (k.has('q')) ship.rotateXAxis(-f);
            if (k.has('e')) ship.rotateXAxis(f);

            if (k.has('r')) ship.accelerate(delta);
            if (k.has('f')) ship.break(delta);

            // Disparos
            cooldown.current -= delta;

            if (k.has('p') && cooldown.current <= 0) {
                const {
                    direction: d,
                    position: p,
                    velocity: v
                } = ship;

                const n = Math.hypot(d.x, d.y, d.z);

                if (n) {
                    setShots(old => [...old, {
                        id: Math.random(),

                        position: {
                            x: p.x + d.x / n * 1e-7,
                            y: p.y + d.y / n * 1e-7,
                            z: p.z + d.z / n * 1e-7
                        },

                        velocity: {
                            x: d.x / n * 1e-5 + v.vx,
                            y: d.y / n * 1e-5 + v.vy,
                            z: d.z / n * 1e-5 + v.vz
                        },

                        life: 5
                    }]);
                }

                cooldown.current = .25;
            }

            // ==================================
            // CÁMARA ORBITAL ALREDEDOR DE LA NAVE
            // ==================================

            const target = new THREE.Vector3(
                ship.position.x,
                ship.position.y,
                ship.position.z
            );

            // Vector desde la nave hasta la cámara
            const baseOffset = new THREE.Vector3(
                ship.view.x - ship.position.x,
                ship.view.y - ship.position.y,
                ship.view.z - ship.position.z
            );

            // Distancia constante
            const distance = baseOffset.length()*0.1;

            // Eje vertical de la nave
            const up = new THREE.Vector3(
                ship.R.uy.x,
                ship.R.uy.y,
                ship.R.uy.z
            ).normalize();

            // Giro horizontal alrededor de la nave
            baseOffset.applyAxisAngle(
                up,
                mouse.current.yaw
            );

            // Eje horizontal de rotación
            const right = new THREE.Vector3()
                .crossVectors(
                    baseOffset.clone().negate().normalize(),
                    up
                )
                .normalize();

            // Giro vertical
            baseOffset.applyAxisAngle(
                right,
                mouse.current.pitch
            );

            // Mantener distancia
            baseOffset.setLength(distance);

            // Colocar cámara en su órbita
            camera.position.copy(target).add(baseOffset);

            // Mirar siempre hacia la nave
            camera.up.copy(up);
            camera.lookAt(target);
        }

        if (paused) return;

        // Física
        const dt = delta * timeScale;

        const steps = Math.min(
            100,
            Math.max(1, Math.ceil(Math.abs(dt) / 300))
        );

        const step = dt / steps;

        for (let i = 0; i < steps; i++) {
            ship.applyGravity(bodies, step);
            ship.moveShip(step);

            if (checkCollision()) return;
        }
    });

    return <>
        {!crashed.current && (
            <ShipModel
                ship={ship}
                atmosphere={atmosphere}
                accelerating={accelerating}
            />
        )}

        {crashData && (
            <Explosion
                position={crashData.position}
                size={crashData.size}
            />
        )}

        {shots.map(shot => (
            <Shot
                key={shot.id}
                shot={shot}
                onRemove={id =>
                    setShots(old =>
                        old.filter(s => s.id !== id)
                    )
                }
            />
        ))}
    </>;
}
