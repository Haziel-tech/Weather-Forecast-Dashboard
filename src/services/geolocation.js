export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Seu navegador não oferece geolocalização."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      (error) => {
        const messages = {
          1: "Permita o acesso à localização ou busque uma cidade.",
          2: "Sua localização está indisponível. Busque uma cidade.",
          3: "A localização demorou para responder. Tente novamente.",
        };

        reject(
          new Error(messages[error.code] || "Erro ao obter localização.")
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  });
}