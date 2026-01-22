// sketchending.js - Ending page specific code
// This file contains code specific to ending.html

// Ending button states
let endingHoveringBlueButton = false;
let endingHoveringPinkButton = false;
let endingButtonClickHandled = false;
let endingFadeOutActive = false;
let endingFadeOutStartTime = null;
let endingFadeOutDuration = 1000; // 1 second fade out

// Ending-specific initialization
function initEnding() {
    console.log('Ending page initialized');
    console.log('Width:', width, 'Height:', height);
    
    // Reset states
    endingHoveringBlueButton = false;
    endingHoveringPinkButton = false;
    endingButtonClickHandled = false;
    endingFadeOutActive = false;
    endingFadeOutStartTime = null;
}

// Ending-specific draw function
function drawEnding() {
    // Safety check: ensure width/height are available
    if (typeof width === 'undefined' || typeof height === 'undefined' || width === 0 || height === 0) {
        console.warn('drawEnding: width/height not available');
        return;
    }
    
    // Draw "Restart?" text in yellow with glow (same style as "Do you trust the system?" in index.html)
    const restartTextY = height * 0.4; // Slightly above center
    const restartTextX = width / 2;
    if (typeof drawTextWithGlow === 'function') {
        drawTextWithGlow("Restart?", restartTextX, restartTextY,
                         [255, 255, 0], // Yellow fill
                         [255, 255, 0], // Yellow glow
                         60, 'VT323', 0, CENTER, CENTER);
    } else {
        // Fallback if drawTextWithGlow is not available
        push();
        textFont('VT323');
        textAlign(CENTER, CENTER);
        textSize(60);
        fill(255, 255, 0); // Yellow color
        noStroke();
        text("Restart?", restartTextX, restartTextY);
        pop();
    }
    
    // Draw two "yes" buttons - blue box (left) and pink box (right)
    const buttonWidth = 200;
    const buttonHeight = 80;
    const buttonY = height * 0.6; // Below the text
    const buttonSpacing = 100; // Space between buttons
    const leftButtonX = width / 2 - buttonWidth - buttonSpacing / 2;
    const rightButtonX = width / 2 + buttonSpacing / 2;
    
    // Get cursor position for hover detection
    let cursorX = typeof mouseX !== 'undefined' ? mouseX : 0;
    let cursorY = typeof mouseY !== 'undefined' ? mouseY : 0;
    if (typeof virtualCursor !== 'undefined' && virtualCursor) {
        cursorX = virtualCursor.x;
        cursorY = virtualCursor.y;
    }
    
    // Check hover states
    endingHoveringBlueButton = (cursorX >= leftButtonX && cursorX <= leftButtonX + buttonWidth &&
                               cursorY >= buttonY - buttonHeight / 2 && cursorY <= buttonY + buttonHeight / 2);
    endingHoveringPinkButton = (cursorX >= rightButtonX && cursorX <= rightButtonX + buttonWidth &&
                              cursorY >= buttonY - buttonHeight / 2 && cursorY <= buttonY + buttonHeight / 2);
    
    // Handle click on buttons
    if (mouseIsPressed && !endingFadeOutActive && (endingHoveringBlueButton || endingHoveringPinkButton)) {
        if (!endingButtonClickHandled) {
            // Play turntable knob sound
            if (typeof playTurntableKnobSound === 'function') {
                playTurntableKnobSound();
            }
            // Start fade out
            endingFadeOutActive = true;
            endingFadeOutStartTime = typeof millis !== 'undefined' ? millis() : 0;
            endingButtonClickHandled = true;
        }
    } else if (!mouseIsPressed) {
        endingButtonClickHandled = false;
    }
    
    // Blue "yes" button (left) - using blue box SVG with hover glow effect
    if (typeof blueBoxImage !== 'undefined' && blueBoxImage && blueBoxImage.width > 0) {
        push();
        blendMode(BLEND); // Ensure normal blend mode
        colorMode(RGB, 255); // Ensure RGB color mode
        noTint(); // Reset any previous tint
        
        if (endingHoveringBlueButton) {
            // Increase brightness when hovering - make it glow (40% brighter)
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
        
        imageMode(CORNER);
        image(blueBoxImage, leftButtonX, buttonY - buttonHeight / 2, buttonWidth, buttonHeight);
        noTint(); // Reset tint for text
        
        // "yes" text on blue button with glow (same style as index.html)
        if (typeof drawTextWithGlow === 'function') {
            drawTextWithGlow("yes", leftButtonX + buttonWidth / 2, buttonY,
                             [255, 255, 255], // White fill
                             [255, 255, 255], // White glow
                             32, 'VT323', 0, CENTER, CENTER);
        } else {
            // Fallback
            textFont('VT323');
            textAlign(CENTER, CENTER);
            textSize(32);
            fill(255, 255, 255); // White text
            text("yes", leftButtonX + buttonWidth / 2, buttonY);
        }
        imageMode(CORNER);
        pop();
    } else {
        // Fallback: draw rectangle if image not loaded
        push();
        if (endingHoveringBlueButton) {
            // Glow effect for fallback rectangle
            const brightnessBoost = 1.4;
            fill(
                min(7 * brightnessBoost, 255), 
                min(109 * brightnessBoost, 255), 
                min(242 * brightnessBoost, 255)
            );
        } else {
            fill(7, 109, 242); // Blue color #076DF2
        }
        noStroke();
        rect(leftButtonX, buttonY - buttonHeight / 2, buttonWidth, buttonHeight);
        // "yes" text with glow (fallback)
        if (typeof drawTextWithGlow === 'function') {
            drawTextWithGlow("yes", leftButtonX + buttonWidth / 2, buttonY,
                             [255, 255, 255], // White fill
                             [255, 255, 255], // White glow
                             32, 'VT323', 0, CENTER, CENTER);
        } else {
            textFont('VT323');
            textAlign(CENTER, CENTER);
            textSize(32);
            fill(255, 255, 255);
            text("yes", leftButtonX + buttonWidth / 2, buttonY);
        }
        pop();
    }
    
    // Pink "yes" button (right) - using pink box SVG with hover glow effect
    if (typeof pinkBoxImage !== 'undefined' && pinkBoxImage && pinkBoxImage.width > 0) {
        push();
        blendMode(BLEND); // Ensure normal blend mode
        colorMode(RGB, 255); // Ensure RGB color mode
        noTint(); // Reset any previous tint
        
        if (endingHoveringPinkButton) {
            // Increase brightness when hovering - make it glow (40% brighter)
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
        
        imageMode(CORNER);
        image(pinkBoxImage, rightButtonX, buttonY - buttonHeight / 2, buttonWidth, buttonHeight);
        noTint(); // Reset tint for text
        
        // "yes" text on pink button with glow (same style as index.html)
        if (typeof drawTextWithGlow === 'function') {
            drawTextWithGlow("yes", rightButtonX + buttonWidth / 2, buttonY,
                             [255, 255, 255], // White fill
                             [255, 255, 255], // White glow
                             32, 'VT323', 0, CENTER, CENTER);
        } else {
            // Fallback
            textFont('VT323');
            textAlign(CENTER, CENTER);
            textSize(32);
            fill(255, 255, 255); // White text
            text("yes", rightButtonX + buttonWidth / 2, buttonY);
        }
        imageMode(CORNER);
        pop();
    } else {
        // Fallback: draw rectangle if image not loaded
        push();
        if (endingHoveringPinkButton) {
            // Glow effect for fallback rectangle
            const brightnessBoost = 1.4;
            fill(
                min(242 * brightnessBoost, 255), 
                min(53 * brightnessBoost, 255), 
                min(141 * brightnessBoost, 255)
            );
        } else {
            fill(255, 20, 147); // Pink color #FF1493
        }
        noStroke();
        rect(rightButtonX, buttonY - buttonHeight / 2, buttonWidth, buttonHeight);
        // "yes" text with glow (fallback)
        if (typeof drawTextWithGlow === 'function') {
            drawTextWithGlow("yes", rightButtonX + buttonWidth / 2, buttonY,
                             [255, 255, 255], // White fill
                             [255, 255, 255], // White glow
                             32, 'VT323', 0, CENTER, CENTER);
        } else {
            textFont('VT323');
            textAlign(CENTER, CENTER);
            textSize(32);
            fill(255, 255, 255);
            text("yes", rightButtonX + buttonWidth / 2, buttonY);
        }
        pop();
    }
    
    // Draw fade out overlay if active
    if (endingFadeOutActive && endingFadeOutStartTime) {
        const currentTime = typeof millis !== 'undefined' ? millis() : 0;
        const elapsed = currentTime - endingFadeOutStartTime;
        const progress = constrain(elapsed / endingFadeOutDuration, 0, 1);
        const fadeAlpha = 255 * progress; // Fade from 0 to 255 (black)
        
        // Draw black fade out overlay
        push();
        noStroke();
        fill(0, 0, 0, fadeAlpha);
        rect(0, 0, width, height);
        pop();
        
        // Navigate to index.html after fade out complete
        if (progress >= 1) {
            window.location.href = 'index.html';
        }
    }
}
