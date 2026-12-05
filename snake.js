
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const box = 20;
let snake = [{ x: 9 * box, y: 9 * box }];
let direction = null;

let score = 0;
let bestScore = Number(localStorage.getItem("snakeBestScore")) || 0;

const scoreElement = document.getElementById("score");
const bestScoreElement = document.getElementById("bestScore");

function updateScore() {
    if (scoreElement) scoreElement.textContent = score;
    if (bestScoreElement) bestScoreElement.textContent = bestScore;
}

let food = {
    x: Math.floor(Math.random() * 20) * box,
    y: Math.floor(Math.random() * 20) * box
};

document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if ((key === "arrowup" || key === "w") && direction !== "DOWN")
        direction = "UP";

    if ((key === "arrowdown" || key === "s") && direction !== "UP")
        direction = "DOWN";

    if ((key === "arrowleft" || key === "a") && direction !== "RIGHT")
        direction = "LEFT";

    if ((key === "arrowright" || key === "d") && direction !== "LEFT")
        direction = "RIGHT";
});

function setDirection(dir) {
    if (dir === "UP" && direction !== "DOWN") direction = "UP";
    else if (dir === "DOWN" && direction !== "UP") direction = "DOWN";
    else if (dir === "LEFT" && direction !== "RIGHT") direction = "LEFT";
    else if (dir === "RIGHT" && direction !== "LEFT") direction = "RIGHT";
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "red";
    ctx.fillRect(food.x, food.y, box, box);

    ctx.fillStyle = "lime";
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

            ctx.fillStyle = "lime";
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
setInterval(draw, 150);
