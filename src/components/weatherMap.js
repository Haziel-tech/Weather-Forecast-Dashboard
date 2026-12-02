import L from "leaflet";
import "leaflet/dist/leaflet.css";

const worldCenter = [22, 0];
const worldZoom = 0;
const worldBounds = L.latLngBounds([-85.0511, -180], [85.0511, 180]);

export function setupWeatherMap() {
  const viewButton = document.querySelector("#map-view");
  const layerButton = document.querySelector("#map-temperature");
  const legend = document.querySelector("#map-legend");
  const status = document.querySelector("#map-status");
  let marker;
  let showingCity = false;

  const map = L.map("weather-map", {
    scrollWheelZoom: false,
    minZoom: worldZoom,
    zoomControl: false,
  }).setView(worldCenter, worldZoom);

  L.control.zoom({ position: "topright" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
    noWrap: true,
    bounds: worldBounds,
  }).addTo(map);

  const temperatureLayer = L.tileLayer("/api/temperature-map/{z}/{x}/{y}.png", {
    attribution: "OpenWeather",
    maxNativeZoom: 6,
    maxZoom: 19,
    noWrap: true,
    bounds: worldBounds,
    opacity: 0.62,
  });

  function showTemperature(show) {
    layerButton.setAttribute("aria-pressed", String(show));
    legend.hidden = !show;

    if (show) {
      status.textContent = "";
      temperatureLayer.addTo(map);
    } else {
      temperatureLayer.remove();
    }
  }

  temperatureLayer.on("tileerror", () => {
    if (!map.hasLayer(temperatureLayer)) return;
    showTemperature(false);
    status.textContent = "Camada de temperatura indisponível.";
  });

  layerButton.addEventListener("click", () => {
    showTemperature(!map.hasLayer(temperatureLayer));
  });

  function updateView() {
    if (showingCity) {
      map.setView(marker.getLatLng(), 10, { animate: false });
      viewButton.textContent = "Ver mundo";
    } else {
      map.setView(worldCenter, worldZoom, { animate: false });
      viewButton.textContent = "Ver cidade";
    }
  }

  viewButton.addEventListener("click", () => {
    if (!marker) return;
    showingCity = !showingCity;
    updateView();
  });

  showTemperature(true);

  return function showLocation(lat, lon, cityName) {
    marker?.remove();

    const popup = document.createElement("span");
    popup.textContent = cityName;
    marker = L.circleMarker([lat, lon], {
      radius: 6,
      color: "#ffffff",
      weight: 2,
      fillColor: "#254799",
      fillOpacity: 1,
    })
      .addTo(map)
      .bindPopup(popup);

    viewButton.hidden = false;
    if (showingCity) updateView();
  };
}
