// ====== 【第一段：少女風變數與設定】 (放在最上方) ======
let capture;
let playerScore = 0;
let computerScore = 0;
let winThreshold = 3;

// 新增少女風狀態與貼圖控制
let gameState = "WAITING";
let showPKResult = false;
let pkResultTimer = 0;
let lastRoundResult = ""; // WIN, LOSE, TIE

// 模擬 ml5.js 的手勢 (正式接相機時替換)
let playerHandPose = "none";
let detectionStartTime = 0;
let confirmedPose = "";

function setup() {
  createCanvas(windowWidth, windowHeight);
  
  // 初始化全螢幕相機
  capture = createCapture(VIDEO);
  capture.size(windowWidth, windowHeight);
  capture.hide();
  
  // 初始化 AI 模型... (ml5.js)
}

function draw() {
  // ====== 【第二段：全螢幕相機在中間】 ======
  push();
  imageMode(CENTER);
  translate(width/2, height/2); // 相機畫面置中
  
  // === 優化 1：馬卡龍色濾鏡 ===
  // 給相機畫面加上一層夢幻的粉紫濾鏡
  tint(255, 200, 255); 
  image(capture, 0, 0, width, height); 
  pop();
  
  // 遊戲邏輯與 UI 繪製
  gameFlow(); 
}

// ====== 【核心邏輯與 UI 繪製】 (放在最下方) ======
function gameFlow() {
  // === 優化 2：夢幻背景漸層 ===
  // 即使有全螢幕相機，底部也可以鋪上一層淡淡的漸層
  drawDreamyGradient();

  // === 優化 3：愛心計分板 (Scoreboard) ===
  drawHeartScoreboard();

  // 遊戲狀態邏輯
  switch (gameState) {
    case "WAITING":
      drawPromptText("請比出你的手勢 ✨", color(255, 100, 200));
      break;
      
    case "COUNTDOWN":
      let countdown = floor(3 - (millis() - detectionStartTime) / 1000);
      drawCountdownUI(countdown); // 顯示雲朵數字
      break;
      
    case "PK_RESULT":
      if (!showPKResult) {
        generatePKResult(); // 產生勝負邏輯
        showPKResult = true;
        pkResultTimer = millis();
      }
      
      // === 優化 4：飛舞的愛心得分貼圖 ===
      drawDreamyPKResult();
      
      // 結果秀 3 秒後回到等待狀態
      if (millis() - pkResultTimer > 3000) {
        // 檢查最終勝負
        if (playerScore >= winThreshold || computerScore >= winThreshold) {
          gameState = "GAMEOVER";
        } else {
          showPKResult = false;
          gameState = "WAITING";
        }
      }
      break;
      
    case "GAMEOVER":
      drawGameOverScreen();
      break;
  }
}

// --- 少女風 UI 繪製函數 ---

// 1. 夢幻背景漸層
function drawDreamyGradient() {
  let c1 = color(255, 220, 240, 100); // 浪漫粉
  let c2 = color(230, 210, 255, 100); // 棉花糖紫
  for (let y = 0; y < height; y++) {
    let n = map(y, 0, height, 0, 1);
    let newc = lerpColor(c1, c2, n);
    stroke(newc);
    line(0, y, width, y);
  }
}

// 2. 愛心計分板
function drawHeartScoreboard() {
  push();
  textAlign(CENTER, CENTER);
  textFont("Arial Rounded MT Bold"); // 圓潤字體
  textSize(24);
  
  // === 左邊：玩家分數 ===
  fill(255, 100, 180);
  text("Player ❤️", width * 0.2, height * 0.1);
  for (let i = 0; i < 3; i++) {
    if (i < playerScore) {
      fill(255, 50, 150); // 實心粉愛心
    } else {
      fill(220, 220, 220); // 灰色心
    }
    drawHeartShape(width * 0.15 + (i * 40), height * 0.1, 20); // 繪製愛心形狀
  }

  // === 右邊：系統分數 ===
  fill(255, 100, 180);
  text("System ❤️", width * 0.8, height * 0.1);
  for (let i = 0; i < 3; i++) {
    if (i < computerScore) {
      fill(255, 50, 150);
    } else {
      fill(220, 220, 220);
    }
    drawHeartShape(width * 0.75 + (i * 40), height * 0.1, 20);
  }
  pop();
}

