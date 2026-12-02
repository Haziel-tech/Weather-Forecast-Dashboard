const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

export function renderForecast(forecast, { dayCount, unit }) {
  const container = document.querySelector("#forecast");

  if (!container) return;

  container.replaceChildren();

  if (!forecast?.list?.length) {
    const message = document.createElement("p");
    message.className = "empty-state";
    message.textContent = "Previsão indisponível.";
    container.append(message);
    return;
  }

  const timezone = forecast.city?.timezone ?? 0;
  const days = new Map();

  for (const item of forecast.list) {
    // Ajusta o horário para a cidade consultada.
    const localDate = new Date((item.dt + timezone) * 1000);
    const dayKey = localDate.toISOString().slice(0, 10);
    const minutes = localDate.getUTCHours() * 60 + localDate.getUTCMinutes();
    const distanceFromNoon = Math.abs(minutes - 12 * 60);

    if (!days.has(dayKey)) {
      days.set(dayKey, {
        date: localDate,
        min: item.main.temp,
        max: item.main.temp,
        weather: item.weather?.[0],
        distanceFromNoon,
      });

      continue;
    }

    const day = days.get(dayKey);

    day.min = Math.min(day.min, item.main.temp);
    day.max = Math.max(day.max, item.main.temp);

    // Usa a condição mais próxima do meio-dia como resumo.
    if (distanceFromNoon < day.distanceFromNoon) {
      day.weather = item.weather?.[0];
      day.distanceFromNoon = distanceFromNoon;
    }
  }

  const fragment = document.createDocumentFragment();

  for (const day of [...days.values()].slice(0, dayCount)) {
    const article = document.createElement("article");
    article.className = "forecast-item";

    const iconCode = day.weather?.icon;
    let icon;

    if (/^\d{2}[dn]$/.test(iconCode ?? "")) {
      icon = document.createElement("img");
      icon.src =
        `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
      icon.alt = "";
      icon.loading = "lazy";
    } else {
      icon = document.createElement("span");
      icon.textContent = "☁️";
      icon.setAttribute("aria-hidden", "true");
    }

    icon.className = "forecast-icon";

    const details = document.createElement("div");

    const date = document.createElement("h3");
    date.className = "forecast-day";
    date.textContent = dateFormatter.format(day.date);

    const description = document.createElement("p");
    description.className = "forecast-description";
    description.textContent =
      day.weather?.description || "Sem descrição";

    const temperature = document.createElement("p");
    temperature.className = "forecast-temperature";

    const min = Math.round(temperatureValue(day.min, unit));
    const max = Math.round(temperatureValue(day.max, unit));
    const unitName = unit === "F" ? "Fahrenheit" : "Celsius";

    temperature.textContent = `${min}° / ${max}°`;
    temperature.setAttribute(
      "aria-label",
      `Mínima de ${min} e máxima de ${max} graus ${unitName}`
    );

    details.append(date, description);
    article.append(icon, details, temperature);
    fragment.append(article);
  }

  container.append(fragment);
}
import { temperatureValue } from "../utils/formatters.js";

