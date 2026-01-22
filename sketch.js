let audioContext;
let playing = false;
let gainNode;

// Analog noise system for voice and sound
let voiceNoiseSource = null;
let voiceNoiseGain = null;
let voiceNoiseFilter = null;

// Continuous background noise (rè xuyên suốt)
let continuousNoiseSource = null;
let continuousNoiseGain = null;
let continuousNoiseFilter = null;
let continuousNoiseFilterLFO = null;
let continuousNoiseStarted = false;

// Musical note frequencies (4th octave)
const NOTES = {
    F: 349.23,   // F4 (Fa)
    F4: 349.23,  // F4 (Fa - same octave as C4)
    G: 392.00,   // G4 (Sol)
    G4: 392.00,  // G4 (Sol - same octave as C4)
    A: 440.00,   // A4 (La)
    Bb: 466.16,  // Bb4 (Si flat)
    B: 493.88,   // B4 (Si)
    B5: 987.77,  // B5 (Si - higher octave)
    B6: 1975.53, // B6 (Si - highest octave)
    C: 523.25,   // C5 (Do)
    C4: 261.63,  // C4 (Do - lower octave)
    C6: 1046.50, // C6 (Do - higher octave)
    C7: 2093.00, // C7 (Do - same octave as B6, higher)
    D: 587.33,   // D5 (Re)
    E: 659.25,   // E5 (Mi)
    F5: 698.46   // F5 (Fa - higher octave)
};

// F note only
const F_NOTE_DURATION = 0.5;

function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        gainNode = audioContext.createGain();
        gainNode.connect(audioContext.destination);
    }
}

// Unlock audio context on first user interaction
let audioUnlocked = false;
function unlockAudio() {
    if (!audioUnlocked && audioContext) {
        if (audioContext.state === 'suspended') {
            audioContext.resume().then(() => {
                audioUnlocked = true;
                console.log('Audio context unlocked');
            }).catch(err => {
                console.log('Error unlocking audio:', err);
            });
        } else {
            audioUnlocked = true;
        }
    }
}

// Create analog noise (static/white noise with analog characteristics)
function createAnalogNoise(duration, volume = 0.15, startTime = null) {
    if (!audioContext) return null;
    
    const actualStartTime = startTime || audioContext.currentTime;
    const bufferSize = Math.ceil(audioContext.sampleRate * duration);
    const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    
    // Generate white noise
    for (let i = 0; i < bufferSize; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * 0.5; // White noise
    }
    
    const noiseSource = audioContext.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    
    // Analog-style lowpass filter (mimics old analog equipment)
    const noiseFilter = audioContext.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(3000, actualStartTime); // Cut high frequencies like analog
    noiseFilter.Q.setValueAtTime(1, actualStartTime);
    
    // Add slight resonance variation for analog feel
    const filterLFO = audioContext.createOscillator();
    filterLFO.type = 'sine';
    filterLFO.frequency.setValueAtTime(0.5, actualStartTime); // Slow variation
    const filterLFOGain = audioContext.createGain();
    filterLFOGain.gain.setValueAtTime(200, actualStartTime); // Small frequency variation
    filterLFO.connect(filterLFOGain);
    filterLFOGain.connect(noiseFilter.frequency);
    
    // Gain node for volume control
    const noiseGain = audioContext.createGain();
    noiseGain.gain.setValueAtTime(volume, actualStartTime);
    
    // Connect: noise -> filter -> gain -> destination
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioContext.destination);
    
    // Start
    filterLFO.start(actualStartTime);
    noiseSource.start(actualStartTime);
    
    // Stop
    const stopTime = actualStartTime + duration;
    filterLFO.stop(stopTime);
    noiseSource.stop(stopTime);
    
    return { noiseSource, noiseGain, noiseFilter, filterLFO };
}

// Create analog noise with fade-in (volume increases gradually)
function createAnalogNoiseFadeIn(duration, maxVolume = 0.3, fadeInDuration = 2.0, startTime = null) {
    if (!audioContext || isSpeakerMuted) return null;
    
    const actualStartTime = startTime || audioContext.currentTime;
    const bufferSize = Math.ceil(audioContext.sampleRate * duration);
    const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    
    // Generate white noise
    for (let i = 0; i < bufferSize; i++) {
        noiseData[i] = (Math.random() * 2 - 1) * 0.5; // White noise
    }
    
    const noiseSource = audioContext.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    
    // Analog-style lowpass filter (mimics old analog equipment)
    const noiseFilter = audioContext.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(3000, actualStartTime); // Cut high frequencies like analog
    noiseFilter.Q.setValueAtTime(1, actualStartTime);
    
    // Add slight resonance variation for analog feel
    const filterLFO = audioContext.createOscillator();
    filterLFO.type = 'sine';
    filterLFO.frequency.setValueAtTime(0.5, actualStartTime); // Slow variation
    const filterLFOGain = audioContext.createGain();
    filterLFOGain.gain.setValueAtTime(200, actualStartTime); // Small frequency variation
    filterLFO.connect(filterLFOGain);
    filterLFOGain.connect(noiseFilter.frequency);
    
    // Gain node for volume control with fade-in envelope
    const noiseGain = audioContext.createGain();
    noiseGain.gain.setValueAtTime(0, actualStartTime); // Start at 0
    noiseGain.gain.linearRampToValueAtTime(maxVolume, actualStartTime + fadeInDuration); // Fade in to max volume
    noiseGain.gain.setValueAtTime(maxVolume, actualStartTime + duration - 0.1); // Hold at max until end
    
    // Connect: noise -> filter -> gain -> destination
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioContext.destination);
    
    // Start
    filterLFO.start(actualStartTime);
    noiseSource.start(actualStartTime);
    
    // Stop
    const stopTime = actualStartTime + duration;
    filterLFO.stop(stopTime);
    noiseSource.stop(stopTime);
    
    return { noiseSource, noiseGain, noiseFilter, filterLFO };
}

// Start continuous background noise (rè xuyên suốt)
function startContinuousNoise() {
    if (!audioContext || isSpeakerMuted || continuousNoiseStarted) return;
    
    initAudio();
    unlockAudio();
    
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        const duration = 60; // Long duration (will be stopped manually)
        
        const bufferSize = Math.ceil(audioContext.sampleRate * duration);
        const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        
        // Generate white noise
        for (let i = 0; i < bufferSize; i++) {
            noiseData[i] = (Math.random() * 2 - 1) * 0.4; // White noise
        }
        
        continuousNoiseSource = audioContext.createBufferSource();
        continuousNoiseSource.buffer = noiseBuffer;
        continuousNoiseSource.loop = true; // Loop continuously
        
        // Analog-style lowpass filter (will be adjusted based on blue hover)
        continuousNoiseFilter = audioContext.createBiquadFilter();
        continuousNoiseFilter.type = 'lowpass';
        continuousNoiseFilter.frequency.setValueAtTime(3000, startTime); // Normal frequency
        continuousNoiseFilter.Q.setValueAtTime(1, startTime);
        
        // Add slight frequency variation for analog feel
        continuousNoiseFilterLFO = audioContext.createOscillator();
        continuousNoiseFilterLFO.type = 'sine';
        continuousNoiseFilterLFO.frequency.setValueAtTime(0.3, startTime); // Slow variation
        const filterLFOGain = audioContext.createGain();
        filterLFOGain.gain.setValueAtTime(150, startTime);
        continuousNoiseFilterLFO.connect(filterLFOGain);
        filterLFOGain.connect(continuousNoiseFilter.frequency);
        
        // Gain node
        continuousNoiseGain = audioContext.createGain();
        continuousNoiseGain.gain.setValueAtTime(0.12, startTime); // Background noise volume
        
        // Connect
        continuousNoiseSource.connect(continuousNoiseFilter);
        continuousNoiseFilter.connect(continuousNoiseGain);
        continuousNoiseGain.connect(audioContext.destination);
        
        // Start
        continuousNoiseFilterLFO.start(startTime);
        continuousNoiseSource.start(startTime);
        continuousNoiseStarted = true;
    }
}

// Update continuous noise filter based on blue hover (chậm hơn khi hover)
function updateContinuousNoise() {
    if (!continuousNoiseFilter || !audioContext) return;
    
    const currentTime = audioContext.currentTime;
    
    // Check if hovering blue (ONLY for stage3)
    let isHoveringBlue = false;
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
    
    if (isStage3) {
        // Check blue hover in stage3 (use stage2 hover state if available, or stage1)
        if (typeof isHoveringBlueStage2 !== 'undefined') {
            isHoveringBlue = isHoveringBlueStage2;
        } else if (typeof isHoveringBlueShape !== 'undefined') {
            isHoveringBlue = isHoveringBlueShape;
        }
    }
    
    // Adjust filter frequency: lower = chậm hơn (trầm hơn) - ONLY for stage3
    if (isStage3) {
        if (isHoveringBlue) {
            // Hover blue: lower frequency (chậm hơn, trầm hơn)
            continuousNoiseFilter.frequency.setValueAtTime(1500, currentTime); // Lower frequency = trầm hơn
        } else {
            // Normal: higher frequency
            continuousNoiseFilter.frequency.setValueAtTime(3000, currentTime);
        }
    }
}

// Stop continuous background noise
function stopContinuousNoise() {
    if (continuousNoiseSource) {
        try {
            continuousNoiseSource.stop();
        } catch (e) {
            // Already stopped
        }
        continuousNoiseSource = null;
    }
    if (continuousNoiseFilterLFO) {
        try {
            continuousNoiseFilterLFO.stop();
        } catch (e) {
            // Already stopped
        }
        continuousNoiseFilterLFO = null;
    }
    if (continuousNoiseGain) {
        continuousNoiseGain = null;
    }
    if (continuousNoiseFilter) {
        continuousNoiseFilter = null;
    }
    continuousNoiseStarted = false;
}

// Start analog noise for voice (continuous background noise)
function startVoiceNoise() {
    if (!audioContext || isSpeakerMuted) return;
    
    // Stop existing noise if any
    stopVoiceNoise();
    
    initAudio();
    unlockAudio();
    
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        const duration = 60; // Long duration (will be stopped manually)
        
        const bufferSize = Math.ceil(audioContext.sampleRate * duration);
        const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        
        // Generate white noise
        for (let i = 0; i < bufferSize; i++) {
            noiseData[i] = (Math.random() * 2 - 1) * 0.3; // White noise
        }
        
        voiceNoiseSource = audioContext.createBufferSource();
        voiceNoiseSource.buffer = noiseBuffer;
        voiceNoiseSource.loop = true; // Loop continuously
        
        // Analog-style lowpass filter (trầm như blue)
        voiceNoiseFilter = audioContext.createBiquadFilter();
        voiceNoiseFilter.type = 'lowpass';
        voiceNoiseFilter.frequency.setValueAtTime(1500, startTime); // Trầm như blue hover
        voiceNoiseFilter.Q.setValueAtTime(1, startTime);
        
        // Add slight frequency variation for analog feel
        const filterLFO = audioContext.createOscillator();
        filterLFO.type = 'sine';
        filterLFO.frequency.setValueAtTime(0.3, startTime); // Slow variation
        const filterLFOGain = audioContext.createGain();
        filterLFOGain.gain.setValueAtTime(150, startTime);
        filterLFO.connect(filterLFOGain);
        filterLFOGain.connect(voiceNoiseFilter.frequency);
        
        // Gain node
        voiceNoiseGain = audioContext.createGain();
        voiceNoiseGain.gain.setValueAtTime(0.1, startTime); // Voice noise volume
        
        // Connect
        voiceNoiseSource.connect(voiceNoiseFilter);
        voiceNoiseFilter.connect(voiceNoiseGain);
        voiceNoiseGain.connect(audioContext.destination);
        
        // Start
        filterLFO.start(startTime);
        voiceNoiseSource.start(startTime);
    }
}

// Stop analog noise for voice
function stopVoiceNoise() {
    if (voiceNoiseSource) {
        try {
            voiceNoiseSource.stop();
        } catch (e) {
            // Already stopped
        }
        voiceNoiseSource = null;
    }
    if (voiceNoiseGain) {
        voiceNoiseGain = null;
    }
    if (voiceNoiseFilter) {
        voiceNoiseFilter = null;
    }
}

function playMelodicNote(frequency, startTime, duration, volume = 0.7079) { // -3dB = 0.7079 linear gain
    // Add analog noise to sound (ONLY for stage2 and stage3, NOT for index.html, stage1.html, stage4.html, ending.html, or stagex.html)
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStage2 = currentPage === 'stage2.html' || currentPage === 'stage2.htm';
    const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
    if (isStage2) {
        // Stage2: 50% volume of normal (0.12 * 0.5 = 0.06)
        createAnalogNoise(duration + 0.75, volume * 0.06, startTime);
    } else if (isStage3) {
        // Stage3: Full volume (0.12)
        createAnalogNoise(duration + 0.75, volume * 0.12, startTime);
    }
    // Note: No analog noise for index.html, stage1.html, stage4.html, ending.html, or stagex.html
    
    // Soft, natural sound - use triangle wave for gentler tone
    const oscillator = audioContext.createOscillator();
    oscillator.type = 'triangle'; // Triangle wave is softer and more natural
    
    // Gentle vibrato (softer, more natural)
    const lfo = audioContext.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.5, startTime); // Slower, gentler vibrato
    
    const lfoGain = audioContext.createGain();
    lfoGain.gain.setValueAtTime(frequency * 0.015, startTime); // Gentler vibrato depth
    lfo.connect(lfoGain);
    
    // Set base frequency and apply vibrato modulation
    oscillator.frequency.setValueAtTime(frequency, startTime);
    lfoGain.connect(oscillator.frequency);
    
    // Soft, natural filter (low Q for gentle resonance)
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass'; // Lowpass for softer, warmer sound
    filter.frequency.setValueAtTime(frequency * 3, startTime); // Gentle rolloff
    filter.Q.setValueAtTime(2, startTime); // Low Q for smooth, natural sound
    
    // Create envelope with ADSR (Attack, Decay, Sustain, Release) for natural shape
    const noteGain = audioContext.createGain();
    
    // Soft, natural ADSR envelope
    const attackTime = 0.15;   // Gentler, slower attack
    const decayTime = 0.15;    // Gentle decay
    const sustainLevel = 0.8;  // Higher sustain for softer, continuous sound
    const releaseTime = 0.75;  // Release tail
    
    const peakTime = startTime + attackTime;
    const sustainTime = peakTime + decayTime;
    const noteEndTime = startTime + duration;
    const tailEndTime = noteEndTime + releaseTime;
    
    // Soft attack (exponential curve for natural feel)
    noteGain.gain.setValueAtTime(0, startTime);
    noteGain.gain.linearRampToValueAtTime(volume * 0.6, peakTime); // Softer peak volume
    
    // Gentle decay
    noteGain.gain.linearRampToValueAtTime(volume * sustainLevel * 0.6, sustainTime);
    
    // Sustain (starts slightly fading during sustain for natural decay)
    const sustainGain = volume * sustainLevel * 0.6;
    noteGain.gain.setValueAtTime(sustainGain, noteEndTime);
    
    // Smooth fade out effect - exponential curve for natural decay
    // Use exponentialRampToValueAtTime for smoother, more natural fade
    noteGain.gain.setValueAtTime(sustainGain, noteEndTime);
    noteGain.gain.exponentialRampToValueAtTime(0.001, tailEndTime); // Exponential fade (min 0.001 to avoid zero)
    noteGain.gain.setValueAtTime(0, tailEndTime); // Ensure complete fade // Linear fade out
    
    // Add air/breath sound with noise
    const bufferSize = audioContext.sampleRate * (duration + releaseTime);
    const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        noiseData[i] = Math.random() * 2 - 1; // White noise
    }
    
    const noiseSource = audioContext.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    
    // Thin, soft air filter - narrow bandpass for thin airy sound
    const airFilter = audioContext.createBiquadFilter();
    airFilter.type = 'bandpass'; // Bandpass for thin, focused air frequencies
    airFilter.frequency.setValueAtTime(4000, startTime); // Focused on higher frequencies
    airFilter.Q.setValueAtTime(5, startTime); // Higher Q for thinner, more focused sound
    
    // Very soft and thin air gain envelope (much softer)
    const airGain = audioContext.createGain();
    airGain.gain.setValueAtTime(0, startTime);
    airGain.gain.linearRampToValueAtTime(volume * 0.04, peakTime); // Softer - 4% of main volume (was 8%)
    airGain.gain.linearRampToValueAtTime(volume * sustainLevel * 0.04, sustainTime);
    airGain.gain.setValueAtTime(volume * sustainLevel * 0.04, noteEndTime);
    airGain.gain.linearRampToValueAtTime(0, tailEndTime);
    
    // Connect air path: noise -> filter -> gain -> destination
    noiseSource.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(audioContext.destination);
    
    // Connect audio nodes: oscillator -> filter -> gain -> destination
    oscillator.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(audioContext.destination);
    
    // Start vibrato, main oscillator, and noise
    lfo.start(startTime);
    oscillator.start(startTime);
    noiseSource.start(startTime);
    
    // Stop all when tail ends
    const tailTime = duration + 0.75; // duration + releaseTime
    lfo.stop(startTime + tailTime);
    oscillator.stop(startTime + tailTime);
    noiseSource.stop(startTime + tailTime);
}

