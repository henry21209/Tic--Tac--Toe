let board = Array(9).fill(null); 
let current = 'X'; 
let active = true; 
let winningLine = []; 
let isComputerThinking = false; 

// 計分物件
let scores = {
    X: 0,
    O: 0,
    Draw: 0
};

// 所有可能的勝利組合
const WINS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], 
    [0, 3, 6], [1, 4, 7], [2, 5, 8], 
    [0, 4, 8], [2, 4, 6]             
];

const CENTER = 4;
const CORNERS = [0, 2, 6, 8]; 
const EDGES = [1, 3, 5, 7]; 

// X 雙攻陷阱防禦策略 (MiniMax 模擬)
const TRAPS_AND_FORKS = [
    {
        name: "Opposite Corners Fork Defense",
        condition: (b) => (b[0] === 'X' && b[8] === 'X' || b[2] === 'X' && b[6] === 'X'),
        action: (b) => EDGES.filter(i => b[i] === null)[0] 
    },
    {
        name: "Adjacent Edges Fork Defense",
        combinations: [
            [1, 3, 0], [1, 5, 2], [7, 3, 6], [7, 5, 8], 
            [3, 7, 6], [5, 7, 8], [3, 1, 0], [5, 1, 2]
        ],
        action: (b) => {
            for (const [e1, e2, c] of TRAPS_AND_FORKS[1].combinations) {
                if (b[e1] === 'X' && b[e2] === 'X' && b[c] === null) {
                    return c; 
                }
            }
            return null;
        }
    }
];

// 更新計分板的函式
function updateScoreboard() {
    document.getElementById('scoreX').innerText = scores.X;
    document.getElementById('scoreO').innerText = scores.O;
    document.getElementById('scoreDraw').innerText = scores.Draw;
}

// 噴灑失敗表情符號的函式 (輸給電腦 - 彩砲效果)
function sprayLossEmojis() {
    const effectContainer = document.getElementById('result-effect');
    if (!effectContainer) return;
    
    effectContainer.innerHTML = ''; 

    // 獲取視窗尺寸，用於設定拋射目標範圍
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    for (let i = 0; i < 30; i++) { // 增加數量，讓效果更明顯
        const emoji = document.createElement('div');
        emoji.classList.add('falling-emoji');
        emoji.innerText = '👍';
        
        const isLeft = Math.random() < 0.5; // 決定從左邊或右邊噴射
        
        // 1. 設定起始點
        if (isLeft) {
            // 左下角：固定在視窗左下角
            emoji.style.left = `0px`;
            emoji.style.bottom = `0px`;
            
            // 往右上方拋射：目標X為視窗寬度的 20% 到 80%
            const endX = Math.random() * (viewportWidth * 0.6) + (viewportWidth * 0.2); 
            const endY = -(viewportHeight * 0.8 + Math.random() * 100); // 拋到視窗上方
            
            emoji.style.setProperty('--end-x', `${endX}px`);
            emoji.style.setProperty('--end-y', `${endY}px`); 
            emoji.style.setProperty('--end-rot', `${90 + Math.random() * 180}deg`); // 順時針旋轉
        } else {
            // 右下角：固定在視窗右下角
            emoji.style.right = `0px`;
            emoji.style.bottom = `0px`;
            
            // 往左上方拋射：目標X為視窗寬度的 -20% 到 -80%
            const endX = -(Math.random() * (viewportWidth * 0.6) + (viewportWidth * 0.2)); 
            const endY = -(viewportHeight * 0.8 + Math.random() * 100); 

            emoji.style.setProperty('--end-x', `${endX}px`);
            emoji.style.setProperty('--end-y', `${endY}px`); 
            emoji.style.setProperty('--end-rot', `${-90 - Math.random() * 180}deg`); // 逆時針旋轉
        }
        
        const delay = Math.random() * 0.6; // 延遲時間稍微長一點，讓噴射感更明顯
        emoji.style.animationDelay = `${delay}s`;
        
        effectContainer.appendChild(emoji);
    }
}

// 應用平局特效的函式 (棋盤閃爍)
function applyDrawEffect() {
    document.getElementById('board').classList.add('draw-effect');
}

function init() {
    const boardEl = document.getElementById('board');
    boardEl.innerHTML = '';
    board = Array(9).fill(null);
    active = true;
    current = 'X';
    winningLine = [];
    isComputerThinking = false;
    document.getElementById('status').innerText = '玩家 (X) 先手';
    
    // 清除特效類別和容器
    document.getElementById('board').classList.remove('draw-effect');
    if (document.getElementById('result-effect')) {
        document.getElementById('result-effect').innerHTML = '';
    }
    
    updateScoreboard(); 

    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        cell.dataset.index = i;
        cell.onclick = () => playerMove(i);
        boardEl.appendChild(cell);
    }
}

