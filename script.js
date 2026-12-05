// ==========================================
// 1. DOM Y AUDIO (MUNDO 1 - LA VIE EN ROSE)
// ==========================================
const SONG = {
    title: "La Vie En Rose",
    artist: "Louis Armstrong",
    src: "canciones 1/La vie en rose (Single Version) - Louis Armstrong.mp3"
};

const audio = document.getElementById('global-audio');
audio.crossOrigin = "anonymous";
audio.volume = 0.65;

const appWrapper = document.getElementById('app-wrapper');
const floatingPlayer = document.getElementById('floating-player');
const playerTitle = document.getElementById('player-title');
const playerArtist = document.getElementById('player-artist');
const playerPlayBtn = document.getElementById('player-play-btn');
const progressBar = document.getElementById('progress-bar');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');

let isPlaying = false;
let userPausedManually = false;
let openedGalaxyStars = new Set();
let finalUniverseShown = false;
let world1VoiceTriggered = false;
let achievementUnlocked = false;
let asteroidSecretFound = false;
let achievementTimeout = null;

function getAppWrapper() {
    return appWrapper || document.getElementById('app-wrapper') || document.documentElement;
}

function getAppSize() {
    const wrapper = getAppWrapper();
    return {
        width: wrapper.clientWidth || window.innerWidth,
        height: wrapper.clientHeight || window.innerHeight
    };
}

function getAppRect() {
    return getAppWrapper().getBoundingClientRect();
}

function getPointerInApp(event) {
    const source = event.touches?.[0] || event.changedTouches?.[0] || event;
    const rect = getAppRect();
    const x = source.clientX - rect.left;
    const y = source.clientY - rect.top;

    return {
        x, y,
        width: rect.width,
        height: rect.height,
        inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
    };
}

function getPointerInElement(event, element) {
    const source = event.touches?.[0] || event.changedTouches?.[0] || event;
    const rect = element?.getBoundingClientRect?.() || getAppRect();
    const x = source.clientX - rect.left;
    const y = source.clientY - rect.top;

    return {
        x, y,
        width: rect.width,
        height: rect.height,
        inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
    };
}

function isMobilePortraitSafe() {
    return window.innerWidth < 768 && window.matchMedia('(orientation: portrait)').matches;
}

function getGalaxyRenderSize() {
    const canvas = document.getElementById('galaxy-canvas');
    if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            return {
                width: Math.max(1, rect.width),
                height: Math.max(1, rect.height)
            };
        }
    }
    return getAppSize();
}

// ==========================================
// 2. REPRODUCTOR FLOTANTE
// ==========================================
function loadSong() {
    playerTitle.textContent = SONG.title;
    playerArtist.textContent = SONG.artist;
    audio.src = SONG.src;
    audio.preload = 'auto';
    audio.load();
    progressBar.value = 0;
    currentTimeEl.textContent = '0:00';
    durationEl.textContent = '0:00';
}

function togglePlayer(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (!floatingPlayer) return;

    const willOpen =
        floatingPlayer.classList.contains('hidden-player') ||
        !floatingPlayer.classList.contains('active-player');

    floatingPlayer.classList.toggle('hidden-player', !willOpen);
    floatingPlayer.classList.toggle('active-player', willOpen);

    const toggleBtn = document.getElementById('toggle-player-btn');
    if (toggleBtn) {
        toggleBtn.classList.toggle('player-toggle-open', willOpen);
        toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', willOpen ? 'Cerrar reproductor' : 'Abrir reproductor');
        const icon = toggleBtn.querySelector('i');
        if (icon) icon.className = willOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-music';
    }
}

function togglePlay() {
    if (isPlaying) {
        userPausedManually = true;
        audio.pause();
    } else {
        userPausedManually = false;
        audio.play().catch(e => console.log("Se requiere interacción para reproducir:", e));
    }
}

function updatePlayButton() {
    if (!playerPlayBtn) return;
    playerPlayBtn.innerHTML = isPlaying
        ? '<i class="fa-solid fa-pause"></i>'
        : '<i class="fa-solid fa-play"></i>';
}

function formatTime(time) {
    if (isNaN(time)) return "0:00";
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
}

audio.addEventListener('loadedmetadata', () => {
    durationEl.textContent = formatTime(audio.duration);
});

audio.addEventListener('play', () => {
    isPlaying = true;
    updatePlayButton();
});

audio.addEventListener('pause', () => {
    isPlaying = false;
    updatePlayButton();
});

audio.addEventListener('ended', () => {
    isPlaying = false;
    updatePlayButton();
});

progressBar.addEventListener('input', () => {
    if (!audio.duration) return;
    audio.currentTime = (progressBar.value / 100) * audio.duration;
    syncWorld1AudioEvents(audio.currentTime);
});

document.addEventListener('visibilitychange', () => {
    if (document.hidden && audio && !audio.paused) {
        audio.pause();
    }
});

// Desbloqueo automático de audio al primer toque si el navegador bloqueó el autoplay
function tryAutoStartAudio() {
    audio.play().catch(() => {
        const unlock = () => {
            if (!userPausedManually && audio.paused) {
                audio.play().catch(() => { });
            }
            window.removeEventListener('pointerdown', unlock);
            window.removeEventListener('keydown', unlock);
        };
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
    });
}

// ==========================================
// 3. NOTIFICACIONES DE LOGROS
// ==========================================
function showAchievement(title, description, duration = 4500, style = 'minecraft') {
    const achievementEl = document.getElementById('minecraft-achievement');
    const iconEl = document.getElementById('achievement-icon');
    const titleEl = document.getElementById('achievement-title');
    const descEl = document.getElementById('achievement-description');
    if (!achievementEl) return;

    const mobileLandscape =
        window.matchMedia &&
        window.matchMedia('(hover: none) and (pointer: coarse) and (orientation: landscape) and (max-height: 560px)').matches;

    if (mobileLandscape) {
        duration = Math.min(duration, style === 'roblox' ? 2400 : 2600);
    }

    achievementEl.classList.remove('achievement-minecraft', 'achievement-roblox', 'achievement-visible');
    void achievementEl.offsetWidth;

    if (style === 'roblox') {
        achievementEl.classList.add('achievement-roblox');
        iconEl.src = 'https://upload.wikimedia.org/wikipedia/commons/3/3a/Roblox_player_icon_black.svg';
        iconEl.style.filter = 'invert(1)';
    } else {
        achievementEl.classList.add('achievement-minecraft');
        iconEl.style.filter = 'none';
        const text = (title + " " + description).toLowerCase();
        if (text.includes('estrella') || text.includes('galaxia')) {
            iconEl.src = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.19.2/assets/minecraft/textures/item/nether_star.png';
        } else {
            iconEl.src = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.19.2/assets/minecraft/textures/item/music_disc_cat.png';
        }
    }

    titleEl.textContent = title;
    descEl.textContent = description;
    achievementEl.classList.add('achievement-visible');

    clearTimeout(achievementTimeout);
    achievementTimeout = setTimeout(() => {
        achievementEl.classList.remove('achievement-visible');
    }, duration);
}

// ==========================================
// 4. LETRA Y EVENTOS SINCRONIZADOS
// ==========================================
const laVieEnRoseLyrics = [
    { time: 95.53, text: "Hold me close and hold me fast" },
    { time: 100.16, text: "The magic spell you cast" },
    { time: 104.01, text: "This is la vie en rose" },
    { time: 109.09, text: "When you kiss me, heaven sighs" },
    { time: 113.94, text: "And though I close my eyes" },
    { time: 117.60, text: "I see la vie en rose" },
    { time: 122.77, text: "When you press me to your heart" },
    { time: 127.70, text: "I'm in a world apart" },
    { time: 131.29, text: "A world where roses bloom" },
    { time: 136.15, text: "And when you speak" },
    { time: 138.41, text: "Angels sing from above" },
    { time: 143.23, text: "Everyday words seems" },
    { time: 146.72, text: "To turn into love songs" },
    { time: 149.91, text: "Give your heart and soul to me" },
    { time: 155.10, text: "And life will always be" },
    { time: 159.12, text: "La vie en rose" }
];

let currentLaVieLyricIndex = -1;

function updateLaVieEnRoseLyrics(current) {
    const subEl = document.querySelector('.cinematic-subtitles p');
    if (!subEl) return;

    let selectedIndex = -1;
    for (let i = 0; i < laVieEnRoseLyrics.length; i++) {
        if (current >= laVieEnRoseLyrics[i].time) selectedIndex = i;
        else break;
    }

    if (selectedIndex === currentLaVieLyricIndex) return;
    currentLaVieLyricIndex = selectedIndex;

    if (selectedIndex === -1) {
        subEl.style.opacity = 0;
        subEl.innerText = '';
        return;
    }

    const activeText = laVieEnRoseLyrics[selectedIndex].text;
    subEl.style.opacity = 0;

    setTimeout(() => {
        if (currentLaVieLyricIndex !== selectedIndex) return;
        subEl.innerText = activeText;
        subEl.style.opacity = 1;
    }, 160);
}

