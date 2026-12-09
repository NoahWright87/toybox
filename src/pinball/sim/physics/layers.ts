/**
 * Collision layers let a ramp pass over the playfield. Every ball is on exactly one
 * layer (0 = the playfield, 1+ = ramps); colliders and sensors carry a bitmask of the
 * layers they interact with.
 */
export const PLAYFIELD = 0;

export const layerBit = (layer: number): number => 1 << layer;

export const PLAYFIELD_LAYERS = layerBit(PLAYFIELD);

export const ALL_LAYERS = 0xffff;

export const onLayer = (mask: number, layer: number): boolean => (mask & layerBit(layer)) !== 0;
