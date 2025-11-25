// 게임 보드 설정
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

// 캔버스 설정
const canvas = document.getElementById('gameBoard');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextBlock');
const nextCtx = nextCanvas.getContext('2d');

// 게임 상태
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameRunning = false;
let gamePaused = false;
let dropCounter = 0;
let dropInterval = 1000; // 밀리초
let lastTime = 0;

// 블록 색상
const COLORS = [
    null,
    '#FF0D72', // I - 핑크
    '#0DC2FF', // O - 청록
    '#0DFF72', // T - 초록
    '#F538FF', // S - 보라
    '#FF8E0D', // Z - 주황
    '#FFE138', // J - 노랑
    '#3877FF', // L - 파랑
];

// 테트리스 블록 모양
const PIECES = [
    // I 블록
    [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
    ],
    // O 블록
    [
        [2, 2],
        [2, 2],
    ],
    // T 블록
    [
        [0, 3, 0],
        [3, 3, 3],
        [0, 0, 0],
    ],
    // S 블록
    [
        [0, 4, 4],
        [4, 4, 0],
        [0, 0, 0],
    ],
    // Z 블록
    [
        [5, 5, 0],
        [0, 5, 5],
        [0, 0, 0],
    ],
    // J 블록
    [
        [6, 0, 0],
        [6, 6, 6],
        [0, 0, 0],
    ],
    // L 블록
    [
        [0, 0, 7],
        [7, 7, 7],
        [0, 0, 0],
    ],
];

// 게임 보드 초기화
function initBoard() {
    board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
}

// 랜덤 블록 생성
function createPiece() {
    const randomIndex = Math.floor(Math.random() * PIECES.length);
    const shape = PIECES[randomIndex];
    return {
        shape: shape,
        x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
        y: 0,
    };
}

// 블록 회전
function rotate(piece) {
    const rotated = piece.shape[0].map((_, i) =>
        piece.shape.map(row => row[i]).reverse()
    );
    return {
        ...piece,
        shape: rotated,
    };
}

// 충돌 감지
function collision(piece, board, dx = 0, dy = 0) {
    const { shape, x, y } = piece;
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const newX = x + col + dx;
                const newY = y + row + dy;
                
                // 벽 충돌
                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return true;
                }
                
                // 위쪽 벽은 체크하지 않음 (블록이 생성되는 위치)
                if (newY < 0) {
                    continue;
                }
                
                // 다른 블록과 충돌
                if (board[newY][newX]) {
                    return true;
                }
            }
        }
    }
    return false;
}

// 블록을 보드에 고정
function merge(board, piece) {
    const { shape, x, y } = piece;
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const boardY = y + row;
                const boardX = x + col;
                if (boardY >= 0) {
                    board[boardY][boardX] = shape[row][col];
                }
            }
        }
    }
}

// 완성된 줄 제거
function clearLines(board) {
    let linesCleared = 0;
    
    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row].every(cell => cell !== 0)) {
            // 완성된 줄 제거
            board.splice(row, 1);
            // 맨 위에 빈 줄 추가
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            row++; // 같은 줄을 다시 확인
        }
    }
    
    return linesCleared;
}

// 점수 계산
function updateScore(linesCleared) {
    const points = [0, 100, 300, 500, 800]; // 0, 1, 2, 3, 4줄
    score += points[linesCleared] * level;
    lines += linesCleared;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 50);
    
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// 게임 보드 그리기
function drawBoard() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 격자 그리기
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            ctx.strokeRect(col * BLOCK_SIZE, row * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        }
    }
    
    // 보드의 블록 그리기
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (board[row][col]) {
                ctx.fillStyle = COLORS[board[row][col]];
                ctx.fillRect(
                    col * BLOCK_SIZE + 1,
                    row * BLOCK_SIZE + 1,
                    BLOCK_SIZE - 2,
                    BLOCK_SIZE - 2
                );
            }
        }
    }
    
    // 현재 블록 그리기
    if (currentPiece) {
        const { shape, x, y } = currentPiece;
        
        for (let row = 0; row < shape.length; row++) {
            for (let col = 0; col < shape[row].length; col++) {
                if (shape[row][col]) {
                    const colorIndex = shape[row][col];
                    ctx.fillStyle = COLORS[colorIndex];
                    ctx.fillRect(
                        (x + col) * BLOCK_SIZE + 1,
                        (y + row) * BLOCK_SIZE + 1,
                        BLOCK_SIZE - 2,
                        BLOCK_SIZE - 2
                    );
                }
            }
        }
    }
    
    // 일시정지 표시
    if (gamePaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 40px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('일시정지', canvas.width / 2, canvas.height / 2);
    }
}