function syncWorld1AudioEvents(current) {
    updateLaVieEnRoseLyrics(current);

    if (current >= 14 && !world1VoiceTriggered) {
        world1VoiceTriggered = true;
        showAchievement('¡Logro desbloqueado!', 'La voz entró en tu galaxia');
    }

    if (current >= 73 && current <= 85 && !achievementUnlocked) {
        achievementUnlocked = true;
        showAchievement('¡Logro desbloqueado!', 'Bailando entre estrellas', 6000);
    }

    // CLÍMAX DE LOS NEUTRINOS (Segundo 148)
    if (current >= 148.0) {
        if (!neutrinosTriggered) {
            neutrinosTriggered = true;
            closeAllGalaxyLabels();
            const diracText = document.getElementById('dirac-constellation-text');
            if (diracText) diracText.classList.add('show-dirac');
            if (neutrinoBreeze) {
                neutrinoBreeze.visible = true;
                if (neutrinoBreeze.material.uniforms) {
                    neutrinoBreeze.material.uniforms.uGlobalOpacity.value = 0;
                }
            }
        }
    } else {
        neutrinosTriggered = false;
        const diracText = document.getElementById('dirac-constellation-text');
        if (diracText) diracText.classList.remove('show-dirac');
        if (neutrinoBreeze) {
            neutrinoBreeze.visible = false;
            if (neutrinoBreeze.material.uniforms) {
                neutrinoBreeze.material.uniforms.uGlobalOpacity.value = 0;
            }
        }
    }
}

audio.addEventListener('timeupdate', () => {
    const current = audio.currentTime;
    const duration = audio.duration;
    if (duration) {
        progressBar.value = (current / duration) * 100;
        currentTimeEl.textContent = formatTime(current);
    }
    syncWorld1AudioEvents(current);
});

// ==========================================
// 5. CONSTELACIONES DE TEXTO EN 3D
// ==========================================
const GALAXY_LYRIC_FORM_SECONDS = 3.2;
const GALAXY_LYRIC_RELEASE_SECONDS = 4.8;
const GALAXY_LYRIC_DESKTOP_POINTS = 15000;
const GALAXY_LYRIC_MOBILE_POINTS = 8400;

let galaxyLyricConstellations = [];
let galaxyLyricConstellationsReady = false;

function clamp01(value) {
    return Math.max(0, Math.min(1, value));
}

