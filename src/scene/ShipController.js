
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Shot from './Shot';
import Explosion from './Explosion';

const SCALE = 1e-7;

const engines = [
    [-.00043, 0, .00016],
    [-.00043, 0, -.00016],
    [-.00043, .00016, 0],
    [-.00043, -.00016, 0]
];

const cannons = [
    [-.00043, 0, .00062],
    [-.00043, 0, -.00062],
    [-.00043, .00062, 0],
    [-.00043, -.00062, 0]
];

const wingShape = new THREE.Shape();
wingShape.moveTo(.00012, .00008);
wingShape.lineTo(-.00012, .00011);
wingShape.lineTo(-.00048, .00058);
wingShape.lineTo(-.00065, .00058);
wingShape.lineTo(-.00043, .00002);
wingShape.lineTo(-.0005, -.00008);
wingShape.lineTo(-.00012, -.00011);
wingShape.lineTo(.00012, -.00008);
wingShape.closePath();

const wing = new THREE.ShapeGeometry(wingShape);

function ShipModel({ ship, atmosphere, accelerating }) {
    const ref = useRef();
    const matrix = useRef(new THREE.Matrix4());

    useFrame(() => {
        if (!ref.current) return;

        const { position: p, R } = ship;

        const x = new THREE.Vector3(
            R.ux.x, R.ux.y, R.ux.z
        ).normalize();

        const y = new THREE.Vector3(
            R.uy.x, R.uy.y, R.uy.z
        );

        y.addScaledVector(x, -y.dot(x)).normalize();

        const z = new THREE.Vector3()
            .crossVectors(x, y).normalize();

        y.crossVectors(z, x).normalize();

        ref.current.position.set(p.x, p.y, p.z);

        ref.current.quaternion.setFromRotationMatrix(
            matrix.current.makeBasis(x, y, z)
        );
    });

    const material = (
        <meshStandardMaterial
            color="#65717c"
            metalness={.85}
            roughness={.35}
        />
    );

    return (
        <group ref={ref} scale={SCALE}>

            {/* Fuselaje */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[.00009, .000105, .00085, 10]} />
                {material}
            </mesh>

            {/* Nariz */}
            <mesh
                position={[.00053, 0, 0]}
                rotation={[0, 0, -Math.PI / 2]}
            >
                <coneGeometry args={[.00009, .00038, 10]} />
                {material}
            </mesh>

            {/* Parte trasera */}
            <mesh
                position={[-.00042, 0, 0]}
                rotation={[0, 0, Math.PI / 2]}
            >
                <cylinderGeometry args={[.00012, .00009, .00018, 10]} />
                {material}
            </mesh>

            {/* Cabina */}
            <mesh
                position={[.00012, .000085, 0]}
                scale={[.00019, .000065, .000065]}
            >
                <sphereGeometry args={[1, 16, 12]} />
                <meshPhysicalMaterial
                    color="#071c32"
                    metalness={.65}
                    roughness={.12}
                    clearcoat={1}
                />
            </mesh>

            {/* Alas */}
            {[1, -1].flatMap(side =>
                [false, true].map(vertical => (
                    <group
                        key={`${side}-${vertical}`}
                        position={vertical
                            ? [0, side * .00007, 0]
                            : [0, 0, side * .00007]}
                        rotation={vertical
                            ? [0, 0, 0]
                            : [Math.PI / 2, 0, 0]}
                    >
                        <mesh geometry={wing}>
                            <meshStandardMaterial
                                color="#65717c"
                                metalness={.85}
                                side={THREE.DoubleSide}
                            />
                        </mesh>

                        <mesh
                            position={[-.0002, side * .00025, .000006]}
                        >
                            <boxGeometry args={[.00035, .00024, .000008]} />
                            {material}
                        </mesh>

                        <mesh
                            position={[-.00029, side * .0004, .000012]}
                            rotation={[0, 0, -side * .55]}
                        >
                            <boxGeometry args={[.0002, .000025, .000008]} />
                            <meshBasicMaterial color="#b84a36" />
                        </mesh>
                    </group>
                ))
            )}

            {/* Atmósfera */}
            {atmosphere && <>
                {[
                    ['#36bfff', .3, .00075],
                    ['#ff7838', .2, .00062]
                ].map(([color, opacity, radius], i) => (
                    <mesh key={i}>
                        <sphereGeometry args={[radius, 24, 16]} />
                        <meshBasicMaterial
                            color={color}
                            transparent
                            opacity={opacity}
                            blending={THREE.AdditiveBlending}
                            side={THREE.BackSide}
                            depthWrite={false}
                        />
                    </mesh>
                ))}
            </>}

            {/* Motores */}
            {engines.map((p, i) => (
                <group key={i} position={p}>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry
                            args={[.000055, .000075, .00023, 12]}
                        />
                        {material}
                    </mesh>

                    {accelerating && <>
                        <mesh
                            position={[-.00022, 0, 0]}
                            rotation={[0, 0, -Math.PI / 2]}
                        >
                            <coneGeometry args={[.00009, .00065, 12]} />
                            <meshBasicMaterial
                                color="#0088ff"
                                transparent
                                blending={THREE.AdditiveBlending}
                                depthWrite={false}
                                toneMapped={false}
                            />
                        </mesh>

                        <mesh
                            position={[-.00022, 0, 0]}
                            rotation={[0, 0, -Math.PI / 2]}
                        >
                            <coneGeometry args={[.00005, .00048, 12]} />
                            <meshBasicMaterial
                                color="#55ddff"
                                transparent
                                blending={THREE.AdditiveBlending}
                                depthWrite={false}
                                toneMapped={false}
                            />
                        </mesh>
                    </>}
                </group>
            ))}

            {/* Cañones */}
            {cannons.map((p, i) => (
                <group key={i} position={p}>
                    <mesh rotation={[0, 0, Math.PI / 2]}>
                        <cylinderGeometry
                            args={[.000018, .000025, .00038, 8]}
                        />
                        {material}
                    </mesh>

                    <mesh position={[.00019, 0, 0]}>
                        <sphereGeometry args={[.000025, 8, 8]} />
                        <meshBasicMaterial color="#ff572b" />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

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
    const audio = useRef(null);
    const atmosphereRef = useRef(false);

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

    // Sonido
    const engineSound = on => {
        if (on && !audio.current) {
            const ctx = new (
                window.AudioContext || window.webkitAudioContext
            )();

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.value = 75;
            gain.gain.value = 0;

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();

            gain.gain.setTargetAtTime(
                .2, ctx.currentTime, .08
            );

            audio.current = { ctx, osc, gain };
            ctx.resume();
        }

        if (!on && audio.current) {
            const sound = audio.current;
            audio.current = null;

            sound.gain.gain.setTargetAtTime(
                0, sound.ctx.currentTime, .05
            );

            sound.osc.stop(sound.ctx.currentTime + .2);
            sound.osc.onended = () => sound.ctx.close();
        }
    };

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
    }, [explore, paused]);

    // Configuración de cámara
    useEffect(() => {
        camera.near = 1e-9;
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
    }, [ship]);

    // Pausa
    useEffect(() => {
        if (!explore || paused) {
            keys.current.delete('r');
            setAccelerating(false);
            engineSound(false);
            mouse.current.dragging = false;
        }
    }, [explore, paused]);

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
            const distance = baseOffset.length();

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
