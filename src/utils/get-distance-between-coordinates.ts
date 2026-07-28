export interface Coordinate {
  latitude: number
  longitude: number
}

export function getDistanceBetweenCoordinates(
  from: Coordinate,
  to: Coordinate,
) {
  if (from.latitude === to.latitude && from.longitude === to.longitude) {
    return 0
  }
  const fromRadians = (Math.PI / 180) * from.latitude
  const toRadians = (Math.PI / 180) * to.latitude
  const theta = from.longitude - to.longitude
  let dist =
    Math.sin(fromRadians) * Math.sin(toRadians) +
    Math.cos(fromRadians) * Math.cos(toRadians) * Math.cos(theta)
  dist = Math.acos(dist)
  dist = dist * (180 / Math.PI)
  dist = dist * 60 * 1.1515
  return dist
}
