
import Dinamics from '../services/dinamicsService';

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

            this.R = data.R || this.R;
            this.direction = data.direction || this.direction;
            this.userId = data.userId ?? this.userId;
        }

        this.setShipHorientation();
        this.updateView();
    }

    getData() {
        return {
            userId: this.userId,
            position: this.position,
            velocity: this.velocity,
            direction: this.direction,
            R: this.R
        };
    }

    updateShip(R, position, velocity, direction) {
        this.R = R;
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

    moveShip(delta = 1) {
        this.position.x += this.velocity.vx * delta;
        this.position.y += this.velocity.vy * delta;
        this.position.z += this.velocity.vz * delta;

        this.updateView();
        return this;
    }

    updateView() {
        this.view = {
            x: this.position.x - this.direction.x * 0.02,
            y: this.position.y - this.direction.y * 0.02,
            z: this.position.z - this.direction.z * 0.02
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

        const acceleration = 0.01 * delta / norm;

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

        if (Math.hypot(
            this.velocity.vx,
            this.velocity.vy,
            this.velocity.vz
        ) < minSpeed) {
            this.velocity = { vx: 0, vy: 0, vz: 0 };
        }

        return this;
    }

    setShipHorientation() {
        this.shape = this.originalShape.map(point =>
            this.rotationMatrix(point, this.R)
        );

        return this;
    }
}
