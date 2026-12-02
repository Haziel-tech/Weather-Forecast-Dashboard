async function request(path, parameters) {
  const query = new URLSearchParams(parameters);

  let response;

  try {
    response = await fetch(`${path}?${query}`, {
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error("Não foi possível conectar ao servidor de clima. Tente novamente.");
  }

  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Não foi possível consultar o servidor de clima.");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Não foi possível consultar o clima.");
  }

  return data;
}

export async function searchCities(city) {
  return request("/api/cities", { q: city });
}

export async function getWeather(lat, lon) {
  return request("/api/weather", { lat, lon });
}
