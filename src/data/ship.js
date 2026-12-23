
import Dinamics from '../services/dinamicsService';

const G = 6.674e-11;
const VIEW = 1.5e-9;
const AXES = ['ux', 'uy', 'uz'];
const copy = v => ({ ...v });

export default class Ship extends Dinamics {
    constructor(data = {}) {
        super();

        this.userId = data.userId ?? Math.random();

        this.position = copy(
            data.position || { x: 0.1, y: 0, z: 0 }
        );

        this.velocity = {
            vx: data.velocity?.vx ?? 0,
            vy: data.velocity?.vy ?? 0,
            vz: data.velocity?.vz ?? 0
        };

        this.R = Object.fromEntries(AXES.map((k, i) => [
            k,
            copy(data.R?.[k] || {
                x: +(i === 0),
                y: +(i === 1),
                z: +(i === 2)
            })
        ]));

        this.direction = copy(
            data.direction || { x: 1, y: 0, z: 0 }
        );

        this.updateView();
    }

    getData() {
        return {
            userId: this.userId,
            position: copy(this.position),
            velocity: copy(this.velocity),
            direction: copy(this.direction),
            R: this.getOrientation()
        };
    }

    getOrientation() {
        return Object.fromEntries(
            AXES.map(k => [k, copy(this.R[k])])
        );
    }

    updateShip(R, position, velocity, direction) {
        this.R = Object.fromEntries(
            AXES.map(k => [k, copy(R[k])])
        );

        this.position = copy(position);

        if (velocity) this.velocity = copy(velocity);
        if (direction) this.direction = copy(direction);

        return this.updateView();
    }

    rotateAxis(axis, angle, factor) {
        const rotation = angle * factor;

        AXES.filter(k => k !== axis).forEach(k => {
            this.R[k] = this.rotate(
                rotation, this.R[axis], [this.R[k]]
            )[0];
        });

        this.direction = this.rotate(
            rotation, this.R[axis], [this.direction]
        )[0];

        return this.updateView();
    }

    rotateXAxis(a) {
        return this.rotateAxis('ux', a, 0.06);
    }

    rotateYAxis(a) {
        return this.rotateAxis('uy', a, 0.03);
    }

    rotateZAxis(a) {
        return this.rotateAxis('uz', a, 0.03);
    }

    applyGravity(bodies = [], delta = 0) {
        bodies.forEach(b => {
            const d = {
                x: b.position.x - this.position.x,
                y: b.position.y - this.position.y,
                z: b.position.z - this.position.z
            };

            const r2 = d.x*d.x + d.y*d.y + d.z*d.z;

            if (!r2) return;

            const f = G * b.mass * delta /
                (r2 * Math.sqrt(r2));

            this.velocity.vx += d.x * f;
            this.velocity.vy += d.y * f;
            this.velocity.vz += d.z * f;
        });

        return this;
    }

    moveShip(delta = 1) {
        ['x', 'y', 'z'].forEach(k => {
            this.position[k] += this.velocity[`v${k}`] * delta;
        });

        return this.updateView();
    }

    updateView() {
        this.view = {
            x: this.position.x - this.direction.x * VIEW,
            y: this.position.y - this.direction.y * VIEW,
            z: this.position.z - this.direction.z * VIEW
        };

        return this;
    }

    accelerate(delta = 1) {
        const n = Math.hypot(
            this.direction.x,
            this.direction.y,
            this.direction.z
        );

        if (!n) return this;

        const a = 2e-8 * delta / n;

        this.velocity.vx += this.direction.x * a;
        this.velocity.vy += this.direction.y * a;
        this.velocity.vz += this.direction.z * a;

        return this;
    }

    break(delta = 1) {
        const f = 0.4 ** delta;

        ['vx', 'vy', 'vz'].forEach(k => {
            this.velocity[k] *= f;
        });

        if (Math.hypot(
            this.velocity.vx,
            this.velocity.vy,
            this.velocity.vz
        ) < 0.0001) {
            this.velocity = { vx: 0, vy: 0, vz: 0 };
        }

        return this;
    }
}
