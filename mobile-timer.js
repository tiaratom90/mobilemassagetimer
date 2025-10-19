// State management
let selectedDuration = 0;
let elapsedSeconds = 0;
let timerInterval = null;
let isRunning = false;
let wakeLock = null;
let noSleepVideo = null;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    registerServiceWorker();
});

function initializeApp() {
    console.log('Initializing Mobile Massage Timer...');
    
    const selectionScreen = document.getElementById('selection-screen');
    const timerScreen = document.getElementById('timer-screen');
    const durationButtons = document.querySelectorAll('.duration-btn');
    const backButton = document.querySelector('.back-button');
    
    if (!selectionScreen || !timerScreen) {
        console.error('Required screen elements not found');
        return;
    }
    
    if (durationButtons.length === 0) {
        console.error('No duration buttons found');
        return;
    }
    
    durationButtons.forEach(button => {
        button.removeEventListener('click', onDurationClick);
        button.addEventListener('click', onDurationClick);
    });
    
    if (backButton) {
        backButton.removeEventListener('click', onBackClick);
        backButton.addEventListener('click', onBackClick);
    }
    
    timerScreen.removeEventListener('click', onTimerScreenClick);
    timerScreen.addEventListener('click', onTimerScreenClick);
    
    startClockUpdate();
    console.log('Mobile app initialized');
}

// Register Service Worker for PWA offline capability
function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(registration => {
                console.log('Service Worker registered successfully:', registration.scope);
            })
            .catch(error => {
                console.log('Service Worker registration failed:', error);
            });
    }
}

function onDurationClick(e) {
    e.preventDefault();
    const minutes = e.currentTarget.dataset.minutes;
    console.log(`Duration selected: ${minutes} minutes`);
    handleDurationSelect(parseInt(minutes));
}

function handleDurationSelect(minutes) {
    selectedDuration = minutes * 60;
    elapsedSeconds = 0;
    isRunning = false;

    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    const selectionScreen = document.getElementById('selection-screen');
    const timerScreen = document.getElementById('timer-screen');

    if (!selectionScreen || !timerScreen) {
        console.error('Screen elements missing');
        return;
    }

    selectionScreen.classList.add('hidden');
    timerScreen.classList.remove('hidden');

    updateTimerDisplay();
    resetProgressDots();

    requestWakeLock();
    enterFullscreen();
}

function enterFullscreen() {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
        elem.requestFullscreen();
    } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
        elem.msRequestFullscreen();
    }
}

function onBackClick(e) {
    e.stopPropagation();
    exitTimer();
}

function onTimerScreenClick(e) {
    const backButton = document.querySelector('.back-button');
    if (e.target === backButton) return;

    if (!isRunning) {
        startTimer();
    } else {
        pauseTimer();
    }
}

function startTimer() {
    console.log('Starting timer');
    isRunning = true;
    
    const pauseIndicator = document.querySelector('.pause-indicator');
    if (pauseIndicator) pauseIndicator.classList.remove('active');
    
    timerInterval = setInterval(() => {
        elapsedSeconds++;
        updateTimerDisplay();
        updateProgressDots();
    }, 1000);
    
    updateTimerDisplay();
    updateProgressDots();
}

function pauseTimer() {
    console.log('Pausing timer');
    isRunning = false;
    
    const pauseIndicator = document.querySelector('.pause-indicator');
    if (pauseIndicator) pauseIndicator.classList.add('active');
    
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function stopTimer() {
    console.log('Stopping timer');
    isRunning = false;
    
    const pauseIndicator = document.querySelector('.pause-indicator');
    if (pauseIndicator) pauseIndicator.classList.remove('active');
    
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    elapsedSeconds = 0;
}

function exitTimer() {
    console.log('Exiting timer');
    stopTimer();
    releaseWakeLock();
    
    const timerScreen = document.getElementById('timer-screen');
    const selectionScreen = document.getElementById('selection-screen');
    
    if (timerScreen) timerScreen.classList.add('hidden');
    if (selectionScreen) selectionScreen.classList.remove('hidden');
    
    if (document.exitFullscreen) {
        document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
    } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
    }
}

function updateTimerDisplay() {
    const elapsedTimeEl = document.getElementById('elapsed-time');
    if (elapsedTimeEl) {
        const elapsedMins = Math.floor(elapsedSeconds / 60);
        const elapsedSecs = elapsedSeconds % 60;
        elapsedTimeEl.textContent = `${String(elapsedMins).padStart(2, '0')}:${String(elapsedSecs).padStart(2, '0')}`;
    }
    
    const countdownTimeEl = document.getElementById('countdown-time');
    if (countdownTimeEl) {
        const remainingSeconds = selectedDuration - elapsedSeconds;
        const isOvertime = remainingSeconds < 0;
        
        const absRemaining = Math.abs(remainingSeconds);
        const countdownMins = Math.floor(absRemaining / 60);
        const countdownSecs = absRemaining % 60;
        const prefix = isOvertime ? '-' : '';
        countdownTimeEl.textContent = `${prefix}${String(countdownMins).padStart(2, '0')}:${String(countdownSecs).padStart(2, '0')}`;
        
        const timerElapsedContainer = document.querySelector('.timer-elapsed');
        const timerCountdownContainer = document.querySelector('.timer-countdown');
        
        if (isOvertime) {
            if (timerElapsedContainer) timerElapsedContainer.classList.add('overtime');
            if (timerCountdownContainer) timerCountdownContainer.classList.add('overtime');
        } else {
            if (timerElapsedContainer) timerElapsedContainer.classList.remove('overtime');
            if (timerCountdownContainer) timerCountdownContainer.classList.remove('overtime');
        }
    }
}

