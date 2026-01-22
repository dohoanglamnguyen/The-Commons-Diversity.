// sketchstagex.js - Stage X specific code
// This file contains code specific to stagex.html
// It uses shared variables and functions from sketch.js, sketchstage2.js, and sketchstage3.js

// Webcam capture for camera frame
let webcamCapture = null;
let cachedMaskImage = null;
let cachedMaskDiameter = 0;

// Filter overlay state
let stageXFilterColor = null; // 'blue', 'pink', 'yellow', or null
let stageXFilterStartTime = null;
let stageXFilterDuration = 2000; // 2 seconds fade in/out
let stageXFilterClickHandled = false;

// Text change state - only show "press R-RECONSTRUCT to continue" when yellow is clicked
let stageXYellowClicked = false;

// Hover states for voice reading
let stageXStageTextSpoken = false; // Track if stage text has been spoken
let stageXDiversityTextSpoken = false; // Track if diversity text has been spoken

// Hover states for cursor change (exposed globally)
let stageXHoveringBlueIcon = false;
let stageXHoveringPinkIcon = false;
let stageXHoveringYellowIcon = false;
let stageXHoveringSpeaker = false;
let stageXHoveringStageText = false;
let stageXHoveringDiversityText = false;

// Fade out state for R key press
let stageXFadeOutActive = false;
let stageXFadeOutStartTime = null;
let stageXFadeOutDuration = 2000; // 2 seconds fade out
let stageXRKeyHandled = false;

// StageX-specific initialization
function initStageX() {
    console.log('Stage X initialized');
    console.log('Width:', width, 'Height:', height);
    
    // Reset yellow clicked state
    stageXYellowClicked = false;
    
    // Initialize webcam capture
    if (typeof createCapture !== 'undefined') {
        try {
            webcamCapture = createCapture(VIDEO);
            webcamCapture.size(640, 480); // Set initial size
            webcamCapture.hide(); // Hide the default video element, we'll draw it manually
            console.log('Webcam capture initialized');
        } catch (error) {
            console.error('Error initializing webcam:', error);
            webcamCapture = null;
        }
    }
}