async function playNote() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    // Initialize audio context on first interaction (browser requirement)
    initAudio();
    
    // Try to unlock audio if not already unlocked
    unlockAudio();
    
    // Resume audio context if suspended (browser autoplay policy)
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    // Allow multiple plays - don't check playing flag
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        
        // Play only F note at -3dB (F5 - one octave higher)
        playMelodicNote(NOTES.F5, startTime, F_NOTE_DURATION);
    }
}

// Trigger sound when icon is hovered (called from HTML)
function mouseEnteredIcon() {
    playNote();
}

// Function to speak text using Web Speech API
function speakText(text) {
    // Don't speak if muted
    if (isSpeakerMuted) return;
    
    if ('speechSynthesis' in window) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        
        // Check if we're on stage3 - use lower pitch, slower rate, and add distortion effect
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
        
        if (isStage3) {
            // Machine-like voice - siêu trầm, giống máy
            utterance.rate = 0.3; // Very slow for machine-like feel
            utterance.pitch = 0.025; // Ultra low pitch (50% of 0.05, trầm hơn 50%)
            utterance.volume = 0.9; // Lower volume for more headroom
            
            // Add extreme distortion effect by dynamically varying pitch and rate
            let distortionInterval = null;
            
            utterance.onstart = function() {
                // Start voice noise (analog noise for voice)
                startVoiceNoise();
                
                // Machine-like pitch variation (robotic, mechanical)
                distortionInterval = setInterval(function() {
                    // Smaller but more mechanical variation (±30% for machine-like feel)
                    const pitchVariation = 0.3 * (Math.random() - 0.5);
                    utterance.pitch = 0.025 + pitchVariation; // Keep it very low (50% of previous)
                    
                    // Robotic rate variation (stuttering machine effect)
                    const rateVariation = 0.2 * (Math.random() - 0.5);
                    utterance.rate = 0.3 + rateVariation;
                }, 30); // Update every 30ms for more frequent robotic distortion
            };
            
            utterance.onend = function() {
                // Clear interval when speech ends
                if (distortionInterval) {
                    clearInterval(distortionInterval);
                    distortionInterval = null;
                }
                // Stop voice noise after a short delay
                setTimeout(function() {
                    stopVoiceNoise();
                }, 500);
            };
            
            utterance.onerror = function() {
                // Clear interval on error
                if (distortionInterval) {
                    clearInterval(distortionInterval);
                    distortionInterval = null;
                }
                // Stop voice noise on error
                stopVoiceNoise();
            };
            
            // Speak main utterance
            window.speechSynthesis.speak(utterance);
            
            // Create echo/delay effects by repeating the text with delays
            // Echo 1: 250ms delay, quieter
            setTimeout(function() {
                const echo1 = new SpeechSynthesisUtterance(text);
                echo1.lang = 'en-US';
                echo1.rate = 0.3;
                echo1.pitch = 0.025; // 50% of previous pitch
                echo1.volume = 0.4; // Quieter echo
                window.speechSynthesis.speak(echo1);
            }, 250);
            
            // Echo 2: 500ms delay, even quieter
            setTimeout(function() {
                const echo2 = new SpeechSynthesisUtterance(text);
                echo2.lang = 'en-US';
                echo2.rate = 0.3;
                echo2.pitch = 0.025; // 50% of previous pitch
                echo2.volume = 0.25; // Even quieter
                window.speechSynthesis.speak(echo2);
            }, 500);
            
            // Echo 3: 750ms delay, very quiet
            setTimeout(function() {
                const echo3 = new SpeechSynthesisUtterance(text);
                echo3.lang = 'en-US';
                echo3.rate = 0.3;
                echo3.pitch = 0.025; // 50% of previous pitch
                echo3.volume = 0.15; // Very quiet reverb tail
                window.speechSynthesis.speak(echo3);
            }, 750);
        } else {
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
            
            utterance.onend = function() {
                // Stop voice noise after speech ends
                setTimeout(function() {
                    stopVoiceNoise();
                }, 500);
            };
            
            utterance.onerror = function() {
                // Stop voice noise on error
                stopVoiceNoise();
            };
        
        window.speechSynthesis.speak(utterance);
        }
    }
}

// Play turntable knob click sound from file
function playTurntableKnobSound() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    if (turntableKnobSound) {
        // Reset to beginning and play
        turntableKnobSound.currentTime = 0;
        turntableKnobSound.play().catch(function(error) {
            console.log('Error playing sound:', error);
        });
    }
}

// ========== PIANO NOTE FUNCTION ==========
// Play piano note as accompaniment (for click)
async function playPianoNote() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    initAudio();
    unlockAudio();
    
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        // Play C6 note (higher octave) - piano-like sound
        playMelodicNote(NOTES.C6, startTime, 0.4, 0.5); // C6 note, shorter duration, softer volume
    }
}

// Play C note (regular, not piano-like) - lower octave to differentiate from piano C
async function playCNote() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    initAudio();
    unlockAudio();
    
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        // Play C4 note (lower octave) to differentiate from piano C5
        playMelodicNote(NOTES.C4, startTime, F_NOTE_DURATION);
    }
}

// Play C note with distort and echo for stage3 blue hover/click
async function playCNoteWithDistortAndEcho() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    initAudio();
    unlockAudio();
    
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        const frequency = NOTES.C4;
        const duration = F_NOTE_DURATION;
        const volume = 0.7079;
        
        // Add analog noise
        createAnalogNoise(duration + 0.75, volume * 0.12, startTime);
        
        // Create oscillator
        const oscillator = audioContext.createOscillator();
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(frequency, startTime);
        
        // DISTORT: Use waveshaper for distortion effect
        const waveshaper = audioContext.createWaveShaper();
        const distortionAmount = 100; // Increased distortion intensity for stronger effect
        const samples = 44100;
        const curve = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
            const x = (i * 2) / samples - 1;
            curve[i] = ((3 + distortionAmount) * x * 20) / (Math.PI + distortionAmount * Math.abs(x));
        }
        waveshaper.curve = curve;
        waveshaper.oversample = '4x';
        
        // ECHO: Create delay node for echo
        const delay = audioContext.createDelay();
        delay.delayTime.setValueAtTime(0.3, startTime); // 300ms delay for echo
        
        const echoGain = audioContext.createGain();
        echoGain.gain.setValueAtTime(0.4, startTime); // Echo volume (40% of original)
        
        // Connect echo: delay -> echoGain -> destination (feedback loop)
        delay.connect(echoGain);
        echoGain.connect(delay); // Feedback loop
        echoGain.connect(audioContext.destination);
        
        // Filter for warmer sound
        const filter = audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(frequency * 3, startTime);
        filter.Q.setValueAtTime(2, startTime);
        
        // Gain envelope
        const noteGain = audioContext.createGain();
        const attackTime = 0.15;
        const decayTime = 0.15;
        const sustainLevel = 0.8;
        const releaseTime = 0.75;
        const peakTime = startTime + attackTime;
        const sustainTime = peakTime + decayTime;
        const noteEndTime = startTime + duration;
        const tailEndTime = noteEndTime + releaseTime;
        
        noteGain.gain.setValueAtTime(0, startTime);
        noteGain.gain.linearRampToValueAtTime(volume * 0.6, peakTime);
        noteGain.gain.linearRampToValueAtTime(volume * sustainLevel * 0.6, sustainTime);
        const sustainGain = volume * sustainLevel * 0.6;
        noteGain.gain.setValueAtTime(sustainGain, noteEndTime);
        noteGain.gain.exponentialRampToValueAtTime(0.001, tailEndTime);
        noteGain.gain.setValueAtTime(0, tailEndTime);
        
        // Connect: oscillator -> waveshaper (distort) -> filter -> noteGain -> destination
        // Also connect to delay for echo
        oscillator.connect(waveshaper);
        waveshaper.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(audioContext.destination);
        noteGain.connect(delay); // Also send to echo
        
        // Start oscillator
        oscillator.start(startTime);
        
        // Stop after tail ends
        const tailTime = duration + 0.75;
        oscillator.stop(startTime + tailTime);
    }
}

// Play low piano note (bass accompaniment) - G4 (higher than C4, same octave)
async function playLowPianoNote() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    initAudio();
    unlockAudio();
    
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        // Play G4 note (same octave as C4, higher pitch) - piano-like sound, softer volume
        playMelodicNote(NOTES.G4, startTime, 0.4, 0.5); // G4 note, shorter duration, softer volume
    }
}

// Play B note (regular, not piano-like) - highest note
async function playBNote() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    initAudio();
    unlockAudio();
    
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        // Play B6 note (Si - highest octave)
        playMelodicNote(NOTES.B6, startTime, F_NOTE_DURATION);
    }
}

// Play low piano note (bass accompaniment) - harmonizes with B6
async function playHighPianoNote() {
    // Don't play if muted
    if (isSpeakerMuted) return;
    
    initAudio();
    unlockAudio();
    
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    if (audioContext.state === 'running') {
        const startTime = audioContext.currentTime;
        // Play B4 note (lower octave, harmonizes with B6) - piano-like sound, softer volume
        playMelodicNote(NOTES.B, startTime, 0.4, 0.5); // B4 note, shorter duration, softer volume
    }
}

let gridBuffer;
let distortedGridBuffer; // Cache for distorted grid
let iconImage;
let cursorImage; // Custom cursor image (normal)
let cursorClickImage; // Custom cursor image (clickable)
let mainCanvas; // store p5 canvas reference
// Cursor smoothing (used in stage2 to slow the cursor)
let smoothedMouseX = 0;
let smoothedMouseY = 0;
const cursorMaxStepStage2 = 1.1; // Max cursor pixels per frame in stage 2 (10% faster)
let stage2CursorLocked = false; // lock virtual cursor at center until babies spawn
let stage2BlueOverlayStartTime = null; // when blue tint overlay starts (after babies done)
// Stage2 text states
let stage2TextState = 'normal'; // 'normal', 'clicked', 'fadeComplete'
let stage2TextShakeOffset = { x: 0, y: 0 }; // Shake offset for text
let stage2FadeCompleteTime = null; // Time when fade out completes

// ========== VIRTUAL CURSOR (Stage-aware) ==========
// CRT Cursor System - Performance optimized
class CRTCursor {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.targetX = 0;
        this.targetY = 0;
        this.smoothX = 0;
        this.smoothY = 0;
        this.smoothingFactor = 0.15; // Smooth movement (lower = smoother but slower)
        
        // CRT jitter effect (subtle, performance-optimized)
        this.jitterIntensity = 0.8; // Base jitter intensity
        this.jitterFrequency = 12; // Jitter frequency
        this.jitterPhase = Math.random() * Math.PI * 2; // Random phase for variation (using Math.random for initialization)
        
        // Scanlines (pre-calculated for performance)
        this.scanlines = [];
        this.scanlineSpeed = 2; // Pixels per frame
        this.scanlineSpacing = 4; // Pixels between scanlines
        this.scanlineOpacity = 15; // Low opacity for subtle effect
        this.lastScanlineUpdate = 0;
        this.scanlineUpdateInterval = 16; // Update every ~16ms (60fps)
        
        // Glow effect
        this.glowIntensity = 0;
        this.glowTarget = 0;
        this.isHovering = false;
        
        // Performance optimization: cache calculations
        this.lastJitterCalc = 0;
        this.cachedJitter = { x: 0, y: 0 };
        
        // Cursor shake effect (like screen shake)
        this.shakeIntensity = 2;
        this.shakeSpeed = 20;
        
        // Cursor glitch effect (randomly disappear)
        this.glitchStartTime = 0;
        this.glitchDuration = 0;
        this.isGlitching = false;
        this.lastGlitchCheck = 0;
    }
    
    update(nativeX, nativeY) {
        this.targetX = nativeX;
        this.targetY = nativeY;
        
        // Smooth movement using lerp (performance optimized)
        if (typeof lerp === 'function') {
            this.smoothX = lerp(this.smoothX, this.targetX, this.smoothingFactor);
            this.smoothY = lerp(this.smoothY, this.targetY, this.smoothingFactor);
        } else {
            // Fallback lerp if p5.js not available
            this.smoothX += (this.targetX - this.smoothX) * this.smoothingFactor;
            this.smoothY += (this.targetY - this.smoothY) * this.smoothingFactor;
        }
        
        this.x = this.smoothX;
        this.y = this.smoothY;
        
        // Update glow (smooth transition)
        if (typeof lerp === 'function') {
            this.glowIntensity = lerp(this.glowIntensity, this.glowTarget, 0.1);
        } else {
            // Fallback lerp if p5.js not available
            this.glowIntensity += (this.glowTarget - this.glowIntensity) * 0.1;
        }
    }
    
    setHovering(hovering) {
        this.isHovering = hovering;
        this.glowTarget = hovering ? 1.0 : 0.0;
    }
    
    getJitter() {
        // Cache jitter calculation (only update every few frames for performance)
        const currentTime = (typeof millis === 'function' ? millis() : Date.now());
        if (currentTime - this.lastJitterCalc < 8) { // Update every ~8ms
            return this.cachedJitter;
        }
        
        const t = currentTime * 0.001;
        const jitterX = Math.sin(Math.PI * 2 * this.jitterFrequency * t + this.jitterPhase) * this.jitterIntensity;
        const jitterY = Math.cos(Math.PI * 2 * this.jitterFrequency * t * 1.3 + this.jitterPhase) * this.jitterIntensity;
        
        this.cachedJitter = { x: jitterX, y: jitterY };
        this.lastJitterCalc = currentTime;
        return this.cachedJitter;
    }
    
    updateScanlines() {
        const currentTime = (typeof millis === 'function' ? millis() : Date.now());
        if (currentTime - this.lastScanlineUpdate < this.scanlineUpdateInterval) {
            return; // Skip update for performance
        }
        
        // Move existing scanlines
        for (let i = this.scanlines.length - 1; i >= 0; i--) {
            this.scanlines[i].y += this.scanlineSpeed;
            // Remove scanlines that moved off screen
            if (this.scanlines[i].y > height) {
                this.scanlines.splice(i, 1);
            }
        }
        
        // Add new scanline at top occasionally (not every frame for performance)
        if (Math.random() < 0.3) { // 30% chance per update
            this.scanlines.push({
                y: -this.scanlineSpacing,
                width: width,
                opacity: this.scanlineOpacity
            });
        }
        
        this.lastScanlineUpdate = currentTime;
    }
    
    drawScanlines() {
        if (this.scanlines.length === 0) return;
        
        push();
        noFill();
        stroke(0, 0, 0, this.scanlineOpacity);
        strokeWeight(1);
        
        // Only draw visible scanlines (performance optimization)
        for (let scanline of this.scanlines) {
            if (scanline.y >= 0 && scanline.y <= height) {
                line(0, scanline.y, scanline.width, scanline.y);
            }
        }
        
        noStroke();
        pop();
    }
    
    getDisplayPosition() {
        const jitter = this.getJitter();
        return {
            x: this.x + jitter.x,
            y: this.y + jitter.y
        };
    }
    
    getShakeOffset() {
        // Cursor shake like screen shake
        const t = (typeof millis === 'function' ? millis() : Date.now()) * 0.001;
        const shakeX = Math.sin(Math.PI * 2 * this.shakeSpeed * t) * this.shakeIntensity;
        const shakeY = Math.cos(Math.PI * 2 * this.shakeSpeed * t * 1.3) * this.shakeIntensity;
        return { x: shakeX, y: shakeY };
    }
    
    updateGlitch() {
        // Randomly trigger glitch effect (cursor disappears for 0.1-0.2 seconds)
        const currentTime = (typeof millis === 'function' ? millis() : Date.now());
        
        // Check for new glitch every 2-5 seconds
        if (currentTime - this.lastGlitchCheck > 2000) {
            this.lastGlitchCheck = currentTime;
            
            // 15% chance to trigger glitch
            if (Math.random() < 0.15) {
                this.isGlitching = true;
                this.glitchStartTime = currentTime;
                this.glitchDuration = 100 + Math.random() * 100; // 0.1-0.2 seconds
            }
        }
        
        // Check if glitch should end
        if (this.isGlitching) {
            const elapsed = currentTime - this.glitchStartTime;
            if (elapsed >= this.glitchDuration) {
                this.isGlitching = false;
            }
        }
    }
    
    isVisible() {
        // Return false if glitching (cursor should disappear)
        return !this.isGlitching;
    }
}

