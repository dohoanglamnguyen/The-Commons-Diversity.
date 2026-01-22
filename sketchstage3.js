// sketchstage3.js - Stage 3 specific code
// This file contains code specific to stage3.html
// It uses shared variables and functions from sketch.js and sketchstage2.js

// ========== GLITCH EFFECT FOR STAGE3 ==========
let glitchScanlines = []; // Pre-calculated scanline offsets for performance
let glitchLastUpdate = 0;
let glitchUpdateInterval = 50; // Update glitch every 50ms (not every frame for performance)

// Glitch effect for stage3 (lightweight, performance-optimized)
function applyGlitchEffectStage3() {
    const currentTime = millis();
    
    // Update glitch scanlines only every 50ms (not every frame) for performance
    if (currentTime - glitchLastUpdate >= glitchUpdateInterval) {
        glitchScanlines = [];
        // Only create 3-6 random scanlines per update (lightweight)
        const numScanlines = floor(random(3, 6));
        for (let i = 0; i < numScanlines; i++) {
            glitchScanlines.push({
                y: random(height),
                offset: random(-5, 5) // Small horizontal offset
            });
        }
        glitchLastUpdate = currentTime;
    }
    
    // Draw scanlines (horizontal glitch lines) - lightweight, no white
    if (glitchScanlines.length > 0 && random() < 0.4) { // Only 40% chance to draw
        push();
        noFill();
        stroke(255, 0, 0, 80); // Red glitch lines only (no white)
        strokeWeight(1);
        // Only draw 1-2 scanlines per frame for performance
        const numToDraw = min(2, glitchScanlines.length);
        for (let i = 0; i < numToDraw; i++) {
            const scanline = glitchScanlines[floor(random(glitchScanlines.length))];
            line(scanline.offset, scanline.y, scanline.offset + width, scanline.y);
        }
        noStroke();
        pop();
    }
    
    // RGB channel shift (very subtle, occasional) - lightweight, no white
    if (random() < 0.08) { // Only 8% chance per frame
        push();
        drawingContext.globalCompositeOperation = 'screen';
        const channel = floor(random(3)); // Random RGB channel
        if (channel === 0) {
            tint(255, 0, 0, 20); // Red
        } else if (channel === 1) {
            tint(0, 255, 0, 20); // Green
        } else {
            tint(0, 0, 255, 20); // Blue
        }
        translate(random(-1, 1), 0); // Very small horizontal shift
        rect(0, 0, width, height);
        noTint();
        drawingContext.globalCompositeOperation = 'source-over';
        pop();
    }
}

// Get stage3 shake offset (everything shakes continuously)
function getStage3ShakeOffset() {
    const shakeIntensity = 3; // Shake intensity for stage3
    const shakeSpeed = 20; // Shake frequency
    const t = millis() * 0.001;
    return {
        x: sin(TWO_PI * shakeSpeed * t) * shakeIntensity,
        y: cos(TWO_PI * shakeSpeed * t * 1.3) * shakeIntensity
    };
}

