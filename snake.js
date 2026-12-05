
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const box = 20;
const TICK_MS = 150;

let snake = [{ x: 9 * box, y: 9 * box }];
let direction = null;

let score = 0;
let bestScore = Number(localStorage.getItem("snakeBestScore")) || 0;

const scoreElement = document.getElementById("score");
const bestScoreElement = document.getElementById("bestScore");

const pickerOverlay = document.getElementById("pickerOverlay");
const pickerButton = document.getElementById("colorPickerButton");
const saturationCanvas = document.getElementById("saturationCanvas");
const hueCanvas = document.getElementById("hueCanvas");
const saturationCtx = saturationCanvas.getContext("2d");
const hueCtx = hueCanvas.getContext("2d");
const colorPreview = document.getElementById("colorPreview");
const colorCode = document.getElementById("colorCode");
const colorDone = document.getElementById("colorDone");
const defaultColorButton = document.getElementById("defaultColorButton");

const DEFAULT_COLOR = "#00FF00";

let snakeColor = localStorage.getItem("snakeColor") || DEFAULT_COLOR;
let pickerOpen = false;
let previewColor = snakeColor;
let gameTimer = null;

function updateScore() {
    scoreElement.textContent = score;
    bestScoreElement.textContent = bestScore;
}

let food = {
    x: Math.floor(Math.random() * 20) * box,
    y: Math.floor(Math.random() * 20) * box
};

function hexToHsv(hex) {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;

    let max = Math.max(r, g, b);
    let min = Math.min(r, g, b);
    let delta = max - min;

    let h = 0;
    let s = max === 0 ? 0 : delta / max;
    let v = max;

    if (delta !== 0) {
        if (max === r) {
            h = 60 * (((g - b) / delta) % 6);
        } else if (max === g) {
            h = 60 * ((b - r) / delta + 2);
        } else {
            h = 60 * ((r - g) / delta + 4);
        }
    }

    if (h < 0) h += 360;

    return { h, s, v };
}

function hsvToHex(h, s, v) {
    let c = v * s;
    let x = c * (1 - Math.abs((h / 60) % 2 - 1));
    let m = v - c;

    let r = 0;
    let g = 0;
    let b = 0;

    if (h < 60) {
        r = c;
        g = x;
    } else if (h < 120) {
        r = x;
        g = c;
    } else if (h < 180) {
        g = c;
        b = x;
    } else if (h < 240) {
        g = x;
        b = c;
    } else if (h < 300) {
        r = x;
        b = c;
    } else {
        r = c;
        b = x;
    }

    const toHex = value =>
        Math.round((value + m) * 255)
            .toString(16)
            .padStart(2, "0");

    return "#" + toHex(r) + toHex(g) + toHex(b);
}

let hsv = hexToHsv(snakeColor);

function applyColor(hex) {
    snakeColor = hex.toUpperCase();
    previewColor = snakeColor;
    hsv = hexToHsv(snakeColor);

    localStorage.setItem("snakeColor", snakeColor);

    pickerButton.style.backgroundColor = snakeColor;
    colorPreview.style.backgroundColor = snakeColor;
    colorCode.textContent = snakeColor;

    drawSaturationPicker();
    drawHuePicker();
}

function updatePreviewColor() {
    previewColor = hsvToHex(hsv.h, hsv.s, hsv.v).toUpperCase();

    colorPreview.style.backgroundColor = previewColor;
    colorCode.textContent = previewColor;
}

