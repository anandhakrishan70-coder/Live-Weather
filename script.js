
// ======================================
// WEATHER PRO 2.0
// Open-Meteo + Fetch API + Chart.js
// ======================================

// HTML Elements
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const themeBtn = document.getElementById("themeBtn");
const unitBtn = document.getElementById("unitBtn");
const message = document.getElementById("message");

const weatherCard = document.getElementById("weatherCard");
const hourlySection = document.getElementById("hourlySection");
const forecastSection = document.getElementById("forecastSection");
const chartSection = document.getElementById("chartSection");

let currentWeatherData = null;
let currentPlace = null;
let useFahrenheit = false;
let temperatureChart = null;

// Weather codes
const weatherTypes = {
    0: ["Clear Sky", "☀️"],
    1: ["Mainly Clear", "🌤️"],
    2: ["Partly Cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Fog", "🌫️"],
    48: ["Rime Fog", "🌫️"],
    51: ["Light Drizzle", "🌦️"],
    53: ["Drizzle", "🌧️"],
    55: ["Heavy Drizzle", "🌧️"],
    56: ["Freezing Drizzle", "🌧️"],
    57: ["Heavy Freezing Drizzle", "🌧️"],
    61: ["Light Rain", "🌧️"],
    63: ["Moderate Rain", "🌧️"],
    65: ["Heavy Rain", "⛈️"],
    66: ["Freezing Rain", "🌧️"],
    67: ["Heavy Freezing Rain", "⛈️"],
    71: ["Light Snow", "🌨️"],
    73: ["Snow", "❄️"],
    75: ["Heavy Snow", "❄️"],
    77: ["Snow Grains", "❄️"],
    80: ["Rain Showers", "🌦️"],
    81: ["Moderate Showers", "🌧️"],
    82: ["Heavy Showers", "⛈️"],
    85: ["Snow Showers", "🌨️"],
    86: ["Heavy Snow Showers", "❄️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm with Hail", "⛈️"],
    99: ["Heavy Thunderstorm", "⛈️"]
};

// Get weather description
function getWeather(code) {
    return weatherTypes[code] || ["Unknown", "🌡️"];
}

// Temperature conversion
function formatTemp(value) {
    const temp = useFahrenheit
        ? (value * 9 / 5) + 32
        : value;

    return `${Math.round(temp)}°${useFahrenheit ? "F" : "C"}`;
}

// ======================================
// 1. SEARCH CITY
// ======================================

async function searchCity(city) {

    if (!city.trim()) {
        showMessage("Please enter a city name.");
        return;
    }

    setLoading(true);
    hideWeather();

    try {

        const geoURL =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error("City search failed. Please try again.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Try another city.");
        }

        const place = geoData.results[0];

        await fetchWeather(
            place.latitude,
            place.longitude,
            `${place.name}, ${place.country}`
        );

        saveHistory(place.name);

    } catch (error) {

        showMessage(error.message);

    } finally {

        setLoading(false);

    }
}

// ======================================
// 2. FETCH WEATHER DATA
// ======================================