// Stage3-specific initialization
function initStage3() {
    console.log('Stage 3 initialized');
    console.log('Width:', width, 'Height:', height);
    
    // Initialize color groups (shared from sketchstage2.js)
    if (typeof initColorGroups === 'function') {
        initColorGroups();
    }
    
    // Don't create initial circles in stage3 - only spawn blue babies at final positions
    if (typeof babies !== 'undefined') {
        babies = []; // Clear any existing babies
    }
    
    // Reset attached babies lists
    if (typeof blueGroup !== 'undefined') {
        blueGroup.attachedBabies = [];
    }
    if (typeof pinkGroup !== 'undefined') {
        pinkGroup.attachedBabies = [];
    }
    if (typeof yellowGroup !== 'undefined') {
        yellowGroup.attachedBabies = [];
    }
    
    // Wait a bit for everything to initialize, then create blue babies attached to blue shape
    // Stage3 should show stage2 after all animations complete (all babies transformed and attached)
    // This includes: 50 initial babies attached around blue shape + 300 babies spawned after click (expanded to fill screen)
    function createStage3Babies() {
        // Check if blueShapeImage is loaded
        if (typeof blueShapeImage === 'undefined' || !blueShapeImage || blueShapeImage.width === 0) {
            console.warn('initStage3: blueShapeImage not loaded yet, retrying...');
            setTimeout(createStage3Babies, 200);
            return;
        }
        
        if (typeof blueGroup !== 'undefined' && blueGroup && blueGroup.center && typeof Baby !== 'undefined') {
            // PART 1: Create 50 babies that are already transformed and attached to blue shape (initial spawn)
            const totalAttachedBabies = 50;
            const baseRadius = blueGroup.size / 2;
            const babySize = 15; // Standard baby size
            const iconSize = babySize * 2; // Icon size when transformed (from Baby.display: initialSize * 2)
            const minSpacing = iconSize * 1.2; // Minimum spacing between babies to avoid overlap (20% padding)
            
            for (let i = 0; i < totalAttachedBabies; i++) {
                // Calculate attachment position using multi-ring system with increased spacing
                let attachRadius;
                let babiesInRing;
                let indexInRing;
                
                if (i <= 15) {
                    // Ring 1: babies 0-15 (16 babies) - inner ring
                    babiesInRing = 16;
                    indexInRing = i;
                    attachRadius = baseRadius + minSpacing * 3; // Inner ring - increased spacing
                } else if (i <= 35) {
                    // Ring 2: babies 16-35 (20 babies) - middle ring
                    babiesInRing = 20;
                    indexInRing = i - 16;
                    attachRadius = baseRadius + minSpacing * 5; // Middle ring - increased spacing
                } else {
                    // Ring 3: babies 36-49 (14 babies) - outer ring
                    babiesInRing = 14;
                    indexInRing = i - 36;
                    attachRadius = baseRadius + minSpacing * 7; // Outer ring - increased spacing
                }
                
                // Calculate angle within the ring for even distribution
                const attachedAngle = (TWO_PI / babiesInRing) * indexInRing;
                
                // Calculate attachment position
                const attachX = blueGroup.center.x + cos(attachedAngle) * attachRadius;
                const attachY = blueGroup.center.y + sin(attachedAngle) * attachRadius;
                
                // Create baby at attachment position
                const baby = new Baby(attachX, attachY, blueGroup);
                
                // Set as transformed and attached
                baby.transformedGroup = blueGroup;
                baby.hasTransformed = true;
                baby.isTransforming = false; // Already transformed
                baby.targetGroup = blueGroup;
                baby.isAttached = true;
                baby.attachedIndex = i; // Cache index
                baby.attachedAngle = attachedAngle;
                baby.attachedPosition = createVector(attachX, attachY);
                baby.position.set(attachX, attachY);
                baby.velocity.mult(0); // No movement (static)
                baby.isExpanding = false; // No expansion
                baby.initialSize = baby.size; // Ensure initialSize is set for proper icon size
                
                // Add to blueGroup's attached babies list
                if (typeof blueGroup.attachedBabies !== 'undefined') {
                    blueGroup.attachedBabies.push(baby);
                }
                
                // Add to babies array
                if (typeof babies !== 'undefined') {
                    babies.push(baby);
                } else {
                    console.error('babies array is undefined!');
                }
            }
            
            // PART 2: Create 300 babies that were spawned after click (expanded to fill entire screen)
            // These babies are already at their final positions after expansion animation
            // They should spread out from blue shape to fill entire screen without overlapping
            const spawnCount = 300;
            const babySizeExpanded = 15; // Standard baby size (same as PART 1)
            const iconSizeExpanded = babySizeExpanded * 2; // Icon size when transformed (30px)
            const minSpacingExpanded = iconSizeExpanded * 1.05; // Minimum spacing to avoid overlap (5% padding = 31.5px)
            
            // Calculate grid-based distribution with proper spacing to avoid overlap
            // Use a simpler approach: calculate grid that ensures spacing
            const gridCols = ceil(sqrt(spawnCount * (width / height))); // Adjust for aspect ratio
            const gridRows = ceil(spawnCount / gridCols);
            
            // Calculate actual spacing based on grid (ensures minimum spacing)
            const cellWidth = width / gridCols;
            const cellHeight = height / gridRows;
            
            // Store created positions to check for overlaps (simplified)
            const createdPositions = [];
            
            for (let i = 0; i < spawnCount; i++) {
                try {
                    // Calculate target position using grid with proper spacing
                    const col = i % gridCols;
                    const row = floor(i / gridCols);
                    
                    // Map grid position to screen coordinates (centered in cell)
                    let targetX = (col + 0.5) * cellWidth;
                    let targetY = (row + 0.5) * cellHeight;
                    
                    // Simple overlap check and adjustment (max 2 attempts to avoid infinite loop)
                    let finalX = targetX;
                    let finalY = targetY;
                    let maxAttempts = 2;
                    let attempt = 0;
                    
                    while (attempt < maxAttempts) {
                        let hasOverlap = false;
                        
                        // Check overlap with attached babies
                        for (let j = 0; j < totalAttachedBabies && j < babies.length; j++) {
                            const existingBaby = babies[j];
                            if (existingBaby && existingBaby.position) {
                                const dx = finalX - existingBaby.position.x;
                                const dy = finalY - existingBaby.position.y;
                                const distSq = dx * dx + dy * dy;
                                const minDistSq = minSpacingExpanded * minSpacingExpanded;
                                if (distSq < minDistSq && distSq > 0) {
                                    hasOverlap = true;
                                    // Push away from attached baby
                                    const dist = sqrt(distSq);
                                    const angle = atan2(dy, dx);
                                    finalX = existingBaby.position.x + cos(angle) * minSpacingExpanded;
                                    finalY = existingBaby.position.y + sin(angle) * minSpacingExpanded;
                                    break;
                                }
                            }
                        }
                        
                        // Check overlap with previously created expanded babies
                        if (!hasOverlap) {
                            for (let k = 0; k < createdPositions.length; k++) {
                                const pos = createdPositions[k];
                                const dx = finalX - pos.x;
                                const dy = finalY - pos.y;
                                const distSq = dx * dx + dy * dy;
                                const minDistSq = minSpacingExpanded * minSpacingExpanded;
                                if (distSq < minDistSq && distSq > 0) {
                                    hasOverlap = true;
                                    // Push away from existing position
                                    const dist = sqrt(distSq);
                                    const angle = atan2(dy, dx);
                                    finalX = pos.x + cos(angle) * minSpacingExpanded;
                                    finalY = pos.y + sin(angle) * minSpacingExpanded;
                                    break;
                                }
                            }
                        }
                        
                        if (!hasOverlap) break;
                        attempt++;
                    }
                    
                    // Ensure target is within screen bounds
                    const clampedX = constrain(finalX, minSpacingExpanded, width - minSpacingExpanded);
                    const clampedY = constrain(finalY, minSpacingExpanded, height - minSpacingExpanded);
                    
                    // Create baby at final expanded position (already expanded, no animation)
                    const baby = new Baby(clampedX, clampedY, blueGroup);
                    
                    // Set as transformed (blue baby, not circle)
                    baby.transformedGroup = blueGroup;
                    baby.hasTransformed = true;
                    baby.isTransforming = false;
                    baby.targetGroup = blueGroup;
                    baby.isAttached = false; // Not attached, just spread across screen
                    baby.position.set(clampedX, clampedY);
                    baby.velocity.mult(0); // No movement (static)
                    baby.isExpanding = false; // Already expanded to final position
                    baby.initialSize = baby.size; // Ensure initialSize is set for proper icon size
                    
                    // Store position to check for future overlaps
                    createdPositions.push(createVector(clampedX, clampedY));
                    
                    // Add to babies array
                    if (typeof babies !== 'undefined') {
                        babies.push(baby);
                    } else {
                        console.error('babies array is undefined!');
                    }
                } catch (e) {
                    console.error('Error creating expanded baby', i, ':', e);
                    // Continue with next baby even if this one fails
                }
            }
            
            console.log('initStage3: Created', babies.length, 'babies (50 attached + 300 expanded)');
            console.log('initStage3: blueShapeImage loaded?', typeof blueShapeImage !== 'undefined' && blueShapeImage && blueShapeImage.width > 0);
            console.log('initStage3: blueShapeImage dimensions:', typeof blueShapeImage !== 'undefined' && blueShapeImage ? `${blueShapeImage.width}x${blueShapeImage.height}` : 'undefined');
            if (babies.length > 0) {
                console.log('initStage3: First baby state:', {
                    hasTransformed: babies[0].hasTransformed,
                    transformedGroup: babies[0].transformedGroup,
                    position: babies[0].position,
                    initialSize: babies[0].initialSize,
                    size: babies[0].size
                });
                console.log('initStage3: Last baby (expanded) state:', {
                    hasTransformed: babies[babies.length - 1].hasTransformed,
                    transformedGroup: babies[babies.length - 1].transformedGroup,
                    position: babies[babies.length - 1].position,
                    initialSize: babies[babies.length - 1].initialSize
                });
            }
        } else {
            // Retry if blueGroup not ready yet
            console.warn('initStage3: blueGroup or Baby class not ready, retrying...');
            console.warn('initStage3: blueGroup:', typeof blueGroup, blueGroup);
            console.warn('initStage3: Baby class:', typeof Baby);
            setTimeout(createStage3Babies, 200);
        }
    }
    
    setTimeout(createStage3Babies, 500);
}

