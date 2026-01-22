// sketchstage4.js - Stage 4 specific code
// This file contains code specific to stage4.html
// It uses shared variables and functions from sketch.js, sketchstage2.js, sketchstage3.js, and sketchstagex.js

// Circle class for stage4
class Stage4Circle {
    constructor(x, y) {
        this.position = createVector(x, y);
        // Give stronger initial velocity to spread out faster
        this.velocity = createVector(random(-4, 4), random(-4, 4));
        this.size = 15; // Same size as stage2 circles
        this.radius = this.size / 2;
        this.isAttached = false;
        this.attachedTo = null; // 'blue', 'pink', or 'yellow'
        this.attachedPosition = null; // Position where it's attached
        this.hasCounted = false; // Track if we've already incremented the count
        this.collisionConnections = []; // Array of circles this circle is connected to via collision
    }
    
    update(circles, blueGroup, pinkGroup, yellowGroup) {
        if (this.isAttached) {
            return; // Don't update if attached
        }
        
        // Calculate time progress once at the start (used throughout function)
        const currentTime = typeof millis !== 'undefined' ? millis() : 0;
        const elapsed = stage4StartTime ? currentTime - stage4StartTime : 0;
        const timeProgress = elapsed / stage4TimeLimit; // 0 to 1 over 15 seconds
        
        // Collision with other circles
        for (let other of circles) {
            if (other === this || other.isAttached) continue;
            
            const dist = p5.Vector.dist(this.position, other.position);
            const minDist = this.radius + other.radius;
            
            if (dist < minDist && dist > 0) {
                // Track collision connection (for drawing lines)
                if (this.collisionConnections.indexOf(other) === -1) {
                    this.collisionConnections.push(other);
                }
                if (other.collisionConnections.indexOf(this) === -1) {
                    other.collisionConnections.push(this);
                }
                
                // Collision response - push away with stronger force
                const angle = atan2(this.position.y - other.position.y, 
                                   this.position.x - other.position.x);
                const overlap = minDist - dist;
                
                // Separate circles (push them apart)
                const separationX = cos(angle) * overlap * 0.5;
                const separationY = sin(angle) * overlap * 0.5;
                this.position.x += separationX;
                this.position.y += separationY;
                other.position.x -= separationX;
                other.position.y -= separationY;
                
                // Elastic collision - bounce with more energy
                const dx = this.position.x - other.position.x;
                const dy = this.position.y - other.position.y;
                const distance = sqrt(dx * dx + dy * dy);
                if (distance > 0) {
                    const nx = dx / distance;
                    const ny = dy / distance;
                    
                    // Relative velocity
                    const relativeVelX = this.velocity.x - other.velocity.x;
                    const relativeVelY = this.velocity.y - other.velocity.y;
                    const dot = relativeVelX * nx + relativeVelY * ny;
                    
                    // Elastic collision response (bounce)
                    if (dot > 0) {
                        const bounceStrength = 1.2; // Stronger bounce
                        const impulse = dot * bounceStrength;
                        this.velocity.x -= impulse * nx;
                        this.velocity.y -= impulse * ny;
                        other.velocity.x += impulse * nx;
                        other.velocity.y += impulse * ny;
                    }
                }
            } else {
                // Remove connection if circles are too far apart
                const maxConnectionDist = minDist * 3; // Keep connection if within 3x collision distance
                if (dist > maxConnectionDist) {
                    const thisIndex = this.collisionConnections.indexOf(other);
                    if (thisIndex > -1) {
                        this.collisionConnections.splice(thisIndex, 1);
                    }
                    const otherIndex = other.collisionConnections.indexOf(this);
                    if (otherIndex > -1) {
                        other.collisionConnections.splice(otherIndex, 1);
                    }
                }
            }
        }
        
        // Attract to nearest shape if moving slowly (help circles reach shapes)
        
        // If circle is moving slowly, attract to nearest shape
        const speed = this.velocity.mag();
        const slowSpeedThreshold = 0.5; // Consider slow if speed < 0.5
        
        if (speed < slowSpeedThreshold && !this.isAttached) {
            // Find nearest shape
            let nearestShape = null;
            let nearestDist = Infinity;
            
            const shapeSize = min(width, height) * 0.25;
            
            if (blueGroup && blueGroup.center) {
                const dist = p5.Vector.dist(this.position, blueGroup.center);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearestShape = blueGroup;
                }
            }
            if (pinkGroup && pinkGroup.center) {
                const dist = p5.Vector.dist(this.position, pinkGroup.center);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearestShape = pinkGroup;
                }
            }
            if (yellowGroup && yellowGroup.center) {
                const dist = p5.Vector.dist(this.position, yellowGroup.center);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearestShape = yellowGroup;
                }
            }
            
            // Apply attraction force to nearest shape (stronger over time)
            if (nearestShape && nearestShape.center) {
                const attractionStrength = 0.05 + (timeProgress * 0.15); // Increase from 0.05 to 0.2 over 15s
                const toShape = p5.Vector.sub(nearestShape.center, this.position);
                toShape.normalize();
                toShape.mult(attractionStrength);
                this.velocity.add(toShape);
            }
            
            // Also boost speed if too slow (increase over time)
            if (speed < 0.3) {
                const speedBoost = 0.1 + (timeProgress * 0.2); // Increase from 0.1 to 0.3 over 15s
                this.velocity.normalize();
                this.velocity.mult(speed + speedBoost);
            }
        }
        
        // Check collision with shapes
        const shapeSize = min(width, height) * 0.25;
        const halfShapeSize = shapeSize * 0.5;
        
        // Blue shape collision
        if (blueGroup && blueGroup.center) {
            const blueX = blueGroup.center.x - halfShapeSize;
            const blueY = blueGroup.center.y - halfShapeSize;
            const blueX2 = blueX + shapeSize;
            const blueY2 = blueY + shapeSize;
            
            if (this.position.x >= blueX && this.position.x <= blueX2 &&
                this.position.y >= blueY && this.position.y <= blueY2) {
                // Attach to blue
                this.isAttached = true;
                this.attachedTo = 'blue';
                this.attachedPosition = createVector(this.position.x, this.position.y);
                this.velocity.mult(0); // Stop movement
                // Increment attached count for blue
                if (typeof stage4BlueAttachedCount !== 'undefined') {
                    stage4BlueAttachedCount++;
                }
                return;
            }
        }
        
        // Pink shape collision
        if (pinkGroup && pinkGroup.center) {
            const pinkX = pinkGroup.center.x - halfShapeSize;
            const pinkY = pinkGroup.center.y - halfShapeSize;
            const pinkX2 = pinkX + shapeSize;
            const pinkY2 = pinkY + shapeSize;
            
            if (this.position.x >= pinkX && this.position.x <= pinkX2 &&
                this.position.y >= pinkY && this.position.y <= pinkY2) {
                // Attach to pink
                this.isAttached = true;
                this.attachedTo = 'pink';
                this.attachedPosition = createVector(this.position.x, this.position.y);
                this.velocity.mult(0); // Stop movement
                // Increment attached count for pink (only once)
                if (!this.hasCounted && typeof stage4PinkAttachedCount !== 'undefined') {
                    stage4PinkAttachedCount++;
                    this.hasCounted = true;
                }
                return;
            }
        }
        
        // Yellow shape collision
        if (yellowGroup && yellowGroup.center) {
            const yellowX = yellowGroup.center.x - halfShapeSize;
            const yellowY = yellowGroup.center.y - halfShapeSize;
            const yellowX2 = yellowX + shapeSize;
            const yellowY2 = yellowY + shapeSize;
            
            if (this.position.x >= yellowX && this.position.x <= yellowX2 &&
                this.position.y >= yellowY && this.position.y <= yellowY2) {
                // Attach to yellow
                this.isAttached = true;
                this.attachedTo = 'yellow';
                this.attachedPosition = createVector(this.position.x, this.position.y);
                this.velocity.mult(0); // Stop movement
                // Increment attached count for yellow (only once)
                if (!this.hasCounted && typeof stage4YellowAttachedCount !== 'undefined') {
                    stage4YellowAttachedCount++;
                    this.hasCounted = true;
                }
                return;
            }
        }
        
        // Update position
        this.position.add(this.velocity);
        
        // Boundary collision (bounce off screen edges) - stronger bounce
        if (this.position.x - this.radius < 0) {
            this.velocity.x *= -0.9; // Bounce back (keep most velocity)
            this.position.x = this.radius; // Keep inside screen
        } else if (this.position.x + this.radius > width) {
            this.velocity.x *= -0.9; // Bounce back
            this.position.x = width - this.radius; // Keep inside screen
        }
        
        if (this.position.y - this.radius < 0) {
            this.velocity.y *= -0.9; // Bounce back
            this.position.y = this.radius; // Keep inside screen
        } else if (this.position.y + this.radius > height) {
            this.velocity.y *= -0.9; // Bounce back
            this.position.y = height - this.radius; // Keep inside screen
        }
        
        // Reduce friction over time (so circles keep moving and reach shapes)
        // Reuse currentTime and timeProgress from earlier in function
        // Friction decreases over time (from 0.998 to 0.9995) so circles move faster
        const friction = 0.998 + (timeProgress * 0.0015); // Less friction over time
        this.velocity.mult(friction);
    }
    
    display() {
        push();
        translate(this.position.x, this.position.y);
        
        // If attached, draw mini shape icon instead of circle
        if (this.isAttached && this.attachedTo) {
            let shapeImage = null;
            let aspectRatio = 1;
            
            if (this.attachedTo === 'blue' && typeof blueShapeImage !== 'undefined' && blueShapeImage && blueShapeImage.width > 0) {
                shapeImage = blueShapeImage;
                aspectRatio = blueShapeImage.width / blueShapeImage.height;
            } else if (this.attachedTo === 'pink' && typeof iconImage !== 'undefined' && iconImage && iconImage.width > 0) {
                shapeImage = iconImage;
                aspectRatio = iconImage.width / iconImage.height;
            } else if (this.attachedTo === 'yellow' && typeof yellowShapeImage !== 'undefined' && yellowShapeImage && yellowShapeImage.width > 0) {
                shapeImage = yellowShapeImage;
                aspectRatio = yellowShapeImage.width / yellowShapeImage.height;
            }
            
            // Draw mini shape icon
            if (shapeImage) {
                imageMode(CENTER);
                const iconSize = this.size * 2; // Mini version of shape
                image(shapeImage, 0, 0, iconSize * aspectRatio, iconSize);
                imageMode(CORNER);
            }
        } else {
            // Draw circle like in stage2 (before transformation)
            // Rotate based on velocity direction (like stage2)
            if (this.velocity.mag() > 0) {
                let angle = atan2(this.velocity.y, this.velocity.x);
                rotate(angle);
            }
            
            // Outer glow
            fill(255, 255, 255, 100);
            noStroke();
            circle(0, 0, this.size * 1.5);
            
            // Main circle
            fill(255, 255, 255, 220); // White with more opacity
            stroke(255, 255, 255);
            strokeWeight(1.5);
            circle(0, 0, this.size);
            
            // Draw a small dot in center to show direction
            fill(200, 200, 200);
            noStroke();
            circle(3, 0, 4);
        }
        
        pop();
    }
}

