type Vector = readonly [number, number, number];
export function mediaFit(min: Vector, max: Vector) {
  const size = Math.max(...max.map((value, i) => value - min[i]!));
  return {
    offset: min.map((value, i) => -(value + max[i]!) / 2) as [number, number, number],
    scale: size > 0 ? 3 / size : 1,
  };
}
