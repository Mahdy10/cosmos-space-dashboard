// ! Variables ------------------------
const NASA_KEY = "TCKfjBthK6fMmh8Mqgp8JP7WpKDWT7tFWRkcWdn9";
const APOD_TODAY_URL = "https://science.nasa.gov/wp-json/wp/v2/apod-basic?per_page=1";
const APOD_DATE_URL = "https://api.nasa.gov/planetary/apod";
const LAUNCHES_URL = "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";
const PLANETS_URL = "https://solar-system-opendata-proxy.vercel.app/api/planets";
const PLANET_BODY_URL = "https://api.le-systeme-solaire.net/rest/bodies";

let allPlanets = [];
let currentApodUrl = "";

const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll(".app-section");
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");

const apodDateInput = document.getElementById("apod-date-input");
const dateLabel = document.querySelector(".date-input-wrapper span");
const loadDateBtn = document.getElementById("load-date-btn");
const todayApodBtn = document.getElementById("today-apod-btn");
const fullResBtn = document.querySelector("#apod-image-container button");

const today = new Date().toISOString().split("T")[0];
apodDateInput.max = today;
apodDateInput.value = today;
dateLabel.textContent = formatDate(today);

const planetColors = {
  mercury: "#64748b",
  venus: "#f97316",
  earth: "#3b82f6",
  mars: "#ef4444",
  jupiter: "#fb923c",
  saturn: "#facc15",
  uranus: "#06b6d4",
  neptune: "#2563eb",
};

// ! Actions (Event Listener) ---------
navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const targetSection = link.dataset.section;

    sections.forEach((section) => {
      if (section.dataset.section === targetSection) {
        section.classList.remove("hidden");
      } else {
        section.classList.add("hidden");
      }
    });

    navLinks.forEach((item) => {
      item.classList.remove("bg-blue-500/10", "text-blue-400");
      item.classList.add("text-slate-300", "hover:bg-slate-800");
    });
    link.classList.add("bg-blue-500/10", "text-blue-400");
    link.classList.remove("text-slate-300", "hover:bg-slate-800");

    sidebar.classList.remove("sidebar-open");
  });
});

sidebarToggle.addEventListener("click", () => {
  sidebar.classList.toggle("sidebar-open");
});

apodDateInput.addEventListener("change", () => {
  dateLabel.textContent = formatDate(apodDateInput.value);
});

loadDateBtn.addEventListener("click", () => {
  if (apodDateInput.value) {
    getApod(apodDateInput.value);
  }
});

todayApodBtn.addEventListener("click", () => {
  apodDateInput.value = today;
  dateLabel.textContent = formatDate(today);
  getApod();
});

fullResBtn.addEventListener("click", () => {
  if (currentApodUrl) {
    window.open(currentApodUrl, "_blank");
  }
});

getApod();
getLaunches();
getPlanets();

// ! Functions ------------------------
function stripHtml(html = "") {
  const temp = document.createElement("div");
  temp.innerHTML = html;
  return temp.textContent || temp.innerText || "";
}