// Stage4 circles array
let stage4Circles = [];
let stage4StartTime = null; // Track when stage4 started
let stage4TimeLimit = 15000; // 15 seconds to complete
let stage4FadeOutActive = false;
let stage4FadeOutStartTime = null;
let stage4FadeOutDuration = 2000; // 2 seconds fade out

// Track attached circles count for each shape
let stage4BlueAttachedCount = 0;
let stage4PinkAttachedCount = 0;
let stage4YellowAttachedCount = 0;
const maxCirclesForFullColor = 80; // 80 circles = no black tint

// Stage4-specific initialization
function initStage4() {
    console.log('Stage 4 initialized');
    console.log('Width:', width, 'Height:', height);
    
    // Stop continuous noise if it's running (stage4 should be silent)
    if (typeof stopContinuousNoise === 'function') {
        stopContinuousNoise();
    }
    
    // Initialize color groups positions (same as stage2, but no animation)
    if (typeof initColorGroups === 'function') {
        initColorGroups();
    }
    
    // Create 200 circles at center of screen
    stage4Circles = [];
    const centerX = width / 2;
    const centerY = height / 2;
    const spawnRadius = 50; // Initial spawn radius
    
    for (let i = 0; i < 200; i++) {
        const angle = random(TWO_PI);
        const radius = random(spawnRadius);
        const x = centerX + cos(angle) * radius;
        const y = centerY + sin(angle) * radius;
        stage4Circles.push(new Stage4Circle(x, y));
    }
    
    // Initialize start time
    if (typeof millis !== 'undefined') {
        stage4StartTime = millis();
    }
    
    // Reset attached counts
    stage4BlueAttachedCount = 0;
    stage4PinkAttachedCount = 0;
    stage4YellowAttachedCount = 0;
    
    console.log('Stage 4: Created', stage4Circles.length, 'circles');
}

