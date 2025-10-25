const morseCodeMap = {
    // Letters
    'A':'.-','B':'-...','C':'-.-.','D':'-..','E':'.','F':'..-.','G':'--.',
    'H':'....','I':'..','J':'.---','K':'-.-','L':'.-..','M':'--','N':'-.',
    'O':'---','P':'.--.','Q':'--.-','R':'.-.','S':'...','T':'-','U':'..-',
    'V':'...-','W':'.--','X':'-..-','Y':'-.--','Z':'--..',
    
    // Numbers
    '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....',
    '6':'-....','7':'--...','8':'---..','9':'----.',
    
    // Space
    ' ':'/',
    
    // Special characters
    '.':'.-.-.-',
    ',':'--..--',
    '?':'..--..',
    ';':'-.-.-.',
    ':':'---...',
    '-':'-....-',
    '/':'-..-.',
    "'":'.----.',
    '"':'.-..-.',
    '_':'..--.-',
    '+':'.-.-.',
    '=':'-...-',
    '*':'-..-',
    '@':'.--.-.',
    '!':'-.-.--'
};

const reverseMorseMap = {};
for(let k in morseCodeMap) reverseMorseMap[morseCodeMap[k]] = k;

let conversionType = '';
let isPlayingSound = false;
let audioContext = null;
let soundSpeed = 1.0; // Default speed
let soundVolume = 0.5; // Default volume (50%)
let soundTimeout = null;
let currentBeeps = []; // Track all active beeps

// Navigation functionality
const navItems = document.querySelectorAll('.nav-item');
const screens = document.querySelectorAll('.screen');

navItems.forEach(item => {
    item.addEventListener('click', () => {
        const screenName = item.getAttribute('data-screen');
        
        // Update active nav item
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        // Show the selected screen
        screens.forEach(screen => screen.style.display = 'none');
        document.getElementById(`${screenName}Screen`).style.display = 'block';
        
        // No special handling for home screen - keep current state
    });
});

// Initialize learn tables
function initLearnTables() {
    const lettersTable = document.getElementById('lettersTable');
    const numbersTable = document.getElementById('numbersTable');
    const specialsTable = document.getElementById('specialsTable');
    
    // Add letters
    for (let i = 65; i <= 90; i++) {
        const char = String.fromCharCode(i);
        const morse = morseCodeMap[char];
        lettersTable.appendChild(createLearnRow(char, morse));
    }
    
    // Add numbers
    for (let i = 0; i <= 9; i++) {
        const char = i.toString();
        const morse = morseCodeMap[char];
        numbersTable.appendChild(createLearnRow(char, morse));
    }
    
    // Add special characters
    const specialChars = ['.', ',', '?', ';', ':', '-', '/', "'", '"', '_', '+', '=', '*', '@', '!'];
    specialChars.forEach(char => {
        const morse = morseCodeMap[char];
        specialsTable.appendChild(createLearnRow(char, morse));
    });
}

// Create a learn table row
function createLearnRow(char, morse) {
    const row = document.createElement('tr');
    row.innerHTML = `
        <td class="character-cell">${char}</td>
        <td class="morse-cell">${morse}</td>
    `;
    
    return row;
}

// Setup learn tab functionality
function setupLearnTabs() {
    const learnTabs = document.querySelectorAll('.learn-tab');
    const learnContents = document.querySelectorAll('.learn-content');
    
    learnTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            
            // Update active tab
            learnTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            // Show corresponding content
            learnContents.forEach(content => content.classList.remove('active'));
            document.getElementById(`${tabId}Content`).classList.add('active');
        });
    });
}

// Setup settings
function setupSettings() {
    const darkModeToggle = document.getElementById('darkModeToggle');
    
    // Load saved settings
    darkModeToggle.checked = localStorage.getItem('theme') === 'dark';
    
    // Add event listeners
    darkModeToggle.addEventListener('change', (e) => {
        const theme = e.target.checked ? 'dark' : 'light';
        applyTheme(theme);
        localStorage.setItem('theme', theme);
    });
}

