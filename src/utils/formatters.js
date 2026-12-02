export function temperatureValue(value, unit = "C") {
  return unit === "F" ? (value * 9) / 5 + 32 : value;
}

export function formatTemperature(value, unit = "C") {
  const number = Number.isFinite(value)
    ? Math.round(temperatureValue(value, unit))
    : "--";

  return `${number} °${unit}`;
}

export function formatWindSpeed(value) {
  return Number.isFinite(value)
    ? `${Math.round(value * 3.6)} km/h`
    : "-- km/h";
}

export function formatDate(timestamp, timezone = 0, options = {}) {
  const date = new Date((timestamp + timezone) * 1000);

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    ...options,
  }).format(date);
}
