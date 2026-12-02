import express from 'express';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const OPENWEATHER_URL = 'https://api.openweathermap.org';

app.use(express.json());

class ApiError extends Error {
    constructor(status, message) {
    super(message);
    this.status = status;
  }
}


// Consulta a OpenWeather sem expor a chave ao navegador.

async function fetchWeatherData(path, parameters = {}) {
    const apiKey = process.env.OPENWEATHER_API_KEY;

    if (!apiKey) {
        throw new ApiError(503, "Configure a chave da OpenWeather no servidor para consultar o clima.");
    }

    const url = new URL(path, OPENWEATHER_URL);

    url.search = new URLSearchParams({ ...parameters, appid: apiKey }).toString();

    let response;

    try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new ApiError(502,"Não foi possível conectar ao serviço de clima. Tente novamente.");
}

if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new ApiError(
        502,"Verifique a ativação e as permissões da chave da OpenWeather.");
    }

    if (response.status === 429) {
      throw new ApiError(
        503,"Limite de consultas atingido. Tente novamente mais tarde.");
    }

    throw new ApiError(502, "O serviço de clima não conseguiu responder.");
  }

  try {
    return await response.json();
  } catch {
    throw new ApiError(502, "O serviço de clima retornou uma resposta inválida.");
  }
}

function parseCoordinate(value, minimum, maximum) {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  const coordinate = Number(value);

  if (
    !Number.isFinite(coordinate) ||
    coordinate < minimum ||
    coordinate > maximum
  ) {
    return null;
  }

  return coordinate;
}

// Verifica se o servidor está funcionando.

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Servidor funcionando!",
  });
});


// Busca cidades pelo nome.
// Exemplo: /api/cities?q=São Paulo

app.get("/api/cities", async (req, res, next) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (query.length < 2 || query.length > 100) {
    return res.status(400).json({
      error: "Informe uma cidade com 2 a 100 caracteres.",
    });
  }

  try {
    const cities = await fetchWeatherData("/geo/1.0/direct", {
      q: query,
      limit: 5,
    });

    res.json(
      cities.map((city) => ({
        name: city.local_names?.pt || city.name,
        state: city.state || "",
        country: city.country,
        lat: city.lat,
        lon: city.lon,
      }))
    );
  } catch (error) {
    next(error);
  }
});


// Retorna o clima atual e a previsão para as coordenadas.
// Exemplo: /api/weather?lat=-23.55&lon=-46.63

app.get("/api/weather", async (req, res, next) => {
  const lat = parseCoordinate(req.query.lat, -90, 90);
  const lon = parseCoordinate(req.query.lon, -180, 180);

  if (lat === null || lon === null) {
    return res.status(400).json({
      error: "Informe latitude e longitude válidas.",
    });
  }

  const parameters = {
    lat,
    lon,
    units: "metric",
    lang: "pt_br",
  };

  try {
    const [current, forecast] = await Promise.all([
      fetchWeatherData("/data/2.5/weather", parameters),
      fetchWeatherData("/data/2.5/forecast", parameters),
    ]);

    res.json({ current, forecast });
  } catch (error) {
    next(error);
  }
});

app.get("/api/temperature-map/:z/:x/:y.png", async (req, res, next) => {
  const { z, x, y } = req.params;
  const zoom = Number(z);
  const tileCount = 2 ** zoom;

  if (
    ![z, x, y].every((value) => /^\d+$/.test(value)) ||
    zoom > 6 ||
    Number(x) >= tileCount ||
    Number(y) >= tileCount
  ) {
    return res.status(400).json({ error: "Coordenadas do mapa inválidas." });
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return next(new ApiError(503, "Chave da OpenWeather não configurada."));
  }

  const url = new URL(
    `/map/temp_new/${zoom}/${Number(x)}/${Number(y)}.png`,
    "https://tile.openweathermap.org"
  );
  url.searchParams.set("appid", apiKey);

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/png")) {
      throw new Error("Resposta inválida do serviço de mapas.");
    }

    const image = Buffer.from(await response.arrayBuffer());
    res.set("Cache-Control", "public, max-age=600").type("png").send(image);
  } catch {
    next(new ApiError(502, "A camada de temperatura está indisponível."));
  }
});

app.use("/api", (req, res) => {
  res.status(404).json({
    error: "Rota não encontrada.",
  });
});

app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));

// Centraliza as mensagens de erro.

app.use((error, req, res, next) => {
  const status = error instanceof ApiError ? error.status : 500;
  const message =
    error instanceof ApiError
      ? error.message
      : "Ocorreu um erro interno no servidor.";

  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Servidor iniciado na porta ${PORT}`);
});
