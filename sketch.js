// ==========================================
// 1. 遊戲分數與狀態變數 (粉嫩少女風)
// ==========================================
let capture;
let playerScore = 0;
let computerScore = 0;
let winThreshold = 3;

let gameState = "WAITING"; // WAITING, COUNTDOWN, PK_RESULT, GAMEOVER
let playerChoice = "";
let computerChoice = "";
let roundResult = ""; // WIN, LOSE, TIE
let resultTimer = 0;

function setup() {
  // 建立全螢幕畫布
  createCanvas(windowWidth, windowHeight);
  
  // 初始化相機
  capture = createCapture(VIDEO);
  capture.size(640, 480); // 固定相機捕捉比例，等一下置中放大
  capture.hide(); // 隱藏原本網頁底下的醜醜視訊框
}

function draw() {
  background(255, 240, 245); // 浪漫輕粉色背景

  // ==========================================
  // 2. 鏡頭置中 + 鏡像翻轉 (解決相反問題)
  // ==========================================
  push();
  // 將坐標系移動到畫面正中間
  translate(width / 2, height / 2);
  // 關鍵：將 X 軸乘以 -1，達成水平翻轉（像照鏡子一樣自然）
  scale(-1, 1); 
  
  // 計算全螢幕等比例放大的寬高
  let videoScale = max(width / capture.width, height / capture.height);
  let vW = capture.width * videoScale;
  let vH = capture.height * videoScale;
  
  // 加一層粉紫色夢幻濾鏡 (R, G, B)
  tint(255, 200, 240); 
  
  // 繪製相機畫面 (因為前面 translate 了，這裡要在中心點 0,0 繪製)
  imageMode(CENTER);
  image(capture, 0, 0, vW, vH);
  pop();

  // ==========================================
  // 3. 遊戲 UI 與機制繪製
  // ==========================================
  // 畫一層淡淡的漸層半透明遮罩，讓文字更清楚
  drawDreamyMask();
  
  // 畫愛心計分板
  drawHeartScoreboard();

  // 根據不同狀態跑機制
  switch (gameState) {
    case "WAITING":
      drawPromptText("✨ 點擊畫面 模擬出拳 ✨\n(等接上 AI 後就會自動辨識喔！)", color(255, 80, 150), 32);
      break;
      
    case "COUNTDOWN":
      // 模擬 3 秒倒數效果
      let elapsedTime = (millis() - resultTimer) / 1000;
      let countdown = 3 - floor(elapsedTime);
      
      if (countdown > 0) {
        drawPromptText(`維持住手勢！ ${countdown} 💖`, color(255, 50, 120), 50);
      } else {
        // 倒數完畢，自動執行 PK
        executePK();
      }
      break;
      
    case "PK_RESULT":
      drawPKResultUI();
      
      // 顯示 3 秒後看要下一局還是結束
      if (millis() - resultTimer > 3000) {
        if (playerScore >= winThreshold || computerScore >= winThreshold) {
          gameState = "GAMEOVER";
        } else {
          gameState = "WAITING";
        }
      }
      break;
      
    case "GAMEOVER":
      drawGameOverScreen();
      break;
  }
}

// ==========================================
// 4. 遊戲核心 PK 機制 (點擊滑鼠模擬)
// ==========================================
function mousePressed() {
  // 如果在等待出拳，點一下滑鼠開始 3 秒倒數
  if (gameState === "WAITING") {
    // 隨機模擬玩家出了什麼（接上 AI 後會變成你手比的）
    let choices = ["石頭", "剪刀", "布"];
    playerChoice = random(choices);
    
    resultTimer = millis(); // 記錄倒數開始時間
    gameState = "COUNTDOWN";
  } 
  // 如果遊戲結束了，點一下畫面重新開始
  else if (gameState === "GAMEOVER") {
    playerScore = 0;
    computerScore = 0;
    gameState = "WAITING";
  }
}

// 實際勝負計算
function executePK() {
  let choices = ["石頭", "剪刀", "布"];
  computerChoice = random(choices); // 系統隨機出拳
  
  if (playerChoice === computerChoice) {
    roundResult = "TIE";
  } else if (
    (playerChoice === "剪刀" && computerChoice === "布") ||
    (playerChoice === "石頭" && computerChoice === "剪刀") ||
    (playerChoice === "布" && computerChoice === "石頭")
  ) {
    roundResult = "WIN";
    playerScore++;
  } else {
    roundResult = "LOSE";
    computerScore++;
  }
  
  resultTimer = millis(); // 重新計時，用來讓結果顯示 3 秒
  gameState = "PK_RESULT";
}

