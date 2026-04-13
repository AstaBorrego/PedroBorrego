// ==========================================
// CONFIG
// ==========================================
const API_KEY = "0db249229d2bb9a1222588c6c6141958";

// ==========================================
// BUSCA
// ==========================================
const searchInput = document.querySelector('.search-pill input');

if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const cidade = e.target.value.trim();
            if (cidade) {
                buscarCidade(cidade);
                e.target.value = "";
            }
        }
    });
}

// ==========================================
// BUSCAR CIDADE
// ==========================================
async function buscarCidade(cidade, mostrarErro = true) {
    try {
        const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(cidade)}&limit=1&appid=${API_KEY}`;

        const response = await fetch(url);
        const geo = await response.json();

        if (!geo || geo.length === 0) {
            if (mostrarErro) alert("Cidade não encontrada");
            return;
        }

        const { lat, lon, name, country, state } = geo[0];

        atualizarBreadcrumb(name, state, country);

        buscarClima(lat, lon);
        buscarAQI(lat, lon);
        buscarPrevisao(lat, lon);
        buscarPrevisaoDiaria(lat, lon);

    } catch (error) {
        console.error("Erro ao buscar cidade:", error);
        if (mostrarErro) alert("Erro ao buscar cidade");
    }
}

// ==========================================
// CLIMA ATUAL
// ==========================================
async function buscarClima(lat, lon) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        );

        const data = await response.json();

        if (!data?.main) return;

        setText('.js-main-temp', `${Math.round(data.main.temp)}°C`);
        setText('.js-wind', `${data.wind?.speed ?? '--'} km/h`);
        setText('.js-humidity', `${data.main.humidity ?? '--'}%`);

    } catch (error) {
        console.error("Erro clima:", error);
    }
}

// ==========================================
// PREVISÃO HORÁRIA
// ==========================================
async function buscarPrevisao(lat, lon) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        );

        const data = await response.json();

        if (!data?.list) return;

        renderizarPrevisaoHoraria(data.list.slice(0, 10));

    } catch (error) {
        console.error("Erro previsão:", error);
    }
}

// RENDER HORÁRIA
function renderizarPrevisaoHoraria(lista) {
    const items = document.querySelectorAll('.js-hourly-item');

    lista.forEach((item, i) => {
        if (!items[i]) return;

        const hora = new Date(item.dt * 1000).getHours();
        const temp = Math.round(item.main.temp);

        const hourEl = items[i].querySelector('.js-hour');
        const tempEl = items[i].querySelector('.js-aqi-hour');

        if (hourEl) hourEl.innerText = `${hora}:00`;
        if (tempEl) tempEl.innerText = `${temp}°C`;
    });
}

// ==========================================
// PREVISÃO DIÁRIA
// ==========================================
async function buscarPrevisaoDiaria(lat, lon) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
        );

        const data = await response.json();

        if (!data?.list) return;

        const diasMap = {};

        data.list.forEach(item => {
            const date = new Date(item.dt * 1000);
            const dia = date.toLocaleDateString('pt-BR');

            if (!diasMap[dia]) {
                diasMap[dia] = {
                    temps: [],
                    dt: item.dt
                };
            }

            diasMap[dia].temps.push(item.main.temp);
        });

        const dias = Object.keys(diasMap).slice(0, 5);
        const items = document.querySelectorAll('.daily-list .forecast-item');

        dias.forEach((dia, i) => {
            if (!items[i]) return;

            const media =
                diasMap[dia].temps.reduce((a, b) => a + b, 0) /
                diasMap[dia].temps.length;

            const date = new Date(diasMap[dia].dt * 1000);

            const dayName = date.toLocaleDateString('pt-BR', {
                weekday: 'short'
            });

            const dayEl = items[i].querySelector('.js-day');
            const tempEl = items[i].querySelector('.js-temp');

            if (dayEl) dayEl.innerText = dayName;
            if (tempEl) tempEl.innerText = `${Math.round(media)}°C`;
        });

    } catch (error) {
        console.error("Erro previsão diária:", error);
    }
}

// ==========================================
// AQI
// ==========================================
async function buscarAQI(lat, lon) {
    try {
        const response = await fetch(
            `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`
        );

        const data = await response.json();

        if (!data?.list?.[0]) return;

        const aqi = data.list[0].main.aqi;
        const components = data.list[0].components;

        atualizarInterfaceAQI(aqi);
        atualizarPoluentePrincipal(components);
        atualizarPoluentes(components);
        atualizarRecomendacoes(aqi);

    } catch (error) {
        console.error("Erro AQI:", error);
    }
}

// ==========================================
// UI AQI
// ==========================================
function atualizarInterfaceAQI(aqi) {
    const hero = document.querySelector('.weather-hero-card');
    const emoji = document.getElementById('emoji-display');
    const label = document.getElementById('status-text-label');
    const title = document.querySelector('.js-status-title');
    const aqiEl = document.querySelector('.js-aqi-value');

    if (!hero || !emoji || !label || !title || !aqiEl) return;

    aqiEl.innerText = aqi;

    hero.classList.remove(
        'hero-boa',
        'hero-moderada',
        'hero-ruim',
        'hero-muito-ruim',
        'hero-pessima'
    );

    const map = {
        1: ["😊", "AR SAUDÁVEL", "Boa", "hero-boa"],
        2: ["😐", "MODERADA", "Moderada", "hero-moderada"],
        3: ["😷", "RUIM", "Ruim", "hero-ruim"],
        4: ["🤢", "MUITO RUIM", "Muito Ruim", "hero-muito-ruim"],
        5: ["🚫", "PÉSSIMA", "Péssima", "hero-pessima"]
    };

    const [icon, text, titleText, className] = map[aqi] || map[1];

    hero.classList.add(className);
    emoji.innerText = icon;
    label.innerText = text;
    title.innerText = titleText;
}

// ==========================================
// POLUENTES
// ==========================================
function atualizarPoluentes(p) {
    if (!p) return;

    setText('.js-pm25', (p.pm2_5 ?? 0).toFixed(1));
    setText('.js-pm10', (p.pm10 ?? 0).toFixed(1));
    setText('.js-o3', (p.o3 ?? 0).toFixed(1));
    setText('.js-no2', (p.no2 ?? 0).toFixed(1));
    setText('.js-so2', (p.so2 ?? 0).toFixed(1));
    setText('.js-co', (p.co ?? 0).toFixed(1));
}

// ==========================================
// POLUENTE PRINCIPAL
// ==========================================
function atualizarPoluentePrincipal(p) {
    const el = document.querySelector('.js-main-pollutant');
    if (!el || !p) return;

    const valores = {
        pm2_5: p.pm2_5 || 0,
        pm10: p.pm10 || 0,
        o3: p.o3 || 0,
        no2: p.no2 || 0,
        so2: p.so2 || 0,
        co: p.co || 0
    };

    const nomes = {
        pm2_5: "PM2.5",
        pm10: "PM10",
        o3: "O₃",
        no2: "NO₂",
        so2: "SO₂",
        co: "CO"
    };

    let maior = -1;
    let principal = "--";

    for (let k in valores) {
        if (valores[k] > maior) {
            maior = valores[k];
            principal = nomes[k];
        }
    }

    el.innerText = principal;
}

// ==========================================
// RECOMENDAÇÕES
// ==========================================
function atualizarRecomendacoes(aqi) {
    const container = document.getElementById('recommendations-container');
    if (!container) return;

    let recs = [];

    if (aqi === 1) {
        recs = ["Atividades liberadas", "Aproveite o dia"];
    } else if (aqi === 2) {
        recs = ["Evite esforço intenso", "Atenção"];
    } else if (aqi === 3) {
        recs = ["Reduza atividades externas", "Use máscara"];
    } else if (aqi === 4) {
        recs = ["Evite sair", "Fique em casa"];
    } else {
        recs = ["PERIGO!", "Ambiente fechado"];
    }

    const icon =
        aqi === 1 ? "🚴‍♂️✨" :
        aqi === 2 ? "🌤️🙂" :
        aqi === 3 ? "🏠💨" :
        aqi === 4 ? "😷🔥" :
                    "☠️💀";

    const colorClass =
        aqi === 1 ? "rec-green" :
        aqi === 2 ? "rec-yellow" :
        aqi === 3 ? "rec-orange" :
        aqi === 4 ? "rec-red" :
                    "rec-purple";

    container.className = `recommendations-container ${colorClass}`;

    container.innerHTML = recs.map(text => `
        <div class="rec-item">
            <span class="rec-icon">${icon}</span>
            <p>${text}</p>
        </div>
    `).join('');
}
// ==========================================
// BREADCRUMB
// ==========================================
function atualizarBreadcrumb(cidade, estado, pais) {
    setText('#cidade-atual', cidade);

    const el = document.querySelector('.breadcrumbs');
    if (!el) return;

    el.innerText = `MUNDO / ${pais} / ${estado || "--"} / ${cidade}`;
}

// ==========================================
// HELPER
// ==========================================
function setText(selector, value) {
    const el = document.querySelector(selector);
    if (el) el.innerText = value;
}

// ==========================================
// INIT
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    buscarCidade("Guarulhos,BR", false);
});