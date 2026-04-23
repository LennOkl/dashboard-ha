/**
 * @file history.js
 *
 */
 
 /**
 * @file history.js
 * Enkel historik + popup + graf
 */

let modal, canvas, chart;

/**
 * Initiera modal (kör en gång)
 */
export function initHistory() {
    modal = document.createElement("div");
    modal.className = "historyModal hidden";

    modal.innerHTML = `
        <div class="historyContent">
            <canvas></canvas>
            <button class="closeBtn">Stäng</button>
        </div>
    `;

    document.body.appendChild(modal);

    canvas = modal.querySelector("canvas");

    modal.querySelector(".closeBtn").addEventListener("click", () => {
        modal.classList.add("hidden");
    });
}

/**
 * Öppna historik
 */
export async function openHistory(entity, ha_url, token) {
    try {
        const data = await fetchHistory(entity, ha_url, token);
        const raw = data[0] || [];

        const cleaned = raw.map(s => {
            let value;

            if (s.attributes?.brightness !== undefined) {
                value = Math.round(s.attributes.brightness / 255 * 100);
            } else if (s.state === "on") {
                value = 100;
            } else if (s.state === "off") {
                value = 0;
            } else {
                return null;
            }

            return {
                x: new Date(s.last_changed).getTime(),
                y: value
            };
        }).filter(p => p !== null);

        log1("DIMMER CLEANED:", cleaned.slice(0,5));

        renderChart(cleaned, entity);

        modal.classList.remove("hidden");

    } catch (err) {
        console.error("openHistory error:", err);
    }
}
export async function openHistoryOld(entity, ha_url, token, type = "sensor") {
    try {
        const data = await fetchHistory(entity, ha_url, token);
        const raw = data[0] || [];
        
        let cleaned;

        if (type === "dimmer") {
            // 🔥 NORMALISERA
            let cleaned = raw.map(s => {
                let value;

                // PRIORITET 1: brightness
                if (s.attributes?.brightness !== undefined) {
                    value = Math.round(s.attributes.brightness / 255 * 100);
                }
                // PRIORITET 2: on/off fallback
                else if (s.state === "on") value = 100;
                else if (s.state === "off") value = 0;
                else value = NaN;

                return {
                    x: new Date(s.last_changed).getTime(),
                    y: isNaN(value) ? null : value
                };
            }).filter(p => p.y !== null);

            // 🔥 TA BORT DUPLIKAT (samma värde i rad)
            cleaned = cleaned.filter((p, i, arr) => {
                if (i === 0) return true;
                return p.y !== arr[i - 1].y;
            });

            // 🔥 TUNNA UT (max ~200 punkter)
            const step = Math.ceil(cleaned.length / 200);
            cleaned = cleaned.filter((_, i) => i % step === 0);

            log1("DIMMER CLEANED:", cleaned.slice(0, 5));
            
        } else {
        
            // 🌡️ SENSOR
            cleaned = raw.map(s => {
                const value = Number(s.state);

                if (isNaN(value)) return null;

                return {
                    x: new Date(s.last_changed).getTime(),
                    y: value
                };
            }).filter(p => p !== null);

            log1("SENSOR CLEANED:", cleaned.slice(0,5));

        }

        renderChart(cleaned, entity);

        modal.classList.remove("hidden");

    } catch (err) {
        console.error("openHistory error:", err);
    }
}
export async function openHistorySensor(entity, ha_url, token) {
    try {
        const data = await fetchHistory(entity, ha_url, token);
        const raw = data[0] || [];

        const cleaned = raw.map(s => {
            const value = Number(s.state);

            if (isNaN(value)) return null;

            return {
                x: new Date(s.last_changed).getTime(),
                y: value
            };
        }).filter(p => p !== null);

        log1("SENSOR CLEANED:", cleaned.slice(0,5));

        renderChart(cleaned, entity, "sensor");

        modal.classList.remove("hidden");

    } catch (err) {
        console.error("openHistorySensor error:", err);
    }
}

/**
 * Hämta data från HA
 */
async function fetchHistory(entity, ha_url, token) {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 3600000);

    const url = `${ha_url}/api/history/period/${start.toISOString()}?filter_entity_id=${entity}`;

    const res = await fetch(url, {
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    return await res.json();
}

/**
 * Rita graf
 */
function renderChart(data, label) {
    if (chart) chart.destroy();

    log1("CHART DATA:", data);

    chart = new Chart(canvas, {
        type: "line",
        data: {
            datasets: [{
                label,
                data,
                borderWidth: 2,
                pointRadius: 0
            }]
        },
        options: {
            parsing: false,
            normalized: true,

            elements: {
                line: {
                    stepped: true
                }
            },

            scales: {
                x: {
                    type: "time",
                    time: {
                        unit: "hour"
                    }
                },
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: v => v + "%"
                    }
                }
            },

            interaction: {
                mode: "nearest",
                intersect: false
            },

            plugins: {
                legend: {
                    display: true
                },
                tooltip: {
                    callbacks: {
                        label: ctx => ctx.raw.y + "%"
                    }
                }
            }
        }
    });
}