class VirtualCursor {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.targetX = 0;
        this.targetY = 0;
        this.baseStep = cursorMaxStepStage2;
        this.nearBoost = 1.375; // 1.25 * 1.1 (10% faster near)
        this.farSlow = 0.385;  // 0.35 * 1.1 (10% faster far)
        this.distNorm = 0;
        this.enabled = false;
        this.clickJitterBoost = 0; // Boost jitter when clicking shapes
        this.clickJitterStartTime = 0;
    }

    update(nativeX, nativeY, { enable = false } = {}) {
        this.targetX = nativeX;
        this.targetY = nativeY;
        this.enabled = enable;

        if (!enable) {
            this.x = nativeX;
            this.y = nativeY;
            smoothedMouseX = this.x;
            smoothedMouseY = this.y;
            this.distNorm = 0;
            return;
        }

        // Distance-based speed scaling relative to blue center if available
        let distNorm = 0;
        if (typeof blueGroup !== 'undefined' && blueGroup.center) {
            const dxb = blueGroup.center.x - this.x;
            const dyb = blueGroup.center.y - this.y;
            const dist = sqrt(dxb * dxb + dyb * dyb);
            const maxDist = max(width, height);
            distNorm = constrain(dist / maxDist, 0, 1); // 0 near, 1 far
        }
        this.distNorm = distNorm;

        const slowFactor = lerp(this.nearBoost, this.farSlow, distNorm);
        const step = this.baseStep * slowFactor;

        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dxStep = constrain(dx, -step, step);
        const dyStep = constrain(dy, -step, step);
        this.x += dxStep;
        this.y += dyStep;

        smoothedMouseX = this.x;
        smoothedMouseY = this.y;
    }

    getDisplayPosition() {
        if (!this.enabled) {
            return { x: this.x, y: this.y };
        }
        // Apply jitter only for visuals; logic uses x/y to avoid desync
        let jitter = 1 + this.distNorm * 2; // 1px near, up to 3px far
        let freq = 6 + this.distNorm * 12;  // base freq 6, up to 18
        
        // Boost jitter when clicking shapes (decay over 1 second)
        if (this.clickJitterBoost > 0 && this.clickJitterStartTime > 0) {
            const clickElapsed = millis() - this.clickJitterStartTime;
            const clickDuration = 1000; // 1 second
            const clickProgress = constrain(clickElapsed / clickDuration, 0, 1);
            this.clickJitterBoost = 1.0 * (1 - clickProgress); // Decay from 1.0 to 0
            jitter += this.clickJitterBoost * 8; // Add up to 8px extra jitter
            freq += this.clickJitterBoost * 20; // Increase frequency
        }
        
        const t = millis() / 1000;
        return {
            x: this.x + sin(TWO_PI * freq * t) * jitter,
            y: this.y + cos(TWO_PI * freq * t) * jitter
        };
    }
}

const virtualCursor = new VirtualCursor();
const crtCursor = new CRTCursor(); // CRT cursor for enhanced effects
let blueBoxImage; // Blue box SVG
let pinkBoxImage; // Pink box SVG
let blueShapeImage; // Blue shape SVG for stage1
let yellowShapeImage; // Yellow shape SVG for stage1
let boxStageImage; // Stage box SVG
let boxSpeakerImage; // Speaker box SVG
let boxSpeakerMuteImage; // Speaker mute box SVG
// Load speaker mute state from localStorage (persist across pages)
let isSpeakerMuted = false; // Track if speaker is muted
if (typeof localStorage !== 'undefined') {
    const savedMuteState = localStorage.getItem('speakerMuted');
    if (savedMuteState !== null) {
        isSpeakerMuted = savedMuteState === 'true';
    }
}
let speakerClickHandled = false; // Prevent multiple clicks on speaker
let isHoveringStageText = false; // Track if hovering over "STAGE 1: EXPLORE" text
let isHoveringChooseText = false; // Track if hovering over "Choose one." text
let stageTextSpoken = false; // Track if stage text has been spoken
let chooseTextSpoken = false; // Track if choose text has been spoken
let turntableKnobSound; // Turntable knob sound (HTML5 Audio)
let isHoveringClickable = false; // Track if hovering over clickable area
let isHoveringBlueButton = false; // Track if hovering over blue button
let isHoveringPinkButton = false; // Track if hovering over pink button
let buttonClickHandled = false; // Prevent multiple sound triggers on button click
let isHoveringBlueShape = false; // Track if hovering over blue shape in stage1
let isHoveringYellowShape = false; // Track if hovering over yellow shape in stage1
let blueShapeHoverProgress = 0; // Animation progress for blue shape
let yellowShapeHoverProgress = 0; // Animation progress for yellow shape
let blueShapeHoverStartTime = 0; // When blue shape hover started
let yellowShapeHoverStartTime = 0; // When yellow shape hover started
let blueShapeClickHandled = false; // Prevent multiple clicks on blue shape
let isBlueShapeClicking = false; // Track if blue shape is being clicked
let blueShapeClickStartTime = 0; // When blue shape click started
let blueShapeClickProgress = 0; // Click animation progress for blue shape
let yellowShapeClickHandled = false; // Prevent multiple clicks on yellow shape
let isYellowShapeClicking = false; // Track if yellow shape is being clicked
let yellowShapeClickStartTime = 0; // When yellow shape click started
let yellowShapeClickProgress = 0; // Click animation progress for yellow shape
let fadeOutProgress = 0; // Fade out progress (0 to 1)
let isFadingOut = false; // Track if page is fading out
let fadeOutStartTime = 0; // When fade out started
const fadeOutDuration = 1000; // Fade out duration in milliseconds
let hasNavigated = false; // Track if navigation has happened
let circlePos = { x: 0, y: 0 };
let circleColor = [255, 255, 255]; // White by default
let hasTouchedIcon = false;
let initialCircleSize = 0; // Store initial circle size
let isBouncing = false; // Track if circle is bouncing
let velocity = { x: 0, y: 0 }; // Velocity for bounce
let hasCollided = false; // Track if collision happened
let transitionStartTime = 0; // Time when transition starts
let transitionDuration = 1000; // Transition duration in milliseconds (1 second)
let needsGridRedraw = true; // Flag to check if grid needs redraw
// ========== MOTHER ICON HOVER & CLICK EFFECTS ==========
let isHoveringMother = false; // Track if hovering over mother icon
let motherHoverStartTime = 0; // When hover started
let motherHoverProgress = 0; // Animation progress (0 to 1)
let motherClickHandled = false; // Prevent multiple sound triggers on same click
let motherClickStartTime = 0; // When click animation started
let motherClickProgress = 0; // Click animation progress (0 to 1)
let isMotherClicking = false; // Track if mother is being clicked
let motherRotationState = 0; // Permanent rotation state (0 = normal, 180 = rotated)

// p5.js setup
function setup() {
    mainCanvas = createCanvas(windowWidth, windowHeight);
    mainCanvas.position(0, 0);
    mainCanvas.style('z-index', '1'); // Put canvas above content to show icon
    mainCanvas.style('position', 'fixed'); // Fixed position
    mainCanvas.style('cursor', 'none'); // Hide default cursor
    background(0); // Black canvas
    
    // Create invisible tracker element for system cursor to follow cursor 80s
    let tracker = document.createElement('div');
    tracker.id = 'cursorTracker';
    tracker.style.position = 'fixed';
    tracker.style.width = '1px';
    tracker.style.height = '1px';
    tracker.style.pointerEvents = 'none';
    tracker.style.zIndex = '9999';
    tracker.style.cursor = 'none';
    document.body.appendChild(tracker);
    
    // Create buffers for grid and distortion
    const bufferPadding = 100; // Extra pixels for distortion sampling
    gridBuffer = createGraphics(width + bufferPadding * 2, height + bufferPadding * 2);
    distortedGridBuffer = createGraphics(width, height);
    needsGridRedraw = true;
    
    // Initialize circle position (30% from left, center)
    circlePos.x = width * 0.3;
    circlePos.y = height / 2;
    // Initialize cursor smoothing to the center
    smoothedMouseX = width / 2;
    smoothedMouseY = height / 2;
    
    // Initialize stage2 flocking system if on stage2
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStage2 = currentPage === 'stage2.html' || currentPage === 'stage2.htm';
    const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
    if (isStage2 && typeof initStage2 === 'function') {
        // Delay initialization to ensure canvas and images are ready
        setTimeout(function() {
            if (typeof initStage2 === 'function') {
                initStage2();
            }
        }, 500); // Increased delay to ensure images are loaded
    }
    
    // Initialize stage3 if on stage3
    if (isStage3 && typeof initStage3 === 'function') {
        // Delay initialization to ensure canvas and images are ready
        setTimeout(function() {
            if (typeof initStage3 === 'function') {
                initStage3();
            }
        }, 500); // Increased delay to ensure images are loaded
    }
    
    // Initialize stageX if on stagex
    const isStageX = currentPage === 'stagex.html' || currentPage === 'stagex.htm';
    if (isStageX && typeof initStageX === 'function') {
        // Delay initialization to ensure canvas is ready
        setTimeout(function() {
            if (typeof initStageX === 'function') {
                initStageX();
            }
        }, 500);
    }
    
    // Initialize stage4 if on stage4
    const isStage4 = currentPage === 'stage4.html' || currentPage === 'stage4.htm';
    if (isStage4 && typeof initStage4 === 'function') {
        // Delay initialization to ensure canvas is ready
        setTimeout(function() {
            if (typeof initStage4 === 'function') {
                initStage4();
            }
        }, 500);
    }
    
    // Initialize ending if on ending
    const isEnding = currentPage === 'ending.html' || currentPage === 'ending.htm';
    if (isEnding && typeof initEnding === 'function') {
        // Delay initialization to ensure canvas is ready
        setTimeout(function() {
            if (typeof initEnding === 'function') {
                initEnding();
            }
        }, 500);
    }
    
    // Load icon image
    iconImage = loadImage('assets/icons/pink.svg', function() {
        console.log('Icon loaded');
        needsGridRedraw = true; // Force grid redraw to include icon
    }, function() {
        console.log('Failed to load icon');
    });
    
    // Load cursor images
    cursorImage = loadImage('assets/icons/cursor 80s.svg', function() {
        console.log('Cursor loaded');
    }, function() {
        console.log('Failed to load cursor');
    });
    
    cursorClickImage = loadImage('assets/icons/cursor 80 click.svg', function() {
        console.log('Click cursor loaded');
    }, function() {
        console.log('Failed to load click cursor');
    });
    
    // Load box images
    blueBoxImage = loadImage('assets/icons/blue box.svg', function() {
        console.log('Blue box loaded');
    }, function() {
        console.log('Failed to load blue box');
    });
    
    pinkBoxImage = loadImage('assets/icons/pink box.svg', function() {
        console.log('Pink box loaded');
    }, function() {
        console.log('Failed to load pink box');
    });
    
    // Load stage1 images
    blueShapeImage = loadImage('assets/icons/blue.svg', function() {
        console.log('Blue shape loaded');
    }, function() {
        console.log('Failed to load blue shape');
    });
    
    yellowShapeImage = loadImage('assets/icons/yellow.svg', function() {
        console.log('Yellow shape loaded');
    }, function() {
        console.log('Failed to load yellow shape');
    });
    
    boxStageImage = loadImage('assets/icons/box stage.svg', function() {
        console.log('Stage box loaded');
    }, function() {
        console.log('Failed to load stage box');
    });
    
    boxSpeakerImage = loadImage('assets/icons/box speaker.svg', function() {
        console.log('Speaker box loaded');
    }, function() {
        console.log('Failed to load speaker box');
    });
    
    boxSpeakerMuteImage = loadImage('assets/icons/box speaker mute.svg', function() {
        console.log('Speaker mute box loaded');
    }, function() {
        console.log('Failed to load speaker mute box');
    });
    
    // Load turntable knob sound using HTML5 Audio
    turntableKnobSound = new Audio('assets/sound/turntable knob.wav');
    turntableKnobSound.preload = 'auto';
    
    // Initialize audio context early
    initAudio();
    
    // Start continuous background noise (rè xuyên suốt) - only for stage3 and stagex
    // Try to start immediately, but may need user interaction for audio context
    const currentPageSetup = window.location.pathname.split('/').pop() || 'index.html';
    const isStage3Setup = currentPageSetup === 'stage3.html' || currentPageSetup === 'stage3.htm';
    const isStageXSetup = currentPageSetup === 'stagex.html' || currentPageSetup === 'stagex.htm';
    
    // Only start noise for stage3 and stagex
    if (isStage3Setup || isStageXSetup) {
        // For stage3, try to start noise immediately
        if (isStage3Setup) {
            // Try to unlock audio and start noise
            unlockAudio();
            if (audioContext && audioContext.state === 'suspended') {
                audioContext.resume().then(() => {
                    startContinuousNoise();
                }).catch(() => {
                    // Will start on first user interaction
                });
            } else {
                startContinuousNoise();
            }
        } else {
            // For stagex, start on first user interaction
            // (Noise will start when user interacts)
        }
    }
    // For other pages (including stage4), don't start continuous noise
    
    // Unlock audio on any user interaction (mouse move, touch, click, etc.)
    // Also start continuous noise for stagex on first interaction
    const unlockEvents = ['mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove', 'keydown', 'keyup'];
    unlockEvents.forEach(eventType => {
        const unlockHandler = () => {
            unlockAudio();
            
            // Start continuous noise for stagex on first interaction
            if (isStageXSetup && !continuousNoiseStarted) {
                startContinuousNoise();
            }
            
            // Remove listener after first unlock
            window.removeEventListener(eventType, unlockHandler);
            if (mainCanvas) mainCanvas.elt.removeEventListener(eventType, unlockHandler);
        };
        window.addEventListener(eventType, unlockHandler, { passive: true });
        if (mainCanvas) mainCanvas.elt.addEventListener(eventType, unlockHandler, { passive: true });
    });
    turntableKnobSound.addEventListener('canplaythrough', function() {
        console.log('Turntable knob sound loaded');
    });
    turntableKnobSound.addEventListener('error', function() {
        console.log('Failed to load turntable knob sound');
    });
    
    // Hide default cursor
    noCursor();
}