// Setup system theme detection
function setupSystemThemeDetection() {
    // Check if user prefers dark mode
    const prefersDarkMode = window.matchMedia('(prefers-color-scheme: dark)');
    
    // Listen for system theme changes
    prefersDarkMode.addEventListener('change', (e) => {
        // Only apply system theme if no explicit theme is set
        if (!localStorage.getItem('theme') || localStorage.getItem('theme') === 'system') {
            applyTheme(e.matches ? 'dark' : 'light');
        }
    });
    
    // Apply system theme on initial load if no preference is saved
    if (!localStorage.getItem('theme')) {
        applyTheme(prefersDarkMode.matches ? 'dark' : 'light');
    }
}

// Reset settings to defaults
function resetSettings() {
    localStorage.removeItem('theme');
    localStorage.removeItem('soundSpeed');
    localStorage.removeItem('soundVolume');
    
    // Apply system theme
    const prefersDarkMode = window.matchMedia('(prefers-color-scheme: dark)');
    applyTheme(prefersDarkMode.matches ? 'dark' : 'light');
    
    // Reset sound settings
    soundSpeed = 1.0;
    soundVolume = 0.5;
    document.getElementById('speedSlider').value = soundSpeed;
    document.getElementById('volumeSlider').value = soundVolume * 100;
    document.getElementById('speedValue').textContent = soundSpeed.toFixed(1) + 'x';
    document.getElementById('volumeValue').textContent = Math.round(soundVolume * 100) + '%';
    
    setupSettings();
    showToast('Settings reset to defaults');
}

// Apply theme function
function applyTheme(theme) {
    // Remove existing theme classes
    document.body.classList.remove('dark-theme');
    
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
    }
    
    // Update toggle switch
    document.getElementById('darkModeToggle').checked = theme === 'dark';
}

// Start conversion
function startConversion(type){
    conversionType = type;
    document.getElementById('selectionBox').style.opacity = 0;
    setTimeout(()=>{
        document.getElementById('selectionBox').style.display='none';
        document.getElementById('converterBox').style.display='block';
        setTimeout(()=>document.getElementById('converterBox').style.opacity=1,50);

        const inputField = document.getElementById('inputField');
        inputField.value='';
        document.getElementById('output').textContent='Your converted result will appear here...';

        if(type==='textToMorse') {
            inputField.placeholder='Type text here...';
            // Show sound controls and action buttons
            document.getElementById('soundControls').style.display = 'flex';
            document.getElementById('morseInputButtons').style.display = 'none';
            document.getElementById('shareBtn').style.display = 'block';
            document.getElementById('downloadBtn').style.display = 'block';
        } else {
            inputField.placeholder='Paste Morse code here... Use space between letters and / between words';
            // Show morse input buttons, hide action buttons
            document.getElementById('soundControls').style.display = 'none';
            document.getElementById('morseInputButtons').style.display = 'flex';
            document.getElementById('shareBtn').style.display = 'none';
            document.getElementById('downloadBtn').style.display = 'none';
        }
    },500);
}

function goBack(){
    // Stop any ongoing sound
    stopMorseSound();
    
    document.getElementById('converterBox').style.opacity=0;
    setTimeout(()=>{
        document.getElementById('converterBox').style.display='none';
        document.getElementById('selectionBox').style.display='block';
        setTimeout(()=>{
            document.getElementById('selectionBox').style.opacity=1;
        },50);
    },500);
}

// Normalize Morse input
function normalizeMorse(input){
    return input.replace(/[·•]/g,'.').replace(/[—–−]/g,'-').replace(/\s+/g,' ').trim();
}

