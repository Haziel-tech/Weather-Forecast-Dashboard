import Chart from "chart.js/auto";
import { formatDate, temperatureValue } from "../utils/formatters.js";

let temperatureChart;
let rainfallChart;

export function renderWeatherCharts(forecast, unit) {
  temperatureChart?.destroy();
  rainfallChart?.destroy();

  const hasForecast = Boolean(forecast?.list?.length);
  for (const message of document.querySelectorAll(".chart-empty")) {
    message.hidden = hasForecast;
    if (!hasForecast) message.textContent = "Previsão indisponível.";
  }
  if (!hasForecast) {
    temperatureChart = undefined;
    rainfallChart = undefined;
    return;
  }

  const timezone = forecast.city?.timezone ?? 0;

  // Oito intervalos de três horas: aproximadamente 24 horas.
  const upcoming = forecast.list.slice(0, 8);

  temperatureChart = new Chart(
    document.querySelector("#weather-chart"),
    {
      type: "line",
      data: {
        labels: upcoming.map((item) =>
          formatDate(item.dt, timezone, {
            hour: "2-digit",
            minute: "2-digit",
          })
        ),
        datasets: [
          {
            label: `Temperatura (°${unit})`,
            data: upcoming.map((item) =>
              Number(temperatureValue(item.main.temp, unit).toFixed(1))
            ),
            borderColor: "#4d65b3",
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#4d65b3",
            pointRadius: 2.5,
            pointHoverRadius: 5,
            borderWidth: 1.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: {
            grid: { color: "#edf0f7" },
            ticks: { color: "#53607c", maxRotation: 0 },
          },
          y: {
            ticks: {
              color: "#53607c",
              maxTicksLimit: 5,
              callback: (value) => `${value} °${unit}`,
            },
            grid: { color: "#edf0f7" },
          },
        },
      },
    }
  );

  const days = new Map();

  for (const item of forecast.list) {
    const date = new Date((item.dt + timezone) * 1000);
    const key = date.toISOString().slice(0, 10);

    if (!days.has(key)) {
      days.set(key, {
        timestamp: item.dt,
        rain: 0,
      });
    }

    days.get(key).rain += item.rain?.["3h"] ?? 0;
  }

  const rainfall = [...days.values()].slice(0, 5);

  rainfallChart = new Chart(
    document.querySelector("#rainfall-chart"),
    {
      type: "bar",
      data: {
        labels: rainfall.map((day) =>
          formatDate(day.timestamp, timezone, {
            day: "2-digit",
            month: "2-digit",
          })
        ),
        datasets: [
          {
            label: "Chuva prevista (mm)",
            data: rainfall.map((day) =>
              Number(day.rain.toFixed(2))
            ),
            backgroundColor: "#4d65b3",
            hoverBackgroundColor: "#294790",
            borderRadius: 3,
            maxBarThickness: 23,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: "#53607c", maxRotation: 0 },
          },
          y: {
            beginAtZero: true,
            grid: { color: "#edf0f7" },
            ticks: { color: "#53607c", maxTicksLimit: 4 },
          },
        },
      },
    }
  );
}