async function fetchWeather(latitude, longitude, cityName) {

    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,uv_index&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto&forecast_days=5`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Weather service unavailable.");
    }

    const data = await response.json();

    if (!data.current || !data.daily || !data.hourly) {
        throw new Error("Weather information is incomplete.");
    }

    currentWeatherData = data;
    currentPlace = cityName;

    displayCurrentWeather(data, cityName);
    displayHourlyForecast(data);
    displayFiveDayForecast(data);
    displayTemperatureChart(data);

    weatherCard.hidden = false;
    hourlySection.hidden = false;
    forecastSection.hidden = false;
    chartSection.hidden = false;

    showMessage("");
}

// ======================================
// 3. CURRENT WEATHER
// ======================================

function displayCurrentWeather(data, cityName) {

    const current = data.current;
    const daily = data.daily;

    const [condition, icon] =
        getWeather(current.weather_code);

    document.getElementById("cityName").textContent =
        cityName;

    document.getElementById("date").textContent =
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("weatherIcon").textContent =
        current.is_day ? icon : "🌙";

    document.getElementById("temperature").textContent =
        formatTemp(current.temperature_2m);

    document.getElementById("condition").textContent =
        condition;

    document.getElementById("highLow").textContent =
        `High: ${formatTemp(daily.temperature_2m_max[0])} | Low: ${formatTemp(daily.temperature_2m_min[0])}`;

    document.getElementById("feelsLike").textContent =
        formatTemp(current.apparent_temperature);

    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById("wind").textContent =
        `${current.wind_speed_10m} km/h`;

    document.getElementById("uv").textContent =
        Number(current.uv_index).toFixed(1);
}

// ======================================
// 4. HOURLY FORECAST
// ======================================

function displayHourlyForecast(data) {

    const container =
        document.getElementById("hourlyForecast");

    container.innerHTML = "";

    const hourly = data.hourly;
    const currentTime = data.current.time;

    let startIndex = hourly.time.findIndex(
        time => time >= currentTime
    );

    if (startIndex === -1) startIndex = 0;

    const hours = hourly.time.slice(
        startIndex,
        startIndex + 24
    );

    hours.forEach((time, index) => {

        const i = startIndex + index;

        const [condition, icon] =
            getWeather(hourly.weather_code[i]);

        const hour = new Date(time).toLocaleTimeString(
            "en-IN",
            {
                hour: "numeric",
                hour12: true
            }
        );

        const card = document.createElement("div");
        card.className = "hour-card";

        const timeText = document.createElement("p");
        timeText.textContent = index === 0 ? "Now" : hour;

        const weatherIcon = document.createElement("div");
        weatherIcon.className = "icon";
        weatherIcon.textContent = icon;

        const temperature = document.createElement("h3");
        temperature.textContent =
            formatTemp(hourly.temperature_2m[i]);

        const description = document.createElement("small");
        description.textContent = condition;

        card.append(
            timeText,
            weatherIcon,
            temperature,
            description
        );

        container.appendChild(card);
    });
}

// ======================================
// 5. FIVE DAY FORECAST
// ======================================

function displayFiveDayForecast(data) {

    const container =
        document.getElementById("forecastGrid");

    container.innerHTML = "";

    data.daily.time.forEach((date, index) => {

        const [condition, icon] =
            getWeather(data.daily.weather_code[index]);

        const day = new Date(date + "T12:00:00")
            .toLocaleDateString("en-IN", {
                weekday: "short"
            });

        const card = document.createElement("div");
        card.className = "forecast-day";

        const dayName = document.createElement("p");
        dayName.textContent =
            index === 0 ? "Today" : day;

        const weatherIcon = document.createElement("div");
        weatherIcon.className = "icon";
        weatherIcon.textContent = icon;

        const temperature = document.createElement("h3");
        temperature.textContent =
            `${formatTemp(data.daily.temperature_2m_max[index])} / ${formatTemp(data.daily.temperature_2m_min[index])}`;

        const description = document.createElement("small");
        description.textContent = condition;

        card.append(
            dayName,
            weatherIcon,
            temperature,
            description
        );

        container.appendChild(card);
    });
}

// ======================================
// 6. TEMPERATURE CHART
// ======================================

function displayTemperatureChart(data) {

    const ctx = document
        .getElementById("temperatureChart")
        .getContext("2d");

    const hourly = data.hourly;

    const currentTime = data.current.time;

    let startIndex = hourly.time.findIndex(
        time => time >= currentTime
    );

    if (startIndex === -1) startIndex = 0;

    const times = hourly.time.slice(
        startIndex,
        startIndex + 24
    );

    const temperatures = hourly.temperature_2m.slice(
        startIndex,
        startIndex + 24
    );

    const labels = times.map(time =>
        new Date(time).toLocaleTimeString("en-IN", {
            hour: "numeric",
            hour12: true
        })
    );

    if (temperatureChart) {
        temperatureChart.destroy();
    }

    temperatureChart = new Chart(ctx, {

        type: "line",

        data: {
            labels: labels,

            datasets: [{
                label: "Temperature",
                data: temperatures.map(value =>
                    useFahrenheit
                        ? value * 9 / 5 + 32
                        : value
                ),

                borderColor: "#60c8ff",
                backgroundColor: "rgba(96,200,255,0.15)",
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 3,
                pointHoverRadius: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    labels: {
                        color: getComputedStyle(document.body)
                            .getPropertyValue("--text")
                    }
                }
            },

            scales: {

                x: {
                    ticks: {
                        color: getComputedStyle(document.body)
                            .getPropertyValue("--muted"),
                        maxTicksLimit: 8
                    },
                    grid: {
                        color: "rgba(255,255,255,0.08)"
                    }
                },

                y: {
                    ticks: {
                        color: getComputedStyle(document.body)
                            .getPropertyValue("--muted"),
                        callback: value =>
                            `${Math.round(value)}°${useFahrenheit ? "F" : "C"}`
                    },
                    grid: {
                        color: "rgba(255,255,255,0.08)"
                    }
                }
            }
        }
    });
}

// ======================================
// 7. GPS LOCATION
// ======================================

function getMyLocation() {

    if (!navigator.geolocation) {
        showMessage("GPS is not supported by your browser.");
        return;
    }

    showMessage("Getting your location...");
    locationBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(

        async position => {

            try {

                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                setLoading(true);
                hideWeather();

                await fetchWeather(
                    latitude,
                    longitude,
                    "My Current Location"
                );

            } catch (error) {

                showMessage(error.message);

            } finally {

                setLoading(false);
                locationBtn.disabled = false;

            }
        },

        error => {

            const errors = {
                1: "Location permission denied. Allow location access.",
                2: "Unable to determine your location.",
                3: "Location request timed out."
            };

            showMessage(errors[error.code] || "Location unavailable.");
            locationBtn.disabled = false;

        },

        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
        }
    );
}

// ======================================
// 8. CELSIUS / FAHRENHEIT
// ======================================

function toggleUnit() {

    useFahrenheit = !useFahrenheit;

    unitBtn.textContent =
        useFahrenheit ? "°F" : "°C";

    if (currentWeatherData) {

        displayCurrentWeather(
            currentWeatherData,
            currentPlace
        );

        displayHourlyForecast(currentWeatherData);
        displayFiveDayForecast(currentWeatherData);
        displayTemperatureChart(currentWeatherData);
    }
}

// ======================================
// 9. DARK / LIGHT THEME
// ======================================

function toggleTheme() {

    document.body.classList.toggle("light-theme");

    const lightMode =
        document.body.classList.contains("light-theme");

    themeBtn.textContent =
        lightMode ? "🌙" : "☀️";

    if (currentWeatherData) {
        displayTemperatureChart(currentWeatherData);
    }
}

// ======================================
// 10. SEARCH HISTORY
// ======================================

function getHistory() {

    try {
        const history = JSON.parse(
            localStorage.getItem("weatherHistory") || "[]"
        );

        return Array.isArray(history)
            ? history.filter(item => typeof item === "string")
            : [];

    } catch {
        return [];
    }
}

function saveHistory(city) {

    let history = getHistory();

    history = history.filter(
        item => item.toLowerCase() !== city.toLowerCase()
    );

    history.unshift(city);

    history = history.slice(0, 6);

    try {
        localStorage.setItem(
            "weatherHistory",
            JSON.stringify(history)
        );
    } catch {
        showMessage("Could not save search history.");
    }

    displayHistory();
}

function displayHistory() {

    const container =
        document.getElementById("historyList");

    container.innerHTML = "";

    const history = getHistory();

    if (history.length === 0) {

        const empty = document.createElement("p");
        empty.className = "empty-history";
        empty.textContent =
            "Your searched cities will appear here.";

        container.appendChild(empty);
        return;
    }

    history.forEach(city => {

        const button = document.createElement("button");

        button.className = "history-city";
        button.textContent = `📍 ${city}`;

        button.addEventListener("click", () => {
            cityInput.value = city;
            searchCity(city);
        });

        container.appendChild(button);
    });
}

function clearHistory() {

    try {
        localStorage.removeItem("weatherHistory");
    } catch {
        showMessage("Could not clear history.");
        return;
    }

    displayHistory();
}

// ======================================
// 11. UI HELPERS
// ======================================

function showMessage(text) {
    message.textContent = text;
}

function setLoading(loading) {

    searchBtn.disabled = loading;

    searchBtn.textContent =
        loading ? "Loading..." : "Search";
}

function hideWeather() {

    weatherCard.hidden = true;
    hourlySection.hidden = true;
    forecastSection.hidden = true;
    chartSection.hidden = true;
}

// ======================================
// 12. EVENT LISTENERS
// ======================================

searchBtn.addEventListener("click", () => {

    searchCity(cityInput.value.trim());

});

cityInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchBtn.click();
    }

});

locationBtn.addEventListener("click", getMyLocation);

unitBtn.addEventListener("click", toggleUnit);

themeBtn.addEventListener("click", toggleTheme);

document.getElementById("clearHistoryBtn")
    .addEventListener("click", clearHistory);

// ======================================
// 13. INITIALIZE APPLICATION
// ======================================

displayHistory();

searchCity("Chennai");

setWeatherAnimation(c.weather_code, c.is_day);

function setWeatherAnimation(code, isDay = 1) {
    const scene = document.getElementById("weatherScene");
    const card = scene.closest(".current-card");

    let type = "clear";

    if ([95, 96, 99].includes(code)) {
        type = "storm";
    } else if ([61, 63, 65, 66, 67, 80, 81, 82, 51, 53, 55, 56, 57].includes(code)) {
        type = "rain";
    } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
        type = "snow";
    } else if ([45, 48, 3].includes(code)) {
        type = "cloudy";
    } else if ([1, 2].includes(code)) {
        type = "partly";
    }

    card.dataset.weather = type;
    card.dataset.day = isDay ? "day" : "night";

    const clouds = `
        <span class="weather-cloud cloud-one"></span>
        <span class="weather-cloud cloud-two"></span>
    `;

    const rain = Array.from({ length: 18 }, (_, i) =>
        `<i class="rain-drop" style="--i:${i};--x:${(i * 17) % 100}%"></i>`
    ).join("");

    const snow = Array.from({ length: 15 }, (_, i) =>
        `<i class="snowflake" style="--i:${i};--x:${(i * 23) % 100}%">✳</i>`
    ).join("");

    if (type === "clear") {
        scene.innerHTML = `
            <span class="sun-orb"></span>
            <span class="sun-rays"></span>
        `;
    } else if (type === "partly") {
        scene.innerHTML = `
            <span class="sun-orb"></span>
            ${clouds}
        `;
    } else if (type === "cloudy") {
        scene.innerHTML = clouds;
    } else if (type === "rain") {
        scene.innerHTML = clouds + rain;
    } else if (type === "snow") {
        scene.innerHTML = clouds + snow;
    } else {
        scene.innerHTML = `
            ${clouds}
            ${rain}
            <span class="lightning-bolt">ϟ</span>
        `;
    }
}