// Stage3-specific draw function - draw static babies only (no updates)
function drawStage3Babies() {
    // Early exit if no babies
    if (typeof babies === 'undefined' || !babies || babies.length === 0) {
        return;
    }
    
    // In stage3, only draw babies (no updates, no flocking - everything is static)
    // Draw all babies - they should all be transformed to blue
    let drawnCount = 0;
    for (let i = 0; i < babies.length; i++) {
        if (babies[i]) {
            // Ensure baby is properly set up for stage3 display
            const baby = babies[i];
            // Make sure it's marked as transformed if it's a blue baby
            if (baby.transformedGroup === blueGroup || baby.targetGroup === blueGroup) {
                if (!baby.hasTransformed) {
                    baby.hasTransformed = true;
                }
                // Ensure initialSize is set
                if (!baby.initialSize) {
                    baby.initialSize = baby.size || 15;
                }
            }
            baby.display();
            drawnCount++;
        }
    }
    
    // Debug log every 60 frames (once per second at 60fps)
    if (frameCount % 60 === 0 && drawnCount > 0) {
        console.log('drawStage3Babies: Drawing', drawnCount, 'babies');
    }
}

// Stage3-specific draw function - draw blue overlay
function drawStage3BlueOverlay() {
    push();
    noStroke();
    fill(7, 109, 242, 255 * 0.7); // Blue with 70% opacity
    rect(0, 0, width, height);
    pop();
}