function drawSaturationPicker() {
    const width = saturationCanvas.width;
    const height = saturationCanvas.height;

    saturationCtx.clearRect(0, 0, width, height);

    saturationCtx.fillStyle = hsvToHex(hsv.h, 1, 1);
    saturationCtx.fillRect(0, 0, width, height);

    const whiteGradient = saturationCtx.createLinearGradient(0, 0, width, 0);
    whiteGradient.addColorStop(0, "white");
    whiteGradient.addColorStop(1, "rgba(255,255,255,0)");

    saturationCtx.fillStyle = whiteGradient;
    saturationCtx.fillRect(0, 0, width, height);

    const blackGradient = saturationCtx.createLinearGradient(0, 0, 0, height);
    blackGradient.addColorStop(0, "rgba(0,0,0,0)");
    blackGradient.addColorStop(1, "black");

    saturationCtx.fillStyle = blackGradient;
    saturationCtx.fillRect(0, 0, width, height);

    const markerX = hsv.s * width;
    const markerY = (1 - hsv.v) * height;

    saturationCtx.beginPath();
    saturationCtx.arc(markerX, markerY, 7, 0, Math.PI * 2);
    saturationCtx.strokeStyle = "black";
    saturationCtx.lineWidth = 3;
    saturationCtx.stroke();

    saturationCtx.beginPath();
    saturationCtx.arc(markerX, markerY, 5, 0, Math.PI * 2);
    saturationCtx.strokeStyle = "white";
    saturationCtx.lineWidth = 2;
    saturationCtx.stroke();
}

function drawHuePicker() {
    const width = hueCanvas.width;
    const height = hueCanvas.height;

    const gradient = hueCtx.createLinearGradient(0, 0, width, 0);

    for (let i = 0; i <= 360; i += 60) {
        gradient.addColorStop(i / 360, `hsl(${i}, 100%, 50%)`);
    }

    hueCtx.fillStyle = gradient;
    hueCtx.fillRect(0, 0, width, height);

    const markerX = (hsv.h / 360) * width;

    hueCtx.beginPath();
    hueCtx.moveTo(markerX, 0);
    hueCtx.lineTo(markerX, height);
    hueCtx.strokeStyle = "white";
    hueCtx.lineWidth = 3;
    hueCtx.stroke();
}

function refreshColorPicker() {
    drawSaturationPicker();
    drawHuePicker();
    updatePreviewColor();
}

function changeSaturation(event) {
    const rect = saturationCanvas.getBoundingClientRect();

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    hsv.s = Math.max(0, Math.min(1, x));
    hsv.v = 1 - Math.max(0, Math.min(1, y));

    refreshColorPicker();
}

function changeHue(event) {
    const rect = hueCanvas.getBoundingClientRect();

    const x = (event.clientX - rect.left) / rect.width;

    hsv.h = Math.max(0, Math.min(1, x)) * 360;

    refreshColorPicker();
}

function bindCanvasDrag(element, callback) {
    let dragging = false;

    element.addEventListener("pointerdown", event => {
        dragging = true;
        element.setPointerCapture(event.pointerId);
        callback(event);
    });

    element.addEventListener("pointermove", event => {
        if (dragging) {
            callback(event);
        }
    });

    element.addEventListener("pointerup", () => {
        dragging = false;
    });

    element.addEventListener("pointercancel", () => {
        dragging = false;
    });
}

bindCanvasDrag(saturationCanvas, changeSaturation);
bindCanvasDrag(hueCanvas, changeHue);

function openColorPicker() {
    if (pickerOpen) return;

    pickerOpen = true;
    pickerOverlay.hidden = false;

    previewColor = snakeColor;
    hsv = hexToHsv(snakeColor);

    refreshColorPicker();
}

function closeColorPicker() {
    if (!pickerOpen) return;

    pickerOpen = false;
    pickerOverlay.hidden = true;

    previewColor = snakeColor;
    hsv = hexToHsv(snakeColor);

    colorPreview.style.backgroundColor = snakeColor;
    colorCode.textContent = snakeColor;

    drawSaturationPicker();
    drawHuePicker();
}

function confirmColor() {
    if (!pickerOpen) return;

    snakeColor = previewColor.toUpperCase();

    localStorage.setItem("snakeColor", snakeColor);
    pickerButton.style.backgroundColor = snakeColor;

    closeColorPicker();
}

function resetDefaultColor(event) {
    event.preventDefault();
    event.stopPropagation();

    hsv = hexToHsv(DEFAULT_COLOR);
    refreshColorPicker();
}

pickerButton.addEventListener("click", openColorPicker);

colorDone.addEventListener("click", confirmColor);

defaultColorButton.addEventListener("click", resetDefaultColor);