async function getApod(date = "") {
  const loading = document.getElementById("apod-loading");
  const apodImg = document.getElementById("apod-image");

  loading.classList.remove("hidden");

  try {
    let url = APOD_TODAY_URL;
    if (date) {
      const yymmdd = date.replaceAll("-", "").slice(2);
      url = `https://science.nasa.gov/wp-json/wp/v2/apod-basic/${yymmdd}`;
    }

    let res = await fetch(url);
    if (!res.ok && date) {
      res = await fetch(`${APOD_DATE_URL}?api_key=${NASA_KEY}&date=${date}`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const raw = await res.json();
    const data = Array.isArray(raw) ? raw[0] : raw;

    const imageUrl = data.hdurl || data.url;
    currentApodUrl = imageUrl;

    apodDateInput.value = data.date;
    dateLabel.textContent = formatDate(data.date);
    document.getElementById("apod-date").textContent = `Astronomy Picture of the Day - ${formatDate(data.date)}`;
    document.getElementById("apod-title").textContent = data.title;
    document.getElementById("apod-date-detail").innerHTML = `<i class="far fa-calendar mr-2"></i>${data.date}`;
    document.getElementById("apod-explanation").textContent = stripHtml(data.explanation);
    document.getElementById("apod-copyright").textContent = data.copyright ? `© ${stripHtml(data.copyright)}` : "© NASA";
    document.getElementById("apod-date-info").textContent = data.date;
    document.getElementById("apod-media-type").textContent = data.media_type === "video" ? "Video" : "Image";

    if (data.media_type === "image") {
      apodImg.src = imageUrl;
      apodImg.alt = data.alt || data.title;
    }
  } catch (err) {
    console.error("APOD Error:", err);
    document.getElementById("apod-title").textContent = "Unable to Load Today's Picture";
    document.getElementById("apod-explanation").textContent = "NASA APOD API is currently unavailable. Please check your API key or try again later.";
  } finally {
    loading.classList.add("hidden");
  }
}

function formatDate(dateStr) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function getLaunches() {
  try {
    const res = await fetch(LAUNCHES_URL);
    const data = await res.json();
    const launches = data.results || [];

    document.getElementById("launches-count").textContent = `${launches.length} Launches`;
    document.getElementById("launches-count-mobile").textContent = launches.length;

    if (launches.length === 0) return;

    renderFeaturedLaunch(launches[0]);

    const grid = document.getElementById("launches-grid");
    grid.innerHTML = launches.slice(1).map((launch) => {
      const dateObj = new Date(launch.net);
      const dateText = dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
      const timeText = dateObj.toISOString().slice(11, 16) + " UTC";
      const status = launch.status?.abbrev || "TBD";
      const img = launch.image?.thumbnail_url || launch.image?.image_url || "./assets/images/launch-placeholder.png";

      return `
        <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group">
          <div class="relative h-48 bg-slate-900/50 overflow-hidden">
            <img src="${img}" alt="${launch.name}" class="w-full h-full object-cover" onerror="this.src='./assets/images/launch-placeholder.png'" />
            <div class="absolute top-3 right-3">
              <span class="px-3 py-1 bg-blue-500/90 text-white rounded-full text-xs font-semibold">${status}</span>
            </div>
          </div>
          <div class="p-5">
            <div class="mb-3">
              <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${launch.name}</h4>
              <p class="text-sm text-slate-400 flex items-center gap-2">
                <i class="fas fa-building text-xs"></i> ${launch.launch_service_provider?.name || "Unknown"}
              </p>
            </div>
            <div class="space-y-2 mb-4 text-sm text-slate-300">
              <div class="flex items-center gap-2"><i class="fas fa-calendar text-slate-500 w-4"></i><span>${dateText}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-clock text-slate-500 w-4"></i><span>${timeText}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-rocket text-slate-500 w-4"></i><span>${launch.rocket?.configuration?.name || "TBD"}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-map-marker-alt text-slate-500 w-4"></i><span class="line-clamp-1">${launch.pad?.location?.name || "TBD"}</span></div>
            </div>
            <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
              <button type="button" class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">Details</button>
              <button onclick="this.querySelector('i').classList.toggle('fas'); this.querySelector('i').classList.toggle('far'); this.querySelector('i').classList.toggle('text-red-400')" class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors">
                <i class="far fa-heart"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join("");
  } catch (err) {
    console.error("Launches Error:", err);
  }
}

function renderFeaturedLaunch(launch) {
  const dateObj = new Date(launch.net);
  const dateText = dateObj.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const timeText = dateObj.toISOString().slice(11, 16) + " UTC";
  const daysLeft = Math.max(0, Math.ceil((dateObj - new Date()) / (1000 * 60 * 60 * 24)));
  const img = launch.image?.image_url || "./assets/images/launch-placeholder.png";

  document.getElementById("featured-launch").innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold"><i class="fas fa-star mr-1"></i> Featured Launch</span>
              <span class="px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm font-semibold">${launch.status?.abbrev || "TBD"}</span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2"><i class="fas fa-building"></i><span>${launch.launch_service_provider?.name || "Unknown"}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-rocket"></i><span>${launch.rocket?.configuration?.name || "TBD"}</span></div>
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${daysLeft}</p>
                <p class="text-xs text-slate-400">Days Until Launch</p>
              </div>
            </div>
            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1"><i class="fas fa-calendar mr-1"></i> Launch Date</p><p class="font-semibold">${dateText}</p></div>
              <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1"><i class="fas fa-clock mr-1"></i> Launch Time</p><p class="font-semibold">${timeText}</p></div>
              <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1"><i class="fas fa-map-marker-alt mr-1"></i> Location</p><p class="font-semibold text-sm">${launch.pad?.location?.name || "TBD"}</p></div>
              <div class="bg-slate-900/50 rounded-xl p-4"><p class="text-xs text-slate-400 mb-1"><i class="fas fa-globe mr-1"></i> Country</p><p class="font-semibold">${launch.pad?.country?.alpha_3_code || "TBD"}</p></div>
            </div>
            <p class="text-slate-300 leading-relaxed mb-6">${launch.mission?.description || "No mission description available."}</p>
          </div>
          <div class="flex gap-3">
            <button type="button" class="flex-1 px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i> View Full Details
            </button>
          </div>
        </div>
        <div class="relative h-full min-h-[400px] rounded-2xl overflow-hidden bg-slate-900/50">
          <img src="${img}" alt="${launch.name}" class="w-full h-full object-cover min-h-[400px]" onerror="this.src='./assets/images/launch-placeholder.png'" />
        </div>
      </div>
    </div>
  `;
}

async function getPlanets() {
  try {
    const res = await fetch(PLANETS_URL);
    const data = await res.json();

    allPlanets = data.bodies.filter((body) => body.isPlanet);

    const cards = document.querySelectorAll(".planet-card");
    cards.forEach((card) => {
      const planetId = card.dataset.planetId;
      const planet = allPlanets.find((p) => p.englishName.toLowerCase() === planetId);
      if (!planet) return;

      const au = (planet.semimajorAxis / 149597870.7).toFixed(2);
      card.querySelector("p").textContent = `${au} AU`;

      card.addEventListener("click", () => getPlanetByName(planetId));
    });

    renderPlanetsTable(allPlanets);
    getPlanetByName("earth");
  } catch (err) {
    console.error("Planets Error:", err);
  }
}

async function getPlanetByName(planetName) {
  try {
    const res = await fetch(`${PLANET_BODY_URL}/${planetName}`);
    if (res.ok) {
      const planet = await res.json();
      showPlanetDetails(planet);
      return;
    }
  } catch (err) {
    // Fall back to proxy planet list if direct endpoint requires auth
  }

  const planet = allPlanets.find((p) => p.englishName.toLowerCase() === planetName.toLowerCase());
  if (planet) showPlanetDetails(planet);
}

function showPlanetDetails(planet) {
  const nameLower = planet.englishName.toLowerCase();
  document.getElementById("planet-detail-image").src = `./assets/images/${nameLower}.png`;
  document.getElementById("planet-detail-name").textContent = planet.englishName;
  document.getElementById("planet-detail-description").textContent =
    planet.description || `${planet.englishName} is one of the 8 planets in our solar system.`;

  document.getElementById("planet-distance").textContent = `${(planet.semimajorAxis / 1e6).toFixed(1)}M km`;
  document.getElementById("planet-radius").textContent = `${Math.round(planet.meanRadius).toLocaleString()} km`;
  document.getElementById("planet-mass").textContent = `${planet.mass.massValue.toFixed(2)} × 10^${planet.mass.massExponent} kg`;
  document.getElementById("planet-density").textContent = `${planet.density.toFixed(2)} g/cm³`;
  document.getElementById("planet-orbital-period").textContent = `${planet.sideralOrbit.toFixed(1)} days`;
  document.getElementById("planet-rotation").textContent = `${Math.abs(planet.sideralRotation).toFixed(1)} hours`;
  document.getElementById("planet-moons").textContent = planet.moons ? planet.moons.length : 0;
  document.getElementById("planet-gravity").textContent = `${planet.gravity.toFixed(2)} m/s²`;

  document.getElementById("planet-discoverer").textContent = planet.discoveredBy || "Known since antiquity";
  document.getElementById("planet-discovery-date").textContent = planet.discoveryDate || "Ancient";
  document.getElementById("planet-body-type").textContent = planet.bodyType || "Planet";
  document.getElementById("planet-volume").textContent = planet.vol
    ? `${planet.vol.volValue.toFixed(2)} × 10^${planet.vol.volExponent} km³`
    : "N/A";

  document.getElementById("planet-perihelion").textContent = `${(planet.perihelion / 1e6).toFixed(1)}M km`;
  document.getElementById("planet-aphelion").textContent = `${(planet.aphelion / 1e6).toFixed(1)}M km`;
  document.getElementById("planet-eccentricity").textContent = planet.eccentricity.toFixed(4);
  document.getElementById("planet-inclination").textContent = `${planet.inclination.toFixed(2)}°`;
  document.getElementById("planet-axial-tilt").textContent = `${planet.axialTilt.toFixed(2)}°`;
  document.getElementById("planet-temp").textContent = planet.avgTemp ? `${Math.round(planet.avgTemp - 273.15)}°C` : "N/A";
  document.getElementById("planet-escape").textContent = `${(planet.escape / 1000).toFixed(1)} km/s`;
}

function renderPlanetsTable(planets) {
  const tbody = document.getElementById("planet-comparison-tbody");
  tbody.innerHTML = planets.map((p) => {
    const key = p.englishName.toLowerCase();
    const color = planetColors[key] || "#3b82f6";
    const au = (p.semimajorAxis / 149597870.7).toFixed(2);
    const diameter = Math.round(p.meanRadius * 2).toLocaleString();
    const earthMass = ((p.mass.massValue * Math.pow(10, p.mass.massExponent)) / 5.97237e24).toFixed(3);
    const orbital = p.sideralOrbit >= 365
      ? `${(p.sideralOrbit / 365.25).toFixed(1)} years`
      : `${Math.round(p.sideralOrbit)} days`;
    const moons = p.moons ? p.moons.length : 0;
    const type = p.type || "Planet";

    let badgeStyle = "background-color: rgba(100, 116, 139, 0.5); color: #e2e8f0;";
    if (type === "Terrestrial") {
      badgeStyle = "background-color: rgba(249, 115, 22, 0.5); color: #fed7aa;";
    } else if (type === "Gas Giant") {
      badgeStyle = "background-color: rgba(168, 85, 247, 0.5); color: #e9d5ff;";
    } else if (type === "Ice Giant") {
      badgeStyle = "background-color: rgba(59, 130, 246, 0.5); color: #bfdbfe;";
    }

    return `
      <tr class="hover:bg-slate-800/30 transition-colors">
        <td class="px-4 md:px-6 py-3 md:py-4 sticky left-0 bg-slate-800 z-10">
          <div class="flex items-center space-x-2 md:space-x-3">
            <div class="w-6 h-6 md:w-8 md:h-8 rounded-full flex-shrink-0" style="background-color: ${color}"></div>
            <span class="font-semibold text-sm md:text-base whitespace-nowrap">${p.englishName}</span>
          </div>
        </td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${au}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${diameter}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${earthMass}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${orbital}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 text-slate-300 text-sm md:text-base whitespace-nowrap">${moons}</td>
        <td class="px-4 md:px-6 py-3 md:py-4 whitespace-nowrap">
          <span class="px-2 py-1 rounded text-xs" style="${badgeStyle}">${type}</span>
        </td>
      </tr>
    `;
  }).join("");
}
