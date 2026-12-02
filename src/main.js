import { setupSearch } from "./components/search.js";
import { renderCurrentWeather } from "./components/currentWeather.js";
import { renderForecast } from "./components/forecast.js";
import { renderWeatherCharts } from "./components/weatherChart.js";
import { setupWeatherMap } from "./components/weatherMap.js";
import { searchCities, getWeather } from "./services/weather.js";
import { getCurrentLocation } from "./services/geolocation.js";
import { formatTemperature } from "./utils/formatters.js";

const status = document.querySelector("#status-message");
const locationButton = document.querySelector("#location-button");
const unitSelect = document.querySelector("#temperature-unit");
const range = document.querySelector("#forecast-range");
const clockTime = document.querySelector("#current-time");
const clockDate = document.querySelector("#current-date");
const greeting = document.querySelector("#greeting");

const timeOptions = { hour: "2-digit", minute: "2-digit" };
const dateOptions = { dateStyle: "full" };
const localTime = new Intl.DateTimeFormat("pt-BR", timeOptions);
const localDate = new Intl.DateTimeFormat("pt-BR", dateOptions);
const cityTime = new Intl.DateTimeFormat("pt-BR", { ...timeOptions, timeZone: "UTC" });
const cityDate = new Intl.DateTimeFormat("pt-BR", { ...dateOptions, timeZone: "UTC" });

let activeWeather;
let cityTimezone = null;
let latestRequest = 0;
let dayCount = 5;

function updateClock() {
  const hasCity = cityTimezone !== null;
  const date = new Date(Date.now() + (cityTimezone ?? 0) * 1000);
  const hour = hasCity ? date.getUTCHours() : date.getHours();

  clockTime.textContent = (hasCity ? cityTime : localTime).format(date);
  clockDate.textContent = (hasCity ? cityDate : localDate).format(date);
  greeting.textContent = hour < 12 ? "Bom dia!" : hour < 18 ? "Boa tarde!" : "Boa noite!";
}

function showStatus(message, isError = false, quiet = false) {
  status.classList.toggle("error", isError);
  status.classList.toggle("sr-only", quiet);
  status.textContent = message;
}

async function runRequest(message, action, { background = false } = {}) {
  const requestId = ++latestRequest;
  const isCurrent = () => requestId === latestRequest;

  locationButton.disabled = !background;
  showStatus(message);

  try {
    return await action(isCurrent);
  } catch (error) {
    if (isCurrent()) {
      showStatus(
        error instanceof Error ? error.message : "Não foi possível consultar o clima.",
        true
      );
    }
  } finally {
    if (isCurrent()) locationButton.disabled = false;
  }
}

function renderForecastList() {
  if (!activeWeather) return;
  renderForecast(activeWeather.forecast, { dayCount, unit: unitSelect.value });
}

function renderWeather() {
  if (!activeWeather) return;
  const { current, forecast, name } = activeWeather;
  const unit = unitSelect.value;

  renderCurrentWeather(current, name, unit);
  renderForecastList();
  renderWeatherCharts(forecast, unit);
}

const showLocation = setupWeatherMap();

async function displayWeather(lat, lon, name, isCurrent) {
  const data = await getWeather(lat, lon);
  if (!isCurrent()) return;

  const locationName = name || data.current.name || "Localização selecionada";
  activeWeather = { ...data, name: locationName };
  cityTimezone = data.current.timezone ?? 0;

  renderWeather();
  showLocation(data.current.coord.lat, data.current.coord.lon, locationName);
  document.querySelector("#chart-location").textContent = locationName;
  updateClock();
  showStatus(`Dados meteorológicos atualizados para ${locationName}.`, false, true);
}

setupSearch({
  onSearch(query) {
    return runRequest(`Buscando cidades para “${query}”…`, async (isCurrent) => {
      const cities = await searchCities(query);
      if (!isCurrent()) return;
      if (!cities.length) throw new Error("Cidade não encontrada. Confira o nome.");

      const count = cities.length;
      showStatus(count === 1 ? "Uma cidade encontrada." : `${count} cidades encontradas.`, false, true);
      return cities;
    });
  },
  onSelect({ lat, lon }, name) {
    return runRequest(`Consultando o clima de ${name}…`, (isCurrent) =>
      displayWeather(lat, lon, name, isCurrent)
    );
  },
  showStatus,
});

locationButton.addEventListener("click", () => {
  runRequest("Obtendo sua localização…", async (isCurrent) => {
    const { lat, lon } = await getCurrentLocation();
    if (!isCurrent()) return;

    showStatus("Consultando o clima da sua localização…");
    await displayWeather(lat, lon, undefined, isCurrent);
  });
});

unitSelect.addEventListener("change", () => {
  const unit = unitSelect.value;
  document.querySelector("#map-legend-max").textContent = formatTemperature(30, unit);

  if (activeWeather) {
    renderWeather();
  } else {
    document.querySelector("#current-temperature").textContent = `-- °${unit}`;
    document.querySelector("#feels-like").textContent = `Sensação térmica: -- °${unit}`;
  }
});

range.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-days]");
  if (!button) return;

  dayCount = Number(button.dataset.days);
  for (const option of range.querySelectorAll("button")) {
    option.setAttribute("aria-pressed", String(option === button));
  }
  renderForecastList();
});

updateClock();
setInterval(updateClock, 1000);
runRequest(
  "Consultando o clima de São Paulo…",
  (isCurrent) => displayWeather(-23.5505, -46.6333, "São Paulo, Brasil", isCurrent),
  { background: true }
);