pickerOverlay.addEventListener("click", event => {
    if (event.target === pickerOverlay) {
        closeColorPicker();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && pickerOpen) {
        closeColorPicker();
        return;
    }

    if (pickerOpen) return;

    const key = event.key.toLowerCase();

    if (key === "arrowup" || key === "w") {
        event.preventDefault();
        setDirection("UP");
    }

    if (key === "arrowdown" || key === "s") {
        event.preventDefault();
        setDirection("DOWN");
    }

    if (key === "arrowleft" || key === "a") {
        event.preventDefault();
        setDirection("LEFT");
    }

    if (key === "arrowright" || key === "d") {
        event.preventDefault();
        setDirection("RIGHT");
    }
});

function scheduleNextTick() {
    clearTimeout(gameTimer);

    gameTimer = setTimeout(() => {
        if (!pickerOpen) {
            draw();
        }

        scheduleNextTick();
    }, TICK_MS);
}

function setDirection(dir) {
    if (pickerOpen) return;

    let validDirection = false;

    if (dir === "UP" && direction !== "DOWN") {
        validDirection = true;
    } else if (dir === "DOWN" && direction !== "UP") {
        validDirection = true;
    } else if (dir === "LEFT" && direction !== "RIGHT") {
        validDirection = true;
    } else if (dir === "RIGHT" && direction !== "LEFT") {
        validDirection = true;
    }

    if (!validDirection) return;

    direction = dir;

    clearTimeout(gameTimer);

    draw();

    scheduleNextTick();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "red";
    ctx.fillRect(food.x, food.y, box, box);

    ctx.fillStyle = snakeColor;

    snake.forEach((part, index) => {
        ctx.fillRect(part.x, part.y, box, box);

        if (index === 0) {
            ctx.fillStyle = "black";

            let eyeSize = 4;
            let offset = 5;

            let eye1 = { x: part.x, y: part.y };
            let eye2 = { x: part.x, y: part.y };

            if (direction === "RIGHT") {
                eye1.x += box - offset;
                eye1.y += offset;
                eye2.x += box - offset;
                eye2.y += box - offset;
            } else if (direction === "LEFT") {
                eye1.x += offset - eyeSize;
                eye1.y += offset;
                eye2.x += offset - eyeSize;
                eye2.y += box - offset;
            } else if (direction === "UP") {
                eye1.x += offset;
                eye1.y += offset - eyeSize;
                eye2.x += box - offset;
                eye2.y += offset - eyeSize;
            } else if (direction === "DOWN") {
                eye1.x += offset;
                eye1.y += box - offset;
                eye2.x += box - offset;
                eye2.y += box - offset;
            }

            ctx.fillRect(eye1.x, eye1.y, eyeSize, eyeSize);
            ctx.fillRect(eye2.x, eye2.y, eyeSize, eyeSize);

            ctx.fillStyle = snakeColor;
        }
    });

    let head = { x: snake[0].x, y: snake[0].y };

    if (direction === "UP") head.y -= box;
    if (direction === "DOWN") head.y += box;
    if (direction === "LEFT") head.x -= box;
    if (direction === "RIGHT") head.x += box;

    let ateFood =
        Math.abs(head.x - food.x) < box / 2 &&
        Math.abs(head.y - food.y) < box / 2;

    if (ateFood) {
        score++;

        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem("snakeBestScore", bestScore);
        }

        updateScore();

        food = {
            x: Math.floor(Math.random() * 20) * box,
            y: Math.floor(Math.random() * 20) * box
        };
    } else {
        snake.pop();
    }

    snake.unshift(head);

    if (
        head.x < 0 || head.x >= canvas.width ||
        head.y < 0 || head.y >= canvas.height ||
        snake.slice(1).some(p => p.x === head.x && p.y === head.y)
    ) {
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem("snakeBestScore", bestScore);
        }

        score = 0;
        snake = [{ x: 9 * box, y: 9 * box }];
        direction = null;
        updateScore();
    }
}

updateScore();

applyColor(snakeColor);

scheduleNextTick();