// StageX-specific draw function - Camera frame (circular frame in center)
function drawStageX() {
    // Safety check: ensure width/height are available
    if (typeof width === 'undefined' || typeof height === 'undefined' || width === 0 || height === 0) {
        console.warn('drawStageX: width/height not available, width:', typeof width, width, 'height:', typeof height, height);
        return;
    }
    
    // Debug log every frame for first few seconds
    if (typeof frameCount !== 'undefined' && frameCount <= 180) {
        console.log('drawStageX: Drawing camera frame, width:', width, 'height:', height);
    }
    
    // Get cursor position once for all hover/click detection
    let cursorX = typeof mouseX !== 'undefined' ? mouseX : 0;
    let cursorY = typeof mouseY !== 'undefined' ? mouseY : 0;
    if (typeof virtualCursor !== 'undefined' && virtualCursor) {
        cursorX = virtualCursor.x;
        cursorY = virtualCursor.y;
    }
    
    // Draw "STAGE X: REFLECT" box in top-left (same style as stage3/stage4)
    if (typeof boxStageImage !== 'undefined' && boxStageImage && boxStageImage.width > 0) {
        const stageBoxWidth = 400; // Width to accommodate "REFLECT" text
        const stageBoxHeight = 60;
        const stageBoxX = 20;
        const stageBoxY = 20;
        image(boxStageImage, stageBoxX, stageBoxY, stageBoxWidth, stageBoxHeight);
        
        // Draw text "STAGE X: REFLECT" inside the box
        push();
        textFont('VT323');
        textAlign(CENTER, CENTER);
        textSize(40);
        fill(0); // Black text (same as stage3/stage4)
        noStroke();
        const stageText = "STAGE X: REFLECT";
        const stageTextX = stageBoxX + stageBoxWidth / 2;
        const stageTextY = stageBoxY + stageBoxHeight / 2;
        
        // Check if mouse is over text for hover detection
        const textW = textWidth(stageText);
        const textH = textAscent() + textDescent();
        const textLeft = stageTextX - textW / 2;
        const textRight = stageTextX + textW / 2;
        const textTop = stageTextY - textH / 2;
        const textBottom = stageTextY + textH / 2;
        
        // Use cursor position from function scope
        stageXHoveringStageText = (cursorX >= textLeft && cursorX <= textRight &&
                                   cursorY >= textTop && cursorY <= textBottom);
        
        // Read text when hovering
        if (stageXHoveringStageText && !stageXStageTextSpoken && typeof speakText === 'function') {
            speakText(stageText);
            stageXStageTextSpoken = true;
        } else if (!stageXHoveringStageText) {
            stageXStageTextSpoken = false; // Reset when unhovering
        }
        
        text(stageText, stageTextX, stageTextY);
        pop();
    }
    
    // Draw speaker icon in top-right (same as stage3/stage4)
    const speakerSize = 50;
    const speakerX = width - speakerSize - 20;
    const speakerY = 20;
    
    // Check if hovering over speaker button (for cursor change only, no voice reading)
    stageXHoveringSpeaker = (cursorX >= speakerX && cursorX <= speakerX + speakerSize &&
                             cursorY >= speakerY && cursorY <= speakerY + speakerSize);
    
    // Check for click on speaker icon (same logic as other stages)
    // Use global speakerClickHandled variable (defined in sketch.js)
    if (mouseIsPressed && cursorX >= speakerX && cursorX <= speakerX + speakerSize &&
        cursorY >= speakerY && cursorY <= speakerY + speakerSize && 
        (typeof speakerClickHandled === 'undefined' || !speakerClickHandled)) {
        const wasMuted = typeof isSpeakerMuted !== 'undefined' ? isSpeakerMuted : false;
        if (typeof isSpeakerMuted !== 'undefined') {
            isSpeakerMuted = !isSpeakerMuted; // Toggle mute state
            
            // Save mute state to localStorage (persist across pages)
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('speakerMuted', isSpeakerMuted.toString());
            }
            
            // Stop all sounds when muting
            if (isSpeakerMuted) {
                // Stop turntable knob sound
                if (typeof turntableKnobSound !== 'undefined' && turntableKnobSound) {
                    turntableKnobSound.pause();
                    turntableKnobSound.currentTime = 0;
                }
                // Stop speech synthesis
                if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                }
                // Stop voice noise
                if (typeof stopVoiceNoise === 'function') {
                    stopVoiceNoise();
                }
                // Stop continuous noise
                if (typeof stopContinuousNoise === 'function') {
                    stopContinuousNoise();
                }
            } else if (wasMuted) {
                // Restart continuous noise when unmuted (for stagex)
                if (typeof startContinuousNoise === 'function') {
                    startContinuousNoise();
                }
                // When unmuting, play turntable knob sound
                if (typeof turntableKnobSound !== 'undefined' && turntableKnobSound) {
                    turntableKnobSound.currentTime = 0;
                    turntableKnobSound.play().catch(function(error) {
                        console.log('Error playing sound:', error);
                    });
                }
            }
        }
        if (typeof speakerClickHandled !== 'undefined') {
            speakerClickHandled = true;
        }
    } else if (!mouseIsPressed) {
        if (typeof speakerClickHandled !== 'undefined') {
            speakerClickHandled = false;
        }
    }
    
    // Draw speaker or mute icon based on state
    if (typeof isSpeakerMuted !== 'undefined' && isSpeakerMuted && 
        typeof boxSpeakerMuteImage !== 'undefined' && boxSpeakerMuteImage && boxSpeakerMuteImage.width > 0) {
        image(boxSpeakerMuteImage, speakerX, speakerY, speakerSize, speakerSize);
    } else if (typeof boxSpeakerImage !== 'undefined' && boxSpeakerImage && boxSpeakerImage.width > 0) {
        image(boxSpeakerImage, speakerX, speakerY, speakerSize, speakerSize);
    }
    
    // Calculate camera circle frame size (large, almost touching edges)
    const cameraDiameter = min(width, height) * 0.85; // 85% of smaller dimension
    const cameraCenterX = width / 2;
    const cameraCenterY = height / 2;
    
    // Draw webcam video feed inside circular frame using blend mode masking
    if (webcamCapture && webcamCapture.loadedmetadata && webcamCapture.width > 0) {
        // Calculate video dimensions to fill the circle while maintaining aspect ratio
        const videoAspectRatio = webcamCapture.width / webcamCapture.height;
        let videoWidth = cameraDiameter;
        let videoHeight = cameraDiameter;
        
        // Scale to fill the circle (may crop edges)
        if (videoAspectRatio > 1) {
            // Video is wider than tall - scale by height
            videoWidth = cameraDiameter * videoAspectRatio;
        } else {
            // Video is taller than wide - scale by width
            videoHeight = cameraDiameter / videoAspectRatio;
        }
        
        // Draw video to a buffer first
        let videoBuffer = createGraphics(cameraDiameter, cameraDiameter);
        videoBuffer.imageMode(CENTER);
        videoBuffer.image(webcamCapture, cameraDiameter / 2, cameraDiameter / 2, videoWidth, videoHeight);
        videoBuffer.imageMode(CORNER);
        
        // Create or reuse mask image (cache it for performance)
        if (!cachedMaskImage || cachedMaskDiameter !== cameraDiameter) {
            cachedMaskImage = createImage(cameraDiameter, cameraDiameter);
            cachedMaskImage.loadPixels();
            const radius = cameraDiameter / 2;
            const centerX = radius;
            const centerY = radius;
            for (let y = 0; y < cameraDiameter; y++) {
                for (let x = 0; x < cameraDiameter; x++) {
                    const dist = sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
                    const index = (y * cameraDiameter + x) * 4;
                    if (dist <= radius) {
                        cachedMaskImage.pixels[index] = 255;     // R
                        cachedMaskImage.pixels[index + 1] = 255; // G
                        cachedMaskImage.pixels[index + 2] = 255; // B
                        cachedMaskImage.pixels[index + 3] = 255; // A
                    } else {
                        cachedMaskImage.pixels[index] = 0;       // R
                        cachedMaskImage.pixels[index + 1] = 0;   // G
                        cachedMaskImage.pixels[index + 2] = 0;   // B
                        cachedMaskImage.pixels[index + 3] = 0;   // A
                    }
                }
            }
            cachedMaskImage.updatePixels();
            cachedMaskDiameter = cameraDiameter;
        }
        
        // Apply mask to video buffer (convert buffer to image first)
        let videoImg = videoBuffer.get();
        videoImg.mask(cachedMaskImage);
        
        // Draw masked video centered
        push();
        imageMode(CENTER);
        image(videoImg, cameraCenterX, cameraCenterY);
        imageMode(CORNER);
        pop();
        
        // Draw blue circular frame border on top
        push();
        noFill();
        stroke(7, 109, 242); // Blue color #076DF2
        strokeWeight(8); // Thick border for camera frame
        ellipseMode(CENTER);
        ellipse(cameraCenterX, cameraCenterY, cameraDiameter, cameraDiameter);
        pop();
    } else {
        // Fallback: draw solid blue circle if webcam not ready
        push();
        fill(7, 109, 242); // Blue color #076DF2
        noStroke();
        ellipseMode(CENTER);
        ellipse(cameraCenterX, cameraCenterY, cameraDiameter, cameraDiameter);
        pop();
        
        // Show loading text if webcam is initializing
        if (webcamCapture && !webcamCapture.loadedmetadata) {
            push();
            textFont('VT323');
            textAlign(CENTER, CENTER);
            textSize(32);
            fill(255, 255, 255);
            text("Loading camera...", cameraCenterX, cameraCenterY);
            pop();
        }
    }
    
    // Debug: log camera frame info
    if (typeof frameCount !== 'undefined' && frameCount % 60 === 0) {
        console.log('drawStageX: Camera frame drawn at', cameraCenterX, cameraCenterY, 'diameter:', cameraDiameter);
    }
    
    // Text "CAMERA" removed - was blocking the webcam view
    
    // Draw text at bottom of circle - changes when yellow is clicked
    push();
    const diversityTextY = cameraCenterY + cameraDiameter * 0.15; // Lower part of circle
    
    // Show "press R-RECONSTRUCT to continue" only when yellow is clicked
    let displayText = "Diversity keeps the system running.";
    if (stageXYellowClicked) {
        displayText = "press R-RECONSTRUCT to continue";
    }
    
    // Calculate hover detection using same font settings as drawTextWithGlow
    push();
    textFont('VT323');
    textSize(32);
    const textW = textWidth(displayText);
    const textH = textAscent() + textDescent();
    pop();
    
    const textLeft = cameraCenterX - textW / 2;
    const textRight = cameraCenterX + textW / 2;
    const textTop = diversityTextY - textH / 2;
    const textBottom = diversityTextY + textH / 2;
    
    stageXHoveringDiversityText = (cursorX >= textLeft && cursorX <= textRight &&
                                   cursorY >= textTop && cursorY <= textBottom);
    
    // Read text when hovering (only for "Diversity keeps the system running.", not for "press R-RECONSTRUCT to continue")
    if (stageXHoveringDiversityText && !stageXYellowClicked && !stageXDiversityTextSpoken && typeof speakText === 'function') {
        speakText(displayText);
        stageXDiversityTextSpoken = true;
    } else if (!stageXHoveringDiversityText || stageXYellowClicked) {
        stageXDiversityTextSpoken = false; // Reset when unhovering or when text changes
    }
    
    // Draw text with glow effect (only for "Diversity keeps the system running.", not for "press R-RECONSTRUCT to continue")
    if (!stageXYellowClicked && typeof drawTextWithGlow === 'function') {
        drawTextWithGlow(displayText, cameraCenterX, diversityTextY,
                         [255, 255, 255], // White fill
                         [255, 255, 255], // White glow
                         32, 'VT323', 0, CENTER, CENTER);
    } else {
        // Fallback to regular text for "press R-RECONSTRUCT to continue"
        push();
        textFont('VT323');
        textAlign(CENTER, CENTER);
        textSize(32);
        fill(255, 255, 255); // White text
        noStroke();
        text(displayText, cameraCenterX, diversityTextY);
        pop();
    }
    pop();
    
    // Draw three icons at bottom of circle (blue, pink, yellow)
    const iconSize = cameraDiameter * 0.08; // 8% of circle diameter
    const iconY = cameraCenterY + cameraDiameter * 0.35; // Near bottom of circle
    const iconSpacing = cameraDiameter * 0.15; // Spacing between icons
    
    // Use cursor position from function scope (already defined at top of function)
    
    // Blue icon (left)
    if (typeof blueShapeImage !== 'undefined' && blueShapeImage && blueShapeImage.width > 0) {
        push();
        imageMode(CENTER);
        const blueAspectRatio = blueShapeImage.width / blueShapeImage.height;
        const blueIconX = cameraCenterX - iconSpacing;
        const blueIconW = iconSize * blueAspectRatio;
        const blueIconH = iconSize;
        
        // Check for click on blue icon
        const blueIconLeft = blueIconX - blueIconW / 2;
        const blueIconRight = blueIconX + blueIconW / 2;
        const blueIconTop = iconY - blueIconH / 2;
        const blueIconBottom = iconY + blueIconH / 2;
        stageXHoveringBlueIcon = cursorX >= blueIconLeft && cursorX <= blueIconRight && 
                                 cursorY >= blueIconTop && cursorY <= blueIconBottom;
        
        // Debug: log hover state (remove after testing)
        if (frameCount % 60 === 0 && stageXHoveringBlueIcon) {
            console.log('stageXHoveringBlueIcon:', stageXHoveringBlueIcon, 'cursorX:', cursorX, 'cursorY:', cursorY);
        }
        
            if (mouseIsPressed && stageXHoveringBlueIcon && !stageXFilterClickHandled) {
                stageXFilterColor = 'blue';
                stageXFilterStartTime = typeof millis !== 'undefined' ? millis() : 0;
                stageXFilterClickHandled = true;
                // Play turntable knob sound on click
                if (typeof playTurntableKnobSound === 'function') {
                    playTurntableKnobSound();
                }
            }
        
        // Add glow effect for blue icon
        drawingContext.shadowBlur = 20;
        drawingContext.shadowColor = 'rgba(7, 109, 242, 0.8)'; // Blue glow
        image(blueShapeImage, blueIconX, iconY, blueIconW, blueIconH);
        // Reset shadow
        drawingContext.shadowBlur = 0;
        drawingContext.shadowColor = 'transparent';
        imageMode(CORNER);
        pop();
    }
    
    // Pink icon (middle)
    if (typeof iconImage !== 'undefined' && iconImage && iconImage.width > 0) {
        push();
        imageMode(CENTER);
        const pinkAspectRatio = iconImage.width / iconImage.height;
        const pinkIconW = iconSize * pinkAspectRatio;
        const pinkIconH = iconSize;
        
        // Check for click on pink icon
        const pinkIconLeft = cameraCenterX - pinkIconW / 2;
        const pinkIconRight = cameraCenterX + pinkIconW / 2;
        const pinkIconTop = iconY - pinkIconH / 2;
        const pinkIconBottom = iconY + pinkIconH / 2;
        stageXHoveringPinkIcon = cursorX >= pinkIconLeft && cursorX <= pinkIconRight && 
                                 cursorY >= pinkIconTop && cursorY <= pinkIconBottom;
        
            if (mouseIsPressed && stageXHoveringPinkIcon && !stageXFilterClickHandled) {
                stageXFilterColor = 'pink';
                stageXFilterStartTime = typeof millis !== 'undefined' ? millis() : 0;
                stageXFilterClickHandled = true;
                // Play turntable knob sound on click
                if (typeof playTurntableKnobSound === 'function') {
                    playTurntableKnobSound();
                }
            }
        
        // Add glow effect for pink icon
        drawingContext.shadowBlur = 20;
        drawingContext.shadowColor = 'rgba(255, 192, 203, 0.8)'; // Pink glow
        image(iconImage, cameraCenterX, iconY, pinkIconW, pinkIconH);
        // Reset shadow
        drawingContext.shadowBlur = 0;
        drawingContext.shadowColor = 'transparent';
        imageMode(CORNER);
        pop();
    }
    
        // Yellow icon (right)
        if (typeof yellowShapeImage !== 'undefined' && yellowShapeImage && yellowShapeImage.width > 0) {
            push();
            imageMode(CENTER);
            const yellowAspectRatio = yellowShapeImage.width / yellowShapeImage.height;
            const yellowIconX = cameraCenterX + iconSpacing;
            const yellowIconW = iconSize * yellowAspectRatio;
            const yellowIconH = iconSize;
            
            // Check for click on yellow icon
            const yellowIconLeft = yellowIconX - yellowIconW / 2;
            const yellowIconRight = yellowIconX + yellowIconW / 2;
            const yellowIconTop = iconY - yellowIconH / 2;
            const yellowIconBottom = iconY + yellowIconH / 2;
            stageXHoveringYellowIcon = cursorX >= yellowIconLeft && cursorX <= yellowIconRight && 
                                       cursorY >= yellowIconTop && cursorY <= yellowIconBottom;
            
            if (mouseIsPressed && stageXHoveringYellowIcon && !stageXFilterClickHandled) {
                stageXFilterColor = 'yellow';
                stageXFilterStartTime = typeof millis !== 'undefined' ? millis() : 0;
                stageXFilterClickHandled = true;
                // Mark yellow as clicked to show "press R-RECONSTRUCT to continue" text
                stageXYellowClicked = true;
                // Play turntable knob sound on click
                if (typeof playTurntableKnobSound === 'function') {
                    playTurntableKnobSound();
                }
            }
            
            // Add glow effect for yellow icon
            drawingContext.shadowBlur = 20;
            drawingContext.shadowColor = 'rgba(255, 255, 0, 0.8)'; // Yellow glow
            image(yellowShapeImage, yellowIconX, iconY, yellowIconW, yellowIconH);
            // Reset shadow
            drawingContext.shadowBlur = 0;
            drawingContext.shadowColor = 'transparent';
            imageMode(CORNER);
            pop();
        }
    
    // Reset click handled flag when mouse is released
    if (!mouseIsPressed) {
        stageXFilterClickHandled = false;
    }
}

