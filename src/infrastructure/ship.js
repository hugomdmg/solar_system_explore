
import Dinamics from '../services/dinamicsService';

const G = 6.674e-11;

export default class Ship extends Dinamics {
    userId = Math.random();

    R = {
        ux: { x: 1, y: 0, z: 0 },
        uy: { x: 0, y: 1, z: 0 },
        uz: { x: 0, y: 0, z: 1 }
    };

    originalShape = [
        { z: 0.0002, x: 0.0003, y: -0.0002 },
        { z: -0.0002, x: 0.0003, y: -0.0002 },
        { z: -0.0003, x: 0.0003, y: -0.0001 },
        { z: -0.0002, x: 0.0003, y: 0 },
        { z: 0.0002, x: 0.0003, y: 0 },
        { z: 0.0003, x: 0.0003, y: -0.0001 },
        { z: 0.0002, x: 0.0003, y: -0.0002 },
        { z: 0.0001, x: 0.0012, y: -0.0002 },
        { z: -0.0001, x: 0.0012, y: -0.0002 },
        { z: -0.0002, x: 0.0003, y: -0.0002 },
        { z: -0.0005, x: 0, y: -0.0002 },
        { z: -0.0001, x: 0.0012, y: -0.0002 },
        { z: 0.0001, x: 0.0012, y: -0.0002 },
        { z: 0.0005, x: 0, y: -0.0002 },
        { z: 0.0002, x: 0.0003, y: -0.0002 },
        { z: 0.0001, x: 0.0012, y: -0.0002 },
        { z: 0.0002, x: 0.0003, y: 0 },
        { z: -0.0002, x: 0.0003, y: 0 },
        { z: -0.0001, x: 0.0012, y: -0.0002 }
    ];

    shape = [];

    position = { x: 0.1, y: 0, z: 0 };
    velocity = { vx: 0, vy: 0, vz: 0 };
    direction = { x: 1, y: 0, z: 0 };
    view = { x: 0, y: 0, z: 0 };

    constructor(data) {
        super();

        if (data) {
            this.position = { ...data.position };

            this.velocity = {
                vx: data.velocity?.vx ?? 0,
                vy: data.velocity?.vy ?? 0,
                vz: data.velocity?.vz ?? 0
            };

            if (data.R) {
                this.R = {
                    ux: { ...data.R.ux },
                    uy: { ...data.R.uy },
                    uz: { ...data.R.uz }
                };
            }

            if (data.direction) {
                this.direction = { ...data.direction };
            }

            this.userId = data.userId ?? this.userId;
        }

        this.setShipHorientation();
        this.updateView();
    }

    getData() {
        return {
            userId: this.userId,
            position: { ...this.position },
            velocity: { ...this.velocity },
            direction: { ...this.direction },
            R: {
                ux: { ...this.R.ux },
                uy: { ...this.R.uy },
                uz: { ...this.R.uz }
            }
        };
    }

    updateShip(R, position, velocity, direction) {
        this.R = {
            ux: { ...R.ux },
            uy: { ...R.uy },
            uz: { ...R.uz }
        };

        this.position = { ...position };

        if (velocity) this.velocity = { ...velocity };
        if (direction) this.direction = { ...direction };

        this.setShipHorientation();
        this.updateView();

        return this;
    }

    rotateXAxis(angle) {
        const rotation = angle * 0.06;

        this.R.uy = this.rotate(rotation, this.R.ux, [this.R.uy])[0];
        this.R.uz = this.rotate(rotation, this.R.ux, [this.R.uz])[0];
        this.direction = this.rotate(rotation, this.R.ux, [this.direction])[0];

        this.setShipHorientation();
        this.updateView();

        return this;
    }

    rotateYAxis(angle) {
        const rotation = angle * 0.03;

        this.R.ux = this.rotate(rotation, this.R.uy, [this.R.ux])[0];
        this.R.uz = this.rotate(rotation, this.R.uy, [this.R.uz])[0];
        this.direction = this.rotate(rotation, this.R.uy, [this.direction])[0];

        this.setShipHorientation();
        this.updateView();

        return this;
    }

    rotateZAxis(angle) {
        const rotation = angle * 0.03;

        this.R.ux = this.rotate(rotation, this.R.uz, [this.R.ux])[0];
        this.R.uy = this.rotate(rotation, this.R.uz, [this.R.uy])[0];
        this.direction = this.rotate(rotation, this.R.uz, [this.direction])[0];

        this.setShipHorientation();
        this.updateView();

        return this;
    }

    applyGravity(bodies = [], delta = 0) {
        const acceleration = { x: 0, y: 0, z: 0 };

        for (const body of bodies) {
            const dx = body.position.x - this.position.x;
            const dy = body.position.y - this.position.y;
            const dz = body.position.z - this.position.z;

            const distanceSquared = dx * dx + dy * dy + dz * dz;

            if (distanceSquared === 0) continue;

            const distance = Math.sqrt(distanceSquared);
            const factor = G * body.mass / (distanceSquared * distance);

            acceleration.x += dx * factor;
            acceleration.y += dy * factor;
            acceleration.z += dz * factor;
        }

        this.velocity.vx += acceleration.x * delta;
        this.velocity.vy += acceleration.y * delta;
        this.velocity.vz += acceleration.z * delta;

        return this;
    }

    moveShip(delta = 1) {
        this.position.x += this.velocity.vx * delta;
        this.position.y += this.velocity.vy * delta;
        this.position.z += this.velocity.vz * delta;

        this.updateView();

        return this;
    }

    updateView() {
        const distance = 0.0000001;

        this.view = {
            x: this.position.x - this.direction.x * distance,
            y: this.position.y - this.direction.y * distance,
            z: this.position.z - this.direction.z * distance
        };
    }

    getPoints() {
        return this.shape.map(point => [
            point.x + this.position.x,
            point.y + this.position.y,
            point.z + this.position.z
        ]);
    }

    accelerate(delta = 1) {
        const norm = Math.hypot(
            this.direction.x,
            this.direction.y,
            this.direction.z
        );

        if (!norm) return this;

        const acceleration = 0.00001 * delta / norm;

        this.velocity.vx += this.direction.x * acceleration;
        this.velocity.vy += this.direction.y * acceleration;
        this.velocity.vz += this.direction.z * acceleration;

        return this;
    }

    break(delta = 1) {
        const factor = Math.pow(0.4, delta);
        const minSpeed = 0.0001;

        this.velocity.vx *= factor;
        this.velocity.vy *= factor;
        this.velocity.vz *= factor;

        if (
            Math.hypot(
                this.velocity.vx,
                this.velocity.vy,
                this.velocity.vz
            ) < minSpeed
        ) {
            this.velocity = { vx: 0, vy: 0, vz: 0 };
        }

        return this;
    }

    setShipHorientation() {
        const scale = 0.00001;

        this.shape = this.originalShape.map(point => ({
            x: point.x * scale,
            y: point.y * scale,
            z: point.z * scale
        }));

        return this;
    }

    getOrientation() {
        return {
            ux: { ...this.R.ux },
            uy: { ...this.R.uy },
            uz: { ...this.R.uz }
        };
    }
}
