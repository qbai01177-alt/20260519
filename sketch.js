// ==========================================
// 1. 遊戲核心變數與 AI 模型設定
// ==========================================
let capture;
let handpose;
let predictions = []; // 儲存 AI 偵測到的手部所有關鍵點

let playerScore = 0;
let computerScore = 0;
let winThreshold = 3;

let gameState = "LOADING"; // LOADING, WAITING, COUNTDOWN, PK_RESULT, GAMEOVER
let playerChoice = "";
let computerChoice = "";
let roundResult = "";
let resultTimer = 0;

// 倒數計時與穩定機制變數
let currentDetectedPose = "none"; // 當前這幀辨識到的手勢
let lastDetectedPose = "none";    // 上一幀辨識到的手勢
let detectionStartTime = 0;       // 開始比出該手勢的時間點

function setup() {
  createCanvas(windowWidth, windowHeight);
  
  // 建立相機捕捉
  capture = createCapture(VIDEO);
  capture.size(640, 480);
  capture.hide();
  
  // 初始化 ml5.js Handpose 模型 (加入讀取成功的 callback)
  handpose = ml5.handpose(capture, modelReady);
  
  // 讓 AI 持續監聽偵測結果
  handpose.on("predict", results => {
    predictions = results;
  });
}

function modelReady() {
  console.log("🌸 少女風 AI 手勢模型載入成功！");
  gameState = "WAITING"; // 模型載入完畢，進入等待手勢狀態
}