// Handle R key press to fade out and navigate to stage4
// This function should be called from draw() loop
function handleStageXRKey() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStageX = currentPage === 'stagex.html' || currentPage === 'stagex.htm';
    
    if (!isStageX) {
        return;
    }
    
    // Check if R key is pressed (case insensitive) - check both key and keyCode
    const isRKeyPressed = (typeof keyIsPressed !== 'undefined' && keyIsPressed && 
                          (typeof key !== 'undefined' && (key === 'r' || key === 'R')) ||
                          (typeof keyCode !== 'undefined' && keyCode === 82));
    
    if (isRKeyPressed && !stageXRKeyHandled && !stageXFadeOutActive) {
        stageXFadeOutActive = true;
        stageXFadeOutStartTime = typeof millis !== 'undefined' ? millis() : 0;
        stageXRKeyHandled = true;
        console.log('R key pressed - starting fade out to stage4');
    }
    
    // Reset handled flag when key is released
    if (!isRKeyPressed) {
        stageXRKeyHandled = false;
    }
}

// p5.js keyPressed callback for stagex
function keyPressed() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStageX = currentPage === 'stagex.html' || currentPage === 'stagex.htm';
    
    if (isStageX && !stageXFadeOutActive) {
        // Check if R key is pressed (case insensitive)
        if ((typeof key !== 'undefined' && (key === 'r' || key === 'R')) ||
            (typeof keyCode !== 'undefined' && keyCode === 82)) {
            if (!stageXRKeyHandled) {
                stageXFadeOutActive = true;
                stageXFadeOutStartTime = typeof millis !== 'undefined' ? millis() : 0;
                stageXRKeyHandled = true;
                console.log('R key pressed - starting fade out to stage4');
            }
        }
    }
}

