// motion.js
// MediaPipe Gesture Recognizer를 사용한 손동작 인식 기능입니다.
// 물건 찾기 단계의 .item-card 위에 검지 손가락 커서를 1초 유지하면 자동 선택됩니다.
// 주먹(Closed_Fist) 제스처를 인식하면 대기 시간 없이 선택할 수도 있습니다.

import {
  GestureRecognizer,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22";

let recognizer = null;
let stream = null;
let isRunning = false;
let lastVideoTime = -1;

let hoverTarget = null;
let hoverStartAt = 0;
let lastSelectAt = 0;

const DWELL_TIME_MS = 1000;
const SELECT_COOLDOWN_MS = 1400;

const panel = document.getElementById("motion-panel");
const toggleBtn = document.getElementById("motion-toggle-btn");
const video = document.getElementById("motion-video");
const canvas = document.getElementById("motion-canvas");
const cursor = document.getElementById("motion-cursor");
const statusText = document.getElementById("motion-status");
const gestureText = document.getElementById("motion-gesture");
const cameraState = document.getElementById("motion-camera-state");
const handState = document.getElementById("motion-hand-state");
const ctx = canvas.getContext("2d");

function setState(element, className, text) {
  if (!element) return;

  element.classList.remove("waiting", "running", "detected");
  element.classList.add(className);
  const label = element.querySelector("span:last-child");
  if (label) label.textContent = text;
}

function setCameraState(className, text) {
  setState(cameraState, className, text);
}

function setHandState(className, text) {
  setState(handState, className, text);
}

if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  statusText.textContent = "이 브라우저에서는 카메라 기능을 사용할 수 없습니다.";
  setCameraState("waiting", "카메라 불가");
  toggleBtn.disabled = true;
}

toggleBtn.addEventListener("click", async () => {
  if (isRunning) {
    stopMotion();
    return;
  }

  await startMotion();
});

async function createRecognizer() {
  statusText.textContent = "손동작 인식 모델을 불러오는 중입니다.";
  setCameraState("running", "모델 로딩");

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm"
  );

  recognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 1
  });

  statusText.textContent = "모델 준비 완료. 카메라 권한을 허용해 주세요.";
  setCameraState("running", "권한 대기");
}

async function startMotion() {
  try {
    if (!recognizer) {
      await createRecognizer();
    }

    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: "user"
      },
      audio: false
    });

    video.srcObject = stream;
    await video.play();

    isRunning = true;
    panel.classList.add("is-running");
    toggleBtn.textContent = "끄기";
    toggleBtn.classList.add("is-running");
    cursor.style.display = "block";
    statusText.textContent = "카메라가 켜졌습니다. 손을 카메라에 보여주세요.";
    setCameraState("running", "카메라 켜짐");
    setHandState("waiting", "손 인식 대기");

    requestAnimationFrame(predictFrame);
  } catch (error) {
    console.error(error);
    statusText.textContent = "카메라를 시작할 수 없습니다. 브라우저의 카메라 권한을 허용했는지 확인하세요.";
    setCameraState("waiting", "카메라 실패");
    stopMotion();
  }
}

function stopMotion() {
  isRunning = false;
  panel.classList.remove("is-running");
  toggleBtn.textContent = "켜기";
  toggleBtn.classList.remove("is-running");
  cursor.style.display = "none";
  gestureText.textContent = "Gesture: -";
  statusText.textContent = "카메라가 중지되었습니다.";
  setCameraState("waiting", "카메라 대기");
  setHandState("waiting", "손 인식 대기");

  clearTargeting();

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  if (canvas.width && canvas.height) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

function predictFrame() {
  if (!isRunning || !recognizer) return;

  if (video.videoWidth > 0 && video.videoHeight > 0) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;

      const results = recognizer.recognizeForVideo(video, performance.now());
      drawAndHandleResults(results);
    }
  }

  requestAnimationFrame(predictFrame);
}

function drawAndHandleResults(results) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!results.landmarks || results.landmarks.length === 0) {
    clearTargeting();
    statusText.textContent = "카메라는 켜졌지만 손은 아직 인식되지 않았습니다. 손 전체가 보이게 해주세요.";
    setCameraState("running", "카메라 켜짐");
    setHandState("waiting", "손 인식 대기");
    gestureText.textContent = "Gesture: -";
    return;
  }

  const landmarks = results.landmarks[0];
  const gestureName = getGestureName(results);

  setCameraState("running", "카메라 켜짐");
  setHandState("detected", "손 인식됨");

  drawLandmarks(landmarks);
  moveCursorAndSelect(landmarks, gestureName);

  gestureText.textContent = `Gesture: ${gestureName || "Hand detected"}`;
}

function drawLandmarks(landmarks) {
  ctx.save();
  ctx.fillStyle = "#ff385c";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;

  landmarks.forEach(point => {
    const x = point.x * canvas.width;
    const y = point.y * canvas.height;

    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.restore();
}

function moveCursorAndSelect(landmarks, gestureName) {
  const indexTip = landmarks[8];

  const screenX = window.innerWidth - indexTip.x * window.innerWidth;
  const screenY = indexTip.y * window.innerHeight;

  cursor.style.left = `${screenX}px`;
  cursor.style.top = `${screenY}px`;

  const element = document.elementFromPoint(screenX, screenY);
  const itemCard = element ? element.closest(".item-card") : null;

  if (!itemCard || itemCard.disabled) {
    clearTargeting();
    return;
  }

  handleCardTarget(itemCard, gestureName);
}

function handleCardTarget(itemCard, gestureName) {
  const now = Date.now();
  const isClosedFist = gestureName === "Closed_Fist";

  if (hoverTarget !== itemCard) {
    clearTargeting();
    hoverTarget = itemCard;
    hoverStartAt = now;
    itemCard.classList.add("motion-targeting");
    cursor.classList.remove("is-dwelling");
    statusText.textContent = "물건 위에 손가락을 유지하세요. 1초 후 자동 선택됩니다.";
    return;
  }

  const hoverDuration = now - hoverStartAt;
  const canSelect = now - lastSelectAt > SELECT_COOLDOWN_MS;

  if (hoverDuration > 450) {
    cursor.classList.add("is-dwelling");
    statusText.textContent = "선택 준비 중입니다. 조금만 더 유지하세요.";
  }

  if (canSelect && (hoverDuration >= DWELL_TIME_MS || isClosedFist)) {
    itemCard.click();
    lastSelectAt = now;

    const label = itemCard.textContent.trim().replace(/\s+/g, " ");
    statusText.textContent = `${label} 선택 입력이 완료되었습니다.`;

    clearTargeting();
  }
}

function clearTargeting() {
  if (hoverTarget) {
    hoverTarget.classList.remove("motion-targeting");
  }

  hoverTarget = null;
  hoverStartAt = 0;
  cursor.classList.remove("is-dwelling");
}

function getGestureName(results) {
  if (!results.gestures || results.gestures.length === 0) {
    return "";
  }

  const gestureGroup = results.gestures[0];

  if (!gestureGroup || gestureGroup.length === 0) {
    return "";
  }

  return gestureGroup[0].categoryName || "";
}

window.addEventListener("beforeunload", stopMotion);
