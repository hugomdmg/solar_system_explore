import { useRef, useState, useEffect, useCallback } from 'react';
import { useFrame, useThree, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls, Environment, Line } from '@react-three/drei';
import planets from '../infrastructure/data_planets';
import Planet from './Planet';
import Gravity from '../infrastructure/gravity';
import Ship from '../infrastructure/ship';
import Shot from '../infrastructure/shot';
import Api from '../infrastructure/api';

let G = 6.674 * Math.pow(10, -11) / Math.pow(10, 4);

planets.forEach((planet) => {
    planet.mass = planet.mass / Math.pow(10, 33);
    planet.position.x = planet.position.x / Math.pow(10, 11);
    planet.radius = planet.radius / Math.pow(10, 11);

    if (planet.name !== 'sun') {
        planet.velocity.vz = Math.sqrt(
            G * planets[0].mass / planet.position.x
        ) / 3;
    }
});

const api = new Api();

console.log(api.get('/send-email'));

export default function Scene() {
    const gravity = new Gravity(G);
    const { camera } = useThree();

    const orbitControlsRef = useRef();

    const [bodies, setBodies] = useState(planets);
    const [lastUpdate, setLastUpdate] = useState(Date.now());

    const [simulationState, setSimulationState] = useState({
        selectedPlanet: planets[0],
        t: -200000,
        explore: false,
        scale: 1
    });

    const [ships, setShips] = useState([]);
    const [shots, setShots] = useState([]);

    // No necesitamos el setter porque la nave no se reemplaza.
    const [ship] = useState(() => new Ship());

    const updateShips = async () => {
        setShots(await api.getShotsData());

        const result = await api.getShips(ship.getData());

        const updatedShips = result.map((shipData) => {
            const newShip = new Ship(shipData);
            newShip.setShipHorientation();
            return newShip;
        });

        setShips(updatedShips);
    };

    const handleKeyDown = useCallback((event) => {
        ship.actionShip(event);

        switch (event.key) {
            case 'x':
                setSimulationState((prev) => ({
                    ...prev,
                    t: prev.t + 100000
                }));
                break;

            case 'z':
                setSimulationState((prev) => ({
                    ...prev,
                    t: prev.t - 100000
                }));
                break;

            case 't':
                setSimulationState((prev) => ({
                    ...prev,
                    explore: !prev.explore
                }));
                break;

            case 'p':
                api.sendShots(new Shot(ship));
                break;

            default:
                break;
        }
    }, [ship]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleKeyDown]);

    useFrame(() => {
        const now = Date.now();

        if (now - lastUpdate > 30) {
            updateShips();
            setLastUpdate(now);
        }

        const { explore, selectedPlanet, t } = simulationState;

        if (explore) {
            if (simulationState.scale !== 100) {
                setSimulationState((prev) => ({
                    ...prev,
                    scale: 100
                }));
            }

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
            if (simulationState.scale !== 1) {
                setSimulationState((prev) => ({
                    ...prev,
                    scale: 1
                }));
            }
        }

        setBodies((prevPlanets) =>
            gravity.gravitationalField(prevPlanets, t)
        );

        bodies.forEach((body) => {
            if (body.name === selectedPlanet.name && !explore) {
                const { x, y, z } = body.position;

                if (orbitControlsRef.current) {
                    orbitControlsRef.current.target.set(x, y, z);
                    camera.lookAt(x, y, z);
                    orbitControlsRef.current.update();
                }
            }
        });
    });

    return (
        <>
            <mesh position={[1, 0.1, 1]}>
                <sphereGeometry args={[0.01, 128, 128]} />
                <meshStandardMaterial
                    map={useLoader(THREE.TextureLoader, '/maps/ship.jpg')}
                />
            </mesh>

            {shots.map((shot, index) => (
                <mesh
                    key={index}
                    position={[
                        shot.position.x,
                        shot.position.y,
                        shot.position.z
                    ]}
                >
                    <sphereGeometry args={[0.0004, 64, 64]} />
                    <meshStandardMaterial
                        color="red"
                        emissive="red"
                        opacity={1}
                    />
                </mesh>
            ))}

            {ships.map((n_ship, index) => (
                n_ship.userId !== ship.userId ? (
                    <Line
                        key={index}
                        points={n_ship.getPoints()}
                        color="skyblue"
                        lineWidth={2}
                    />
                ) : null
            ))}

            <Line
                points={ship.getPoints()}
                color="skyblue"
                lineWidth={2}
            />

            {bodies.map((planet, index) => (
                <Planet
                    render={
                        camera.position.distanceTo(planet.position) < 0.6 ||
                        planet.name === 'sun'
                    }
                    key={index}
                    planet={planet}
                    scale={simulationState.scale}
                    onClick={() =>
                        setSimulationState((prev) => ({
                            ...prev,
                            selectedPlanet: planet
                        }))
                    }
                />
            ))}

            <ambientLight intensity={0.04} />
            <pointLight position={[0, 0, 0]} intensity={10} decay={1} />

            <Environment files="/maps/stars.jpg" background />

            <OrbitControls
                ref={orbitControlsRef}
                maxDistance={simulationState.explore ? 500 : 50}
                minDistance={simulationState.explore ? 1 : 0.00001}
            />
        </>
    );
}