// Stage3-specific draw function - draw pink and yellow SVG (static, no animation, black color)
function drawStage3PinkYellow() {
    // Draw pink SVG - static, no animation, black color, correct size and position
    if (typeof pinkGroup !== 'undefined' && pinkGroup && pinkGroup.center && typeof iconImage !== 'undefined' && iconImage && iconImage.width > 0) {
        push();
        translate(pinkGroup.center.x, pinkGroup.center.y);
        imageMode(CENTER);
        // Apply black filter using blendMode MULTIPLY and tint
        blendMode(MULTIPLY);
        tint(0, 0, 0, 255); // Pure black tint
        const pinkAspectRatio = iconImage.width / iconImage.height;
        image(iconImage, 0, 0, pinkGroup.size * pinkAspectRatio, pinkGroup.size);
        noTint();
        blendMode(BLEND);
        imageMode(CORNER);
        pop();
    }
    
    // Draw yellow SVG - static, no animation, black color, correct size and position
    if (typeof yellowGroup !== 'undefined' && yellowGroup && yellowGroup.center && typeof yellowShapeImage !== 'undefined' && yellowShapeImage && yellowShapeImage.width > 0) {
        push();
        translate(yellowGroup.center.x, yellowGroup.center.y);
        imageMode(CENTER);
        // Apply black filter using blendMode MULTIPLY and tint
        blendMode(MULTIPLY);
        tint(0, 0, 0, 255); // Pure black tint
        const yellowAspectRatio = yellowShapeImage.width / yellowShapeImage.height;
        image(yellowShapeImage, 0, 0, yellowGroup.size * yellowAspectRatio, yellowGroup.size);
        noTint();
        blendMode(BLEND);
        imageMode(CORNER);
        pop();
    }
}