function playerMove(i) {
    if (!active || board[i] !== null || isComputerThinking) return; 

    board[i] = 'X';
    updateBoard();

    if (checkWin('X')) {
        endGame('玩家 (X) 勝利！', 'X');
        return;
    } else if (isFull()) {
        endGame('平手！', 'Draw');
        return;
    }
    
    current = 'O';
    document.getElementById('status').innerText = '電腦思考中...';
    
    isComputerThinking = true; 
    
    setTimeout(computerMove, 700); 
}
   
function computerMove() {
    let move = null;
    
    // 1. 嘗試自己獲勝 (O) 
    move = findForcedMove('O'); 
    
    // 2. 嘗試阻止玩家獲勝 (X) 
    if (move === null) {
        move = findForcedMove('X');
    }

    // 3. 防禦 X 的雙攻 (Fork Defense)
    if (move === null) {
        const trap1 = TRAPS_AND_FORKS[0];
        if (trap1.condition(board) && board.filter(c => c !== null).length <= 4) { 
            move = trap1.action(board);
        }
        
        if (move === null) {
            move = TRAPS_AND_FORKS[1].action(board);
        }
    }
    
    // 4. 策略：佔據中心 (如果可用)
    if (move === null && board[CENTER] === null) {
        move = CENTER;
    }

    // 5. 策略：佔據空角落
    if (move === null) {
        const emptyCorners = CORNERS.filter(i => board[i] === null);
        if (emptyCorners.length > 0) {
            move = emptyCorners[Math.floor(Math.random() * emptyCorners.length)];
        }
    }
    
    // 6. 否則佔據邊緣
    if (move === null) {
        move = getRandomMove(); 
    }
    
    
    if (move === null) {
        if (isFull()) endGame('平手！', 'Draw');
        isComputerThinking = false;
        return;
    }

    board[move] = 'O';
    updateBoard();
    
    if (checkWin('O')) {
        endGame('電腦 (O) 勝利！', 'O');
    } else if (isFull()) {
        endGame('平手！', 'Draw');
    }

    isComputerThinking = false; 

    if (active) { 
        current = 'X';
        document.getElementById('status').innerText = '輪到玩家 (X)';
    }
}

function findForcedMove(player) {
    for (let [a, b, c] of WINS) {
        const line = [board[a], board[b], board[c]];
        if (line.filter(v => v === player).length === 2 && line.includes(null)) {
            if (board[a] === null) return a;
            if (board[b] === null) return b;
            if (board[c] === null) return c;
        }
    }
    return null; 
}

function getRandomMove() {
    const empty = board.map((v, i) => v === null ? i : null).filter(v => v !== null);
    if (empty.length === 0) return null; 
    return empty[Math.floor(Math.random() * empty.length)];
}
    
function updateBoard() {
    const cells = document.getElementsByClassName('cell');
    for (let i = 0; i < 9; i++) {
        const cell = cells[i];
        cell.innerText = board[i] || '';
        
        cell.classList.remove('player-x', 'player-o', 'win');
        
        if (board[i] === 'X') {
            cell.classList.add('player-x');
        } else if (board[i] === 'O') {
            cell.classList.add('player-o');
        }

        if (winningLine.includes(i)) {
             cell.classList.add('win');
        }
    }
}
    
function checkWin(player) {
    for (let line of WINS) {
        const [a, b, c] = line;
        if (board[a] === player && board[b] === player && board[c] === player) {
            winningLine = line; 
            return true;
        }
    }
    return false;
}

function isFull() {
    return board.every(cell => cell !== null);
}

function endGame(message, winner = null) {
    document.getElementById('status').innerText = message;
    active = false;
    
    // 更新計分邏輯和觸發特效
    if (winner === 'X') {
        scores.X++;
    } else if (winner === 'O') {
        scores.O++;
        sprayLossEmojis(); // 觸發彩砲失敗特效
    } else if (winner === 'Draw') {
        scores.Draw++;
        applyDrawEffect(); // 觸發平局特效
    }
    updateScoreboard();

    if (winner) {
        updateBoard(); 
    }
}
    
function resetGame() {
    const cells = document.getElementsByClassName('cell');
    Array.from(cells).forEach(cell => cell.classList.remove('win'));
    init();
}
    
init();