// Stage4-specific draw function
function drawStage4() {
    // Safety check: ensure width/height are available
    if (typeof width === 'undefined' || typeof height === 'undefined' || width === 0 || height === 0) {
        console.warn('drawStage4: width/height not available');
        return;
    }
    
    // Draw "STAGE 4: RECONSTRUCT" box in top-left (same style as stage3)
    if (typeof boxStageImage !== 'undefined' && boxStageImage && boxStageImage.width > 0) {
        const stageBoxWidth = 450; // Increased width to accommodate "RECONSTRUCT" text
        const stageBoxHeight = 60;
        const stageBoxX = 20;
        const stageBoxY = 20;
        image(boxStageImage, stageBoxX, stageBoxY, stageBoxWidth, stageBoxHeight);
        
        // Draw text "STAGE 4: RECONSTRUCT" inside the box
        push();
        textFont('VT323');
        textAlign(CENTER, CENTER);
        textSize(40);
        fill(0); // Black text (same as stage3)
        noStroke();
        const stageText = "STAGE 4: RECONSTRUCT";
        const stageTextX = stageBoxX + stageBoxWidth / 2;
        const stageTextY = stageBoxY + stageBoxHeight / 2;
        text(stageText, stageTextX, stageTextY);
        pop();
    }
    
    // Speaker button removed from stage4
    
    // Draw blue, pink, yellow shapes first (behind circles)
    // Initially all shapes are black (filter applied)
    const shapeSize = min(width, height) * 0.25;
    
    // Blue shape - left side (black overlay decreases with attached circles)
    if (typeof blueGroup !== 'undefined' && blueGroup && blueGroup.center && 
        typeof blueShapeImage !== 'undefined' && blueShapeImage && blueShapeImage.width > 0) {
        push();
        imageMode(CENTER);
        // Draw shape in original color (no tint)
        const blueAspectRatio = blueShapeImage.width / blueShapeImage.height;
        image(blueShapeImage, blueGroup.center.x, blueGroup.center.y, 
              shapeSize * blueAspectRatio, shapeSize);
        
        // Calculate black overlay opacity based on attached circles (0-80 circles)
        const attachedCount = typeof stage4BlueAttachedCount !== 'undefined' ? stage4BlueAttachedCount : 0;
        const blackOpacity = max(0, 1 - (attachedCount / maxCirclesForFullColor)); // 1.0 (full black) to 0.0 (no black)
        
        // Draw black overlay on top using blend mode MULTIPLY (decreases as circles attach)
        if (blackOpacity > 0) {
            push();
            blendMode(MULTIPLY);
            noStroke();
            fill(0, 0, 0, 255 * blackOpacity); // Black overlay with opacity
            rect(blueGroup.center.x - shapeSize * blueAspectRatio / 2, 
                 blueGroup.center.y - shapeSize / 2,
                 shapeSize * blueAspectRatio, shapeSize);
            blendMode(BLEND);
            pop();
        }
        imageMode(CORNER);
        pop();
    }
    
    // Pink shape - top right (black overlay decreases with attached circles)
    if (typeof pinkGroup !== 'undefined' && pinkGroup && pinkGroup.center && 
        typeof iconImage !== 'undefined' && iconImage && iconImage.width > 0) {
        push();
        imageMode(CENTER);
        // Draw shape in original color (no tint)
        const pinkAspectRatio = iconImage.width / iconImage.height;
        image(iconImage, pinkGroup.center.x, pinkGroup.center.y, 
              shapeSize * pinkAspectRatio, shapeSize);
        
        // Calculate black overlay opacity based on attached circles (0-80 circles)
        const attachedCount = typeof stage4PinkAttachedCount !== 'undefined' ? stage4PinkAttachedCount : 0;
        const blackOpacity = max(0, 1 - (attachedCount / maxCirclesForFullColor)); // 1.0 (full black) to 0.0 (no black)
        
        // Draw black overlay on top using blend mode MULTIPLY (decreases as circles attach)
        if (blackOpacity > 0) {
            push();
            blendMode(MULTIPLY);
            noStroke();
            fill(0, 0, 0, 255 * blackOpacity); // Black overlay with opacity
            rect(pinkGroup.center.x - shapeSize * pinkAspectRatio / 2, 
                 pinkGroup.center.y - shapeSize / 2,
                 shapeSize * pinkAspectRatio, shapeSize);
            blendMode(BLEND);
            pop();
        }
        imageMode(CORNER);
        pop();
    }
    
    // Yellow shape - bottom right (black overlay decreases with attached circles)
    if (typeof yellowGroup !== 'undefined' && yellowGroup && yellowGroup.center && 
        typeof yellowShapeImage !== 'undefined' && yellowShapeImage && yellowShapeImage.width > 0) {
        push();
        imageMode(CENTER);
        // Draw shape in original color (no tint)
        const yellowAspectRatio = yellowShapeImage.width / yellowShapeImage.height;
        image(yellowShapeImage, yellowGroup.center.x, yellowGroup.center.y, 
              shapeSize * yellowAspectRatio, shapeSize);
        
        // Calculate black overlay opacity based on attached circles (0-80 circles)
        const attachedCount = typeof stage4YellowAttachedCount !== 'undefined' ? stage4YellowAttachedCount : 0;
        const blackOpacity = max(0, 1 - (attachedCount / maxCirclesForFullColor)); // 1.0 (full black) to 0.0 (no black)
        
        // Draw black overlay on top using blend mode MULTIPLY (decreases as circles attach)
        if (blackOpacity > 0) {
            push();
            blendMode(MULTIPLY);
            noStroke();
            fill(0, 0, 0, 255 * blackOpacity); // Black overlay with opacity
            rect(yellowGroup.center.x - shapeSize * yellowAspectRatio / 2, 
                 yellowGroup.center.y - shapeSize / 2,
                 shapeSize * yellowAspectRatio, shapeSize);
            blendMode(BLEND);
            pop();
        }
        imageMode(CORNER);
        pop();
    }
    
    // Update and draw circles (on top of shapes)
    if (typeof stage4Circles !== 'undefined' && stage4Circles && stage4Circles.length > 0) {
        // Update circles
        for (let circle of stage4Circles) {
            if (circle && typeof circle.update === 'function') {
                circle.update(stage4Circles, 
                             typeof blueGroup !== 'undefined' ? blueGroup : null,
                             typeof pinkGroup !== 'undefined' ? pinkGroup : null,
                             typeof yellowGroup !== 'undefined' ? yellowGroup : null);
            }
        }
        
        // Draw connection lines first (behind circles)
        for (let circle of stage4Circles) {
            if (circle && typeof circle.drawConnections === 'function') {
                circle.drawConnections();
            }
        }
        
        // Draw circles
        for (let circle of stage4Circles) {
            if (circle && typeof circle.display === 'function') {
                circle.display();
            }
        }
        
        // Check if 10 seconds have passed and start fade out
        if (stage4StartTime && !stage4FadeOutActive) {
            const currentTime = typeof millis !== 'undefined' ? millis() : 0;
            const elapsed = currentTime - stage4StartTime;
            if (elapsed >= 10000) { // 10 seconds
                stage4FadeOutActive = true;
                stage4FadeOutStartTime = currentTime;
            }
        }
    } else {
        // Debug: log if circles array is empty or undefined
        if (typeof frameCount !== 'undefined' && frameCount % 60 === 0) {
            console.log('drawStage4: stage4Circles is', typeof stage4Circles, 'length:', 
                       typeof stage4Circles !== 'undefined' ? stage4Circles.length : 'undefined');
        }
    }
    
    // Draw "Reconstructing..." text centered
    const chooseTextY = height * 0.6;
    const chooseTextX = width / 2;
    const chooseText = "Reconstructing...";
    
    // Check if mouse is over "Reconstructing..." text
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
    
    // Use mouse position for hover detection (stage4 doesn't use virtualCursor)
    const wasHoveringChooseText = typeof isHoveringChooseText !== 'undefined' ? isHoveringChooseText : false;
    isHoveringChooseText = (mouseX >= chooseTextLeft && mouseX <= chooseTextRight &&
                           mouseY >= chooseTextTop && mouseY <= chooseTextBottom);
    
    // Read text when hovering
    if (isHoveringChooseText && !wasHoveringChooseText && typeof chooseTextSpoken !== 'undefined' && !chooseTextSpoken) {
        if (typeof speakText === 'function') {
            speakText(chooseText);
        }
        chooseTextSpoken = true;
    } else if (!isHoveringChooseText && wasHoveringChooseText) {
        chooseTextSpoken = false; // Reset when unhovering
    }
    pop();
    
    // Draw text with glow effect (same as stage1)
    if (typeof drawTextWithGlow === 'function') {
        drawTextWithGlow(chooseText, chooseTextX, chooseTextY,
                         [255, 255, 255], // White fill
                         [255, 255, 255], // White glow
                         48, 'VT323', 0, CENTER);
    }
    
    // Draw fade out overlay if active
    if (stage4FadeOutActive && stage4FadeOutStartTime) {
        const currentTime = typeof millis !== 'undefined' ? millis() : 0;
        const elapsed = currentTime - stage4FadeOutStartTime;
        const progress = constrain(elapsed / stage4FadeOutDuration, 0, 1);
        const fadeAlpha = 255 * progress; // Fade from 0 to 255 (black)
        
        // Draw black fade out overlay
        push();
        noStroke();
        fill(0, 0, 0, fadeAlpha);
        rect(0, 0, width, height);
        pop();
        
        // Navigate to ending.html after fade out complete
        if (progress >= 1) {
            window.location.href = 'ending.html';
        }
    }
}