// Draw fade out overlay for stagex
function drawStageXFadeOut() {
    if (!stageXFadeOutActive || !stageXFadeOutStartTime) {
        return;
    }
    
    const currentTime = typeof millis !== 'undefined' ? millis() : 0;
    const elapsed = currentTime - stageXFadeOutStartTime;
    const progress = constrain(elapsed / stageXFadeOutDuration, 0, 1);
    const fadeAlpha = 255 * progress; // Fade from 0 to 255 (black)
    
    // Draw black fade out overlay
    push();
    noStroke();
    fill(0, 0, 0, fadeAlpha);
    rect(0, 0, width, height);
    pop();
    
    // Navigate to stage4.html after fade out complete
    if (progress >= 1) {
        window.location.href = 'stage4.html';
    }
}

// Draw filter overlay for stagex
function drawStageXFilter() {
    if (!stageXFilterColor || !stageXFilterStartTime) {
        return;
    }
    
    const currentTime = typeof millis !== 'undefined' ? millis() : 0;
    const elapsed = currentTime - stageXFilterStartTime;
    
    // Fade in over duration, then stay at full opacity
    const fadeProgress = constrain(elapsed / stageXFilterDuration, 0, 1);
    const alpha = fadeProgress; // Full opacity for overlay blend mode
    
    // Define colors for each filter
    let filterColor;
    if (stageXFilterColor === 'blue') {
        filterColor = [7, 109, 242]; // Blue #076DF2
    } else if (stageXFilterColor === 'pink') {
        filterColor = [255, 20, 147]; // Pink #FF1493
    } else if (stageXFilterColor === 'yellow') {
        filterColor = [255, 255, 0]; // Yellow #FFFF00
    } else {
        return;
    }
    
    // Draw filter overlay with OVERLAY blend mode for true overlay effect
    push();
    blendMode(OVERLAY); // Use overlay blend mode for color mixing effect
    noStroke();
    fill(filterColor[0], filterColor[1], filterColor[2], alpha * 255);
    rect(0, 0, width, height);
    blendMode(BLEND); // Reset blend mode
    pop();
}