function easeInOutCubic(value) {
    value = clamp01(value);
    return value < 0.5
        ? 4 * value * value * value
        : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function calcGalaxyPreloadTime(text, zone) {
    const charCount = text.replace(/\s/g, '').length;
    const zoneDist = Math.sqrt(zone.x * zone.x + zone.z * zone.z);
    const charFactor = Math.min(2.0, charCount / 9);
    const distFactor = Math.min(1.4, zoneDist / 2.8);
    return GALAXY_LYRIC_FORM_SECONDS + charFactor + distFactor;
}

function getGalaxyLyricZones(isMobile = false) {
    if (isMobile) {
        return [
            { x: -1.5, y: 2.8, z: -0.8, w: 2.85, h: 0.84 },
            { x: 1.6, y: -2.4, z: -0.2, w: 2.85, h: 0.84 },
            { x: 0.0, y: 1.5, z: -1.8, w: 3.20, h: 0.88 },
            { x: -1.4, y: -1.2, z: 1.2, w: 2.65, h: 0.78 },
            { x: 1.5, y: 2.2, z: 0.8, w: 2.65, h: 0.78 }
        ];
    }

    return [
        { x: -3.2, y: 4.2, z: -1.0, w: 3.75, h: 1.06 },
        { x: 3.2, y: -3.8, z: -0.5, w: 3.75, h: 1.06 },
        { x: 0.0, y: 2.5, z: -3.0, w: 4.45, h: 1.10 },
        { x: -2.8, y: -2.0, z: 1.8, w: 3.35, h: 0.94 },
        { x: 3.0, y: 3.2, z: 1.5, w: 3.35, h: 0.94 },
        { x: 0.0, y: -1.8, z: -2.5, w: 4.10, h: 0.98 }
    ];
}

function measureGalaxyTrackedText(ctx, text, tracking = 2) {
    const chars = Array.from(text);
    if (!chars.length) return 0;
    return chars.reduce((width, char, index) => {
        return width + ctx.measureText(char).width + (index < chars.length - 1 ? tracking : 0);
    }, 0);
}

function drawGalaxyTrackedText(ctx, text, x, y, tracking = 2, mode = 'fill') {
    const chars = Array.from(text);
    const totalWidth = measureGalaxyTrackedText(ctx, text, tracking);
    let cursor = x - totalWidth / 2;

    chars.forEach((char, index) => {
        if (mode === 'stroke') ctx.strokeText(char, cursor, y);
        else ctx.fillText(char, cursor, y);
        cursor += ctx.measureText(char).width + (index < chars.length - 1 ? tracking : 0);
    });
}

function wrapGalaxyConstellationTextTracked(ctx, text, maxWidth, tracking = 2) {
    const words = text.replace(/\s+/g, ' ').trim().split(' ');
    const lines = [];
    let currentLine = '';

    words.forEach((word) => {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const width = measureGalaxyTrackedText(ctx, testLine, tracking);
        if (width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    });

    if (currentLine) lines.push(currentLine);
    return lines;
}

function createGalaxyTextTargets(text, zone, count) {
    const canvas = document.createElement('canvas');
    canvas.width = 980;
    canvas.height = 320;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const TRACKING = 2.4;
    const FONT_WEIGHT = 650;

    let fontSize = text.length > 25 ? 46 : 56;
    let lines = [];

    for (let attempt = 0; attempt < 18; attempt++) {
        ctx.font = `${FONT_WEIGHT} ${fontSize}px Urbanist, Arial, sans-serif`;
        lines = wrapGalaxyConstellationTextTracked(ctx, text, canvas.width * 0.86, TRACKING);
        if (lines.length * fontSize * 1.16 <= canvas.height * 0.78) break;
        fontSize -= 3;
    }

    ctx.font = `${FONT_WEIGHT} ${fontSize}px Urbanist, Arial, sans-serif`;
    const lineHeight = fontSize * 1.16;
    const startY = canvas.height / 2 - ((lines.length - 1) * lineHeight) / 2;

    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(1.2, fontSize * 0.024);
    lines.forEach((line, index) => {
        drawGalaxyTrackedText(ctx, line, canvas.width / 2, startY + index * lineHeight, TRACKING, 'stroke');
    });

    ctx.fillStyle = '#ffffff';
    lines.forEach((line, index) => {
        drawGalaxyTrackedText(ctx, line, canvas.width / 2, startY + index * lineHeight, TRACKING, 'fill');
    });

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const candidates = [];
    let minX = canvas.width, maxX = 0, minY = canvas.height, maxY = 0;

    for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
            const alpha = pixels[(y * canvas.width + x) * 4 + 3];
            if (alpha > 70) {
                candidates.push({ x, y, alpha });
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }

    const targets = [];
    if (!candidates.length) return targets;

    const textHeightPx = Math.max(1, maxY - minY);
    const textCenterX = (minX + maxX) / 2;
    const textCenterY = (minY + maxY) / 2;
    const uniformScale = (zone.h * 0.92) / textHeightPx;
    const step = candidates.length / count;

    for (let i = 0; i < count; i++) {
        const candidate = candidates[
            Math.floor((i * step + Math.random() * Math.max(1, step)) % candidates.length)
        ];
        const alphaWeight = candidate.alpha / 255;
        const planarJitter = 0.00055 + (1 - alphaWeight) * 0.00095;

        const localX = (candidate.x - textCenterX) * uniformScale + (Math.random() - 0.5) * planarJitter;
        const localY = -(candidate.y - textCenterY) * uniformScale + (Math.random() - 0.5) * planarJitter;
        const localZ = (Math.random() - 0.5) * 0.0009;

        targets.push([localX, localY, localZ]);
    }

    return targets;
}

function getGalaxyBillboardBasis(zone) {
    const normalAngle = Math.atan2(zone.z, zone.x);
    return {
        normalAngle,
        normalX: Math.cos(normalAngle),
        normalZ: Math.sin(normalAngle),
        tangentX: -Math.sin(normalAngle),
        tangentZ: Math.cos(normalAngle)
    };
}

function rotateGalaxyTextPoint(localPoint, zone, basis) {
    return [
        zone.x + localPoint[0] * basis.tangentX + localPoint[2] * basis.normalX,
        zone.y + localPoint[1],
        zone.z + localPoint[0] * basis.tangentZ + localPoint[2] * basis.normalZ
    ];
}

function collectLocalGalaxyHomes(count) {
    const homes = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const j = i * 3;
        const radius = Math.pow(Math.random(), 0.5) * 9;
        const angle = Math.random() * Math.PI * 2;
        homes[j] = Math.cos(angle) * radius;
        homes[j + 1] = (Math.random() - 0.5) * 6;
        homes[j + 2] = Math.sin(angle) * radius;
    }
    return homes;
}

function buildLyricConstellation(lyric, index, isMobile = false) {
    const zones = getGalaxyLyricZones(isMobile);
    const zone = zones[index % zones.length];
    const count = isMobile ? GALAXY_LYRIC_MOBILE_POINTS : GALAXY_LYRIC_DESKTOP_POINTS;

    const dynamicPreload = calcGalaxyPreloadTime(lyric.text, zone);
    const targets = createGalaxyTextTargets(lyric.text, zone, count);
    const basis = getGalaxyBillboardBasis(zone);

    const positions = new Float32Array(count * 3);
    const homePositions = collectLocalGalaxyHomes(count);
    const targetPositions = new Float32Array(count * 3);
    const stagger = new Float32Array(count);
    const phase = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        const j = i * 3;
        const localTarget = targets[i] || [0, 0, 0];
        const target = rotateGalaxyTextPoint(localTarget, zone, basis);

        positions[j] = homePositions[j];
        positions[j + 1] = homePositions[j + 1];
        positions[j + 2] = homePositions[j + 2];

        targetPositions[j] = target[0];
        targetPositions[j + 1] = target[1];
        targetPositions[j + 2] = target[2];

        const breezeBias = clamp01(localTarget[0] / Math.max(0.001, zone.w) + 0.5);
        stagger[i] = clamp01(breezeBias * 0.55 + Math.random() * 0.45);
        phase[i] = Math.random() * Math.PI * 2;
    }

    const colors = new Float32Array(count * 3);
    const baseColor = new THREE.Color('#fff4ba');
    for (let i = 0; i < count; i++) {
        colors[i * 3] = baseColor.r;
        colors[i * 3 + 1] = baseColor.g;
        colors[i * 3 + 2] = baseColor.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const freeSize = isMobile ? 0.025 : 0.022;
    const formedSize = isMobile ? 0.024 : 0.021;

    const material = new THREE.PointsMaterial({
        size: freeSize,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true,
        transparent: true,
        opacity: 0.04,
        map: starTexture,
        alphaMap: starTexture,
        alphaTest: 0.01
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 60;
    points.visible = false;

    points.userData = {
        isLyricConstellation: true,
        lyricTime: lyric.time,
        nextTime: laVieEnRoseLyrics[index + 1]?.time ?? lyric.time + 7.5,
        dynamicPreload,
        homePositions,
        targetPositions,
        stagger,
        phase,
        count,
        freeSize,
        formedSize,
        freeOpacity: 0.04,
        formedOpacity: 0.92
    };

    return points;
}

function initGalaxyLyricConstellations(isMobile = window.innerWidth < 768) {
    if (!galaxyScene || galaxyLyricConstellationsReady) return;
    galaxyLyricConstellations = laVieEnRoseLyrics.map((lyric, index) => {
        const constellation = buildLyricConstellation(lyric, index, isMobile);
        galaxyScene.add(constellation);
        return constellation;
    });
    galaxyLyricConstellationsReady = true;
}

function updateGalaxyLyricConstellations(current, elapsedTime) {
    if (!galaxyLyricConstellationsReady) return;

    const SUPERNOVA_START = 161.12;
    const SUPERNOVA_EXPLODE = 162.12;

    if (current < SUPERNOVA_START) {
        galaxyLyricConstellations.forEach((constellation) => {
            const data = constellation.userData;
            const positions = constellation.geometry.attributes.position.array;
            const colors = constellation.geometry.attributes.color.array;

            const preloadStart = data.lyricTime - data.dynamicPreload;
            const releaseStart = data.nextTime;

            constellation.visible = true;
            let maxPresence = 0;

            const staggerWindow = Math.min(1.25, data.dynamicPreload * 0.28);
            const formDuration = Math.max(0.55, data.dynamicPreload - staggerWindow - 0.08);

            for (let i = 0; i < data.count; i++) {
                const j = i * 3;
                const s = data.stagger[i];
                const theta = data.phase[i];

                const staggeredStart = preloadStart + s * staggerWindow;
                const formRaw = (current - staggeredStart) / formDuration;
                const releaseRaw = (current - releaseStart - s * 0.72) / GALAXY_LYRIC_RELEASE_SECONDS;

                const form = easeInOutCubic(formRaw);
                const release = easeInOutCubic(releaseRaw);
                const presence = clamp01(form * (1 - release));
                maxPresence = Math.max(maxPresence, presence);

                const hx = data.homePositions[j];
                const hy = data.homePositions[j + 1];
                const hz = data.homePositions[j + 2];

                const tx = data.targetPositions[j];
                const ty = data.targetPositions[j + 1];
                const tz = data.targetPositions[j + 2];

                const freeFloat = Math.sin(elapsedTime * 0.50 + theta) * 0.026 * (1 - presence);
                const freeDriftX = Math.cos(elapsedTime * 0.33 + theta * 1.7) * 0.018 * (1 - presence);
                const freeDriftZ = Math.sin(elapsedTime * 0.29 + theta * 1.3) * 0.018 * (1 - presence);
                const letterBreath = Math.sin(elapsedTime * 1.65 + theta) * 0.0045 * presence;

                if (releaseRaw > 0) {
                    const driftT = clamp01(releaseRaw);
                    positions[j] = tx + (hx - tx) * driftT + freeDriftX * (1 + driftT * 5);
                    positions[j + 1] = ty + (hy - ty) * driftT + freeFloat + letterBreath + (driftT * 1.5);
                    positions[j + 2] = tz + (hz - tz) * driftT + freeDriftZ * (1 + driftT * 5);
                } else {
                    positions[j] = hx + (tx - hx) * presence + freeDriftX;
                    positions[j + 1] = hy + (ty - hy) * presence + freeFloat + letterBreath;
                    positions[j + 2] = hz + (tz - hz) * presence + freeDriftZ;
                }

                colors[j] = 1.0;
                colors[j + 1] = 0.9569 + (0.98 - 0.9569) * presence;
                colors[j + 2] = 0.7294 + (0.85 - 0.7294) * presence;
            }

            constellation.geometry.attributes.position.needsUpdate = true;
            constellation.geometry.attributes.color.needsUpdate = true;

            const energy = clamp01(maxPresence);
            const material = constellation.material;
            material.opacity = data.freeOpacity + (data.formedOpacity - data.freeOpacity) * energy;
            material.size = data.freeSize + (data.formedSize - data.freeSize) * energy;
            material.needsUpdate = true;
        });
    } else {
        // SUPERNOVA FINAL
        galaxyLyricConstellations.forEach((constellation) => {
            const data = constellation.userData;
            const positions = constellation.geometry.attributes.position.array;
            const colors = constellation.geometry.attributes.color.array;

            constellation.visible = true;
            const material = constellation.material;
            material.opacity = data.formedOpacity;
            material.size = data.formedSize;
            material.needsUpdate = true;

            if (current < SUPERNOVA_EXPLODE) {
                const collapseT = clamp01((current - SUPERNOVA_START) / (SUPERNOVA_EXPLODE - SUPERNOVA_START));
                const pull = Math.pow(collapseT, 4);

                for (let i = 0; i < data.count; i++) {
                    const j = i * 3;
                    positions[j] = data.homePositions[j] * (1 - pull);
                    positions[j + 1] = data.homePositions[j + 1] * (1 - pull);
                    positions[j + 2] = data.homePositions[j + 2] * (1 - pull);

                    colors[j] = 1.0;
                    colors[j + 1] = 0.9569 * (1 - pull) + 0.9 * pull;
                    colors[j + 2] = 0.7294 * (1 - pull) + 0.5 * pull;
                }
            } else {
                const explodeT = current - SUPERNOVA_EXPLODE;

                for (let i = 0; i < data.count; i++) {
                    const j = i * 3;
                    const rand1 = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1.0);
                    const rand2 = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1.0);
                    const phiExplosion = Math.acos(2.0 * rand1 - 1.0);
                    const thetaExplosion = rand2 * Math.PI * 2.0;

                    const dirX = Math.sin(phiExplosion) * Math.cos(thetaExplosion);
                    const dirY = Math.cos(phiExplosion);
                    const dirZ = Math.sin(phiExplosion) * Math.sin(thetaExplosion);

                    const burstRadius = Math.sqrt(explodeT) * 6.0;

                    positions[j] = dirX * burstRadius + Math.sin(elapsedTime * 3.0 + i * 0.7) * 0.4;
                    positions[j + 1] = dirY * burstRadius + Math.cos(elapsedTime * 2.6 + i * 0.9) * 0.4;
                    positions[j + 2] = dirZ * burstRadius + Math.sin(elapsedTime * 3.3 + i * 0.5) * 0.4;

                    const flicker = 0.5 + 0.5 * Math.sin(elapsedTime * 8.0 + i * 0.13);
                    colors[j] = 1.0 + flicker * 0.8;
                    colors[j + 1] = 0.85 + flicker * 0.15;
                    colors[j + 2] = 0.5 + flicker * 0.5;
                }
            }

            constellation.geometry.attributes.position.needsUpdate = true;
            constellation.geometry.attributes.color.needsUpdate = true;
        });
    }
}

// ==========================================
// 6. MOTOR 3D DE LA GALAXIA
// ==========================================
let galaxyScene, galaxyCamera, galaxyRenderer, galaxyControls, galaxyComposer;
let galaxyBloomPass = null;
let galaxyInitialized = false;
const clock = new THREE.Clock();

const galaxyFlightKeys = { w: false, a: false, s: false, d: false };
let galaxyFlightControlsBound = false;
let galaxyFlightLastTime = performance.now();
const GALAXY_FLIGHT_SPEED = 0.05;
const galaxyFlightForward = new THREE.Vector3();
const galaxyFlightRight = new THREE.Vector3();
const galaxyFlightMove = new THREE.Vector3();

function bindGalaxyFlightControls() {
    if (galaxyFlightControlsBound) return;
    galaxyFlightControlsBound = true;

    window.addEventListener('keydown', (event) => {
        const tag = document.activeElement?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        const key = event.key.toLowerCase();
        if (key in galaxyFlightKeys) {
            galaxyFlightKeys[key] = true;
            event.preventDefault();
        }
    }, { passive: false });

    window.addEventListener('keyup', (event) => {
        const key = event.key.toLowerCase();
        if (key in galaxyFlightKeys) {
            galaxyFlightKeys[key] = false;
            event.preventDefault();
        }
    }, { passive: false });
}

function updateGalaxyFlightMovement() {
    if (!galaxyCamera || !galaxyControls || !galaxyControls.target) {
        galaxyFlightLastTime = performance.now();
        return;
    }

    const now = performance.now();
    const deltaScale = Math.min(2.25, ((now - galaxyFlightLastTime) / 1000) * 60);
    galaxyFlightLastTime = now;

    galaxyFlightMove.set(0, 0, 0);
    galaxyCamera.getWorldDirection(galaxyFlightForward);
    galaxyFlightForward.normalize();
    galaxyFlightRight.copy(galaxyFlightForward).cross(galaxyCamera.up).normalize();

    if (galaxyFlightKeys.w) galaxyFlightMove.add(galaxyFlightForward);
    if (galaxyFlightKeys.s) galaxyFlightMove.sub(galaxyFlightForward);
    if (galaxyFlightKeys.d) galaxyFlightMove.add(galaxyFlightRight);
    if (galaxyFlightKeys.a) galaxyFlightMove.sub(galaxyFlightRight);

    if (galaxyFlightMove.lengthSq() === 0) return;

    galaxyFlightMove.normalize().multiplyScalar(GALAXY_FLIGHT_SPEED * deltaScale);
    galaxyCamera.position.add(galaxyFlightMove);
    galaxyControls.target.add(galaxyFlightMove);
}

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let interactiveStars = [];
let blueSecretStar = null;
let blueSecretAura = null;
let nearDustParticles = null;
let galaxyBackgroundStars = null;
let galaxyGlowPoints = null;
let galaxyGlowPointDefs = [];
let galaxyVignetteGrainPass = null;
let galaxyStreakField = null;
let coreMesh = null;
let valeskaAsteroidRevealed = false;
let neutrinoBreeze = null;
let neutrinosTriggered = false;

function createCircleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const context = canvas.getContext('2d');
    context.beginPath();
    context.arc(64, 64, 45, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
}
const starTexture = createCircleTexture();

function createAsteroidFlareTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const cx = 128, cy = 128;

    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.3, 'rgba(160,220,255,0.9)');
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(140, 210, 255, 0.8)';
    ctx.beginPath(); ctx.ellipse(cx, cy, 100, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy, 5, 100, 0, 0, Math.PI * 2); ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
}
const asteroidFlareTexture = createAsteroidFlareTexture();

function createNebulaTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 50);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
}

function createBlueSecretAuraTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 192; canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 192, 192);
    ctx.globalCompositeOperation = 'lighter';

    const base = ctx.createRadialGradient(96, 96, 0, 96, 96, 80);
    base.addColorStop(0.00, 'rgba(255,255,255,0.52)');
    base.addColorStop(0.16, 'rgba(120,215,255,0.30)');
    base.addColorStop(1.00, 'rgba(0,0,0,0)');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 192, 192);

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
}
const blueSecretAuraTexture = createBlueSecretAuraTexture();

function createGalaxyStreakTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 384; canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const g = ctx.createLinearGradient(0, 48, 384, 48);
    g.addColorStop(0.00, 'rgba(255,255,255,0)');
    g.addColorStop(0.42, 'rgba(190,230,255,0.20)');
    g.addColorStop(1.00, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 12, canvas.width, 72);

    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
}
const galaxyStreakTexture = createGalaxyStreakTexture();

function createGalaxyStreakField(parameters, isMobile = false, isHighEndMobile = false) {
    const group = new THREE.Group();
    const count = isMobile ? (isHighEndMobile ? 150 : 80) : 130;

    const palette = [
        new THREE.Color('#8bdcff'),
        new THREE.Color('#4e82ff'),
        new THREE.Color('#d4b7ff'),
        new THREE.Color('#fff0b6')
    ];

    for (let i = 0; i < count; i++) {
        const branchAngle = (i % parameters.branches) / parameters.branches * Math.PI * 2;
        const radius = 0.9 + Math.pow(Math.random(), 0.62) * parameters.radius * 0.96;
        const spinAngle = radius * parameters.spin;
        const randomAngle = (Math.random() - 0.5) * 0.34;
        const angle = branchAngle + spinAngle + randomAngle;

        const x = Math.cos(angle) * radius + (Math.random() - 0.5) * 0.20;
        const z = Math.sin(angle) * radius + (Math.random() - 0.5) * 0.20;
        const y = (Math.random() - 0.5) * (0.34 + radius * 0.035);

        const color = palette[Math.floor(Math.random() * palette.length)].clone();
        const material = new THREE.SpriteMaterial({
            map: galaxyStreakTexture,
            color,
            transparent: true,
            opacity: 0.055 + Math.random() * 0.060,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            depthTest: false
        });
        material.rotation = angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.35;

        const streak = new THREE.Sprite(material);
        streak.position.set(x, y, z);
        const length = 0.38 + Math.random() * 0.92 + radius * 0.035;
        const thickness = 0.030 + Math.random() * 0.030;
        streak.scale.set(length, thickness, 1);
        streak.userData = {
            baseOpacity: material.opacity,
            phase: Math.random() * Math.PI * 2,
            drift: 0.006 + Math.random() * 0.012
        };

        group.add(streak);
    }

    return group;
}

function isHighEndMobileGalaxyDevice() {
    const isCoarsePointer =
        window.matchMedia &&
        window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (!isCoarsePointer) return false;

    const dpr = window.devicePixelRatio || 1;
    const cores = navigator.hardwareConcurrency || 4;
    const hasDeviceMemory = typeof navigator.deviceMemory === 'number';
    const memory = hasDeviceMemory ? navigator.deviceMemory : 4;
    const appSize = getAppSize();
    const longestSide = Math.max(appSize.width, appSize.height);

    return longestSide >= 800 && dpr >= 2 && cores >= 6 && (!hasDeviceMemory || memory >= 4);
}

function createUnifiedGalaxy(parameters) {
    const group = new THREE.Group();
    const starCount = 250000;
    const dustCount = 55000;

    const colorCore = new THREE.Color('#ffffff');
    const colorInner = new THREE.Color('#ff5500');
    const colorOut = new THREE.Color('#1a50ff');

    function smoothColorEase(t) { return t * t * (3.0 - 2.0 * t); }

    function buildLayer(count, particleSize, texture, opacity, isDust) {
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const randomness = new Float32Array(count * 3);
        const phases = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            phases[i] = Math.random() * Math.PI * 2;

            const radius = Math.random() * parameters.radius;
            const spinAngle = radius * parameters.spin;
            const branchAngle = ((i % parameters.branches) / parameters.branches) * Math.PI * 2;

            const coreJitterFalloff = Math.exp(-radius * 1.4);
            const angleJitter = (Math.random() - 0.5) * Math.PI * 2 * coreJitterFalloff;
            const angle = branchAngle + spinAngle + angleJitter;

            const px = Math.cos(angle) * radius;
            const pz = Math.sin(angle) * radius;

            const flatten = isDust ? 0.25 : 0.1;
            const coreRadius = 1.3;
            const sphericalHeight = radius < coreRadius
                ? Math.sqrt(coreRadius * coreRadius - radius * radius)
                : 0;
            const finalHeight = Math.max(sphericalHeight, flatten);
            const py = (Math.random() - 0.5) * finalHeight;

            positions[i3] = px;
            positions[i3 + 1] = py;
            positions[i3 + 2] = pz;

            const randomX = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;
            const randomY = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;
            const randomZ = Math.pow(Math.random(), parameters.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * parameters.randomness * radius;

            randomness[i3] = randomX;
            randomness[i3 + 1] = randomY * flatten;
            randomness[i3 + 2] = randomZ;

            const dNorm = Math.min(1.0, radius / parameters.radius);
            const mixedColor = new THREE.Color();
            if (dNorm < 0.25) {
                mixedColor.copy(colorCore).lerp(colorInner, smoothColorEase(dNorm / 0.25));
            } else {
                mixedColor.copy(colorInner).lerp(colorOut, smoothColorEase((dNorm - 0.25) / 0.75));
            }

            colors[i3] = mixedColor.r;
            colors[i3 + 1] = mixedColor.g;
            colors[i3 + 2] = mixedColor.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('aRandomness', new THREE.BufferAttribute(randomness, 3));
        if (!isDust) geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

        const material = new THREE.PointsMaterial({
            size: particleSize,
            sizeAttenuation: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexColors: true,
            transparent: true,
            opacity: opacity,
            map: texture,
            alphaTest: 0.005
        });

        material.onBeforeCompile = (shader) => {
            shader.uniforms.uTime = { value: 0 };
            const twinkleDeclare = isDust ? '' : `attribute float aPhase; varying float vTwinkle;`;
            const twinkleCompute = isDust ? '' : `vTwinkle = 0.55 + 0.45 * sin(uTime * 2.2 + aPhase);`;

            shader.vertexShader = `
                uniform float uTime;
                attribute vec3 aRandomness;
                ${twinkleDeclare}
                ${shader.vertexShader}
            `.replace(
                `#include <begin_vertex>`,
                `
                vec3 transformed = vec3(position);
                float radio = length(transformed.xz);
                float velocidadGiro = uTime * (0.3 / (radio + 0.5));
                float c = cos(velocidadGiro);
                float s = sin(velocidadGiro);
                mat2 matrizRotacion = mat2(c, s, -s, c);
                transformed.xz = matrizRotacion * transformed.xz;
                transformed += aRandomness;
                ${twinkleCompute}
                `
            );

            if (!isDust) {
                shader.fragmentShader = `
                    varying float vTwinkle;
                    ${shader.fragmentShader}
                `.replace(
                    `#include <dithering_fragment>`,
                    `
                    vec2 uvCentro = gl_PointCoord - vec2(0.5);
                    float distCentro = length(uvCentro) * 2.0;
                    float nucleoCaliente = smoothstep(0.55, 0.0, distCentro);
                    float halo = smoothstep(1.0, 0.15, distCentro);

                    gl_FragColor.rgb *= vTwinkle;
                    gl_FragColor.rgb += vec3(0.12, 0.09, 0.07) * nucleoCaliente * vTwinkle;
                    gl_FragColor.a *= mix(0.65, 1.0, halo);
                    #include <dithering_fragment>
                    `
                );
            }
            material.userData.shader = shader;
        };

        const points = new THREE.Points(geometry, material);
        points.userData.isAnimatedStarLayer = true;
        return points;
    }

    const dustTexture = createNebulaTexture();
    group.add(buildLayer(dustCount, 0.135, dustTexture, 0.18, true));
    group.add(buildLayer(starCount, 0.032, starTexture, 0.9, false));
    group.rotation.x = 0.20;
    group.rotation.z = -0.15;

    return group;
}

const GALAXY_RADIUS = 7.0;
const GALAXY_REFERENCE_DISTANCE = Math.sqrt(4 * 4 + 3 * 3 + 5 * 5);
const GALAXY_BLOOM_MIN_HEIGHT = 720;

function billboardToCamera(mesh, extraZRotation = 0) {
    if (!mesh || !galaxyCamera) return;
    mesh.quaternion.copy(galaxyCamera.quaternion);
    if (extraZRotation) mesh.rotateZ(extraZRotation);
}

function applyGalaxyBloomResolution(width, height) {
    if (!galaxyBloomPass) return;
    const safeAspect = width / Math.max(height, 1);
    const bloomHeight = Math.max(height, GALAXY_BLOOM_MIN_HEIGHT);
    const bloomWidth = Math.round(bloomHeight * safeAspect);
    galaxyBloomPass.setSize(bloomWidth, bloomHeight);
}

function updateGalaxyCameraFraming() {
    if (!galaxyCamera) return;
    const aspect = galaxyCamera.aspect;
    const targetDistance = aspect >= 1
        ? GALAXY_REFERENCE_DISTANCE
        : GALAXY_REFERENCE_DISTANCE / aspect;

    const currentDistance = galaxyCamera.position.length();
    if (currentDistance < 0.001) {
        galaxyCamera.position.set(4, 3, 5).normalize().multiplyScalar(targetDistance);
    } else {
        galaxyCamera.position.multiplyScalar(targetDistance / currentDistance);
    }
}

function attachWebGLContextLossRecovery(canvas) {
    if (!canvas || canvas.dataset.contextLossHandlerAttached === 'true') return;
    canvas.dataset.contextLossHandlerAttached = 'true';

    canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        if (document.getElementById('webgl-crash-overlay')) return;
        const overlay = document.createElement('div');
        overlay.id = 'webgl-crash-overlay';
        overlay.innerHTML = `
            <div class="webgl-crash-box">
                <p>Ups, algo se saturó 💫</p>
                <p class="webgl-crash-sub">Toca para recargar y volver a la galaxia.</p>
                <button type="button" class="webgl-crash-btn">Recargar</button>
            </div>
        `;
        document.body.appendChild(overlay);
        const reload = () => window.location.reload();
        overlay.querySelector('.webgl-crash-btn').addEventListener('click', reload);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) reload(); });
    }, false);
}