// 3. 雲朵倒數與動態文字
function drawCountdownUI(countdown) {
  push();
  textAlign(CENTER, CENTER);
  textFont("Comic Sans MS"); // 軟綿綿字體
  textSize(map(countdown, 3, 0, 150, 250)); // 倒數數字變大
  
  fill(255, 230, 255, 150); // 雲朵白
  noStroke();
  text(countdown + 1, width/2, height/2); // 顯示 3, 2, 1
  pop();
}

// 4. 得分/失分動態貼圖結果
function drawDreamyPKResult() {
  push();
  textAlign(CENTER, CENTER);
  textSize(80);
  textFont("Brush Script MT"); // 華麗少女字體
  
  if (lastRoundResult === "WIN") {
    fill(255, 50, 150); // 熱情粉
    text("YOU WIN! ✨", width/2, height/2);
    // 飛舞愛心邏輯... (生成 particleSystem)
    
  } else if (lastRoundResult === "LOSE") {
    fill(180, 180, 220); // 暗紫色
    text("TRY AGAIN 💧", width/2, height/2);
    // 飛舞泡泡邏輯...
  } else {
    fill(255, 200, 50); // 亮黃色
    text("DRAW GAME", width/2, height/2);
  }
  pop();
}

// --- 輔助函數：畫一個愛心形狀 ---
function drawHeartShape(x, y, size) {
  beginShape();
  vertex(x, y);
  bezierVertex(x - size / 2, y - size / 2, x - size, y + size / 3, x, y + size);
  bezierVertex(x + size, y + size / 3, x + size / 2, y - size / 2, x, y);
  endShape(CLOSE);
}

// --- 輔助函數：畫一個雲朵字體 (需要另外安裝字體，這裡模擬用) ---
function drawGameOverScreen() {
  push();
  background(255, 230, 245, 200); // 夢幻白
  textAlign(CENTER, CENTER);
  textSize(60);
  textFont("Arial Rounded MT Bold");
  
  if (playerScore >= 3) {
    fill(255, 50, 150);
    text("👑 Final Victory! YOU WIN! 👑", width/2, height/2);
  } else {
    fill(180, 180, 220);
    text("Oh No! Try Again! 💀", width/2, height/2);
  }
  textSize(20);
  fill(150);
  text("Tap screen to restart", width/2, height/2 + 80);
  pop();
}

// --- 輔助函數：畫出畫面中央的提示文字 ---
function drawPromptText(txt, col) {
  push();
  textAlign(CENTER, CENTER);
  textSize(50);
  textFont("Arial Rounded MT Bold");
  fill(col);
  // 加上白色發光增加夢幻感
  drawingContext.shadowColor = color(255, 255, 255, 200);
  drawingContext.shadowBlur = 15;
  text(txt, width / 2, height / 2);
  pop();
}

// --- 輔助函數：產生模擬的 PK 結果 ---
function generatePKResult() {
  // 隨機決定這回合的輸贏 (接上 AI 後可替換成真實的判斷邏輯)
  lastRoundResult = random(["WIN", "LOSE", "TIE"]);
  if (lastRoundResult === "WIN") playerScore++;
  else if (lastRoundResult === "LOSE") computerScore++;
}

// 模擬 PK 邏輯 (接相機前用)
function mousePressed() {
  if (gameState === "WAITING") {
    playerHandPose = "none";
    detectionStartTime = millis();
    gameState = "COUNTDOWN";
  } else if (gameState === "COUNTDOWN") {
    // 模擬倒數結束，確認手勢
    gameState = "PK_RESULT";
  } else if (gameState === "GAMEOVER") {
    playerScore = 0;
    computerScore = 0;
    gameState = "WAITING";
  }
}