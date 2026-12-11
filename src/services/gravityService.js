class GravityService {
    constructor(gravity) {
        this.g = gravity;
    }

    distance(point1, point2) {
        const dx = point1.x - point2.x;
        const dy = point1.y - point2.y;
        const dz = point1.z - point2.z;

        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    axisGravity(axis, distance, point1, point2, mass2) {
        if (distance === 0) return 0;

        return (
            -this.g * mass2 * (point1[axis] - point2[axis])
        ) / Math.pow(distance, 3);
    }

    acceleration(body, otherBody) {
        const d = this.distance(body.position, otherBody.position);

        if (d === 0) {
            return { ax: 0, ay: 0, az: 0 };
        }

        return {
            ax: this.axisGravity(
                'x', d, body.position, otherBody.position, otherBody.mass
            ),
            ay: this.axisGravity(
                'y', d, body.position, otherBody.position, otherBody.mass
            ),
            az: this.axisGravity(
                'z', d, body.position, otherBody.position, otherBody.mass
            )
        };
    }

    velocityVector(body, acceleration, t) {
        const { ax, ay, az } = acceleration;
        const { vx, vy, vz } = body.velocity;

        return {
            position: {
                x: body.position.x + vx * t + 0.5 * ax * t * t,
                y: body.position.y + vy * t + 0.5 * ay * t * t,
                z: body.position.z + vz * t + 0.5 * az * t * t
            },
            velocity: {
                vx: vx + ax * t,
                vy: vy + ay * t,
                vz: vz + az * t
            }
        };
    }

    gravitationalField(bodies, t) {
        // Calculamos las aceleraciones usando las posiciones originales
        const accelerations = bodies.map((body, i) => {
            const totalAcceleration = {
                ax: 0,
                ay: 0,
                az: 0
            };

            bodies.forEach((otherBody, j) => {
                if (i === j) return;

                const a = this.acceleration(body, otherBody);

                totalAcceleration.ax += a.ax;
                totalAcceleration.ay += a.ay;
                totalAcceleration.az += a.az;
            });

            return totalAcceleration;
        });

        // Actualizamos todos los cuerpos simultáneamente
        return bodies.map((body, i) => {
            const { position, velocity } = this.velocityVector(
                body,
                accelerations[i],
                t
            );

            return {
                ...body,
                position,
                velocity
            };
        });
    }
}

export default GravityService;