function initGalaxy() {
    if (galaxyInitialized) return;

    const canvas = document.querySelector('#galaxy-canvas');
    galaxyScene = new THREE.Scene();

    const appSize = getAppSize();
    const isCoarsePointer =
        window.matchMedia &&
        window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const isMobile = appSize.width < 768 || isCoarsePointer;
    const isHighEndMobile = isMobile && isHighEndMobileGalaxyDevice();

    const parameters = {
        radius: GALAXY_RADIUS,
        branches: 5,
        spin: 1.2,
        randomness: 0.32,
        randomnessPower: 3,
        densityPower: 2.2
    };

    const unifiedGalaxy = createUnifiedGalaxy(parameters);
    galaxyScene.add(unifiedGalaxy);

    // Núcleo + 6 auras + 6 estrellas brillantes (THREE.Points)
    const GLOW_POINT_SCALE_FACTOR = 600;
    galaxyGlowPointDefs = [
        {
            kind: 'ghost', position: new THREE.Vector3(0, 0, 0),
            baseSize: 3.5, color: new THREE.Color('#ffffff'),
            baseOpacity: 0.85, phase: Math.random() * Math.PI * 2
        },
        {
            kind: 'ghost', position: new THREE.Vector3(0, 0, 0),
            baseSize: 4.8, color: new THREE.Color('#ff9900'),
            baseOpacity: 0.35, phase: Math.random() * Math.PI * 2
        }
    ];

    const auraPalette = ['#ffd890', '#fff5d8', '#e8d0ff', '#ffc868', '#d8f0ff', '#ffe0b0'];
    const auraBaseSize = isHighEndMobile ? 1.72 : 1.45;
    const starGlowIndexByStar = [];

    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 / 6) * i;
        const radius = 2.5 + Math.random();
        const y = (Math.random() - 0.5) * 1.5;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;

        galaxyGlowPointDefs.push({
            kind: 'aura', position: new THREE.Vector3(x, y, z),
            baseSize: auraBaseSize, color: new THREE.Color(auraPalette[i % auraPalette.length]),
            baseOpacity: isHighEndMobile ? 0.68 : 0.58,
            phase: Math.random() * Math.PI * 2,
            shimmerPhase: Math.random() * Math.PI * 2,
            pulseSpeed: 1.2 + Math.random() * 0.8,
            starIndex: i
        });
    }

    for (let i = 0; i < 6; i++) {
        starGlowIndexByStar.push(galaxyGlowPointDefs.length);
        galaxyGlowPointDefs.push({
            kind: 'star', position: galaxyGlowPointDefs[2 + i].position.clone(),
            baseSize: 0.4, color: new THREE.Color('#ffffff'),
            baseOpacity: 1.0,
            phase: Math.random() * Math.PI * 2,
            starIndex: i
        });
    }

    const glowCount = galaxyGlowPointDefs.length;
    const glowGeo = new THREE.BufferGeometry();
    const glowPos = new Float32Array(glowCount * 3);
    const glowColor = new Float32Array(glowCount * 3);
    const glowSize = new Float32Array(glowCount);
    const glowOpacity = new Float32Array(glowCount);

    galaxyGlowPointDefs.forEach((d, i) => {
        glowPos[i * 3] = d.position.x;
        glowPos[i * 3 + 1] = d.position.y;
        glowPos[i * 3 + 2] = d.position.z;
        glowColor[i * 3] = d.color.r;
        glowColor[i * 3 + 1] = d.color.g;
        glowColor[i * 3 + 2] = d.color.b;
        glowSize[i] = d.baseSize;
        glowOpacity[i] = d.baseOpacity;
    });

    glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
    glowGeo.setAttribute('aColor', new THREE.BufferAttribute(glowColor, 3));
    glowGeo.setAttribute('aSize', new THREE.BufferAttribute(glowSize, 1));
    glowGeo.setAttribute('aOpacity', new THREE.BufferAttribute(glowOpacity, 1));

    const glowMat = new THREE.ShaderMaterial({
        uniforms: { uScaleFactor: { value: GLOW_POINT_SCALE_FACTOR } },
        vertexShader: `
            attribute float aSize;
            attribute float aOpacity;
            attribute vec3 aColor;
            uniform float uScaleFactor;
            varying vec3 vColor;
            varying float vOpacity;
            void main() {
                vColor = aColor;
                vOpacity = aOpacity;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * (uScaleFactor / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vOpacity;
            void main() {
                vec2 uv = gl_PointCoord - 0.5;
                float d = length(uv) * 2.0;
                float glow = pow(clamp(1.0 - d, 0.0, 1.0), 1.6);
                gl_FragColor = vec4(vColor, glow * vOpacity);
            }
        `,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
    });

    galaxyGlowPoints = new THREE.Points(glowGeo, glowMat);
    galaxyGlowPoints.frustumCulled = false;
    galaxyScene.add(galaxyGlowPoints);

    // Estelas galácticas
    galaxyStreakField = createGalaxyStreakField(parameters, isMobile, isHighEndMobile);
    galaxyScene.add(galaxyStreakField);

    // Polvo ambiental cercano
    const dustGeo = new THREE.BufferGeometry();
    const dustCount = isHighEndMobile ? 1400 : (isMobile ? 900 : 800);
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * 15;
        dustPos[i * 3 + 1] = (Math.random() - 0.5) * 15;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
        size: isHighEndMobile ? 1.2 : 1.5,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: isHighEndMobile ? 0.042 : 0.03,
        map: createNebulaTexture(),
        color: '#1b56ff'
    });
    nearDustParticles = new THREE.Points(dustGeo, dustMat);
    galaxyScene.add(nearDustParticles);

    // Estrellas de fondo lejano
    const bgStarCount = isHighEndMobile ? 3200 : (isMobile ? 2000 : 3600);
    const bgStarGeo = new THREE.BufferGeometry();
    const bgStarPos = new Float32Array(bgStarCount * 3);
    const bgStarSize = new Float32Array(bgStarCount);
    const bgStarPhase = new Float32Array(bgStarCount);
    const bgStarTint = new Float32Array(bgStarCount * 3);

    const bgStarPalette = [
        new THREE.Color('#ffffff'),
        new THREE.Color('#cfe0ff'),
        new THREE.Color('#fff1d0')
    ];

    for (let i = 0; i < bgStarCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 25 + Math.random() * 30;

        bgStarPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        bgStarPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        bgStarPos[i * 3 + 2] = r * Math.cos(phi);

        bgStarSize[i] = 0.55 + Math.random() * 1.1;
        bgStarPhase[i] = Math.random() * Math.PI * 2;

        const tint = bgStarPalette[Math.floor(Math.random() * bgStarPalette.length)];
        bgStarTint[i * 3] = tint.r;
        bgStarTint[i * 3 + 1] = tint.g;
        bgStarTint[i * 3 + 2] = tint.b;
    }

    bgStarGeo.setAttribute('position', new THREE.BufferAttribute(bgStarPos, 3));
    bgStarGeo.setAttribute('aSize', new THREE.BufferAttribute(bgStarSize, 1));
    bgStarGeo.setAttribute('aPhase', new THREE.BufferAttribute(bgStarPhase, 1));
    bgStarGeo.setAttribute('aTint', new THREE.BufferAttribute(bgStarTint, 3));

    const bgStarMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `
            attribute float aSize;
            attribute float aPhase;
            attribute vec3 aTint;
            uniform float uTime;
            varying vec3 vTint;
            varying float vTwinkle;
            void main() {
                vTint = aTint;
                vTwinkle = 0.75 + sin(uTime * 0.6 + aPhase) * 0.25;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * (140.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vTint;
            varying float vTwinkle;
            void main() {
                vec2 uv = gl_PointCoord - 0.5;
                float d = length(uv) * 2.0;
                float glow = pow(clamp(1.0 - d, 0.0, 1.0), 2.2);
                gl_FragColor = vec4(vTint, glow * vTwinkle * 0.85);
            }
        `,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending
    });

    galaxyBackgroundStars = new THREE.Points(bgStarGeo, bgStarMat);
    galaxyBackgroundStars.frustumCulled = false;
    galaxyScene.add(galaxyBackgroundStars);

    // Hitboxes invisibles de las 6 estrellas clickeables
    const starHitGeometry = new THREE.SphereGeometry(0.16, 8, 8);
    const starHitMaterial = new THREE.MeshBasicMaterial({ visible: false });

    for (let i = 0; i < 6; i++) {
        const auraDef = galaxyGlowPointDefs[2 + i];
        const star = new THREE.Mesh(starHitGeometry, starHitMaterial);
        star.position.copy(auraDef.position);
        star.userData = { id: i, auraDef, glowIndex: starGlowIndexByStar[i] };
        galaxyScene.add(star);
        interactiveStars.push(star);
    }

    // Estrella azul secreta: (610) Valeska
    const billboardPlaneGeo = new THREE.PlaneGeometry(1, 1);

    const blueAuraMaterial = new THREE.MeshBasicMaterial({
        map: blueSecretAuraTexture,
        color: new THREE.Color('#7edcff'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: isHighEndMobile ? 0.48 : 0.40,
        depthWrite: false,
        depthTest: false
    });

    blueSecretAura = new THREE.Mesh(billboardPlaneGeo, blueAuraMaterial);
    blueSecretAura.position.set(-1.5, -5.5, -2.0);
    blueSecretAura.scale.set(isHighEndMobile ? 1.95 : 1.68, isHighEndMobile ? 1.52 : 1.36, 1);
    blueSecretAura.userData = {
        baseScale: isHighEndMobile ? 1.95 : 1.68,
        baseScaleY: isHighEndMobile ? 1.52 : 1.36,
        phase: Math.random() * Math.PI * 2
    };
    galaxyScene.add(blueSecretAura);

    const blueStarMaterial = new THREE.MeshBasicMaterial({
        map: asteroidFlareTexture,
        color: new THREE.Color('#99d6ff'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        depthTest: false
    });

    blueSecretStar = new THREE.Mesh(billboardPlaneGeo, blueStarMaterial);
    blueSecretStar.position.copy(blueSecretAura.position);
    blueSecretStar.scale.set(0.22, 0.22, 1);
    blueSecretStar.userData = { id: 'blue-secret', aura: blueSecretAura };
    galaxyScene.add(blueSecretStar);

    // Hitbox del núcleo central
    coreMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 16, 16),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    galaxyScene.add(coreMesh);

    // Cámara y Renderer
    const sizes = getGalaxyRenderSize();
    galaxyCamera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100);
    galaxyCamera.position.set(4, 3, 5);
    updateGalaxyCameraFraming();
    galaxyScene.add(galaxyCamera);

    galaxyRenderer = new THREE.WebGLRenderer({
        canvas: canvas,
        alpha: true,
        antialias: false,
        premultipliedAlpha: false
    });
    attachWebGLContextLossRecovery(canvas);
    galaxyRenderer.setSize(sizes.width, sizes.height);
    galaxyRenderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 2 : 2.5));
    galaxyRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    galaxyRenderer.toneMappingExposure = 1.15;
    galaxyRenderer.outputEncoding = THREE.sRGBEncoding;

    galaxyControls = new THREE.OrbitControls(galaxyCamera, canvas);
    galaxyControls.enableDamping = true;
    galaxyControls.dampingFactor = 0.055;
    galaxyControls.enableRotate = true;
    galaxyControls.enablePan = true;
    galaxyControls.enableZoom = true;
    galaxyControls.rotateSpeed = 0.5;
    galaxyControls.panSpeed = 0.5;
    galaxyControls.zoomSpeed = 0.6;
    galaxyControls.minDistance = 2.15;
    galaxyControls.maxDistance = 12.0;
    galaxyControls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN
    };
    galaxyControls.autoRotate = false;

    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    // Post-procesamiento: Bloom + Viñeta/Grano
    const renderScene = new THREE.RenderPass(galaxyScene, galaxyCamera);
    const safeW = Math.max(32, Math.floor(sizes.width / 32) * 32);
    const safeH = Math.max(32, Math.floor(Math.max(sizes.height, GALAXY_BLOOM_MIN_HEIGHT) / 32) * 32);
    const bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(safeW, safeH),
        0.58,
        0.62,
        0.42
    );

    galaxyComposer = new THREE.EffectComposer(galaxyRenderer);
    galaxyComposer.addPass(renderScene);
    galaxyComposer.addPass(bloomPass);
    galaxyBloomPass = bloomPass;
    applyGalaxyBloomResolution(sizes.width, sizes.height);

    const vignetteGrainPass = new THREE.ShaderPass({
        uniforms: {
            tDiffuse: { value: null },
            uTime: { value: 0 },
            uVignetteStrength: { value: 0.38 },
            uGrainStrength: { value: isMobile ? 0.035 : 0.045 }
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform sampler2D tDiffuse;
            uniform float uTime;
            uniform float uVignetteStrength;
            uniform float uGrainStrength;
            varying vec2 vUv;

            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453 + uTime * 0.7);
            }

            void main() {
                vec4 color = texture2D(tDiffuse, vUv);
                vec2 centered = vUv - 0.5;
                float vignette = 1.0 - dot(centered, centered) * uVignetteStrength;
                color.rgb *= clamp(vignette, 0.0, 1.0);
                float grain = (hash(vUv * vec2(1000.0, 1000.0)) - 0.5) * uGrainStrength;
                color.rgb += grain;
                gl_FragColor = color;
            }
        `
    });
    vignetteGrainPass.renderToScreen = true;
    galaxyComposer.addPass(vignetteGrainPass);
    galaxyVignetteGrainPass = vignetteGrainPass;

    // Sistema de Neutrinos (Luciérnagas cuánticas)
    const neutrinoGeo = new THREE.BufferGeometry();
    const neutrinoCount = isMobile ? (isHighEndMobile ? 400 : 250) : 800;
    const neutrinoBasePos = new Float32Array(neutrinoCount * 3);
    const neutrinoPos = new Float32Array(neutrinoCount * 3);
    const neutrinoColors = new Float32Array(neutrinoCount * 3);
    const neutrinoPhases = new Float32Array(neutrinoCount * 3);

    const colorA = new THREE.Color('#ffe9a3');
    const colorB = new THREE.Color('#ffffff');
    const colorC = new THREE.Color('#ffb347');
    const palette3 = [colorA, colorB, colorC];

    for (let i = 0; i < neutrinoCount; i++) {
        const r = 2 + Math.random() * 7;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta) * 0.8;
        const z = r * Math.cos(phi);

        neutrinoBasePos[i * 3] = x;
        neutrinoBasePos[i * 3 + 1] = y;
        neutrinoBasePos[i * 3 + 2] = z;

        neutrinoPos[i * 3] = x;
        neutrinoPos[i * 3 + 1] = y;
        neutrinoPos[i * 3 + 2] = z;

        neutrinoPhases[i * 3] = Math.random() * Math.PI * 2;
        neutrinoPhases[i * 3 + 1] = Math.random() * Math.PI * 2;
        neutrinoPhases[i * 3 + 2] = Math.random() * Math.PI * 2;

        const mixed = palette3[Math.floor(Math.random() * 3)].clone()
            .lerp(palette3[Math.floor(Math.random() * 3)], Math.random() * 0.5);

        const boost = 3.5;
        neutrinoColors[i * 3] = mixed.r * boost;
        neutrinoColors[i * 3 + 1] = mixed.g * boost;
        neutrinoColors[i * 3 + 2] = mixed.b * boost;
    }

    neutrinoGeo.setAttribute('position', new THREE.BufferAttribute(neutrinoPos, 3));
    neutrinoGeo.setAttribute('color', new THREE.BufferAttribute(neutrinoColors, 3));
    neutrinoGeo.userData = { basePos: neutrinoBasePos, phases: neutrinoPhases };

    const neutrinoSize = isMobile ? (isHighEndMobile ? 32.0 : 26.0) : 40.0;
    const neutrinoMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uGlobalOpacity: { value: 0 },
            uTexture: { value: starTexture },
            uSize: { value: neutrinoSize }
        },
        vertexShader: `
            uniform float uTime;
            uniform float uSize;
            attribute vec3 color;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                vColor = color;
                vAlpha = max(0.0, 0.8 + 1.2 * sin(uTime * 4.0 + position.x * 16.0 + position.y * 11.0));
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = uSize * (1.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform sampler2D uTexture;
            uniform float uGlobalOpacity;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                vec4 texColor = texture2D(uTexture, gl_PointCoord);
                if (texColor.a < 0.01) discard;
                gl_FragColor = vec4(vColor, texColor.a * vAlpha * uGlobalOpacity);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    neutrinoBreeze = new THREE.Points(neutrinoGeo, neutrinoMat);
    neutrinoBreeze.visible = false;
    galaxyScene.add(neutrinoBreeze);

    galaxyInitialized = true;
    initGalaxyLyricConstellations(isMobile);
    bindGalaxyFlightControls();
    tick();
}

// ==========================================
// 7. INTERACCIÓN CON ESTRELLAS Y LABELS
// ==========================================
let galaxyPointerStart = null;

function handleGalaxyObjectClick(event) {
    if (!galaxyCamera) return;
    if (event.target?.closest?.('.floating-player, .toggle-player-btn, .star-label, .valeska-asteroid-reveal, .final-universe-message, .fullscreen-toggle-btn, .mobile-orientation-notice')) {
        return;
    }

    const galaxyCanvas = document.getElementById('galaxy-canvas');
    const pointer = getPointerInElement(event, galaxyCanvas);
    if (!pointer.inside) return;

    mouse.x = (pointer.x / pointer.width) * 2 - 1;
    mouse.y = -(pointer.y / pointer.height) * 2 + 1;

    raycaster.setFromCamera(mouse, galaxyCamera);
    const clickableObjects = blueSecretStar
        ? [...interactiveStars, blueSecretStar, coreMesh]
        : [...interactiveStars, coreMesh];

    const intersects = raycaster.intersectObjects(clickableObjects);
    if (!intersects.length) return;

    const clickedObj = intersects[0].object;

    if (clickedObj === blueSecretStar) {
        triggerValeskaAsteroidReveal();
        return;
    }

    if (clickedObj === coreMesh) {
        if (openedGalaxyStars.size < 6) {
            const progress = document.getElementById('galaxy-progress');
            if (progress) progress.textContent = `Primero toca las estrellas: ${openedGalaxyStars.size}/6`;
            return;
        }

        const coreLabel = document.getElementById('label-core');
        if (coreLabel) coreLabel.classList.add('visible');
        revealFinalUniverseMessage();
        return;
    }

    const id = clickedObj.userData.id;
    const label = document.getElementById(`label-${id}`);
    if (label) label.classList.add('visible');

    const wasAllFound = openedGalaxyStars.size === 6;
    openedGalaxyStars.add(id);
    updateGalaxyProgress();

    if (openedGalaxyStars.size === 6 && !wasAllFound) {
        showAchievement(
            '¡Logro desbloqueado!',
            'Ahora sí puedes tocar el centro de la galaxia',
            4500
        );
    }
}

window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const pointer = getPointerInApp(event);
    if (!pointer.inside) return;
    galaxyPointerStart = { x: pointer.x, y: pointer.y, t: performance.now() };
});

