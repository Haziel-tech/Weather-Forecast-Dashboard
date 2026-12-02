import {
  formatTemperature,
  formatWindSpeed,
} from "../utils/formatters.js";

function updateIcon(selector, iconCode) {
  const container = document.querySelector(selector);
  container.replaceChildren();

  if (!/^\d{2}[dn]$/.test(iconCode ?? "")) {
    container.textContent = "☁️";
    return;
  }

  const image = document.createElement("img");
  image.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  image.alt = "";

  container.append(image);
}

export function renderCurrentWeather(current, locationName, unit) {
  const condition = current.weather?.[0];

  document.querySelector("#city-name").textContent =
    locationName || current.name || "Localização selecionada";

  document.querySelector("#weather-description").textContent =
    condition?.description || "Condição indisponível";

  document.querySelector("#summary-description").textContent =
    condition?.description || "Condição indisponível";

  document.querySelector("#current-temperature").textContent =
    formatTemperature(current.main.temp, unit);

  document.querySelector("#feels-like").textContent =
    `Sensação térmica: ${formatTemperature(current.main.feels_like, unit)}`;

  document.querySelector("#wind-speed").textContent =
    formatTemperature(current.wind?.speed);

  document.querySelector("#humidity").textContent =
    `${current.main.humidity}%`;

  updateIcon("#hero-weather-icon", condition?.icon);
  updateIcon("#summary-weather-icon", condition?.icon);
}