function draw() {
    // Ensure continuous noise is running (ONLY for stage3 and stagex)
    if (!continuousNoiseStarted && !isSpeakerMuted) {
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
        const isStageX = currentPage === 'stagex.html' || currentPage === 'stagex.htm';
        if (isStage3 || isStageX) {
            startContinuousNoise();
        }
    }
    
    // Stop continuous noise if not on stage3 or stagex
    if (continuousNoiseStarted) {
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
        const isStageX = currentPage === 'stagex.html' || currentPage === 'stagex.htm';
        if (!isStage3 && !isStageX) {
            stopContinuousNoise();
        }
    }
    
    // Update continuous noise filter based on blue hover (ONLY for stage3)
    const currentPageDraw = window.location.pathname.split('/').pop() || 'index.html';
    const isStage3Draw = currentPageDraw === 'stage3.html' || currentPageDraw === 'stage3.htm';
    if (isStage3Draw) {
        updateContinuousNoise();
    }
    
    // Ensure gridBuffer is properly sized with large padding for distortion
    const bufferPadding = max(width, height) * 0.3; // 30% padding based on screen size
    if (!gridBuffer || !distortedGridBuffer || gridBuffer.width !== width + bufferPadding * 2 || gridBuffer.height !== height + bufferPadding * 2) {
        if (gridBuffer) gridBuffer.remove();
        if (distortedGridBuffer) distortedGridBuffer.remove();
        gridBuffer = createGraphics(width + bufferPadding * 2, height + bufferPadding * 2);
        gridBuffer.smooth(); // Enable anti-aliasing
        distortedGridBuffer = createGraphics(width, height);
        distortedGridBuffer.smooth(); // Enable anti-aliasing
        needsGridRedraw = true;
    }
    
    // Black background
    background(0);
    
    // Force grid redraw in stagex if grid buffers are not initialized
    const currentPageForGrid = window.location.pathname.split('/').pop() || 'index.html';
    const isStageXForGrid = currentPageForGrid === 'stagex.html' || currentPageForGrid === 'stagex.htm';
    if (isStageXForGrid) {
        // Always ensure grid is drawn in stagex
        if (!gridBuffer || !distortedGridBuffer) {
            needsGridRedraw = true;
        }
        // Force redraw on first frame in stagex
        if (typeof frameCount === 'undefined' || frameCount <= 1) {
            needsGridRedraw = true;
        }
    }
    
        // Only redraw grid if needed (cached for performance)
    if (needsGridRedraw) {
        // Draw grid on buffer - extended well beyond screen for distortion sampling
        gridBuffer.background(0);
        gridBuffer.stroke(200); // Light gray color for grid lines
        gridBuffer.strokeWeight(1.5); // Slightly thicker for smoother appearance
        gridBuffer.noFill();
        gridBuffer.smooth(); // Enable anti-aliasing for smoother lines
        
        const cols = 7;
        const rows = 7;
        const cellWidth = width / cols;
        const cellHeight = height / rows;
        
        // Calculate grid center in buffer (where screen center is)
        const screenCenterX = bufferPadding + width / 2;
        const screenCenterY = bufferPadding + height / 2;
        
        // Draw vertical lines - extend throughout entire buffer
        for (let i = -2; i <= cols + 2; i++) {
            const x = screenCenterX + (i - cols/2) * cellWidth;
            gridBuffer.line(x, 0, x, gridBuffer.height);
        }
        
        // Draw horizontal lines - extend throughout entire buffer
        for (let i = -2; i <= rows + 2; i++) {
            const y = screenCenterY + (i - rows/2) * cellHeight;
            gridBuffer.line(0, y, gridBuffer.width, y);
        }
        
        // Don't draw mother icon in grid buffer - will draw separately with hover effects
        
        // Apply CRT pincushion distortion (optimized smooth rendering)
        const distortion = 0.2;
        const centerX = width / 2;
        const centerY = height / 2;
        const pixelStep = 2; // Process in 2x2 blocks for performance, but with smooth interpolation
        
        gridBuffer.loadPixels();
        distortedGridBuffer.loadPixels();
        
        // Process pixels in blocks for better performance
        for (let y = 0; y < height; y += pixelStep) {
            for (let x = 0; x < width; x += pixelStep) {
                const dx = (x - centerX) / centerX;
                const dy = (y - centerY) / centerY;
                const r2 = dx * dx + dy * dy;
                const distortionFactor = 1 + distortion * r2;
                let srcX = bufferPadding + centerX + dx * centerX * distortionFactor;
                let srcY = bufferPadding + centerY + dy * centerY * distortionFactor;
                
                if (srcX >= 0 && srcX < gridBuffer.width - 1 && srcY >= 0 && srcY < gridBuffer.height - 1) {
                    // Bilinear interpolation for smooth sampling
                    const x1 = floor(srcX);
                    const y1 = floor(srcY);
                    const x2 = x1 + 1;
                    const y2 = y1 + 1;
                    const fx = srcX - x1;
                    const fy = srcY - y1;
                    
                    // Get 4 corner pixels
                    const idx11 = (y1 * gridBuffer.width + x1) * 4;
                    const idx12 = (y1 * gridBuffer.width + x2) * 4;
                    const idx21 = (y2 * gridBuffer.width + x1) * 4;
                    const idx22 = (y2 * gridBuffer.width + x2) * 4;
                    
                    // Pre-calculate interpolated color (once per block, not per pixel) - optimized
                    let r = 0, g = 0, b = 0;
                    for (let c = 0; c < 3; c++) {
                        const v11 = gridBuffer.pixels[idx11 + c];
                        const v12 = gridBuffer.pixels[idx12 + c];
                        const v21 = gridBuffer.pixels[idx21 + c];
                        const v22 = gridBuffer.pixels[idx22 + c];
                        
                        const v1 = v11 * (1 - fx) + v12 * fx;
                        const v2 = v21 * (1 - fx) + v22 * fx;
                        const v = v1 * (1 - fy) + v2 * fy;
                        
                        if (c === 0) r = v;
                        else if (c === 1) g = v;
                        else b = v;
                    }
                    
                    // Fill 2x2 block with interpolated color (faster - interpolation done once)
                    for (let oy = 0; oy < pixelStep && y + oy < height; oy++) {
                        for (let ox = 0; ox < pixelStep && x + ox < width; ox++) {
                            const dstIdx = ((y + oy) * width + (x + ox)) * 4;
                            distortedGridBuffer.pixels[dstIdx] = r;
                            distortedGridBuffer.pixels[dstIdx + 1] = g;
                            distortedGridBuffer.pixels[dstIdx + 2] = b;
                            distortedGridBuffer.pixels[dstIdx + 3] = 255;
                        }
                    }
                } else {
                    // Fill black for out of bounds
                    for (let oy = 0; oy < pixelStep && y + oy < height; oy++) {
                        for (let ox = 0; ox < pixelStep && x + ox < width; ox++) {
                            const dstIdx = ((y + oy) * width + (x + ox)) * 4;
                            distortedGridBuffer.pixels[dstIdx] = 0;
                            distortedGridBuffer.pixels[dstIdx + 1] = 0;
                            distortedGridBuffer.pixels[dstIdx + 2] = 0;
                            distortedGridBuffer.pixels[dstIdx + 3] = 255;
                        }
                    }
                }
            }
        }
        
        // Apply glow effect directly to distortedGridBuffer (baked in for performance)
        const glowMaxOpacity = 0.10; // 10% max opacity
        const glowWidth = width * 0.8; // 80% of screen width
        const glowHeight = height * 0.8; // 80% of screen height
        const glowCenterX = width / 2;
        const glowCenterY = height / 2;
        const glowLeft = glowCenterX - glowWidth / 2;
        const glowRight = glowCenterX + glowWidth / 2;
        const glowTop = glowCenterY - glowHeight / 2;
        const glowBottom = glowCenterY + glowHeight / 2;
        
        // Calculate max distance from center to corner (for normalization)
        const maxDistX = glowWidth / 2;
        const maxDistY = glowHeight / 2;
        const maxDistCorner = sqrt(maxDistX * maxDistX + maxDistY * maxDistY);
        
        // Apply glow to grid buffer pixels (only dark pixels - background)
        const stepSize = 2; // Process every 2 pixels for better performance
        for (let y = glowTop; y <= glowBottom; y += stepSize) {
            for (let x = glowLeft; x <= glowRight; x += stepSize) {
                // Calculate distance from center (rectangular distance)
                const dx = abs(x - glowCenterX);
                const dy = abs(y - glowCenterY);
                
                // Normalize distances
                const normDistX = min(dx / maxDistX, 1);
                const normDistY = min(dy / maxDistY, 1);
                
                // Use max of X and Y distance for rectangular fade
                const rectDist = max(normDistX, normDistY);
                
                // Calculate distance to nearest corner (for corner darkening)
                const distToCornerX = maxDistX - dx;
                const distToCornerY = maxDistY - dy;
                const cornerDist = sqrt(distToCornerX * distToCornerX + distToCornerY * distToCornerY);
                const normCornerDist = min(cornerDist / maxDistCorner, 1);
                
                // Combine: fade from center, darker at corners
                const centerFade = 1 - rectDist; // 1 at center, 0 at edges
                const cornerDarken = normCornerDist; // 1 at corners, 0 at center
                const opacity = centerFade * (1 - cornerDarken * 0.7) * glowMaxOpacity;
                
                const idx = (y * width + x) * 4;
                const r = distortedGridBuffer.pixels[idx];
                const g = distortedGridBuffer.pixels[idx + 1];
                const b = distortedGridBuffer.pixels[idx + 2];
                
                // Only apply glow to dark pixels (background), don't affect bright grid lines
                const brightness = (r + g + b) / 3;
                if (brightness < 50) { // Only affect very dark pixels (background)
                    const glowValue = opacity * 255;
                    distortedGridBuffer.pixels[idx] = min(r + glowValue, 255);     // R
                    distortedGridBuffer.pixels[idx + 1] = min(g + glowValue, 255); // G
                    distortedGridBuffer.pixels[idx + 2] = min(b + glowValue, 255); // B
                }
            }
        }
        
        distortedGridBuffer.updatePixels();
        needsGridRedraw = false;
    }
    
    // Draw cached distorted grid with glow already applied
    // Always draw grid (even if empty, to ensure it's visible)
    if (distortedGridBuffer) {
    image(distortedGridBuffer, 0, 0);
    } else {
        // Fallback: draw simple grid if buffer not ready
        stroke(200);
        strokeWeight(1);
        noFill();
        const cols = 7;
        const rows = 7;
        const cellWidth = width / cols;
        const cellHeight = height / rows;
        for (let i = 0; i <= cols; i++) {
            line(i * cellWidth, 0, i * cellWidth, height);
        }
        for (let i = 0; i <= rows; i++) {
            line(0, i * cellHeight, width, i * cellHeight);
        }
    }
    
    // Define constants for mouse detection (same as distortion)
    const distortion = 0.2;
    const centerX = width / 2;
    const centerY = height / 2;
    
    // Check if we're on stage1.html, stage2.html, stage3.html, stagex.html, or stage4.html
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStage1 = currentPage === 'stage1.html' || currentPage === 'stage1.htm';
    const isStage2 = currentPage === 'stage2.html' || currentPage === 'stage2.htm';
    const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
    const isStageX = currentPage === 'stagex.html' || currentPage === 'stagex.htm';
    const isStageXPage = isStageX; // Alias for consistency with other code
    const isStage4 = currentPage === 'stage4.html' || currentPage === 'stage4.htm';
    const isStage4Page = isStage4; // Alias for consistency with other code
    const isEnding = currentPage === 'ending.html' || currentPage === 'ending.htm';
    const isEndingPage = isEnding; // Alias for consistency with other code

    // Read native mouse once, update virtual cursor (stage-aware, right half slows)
    let nativeMouseX = mouseX;
    let nativeMouseY = mouseY;
    // Lock cursor at center until babies transformed
    const isStage2Locked = isStage2 && stage2CursorLocked;
    if (isStage2Locked) {
        nativeMouseX = width / 2;
        nativeMouseY = height / 2;
    }
    const slowZone = isStage2 && !isStage2Locked && nativeMouseX >= width / 2;
    virtualCursor.update(nativeMouseX, nativeMouseY, { enable: slowZone });
    
    if (isStage1 || isStage2 || isStage3) {
        // Stage 1: Show grid, shapes, and UI elements
        push();
        
        // Draw "STAGE 1: EXPLORE" box in top-left
        if (boxStageImage && boxStageImage.width > 0) {
            const stageBoxWidth = 300;
            const stageBoxHeight = 60;
            const stageBoxX = 20;
            const stageBoxY = 20;
            image(boxStageImage, stageBoxX, stageBoxY, stageBoxWidth, stageBoxHeight);
            
            // Draw text "STAGE 1: EXPLORE" inside the box
            push();
            textFont('VT323');
            textAlign(CENTER, CENTER);
            textSize(40);
            
            let stageText = "STAGE 1: EXPLORE";
            if (isStage2) {
                stageText = "STAGE 2: STRUGGLE";
            } else if (isStage3) {
                stageText = "STAGE 3: COLLAPSE";
            }
            const stageTextX = stageBoxX + stageBoxWidth / 2;
            const stageTextY = stageBoxY + stageBoxHeight / 2;
            
            // Add shake for stage3
            let stageTextShakeX = 0;
            let stageTextShakeY = 0;
            if (isStage3) {
                if (typeof getStage3ShakeOffset === 'function') {
                    const stage3Shake = getStage3ShakeOffset();
                    stageTextShakeX = stage3Shake.x;
                    stageTextShakeY = stage3Shake.y;
                } else {
                    // Fallback if function not available
                    const shakeIntensity = 2;
                    const shakeSpeed = 25;
                    const t = millis() * 0.001;
                    stageTextShakeX = sin(TWO_PI * shakeSpeed * t) * shakeIntensity;
                    stageTextShakeY = cos(TWO_PI * shakeSpeed * t * 1.3) * shakeIntensity;
                }
            }
            
            // Check if mouse is over text (account for shake)
            const textW = textWidth(stageText);
            const textH = textAscent() + textDescent();
            const textLeft = stageTextX - textW / 2;
            const textRight = stageTextX + textW / 2;
            const textTop = stageTextY - textH / 2;
            const textBottom = stageTextY + textH / 2;
            
            const wasHoveringStageText = isHoveringStageText;
            isHoveringStageText = (mouseX >= textLeft && mouseX <= textRight &&
                                  mouseY >= textTop && mouseY <= textBottom);
            
            // Read text when hovering
            if (isHoveringStageText && !wasHoveringStageText && !stageTextSpoken) {
                speakText(stageText);
                stageTextSpoken = true;
            } else if (!isHoveringStageText && wasHoveringStageText) {
                stageTextSpoken = false; // Reset when unhovering
            }
            
            fill(0); // Black text
            noStroke();
            text(stageText, stageTextX + stageTextShakeX, stageTextY + stageTextShakeY);
            pop();
        }
        
        // Draw speaker icon in top-right (with click to toggle mute)
        const speakerSize = 50;
        const speakerX = width - speakerSize - 20;
        const speakerY = 20;
        
        // Check for click on speaker icon
        if (mouseIsPressed && mouseX >= speakerX && mouseX <= speakerX + speakerSize &&
            mouseY >= speakerY && mouseY <= speakerY + speakerSize && !speakerClickHandled) {
            const wasMuted = isSpeakerMuted;
            isSpeakerMuted = !isSpeakerMuted; // Toggle mute state
            
            // Save mute state to localStorage (persist across pages)
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('speakerMuted', isSpeakerMuted.toString());
            }
            
            // Stop all sounds when muting
            if (isSpeakerMuted) {
                // Stop turntable knob sound
                if (turntableKnobSound) {
                    turntableKnobSound.pause();
                    turntableKnobSound.currentTime = 0;
                }
                // Stop speech synthesis
                if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                }
                // Stop voice noise
                stopVoiceNoise();
                // Stop continuous noise
                stopContinuousNoise();
            } else if (wasMuted) {
                // Restart continuous noise when unmuted (ONLY for stage3 and stagex)
                const currentPage = window.location.pathname.split('/').pop() || 'index.html';
                const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
                const isStageX = currentPage === 'stagex.html' || currentPage === 'stagex.htm';
                if (isStage3 || isStageX) {
                    startContinuousNoise();
                }
                // When unmuting (changing from mute to speaker), play turntable knob sound
                // Play directly without checking mute state
                if (turntableKnobSound) {
                    turntableKnobSound.currentTime = 0;
                    turntableKnobSound.play().catch(function(error) {
                        console.log('Error playing sound:', error);
                    });
                }
            }
            
            speakerClickHandled = true;
        } else if (!mouseIsPressed) {
            speakerClickHandled = false;
        }
        
        // Draw speaker or mute icon based on state
        if (isSpeakerMuted && boxSpeakerMuteImage && boxSpeakerMuteImage.width > 0) {
            image(boxSpeakerMuteImage, speakerX, speakerY, speakerSize, speakerSize);
        } else if (boxSpeakerImage && boxSpeakerImage.width > 0) {
            image(boxSpeakerImage, speakerX, speakerY, speakerSize, speakerSize);
        }
        
        // Stage 1 only: Blue shape in upper-left quadrant with hover and click animation
        if (!isStage2 && blueShapeImage && blueShapeImage.width > 0) {
            const shapeSize = min(width, height) * 0.25;
            const blueX = width * 0.25 - shapeSize / 2;
            const blueY = height * 0.25 - shapeSize / 2;
            const blueCenterX = blueX + shapeSize / 2;
            const blueCenterY = blueY + shapeSize / 2;
            
            // Check if mouse is over blue shape
            const wasHoveringBlue = isHoveringBlueShape;
            isHoveringBlueShape = (mouseX >= blueX && mouseX <= blueX + shapeSize &&
                                  mouseY >= blueY && mouseY <= blueY + shapeSize);
            
            // Update hover animation
            if (isHoveringBlueShape && !wasHoveringBlue) {
                blueShapeHoverStartTime = millis();
                playCNote(); // Play C note on hover (not piano)
            } else if (!isHoveringBlueShape && wasHoveringBlue) {
                blueShapeHoverStartTime = millis();
            }
            
            // Animate hover progress
            const hoverDuration = 300;
            if (isHoveringBlueShape) {
                blueShapeHoverProgress = min((millis() - blueShapeHoverStartTime) / hoverDuration, 1);
            } else {
                blueShapeHoverProgress = max(1 - (millis() - blueShapeHoverStartTime) / hoverDuration, 0);
            }
            
            // Check for click on blue shape
            if (mouseIsPressed && isHoveringBlueShape && !blueShapeClickHandled && !isFadingOut) {
                // Play turntable knob sound + C4 + G4 (same octave, harmonizing notes)
                playTurntableKnobSound();
                playCNote(); // Play C4 note
                playLowPianoNote(); // Play G4 piano note as accompaniment (higher, same octave)
                blueShapeClickHandled = true;
                // Start fade out and navigate to stage2
                isFadingOut = true;
                fadeOutStartTime = millis();
                hasNavigated = false;
            } else if (!mouseIsPressed) {
                blueShapeClickHandled = false;
            }
            
            // Animate click shake effect for blue shape
            const blueClickDuration = 300;
            if (isBlueShapeClicking) {
                const elapsed = millis() - blueShapeClickStartTime;
                blueShapeClickProgress = min(elapsed / blueClickDuration, 1);
                if (blueShapeClickProgress >= 1) {
                    isBlueShapeClicking = false;
                    blueShapeClickProgress = 0;
                }
            }
            
            // Draw blue shape with animation - shake/vibrate effect instead of rotation
            push();
            translate(blueCenterX, blueCenterY);
            const zoomAmount = 1 + (blueShapeHoverProgress * 0.15); // 15% zoom on hover
            scale(zoomAmount);
            
            // Shake/vibrate effect - gentle on hover, strong on click
            let shakeX = 0;
            let shakeY = 0;
            
            if (isBlueShapeClicking) {
                // Strong shake on click
                const shakeIntensity = 4 * (1 - blueShapeClickProgress); // Strong shake, fades out
                const shakeSpeed = 20; // Faster shake speed for click
                shakeX = sin(millis() / shakeSpeed) * shakeIntensity;
                shakeY = cos(millis() / shakeSpeed * 1.3) * shakeIntensity;
            } else if (isHoveringBlueShape) {
                // Gentle shake when hovering (only for 1.5 seconds)
                const hoverElapsed = millis() - blueShapeHoverStartTime;
                const shakeDuration = 1500; // 1.5 seconds
                if (hoverElapsed <= shakeDuration) {
                    // Calculate shake intensity that fades out as we approach 1.5 seconds
                    const shakeProgress = hoverElapsed / shakeDuration;
                    const shakeIntensity = 0.8 * (1 - shakeProgress); // Gentle shake (reduced from 1.5)
                    const shakeSpeed = 30; // Shake speed
                    shakeX = sin(millis() / shakeSpeed) * shakeIntensity;
                    shakeY = cos(millis() / shakeSpeed * 1.3) * shakeIntensity;
                }
            }
            
            if (shakeX !== 0 || shakeY !== 0) {
                translate(shakeX, shakeY);
            }
            
            // Calculate aspect ratio from original SVG
            const blueAspectRatio = blueShapeImage.width / blueShapeImage.height;
            const blueDrawWidth = shapeSize * blueAspectRatio;
            const blueDrawHeight = shapeSize;
            
            imageMode(CENTER);
            image(blueShapeImage, 0, 0, blueDrawWidth, blueDrawHeight);
            imageMode(CORNER);
            pop();
        }
        
        // Stage 1 only: Mother icon (pink) in upper-right quadrant with hover and click animation
        // Skip in stage2 and stage3
        if (!isStage2 && !isStage3 && iconImage && iconImage.width > 0) {
            const shapeSize = min(width, height) * 0.25;
            const motherX = width * 0.75 - shapeSize / 2;
            const motherY = height * 0.25 - shapeSize / 2;
            const motherCenterX = motherX + shapeSize / 2;
            const motherCenterY = motherY + shapeSize / 2;
            
            // Check if mouse is over mother icon (accounting for distortion)
            const mouseDx = (mouseX - centerX) / centerX;
            const mouseDy = (mouseY - centerY) / centerY;
            const mouseR2 = mouseDx * mouseDx + mouseDy * mouseDy;
            const mouseDistortionFactor = 1 + distortion * mouseR2;
            const distortedMouseX = centerX + mouseDx * centerX * mouseDistortionFactor;
            const distortedMouseY = centerY + mouseDy * centerY * mouseDistortionFactor;
            
            const wasHoveringMother = isHoveringMother;
            isHoveringMother = (distortedMouseX >= motherX && distortedMouseX <= motherX + shapeSize &&
                               distortedMouseY >= motherY && distortedMouseY <= motherY + shapeSize);
            
            // Update hover animation
            if (isHoveringMother && !wasHoveringMother) {
                motherHoverStartTime = millis();
                // Only play sound when not rotated
                if (motherRotationState === 0 && typeof mouseEnteredIcon === 'function') {
                    mouseEnteredIcon(); // Play sound on hover
                }
            } else if (!isHoveringMother && wasHoveringMother) {
                motherHoverStartTime = millis();
            }
            
            // Animate hover progress - only when not rotated
            const hoverDuration = 300;
            if (motherRotationState === 0) {
                // Only animate hover when in original state
                if (isHoveringMother && !isMotherClicking) {
                    motherHoverProgress = min((millis() - motherHoverStartTime) / hoverDuration, 1);
                } else if (!isHoveringMother && !isMotherClicking) {
                    motherHoverProgress = max(1 - (millis() - motherHoverStartTime) / hoverDuration, 0);
                }
            } else {
                // When rotated, disable hover animation
                motherHoverProgress = 0;
            }
            
            // Check for click on mother icon - play sound on every click
            if (mouseIsPressed && isHoveringMother && !isFadingOut) {
                // Play turntable knob sound + F note + C piano note on every click
                if (!motherClickHandled) {
                    playTurntableKnobSound();
                    playPianoNote(); // Add C piano note as accompaniment
                    motherClickHandled = true;
                    // Start fade out and navigate to stage2
                    isFadingOut = true;
                    fadeOutStartTime = millis();
                    hasNavigated = false;
                }
            } else if (!mouseIsPressed) {
                motherClickHandled = false;
            }
            
            // Animate click rotation effect
            const clickDuration = 600; // 600ms for slower, smoother animation
            if (isMotherClicking) {
                const elapsed = millis() - motherClickStartTime;
                motherClickProgress = min(elapsed / clickDuration, 1);
                
                // When animation completes, set rotation state immediately
                if (motherClickProgress >= 1) {
                    motherRotationState = 180; // Set rotation state first to avoid jump
                    isMotherClicking = false;
                    motherClickProgress = 0;
                    // Reset hover progress to prevent any hover effects
                    motherHoverProgress = 0;
                }
            }
            
            // Calculate combined animation (hover + click)
            let finalZoom, finalRotation;
            
            if (isMotherClicking) {
                // During click animation: only rotation, no hover effects to avoid jump
                finalZoom = 1; // No zoom during click
                const rotationProgress = motherClickProgress; // Linear progress for smooth rotation
                finalRotation = rotationProgress * 180; // Animate from 0 to 180 smoothly
            } else if (motherRotationState === 180) {
                // After rotation: maintain 180 degrees, no hover effects
                finalZoom = 1;
                finalRotation = 180;
            } else {
                // Normal state: apply hover effects
                finalZoom = 1 + (motherHoverProgress * 0.15); // Base hover zoom
                finalRotation = motherHoverProgress * 45; // Base hover rotation
            }
            
            // Draw mother icon with animation and glow on click
            push();
            translate(motherCenterX, motherCenterY);
            
            // Add glow effect when clicking
            if (isMotherClicking) {
                const glowIntensity = motherClickProgress < 0.5 ? motherClickProgress * 2 : (1 - motherClickProgress) * 2;
                drawingContext.shadowBlur = 20 * glowIntensity;
                drawingContext.shadowColor = `rgba(242, 53, 141, ${0.8 * glowIntensity})`; // Pink glow matching icon color
            } else {
                drawingContext.shadowBlur = 0;
                drawingContext.shadowColor = 'transparent';
            }
            
            scale(finalZoom);
            rotate(radians(finalRotation));
            
            // Calculate aspect ratio from original SVG
            const iconAspectRatio = iconImage.width / iconImage.height;
            const iconDrawWidth = shapeSize * iconAspectRatio;
            const iconDrawHeight = shapeSize;
            
            imageMode(CENTER);
            image(iconImage, 0, 0, iconDrawWidth, iconDrawHeight);
            imageMode(CORNER);
            
            // Reset shadow
            drawingContext.shadowBlur = 0;
            drawingContext.shadowColor = 'transparent';
            pop();
        }
        
        // Stage 1 only: Yellow shape in lower-right quadrant with hover and click animation
        // Skip in stage2 and stage3
        if (!isStage2 && !isStage3 && yellowShapeImage && yellowShapeImage.width > 0) {
            const shapeSize = min(width, height) * 0.25;
            const yellowX = width * 0.75 - shapeSize / 2;
            const yellowY = height * 0.75 - shapeSize / 2;
            const yellowCenterX = yellowX + shapeSize / 2;
            const yellowCenterY = yellowY + shapeSize / 2;
            
            // Check if mouse is over yellow shape
            const wasHoveringYellow = isHoveringYellowShape;
            isHoveringYellowShape = (mouseX >= yellowX && mouseX <= yellowX + shapeSize &&
                                    mouseY >= yellowY && mouseY <= yellowY + shapeSize);
            
            // Update hover animation
            if (isHoveringYellowShape && !wasHoveringYellow) {
                yellowShapeHoverStartTime = millis();
                playBNote(); // Play B note on hover
            } else if (!isHoveringYellowShape && wasHoveringYellow) {
                yellowShapeHoverStartTime = millis();
            }
            
            // Animate hover progress
            const hoverDuration = 300;
            if (isHoveringYellowShape) {
                yellowShapeHoverProgress = min((millis() - yellowShapeHoverStartTime) / hoverDuration, 1);
            } else {
                yellowShapeHoverProgress = max(1 - (millis() - yellowShapeHoverStartTime) / hoverDuration, 0);
            }
            
            // Check for click on yellow shape
            if (mouseIsPressed && isHoveringYellowShape && !yellowShapeClickHandled && !isFadingOut) {
                // Play turntable knob sound + B note + piano accompaniment
                playTurntableKnobSound();
                playBNote(); // Play B note
                playHighPianoNote(); // Add low piano note (B4, harmonizes with B6) as accompaniment
                yellowShapeClickHandled = true;
                // Start fade out and navigate to stage2
                isFadingOut = true;
                fadeOutStartTime = millis();
                hasNavigated = false;
            } else if (!mouseIsPressed) {
                yellowShapeClickHandled = false;
            }
            
            // Animate click zoom effect for yellow shape
            const yellowClickDuration = 300;
            if (isYellowShapeClicking) {
                const elapsed = millis() - yellowShapeClickStartTime;
                yellowShapeClickProgress = min(elapsed / yellowClickDuration, 1);
                if (yellowShapeClickProgress >= 1) {
                    isYellowShapeClicking = false;
                    yellowShapeClickProgress = 0;
                }
            }
            
            // Draw yellow shape with animation - gentle zoom in/out on hover, strong zoom on click
            push();
            translate(yellowCenterX, yellowCenterY);
            
            let zoomAmount = 1;
            
            // Strong zoom on click
            if (isYellowShapeClicking) {
                const clickZoom = 1 + (yellowShapeClickProgress * 0.4); // 40% zoom on click (strong)
                zoomAmount = clickZoom;
            } else if (isHoveringYellowShape) {
                // Gentle zoom in/out animation when hovering (only for 1.5 seconds)
                const hoverElapsed = millis() - yellowShapeHoverStartTime;
                const zoomDuration = 1500; // 1.5 seconds
                if (hoverElapsed <= zoomDuration) {
                    // Fast zoom in/out cycle (multiple cycles in 1.5 seconds)
                    const cyclesPerSecond = 4; // 4 cycles per second = very fast
                    const totalCycles = (hoverElapsed / 1000) * cyclesPerSecond;
                    const cycleProgress = totalCycles % 1; // 0 to 1 for each cycle
                    // Zoom in and out: 0 -> 1 -> 0
                    const zoomCycle = cycleProgress < 0.5 
                        ? cycleProgress * 2  // 0 to 1 (zoom in)
                        : (1 - cycleProgress) * 2; // 1 to 0 (zoom out)
                    zoomAmount = 1 + (zoomCycle * 0.1); // 10% zoom range (gentle)
                } else {
                    // After 1.5 seconds, return to normal
                    zoomAmount = 1;
                }
            }
            
            scale(zoomAmount);
            
            // Calculate aspect ratio from original SVG
            const yellowAspectRatio = yellowShapeImage.width / yellowShapeImage.height;
            const yellowDrawWidth = shapeSize * yellowAspectRatio;
            const yellowDrawHeight = shapeSize;
            
            imageMode(CENTER);
            image(yellowShapeImage, 0, 0, yellowDrawWidth, yellowDrawHeight);
            imageMode(CORNER);
            pop();
        }
        
        // Draw "Choose one." text centered below shapes - only for stage1
        if (!isStage2) {
        const chooseTextY = height * 0.6;
        const chooseTextX = width / 2;
        const chooseText = "Choose one.";
        
        // Check if mouse is over "Choose one." text
        push();
        textFont('VT323');
        textSize(48);
        textAlign(CENTER, CENTER);
        const chooseTextW = textWidth(chooseText);
        const chooseTextH = textAscent() + textDescent();
        const chooseTextLeft = chooseTextX - chooseTextW / 2;
        const chooseTextRight = chooseTextX + chooseTextW / 2;
        const chooseTextTop = chooseTextY - chooseTextH / 2;
        const chooseTextBottom = chooseTextY + chooseTextH / 2;
        
        const wasHoveringChooseText = isHoveringChooseText;
        isHoveringChooseText = (mouseX >= chooseTextLeft && mouseX <= chooseTextRight &&
                               mouseY >= chooseTextTop && mouseY <= chooseTextBottom);
        
        // Read text when hovering
        if (isHoveringChooseText && !wasHoveringChooseText && !chooseTextSpoken) {
            speakText(chooseText);
            chooseTextSpoken = true;
        } else if (!isHoveringChooseText && wasHoveringChooseText) {
            chooseTextSpoken = false; // Reset when unhovering
        }
        pop();
        
        drawTextWithGlow(chooseText, chooseTextX, chooseTextY,
                         [255, 255, 255], // White fill
                         [255, 255, 255], // White glow
                         48, 'VT323', 0, CENTER);
        }
        
        // Stage 2 and Stage 3: Draw color groups and flocking babies
        const currentPageStage = window.location.pathname.split('/').pop() || 'index.html';
        const isStage2Page = currentPageStage === 'stage2.html' || currentPageStage === 'stage2.htm';
        const isStage3Page = currentPageStage === 'stage3.html' || currentPageStage === 'stage3.htm';
        if (isStage2Page || isStage3Page) {
            // Apply screen shake effect (translate entire canvas) - only in stage2, not stage3
            let screenShakeOffset = { x: 0, y: 0 };
            if (!isStage3Page && typeof getScreenShakeOffsetStage2 === 'function') {
                screenShakeOffset = getScreenShakeOffsetStage2();
            }
            
            // Add shake effect for stage3 (everything shakes)
            let stage3ShakeOffset = { x: 0, y: 0 };
            if (isStage3Page && typeof getStage3ShakeOffset === 'function') {
                stage3ShakeOffset = getStage3ShakeOffset();
            }
            
            // Add intense glitch offset if active (when clicking blue in stage3)
            let stage3IntenseGlitchOffset = { x: 0, y: 0 };
            if (isStage3Page && typeof getStage3IntenseGlitchOffset === 'function') {
                stage3IntenseGlitchOffset = getStage3IntenseGlitchOffset();
            }
            
            push();
            translate(screenShakeOffset.x + stage3ShakeOffset.x + stage3IntenseGlitchOffset.x, 
                     screenShakeOffset.y + stage3ShakeOffset.y + stage3IntenseGlitchOffset.y);
            
            // Draw color groups (blue, pink, yellow) first - so babies can be drawn on top
            try {
                if (typeof drawColorGroups === 'function') {
                    drawColorGroups();
                }
            } catch (e) {
                console.error('Error in drawColorGroups:', e);
            }
            
            // Update and draw babies with flocking behavior (draw after shapes so babies appear on top)
            // In stage3, draw babies AFTER blue overlay (so they appear on top)
            if (!isStage3Page) {
                // Stage2: draw babies before overlay
                try {
                    if (typeof updateAndDrawBabies === 'function') {
                        updateAndDrawBabies();
                    }
                } catch (e) {
                    console.error('Error in updateAndDrawBabies:', e);
                }
            }
            
            pop(); // End screen shake translation
            
            // In stage3, add blue background overlay (70% opacity) and glitch effect - after everything
            if (isStage3Page) {
                // Apply shake to ALL stage3 elements (overlay, pink/yellow, babies, blue)
                push();
                translate(stage3ShakeOffset.x + stage3IntenseGlitchOffset.x, 
                         stage3ShakeOffset.y + stage3IntenseGlitchOffset.y);
                
                // Blue background overlay
                if (typeof drawStage3BlueOverlay === 'function') {
                    drawStage3BlueOverlay();
                }
                
                // Draw pink and yellow SVG (static, no animation) - after overlay, before babies
                try {
                    if (typeof drawStage3PinkYellow === 'function') {
                        drawStage3PinkYellow();
                    }
                } catch (e) {
                    console.error('Error in drawStage3PinkYellow:', e);
                }
                
                // Draw "System: Overload" text above babies
                const stage3TextY = height * 0.3; // Position above babies
                const stage3TextX = width / 2;
                const stage3Text = "System: Overload";
                
                // Check if hovering over text for voice reading
                push();
                textFont('VT323');
                textSize(48);
                textAlign(CENTER, CENTER);
                const stage3TextW = textWidth(stage3Text);
                const stage3TextH = textAscent() + textDescent();
                const stage3TextLeft = stage3TextX - stage3TextW / 2;
                const stage3TextRight = stage3TextX + stage3TextW / 2;
                const stage3TextTop = stage3TextY - stage3TextH / 2;
                const stage3TextBottom = stage3TextY + stage3TextH / 2;
                
                // Use virtualCursor for stage3
                const logicX = typeof virtualCursor !== 'undefined' ? virtualCursor.x : mouseX;
                const logicY = typeof virtualCursor !== 'undefined' ? virtualCursor.y : mouseY;
                const isHoveringStage3Text = (logicX >= stage3TextLeft && logicX <= stage3TextRight &&
                                            logicY >= stage3TextTop && logicY <= stage3TextBottom);
                
                // Read text when hovering (use separate state for stage3 text)
                const wasHoveringStage3Text = typeof window.wasHoveringStage3Text !== 'undefined' ? window.wasHoveringStage3Text : false;
                const stage3TextSpoken = typeof window.stage3TextSpoken !== 'undefined' ? window.stage3TextSpoken : false;
                
                if (isHoveringStage3Text && !wasHoveringStage3Text && !stage3TextSpoken) {
                    if (typeof speakText === 'function') {
                        speakText(stage3Text);
                    }
                    window.stage3TextSpoken = true;
                } else if (!isHoveringStage3Text && wasHoveringStage3Text) {
                    window.stage3TextSpoken = false; // Reset when unhovering
                }
                window.wasHoveringStage3Text = isHoveringStage3Text;
                pop();
                
                // Draw text with glow and glitch effect
                push();
                // Apply glitch offset (random RGB channel shift)
                if (random() < 0.15) { // 15% chance for glitch per frame
                    const glitchOffset = random(-2, 2);
                    // Draw RGB channel shift for glitch effect
                    push();
                    tint(255, 0, 0, 150); // Red channel
                    translate(glitchOffset, 0);
                    if (typeof drawTextWithGlow === 'function') {
                        drawTextWithGlow(stage3Text, stage3TextX, stage3TextY,
                                         [255, 0, 0], // Red fill
                                         [255, 0, 0], // Red glow
                                         48, 'VT323', 0, CENTER);
                    }
                    pop();
                    
                    push();
                    tint(0, 0, 255, 150); // Blue channel
                    translate(-glitchOffset, 0);
                    if (typeof drawTextWithGlow === 'function') {
                        drawTextWithGlow(stage3Text, stage3TextX, stage3TextY,
                                         [0, 0, 255], // Blue fill
                                         [0, 0, 255], // Blue glow
                                         48, 'VT323', 0, CENTER);
                    }
                    pop();
                }
                
                // Main text with glow
                noTint();
                if (typeof drawTextWithGlow === 'function') {
                    drawTextWithGlow(stage3Text, stage3TextX, stage3TextY,
                                     [255, 255, 255], // White fill
                                     [255, 255, 255], // White glow
                                     48, 'VT323', 0, CENTER);
                }
                pop();
                
                // Draw babies AFTER blue overlay and pink/yellow
                try {
                    if (typeof drawStage3Babies === 'function') {
                        drawStage3Babies();
                    }
                } catch (e) {
                    console.error('Error in drawStage3Babies:', e);
                }
                
                // Draw blue shape AFTER babies (so it appears on top)
                try {
                    if (typeof drawColorGroups === 'function') {
                        drawColorGroups(); // This will only draw blue in stage3
                    }
                } catch (e) {
                    console.error('Error in drawColorGroups (stage3):', e);
                }
                
                pop(); // End stage3 shake translation
                
                // Intense glitch effect (when clicking blue)
                if (typeof applyStage3IntenseGlitch === 'function') {
                    applyStage3IntenseGlitch();
                }
                
                // Normal glitch effect (lightweight, performance-optimized) - only if not in intense glitch mode
                if (typeof applyGlitchEffectStage3 === 'function' && typeof stage3IntenseGlitchActive !== 'undefined' && !stage3IntenseGlitchActive) {
                    applyGlitchEffectStage3();
                }
                
                // Fade out overlay (black fade when clicking blue)
                if (typeof drawStage3FadeOut === 'function') {
                    drawStage3FadeOut();
                }
            }
        }
        
        // Check if all babies have transformed (or if stage3 - always show state) - only for stage2/stage3
        if (isStage2Page || isStage3Page) {
            let allBabiesTransformed = false;
            if (isStage3Page) {
                // In stage3, always show as if all babies transformed (state after click)
                allBabiesTransformed = true;
                stage2CursorLocked = false; // Don't lock cursor in stage3
                if (stage2BlueOverlayStartTime === null) {
                    stage2BlueOverlayStartTime = millis() - 2000; // Start overlay immediately
                }
            } else if (typeof babies !== 'undefined' && babies.length > 0) {
                allBabiesTransformed = babies.every(baby => baby.hasTransformed);
            }
            
            // Unlock cursor once all circles have turned into babies (stage2 only)
            if (allBabiesTransformed && !isStage3Page) {
                stage2CursorLocked = false;
                if (stage2BlueOverlayStartTime === null) {
                    stage2BlueOverlayStartTime = millis();
                }
            } else if (!isStage3Page) {
                // Reset if we ever go back (safety) - only for stage2
                stage2BlueOverlayStartTime = null;
            }
            
            // After all circles have turned into babies, tint screen with blue overlay (~20%) and fade in (only in stage2, not stage3)
            if (!isStage3Page && allBabiesTransformed && stage2BlueOverlayStartTime !== null) {
                const overlayDuration = 2000; // 2 seconds fade-in
                const t = millis() - stage2BlueOverlayStartTime;
                const progress = constrain(t / overlayDuration, 0, 1);
                const maxAlpha = 0.2 * 255; // target 20%
                const currentAlpha = maxAlpha * progress;
                push();
                noStroke();
                fill(7, 109, 242, currentAlpha); // blue with animated opacity
                rect(0, 0, width, height);
        pop();
            }
            
            // Fade out screen when clicking blue shape (during baby spawning) - fade to blue (only in stage2, not stage3)
            if (!isStage3Page && typeof isScreenFadingOutStage2 !== 'undefined' && isScreenFadingOutStage2 && typeof screenFadeOutStartTimeStage2 !== 'undefined' && screenFadeOutStartTimeStage2 > 0) {
                const fadeOutDuration = 2000; // 2 seconds fade out
                const elapsed = millis() - screenFadeOutStartTimeStage2;
                const progress = constrain(elapsed / fadeOutDuration, 0, 1);
                const fadeAlpha = 255 * progress; // Fade from 0 to 255 (blue)
                
                push();
                noStroke();
                fill(7, 109, 242, fadeAlpha); // Blue fade out (same color as blueGroup)
                rect(0, 0, width, height);
                pop();
                
                // When fade out completes, change text state and wait 3 seconds before navigation
                if (progress >= 1) {
                    if (stage2FadeCompleteTime === null) {
                        stage2FadeCompleteTime = millis();
                        stage2TextState = 'fadeComplete';
                    }
                    
                    // Wait 3 seconds after fade complete before navigating
                    const timeSinceFadeComplete = millis() - stage2FadeCompleteTime;
                    if (timeSinceFadeComplete >= 3000) {
                        // Navigate to stage3.html after 3 seconds
                        window.location.href = 'stage3.html';
                    }
                }
            }
            
            
            // Draw text as soon as circles are spawned (stage2 only)
            // Text states: normal -> clicked -> fadeComplete
            if (isStage2Page && typeof babies !== 'undefined' && babies.length > 0) {
                const chooseTextY = height * 0.6;
                const chooseTextX = width / 2;
                
                // Use virtualCursor for stage2
                const logicX = typeof virtualCursor !== 'undefined' ? virtualCursor.x : mouseX;
                const logicY = typeof virtualCursor !== 'undefined' ? virtualCursor.y : mouseY;
                
                // Determine text based on state
                let chooseText;
                if (stage2TextState === 'clicked') {
                    // When clicked, show "System stress increased" with shake
                    chooseText = "System stress increased";
                } else if (stage2TextState === 'fadeComplete') {
                    // After fade out, show "Diversity level: critical"
                    chooseText = "Diversity level: critical";
                } else {
                    // Normal state: based on cursor position
                    const isCursorLocked = typeof stage2CursorLocked !== 'undefined' && stage2CursorLocked;
                    if (isCursorLocked) {
                        chooseText = "Multiple agents detected.";
                    } else {
                        const isInRightHalf = logicX > width / 2;
                        chooseText = isInRightHalf ? "External force detected." : "Choose one.";
                    }
                }
                
                // Calculate shake offset for text (only when clicked state)
                if (stage2TextState === 'clicked') {
                    const shakeIntensity = 3;
                    const shakeSpeed = 20;
                    const currentMillis = millis();
                    stage2TextShakeOffset.x = sin(currentMillis / shakeSpeed) * shakeIntensity;
                    stage2TextShakeOffset.y = cos(currentMillis / shakeSpeed * 1.3) * shakeIntensity;
                } else {
                    stage2TextShakeOffset.x = 0;
                    stage2TextShakeOffset.y = 0;
                }
                
                // Check if mouse is over text
                push();
                textFont('VT323');
                textSize(48);
                textAlign(CENTER, CENTER);
                const chooseTextW = textWidth(chooseText);
                const chooseTextH = textAscent() + textDescent();
                const chooseTextLeft = chooseTextX - chooseTextW / 2;
                const chooseTextRight = chooseTextX + chooseTextW / 2;
                const chooseTextTop = chooseTextY - chooseTextH / 2;
                const chooseTextBottom = chooseTextY + chooseTextH / 2;
                
                const wasHoveringChooseText = isHoveringChooseText;
                isHoveringChooseText = (logicX >= chooseTextLeft && logicX <= chooseTextRight &&
                                       logicY >= chooseTextTop && logicY <= chooseTextBottom);
                
                // Read text when hovering (reset spoken state when text changes)
                if (isHoveringChooseText && !wasHoveringChooseText && !chooseTextSpoken) {
                    speakText(chooseText);
                    chooseTextSpoken = true;
                } else if (!isHoveringChooseText && wasHoveringChooseText) {
                    chooseTextSpoken = false; // Reset when unhovering
                }
                pop();
                
                // Draw text with shake offset if in clicked state
                push();
                translate(stage2TextShakeOffset.x, stage2TextShakeOffset.y);
                drawTextWithGlow(chooseText, chooseTextX, chooseTextY,
                                 [255, 255, 255], // White fill
                                 [255, 255, 255], // White glow
                                 48, 'VT323', 0, CENTER);
                pop();
            }
        }
        
        pop();
    }
    
    // In stagex, draw stagex content (after grid, before cursor)
    // This must be OUTSIDE the isStage1 || isStage2 || isStage3 block
    if (isStageXPage) {
        // Handle R key press for fade out
        if (typeof handleStageXRKey === 'function') {
            handleStageXRKey();
        }
        
        // Debug log every frame for first few seconds
        if (typeof frameCount !== 'undefined' && frameCount <= 180) {
            console.log('sketch.js: Drawing stagex, currentPage:', currentPage, 'drawStageX function exists:', typeof drawStageX === 'function');
        }
        if (typeof drawStageX === 'function') {
            drawStageX();
    } else {
            console.error('drawStageX function not found!');
        }
        
        // Draw filter overlay (on top of everything)
        if (typeof drawStageXFilter === 'function') {
            drawStageXFilter();
        }
        
        // Draw fade out overlay (on top of everything, including filter)
        if (typeof drawStageXFadeOut === 'function') {
            drawStageXFadeOut();
        }
        
        // Check stagex hover states for cursor change (AFTER drawStageX() updates hover states)
        // This must be here, after drawStageX() is called, so hover states are updated
        let stageXHoveringClickable = false;
        if (typeof stageXHoveringBlueIcon !== 'undefined' && stageXHoveringBlueIcon) {
            stageXHoveringClickable = true;
        }
        if (typeof stageXHoveringPinkIcon !== 'undefined' && stageXHoveringPinkIcon) {
            stageXHoveringClickable = true;
        }
        if (typeof stageXHoveringYellowIcon !== 'undefined' && stageXHoveringYellowIcon) {
            stageXHoveringClickable = true;
        }
        if (typeof stageXHoveringSpeaker !== 'undefined' && stageXHoveringSpeaker) {
            stageXHoveringClickable = true;
        }
        if (typeof stageXHoveringStageText !== 'undefined' && stageXHoveringStageText) {
            stageXHoveringClickable = true;
        }
        if (typeof stageXHoveringDiversityText !== 'undefined' && stageXHoveringDiversityText) {
            stageXHoveringClickable = true;
        }
        
        // Store stagex hover state for cursor logic later
        window.stageXHoveringClickable = stageXHoveringClickable;
    }
    
    // Index page: Show everything (but not stagex, stage4, or ending)
    if (!isStageXPage && !isStage4Page && !isEndingPage && !isStage1 && !isStage2 && !isStage3) {
    // Draw particle circle
    drawParticleCircle();
    
    // Draw text and buttons
    drawTextAndButtons();
    
    // Reset hover state each frame
    isHoveringClickable = false;
    
    // Check for clickable areas (update isHoveringClickable)
    // Check buttons - spacing 15% between boxes
    const buttonY = height * 0.65;
    const buttonWidth = 200;
    const buttonHeight = 80;
    const buttonSpacing = width * 0.15; // 15% spacing
    const leftButtonX = width / 2 - buttonWidth - buttonSpacing / 2;
    const rightButtonX = width / 2 + buttonSpacing / 2;
    
    // Check if mouse is over buttons
    isHoveringBlueButton = (mouseX >= leftButtonX && mouseX <= leftButtonX + buttonWidth &&
                            mouseY >= buttonY && mouseY <= buttonY + buttonHeight);
    isHoveringPinkButton = (mouseX >= rightButtonX && mouseX <= rightButtonX + buttonWidth &&
                            mouseY >= buttonY && mouseY <= buttonY + buttonHeight);
    
    if (isHoveringBlueButton || isHoveringPinkButton) {
        isHoveringClickable = true;
    }
    
    // Check for click on buttons
    if (mouseIsPressed && !isFadingOut && (isHoveringBlueButton || isHoveringPinkButton)) {
            // Play turntable knob sound + piano C note on click
            if (!buttonClickHandled) {
                playTurntableKnobSound();
                playPianoNote(); // Add C piano note as accompaniment
                buttonClickHandled = true;
            }
        isFadingOut = true;
        fadeOutStartTime = millis();
        } else if (!mouseIsPressed) {
            buttonClickHandled = false;
        }
    }
    
    // Update fade out progress
    if (isFadingOut) {
        fadeOutProgress = min((millis() - fadeOutStartTime) / fadeOutDuration, 1);
        
        // Navigate when fade out completes
        if (fadeOutProgress >= 1 && !hasNavigated) {
            hasNavigated = true;
            if (currentPage === 'index.html' || currentPage === '' || currentPage === 'index.htm') {
                setTimeout(function() {
                    window.location.href = 'stage1.html';
                }, 100);
            } else if (currentPage === 'stage1.html' || currentPage === 'stage1.htm') {
                setTimeout(function() {
                    window.location.href = 'stage2.html';
                }, 100);
            } else if (currentPage === 'stage2.html' || currentPage === 'stage2.htm') {
                setTimeout(function() {
                    window.location.href = 'stage3.html';
                }, 100);
            }
        }
    }
    
    // Hide default cursor every frame
    noCursor();
    // Force-hide system cursor globally (in case CSS or extensions leak it)
    if (typeof document !== 'undefined') {
        document.body.style.cursor = 'none';
        document.documentElement.style.cursor = 'none';
    }
    
    // Force hide cursor on canvas element (for stage2)
    // (currentPage/isStage2 already defined earlier in draw)
    if (isStage2 && mainCanvas) {
        mainCanvas.elt.style.cursor = 'none';
        mainCanvas.elt.style.pointerEvents = 'auto';
    }
    
    // Determine cursor based on hover state
    let currentCursor = cursorImage; // Default cursor
    
    // Check if we're on stage1.html, stage2.html, stage3.html, or stagex.html (reuse variable from earlier in draw function)
    const pageCheck = window.location.pathname.split('/').pop() || 'index.html';
    const isStage1Page = pageCheck === 'stage1.html' || pageCheck === 'stage1.htm';
    const isStage2Page = pageCheck === 'stage2.html' || pageCheck === 'stage2.htm';
    const isStage3Page = pageCheck === 'stage3.html' || pageCheck === 'stage3.htm';
    // isStageXPage is already defined earlier in draw() function (line 1402), reuse it
    
    // Declare isHoveringSpeaker in outer scope
    let isHoveringSpeaker = false;
    
    // Check ending page button hover for cursor change
    if (isEndingPage) {
        // Check if hovering over ending buttons
        let endingHoveringClickable = false;
        if (typeof endingHoveringBlueButton !== 'undefined' && endingHoveringBlueButton) {
            endingHoveringClickable = true;
        }
        if (typeof endingHoveringPinkButton !== 'undefined' && endingHoveringPinkButton) {
            endingHoveringClickable = true;
        }
        
        // Use click cursor when hovering over buttons
        if (endingHoveringClickable) {
            currentCursor = cursorClickImage;
        } else {
            currentCursor = cursorImage;
        }
    }
    
    // Check stagex page hover for cursor change (use stored value from above)
    if (isStageXPage) {
        // Use stored hover state (calculated after drawStageX() updates hover states)
        const stageXHoveringClickable = typeof window.stageXHoveringClickable !== 'undefined' ? window.stageXHoveringClickable : false;
        
        // Debug: log hover state (remove after testing)
        if (frameCount % 60 === 0 && stageXHoveringClickable) {
            console.log('stageXHoveringClickable:', stageXHoveringClickable, 
                       'blue:', typeof stageXHoveringBlueIcon !== 'undefined' ? stageXHoveringBlueIcon : 'undefined',
                       'pink:', typeof stageXHoveringPinkIcon !== 'undefined' ? stageXHoveringPinkIcon : 'undefined',
                       'yellow:', typeof stageXHoveringYellowIcon !== 'undefined' ? stageXHoveringYellowIcon : 'undefined',
                       'speaker:', typeof stageXHoveringSpeaker !== 'undefined' ? stageXHoveringSpeaker : 'undefined');
        }
        
        // Use click cursor when hovering over clickable objects
        if (stageXHoveringClickable) {
            currentCursor = cursorClickImage;
        } else {
            currentCursor = cursorImage;
        }
    }
    
    if (isStage1Page || isStage2Page || isStage3Page) {
        // In stage1/stage2/stage3, use click cursor when hovering over clickable objects
        const speakerX = width - 70;
        const speakerY = 20;
        const speakerSize = 50;
        const logicX = isStage2Page || isStage3Page ? virtualCursor.x : mouseX;
        const logicY = isStage2Page || isStage3Page ? virtualCursor.y : mouseY;
        isHoveringSpeaker = (logicX >= speakerX && logicX <= speakerX + speakerSize &&
                            logicY >= speakerY && logicY <= speakerY + speakerSize);
        
        // For stage3, check exposed hover state from sketchstage2.js
        let isHoveringClickableStage3 = false;
        if (isStage3Page) {
            // Check if hovering over blue shape (exposed from sketchstage2.js) or speaker
            // Note: window.stage3HoveringBlue is set in drawColorGroups() which is called earlier in draw()
            const stage3HoveringBlue = typeof window.stage3HoveringBlue !== 'undefined' ? window.stage3HoveringBlue : false;
            isHoveringClickableStage3 = stage3HoveringBlue || isHoveringSpeaker;
            
            // Debug log (remove after testing)
            if (frameCount % 60 === 0) {
                console.log('sketch.js: Stage3 cursor check - stage3HoveringBlue:', stage3HoveringBlue, 'isHoveringSpeaker:', isHoveringSpeaker, 'isHoveringClickableStage3:', isHoveringClickableStage3, 'window.stage3HoveringBlue:', typeof window.stage3HoveringBlue !== 'undefined' ? window.stage3HoveringBlue : 'undefined');
            }
        }
        
        if (isStage3Page) {
            // Stage3: use click cursor when hovering over blue shape or speaker
            if (isHoveringClickableStage3) {
                currentCursor = cursorClickImage;
            } else {
                currentCursor = cursorImage;
            }
        } else if (isHoveringBlueShape || isHoveringYellowShape || isHoveringMother || isHoveringSpeaker) {
            // Stage1/Stage2: use click cursor when hovering over clickable objects
            currentCursor = cursorClickImage;
        }
    } else if (!isStageXPage && !isEndingPage) {
        // In index page, use click cursor when hovering over clickable buttons
        // (but not for stagex or ending, which have their own logic above)
        currentCursor = isHoveringClickable ? cursorClickImage : cursorImage;
    }
    // Note: stagex and ending cursor logic is handled above, before this block
    
    // Draw filter overlay for stagex (before cursor, so cursor is on top)
    if (isStageXPage && typeof drawStageXFilter === 'function') {
        drawStageXFilter();
    }
    
    // Draw stage4 content (after grid, before cursor)
    if (isStage4Page && typeof drawStage4 === 'function') {
        drawStage4();
    }
    
    // Draw ending content (after grid, before cursor)
    if (isEndingPage && typeof drawEnding === 'function') {
        drawEnding();
    }
    
    // Draw custom cursor (hide cursor in stage4 only, show in ending)
    if (currentCursor && currentCursor.width > 0 && !isStage4Page) {
        const cursorSize = 30; // Size of cursor
        imageMode(CENTER);
        
        // Update CRT cursor for smooth movement
        crtCursor.update(mouseX, mouseY);
        
        // Update cursor glitch effect
        crtCursor.updateGlitch();
        
        // Check if hovering over interactive elements for glow effect
        const isHoveringInteractive = (typeof isHoveringStageText !== 'undefined' && isHoveringStageText) || 
                                     (typeof isHoveringChooseText !== 'undefined' && isHoveringChooseText) || 
                                     (typeof isHoveringBlueShape !== 'undefined' && isHoveringBlueShape) || 
                                     (typeof isHoveringYellowShape !== 'undefined' && isHoveringYellowShape) || 
                                     (typeof isHoveringMother !== 'undefined' && isHoveringMother) || 
                                     isHoveringSpeaker;
        crtCursor.setHovering(isHoveringInteractive);
        
        // Update scanlines
        crtCursor.updateScanlines();
        
        let cursorX = isStage2Page ? virtualCursor.x : mouseX;
        let cursorY = isStage2Page ? virtualCursor.y : mouseY;
        
        if (isStage2Page) {
            const displayPos = virtualCursor.getDisplayPosition();
            cursorX = displayPos.x;
            cursorY = displayPos.y;
        } else {
            // Use CRT cursor position for smooth movement (non-stage2)
            const crtPos = crtCursor.getDisplayPosition();
            cursorX = crtPos.x;
            cursorY = crtPos.y;
            smoothedMouseX = crtCursor.x;
            smoothedMouseY = crtCursor.y;
        }
        
        // Draw CRT cursor with effects
        // Check if cursor should be visible (glitch effect)
        if (crtCursor.isVisible()) {
            push();
            
            // Apply CRT jitter (additional to existing jitter)
            // Disable jitter and shake for index.html, stage1.html, and ending.html
            const currentPageCursor = window.location.pathname.split('/').pop() || 'index.html';
            const isIndexPage = currentPageCursor === 'index.html' || currentPageCursor === 'index.htm';
            const isStage1PageCursor = currentPageCursor === 'stage1.html' || currentPageCursor === 'stage1.htm';
            const isEndingPageCursor = currentPageCursor === 'ending.html' || currentPageCursor === 'ending.htm';
            const isStage3Cursor = currentPageCursor === 'stage3.html' || currentPageCursor === 'stage3.htm';
            const isStage2Cursor = currentPageCursor === 'stage2.html' || currentPageCursor === 'stage2.htm';
            
            // Disable jitter and shake for index, stage1, and ending
            let jitter = { x: 0, y: 0 };
            if (!isIndexPage && !isStage1PageCursor && !isEndingPageCursor) {
                jitter = crtCursor.getJitter();
            }
            
            // Apply shake effect (like screen shake)
            // Stage3: always shake
            // Stage2: only shake when cursor is unlocked (released) AND on right half OR when screen is shaking
            // Index, Stage1, and Ending: no shake
            let shake = { x: 0, y: 0 };
            if (isStage3Cursor) {
                // Stage3: always shake
                shake = crtCursor.getShakeOffset();
            } else if (isStage2Cursor) {
                // Stage2: only shake when cursor is unlocked (released) AND on right half OR when screen is shaking
                const isCursorUnlocked = (typeof stage2CursorLocked !== 'undefined' && !stage2CursorLocked);
                const isOnRightHalf = mouseX >= width / 2;
                const isScreenShaking = (typeof screenShakeIntensityStage2 !== 'undefined' && screenShakeIntensityStage2 > 0);
                
                if ((isCursorUnlocked && isOnRightHalf) || isScreenShaking) {
                    shake = crtCursor.getShakeOffset();
                }
            }
            // Index, Stage1, and Ending: shake remains { x: 0, y: 0 } (no shake)
            
            const jitteredX = cursorX + jitter.x * 0.5 + shake.x; // Jitter + shake
            const jitteredY = cursorY + jitter.y * 0.5 + shake.y;
            
            // Draw glow effect when hovering (CRT style)
            if (crtCursor.glowIntensity > 0.01) {
                drawingContext.shadowBlur = 8 * crtCursor.glowIntensity;
                drawingContext.shadowColor = `rgba(255, 255, 255, ${0.6 * crtCursor.glowIntensity})`;
            } else {
                drawingContext.shadowBlur = 0;
                drawingContext.shadowColor = 'transparent';
            }
            
            // Draw cursor with slight RGB channel shift for CRT effect (occasional)
            if (Math.random() < 0.1) { // 10% chance for subtle RGB shift
                push();
                tint(255, 0, 0, 200); // Red channel
                translate(-1, 0);
                image(currentCursor, jitteredX, jitteredY, cursorSize, cursorSize * (97/62));
                pop();
                
                push();
                tint(0, 0, 255, 200); // Blue channel
                translate(1, 0);
                image(currentCursor, jitteredX, jitteredY, cursorSize, cursorSize * (97/62));
                pop();
            }
            
            // Main cursor
            noTint();
            image(currentCursor, jitteredX, jitteredY, cursorSize, cursorSize * (97/62));
            
            // Reset shadow
            drawingContext.shadowBlur = 0;
            drawingContext.shadowColor = 'transparent';
            pop();
        } // End of cursor visibility check (glitch effect - cursor disappears when glitching)
        
        imageMode(CORNER); // Reset to default
        
        // Update invisible tracker element to make system cursor follow cursor 80s
        // This element is positioned at cursor 80s location to "anchor" the system cursor
        let tracker = document.getElementById('cursorTracker');
        if (tracker) {
            // Get canvas position on page
            const canvasRect = mainCanvas.elt.getBoundingClientRect();
            tracker.style.left = (canvasRect.left + cursorX) + 'px';
            tracker.style.top = (canvasRect.top + cursorY) + 'px';
        }
        
        // Draw CRT scanlines (on top of cursor for authentic CRT feel)
        crtCursor.drawScanlines();
    }
    
    // Draw fade out overlay if fading out
    if (isFadingOut && fadeOutProgress > 0) {
        push();
        fill(0, fadeOutProgress * 255); // Black overlay with increasing opacity
        rect(0, 0, width, height);
        pop();
    }
    
    // ========== MOTHER ICON HOVER & CLICK EFFECTS (LIBRARY - HIDDEN) ==========
    // Uncomment to use in future projects
    /*
    // Draw "mother" icon with hover effects
    if (iconImage && iconImage.width > 0) {
        const iconSize = min(width, height) * 0.15;
        const iconX = centerX - iconSize / 2 + width * 0.3; // 30% to the right
        const iconY = centerY - iconSize / 2;
        const iconCenterX = iconX + iconSize / 2;
        const iconCenterY = iconY + iconSize / 2;
        
        // Check if mouse is over icon (accounting for distortion)
        const mouseDx = (mouseX - centerX) / centerX;
        const mouseDy = (mouseY - centerY) / centerY;
        const mouseR2 = mouseDx * mouseDx + mouseDy * mouseDy;
        const mouseDistortionFactor = 1 + distortion * mouseR2;
        const distortedMouseX = centerX + mouseDx * centerX * mouseDistortionFactor;
        const distortedMouseY = centerY + mouseDy * centerY * mouseDistortionFactor;
        
        const wasHovering = isHoveringMother;
        isHoveringMother = (distortedMouseX >= iconX && distortedMouseX <= iconX + iconSize &&
                           distortedMouseY >= iconY && distortedMouseY <= iconY + iconSize);
        
        // Update hover animation and play sound on hover
        if (isHoveringMother && !wasHovering) {
            // Just started hovering - play sound (allow multiple plays)
            motherHoverStartTime = millis();
            cursor('pointer');
            mouseEnteredIcon(); // Play sound on hover (can play multiple times)
        } else if (!isHoveringMother && wasHovering) {
            // Just stopped hovering
            motherHoverStartTime = millis();
            cursor('default');
        }
        
        // Check for click on mother icon - play F note + C piano note
        if (mouseIsPressed && isHoveringMother && !motherClickHandled) {
            mouseEnteredIcon(); // Play F note (same as hover)
            playPianoNote(); // Add C piano note as accompaniment
            motherClickHandled = true;
        } else if (!mouseIsPressed) {
            motherClickHandled = false; // Reset when mouse is released
        }
        
        // Animate hover progress (smooth transition)
        const hoverDuration = 300; // 300ms for smooth animation
        if (isHoveringMother) {
            motherHoverProgress = min((millis() - motherHoverStartTime) / hoverDuration, 1);
        } else {
            motherHoverProgress = max(1 - (millis() - motherHoverStartTime) / hoverDuration, 0);
        }
        
        // Draw mother icon with hover effects (zoom and rotate)
        push();
        translate(iconCenterX, iconCenterY);
        
        // Apply zoom (slightly scale up)
        const zoomAmount = 1 + (motherHoverProgress * 0.15); // 15% zoom
        scale(zoomAmount);
        
        // Apply rotation (45 degrees to the right)
        const rotationAngle = motherHoverProgress * 45; // Rotate 45 degrees
        rotate(radians(rotationAngle));
        
        // Draw icon centered
        imageMode(CENTER);
        image(iconImage, 0, 0, iconSize, iconSize);
        imageMode(CORNER); // Reset to default
        pop();
    }
    */
    
    // ========== MOTHER ICON (LIBRARY - HIDDEN) ==========
    // Uncomment to show mother icon
    /*
    // Draw mother icon normally (without hover effects)
    if (iconImage && iconImage.width > 0) {
        const iconSize = min(width, height) * 0.15;
        const iconX = centerX - iconSize / 2 + width * 0.3; // 30% to the right
        const iconY = centerY - iconSize / 2;
        image(iconImage, iconX, iconY, iconSize, iconSize);
    }
    */
}