window.addEventListener('pointerup', (event) => {
    if (!galaxyPointerStart || event.button !== 0) return;
    const pointer = getPointerInApp(event);
    const distance = Math.hypot(pointer.x - galaxyPointerStart.x, pointer.y - galaxyPointerStart.y);
    const elapsed = performance.now() - galaxyPointerStart.t;
    galaxyPointerStart = null;

    if (!pointer.inside || distance > 6 || elapsed > 520) return;
    handleGalaxyObjectClick(event);
});

function updateGalaxyProgress() {
    const progress = document.getElementById('galaxy-progress');
    if (!progress) return;
    progress.textContent = openedGalaxyStars.size === 6
        ? 'Ahora toca el centro de la galaxia ✨'
        : `Toca las estrellas: ${openedGalaxyStars.size}/6`;
}

function revealFinalUniverseMessage() {
    finalUniverseShown = true;
    const finalMessage = document.getElementById('final-universe-message');
    if (finalMessage) finalMessage.classList.add('show');
}

function closeFinalUniverseMessage() {
    const finalMessage = document.getElementById('final-universe-message');
    if (finalMessage) finalMessage.classList.remove('show');
}

function closeLabel(id) {
    const el = document.getElementById(`label-${id}`);
    if (el) el.classList.remove('visible');
}