// Real-time conversion
document.getElementById('inputField').addEventListener('input',()=>{
    const val = document.getElementById('inputField').value;
    const output = document.getElementById('output');
    if(conversionType==='textToMorse'){
        let morse='';
        for(let ch of val.toUpperCase()){
            morse += (morseCodeMap[ch] ? morseCodeMap[ch] : '?') + ' ';
        }
        output.textContent=morse.trim();
    } else if(conversionType==='morseToText'){
        let morse = normalizeMorse(val);
        const words = morse.split(' / '); // slash = word separator
        let txt='';
        words.forEach((w,i)=>{
            const letters = w.trim().split(' '); // space = letter separator
            letters.forEach(l=>{
                if(l.trim()) txt += reverseMorseMap[l]?reverseMorseMap[l]:'?';
            });
            if(i < words.length-1) txt += ' '; // add space between words
        });
        output.textContent = txt;
    }
});

// COMPLETELY REWRITTEN SOUND SYSTEM - NO MORE GLITCHES
function playMorseSound() {
    // If already playing, stop first to prevent overlap
    if (isPlayingSound) {
        stopMorseSound();
        // Small delay to ensure clean state
        setTimeout(() => playMorseSound(), 100);
        return;
    }
    
    const morseText = document.getElementById('output').textContent.trim();
    if (!morseText || morseText === 'Your converted result will appear here...') {
        showToast('No Morse code to play!', true);
        return;
    }
    
    isPlayingSound = true;
    document.querySelector('.sound-btn.play').disabled = true;
    document.querySelector('.sound-btn.stop').disabled = false;
    
    // Initialize audio context
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    // Resume if suspended
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    playMorseSequence(morseText);
}

function playMorseSequence(morseText) {
    let currentTime = audioContext.currentTime;
    
    // Define base durations (in seconds) and apply speed factor
    const baseUnit = 0.1 / soundSpeed;
    const dotDuration = baseUnit;
    const dashDuration = baseUnit * 3;
    const symbolGap = baseUnit;
    const letterGap = baseUnit * 3;
    const wordGap = baseUnit * 7;
    
    // Clear any existing timeout
    if (soundTimeout) {
        clearTimeout(soundTimeout);
    }
    
    // Clear previous beeps
    currentBeeps = [];
    
    let totalDuration = 0;
    
    morseText.split('').forEach((char, index) => {
        if (char === '.') {
            // Play a dot
            createBeep(currentTime, dotDuration);
            currentTime += dotDuration + symbolGap;
            totalDuration += dotDuration + symbolGap;
        } else if (char === '-') {
            // Play a dash
            createBeep(currentTime, dashDuration);
            currentTime += dashDuration + symbolGap;
            totalDuration += dashDuration + symbolGap;
        } else if (char === ' ') {
            // Space between letters
            currentTime += letterGap;
            totalDuration += letterGap;
        } else if (char === '/') {
            // Space between words
            currentTime += wordGap;
            totalDuration += wordGap;
        } else {
            // Unknown character, small pause
            currentTime += symbolGap;
            totalDuration += symbolGap;
        }
    });
    
    // Set timeout to reset buttons when done
    soundTimeout = setTimeout(() => {
        if (isPlayingSound) {
            stopMorseSound();
        }
    }, totalDuration * 1000 + 100); // Small buffer
}

function createBeep(startTime, duration) {
    if (!audioContext || !isPlayingSound) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 600;
    oscillator.type = 'sine';
    
    // Apply volume
    const volumeLevel = soundVolume;
    
    // Fade in and out to avoid clicks
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(volumeLevel, startTime + 0.01);
    gainNode.gain.setValueAtTime(volumeLevel, startTime + duration - 0.01);
    gainNode.gain.linearRampToValueAtTime(0, startTime + duration);
    
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
    
    // Store reference to clean up if needed
    currentBeeps.push({oscillator, gainNode});
    
    // Automatically clean up when done
    oscillator.onended = () => {
        const index = currentBeeps.findIndex(beep => beep.oscillator === oscillator);
        if (index > -1) {
            currentBeeps.splice(index, 1);
        }
    };
}