function draw() {
  background(255, 240, 245); // 浪漫輕粉色背景

  // ==========================================
  // 2. 鏡頭置中 + 鏡像翻轉 (像照鏡子一樣自然)
  // ==========================================
  push();
  translate(width / 2, height / 2);
  scale(-1, 1); // 水平翻轉
  
  let videoScale = max(width / 640, height / 480);
  let vW = 640 * videoScale;
  let vH = 480 * videoScale;
  
  tint(255, 210, 240); // 夢幻粉紫相機濾鏡
  imageMode(CENTER);
  image(capture, 0, 0, vW, vH);
  pop();

  // ==========================================
  // 4. 遊戲核心邏輯控制與 UI 繪製
  // ==========================================
  drawDreamyMask();      // 淡淡的粉紅遮罩讓文字清晰
  
  // ==========================================
  // 3. 在相機畫面上繪製【綠色骨架】(移至遮罩上方才不會被蓋住)
  // ==========================================
  push();
  translate(width / 2, height / 2);
  scale(-1, 1);
  drawGreenSkeleton(vW, vH);
  pop();

  drawHeartScoreboard(); // 愛心計分板

  // 執行手勢辨識數學邏輯
  analyzeHandPose();

  switch (gameState) {
    case "LOADING":
      drawPromptText("🎀 載入 AI 手勢辨識中... 🎀", color(255, 80, 150), 36);
      break;
      
    case "WAITING":
      drawPromptText("✨ 請比出：石頭、剪刀 或 布 ✨", color(255, 80, 150), 32);
      break;
      
    case "COUNTDOWN":
      // 比出動作才開始辨識，計算過了幾秒
      let elapsedTime = (millis() - detectionStartTime) / 1000;
      let countdown = 3 - floor(elapsedTime);
      
      if (countdown > 0) {
        drawPromptText(`偵測到 [${currentDetectedPose}]！\n請維持住 💖 ${countdown} 💖`, color(255, 50, 120), 45);
      } else {
        // 成功維持 3 秒，鎖定出拳，執行 PK
        playerChoice = currentDetectedPose;
        executePK();
      }
      break;
      
    case "PK_RESULT":
      drawPKResultUI();
      
      // 結果顯示 3 秒後自動重置或結束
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
// 5. 綠色骨架繪製邏輯
// ==========================================
function drawGreenSkeleton(vW, vH) {
  if (predictions.length > 0) {
    let hand = predictions[0];
    let landmarks = hand.landmarks;

    push();
    // 設定綠色霓虹科技感線條
    stroke(0, 255, 128);
    strokeWeight(4);
    noFill();
    
    // 加上發光效果，讓骨架有科技霓虹感
    drawingContext.shadowColor = color(0, 255, 128);
    drawingContext.shadowBlur = 15;

    // 依序連接五根手指的關節點
    let fingers = [
      [0, 1, 2, 3, 4],       // 大拇指
      [0, 5, 6, 7, 8],       // 食指
      [0, 9, 10, 11, 12],    // 中指
      [0, 13, 14, 15, 16],   // 無名指
      [0, 17, 18, 19, 20]    // 小拇指
    ];

    for (let finger of fingers) {
      beginShape();
      for (let idx of finger) {
        // 配合 scale(-1, 1) 與 translate，重新轉換綠色骨架座標
        let mapX = map(landmarks[idx][0], 0, 640, -vW/2, vW/2);
        let mapY = map(landmarks[idx][1], 0, 480, -vH/2, vH/2);
        vertex(mapX, mapY);
      }
      endShape();
    }

    // 畫出每個發光的綠色關鍵點圓圈
    fill(200, 255, 220);
    stroke(0, 255, 128);
    strokeWeight(2);
    for (let i = 0; i < landmarks.length; i++) {
      let mapX = map(landmarks[i][0], 0, 640, -vW/2, vW/2);
      let mapY = map(landmarks[i][1], 0, 480, -vH/2, vH/2);
      ellipse(mapX, mapY, 10, 10);
    }
    pop();
  }
}

// ==========================================
// 6. 核心 AI 手勢辨識演算法（石頭、剪刀、布）
// ==========================================
function analyzeHandPose() {
  if (gameState === "LOADING" || gameState === "PK_RESULT" || gameState === "GAMEOVER") return;

  if (predictions.length > 0) {
    let hand = predictions[0];
    let landmarks = hand.landmarks;

    // 依據手指末端關節相對於手掌內側關節的 Y 軸高度，判斷手指是否有伸直 (高度越小代表在越上方，即伸直)
    let indexStraight = landmarks[8][1] < landmarks[6][1];
    let middleStraight = landmarks[12][1] < landmarks[10][1];
    let ringStraight = landmarks[16][1] < landmarks[14][1];
    let pinkyStraight = landmarks[20][1] < landmarks[18][1];

    // 石頭剪刀布演算法
    if (indexStraight && middleStraight && !ringStraight && !pinkyStraight) {
      currentDetectedPose = "剪刀";
    } else if (indexStraight && middleStraight && ringStraight && pinkyStraight) {
      currentDetectedPose = "布";
    } else if (!indexStraight && !middleStraight && !ringStraight && !pinkyStraight) {
      currentDetectedPose = "石頭";
    } else {
      currentDetectedPose = "none";
    }

    // --- 關鍵核心：比出動作才開始倒數三秒的邏輯 ---
    if (currentDetectedPose !== "none") {
      if (gameState === "WAITING") {
        // 剛從沒比手勢變成「有比手勢」，啟動 3 秒倒數計時器
        gameState = "COUNTDOWN";
        lastDetectedPose = currentDetectedPose;
        detectionStartTime = millis();
      } else if (gameState === "COUNTDOWN" && currentDetectedPose !== lastDetectedPose) {
        // 如果倒數中途換了別的手勢，計時器重算！
        lastDetectedPose = currentDetectedPose;
        detectionStartTime = millis();
      }
    } else {
      // 手放開了或沒比好，退回等待狀態
      if (gameState === "COUNTDOWN") {
        gameState = "WAITING";
      }
    }
  } else {
    // 畫面上完全沒有手，如果本來在倒數就退回等待
    if (gameState === "COUNTDOWN") {
      gameState = "WAITING";
    }
    currentDetectedPose = "none";
  }
}

// ==========================================
// 7. PK 判斷與其餘少女風 UI 函數
// ==========================================
function executePK() {
  let choices = ["石頭", "剪刀", "布"];
  computerChoice = random(choices);
  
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
  
  resultTimer = millis(); 
  gameState = "PK_RESULT";
}

function drawDreamyMask() {
  push();
  fill(255, 230, 245, 80);
  noStroke();
  rect(0, 0, width, height);
  pop();
}

function drawHeartScoreboard() {
  push();
  textAlign(CENTER, CENTER);
  
  // Left: Player
  fill(255, 80, 150);
  textSize(22);
  text("Player ✨", width * 0.25, 60);
  for (let i = 0; i < 3; i++) {
    if (i < playerScore) fill(255, 50, 120);
    else fill(200, 200, 210);
    drawHeartShape(width * 0.21 + (i * 40), 100, 20);
  }

  // Right: System
  fill(160, 120, 255);
  text("System 👾", width * 0.75, 60);
  for (let i = 0; i < 3; i++) {
    if (i < computerScore) fill(140, 80, 255);
    else fill(200, 200, 210);
    drawHeartShape(width * 0.71 + (i * 40), 100, 20);
  }
  pop();
}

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

function drawPromptText(txt, col, sz) {
  push();
  textAlign(CENTER, CENTER);
  fill(col);
  textSize(sz);
  drawingContext.shadowColor = col;
  drawingContext.shadowBlur = 15;
  text(txt, width / 2, height / 2);
  pop();
}

function drawPKResultUI() {
  push();
  textAlign(CENTER, CENTER);
  let bounce = map(sin(millis() * 0.005), -1, 1, 55, 65);
  
  if (roundResult === "WIN") {
    fill(255, 50, 120);
    textSize(bounce + 10);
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
  
  fill(100, 80, 120);
  textSize(24);
  text(`你出了 [ ${playerChoice} ]  🎀  系統出了 [ ${computerChoice} ]`, width / 2, height / 2 + 40);
  pop();
}

function drawGameOverScreen() {
  push();
  fill(255, 245, 250, 240);
  rect(0, 0, width, height);
  textAlign(CENTER, CENTER);
  
  if (playerScore >= 3) {
    fill(255, 50, 120);
    textSize(50);
    text("👑 恭喜獲勝！你是大贏家 👑", width / 2, height / 2 - 30);
  } else {
    fill(140, 120, 180);
    textSize(50);
    text("好可惜！再挑戰一次吧 🐾", width / 2, height / 2 - 30);
  }
  
  fill(120);
  textSize(20);
  text("點擊畫面任意地方重新開始遊戲", width / 2, height / 2 + 60);
  pop();
}

// 結束重啟
function mousePressed() {
  if (gameState === "GAMEOVER") {
    playerScore = 0;
    computerScore = 0;
    gameState = "WAITING";
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}