function closeCoreLabel() {
    const el = document.getElementById('label-core');
    if (el) el.classList.remove('visible');
}

function triggerValeskaAsteroidReveal() {
    if (valeskaAsteroidRevealed) return;
    valeskaAsteroidRevealed = true;

    if (!asteroidSecretFound) {
        asteroidSecretFound = true;
        showAchievement('¡Trofeo Desbloqueado!', 'Anomalía detectada: (610) Valeska', 5000, 'roblox');
    }

    const panel = document.getElementById('label-blue-secret');
    if (panel) panel.classList.add('visible');

    const orbit = document.getElementById('valeska-asteroid-orbit');
    if (orbit) orbit.classList.add('orbit-active');
}

function hideValeskaAsteroidReveal() {
    valeskaAsteroidRevealed = false;
    const panel = document.getElementById('label-blue-secret');
    if (panel) panel.classList.remove('visible');
    const orbit = document.getElementById('valeska-asteroid-orbit');
    if (orbit) orbit.classList.remove('orbit-active');
}

function closeBlueSecretLabel() {
    hideValeskaAsteroidReveal();
}

function closeAllGalaxyLabels() {
    for (let i = 0; i < 6; i++) closeLabel(i);
    closeCoreLabel();
    hideValeskaAsteroidReveal();
    closeFinalUniverseMessage();
}

// ==========================================
// 8. LOOP PRINCIPAL DE RENDERIZADO
// ==========================================
const _tmpVecStar = new THREE.Vector3();
let galaxyBreatheX = 0;
let galaxyBreatheY = 0;