function drawParticleCircle() {
    // Circle size - 50% smaller
    const circleRadius = min(width, height) * 0.025; // 50% smaller (was 0.05)
    
    // Icon position (accounting for distortion center)
    const centerX = width / 2;
    const centerY = height / 2;
    const iconSize = min(width, height) * 0.15;
    const iconX = centerX - iconSize / 2 + width * 0.3; // Icon is 30% to the right
    const iconY = centerY - iconSize / 2;
    
    // Initialize position if not set or reset on window resize
    if (circlePos.x === 0 && circlePos.y === 0) {
        circlePos.x = width * 0.3; // Start 30% from left
        circlePos.y = height / 2; // Center vertically
    }
    
    // Icon center position
    const iconCenterX = iconX + iconSize / 2;
    const iconCenterY = iconY + iconSize / 2;
    
    // Calculate direction to icon (floating towards pink icon)
    if (!hasTouchedIcon) {
        const dx = iconCenterX - circlePos.x;
        const dy = iconCenterY - circlePos.y;
        const distance = sqrt(dx * dx + dy * dy);
        
        // Calculate target distance - increased gap to prevent sticking
        const gapPercent = 0.20; // 20% - much larger gap to keep circle and icon clearly separated
        const gapDistance = iconSize * gapPercent; // 20% of icon size
        const targetDistance = iconSize / 2 + gapDistance + circleRadius; // Icon radius + gap + circle radius
        
        if (!isBouncing) {
            // Move towards icon - reduced speed by 120% (much slower now)
            const speed = 20; // Reduced significantly: was 129.6, now 20 (much slower)
            
            if (distance > targetDistance) {
                // Still moving towards icon
                circlePos.x += (dx / distance) * speed;
                circlePos.y += (dy / distance) * speed;
                
                // Check if collision happens (enters icon boundary)
                const distToIcon = dist(circlePos.x, circlePos.y, iconCenterX, iconCenterY);
                if (distToIcon < iconSize / 2 + circleRadius && !hasCollided) {
                    hasCollided = true;
                    isBouncing = true;
                    // Calculate bounce velocity (opposite direction)
                    const bounceStrength = 7.5; // Bounce force (50% of original 15)
                    velocity.x = -(dx / distance) * bounceStrength;
                    velocity.y = -(dy / distance) * bounceStrength;
                }
            } else {
                // Reached target distance (20% gap), stop and start transform
                if (initialCircleSize === 0) {
                    initialCircleSize = circleRadius * 2;
                }
                // Start transition
                if (transitionStartTime === 0) {
                    transitionStartTime = millis();
                }
                hasTouchedIcon = true;
            }
        } else {
            // Bouncing back
            const distToIcon = dist(circlePos.x, circlePos.y, iconCenterX, iconCenterY);
            
            // Apply bounce velocity with damping
            circlePos.x += velocity.x;
            circlePos.y += velocity.y;
            velocity.x *= 0.9; // Damping
            velocity.y *= 0.9;
            
            // Check if reached target distance (20% gap) while bouncing
            if (distToIcon >= targetDistance) {
                // Stop bouncing and start transformation
                isBouncing = false;
                if (initialCircleSize === 0) {
                    initialCircleSize = circleRadius * 2;
                }
                // Position exactly at target distance
                const finalDx = iconCenterX - circlePos.x;
                const finalDy = iconCenterY - circlePos.y;
                const finalDist = sqrt(finalDx * finalDx + finalDy * finalDy);
                if (finalDist > 0) {
                    circlePos.x = iconCenterX - (finalDx / finalDist) * targetDistance;
                    circlePos.y = iconCenterY - (finalDy / finalDist) * targetDistance;
                }
                // Start transition
                if (transitionStartTime === 0) {
                    transitionStartTime = millis();
                }
                hasTouchedIcon = true;
            }
        }
    }
    
    // ========== BABY ICON TRANSFORMATION (LIBRARY - HIDDEN) ==========
    // Uncomment to show baby icon transformation
    /*
    // Draw circle with fade transition or transformed "baby" icon
    const iconDrawSize = initialCircleSize > 0 ? initialCircleSize : circleRadius * 2;
    
    if (hasTouchedIcon && iconImage && iconImage.width > 0) {
        // Calculate transition progress (0 to 1)
        const elapsed = millis() - transitionStartTime;
        const progress = min(elapsed / transitionDuration, 1); // Clamp to 1
        
         if (progress < 1) {
             // Transition phase - circle transforms into "baby" icon
             const radius = iconDrawSize / 2;
             const currentRadius = radius * progress;
             
             // Draw circle fading out (simplified - just one circle with opacity)
             if (currentRadius < radius) {
                 noStroke();
                 fill(circleColor[0], circleColor[1], circleColor[2], 255 * (1 - progress));
                 circle(circlePos.x, circlePos.y, currentRadius * 2);
             }
             
             // Draw "baby" icon fading in (transformed from circle)
             push();
             tint(255, 255 * progress);
             image(iconImage, 
                   circlePos.x - currentRadius, 
                   circlePos.y - currentRadius, 
                   currentRadius * 2, 
                   currentRadius * 2);
             pop();
         } else {
            // Transition complete - draw full "baby" icon
            noTint();
            image(iconImage, circlePos.x - iconDrawSize/2, circlePos.y - iconDrawSize/2, iconDrawSize, iconDrawSize); // "Baby" - transformed icon
        }
    } else {
        // Draw white circle (before transformation)
        noStroke();
        fill(circleColor[0], circleColor[1], circleColor[2]);
        circle(circlePos.x, circlePos.y, circleRadius * 2);
    }
    */
    
    // ========== CIRCLE (LIBRARY - HIDDEN) ==========
    // Uncomment to show circle
    /*
    // Draw white circle only (mother and baby hidden)
    noStroke();
    fill(circleColor[0], circleColor[1], circleColor[2]);
    circle(circlePos.x, circlePos.y, circleRadius * 2);
    */
}