// 다음 블록 그리기
function drawNextPiece() {
    nextCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    
    if (nextPiece) {
        const { shape } = nextPiece;
        const blockSize = 20;
        const offsetX = (nextCanvas.width - shape[0].length * blockSize) / 2;
        const offsetY = (nextCanvas.height - shape.length * blockSize) / 2;
        
        for (let row = 0; row < shape.length; row++) {
            for (let col = 0; col < shape[row].length; col++) {
                if (shape[row][col]) {
                    const colorIndex = shape[row][col];
                    nextCtx.fillStyle = COLORS[colorIndex];
                    nextCtx.fillRect(
                        offsetX + col * blockSize + 1,
                        offsetY + row * blockSize + 1,
                        blockSize - 2,
                        blockSize - 2
                    );
                }
            }
        }
    }
}

// 게임 오버 확인
function checkGameOver() {
    if (currentPiece && collision(currentPiece, board)) {
        return true;
    }
    return false;
}

// 게임 오버 처리
function gameOver() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'flex';
    document.getElementById('restartBtn').style.display = 'none';
}

// 블록 이동
function movePiece(dx, dy) {
    if (!currentPiece) return;
    
    if (!collision({ ...currentPiece, x: currentPiece.x + dx, y: currentPiece.y + dy }, board)) {
        currentPiece.x += dx;
        currentPiece.y += dy;
        return true;
    }
    return false;
}

// 블록을 아래로 떨어뜨리기
function dropPiece() {
    if (!currentPiece) return;
    
    if (movePiece(0, 1)) {
        return;
    }
    
    // 블록을 고정하고 새로운 블록 생성
    merge(board, currentPiece);
    const linesCleared = clearLines(board);
    if (linesCleared > 0) {
        updateScore(linesCleared);
    }
    
    currentPiece = nextPiece;
    nextPiece = createPiece();
    
    if (checkGameOver()) {
        gameOver();
    }
}

// 게임 업데이트
function update(time = 0) {
    if (!gameRunning) {
        requestAnimationFrame(update);
        return;
    }
    
    if (!gamePaused) {
        const deltaTime = time - lastTime;
        lastTime = time;
        
        dropCounter += deltaTime;
        if (dropCounter > dropInterval) {
            dropPiece();
            dropCounter = 0;
        }
    }
    
    drawBoard();
    drawNextPiece();
    requestAnimationFrame(update);
}

// 게임 시작
function startGame() {
    initBoard();
    score = 0;
    level = 1;
    lines = 0;
    dropCounter = 0;
    dropInterval = 1000;
    lastTime = 0;
    gameRunning = true;
    gamePaused = false;
    
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('restartBtn').style.display = 'block';
    document.getElementById('startBtn').style.display = 'none';
    
    currentPiece = createPiece();
    nextPiece = createPiece();
    
    update();
}

// 게임 재시작
function restartGame() {
    startGame();
}

// 키보드 입력 처리
document.addEventListener('keydown', (e) => {
    if (!gameRunning) {
        if (e.code === 'Space') {
            // 게임이 시작되지 않았을 때는 아무 동작도 하지 않음
        }
        return;
    }
    
    if (gamePaused && e.code === 'Space') {
        gamePaused = false;
        return;
    }
    
    switch (e.code) {
        case 'ArrowLeft':
            movePiece(-1, 0);
            break;
        case 'ArrowRight':
            movePiece(1, 0);
            break;
        case 'ArrowDown':
            if (movePiece(0, 1)) {
                score += 1;
                document.getElementById('score').textContent = score;
            }
            break;
        case 'ArrowUp':
            const rotated = rotate(currentPiece);
            if (!collision(rotated, board)) {
                currentPiece = rotated;
            }
            break;
        case 'Space':
            gamePaused = !gamePaused;
            break;
    }
    
    drawBoard();
});

// 버튼 이벤트
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', restartGame);
document.getElementById('playAgainBtn').addEventListener('click', () => {
    document.getElementById('gameOver').style.display = 'none';
    startGame();
});

// 초기 보드 그리기
initBoard();
drawBoard();
drawNextPiece();

