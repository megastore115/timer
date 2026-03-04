// --- Global Utilities & Audio ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playBeep() {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.5);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.05);
    gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.5);
}

let beepInterval = null;

function startBeeping() {
    playBeep();
    beepInterval = setInterval(playBeep, 1000);
}

function stopBeeping() {
    if (beepInterval) {
        clearInterval(beepInterval);
        beepInterval = null;
    }
}

function formatTime(ms, includeMs = false) {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10);
    
    let timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    if (includeMs) {
        return { main: timeString, ms: `.${milliseconds.toString().padStart(2, '0')}` };
    }
    return timeString;
}

// --- Tab Switching Logic ---
const tabs = document.querySelectorAll('.tab-btn');
const views = document.querySelectorAll('.view');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        views.forEach(v => v.classList.remove('active'));
        
        tab.classList.add('active');
        document.getElementById(tab.dataset.target).classList.add('active');
    });
});

// --- Modal Alert Logic ---
const alertModal = document.getElementById('alert-modal');
const alertTitle = document.getElementById('alert-title');
const alertMessage = document.getElementById('alert-message');
const alertDismiss = document.getElementById('alert-dismiss');

function showAlert(title, message) {
    alertTitle.textContent = title;
    alertMessage.textContent = message;
    alertModal.classList.remove('hidden');
    startBeeping();
}

alertDismiss.addEventListener('click', () => {
    alertModal.classList.add('hidden');
    stopBeeping();
});

// --- Timer Logic ---
const timerDisplay = document.getElementById('timer-display');
const timerInputs = document.getElementById('timer-inputs');
const inputH = document.getElementById('timer-h');
const inputM = document.getElementById('timer-m');
const inputS = document.getElementById('timer-s');

const timerStartBtn = document.getElementById('timer-start');
const timerPauseBtn = document.getElementById('timer-pause');
const timerResetBtn = document.getElementById('timer-reset');

let timerInterval;
let timerRemainingMs = 0;
let isTimerRunning = false;

function updateTimerDisplay() {
    timerDisplay.textContent = formatTime(timerRemainingMs);
}

function getTimerInput() {
    const h = parseInt(inputH.value) || 0;
    const m = parseInt(inputM.value) || 0;
    const s = parseInt(inputS.value) || 0;
    return (h * 3600 + m * 60 + s) * 1000;
}

function startTimer() {
    if (!isTimerRunning) {
        if (timerRemainingMs === 0) {
            timerRemainingMs = getTimerInput();
        }
        
        if (timerRemainingMs > 0) {
            isTimerRunning = true;
            timerInputs.classList.add('hidden');
            timerDisplay.style.display = 'flex';
            
            timerStartBtn.classList.add('hidden');
            timerPauseBtn.classList.remove('hidden');
            
            const expectedEnd = Date.now() + timerRemainingMs;
            
            timerInterval = setInterval(() => {
                timerRemainingMs = expectedEnd - Date.now();
                if (timerRemainingMs <= 0) {
                    timerRemainingMs = 0;
                    pauseTimer();
                    updateTimerDisplay();
                    showAlert("Time's Up!", "Your timer has finished counting down.");
                    resetTimerUI();
                } else {
                    updateTimerDisplay();
                }
            }, 50); // High update rate for smoother UX
        }
    }
}

function pauseTimer() {
    isTimerRunning = false;
    clearInterval(timerInterval);
    timerPauseBtn.classList.add('hidden');
    timerStartBtn.classList.remove('hidden');
}

function resetTimerUI() {
    timerInputs.classList.remove('hidden');
    timerDisplay.style.display = 'none';
    timerRemainingMs = 0;
    timerStartBtn.classList.remove('hidden');
    timerPauseBtn.classList.add('hidden');
    updateTimerDisplay();
}

function resetTimer() {
    pauseTimer();
    inputH.value = '';
    inputM.value = '';
    inputS.value = '';
    resetTimerUI();
}

timerStartBtn.addEventListener('click', () => {
    // ensure audio ctx is unlocked
    if(audioCtx.state === 'suspended') audioCtx.resume();
    startTimer();
});
timerPauseBtn.addEventListener('click', pauseTimer);
timerResetBtn.addEventListener('click', resetTimer);

// Initial state
timerDisplay.style.display = 'none';

// --- Stopwatch Logic ---
const stopwatchDisplay = document.getElementById('stopwatch-display');
const stopwatchMs = document.getElementById('stopwatch-ms');
const stopwatchStartBtn = document.getElementById('stopwatch-start');
const stopwatchStopBtn = document.getElementById('stopwatch-stop');
const stopwatchLapBtn = document.getElementById('stopwatch-lap');
const stopwatchResetBtn = document.getElementById('stopwatch-reset');
const lapsList = document.getElementById('laps-list');