function updateProgressDots() {
    const dots = document.querySelectorAll('.dot');
    if (dots.length !== 4 || selectedDuration === 0) {
        return;
    }
    
    const quarterLength = selectedDuration / 4;
    const currentQuarter = Math.floor(elapsedSeconds / quarterLength);
    
    dots.forEach((dot, index) => {
        dot.classList.remove('solid', 'flashing');
        
        if (index < currentQuarter) {
            dot.classList.add('solid');
        } else if (index === currentQuarter && elapsedSeconds > 0) {
            dot.classList.add('flashing');
        }
    });
}

function resetProgressDots() {
    const dots = document.querySelectorAll('.dot');
    dots.forEach(dot => {
        dot.classList.remove('solid', 'flashing');
    });
}

function startClockUpdate() {
    setInterval(() => {
        const currentTimeEl = document.getElementById('current-time');
        const timerScreen = document.getElementById('timer-screen');
        
        if (currentTimeEl && timerScreen && !timerScreen.classList.contains('hidden')) {
            const now = new Date();
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            currentTimeEl.textContent = `${hours}:${minutes}`;
        }
    }, 1000);
}

async function requestWakeLock() {
    try {
        if ('wakeLock' in navigator) {
            wakeLock = await navigator.wakeLock.request('screen');
            const wakeIndicator = document.querySelector('.wake-indicator');
            if (wakeIndicator) wakeIndicator.classList.add('active');
            
            wakeLock.addEventListener('release', () => {
                console.log('Wake Lock released');
            });
        } else {
            enableNoSleep();
        }
    } catch (err) {
        console.error('Wake Lock error:', err);
        enableNoSleep();
    }
}

function releaseWakeLock() {
    if (wakeLock) {
        wakeLock.release();
        wakeLock = null;
        const wakeIndicator = document.querySelector('.wake-indicator');
        if (wakeIndicator) wakeIndicator.classList.remove('active');
    }
    disableNoSleep();
}

function enableNoSleep() {
    if (!noSleepVideo) {
        noSleepVideo = document.createElement('video');
        noSleepVideo.setAttribute('playsinline', '');
        noSleepVideo.setAttribute('muted', '');
        noSleepVideo.setAttribute('loop', '');
        noSleepVideo.style.display = 'none';
        noSleepVideo.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAu1tZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE1MiByMjg1NCBlOWE1OTAzIC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAxNyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTMgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDExMyBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MSBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiB0aHJlYWRzPTMgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0zIGJfcHlyYW1pZD0yIGJfYWRhcHQ9MSBiX2JpYXM9MCBkaXJlY3Q9MSB3ZWlnaHRiPTEgb3Blbl9nb3A9MCB3ZWlnaHRwPTIga2V5aW50PTI1MCBrZXlpbnRfbWluPTI1IHNjZW5lY3V0PTQwIGludHJhX3JlZnJlc2g9MCByY19sb29rYWhlYWQ9NDAgcmM9Y3JmIG1idHJlZT0xIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTE6MS4wMACAAAAA8WVkdFjovwAAACNFOQAGmADEHIADAAADAAQAAAMAEwwYJAAAAAUBAAgAAAOCAAAAGUGaAQAm//7WgQAEEfZy6XxwWzp/ZAAAAwAKBsV8lQABACJBmiQAJf/+1oEA29VN8l//1IAAIUyKQPJRqwQAAAMAGwxBAAAAlEGaJQAjf/7WgQB0wk7KcAAABCQAAAwB54Qhzy/+mHCgAAADAR1gAAAAhkGahgAu//7WgQCSiJFgAAADCIAAAMCe2hEMHsEAAAMDAJSgAAAAhEGapwAq//7WgQCSiJFgAAADCIAAAMCe2hEMHsEAAAMDAJSgAAAAhEGaxwAo//7WgQCSiJFgAAADCIAAAMCe2hEMHsEAAAMDAJSgAAAAhEGa6AAm//7WgQCSiJFgAAADCIAAAMCe2hEMHsEAAAMDAJSgAAAAeUGeyQAnf/7WgQCSiJFgAAADCIAAAMCe2hEMHsEAAAMDAJSgAAAAZ0Ge6gAPf/7WgQCSiJFgAAADCAAAAMAAAwAAAwAAAwAAAwCUoAAAAF5Bnw0AMv/+1oEAkwJFEAAADDgAAAYBEAAAMIwPQF8SAAAAlgGfLmoAPf/+1pEAkwiRYAABQAAACkAAAKQCUoAAAAE0';
        document.body.appendChild(noSleepVideo);
    }
    noSleepVideo.play();
    const wakeIndicator = document.querySelector('.wake-indicator');
    if (wakeIndicator) wakeIndicator.classList.add('active');
}

function disableNoSleep() {
    if (noSleepVideo) {
        noSleepVideo.pause();
    }
}

document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && isRunning) {
        await requestWakeLock();
    }
});