// Helper function to draw text with letter spacing
function drawTextWithLetterSpacing(textStr, x, y, letterSpacingPercent) {
    textFont('Oswald');
    const fontSize = 128;
    textSize(fontSize);
    textAlign(LEFT, TOP);
    
    // Calculate total width with letter spacing
    let totalWidth = 0;
    for (let i = 0; i < textStr.length; i++) {
        const char = textStr[i];
        if (char === ' ') {
            totalWidth += textWidth(' ') * (1 + letterSpacingPercent);
        } else {
            totalWidth += textWidth(char) * (1 + letterSpacingPercent);
        }
    }
    
    // Start position (centered)
    let currentX = x - totalWidth / 2;
    
    // Draw each character with spacing
    for (let i = 0; i < textStr.length; i++) {
        const char = textStr[i];
        if (char !== ' ') {
            text(char, currentX, y);
        }
        // Move to next position
        if (char === ' ') {
            currentX += textWidth(' ') * (1 + letterSpacingPercent);
        } else {
            currentX += textWidth(char) * (1 + letterSpacingPercent);
        }
    }
}

// Helper function to draw text with Stranger Things-style glow
function drawTextWithGlow(textStr, x, y, fillColor, glowColor, fontSize, fontName, letterSpacingPercent = 0, textAlignMode = CENTER, verticalAlign = TOP) {
    push();
    textFont(fontName);
    textSize(fontSize);
    
    // Calculate text height for vertical alignment
    const textHeight = textAscent() + textDescent();
    let adjustedY = y;
    if (verticalAlign === CENTER) {
        // Center vertically: y is center point, adjust to top of text
        adjustedY = y - textAscent() / 2;
    } else if (verticalAlign === BOTTOM) {
        adjustedY = y - textHeight;
    }
    
    // Calculate total width with letter spacing
    let totalWidth = 0;
    for (let i = 0; i < textStr.length; i++) {
        const char = textStr[i];
        if (char === ' ') {
            totalWidth += textWidth(' ') * (1 + letterSpacingPercent);
        } else {
            totalWidth += textWidth(char) * (1 + letterSpacingPercent);
        }
    }
    
    // Calculate start position based on alignment
    let currentX;
    if (textAlignMode === CENTER) {
        currentX = x - totalWidth / 2;
        textAlign(LEFT, TOP);
    } else if (textAlignMode === LEFT) {
        currentX = x;
        textAlign(LEFT, TOP);
    } else { // RIGHT
        currentX = x - totalWidth;
        textAlign(LEFT, TOP);
    }
    
    // Draw multiple glow layers (outer to inner) - Stranger Things style
    const glowLayers = [
        { blur: 30, opacity: 0.3 },
        { blur: 20, opacity: 0.5 },
        { blur: 12, opacity: 0.7 },
        { blur: 6, opacity: 0.9 }
    ];
    
    for (let layer of glowLayers) {
        drawingContext.shadowBlur = layer.blur;
        drawingContext.shadowColor = `rgba(${glowColor[0]}, ${glowColor[1]}, ${glowColor[2]}, ${layer.opacity})`;
        fill(glowColor[0], glowColor[1], glowColor[2], 255 * layer.opacity);
        noStroke();
        
        let layerX = currentX;
        for (let i = 0; i < textStr.length; i++) {
            const char = textStr[i];
            if (char !== ' ') {
                text(char, layerX, adjustedY);
            }
            if (char === ' ') {
                layerX += textWidth(' ') * (1 + letterSpacingPercent);
            } else {
                layerX += textWidth(char) * (1 + letterSpacingPercent);
            }
        }
    }
    
    // Draw main text with sharp edges (no blur for crisp outline)
    drawingContext.shadowBlur = 0;
    fill(fillColor[0], fillColor[1], fillColor[2]);
    noStroke();
    
    let mainX = currentX;
    for (let i = 0; i < textStr.length; i++) {
        const char = textStr[i];
        if (char !== ' ') {
            text(char, mainX, adjustedY);
        }
        if (char === ' ') {
            mainX += textWidth(' ') * (1 + letterSpacingPercent);
        } else {
            mainX += textWidth(char) * (1 + letterSpacingPercent);
        }
    }
    
    pop();
}