let swInterval;
let swStartTime = 0;
let swElapsedTime = 0;
let swRunning = false;
let lapNumber = 1;

function updateStopwatchDisplay() {
    const timeObj = formatTime(swElapsedTime, true);
    stopwatchDisplay.childNodes[0].nodeValue = timeObj.main;
    stopwatchMs.textContent = timeObj.ms;
}

function startStopwatch() {
    if (!swRunning) {
        swStartTime = Date.now() - swElapsedTime;
        swInterval = setInterval(() => {
            swElapsedTime = Date.now() - swStartTime;
            updateStopwatchDisplay();
        }, 30);
        swRunning = true;
        
        stopwatchStartBtn.classList.add('hidden');
        stopwatchStopBtn.classList.remove('hidden');
        stopwatchLapBtn.disabled = false;
    }
}

function stopStopwatch() {
    if (swRunning) {
        clearInterval(swInterval);
        swRunning = false;
        
        stopwatchStopBtn.classList.add('hidden');
        stopwatchStartBtn.classList.remove('hidden');
        stopwatchLapBtn.disabled = true;
    }
}

function resetStopwatch() {
    stopStopwatch();
    swElapsedTime = 0;
    updateStopwatchDisplay();
    lapsList.innerHTML = '';
    lapNumber = 1;
}

function addLap() {
    if (swRunning) {
        const li = document.createElement('li');
        const timeObj = formatTime(swElapsedTime, true);
        li.innerHTML = `<span>Lap ${lapNumber}</span> <span>${timeObj.main}${timeObj.ms}</span>`;
        lapsList.prepend(li); // Add to top
        lapNumber++;
    }
}

stopwatchStartBtn.addEventListener('click', startStopwatch);
stopwatchStopBtn.addEventListener('click', stopStopwatch);
stopwatchResetBtn.addEventListener('click', resetStopwatch);
stopwatchLapBtn.addEventListener('click', addLap);

// --- Alarm Logic ---
const currentTimeDisplay = document.getElementById('current-time-display');
const alarmTimeInput = document.getElementById('alarm-time-input');
const addAlarmBtn = document.getElementById('add-alarm-btn');
const alarmsList = document.getElementById('alarms-list');

let alarms = [];
let clockInterval = null;

function formatAMPM(date) {
    let hours = date.getHours();
    let minutes = date.getMinutes();
    let seconds = date.getSeconds();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    minutes = minutes < 10 ? '0' + minutes : minutes;
    seconds = seconds < 10 ? '0' + seconds : seconds;
    return `${hours}:${minutes}:${seconds} ${ampm}`;
}

function updateCurrentTime() {
    const now = new Date();
    currentTimeDisplay.textContent = formatAMPM(now);
    checkAlarms(now);
}

function addAlarm() {
    const timeValue = alarmTimeInput.value;
    if (!timeValue) return;

    // unlock audio stringent policies requires user interaction
    if(audioCtx.state === 'suspended') audioCtx.resume();

    // Store as HH:MM format for easy comparison
    const alarmId = Date.now().toString();
    alarms.push({ id: alarmId, time: timeValue, active: true });
    
    renderAlarms();
    alarmTimeInput.value = '';
}

function deleteAlarm(id) {
    alarms = alarms.filter(a => a.id !== id);
    renderAlarms();
}

function renderAlarms() {
    alarmsList.innerHTML = '';
    alarms.forEach(alarm => {
        // Parse time back to 12h for display
        const [h, m] = alarm.time.split(':');
        const displayDate = new Date();
        displayDate.setHours(parseInt(h), parseInt(m), 0);
        const displayTime = displayDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        const li = document.createElement('li');
        li.className = `alarm-item ${alarm.active ? 'active-alarm' : ''}`;
        li.innerHTML = `
            <span class="alarm-time">${displayTime}</span>
            <button class="delete-alarm" onclick="deleteAlarm('${alarm.id}')"><i class="fa-solid fa-trash"></i></button>
        `;
        alarmsList.appendChild(li);
    });
}

function checkAlarms(now) {
    if (alarms.length === 0) return;
    
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    const s = now.getSeconds();
    const currentTimeStr = `${h}:${m}`;
    
    alarms.forEach(alarm => {
        if (alarm.active && alarm.time === currentTimeStr && s === 0) {
            // Trigger alarm! Only once when seconds hit 0
            showAlert("Alarm!", `It's time! (${alarm.time})`);
            alarm.active = false; 
            renderAlarms(); // update UI to remove active-alarm styling
        }
    });
}

addAlarmBtn.addEventListener('click', addAlarm);

// Start the clock
clockInterval = setInterval(updateCurrentTime, 1000);
updateCurrentTime();