// ==========================================
// 5. 粉嫩少女風 視覺美化 Functions
// ==========================================

// 半透明粉紫遮罩
function drawDreamyMask() {
  push();
  fill(255, 230, 245, 80); // 淡淡的粉紅薄紗感
  noStroke();
  rect(0, 0, width, height);
  pop();
}

// 愛心計分板
function drawHeartScoreboard() {
  push();
  textAlign(CENTER, CENTER);
  rectMode(CENTER);
  
  // 左邊：Player
  fill(255, 80, 150);
  textSize(22);
  text("Player ✨", width * 0.25, 60);
  for (let i = 0; i < 3; i++) {
    if (i < playerScore) fill(255, 50, 120); // 贏了是小桃紅心
    else fill(200, 200, 210); // 沒得分是小灰心
    drawHeartShape(width * 0.21 + (i * 40), 100, 20);
  }

  // 右邊：System
  fill(160, 120, 255); // 系統用粉紫色
  text("System 👾", width * 0.75, 60);
  for (let i = 0; i < 3; i++) {
    if (i < computerScore) fill(140, 80, 255);
    else fill(200, 200, 210);
    drawHeartShape(width * 0.71 + (i * 40), 100, 20);
  }
  pop();
}

// 畫愛心的數學公式
function drawHeartShape(x, y, size) {
  push();
  translate(x, y - size/2);
  beginShape();
  vertex(0, 0);
  bezierVertex(-size/2, -size/2, -size, size/3, 0, size);
  bezierVertex(size, size/3, size/2, -size/2, 0, 0);
  endShape(CLOSE);
  pop();
}

// 中央提示文字
function drawPromptText(txt, col, sz) {
  push();
  textAlign(CENTER, CENTER);
  fill(col);
  textSize(sz);
  styleTextGlow(col); // 加上甜甜的文字發光
  text(txt, width / 2, height / 2);
  pop();
}

// PK 結果彈出動態字
function drawPKResultUI() {
  push();
  textAlign(CENTER, CENTER);
  
  let timePassed = millis() - resultTimer;
  let bounce = map(sin(timePassed * 0.005), -1, 1, 55, 65); // 讓字體有軟綿綿的微幅跳動感
  
  if (roundResult === "WIN") {
    fill(255, 50, 120);
    textSize(bounce + 10);
    styleTextGlow(color(255, 150, 200));
    text("⭐ ROUND WIN! ⭐", width / 2, height / 2 - 50);
  } else if (roundResult === "LOSE") {
    fill(120, 120, 200);
    textSize(bounce);
    text("加 油 唷 💖", width / 2, height / 2 - 50);
  } else {
    fill(255, 150, 0);
    textSize(bounce);
    text("平 手 ☁️", width / 2, height / 2 - 50);
  }
  
  // 顯示雙方出了什麼
  drawingContext.shadowBlur = 0;
  fill(100, 80, 120);
  textSize(24);
  text(`你出了 [ ${playerChoice} ]  🎀  系統出了 [ ${computerChoice} ]`, width / 2, height / 2 + 40);
  pop();
}

// 最終結束畫面
function drawGameOverScreen() {
  push();
  fill(255, 245, 250, 230); // 鋪一層不透明白底
  rect(0, 0, width, height);
  
  textAlign(CENTER, CENTER);
  styleTextGlow(color(255, 100, 180));
  
  if (playerScore >= 3) {
    fill(255, 50, 120);
    textSize(50);
    text("👑 恭喜獲勝！你是大贏家 👑", width / 2, height / 2 - 30);
  } else {
    fill(140, 120, 180);
    textSize(50);
    text("好可惜！再挑戰一次吧 🐾", width / 2, height / 2 - 30);
  }
  
  drawingContext.shadowBlur = 0;
  fill(120);
  textSize(20);
  text("點擊畫面任意地方重新開始", width / 2, height / 2 + 60);
  pop();
}

// 少女風文字發光特效
function styleTextGlow(col) {
  drawingContext.shadowColor = col;
  drawingContext.shadowBlur = 15;
}

// 當瀏覽器視窗縮放時，自動調整畫布
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}