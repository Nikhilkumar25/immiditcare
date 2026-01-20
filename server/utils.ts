/**
 * Check if a point is inside a polygon using Ray Casting algorithm
 * @param point [longitude, latitude]
 * @param polygon GeoJSON Polygon coordinates (array of rings, where ring is array of [lng, lat])
 */
export function isPointInPolygon(point: [number, number], polygon: number[][][]): boolean {
    if (!polygon || !Array.isArray(polygon) || polygon.length === 0) return false;
    const ring = polygon[0];
    if (!Array.isArray(ring) || ring.length < 3) return false;

    const x = point[0];
    const y = point[1];

    let inside = false;

    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const pi = ring[i];
        const pj = ring[j];
        if (!pi || !pj || !Array.isArray(pi) || !Array.isArray(pj)) continue;

        const xi = pi[0], yi = pi[1];
        const xj = pj[0], yj = pj[1];

        const intersect = ((yi > y) !== (yj > y))
            && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);

        if (intersect) inside = !inside;
    }

    return inside;
}

export function parseGeoJSON(geometryData: any) {
    try {
        const geo = typeof geometryData === 'string' ? JSON.parse(geometryData) : geometryData;
        if (!geo) return [];

        // Supports Polygon and MultiPolygon
        if (geo.type === 'Polygon') {
            return [geo.coordinates];
        } else if (geo.type === 'MultiPolygon') {
            return geo.coordinates;
        } else if (geo.features) {
            const polygons: any[] = [];
            for (const f of geo.features) {
                if (f.geometry.type === 'Polygon') polygons.push(f.geometry.coordinates);
                else if (f.geometry.type === 'MultiPolygon') polygons.push(...f.geometry.coordinates);
            }
            return polygons;
        }
        return [];
    } catch (e) {
        console.error("Failed to parse GeoJSON", e);
        return [];
    }
}
