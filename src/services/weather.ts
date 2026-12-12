import * as Location from 'expo-location';

import type { WeatherInfo } from '@/types/wardrobe';

const WEATHER_CODE_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Icy fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  56: 'Freezing drizzle',
  57: 'Heavy freezing drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Heavy freezing rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Rain showers',
  81: 'Moderate showers',
  82: 'Heavy showers',
  85: 'Snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Severe thunderstorm',
};

function cToF(celsius: number): number {
  return Math.round((celsius * 9) / 5 + 32);
}

export function describeWeatherCode(code: number): string {
  return WEATHER_CODE_LABELS[code] ?? 'Mixed conditions';
}

export function weatherIconName(code: number): string {
  if (code === 0 || code === 1) return 'sunny-outline';
  if (code === 2) return 'partly-sunny-outline';
  if (code === 3 || code === 45 || code === 48) return 'cloudy-outline';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy-outline';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow-outline';
  if (code >= 95) return 'thunderstorm-outline';
  return 'partly-sunny-outline';
}

async function resolveCityFromName(cityQuery: string): Promise<{
  city: string;
  latitude: number;
  longitude: number;
}> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery.trim())}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Could not look up that city right now.');
  }
  const data = (await res.json()) as {
    results?: { name: string; admin1?: string; country_code?: string; latitude: number; longitude: number }[];
  };
  const match = data.results?.[0];
  if (!match) {
    throw new Error(`No matching city found for "${cityQuery}".`);
  }
  const labelParts = [match.name, match.admin1 || match.country_code].filter(Boolean);
  return {
    city: labelParts.join(', '),
    latitude: match.latitude,
    longitude: match.longitude,
  };
}

async function resolveCurrentGpsLocation(): Promise<{
  city: string;
  latitude: number;
  longitude: number;
}> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error(
      'Location permission was denied. Enable Location in iPhone Settings or set a Manual City in Settings.'
    );
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  let city = 'Your Area';
  try {
    const places = await Location.reverseGeocodeAsync({
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    });
    const first = places[0];
    if (first) {
      const name = first.city || first.subregion || first.district || first.name;
      const region = first.region || first.isoCountryCode;
      city = [name, region].filter(Boolean).join(', ') || city;
    }
  } catch {
    // Reverse geocoding can fail occasionally on simulators; coordinates still work.
  }

  return {
    city,
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
  };
}

export async function fetchLocalWeather(manualCity?: string): Promise<WeatherInfo> {
  const location =
    manualCity && manualCity.trim().length > 0
      ? await resolveCityFromName(manualCity)
      : await resolveCurrentGpsLocation();

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&wind_speed_unit=mph&timezone=auto&forecast_days=1`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Weather service error (${res.status}).`);
  }

  const data = (await res.json()) as {
    current?: {
      temperature_2m: number;
      apparent_temperature: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    daily?: {
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_probability_max?: number[];
    };
  };

  if (!data.current) {
    throw new Error('Weather data was unavailable for this location.');
  }

  const tempC = Math.round(data.current.temperature_2m);
  const feelsC = Math.round(data.current.apparent_temperature);
  const highC = Math.round(data.daily?.temperature_2m_max?.[0] ?? tempC);
  const lowC = Math.round(data.daily?.temperature_2m_min?.[0] ?? tempC);
  const precipProb = Math.round(data.daily?.precipitation_probability_max?.[0] ?? 0);
  const code = data.current.weather_code ?? 0;
  const windMph = Math.round(data.current.wind_speed_10m ?? 0);
  const windKmh = Math.round((data.current.wind_speed_10m ?? 0) * 1.60934);

  return {
    city: location.city,
    latitude: location.latitude,
    longitude: location.longitude,
    temperatureC: tempC,
    temperatureF: cToF(tempC),
    feelsLikeC: feelsC,
    feelsLikeF: cToF(feelsC),
    highC,
    highF: cToF(highC),
    lowC,
    lowF: cToF(lowC),
    windMph,
    windKmh,
    precipProb,
    weatherCode: code,
    condition: describeWeatherCode(code),
    fetchedAt: Date.now(),
  };
}