function stopMorseSound() {
    isPlayingSound = false;
    document.querySelector('.sound-btn.play').disabled = false;
    document.querySelector('.sound-btn.stop').disabled = true;
    
    // Clear timeout
    if (soundTimeout) {
        clearTimeout(soundTimeout);
        soundTimeout = null;
    }
    
    // Stop all active beeps
    currentBeeps.forEach(beep => {
        try {
            beep.oscillator.stop();
            beep.oscillator.disconnect();
            beep.gainNode.disconnect();
        } catch (e) {
            // Ignore errors if already stopped
        }
    });
    currentBeeps = [];
}

// Morse input buttons functions
function addMorseCharacter(char) {
    const inputField = document.getElementById('inputField');
    inputField.value += char;
    
    // Trigger the input event to update the conversion
    const event = new Event('input', {
        bubbles: true,
        cancelable: true,
    });
    inputField.dispatchEvent(event);
}

function backspaceMorse() {
    const inputField = document.getElementById('inputField');
    inputField.value = inputField.value.slice(0, -1);
    
    // Trigger the input event to update the conversion
    const event = new Event('input', {
        bubbles: true,
        cancelable: true,
    });
    inputField.dispatchEvent(event);
}

// Toast function
function showToast(message, isError = false){
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.visibility = 'visible';
    toast.style.top = '20px';
    toast.style.opacity = '1';
    
    if (isError) {
        toast.style.backgroundColor = '#e84118';
        toast.style.color = '#fff';
    } else {
        toast.style.backgroundColor = '#00b894';
        toast.style.color = '#fff';
    }
    
    setTimeout(()=>{
        toast.style.opacity='0';
        toast.style.top='10px';
        setTimeout(()=>{
            toast.style.visibility='hidden';
            toast.style.backgroundColor = '';
            toast.style.color = '';
        },500);
    },1500);
}

// Copy output
function copyOutput(){
    const output = document.getElementById('output');
    const outputText = output.textContent.trim();
    
    // Check if output is empty or default message
    if(!outputText || outputText === 'Your converted result will appear here...'){ 
        showToast('Nothing to copy!', true); 
        return; 
    }
    
    if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(outputText)
        .then(()=>showToast('Copied!'))
        .catch(()=>fallbackCopy(outputText));
    } else {
        fallbackCopy(outputText);
    }
}

function fallbackCopy(text){
    const temp = document.createElement('textarea');
    temp.value = text;
    document.body.appendChild(temp);
    temp.select();
    try { 
        document.execCommand('copy'); 
        showToast('Copied!'); 
    } 
    catch(e){ 
        showToast('Copy failed', true); 
    }
    document.body.removeChild(temp);
}

// Share functionality
function shareOutput() {
    const outputText = document.getElementById('output').textContent.trim();
    
    // Check if output is empty or default message
    if (!outputText || outputText === 'Your converted result will appear here...') {
        showToast('Nothing to share!', true);
        return;
    }
    
    const inputText = document.getElementById('inputField').value.trim();
    const shareData = {
        title: 'Morse Code Conversion',
        text: `Input: ${inputText}\nOutput: ${outputText}`,
        url: window.location.href
    };
    
    // Check if Web Share API is supported
    if (navigator.share) {
        navigator.share(shareData)
            .then(() => showToast('Shared successfully!'))
            .catch((error) => {
                console.log('Sharing failed:', error);
                showShareModal(outputText, inputText);
            });
    } else {
        // Fallback to custom share modal
        showShareModal(outputText, inputText);
    }
}

