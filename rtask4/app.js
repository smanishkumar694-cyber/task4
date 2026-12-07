const form = document.querySelector("#search-form");
const input = document.querySelector("#city-input");
const button = document.querySelector("#search-button");
const message = document.querySelector("#search-message");
const welcomeCard = document.querySelector("#welcome-card");
const results = document.querySelector("#weather-results");
const forecastList = document.querySelector("#forecast-list");

const weatherDescriptions = {
  0: { label: "Clear sky", day: "☀️", night: "🌙" },
  1: { label: "Mainly clear", day: "🌤️", night: "🌙" },
  2: { label: "Partly cloudy", day: "⛅", night: "☁️" },
  3: { label: "Overcast", day: "☁️", night: "☁️" },
  45: { label: "Fog", day: "🌫️", night: "🌫️" },
  48: { label: "Rime fog", day: "🌫️", night: "🌫️" },
  51: { label: "Light drizzle", day: "🌦️", night: "🌧️" },
  53: { label: "Drizzle", day: "🌦️", night: "🌧️" },
  55: { label: "Heavy drizzle", day: "🌧️", night: "🌧️" },
  56: { label: "Freezing drizzle", day: "🌧️", night: "🌧️" },
  57: { label: "Heavy freezing drizzle", day: "🌧️", night: "🌧️" },
  61: { label: "Light rain", day: "🌦️", night: "🌧️" },
  63: { label: "Rain", day: "🌧️", night: "🌧️" },
  65: { label: "Heavy rain", day: "🌧️", night: "🌧️" },
  66: { label: "Freezing rain", day: "🌧️", night: "🌧️" },
  67: { label: "Heavy freezing rain", day: "🌧️", night: "🌧️" },
  71: { label: "Light snow", day: "🌨️", night: "🌨️" },
  73: { label: "Snow", day: "🌨️", night: "🌨️" },
  75: { label: "Heavy snow", day: "❄️", night: "❄️" },
  77: { label: "Snow grains", day: "🌨️", night: "🌨️" },
  80: { label: "Rain showers", day: "🌦️", night: "🌧️" },
  81: { label: "Rain showers", day: "🌧️", night: "🌧️" },
  82: { label: "Heavy showers", day: "⛈️", night: "⛈️" },
  85: { label: "Snow showers", day: "🌨️", night: "🌨️" },
  86: { label: "Heavy snow showers", day: "❄️", night: "❄️" },
  95: { label: "Thunderstorm", day: "⛈️", night: "⛈️" },
  96: { label: "Thunderstorm with hail", day: "⛈️", night: "⛈️" },
  99: { label: "Thunderstorm with hail", day: "⛈️", night: "⛈️" },
};

function getWeather(code, isDay = true) {
  const weather = weatherDescriptions[code] ?? {
    label: "Conditions unavailable",
    day: "🌤️",
    night: "🌙",
  };
  return { label: weather.label, icon: isDay ? weather.day : weather.night };
}

function setMessage(text, state = "") {
  message.textContent = text;
  message.className = `search-message${state ? ` ${state}` : ""}`;
}

function formatTemperature(value) {
  return `${Math.round(value)}°`;
}

function formatDate(dateString, options) {
  return new Intl.DateTimeFormat(undefined, options).format(new Date(`${dateString}T12:00:00`));
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather service returned ${response.status}`);
  }
  return response.json();
}

async function findCity(city) {
  const params = new URLSearchParams({
    name: city,
    count: "1",
    language: "en",
    format: "json",
  });
  const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  return data.results?.[0] ?? null;
}

async function getForecast({ latitude, longitude }) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",
    timezone: "auto",
    forecast_days: "6",
  });
  return fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`);
}

function renderForecast(data, location) {
  const current = data.current;
  const daily = data.daily;
  const currentWeather = getWeather(current.weather_code, current.is_day === 1);
  const place = [location.name, location.admin1, location.country]
    .filter((part, index, parts) => part && parts.indexOf(part) === index)
    .join(", ");

  document.querySelector("#city-name").textContent = place;
  document.querySelector("#current-date").textContent = formatDate(current.time.slice(0, 10), {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  document.querySelector("#current-icon").textContent = currentWeather.icon;
  document.querySelector("#current-temperature").textContent = formatTemperature(current.temperature_2m);
  document.querySelector("#current-condition").textContent = currentWeather.label;
  document.querySelector("#feels-like").textContent = `Feels like ${formatTemperature(current.apparent_temperature)}`;
  document.querySelector("#wind-speed").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.querySelector("#humidity").textContent = `${current.relative_humidity_2m}%`;

  const sunrise = new Date(daily.sunrise[0]);
  const sunset = new Date(daily.sunset[0]);
  const daylightMinutes = Math.round((sunset - sunrise) / 60000);
  document.querySelector("#daylight").textContent =
    `${Math.floor(daylightMinutes / 60)}h ${daylightMinutes % 60}m`;

  forecastList.replaceChildren();
  daily.time.slice(1, 6).forEach((date, index) => {
    const forecastIndex = index + 1;
    const weather = getWeather(daily.weather_code[forecastIndex]);
    const row = document.createElement("div");
    const dayName = document.createElement("span");
    const icon = document.createElement("span");
    const temperatures = document.createElement("span");
    const high = document.createElement("span");
    const low = document.createElement("span");

    row.className = "forecast-day";
    dayName.className = "forecast-day-name";
    dayName.textContent = formatDate(date, { weekday: "short" });
    icon.className = "forecast-icon";
    icon.setAttribute("aria-label", weather.label);
    icon.textContent = weather.icon;
    temperatures.className = "forecast-temperatures";
    high.className = "forecast-high";
    high.textContent = formatTemperature(daily.temperature_2m_max[forecastIndex]);
    low.className = "forecast-low";
    low.textContent = formatTemperature(daily.temperature_2m_min[forecastIndex]);

    temperatures.append(high, low);
    row.append(dayName, icon, temperatures);
    forecastList.append(row);
  });

  welcomeCard.hidden = true;
  results.hidden = false;
  setMessage(`Showing live weather for ${location.name}`, "success");
}

async function searchWeather(city) {
  button.disabled = true;
  button.querySelector("span").textContent = "Loading";
  input.setAttribute("aria-invalid", "false");
  setMessage(`Finding ${city}...`);

  try {
    const location = await findCity(city);
    if (!location) {
      input.setAttribute("aria-invalid", "true");
      results.hidden = true;
      welcomeCard.hidden = false;
      setMessage(`We couldn't find "${city}". Check the spelling and try again.`, "error");
      return;
    }

    const forecast = await getForecast(location);
    renderForecast(forecast, location);
  } catch (error) {
    console.error("Unable to load weather:", error);
    results.hidden = true;
    welcomeCard.hidden = false;
    setMessage("Weather couldn't be loaded right now. Please try again.", "error");
  } finally {
    button.disabled = false;
    button.querySelector("span").textContent = "Search";
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = input.value.trim();

  if (!city) {
    input.setAttribute("aria-invalid", "true");
    setMessage("Enter a city name to search.", "error");
    input.focus();
    return;
  }

  if (city.length > 80) {
    input.setAttribute("aria-invalid", "true");
    setMessage("City names must be 80 characters or fewer.", "error");
    input.focus();
    return;
  }

  searchWeather(city);
});
