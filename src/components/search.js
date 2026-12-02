function cityLabel(city) {
  return [...new Set([city.name, city.state, city.country].filter(Boolean))]
    .join(", ");
}

export function setupSearch({ onSearch, onSelect, showStatus }) {
  const form = document.querySelector("#search-form");
  const input = document.querySelector("#city-input");
  const submitButton = form.querySelector('button[type="submit"]');
  const results = document.querySelector("#city-results");

  function closeResults() {
    results.hidden = true;
    results.replaceChildren();
  }

  function setBusy(busy) {
    input.readOnly = busy;
    submitButton.disabled = busy;
    form.setAttribute("aria-busy", String(busy));
  }

  function showResults(cities) {
    const items = cities.map((city) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = cityLabel(city);

      button.addEventListener("click", async () => {
        input.value = city.name;
        input.focus();
        closeResults();
        setBusy(true);
        try {
          await onSelect(city, cityLabel(city));
        } finally {
          setBusy(false);
        }
      });

      item.append(button);
      return item;
    });

    results.replaceChildren(...items);
    results.hidden = false;
    results.querySelector("button").focus();
  }

  input.addEventListener("input", closeResults);

  form.parentElement.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !results.hidden) {
      event.preventDefault();
      input.focus();
      closeResults();
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (!form.parentElement.contains(event.target)) closeResults();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;

    const query = input.value.trim();
    closeResults();

    if (query.length < 2 || query.length > 100) {
      showStatus("Digite uma cidade com 2 a 100 caracteres.", true);
      input.focus();
      return;
    }

    setBusy(true);
    try {
      const cities = await onSearch(query);
      if (cities?.length) showResults(cities);
    } finally {
      setBusy(false);
    }
  });
}
