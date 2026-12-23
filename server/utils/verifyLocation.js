const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";
const TIMEOUT_MS = Number(process.env.LOCATION_TIMEOUT_MS || 5000);

// Quick offline rejection of points that are clearly not in Nepal.
const NEPAL_BOX = { minLat: 26.3, maxLat: 30.5, minLon: 80.0, maxLon: 88.3 };

// Optional: restrict reports to your service area, for example the
// Kathmandu Valley, with  LOCATION_BOUNDS=27.55,85.15,27.85,85.60
// (minLat,minLon,maxLat,maxLon) in server/.env. Leave unset for all of Nepal.
function getServiceArea() {
  const raw = process.env.LOCATION_BOUNDS;
  if (!raw) return null;

  const [minLat, minLon, maxLat, maxLon] = raw.split(",").map(Number);

  return [minLat, minLon, maxLat, maxLon].every(Number.isFinite)
    ? { minLat, minLon, maxLat, maxLon }
    : null;
}

const inside = (lat, lon, box) =>
  lat >= box.minLat &&
  lat <= box.maxLat &&
  lon >= box.minLon &&
  lon <= box.maxLon;

// Small cache so repeat submissions do not hit Nominatim again
const cache = new Map();

const invalid = (detected, message) => ({
  valid: false,
  detected,
  message,
});

/**
 * Checks that the selected map location is a real point in Nepal.
 *
 *  1. latitude / longitude must be valid numbers
 *  2. inside Nepal's bounding box (and the optional service area)
 *  3. reverse geocoding (OpenStreetMap) must report country "np"
 *
 * If the reverse-geocoding service cannot be reached, step 3 is skipped
 * so a network problem never blocks a citizen from reporting.
 */
export async function verifyLocation(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);

  // 1. Must be real coordinates
  if (
    latitude === undefined ||
    latitude === null ||
    latitude === "" ||
    longitude === undefined ||
    longitude === null ||
    longitude === "" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  ) {
    return invalid(
      "Not selected",
      "Please select a valid location on the map."
    );
  }

  // 2. Must be inside Nepal (and the service area, if configured)
  if (!inside(lat, lon, NEPAL_BOX)) {
    return invalid(
      "Outside Nepal",
      "The selected location is outside Nepal."
    );
  }

  const serviceArea = getServiceArea();

  if (serviceArea && !inside(lat, lon, serviceArea)) {
    return invalid(
      "Outside service area",
      "The selected location is outside our service area."
    );
  }

  // 3. Must really be in Nepal according to the map data
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;

  if (cache.has(key)) return cache.get(key);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const url = `${NOMINATIM_URL}?format=jsonv2&addressdetails=1&zoom=10&lat=${lat}&lon=${lon}`;

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        // Required by the OpenStreetMap usage policy
        "User-Agent": "CivicCare/1.0 (civic issue reporting platform)",
        "Accept-Language": "en",
      },
    });

    if (!response.ok) {
      throw new Error(`Geocoder responded ${response.status}`);
    }

    const data = await response.json();

    let result;

    if (data.error) {
      // Open water or a point that belongs to no country
      result = invalid(
        "Unknown location",
        "The selected location could not be found on the map."
      );
    } else if (data.address?.country_code !== "np") {
      result = invalid(
        "Outside Nepal",
        "The selected location is outside Nepal."
      );
    } else {
      result = {
        valid: true,
        detected: data.display_name || "Nepal",
      };
    }

    cache.set(key, result);
    return result;
  } catch (error) {
    console.error("Location verification skipped:", error.message);
    return { valid: true, skipped: true, detected: null };
  } finally {
    clearTimeout(timer);
  }
}