// ========== INTENSE GLITCH AND FADE OUT FOR STAGE3 ==========
let isStage3GlitchFadeOutActive = false;
let stage3GlitchFadeOutStartTime = 0;
let stage3GlitchFadeOutDuration = 2000; // 2 seconds
let stage3IntenseGlitchActive = false;

// Start intense glitch and fade out effect for stage3
function startStage3GlitchFadeOut() {
    isStage3GlitchFadeOutActive = true;
    stage3GlitchFadeOutStartTime = millis();
    stage3IntenseGlitchActive = true;
}

// Get intense glitch offset for stage3 (when clicking blue)
function getStage3IntenseGlitchOffset() {
    if (!stage3IntenseGlitchActive) {
        return { x: 0, y: 0 };
    }
    const t = millis() * 0.001;
    const intensity = 20; // Very intense glitch
    const speed = 50; // Very fast glitch
    return {
        x: (random() - 0.5) * intensity * 2,
        y: (random() - 0.5) * intensity * 2
    };
}

// Apply intense glitch effect for stage3 (when clicking blue)
function applyStage3IntenseGlitch() {
    if (!stage3IntenseGlitchActive) return;
    
    const currentTime = millis();
    
    // Intense RGB channel shift
    if (random() < 0.5) { // 50% chance per frame
        push();
        drawingContext.globalCompositeOperation = 'screen';
        const channel = floor(random(3)); // Random RGB channel
        if (channel === 0) {
            tint(255, 0, 0, 100); // Red
        } else if (channel === 1) {
            tint(0, 255, 0, 100); // Green
        } else {
            tint(0, 0, 255, 100); // Blue
        }
        translate(random(-10, 10), random(-10, 10)); // Large shift
        rect(0, 0, width, height);
        noTint();
        drawingContext.globalCompositeOperation = 'source-over';
        pop();
    }
    
    // Intense scanlines
    if (random() < 0.7) { // 70% chance per frame
        push();
        noFill();
        stroke(255, 0, 0, 200); // Bright red scanlines
        strokeWeight(2);
        for (let i = 0; i < 10; i++) {
            const y = random(height);
            const offset = random(-20, 20);
            line(offset, y, offset + width, y);
        }
        noStroke();
        pop();
    }
    
    // White flash effect
    if (random() < 0.1) { // 10% chance per frame
        push();
        noStroke();
        fill(255, 255, 255, 150);
        rect(0, 0, width, height);
        pop();
    }
}

// Get fade out progress for stage3 (when clicking blue)
function getStage3FadeOutProgress() {
    if (!isStage3GlitchFadeOutActive) {
        return 0;
    }
    const elapsed = millis() - stage3GlitchFadeOutStartTime;
    return min(elapsed / stage3GlitchFadeOutDuration, 1);
}

// Draw fade out overlay for stage3 (black fade)
function drawStage3FadeOut() {
    if (!isStage3GlitchFadeOutActive) {
        return;
    }
    const progress = getStage3FadeOutProgress();
    const fadeAlpha = progress * 255; // 0 to 255
    
    push();
    noStroke();
    fill(0, 0, 0, fadeAlpha); // Black fade out
    rect(0, 0, width, height);
    pop();
    
    // Navigate to stagex.html after fade out complete
    if (progress >= 1) {
        window.location.href = 'stagex.html';
    }
}
