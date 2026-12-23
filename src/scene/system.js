import * as THREE from 'three';
import planetsData from '../data/data_planets';
import Ship from '../data/ship';

export const G = 6.674e-11;
export const SCALE = 1e11;

export const dist = (a, b) => Math.hypot(
    a.x - b.x,
    a.y - b.y,
    a.z - b.z
);

export function createSystem() {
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

export function telemetry(ship, bodies) {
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