function showShareModal(outputText, inputText) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('shareModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'shareModal';
        modal.className = 'share-modal';
        modal.innerHTML = `
            <div class="share-modal-content">
                <button class="close-btn" onclick="closeShareModal()">×</button>
                <h3>Share Morse Code</h3>
                <div class="share-options">
                    <div class="share-option" onclick="shareToTwitter('${outputText}', '${inputText}')">
                        <div class="share-icon">🐦</div>
                        <div class="share-label">Twitter</div>
                    </div>
                    <div class="share-option" onclick="shareToWhatsApp('${outputText}', '${inputText}')">
                        <div class="share-icon">💬</div>
                        <div class="share-label">WhatsApp</div>
                    </div>
                    <div class="share-option" onclick="copyShareUrl()">
                        <div class="share-icon">🔗</div>
                        <div class="share-label">Copy Link</div>
                    </div>
                </div>
                <div class="share-url">
                    <input type="text" id="shareUrlInput" readonly value="${window.location.href}">
                    <button onclick="copyShareUrl()">Copy</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    // Update URLs with current conversion data
    const shareUrlInput = document.getElementById('shareUrlInput');
    const shareUrl = generateShareableUrl(inputText, outputText);
    shareUrlInput.value = shareUrl;
    
    modal.style.display = 'flex';
}

function closeShareModal() {
    const modal = document.getElementById('shareModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function generateShareableUrl(inputText, outputText) {
    const data = {
        input: inputText,
        output: outputText,
        type: conversionType
    };
    const encodedData = btoa(JSON.stringify(data));
    return `${window.location.origin}${window.location.pathname}?share=${encodedData}`;
}

function copyShareUrl() {
    const shareUrlInput = document.getElementById('shareUrlInput');
    shareUrlInput.select();
    document.execCommand('copy');
    showToast('Link copied to clipboard!');
}

function shareToTwitter(outputText, inputText) {
    const text = `Morse Code Conversion:\nInput: ${inputText}\nOutput: ${outputText}`;
    const url = generateShareableUrl(inputText, outputText);
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(twitterUrl, '_blank');
    closeShareModal();
}

function shareToWhatsApp(outputText, inputText) {
    const text = `Morse Code Conversion:\nInput: ${inputText}\nOutput: ${outputText}`;
    const url = generateShareableUrl(inputText, outputText);
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text + '\n' + url)}`;
    window.open(whatsappUrl, '_blank');
    closeShareModal();
}

// Download functionality - IMPROVED DESIGN
function downloadOutput() {
    const outputText = document.getElementById('output').textContent.trim();
    
    // Check if output is empty or default message
    if (!outputText || outputText === 'Your converted result will appear here...') {
        showToast('Nothing to download!', true);
        return;
    }
    
    showDownloadOptions(outputText);
}

function showDownloadOptions(outputText) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('downloadOptions');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'downloadOptions';
        modal.className = 'download-options';
        modal.innerHTML = `
            <div class="download-options-content">
                <button class="close-btn" onclick="closeDownloadOptions()">×</button>
                <h3>Download Morse Code</h3>
                <p>Choose download format:</p>
                <div class="download-format-options">
                    <label class="download-format-option selected">
                        <input type="radio" name="format" value="txt" checked>
                        <div class="download-format-label">
                            <div>Text File (.txt)</div>
                            <div class="download-format-desc">Simple text format</div>
                        </div>
                    </label>
                    <label class="download-format-option">
                        <input type="radio" name="format" value="json">
                        <div class="download-format-label">
                            <div>JSON File (.json)</div>
                            <div class="download-format-desc">Structured data with metadata</div>
                        </div>
                    </label>
                </div>
                <button class="download-confirm-btn" onclick="confirmDownload()">💾 Download File</button>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Add event listeners for format selection
        const formatOptions = modal.querySelectorAll('.download-format-option');
        formatOptions.forEach(option => {
            option.addEventListener('click', function() {
                // Remove selected class from all options
                formatOptions.forEach(opt => opt.classList.remove('selected'));
                // Add selected class to clicked option
                this.classList.add('selected');
                // Check the radio button
                this.querySelector('input').checked = true;
            });
        });
    }
    
    modal.style.display = 'flex';
}

function closeDownloadOptions() {
    const modal = document.getElementById('downloadOptions');
    if (modal) {
        modal.style.display = 'none';
    }
}

function confirmDownload() {
    const outputText = document.getElementById('output').textContent.trim();
    const inputText = document.getElementById('inputField').value.trim();
    const format = document.querySelector('input[name="format"]:checked').value;
    
    if (format === 'txt') {
        downloadAsText(outputText, inputText);
    } else if (format === 'json') {
        downloadAsJson(outputText, inputText);
    }
    
    closeDownloadOptions();
}

function downloadAsText(outputText, inputText) {
    const content = `MORSE CODE CONVERSION\n\n` +
                   `Original Text: ${inputText}\n` +
                   `Morse Code: ${outputText}\n\n` +
                   `Generated by Morse Code Converter\n` +
                   `Date: ${new Date().toLocaleString()}`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `morse-code-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Downloaded as text file!');
}