function tick() {
    const time = clock.getElapsedTime();

    if (galaxyScene) {
        galaxyScene.rotation.y = time * 0.015;
        galaxyScene.traverse((child) => {
            if (child.isPoints && child.userData.isAnimatedStarLayer && child.material.userData.shader) {
                child.material.userData.shader.uniforms.uTime.value = time * 0.45;
            }
        });
    }

    if (nearDustParticles) {
        nearDustParticles.rotation.y = time * 0.02;
        nearDustParticles.rotation.x = time * 0.01;
    }

    if (galaxyBackgroundStars) {
        galaxyBackgroundStars.material.uniforms.uTime.value = time;
        galaxyBackgroundStars.rotation.y = time * 0.0025;
    }

    if (galaxyStreakField) {
        galaxyStreakField.rotation.y = Math.sin(time * 0.045) * 0.020;
        galaxyStreakField.rotation.z = Math.cos(time * 0.038) * 0.012;
        galaxyStreakField.children.forEach((streak, index) => {
            const phase = streak.userData.phase || 0;
            const baseOpacity = streak.userData.baseOpacity || 0.06;
            streak.material.opacity =
                baseOpacity *
                (0.72 + Math.sin(time * (0.55 + streak.userData.drift * 10) + phase + index * 0.07) * 0.28);
        });
    }

    if (galaxyGlowPoints && galaxyGlowPointDefs.length) {
        const sizeAttr = galaxyGlowPoints.geometry.attributes.aSize;
        const opAttr = galaxyGlowPoints.geometry.attributes.aOpacity;

        galaxyGlowPointDefs.forEach((d, index) => {
            if (d.kind === 'aura') {
                const speed = d.pulseSpeed || 1.5;
                const shimmerSpeed = speed * 2.8;
                const pulse = Math.sin(time * speed + d.phase) * 0.22;
                const shimmer = Math.sin(time * shimmerSpeed + (d.shimmerPhase || 0)) * 0.06;
                sizeAttr.array[index] = d.baseSize + pulse + shimmer;

                const opBase = 0.52 + Math.sin(time * speed * 0.7 + d.phase) * 0.15;
                const opShimmer = Math.sin(time * shimmerSpeed * 0.5 + d.starIndex) * 0.075;
                opAttr.array[index] = Math.max(0.28, Math.min(0.84, opBase + opShimmer));
            } else if (d.kind === 'star') {
                const twinkle = Math.sin(time * 3.2 + d.phase) * 0.08;
                sizeAttr.array[index] = d.baseSize + twinkle;
                opAttr.array[index] = Math.max(0.7, Math.min(1.0, d.baseOpacity + twinkle));
            } else {
                const wave = Math.sin(time * 0.6 + d.phase);
                opAttr.array[index] = Math.max(0, d.baseOpacity + wave * d.baseOpacity * 0.25);
            }
        });

        sizeAttr.needsUpdate = true;
        opAttr.needsUpdate = true;
    }

    if (galaxyVignetteGrainPass) {
        galaxyVignetteGrainPass.uniforms.uTime.value = time;
    }

    if (blueSecretAura) {
        const pulse = Math.sin(time * 1.65 + blueSecretAura.userData.phase) * 0.10;
        blueSecretAura.scale.set(
            blueSecretAura.userData.baseScale + pulse,
            (blueSecretAura.userData.baseScaleY || 1.28) + pulse * 0.58,
            1
        );
        blueSecretAura.material.opacity = 0.26 + Math.sin(time * 1.35) * 0.055;
        billboardToCamera(blueSecretAura);
    }

    if (neutrinoBreeze && neutrinoBreeze.visible) {
        neutrinoBreeze.material.uniforms.uTime.value = time;
        if (neutrinoBreeze.material.uniforms.uGlobalOpacity.value < 1.0) {
            neutrinoBreeze.material.uniforms.uGlobalOpacity.value += 0.005;
        }

        const positions = neutrinoBreeze.geometry.attributes.position.array;
        const bases = neutrinoBreeze.geometry.userData.basePos;
        const phases = neutrinoBreeze.geometry.userData.phases;

        for (let i = 0; i < positions.length; i += 3) {
            const px = phases[i], py = phases[i + 1], pz = phases[i + 2];
            positions[i] = bases[i] + Math.sin(time * 0.25 + px) * 0.7 + Math.cos(time * 0.15 + py) * 0.3;
            positions[i + 1] = bases[i + 1] + Math.cos(time * 0.20 + py) * 0.5 + Math.sin(time * 0.10 + pz) * 0.4;
            positions[i + 2] = bases[i + 2] + Math.sin(time * 0.22 + pz) * 0.7 + Math.cos(time * 0.18 + px) * 0.3;
        }
        neutrinoBreeze.geometry.attributes.position.needsUpdate = true;
    }

    updateGalaxyLyricConstellations(audio.currentTime || 0, time);
    updateGalaxyFlightMovement();

    galaxyCamera.position.x -= galaxyBreatheX;
    galaxyCamera.position.y -= galaxyBreatheY;
    galaxyControls.update();

    galaxyBreatheY = Math.sin(time * 0.5) * 0.003;
    galaxyBreatheX = Math.cos(time * 0.3) * 0.002;
    galaxyCamera.position.y += galaxyBreatheY;
    galaxyCamera.position.x += galaxyBreatheX;

    galaxyComposer.render();

    const sizes = getGalaxyRenderSize();
    const starGlowPosAttr = galaxyGlowPoints ? galaxyGlowPoints.geometry.attributes.position : null;

    interactiveStars.forEach(star => {
        star.position.y += Math.sin(time * 2 + star.userData.id) * 0.002;

        if (starGlowPosAttr && star.userData.glowIndex !== undefined) {
            const gi = star.userData.glowIndex;
            starGlowPosAttr.array[gi * 3] = star.position.x;
            starGlowPosAttr.array[gi * 3 + 1] = star.position.y;
            starGlowPosAttr.array[gi * 3 + 2] = star.position.z;
        }

        star.getWorldPosition(_tmpVecStar);
        _tmpVecStar.project(galaxyCamera);

        const label = document.getElementById(`label-${star.userData.id}`);
        if (label) {
            if (_tmpVecStar.z > 1) {
                label.style.display = 'none';
            } else {
                label.style.display = 'block';
                label.style.left = `${(_tmpVecStar.x * 0.5 + 0.5) * sizes.width}px`;
                label.style.top = `${(_tmpVecStar.y * -0.5 + 0.5) * sizes.height}px`;
            }
        }
    });

    if (starGlowPosAttr) starGlowPosAttr.needsUpdate = true;

    const coreVector = new THREE.Vector3();
    coreMesh.getWorldPosition(coreVector);
    coreVector.project(galaxyCamera);
    const coreLabel = document.getElementById('label-core');
    if (coreLabel) {
        if (coreVector.z > 1) {
            coreLabel.style.display = 'none';
        } else {
            coreLabel.style.display = 'block';
            coreLabel.style.left = `${(coreVector.x * 0.5 + 0.5) * sizes.width}px`;
            coreLabel.style.top = `${(coreVector.y * -0.5 + 0.5) * sizes.height}px`;
        }
    }

    if (blueSecretStar) {
        const starPulse = 0.45 + Math.sin(time * 2.4) * 0.08;
        blueSecretStar.scale.set(starPulse, starPulse, 1);
        billboardToCamera(blueSecretStar, time * 0.25);

        const blueVector = new THREE.Vector3();
        blueSecretStar.getWorldPosition(blueVector);
        blueVector.project(galaxyCamera);

        const appSizes = getAppSize();
        const starScreenX = (blueVector.x * 0.5 + 0.5) * sizes.width;
        const starScreenY = (blueVector.y * -0.5 + 0.5) * sizes.height;
        const isBehindCam = blueVector.z > 1;

        const orbitEl = document.getElementById('valeska-asteroid-orbit');
        if (orbitEl) {
            orbitEl.style.display = isBehindCam ? 'none' : 'block';
            if (!isBehindCam) {
                orbitEl.style.left = `${starScreenX}px`;
                orbitEl.style.top = `${starScreenY}px`;
            }
        }

        const blueLabel = document.getElementById('label-blue-secret');
        if (blueLabel) {
            blueLabel.style.display = isBehindCam ? 'none' : 'block';
            if (!isBehindCam && window.innerWidth > 768) {
                const panelW = 340;
                const panelH = blueLabel.offsetHeight || 260;
                const mg = 16;
                let px = Math.max(mg, Math.min(starScreenX + 24, appSizes.width - panelW - mg));
                let py = Math.max(panelH / 2 + mg, Math.min(starScreenY, appSizes.height - panelH / 2 - mg));
                blueLabel.style.left = `${px}px`;
                blueLabel.style.top = `${py}px`;
            }
        }
    }

    window.requestAnimationFrame(tick);
}

// ==========================================
// 9. RESIZE Y FULLSCREEN RESPONSIVE
// ==========================================
let globalResizeTimer = null;

function resizeGalaxyToApp() {
    if (!galaxyInitialized || !galaxyCamera || !galaxyRenderer || !galaxyComposer) return;
    const { width, height } = getGalaxyRenderSize();
    galaxyCamera.aspect = width / height;
    galaxyCamera.updateProjectionMatrix();
    updateGalaxyCameraFraming();
    galaxyRenderer.setSize(width, height);
    galaxyComposer.setSize(width, height);
    applyGalaxyBloomResolution(width, height);
}

function canUseFullscreen() {
    return !!(document.fullscreenEnabled && document.documentElement?.requestFullscreen);
}

async function toggleFullscreenMode() {
    try {
        if (!canUseFullscreen()) {
            document.body.classList.add('fullscreen-unavailable');
            updateFullscreenButtons();
            return false;
        }
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() =>
                document.documentElement.requestFullscreen()
            );
        } else {
            await document.exitFullscreen();
        }
        updateFullscreenButtons();
        return true;
    } catch (error) {
        updateFullscreenButtons();
        return false;
    }
}

function updateFullscreenButtons() {
    const supported = canUseFullscreen();
    const active = !!document.fullscreenElement;
    document.body.classList.toggle('is-fullscreen-mode', active);
    document.body.classList.toggle('fullscreen-unavailable', !supported);

    document.querySelectorAll('[data-fullscreen-toggle]').forEach(btn => {
        btn.hidden = !supported;
        btn.textContent = active ? '×' : '⛶';
        btn.classList.toggle('is-active', active);
    });

    document.querySelectorAll('[data-mobile-fullscreen]').forEach(btn => {
        btn.hidden = !supported;
    });
}

function closeMobileOrientationNotice() {
    const notice = document.getElementById('mobile-orientation-notice');
    if (notice) notice.hidden = true;
    try { sessionStorage.setItem('mobileOrientationNoticeDismissed', 'true'); } catch (e) { }
}

function updateMobileOrientationNotice() {
    const notice = document.getElementById('mobile-orientation-notice');
    if (!notice) return;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('mobileOrientationNoticeDismissed') === 'true'; } catch (e) { }
    notice.hidden = !(isMobilePortraitSafe() && !dismissed);
}

function initResponsiveFullscreenSystem() {
    updateFullscreenButtons();
    updateMobileOrientationNotice();

    document.querySelectorAll('[data-fullscreen-toggle]').forEach(btn => {
        btn.addEventListener('click', toggleFullscreenMode);
    });
    document.querySelectorAll('[data-mobile-fullscreen]').forEach(btn => {
        btn.addEventListener('click', async () => {
            await toggleFullscreenMode();
            closeMobileOrientationNotice();
        });
    });
    document.querySelectorAll('[data-mobile-continue]').forEach(btn => {
        btn.addEventListener('click', closeMobileOrientationNotice);
    });
}

document.addEventListener('fullscreenchange', () => {
    updateFullscreenButtons();
    resizeGalaxyToApp();
});

window.addEventListener('resize', () => {
    clearTimeout(globalResizeTimer);
    globalResizeTimer = setTimeout(() => {
        resizeGalaxyToApp();
        updateMobileOrientationNotice();
    }, 160);
});

window.addEventListener('orientationchange', () => {
    clearTimeout(globalResizeTimer);
    globalResizeTimer = setTimeout(() => {
        resizeGalaxyToApp();
        updateMobileOrientationNotice();
    }, 280);
});

// Exponer funciones al HTML
window.togglePlayer = togglePlayer;
window.togglePlay = togglePlay;
window.closeLabel = closeLabel;
window.closeCoreLabel = closeCoreLabel;
window.closeBlueSecretLabel = closeBlueSecretLabel;
window.closeFinalUniverseMessage = closeFinalUniverseMessage;

// ==========================================
// 10. ARRANQUE DIRECTO DEL MUNDO 1
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
    initResponsiveFullscreenSystem();
    loadSong();
    initGalaxy();
    resizeGalaxyToApp();
    tryAutoStartAudio();
});