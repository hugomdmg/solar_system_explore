
class DinamicsService {

    crossProduct(v1, v2) {
        return {
            x: v1.y * v2.z - v1.z * v2.y,
            y: v1.z * v2.x - v1.x * v2.z,
            z: v1.x * v2.y - v1.y * v2.x
        };
    }

    magnitude(v) {
        return Math.sqrt(
            v.x * v.x +
            v.y * v.y +
            v.z * v.z
        );
    }

    distance(point1, point2) {
        return this.magnitude({
            x: point1.x - point2.x,
            y: point1.y - point2.y,
            z: point1.z - point2.z
        });
    }

    unitaryVector(v) {
        const magnitude = this.magnitude(v);

        if (magnitude === 0) {
            return { x: 0, y: 0, z: 0 };
        }

        return {
            x: v.x / magnitude,
            y: v.y / magnitude,
            z: v.z / magnitude
        };
    }

    rotate(alfa, rotationAxis, cartesianCoordinates) {
        const axis = this.unitaryVector(rotationAxis);

        const { x: ux, y: uy, z: uz } = axis;

        const cos = Math.cos(alfa);
        const sin = Math.sin(alfa);
        const oneMinusCos = 1 - cos;

        return cartesianCoordinates.map(point => {
            const { x, y, z } = point;

            return {
                x:
                    x * (cos + ux * ux * oneMinusCos) +
                    y * (ux * uy * oneMinusCos - uz * sin) +
                    z * (ux * uz * oneMinusCos + uy * sin),

                y:
                    x * (uy * ux * oneMinusCos + uz * sin) +
                    y * (cos + uy * uy * oneMinusCos) +
                    z * (uy * uz * oneMinusCos - ux * sin),

                z:
                    x * (uz * ux * oneMinusCos - uy * sin) +
                    y * (uz * uy * oneMinusCos + ux * sin) +
                    z * (cos + uz * uz * oneMinusCos)
            };
        });
    }

    rotateXAxis(alfa, cartesianCoordinates) {
        return this.rotate(
            alfa,
            { x: 1, y: 0, z: 0 },
            cartesianCoordinates
        );
    }

    rotateYAxis(alfa, cartesianCoordinates) {
        return this.rotate(
            alfa,
            { x: 0, y: 1, z: 0 },
            cartesianCoordinates
        );
    }

    rotateZAxis(alfa, cartesianCoordinates) {
        return this.rotate(
            alfa,
            { x: 0, y: 0, z: 1 },
            cartesianCoordinates
        );
    }

    rotationMatrix(v, m) {
        return {
            x: m.ux.x * v.x + m.uy.x * v.y + m.uz.x * v.z,
            y: m.ux.y * v.x + m.uy.y * v.y + m.uz.y * v.z,
            z: m.ux.z * v.x + m.uy.z * v.y + m.uz.z * v.z
        };
    }
}

export default DinamicsService;