function downloadAsJson(outputText, inputText) {
    const data = {
        originalText: inputText,
        morseCode: outputText,
        conversionType: conversionType,
        timestamp: new Date().toISOString(),
        version: '1.0'
    };
    
    const content = JSON.stringify(data, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `morse-code-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Downloaded as JSON file!');
}

// Load shared data from URL
function loadSharedData() {
    const urlParams = new URLSearchParams(window.location.search);
    const shareData = urlParams.get('share');
    
    if (shareData) {
        try {
            const data = JSON.parse(atob(shareData));
            if (data.input && data.output && data.type) {
                // Auto-start the conversion with shared data
                startConversion(data.type);
                setTimeout(() => {
                    document.getElementById('inputField').value = data.input;
                    document.getElementById('output').textContent = data.output;
                    
                    // Show appropriate buttons based on conversion type
                    if (data.type === 'textToMorse') {
                        document.getElementById('shareBtn').style.display = 'block';
                        document.getElementById('downloadBtn').style.display = 'block';
                    }
                    
                    showToast('Shared conversion loaded!');
                }, 600);
            }
        } catch (error) {
            console.log('Error loading shared data:', error);
        }
    }
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', () => {
    // Initialize learn mode tables
    initLearnTables();
    
    // Set up learn tabs
    setupLearnTabs();
    
    // Set up settings
    setupSettings();
    
    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);
    document.getElementById('darkModeToggle').checked = savedTheme === 'dark';
    
    // Set up system theme detection
    setupSystemThemeDetection();
    
    // Set up speed slider
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');
    
    // Load saved speed
    const savedSpeed = localStorage.getItem('soundSpeed');
    if (savedSpeed) {
        soundSpeed = parseFloat(savedSpeed);
        speedSlider.value = soundSpeed;
        speedValue.textContent = soundSpeed.toFixed(1) + 'x';
    }
    
    // Update speed when slider changes
    speedSlider.addEventListener('input', (e) => {
        soundSpeed = parseFloat(e.target.value);
        speedValue.textContent = soundSpeed.toFixed(1) + 'x';
        localStorage.setItem('soundSpeed', soundSpeed);
    });
    
    // Set up volume slider
    const volumeSlider = document.getElementById('volumeSlider');
    const volumeValue = document.getElementById('volumeValue');
    
    // Load saved volume
    const savedVolume = localStorage.getItem('soundVolume');
    if (savedVolume) {
        soundVolume = parseFloat(savedVolume);
        volumeSlider.value = soundVolume * 100;
        volumeValue.textContent = Math.round(soundVolume * 100) + '%';
    }
    
    // Update volume when slider changes
    volumeSlider.addEventListener('input', (e) => {
        soundVolume = parseFloat(e.target.value) / 100;
        volumeValue.textContent = e.target.value + '%';
        localStorage.setItem('soundVolume', soundVolume);
    });
    
    // Load shared data if available
    loadSharedData();
});