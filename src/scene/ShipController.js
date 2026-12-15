import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Shot from './Shot';
import Explosion from './Explosion';

const SCALE = 1e-7;

const engines = [
    [-.00043,0,.00016],[-.00043,0,-.00016],
    [-.00043,.00016,0],[-.00043,-.00016,0]
];

const cannons = [
    [-.00043,0,.00062],[-.00043,0,-.00062],
    [-.00043,.00062,0],[-.00043,-.00062,0]
];

const wingShape = new THREE.Shape();
wingShape.moveTo(.00012,.00008);
wingShape.lineTo(-.00012,.00011);
wingShape.lineTo(-.00048,.00058);
wingShape.lineTo(-.00065,.00058);
wingShape.lineTo(-.00043,.00002);
wingShape.lineTo(-.0005,-.00008);
wingShape.lineTo(-.00012,-.00011);
wingShape.lineTo(.00012,-.00008);
wingShape.closePath();

const wing = new THREE.ShapeGeometry(wingShape);

function ShipModel({ ship, atmosphere }) {
    const ref = useRef();
    const x = useRef(new THREE.Vector3());
    const y = useRef(new THREE.Vector3());
    const z = useRef(new THREE.Vector3());
    const matrix = useRef(new THREE.Matrix4());

    useFrame(() => {
        if (!ref.current) return;

        const { position: p, R } = ship;
        const a = x.current;
        const b = y.current;
        const c = z.current;

        ref.current.position.set(p.x, p.y, p.z);

        a.copy(R.ux).normalize();
        b.copy(R.uy).addScaledVector(
            a, -R.uy.x*a.x - R.uy.y*a.y - R.uy.z*a.z
        ).normalize();

        c.crossVectors(a, b).normalize();
        b.crossVectors(c, a).normalize();

        ref.current.quaternion.setFromRotationMatrix(
            matrix.current.makeBasis(a, b, c)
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
            <mesh rotation={[0,0,Math.PI/2]}>
                <cylinderGeometry args={[.00009,.000105,.00085,10]}/>
                {material}
            </mesh>

            <mesh position={[.00053,0,0]}
                rotation={[0,0,-Math.PI/2]}>
                <coneGeometry args={[.00009,.00038,10]}/>
                {material}
            </mesh>

            <mesh position={[-.00042,0,0]}
                rotation={[0,0,Math.PI/2]}>
                <cylinderGeometry args={[.00012,.00009,.00018,10]}/>
                {material}
            </mesh>

            <mesh position={[.00012,.000085,0]}
                scale={[.00019,.000065,.000065]}>
                <sphereGeometry args={[1,16,12]}/>
                <meshPhysicalMaterial
                    color="#071c32"
                    metalness={.65}
                    roughness={.12}
                    clearcoat={1}
                />
            </mesh>

            {[1,-1].flatMap(side =>
                [false,true].map(vertical => (
                    <group key={`${side}-${vertical}`}
                        position={vertical
                            ? [0,side*.00007,0]
                            : [0,0,side*.00007]}
                        rotation={vertical
                            ? [0,0,0]
                            : [Math.PI/2,0,0]}>
                        <mesh geometry={wing}>
                            <meshStandardMaterial
                                color="#65717c"
                                metalness={.85}
                                side={THREE.DoubleSide}
                            />
                        </mesh>

                        <mesh position={[-.0002,side*.00025,.000006]}>
                            <boxGeometry args={[.00035,.00024,.000008]}/>
                            {material}
                        </mesh>

                        <mesh position={[-.00029,side*.0004,.000012]}
                            rotation={[0,0,-side*.55]}>
                            <boxGeometry args={[.0002,.000025,.000008]}/>
                            <meshBasicMaterial color="#b84a36"/>
                        </mesh>
                    </group>
                ))
            )}

            {atmosphere && <>
                <mesh>
                    <sphereGeometry args={[.00075,24,16]}/>
                    <meshBasicMaterial
                        color="#36bfff"
                        transparent
                        opacity={.3}
                        blending={THREE.AdditiveBlending}
                        side={THREE.BackSide}
                        depthWrite={false}
                    />
                </mesh>

                <mesh>
                    <sphereGeometry args={[.00062,24,16]}/>
                    <meshBasicMaterial
                        color="#ff7838"
                        transparent
                        opacity={.2}
                        blending={THREE.AdditiveBlending}
                        side={THREE.BackSide}
                        depthWrite={false}
                    />
                </mesh>
            </>}

            {engines.map((p,i) => (
                <group key={i} position={p}>
                    <mesh rotation={[0,0,Math.PI/2]}>
                        <cylinderGeometry args={[.000055,.000075,.00023,12]}/>
                        {material}
                    </mesh>
                    <mesh position={[-.00012,0,0]}>
                        <sphereGeometry args={[.000043,12,10]}/>
                        <meshBasicMaterial
                            color="#00aaff"
                            toneMapped={false}
                        />
                    </mesh>
                </group>
            ))}

            {cannons.map((p,i) => (
                <group key={i} position={p}>
                    <mesh rotation={[0,0,Math.PI/2]}>
                        <cylinderGeometry args={[.000018,.000025,.00038,8]}/>
                        {material}
                    </mesh>
                    <mesh position={[.00019,0,0]}>
                        <sphereGeometry args={[.000025,8,8]}/>
                        <meshBasicMaterial color="#ff572b"/>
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
    const { camera } = useThree();

    const keys = useRef(new Set());
    const cooldown = useRef(0);
    const crashed = useRef(false);
    const atmosphereRef = useRef(false);

    const [shots, setShots] = useState([]);
    const [atmosphere, setAtmosphere] = useState(false);
    const [crashData, setCrashData] = useState(null);

    useEffect(() => {
        camera.near = 1e-9;
        camera.far = 100;
        camera.updateProjectionMatrix();

        const down = e => keys.current.add(e.key.toLowerCase());
        const up = e => keys.current.delete(e.key.toLowerCase());
        const clear = () => keys.current.clear();

        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', clear);

        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
            window.removeEventListener('blur', clear);
        };
    }, [camera]);

    useEffect(() => {
        crashed.current = false;
        atmosphereRef.current = false;
        keys.current.clear();
        cooldown.current = 0;

        setCrashData(null);
        setAtmosphere(false);
        setShots([]);
    }, [ship]);

    useFrame((_, delta) => {
        if (crashed.current) return;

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
                    setShots([]);

                    setCrashData({
                        position: { ...ship.position },
                        size: Math.max(body.radius * .55, 5e-11)
                    });

                    onCrash?.();
                    return true;
                }

                if (d < body.radius * 1.03)
                    inAtmosphere = true;
            }

            if (inAtmosphere !== atmosphereRef.current) {
                atmosphereRef.current = inAtmosphere;
                setAtmosphere(inAtmosphere);
            }

            return false;
        };

        if (checkCollision()) return;

        const k = keys.current;

        if (explore) {
            const f = delta * 60;

            if (k.has('a')) ship.rotateYAxis(f);
            if (k.has('d')) ship.rotateYAxis(-f);
            if (k.has('w')) ship.rotateZAxis(f);
            if (k.has('s')) ship.rotateZAxis(-f);
            if (k.has('q')) ship.rotateXAxis(-f);
            if (k.has('e')) ship.rotateXAxis(f);
            if (k.has('r')) ship.accelerate(delta);
            if (k.has('f')) ship.break(delta);

            cooldown.current -= delta;

            if (k.has('p') && cooldown.current <= 0) {
                const { direction: d, position: p, velocity: v } = ship;
                const n = Math.hypot(d.x, d.y, d.z);

                if (n) {
                    setShots(old => [...old, {
                        id: Math.random(),
                        position: {
                            x: p.x + d.x/n*1e-7,
                            y: p.y + d.y/n*1e-7,
                            z: p.z + d.z/n*1e-7
                        },
                        velocity: {
                            x: d.x/n*1e-5 + v.vx,
                            y: d.y/n*1e-5 + v.vy,
                            z: d.z/n*1e-5 + v.vz
                        },
                        life: 5
                    }]);
                }

                cooldown.current = .25;
            }

            camera.position.set(
                ship.view.x, ship.view.y, ship.view.z
            );
            camera.up.set(
                ship.R.uy.x, ship.R.uy.y, ship.R.uy.z
            );
            camera.lookAt(
                ship.position.x,
                ship.position.y,
                ship.position.z
            );
        }

        if (paused) return;

        const dt = delta * timeScale;
        const steps = Math.min(
            100, Math.max(1, Math.ceil(Math.abs(dt) / 300))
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
            <ShipModel ship={ship} atmosphere={atmosphere}/>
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
                onRemove={id => setShots(
                    old => old.filter(s => s.id !== id)
                )}
            />
        ))}
    </>;
}