function drawTextAndButtons() {
    push();
    
    const titleY = height * 0.15;
    const titleX = width / 2;
    const letterSpacing = 0.17; // 17% letter spacing
    
    // Title: "The Commons:" - Oswald Semi-Bold, size 128, black fill with yellow outline glow
    textStyle(BOLD);
    
    // Draw yellow outline with strong glow (Stranger Things style)
    push();
    textFont('Oswald');
    textStyle(BOLD);
    textSize(128);
    textAlign(CENTER, TOP);
    
    // Draw outline by drawing text multiple times with offsets
    const outlineOffset = 4;
    
    // First, draw glow layers BEHIND the outline (phía sau)
    const outlineGlowLayers = [
        { blur: 30, opacity: 0.3 },
        { blur: 20, opacity: 0.5 },
        { blur: 12, opacity: 0.7 },
        { blur: 6, opacity: 0.9 }
    ];
    
    for (let glowLayer of outlineGlowLayers) {
        drawingContext.shadowBlur = glowLayer.blur;
        drawingContext.shadowColor = `rgba(242, 226, 5, ${glowLayer.opacity})`;
        fill(242, 226, 5, 255 * glowLayer.opacity);
        noStroke();
        
        // Draw glow behind outline position
        push();
        translate(titleX, titleY);
        drawTextWithLetterSpacing("The Commons:", 0, 0, letterSpacing);
        pop();
    }
    
    // Draw sharp yellow outline (no blur - giữ độ cứng) - #F2E205 exact color
    drawingContext.shadowBlur = 0;
    drawingContext.shadowColor = 'transparent'; // Clear any shadow
    blendMode(BLEND); // Ensure normal blend mode for pure color
    colorMode(RGB, 255); // Ensure RGB color mode
    fill(242, 226, 5); // #F2E205 - exact yellow, full brightness
    noStroke();
    for (let i = -outlineOffset; i <= outlineOffset; i++) {
        for (let j = -outlineOffset; j <= outlineOffset; j++) {
            if (abs(i) === outlineOffset || abs(j) === outlineOffset) {
                push();
                translate(titleX + i, titleY + j);
                drawTextWithLetterSpacing("The Commons:", 0, 0, letterSpacing);
                pop();
            }
        }
    }
    
    // Draw black fill on top with inner glow
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = 'rgba(242, 226, 5, 0.5)'; // Yellow inner glow
    fill(0); // Black
    push();
    translate(titleX, titleY);
    drawTextWithLetterSpacing("The Commons:", 0, 0, letterSpacing);
    pop();
    drawingContext.shadowBlur = 0;
    drawingContext.shadowColor = 'transparent'; // Clear shadow
    pop();
    
    // Subtitle: "Diversity." - Oswald Semi-Bold, size 128, black fill with yellow outline glow
    const subtitleY = titleY + 140;
    
    // Draw yellow outline with strong glow
    push();
    textFont('Oswald');
    textStyle(BOLD);
    textSize(128);
    textAlign(CENTER, TOP);
    
    // First, draw glow layers BEHIND the outline (phía sau)
    for (let glowLayer of outlineGlowLayers) {
        drawingContext.shadowBlur = glowLayer.blur;
        drawingContext.shadowColor = `rgba(242, 226, 5, ${glowLayer.opacity})`;
        fill(242, 226, 5, 255 * glowLayer.opacity);
        noStroke();
        
        // Draw glow behind outline position
        push();
        translate(titleX, subtitleY);
        drawTextWithLetterSpacing("Diversity.", 0, 0, letterSpacing);
        pop();
    }
    
    // Draw sharp yellow outline (no blur - giữ độ cứng) - #F2E205 exact color
    drawingContext.shadowBlur = 0;
    drawingContext.shadowColor = 'transparent'; // Clear any shadow
    blendMode(BLEND); // Ensure normal blend mode for pure color
    colorMode(RGB, 255); // Ensure RGB color mode
    fill(242, 226, 5); // #F2E205 - exact yellow, full brightness
    noStroke();
    for (let i = -outlineOffset; i <= outlineOffset; i++) {
        for (let j = -outlineOffset; j <= outlineOffset; j++) {
            if (abs(i) === outlineOffset || abs(j) === outlineOffset) {
                push();
                translate(titleX + i, subtitleY + j);
                drawTextWithLetterSpacing("Diversity.", 0, 0, letterSpacing);
                pop();
            }
        }
    }
    
    // Draw black fill on top with inner glow
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = 'rgba(242, 226, 5, 0.5)'; // Yellow inner glow
    fill(0); // Black
    push();
    translate(titleX, subtitleY);
    drawTextWithLetterSpacing("Diversity.", 0, 0, letterSpacing);
    pop();
    drawingContext.shadowBlur = 0;
    drawingContext.shadowColor = 'transparent'; // Clear shadow
    pop();
    
    // Reset text style
    textStyle(NORMAL);
    
    // Question: "Do you trust the system?" - VT323, size 48, white with glow
    const questionY = subtitleY + 180;
    drawTextWithGlow("Do you trust the system?", titleX, questionY,
                     [255, 255, 255], // White fill
                     [255, 255, 255], // White glow
                     48, 'VT323', 0, CENTER);
    
    // Buttons - spacing 15% between boxes
    const buttonY = height * 0.65;
    const buttonWidth = 200;
    const buttonHeight = 80;
    const buttonSpacing = width * 0.15; // 15% spacing
    const leftButtonX = width / 2 - buttonWidth - buttonSpacing / 2;
    const rightButtonX = width / 2 + buttonSpacing / 2;
    
    // Left button (blue box) - tint to correct color #076DF2, brighter on hover
    if (blueBoxImage && blueBoxImage.width > 0) {
        push();
        blendMode(BLEND); // Ensure normal blend mode
        colorMode(RGB, 255); // Ensure RGB color mode
        noTint(); // Reset any previous tint
        
        if (isHoveringBlueButton) {
            // Increase brightness when hovering - make it brighter
            const brightnessBoost = 1.4; // 40% brighter
            tint(
                min(7 * brightnessBoost, 255), 
                min(109 * brightnessBoost, 255), 
                min(242 * brightnessBoost, 255), 
                255
            );
        } else {
            tint(7, 109, 242, 255); // Blue #076DF2 - exact color
        }
        
        image(blueBoxImage, leftButtonX, buttonY, buttonWidth, buttonHeight);
        noTint(); // Reset tint after drawing
        pop();
    }
    
    // Right button (pink box) - tint to correct color #F2358D, brighter on hover
    if (pinkBoxImage && pinkBoxImage.width > 0) {
        push();
        blendMode(BLEND); // Ensure normal blend mode
        colorMode(RGB, 255); // Ensure RGB color mode
        noTint(); // Reset any previous tint
        
        if (isHoveringPinkButton) {
            // Increase brightness when hovering - make it brighter
            const brightnessBoost = 1.4; // 40% brighter
            tint(
                min(242 * brightnessBoost, 255), 
                min(53 * brightnessBoost, 255), 
                min(141 * brightnessBoost, 255), 
                255
            );
        } else {
            tint(242, 53, 141, 255); // Pink #F2358D - exact color
        }
        
        image(pinkBoxImage, rightButtonX, buttonY, buttonWidth, buttonHeight);
        noTint(); // Reset tint after drawing
        pop();
    }
    
    // Button text: "yes" - VT323, size 35, white with glow
    const buttonTextY = buttonY + buttonHeight / 2;
    drawTextWithGlow("yes", leftButtonX + buttonWidth / 2, buttonTextY,
                     [255, 255, 255], // White fill
                     [255, 255, 255], // White glow
                     35, 'VT323', 0, CENTER, CENTER);
    
    drawTextWithGlow("yes", rightButtonX + buttonWidth / 2, buttonTextY,
                     [255, 255, 255], // White fill
                     [255, 255, 255], // White glow
                     35, 'VT323', 0, CENTER, CENTER);
    
    // Footer: "@hello.nguyendo2006" - VT323, size 28, white with glow (moved up 10%)
    const footerY = height - (height * 0.1); // Moved up 10% from bottom
    drawTextWithGlow("@hello.nguyendo2006", width / 2, footerY,
                     [255, 255, 255], // White fill
                     [255, 255, 255], // White glow
                     28, 'VT323', 0, CENTER, BOTTOM);
    
    // Reset shadow
    drawingContext.shadowBlur = 0;
    drawingContext.shadowColor = 'transparent';
    
    pop();
}

function windowResized() {
    // Reset canvas to full window size
    resizeCanvas(windowWidth, windowHeight);
    
    // Reset grid buffer with proper padding
    const bufferPadding = max(width, height) * 0.3;
    if (gridBuffer) {
        gridBuffer.remove(); // Remove old buffer
    }
    if (distortedGridBuffer) {
        distortedGridBuffer.remove();
    }
    gridBuffer = createGraphics(width + bufferPadding * 2, height + bufferPadding * 2);
    distortedGridBuffer = createGraphics(width, height);
    needsGridRedraw = true; // Mark grid for redraw (glow is applied when grid is redrawn)
    
    // Reset all states
    circlePos.x = width * 0.3;
    circlePos.y = height / 2;
    circleColor = [255, 255, 255];
    hasTouchedIcon = false;
    isBouncing = false;
    hasCollided = false;
    velocity.x = 0;
    velocity.y = 0;
    initialCircleSize = 0;
    transitionStartTime = 0;
    
    // Reinitialize stage2 flocking system if on stage2
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStage2 = currentPage === 'stage2.html' || currentPage === 'stage2.htm';
    if (isStage2 && typeof initStage2 === 'function') {
        setTimeout(function() {
            initStage2();
        }, 100);
    }
}
