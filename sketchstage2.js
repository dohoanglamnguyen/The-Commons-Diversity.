// sketchstage2.js - Stage 2 specific code with Flocking System
// This file contains code specific to stage2.html
// It uses shared variables and functions from sketch.js

// ========== FLOCKING SYSTEM ==========
let babies = []; // Array to store all baby replicas
let numBabies = 30; // Number of baby replicas to create
let babyImage; // Image for baby (will use pink icon as base)

// ========== HOVER ANIMATION STATES FOR STAGE2 ==========
let isHoveringBlueStage2 = false;
let isHoveringPinkStage2 = false;
let isHoveringYellowStage2 = false;
let blueHoverStartTimeStage2 = 0;
let pinkHoverStartTimeStage2 = 0;
let yellowHoverStartTimeStage2 = 0;
let blueHoverProgressStage2 = 0;
let pinkHoverProgressStage2 = 0;
let yellowHoverProgressStage2 = 0;

// ========== CLICK ANIMATION STATES FOR STAGE2 ==========
let blueShapeClickHandledStage2 = false;
let pinkShapeClickHandledStage2 = false;
let yellowShapeClickHandledStage2 = false;
let isBlueShapeClickingStage2 = false;
let isPinkShapeClickingStage2 = false;
let isYellowShapeClickingStage2 = false;
let blueShapeClickStartTimeStage2 = 0;
let pinkShapeClickStartTimeStage2 = 0;
let yellowShapeClickStartTimeStage2 = 0;
let blueShapeClickProgressStage2 = 0;
let pinkShapeClickProgressStage2 = 0;
let yellowShapeClickProgressStage2 = 0;

// ========== SCREEN SHAKE EFFECT ==========
let screenShakeStartTimeStage2 = 0;
let screenShakeDurationStage2 = 2000; // 2 seconds of screen shake
let screenShakeIntensityStage2 = 0;

// ========== FADE OUT EFFECT ==========
let screenFadeOutStartTimeStage2 = 0;
let screenFadeOutDurationStage2 = 2000; // 2 seconds fade out
let isScreenFadingOutStage2 = false;

// ========== CLICK DELAY EFFECT ==========
let shapeClickDelayStartTimeStage2 = 0;
let shapeClickDelayDurationStage2 = 2000; // 2 seconds delay before effects
let isShapeClickDelayedStage2 = false;
let pendingClickGroupStage2 = null; // Store which group was clicked

// ========== GLITCH EFFECT FOR STAGE3 ==========
// Moved to sketchstage3.js

// Get screen shake offset for entire canvas
function getScreenShakeOffsetStage2() {
    if (screenShakeIntensityStage2 <= 0 || screenShakeStartTimeStage2 === 0) {
        return { x: 0, y: 0 };
    }
    
    const elapsed = millis() - screenShakeStartTimeStage2;
    if (elapsed >= screenShakeDurationStage2) {
        // Shake finished, reset
        screenShakeIntensityStage2 = 0;
        screenShakeStartTimeStage2 = 0;
        return { x: 0, y: 0 };
    }
    
    // Calculate shake progress (fade out over duration)
    const progress = elapsed / screenShakeDurationStage2;
    const fadeOut = 1 - progress; // Fade from 1 to 0
    
    // Strong shake with high frequency
    const shakeSpeed = 25; // Fast shake frequency
    const t = millis() * 0.001;
    const shakeX = sin(TWO_PI * shakeSpeed * t) * screenShakeIntensityStage2 * fadeOut;
    const shakeY = cos(TWO_PI * shakeSpeed * t * 1.3) * screenShakeIntensityStage2 * fadeOut;
    
    return { x: shakeX, y: shakeY };
}

// Flocking parameters
const maxSpeed = 4; // Increased speed for more dynamic movement
const maxForce = 0.15; // Increased force for faster reactions
const neighborRadius = 100; // Radius to check for neighbors (increased)
const separationRadius = 35; // Radius for separation behavior
const alignmentRadius = 60; // Radius for alignment behavior
const cohesionRadius = 70; // Radius for cohesion behavior

// Color group positions and sizes (based on image description)
let blueGroup = {
    center: null, // Will be p5.Vector
    size: 0,
    mainShape: null,
    replicas: [],
    attachedBabies: [] // Track attached babies for even distribution
};

let pinkGroup = {
    center: null, // Will be p5.Vector
    size: 0,
    mainShape: null,
    replicas: [],
    attachedBabies: [] // Track attached babies for even distribution
};

let yellowGroup = {
    center: null, // Will be p5.Vector
    size: 0,
    mainShape: null,
    replicas: [],
    attachedBabies: [] // Track attached babies for even distribution
};

// Spawn babies around a clicked shape - animate outward to fill entire screen
function spawnBabiesAroundShape(group, count) {
    if (!group || !group.center) return;
    
    const centerX = group.center.x;
    const centerY = group.center.y;
    
    // Calculate max radius to cover FULL screen (use diagonal for complete coverage)
    const screenDiagonal = sqrt(width * width + height * height);
    const maxRadius = screenDiagonal * 0.7; // 70% of diagonal = full screen coverage to all edges
    
    // Always spawn 300 blue babies regardless of which shape is clicked
    let spawnCount = count;
    // Override to always use 300 for dense screen filling
    if (count >= 300) {
        spawnCount = 300;
    }
    
    for (let i = 0; i < spawnCount; i++) {
        // Start at shape center, animate outward
        const startX = centerX;
        const startY = centerY;
        
        // Calculate target position to fill entire screen
        // Use grid-based distribution for even coverage
        const gridCols = ceil(sqrt(spawnCount * (width / height))); // Adjust for aspect ratio
        const gridRows = ceil(spawnCount / gridCols);
        const col = i % gridCols;
        const row = floor(i / gridCols);
        
        // Map grid position to screen coordinates with some randomness
        const gridX = (col + 0.5) / gridCols;
        const gridY = (row + 0.5) / gridRows;
        const targetX = gridX * width + random(-20, 20); // Add randomness for natural spread
        const targetY = gridY * height + random(-20, 20);
        
        // Ensure target is within screen bounds
        const clampedX = constrain(targetX, 0, width);
        const clampedY = constrain(targetY, 0, height);
        
        const baby = new Baby(startX, startY, group);
        
        // Always pre-transform to blue baby (not circle) - for all shapes
        baby.transformedGroup = blueGroup;
        baby.hasTransformed = true;
        baby.targetGroup = blueGroup;
        
        // Mark as expanding (will animate outward)
        baby.isExpanding = true;
        baby.expandStartTime = millis();
        baby.expandDuration = 1500; // 1.5 seconds (slower by 20%: 1250 * 1.2 = 1500)
        baby.expandTargetX = clampedX;
        baby.expandTargetY = clampedY;
        baby.expandStartX = startX;
        baby.expandStartY = startY;
        
        // Give velocity towards target (slower by 20%)
        const toTarget = p5.Vector.sub(createVector(clampedX, clampedY), createVector(startX, startY));
        toTarget.normalize();
        baby.velocity = p5.Vector.mult(toTarget, random(4, 7.5)); // Slower: reduced from random(5, 9)
        
        babies.push(baby);
    }
}

// Distance-based modulation relative to blue reference (smooth)
function getBlueDistanceMod(pos) {
    const blueCenter = (blueGroup && blueGroup.center) ? blueGroup.center : createVector(width / 2, height / 2);
    const maxDist = max(width, height);
    const distVal = dist(pos.x, pos.y, blueCenter.x, blueCenter.y);
    const distNorm = constrain(distVal / maxDist, 0, 1); // 0 near, 1 far
    // Speed: faster near (1.25) -> slower far (0.35)
    const speedMult = lerp(1.25, 0.35, distNorm);
    // Jitter: minimal near (0) -> larger far (up to ~3px)
    const jitter = lerp(0, 3, distNorm);
    return { speedMult, jitter, distNorm };
}

// Cursor jitter offset (derived from virtual cursor display jitter)
function getCursorJitterOffset() {
    if (typeof virtualCursor !== 'undefined' && virtualCursor.enabled) {
        const disp = virtualCursor.getDisplayPosition();
        return createVector(disp.x - virtualCursor.x, disp.y - virtualCursor.y);
    }
    return createVector(0, 0);
}

// Cursor jitter params (frequency + distNorm) for glow pulsing
function getCursorJitterParams() {
    if (typeof virtualCursor !== 'undefined' && virtualCursor.enabled) {
        const distNorm = virtualCursor.distNorm || 0;
        const freq = 6 + distNorm * 12; // matches cursor jitter freq
        return { freq, distNorm };
    }
    return { freq: 6, distNorm: 0 };
}

// Cursor jitter magnitude (0 when not enabled)
function getCursorJitterMag() {
    if (typeof virtualCursor !== 'undefined' && virtualCursor.enabled) {
        const off = getCursorJitterOffset();
        return off.mag();
    }
    return 0;
}

// Baby class with flocking behavior
class Baby {
    constructor(x, y, targetGroup = null) {
        this.position = createVector(x, y);
        this.velocity = createVector(random(-2, 2), random(-2, 2));
        this.acceleration = createVector(0, 0);
        this.size = 15; // Size of baby
        this.maxSpeed = maxSpeed;
        this.maxForce = maxForce;
        
        // Target group to move towards initially
        this.targetGroup = targetGroup; // blueGroup, pinkGroup, or yellowGroup
        
        // Transformation state
        this.isTransforming = false; // Track if transformation has started
        this.hasTransformed = false; // Track if transformation is complete
        this.transformedGroup = null; // Which group this baby transformed into (blueGroup, pinkGroup, yellowGroup)
        this.transitionStartTime = 0; // When transformation started
        this.transitionDuration = 1000; // Transformation duration in milliseconds (1 second)
        this.initialSize = this.size; // Store initial circle size
        this.attachedPosition = null; // Position where baby is attached to the shape
        this.attachedAngle = 0; // Angle around the shape for even distribution
        this.isAttached = false; // Whether baby is attached to a shape
        this.attachedIndex = -1; // Cache index in attachedBabies array (avoid indexOf)
        this.bounceVelocity = null; // Velocity after collision (bounce)
        this.hasBounced = false; // Track if bounce has happened
        
        // Expansion state (for click spawn animation)
        this.isExpanding = false; // Track if baby is expanding outward after click
        this.expandStartTime = 0; // When expansion started
        this.expandDuration = 2000; // Expansion duration in ms
        this.expandTargetX = 0; // Target X position
        this.expandTargetY = 0; // Target Y position
        this.expandStartX = 0; // Start X position
        this.expandStartY = 0; // Start Y position
    }
    
    // Apply flocking behavior
    flock(babies) {
        // Early exit optimizations
        if (this.isAttached || this.isExpanding) return;
        
        // If has target group, move towards it
        if (this.targetGroup && !this.hasTransformed) {
            let seekForce = this.seek(this.targetGroup.center);
            seekForce.mult(1.5); // Strong attraction to target
            this.applyForce(seekForce);
        }
        
        // Only calculate flocking forces if there are other babies
        if (babies.length <= 1) return;
        
        let separation = this.separate(babies);
        let alignment = this.align(babies);
        let cohesion = this.cohere(babies);
        
        // Weight the forces
        separation.mult(2.0); // Strong separation
        alignment.mult(1.0);
        cohesion.mult(0.5); // Reduce cohesion when moving to target
        
        // Apply forces
        this.applyForce(separation);
        this.applyForce(alignment);
        this.applyForce(cohesion);
    }
    
    // Separation: steer away from neighbors
    separate(babies) {
        let desiredSeparation = separationRadius;
        let steer = createVector(0, 0);
        let count = 0;
        const sepRadiusSq = desiredSeparation * desiredSeparation; // Pre-calculate squared radius
        
        for (let other of babies) {
            // Use squared distance to avoid sqrt (performance optimization)
            const dx = this.position.x - other.position.x;
            const dy = this.position.y - other.position.y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 0 && dSq < sepRadiusSq) {
                const d = sqrt(dSq);
                // Calculate vector pointing away from neighbor
                let diff = createVector(dx, dy);
                diff.normalize();
                diff.div(d); // Weight by distance
                steer.add(diff);
                count++;
            }
        }
        
        if (count > 0) {
            steer.div(count);
        }
        
        if (steer.mag() > 0) {
            steer.normalize();
            steer.mult(this.maxSpeed);
            steer.sub(this.velocity);
            steer.limit(this.maxForce);
        }
        
        return steer;
    }
    
    // Alignment: steer towards average heading of neighbors
    align(babies) {
        let neighborDist = alignmentRadius;
        const alignRadiusSq = neighborDist * neighborDist; // Pre-calculate squared radius
        let sum = createVector(0, 0);
        let count = 0;
        
        for (let other of babies) {
            // Use squared distance to avoid sqrt (performance optimization)
            const dx = this.position.x - other.position.x;
            const dy = this.position.y - other.position.y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 0 && dSq < alignRadiusSq) {
                sum.add(other.velocity);
                count++;
            }
        }
        
        if (count > 0) {
            sum.div(count);
            sum.normalize();
            sum.mult(this.maxSpeed);
            let steer = p5.Vector.sub(sum, this.velocity);
            steer.limit(this.maxForce);
            return steer;
        } else {
            return createVector(0, 0);
        }
    }
    
    // Cohesion: steer towards average position of neighbors
    cohere(babies) {
        let neighborDist = cohesionRadius;
        const cohRadiusSq = neighborDist * neighborDist; // Pre-calculate squared radius
        let sum = createVector(0, 0);
        let count = 0;
        
        for (let other of babies) {
            // Use squared distance to avoid sqrt (performance optimization)
            const dx = this.position.x - other.position.x;
            const dy = this.position.y - other.position.y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 0 && dSq < cohRadiusSq) {
                sum.add(other.position);
                count++;
            }
        }
        
        if (count > 0) {
            sum.div(count);
            return this.seek(sum);
        } else {
            return createVector(0, 0);
        }
    }
    
    // Seek: move towards a target
    seek(target) {
        let desired = p5.Vector.sub(target, this.position);
        desired.normalize();
        desired.mult(this.maxSpeed);
        
        let steer = p5.Vector.sub(desired, this.velocity);
        steer.limit(this.maxForce);
        return steer;
    }
    
    // Apply force to acceleration
    applyForce(force) {
        this.acceleration.add(force);
    }
    
    // Check collision with color groups and react
    checkColorGroupCollisions() {
        // Only check collisions if not attached/expanding (early exit optimization)
        if (this.isAttached || this.isExpanding) return;
        
        // Check blue group
        this.checkGroupCollision(blueGroup, createVector(7, 109, 242)); // Blue color
        
        // Check pink group
        this.checkGroupCollision(pinkGroup, createVector(242, 53, 141)); // Pink color
        
        // Check yellow group
        this.checkGroupCollision(yellowGroup, createVector(242, 226, 5)); // Yellow color
    }
    
    // Check collision with a specific group
    checkGroupCollision(group, color) {
        if (!group.mainShape || this.isAttached || this.isExpanding) return;
        
        // Check collision with main shape (use squared distance for performance)
        const dx = this.position.x - group.center.x;
        const dy = this.position.y - group.center.y;
        const collisionRadius = group.size * 0.5 + this.size;
        const collisionRadiusSq = collisionRadius * collisionRadius;
        const dSq = dx * dx + dy * dy;
        
        if (dSq < collisionRadiusSq && !this.hasTransformed && !this.isTransforming) {
            // Collision detected - bounce away and start transformation
            this.isTransforming = true;
            this.transitionStartTime = millis();
            this.initialSize = this.size;
            this.transformedGroup = group;
            
            // Add this baby to the group's attached babies list (optimize with cached index)
            if (this.attachedIndex < 0) {
                this.attachedIndex = group.attachedBabies.length; // Cache index
                group.attachedBabies.push(this);
            }
            
            // Calculate bounce direction (away from center)
            let bounceDirection = p5.Vector.sub(this.position, group.center);
            bounceDirection.normalize();
            
            // Calculate bounce velocity (strong bounce)
            let bounceStrength = 3.0;
            this.bounceVelocity = p5.Vector.mult(bounceDirection, bounceStrength);
            this.velocity = this.bounceVelocity.copy();
            this.hasBounced = true;
            
            // Calculate even distribution angle around the shape
            let totalAttached = group.attachedBabies.length;
            let baseRadius = group.size / 2;
            let attachRadius;
            
            if (group === blueGroup) {
                // Blue: Create multiple concentric rings for wide dispersion (50 babies total)
                // Ring 1: babies 0-15 (16 babies) - inner ring
                // Ring 2: babies 16-35 (20 babies) - middle ring  
                // Ring 3: babies 36-49 (14 babies) - outer ring
                let babiesInRing, indexInRing;
                if (totalAttached <= 15) {
                    babiesInRing = 16;
                    indexInRing = totalAttached;
                    attachRadius = baseRadius + this.size * 6; // Inner ring
                } else if (totalAttached <= 35) {
                    babiesInRing = 20;
                    indexInRing = totalAttached - 16;
                    attachRadius = baseRadius + this.size * 10; // Middle ring
                } else {
                    babiesInRing = 14;
                    indexInRing = totalAttached - 36;
                    attachRadius = baseRadius + this.size * 14; // Outer ring
                }
                // Calculate angle within the ring for even distribution
                this.attachedAngle = (TWO_PI / babiesInRing) * indexInRing + random(-0.05, 0.05);
            } else {
                // Pink/Yellow: standard single ring distribution
                let targetCount = max(totalAttached, 1);
                this.attachedAngle = (TWO_PI / targetCount) * (totalAttached - 1);
                this.attachedAngle += random(-0.05, 0.05);
                attachRadius = baseRadius + this.size * 7;
            }
            this.attachedPosition = createVector(
                group.center.x + cos(this.attachedAngle) * attachRadius,
                group.center.y + sin(this.attachedAngle) * attachRadius
            );
        }
        
        // Check collision with replicas in the group (only if not transformed)
        if (!this.hasTransformed && !this.isTransforming && group.replicas.length > 0) {
            const collisionDistSq = (this.size + 10) * (this.size + 10); // Pre-calculate squared
            for (let replica of group.replicas) {
                const dx = this.position.x - replica.x;
                const dy = this.position.y - replica.y;
                const replicaDSq = dx * dx + dy * dy;
                if (replicaDSq < collisionDistSq) {
                    // Push away from replica
                    let pushAway = createVector(dx, dy);
                    pushAway.normalize();
                    pushAway.mult(1.5);
                    this.applyForce(pushAway);
                }
            }
        }
    }
    
    // Update position
    update() {
        // If expanding (after click), animate outward to target position (slower by 20%)
        if (this.isExpanding && this.expandStartTime > 0) {
            const elapsed = millis() - this.expandStartTime;
            const progress = constrain(elapsed / this.expandDuration, 0, 1);
            
            // Ease out animation for smooth expansion
            const easedProgress = 1 - pow(1 - progress, 3); // Cubic ease out
            
            // Interpolate position from start to target
            let baseX = lerp(this.expandStartX, this.expandTargetX, easedProgress);
            let baseY = lerp(this.expandStartY, this.expandTargetY, easedProgress);
            
            // Add strong shake/jitter effect during expansion
            const shakeIntensity = 8; // Strong shake intensity
            const shakeSpeed = 15; // Fast shake frequency
            const t = millis() * 0.001;
            const shakeX = sin(TWO_PI * shakeSpeed * t + this.position.x * 0.01) * shakeIntensity;
            const shakeY = cos(TWO_PI * shakeSpeed * t * 1.3 + this.position.y * 0.01) * shakeIntensity;
            
            // Apply shake (stronger at the beginning, fade out as progress increases)
            const shakeAmount = (1 - progress) * 1.2; // Stronger shake at start, fade out
            this.position.x = baseX + shakeX * shakeAmount;
            this.position.y = baseY + shakeY * shakeAmount;
            
            // Continue with velocity for natural movement (slower by 20%)
            this.velocity.mult(1.02); // Reduced acceleration for slower movement
            return;
        }
        
        // If transforming, move towards attachment position with damping
        if (this.isTransforming && this.transformedGroup && this.attachedPosition) {
            // Recalculate attachment position in case other babies have attached
            // For blue: use multi-ring system; others: standard spacing
            let baseRadius = this.transformedGroup.size / 2;
            let attachRadius;
            if (this.transformedGroup === blueGroup) {
                // Determine ring based on total attached count (recalculate to maintain ring structure)
                let totalAttached = this.transformedGroup.attachedBabies.length;
                // Find which ring this baby belongs to based on its index
                let babyIndex = this.transformedGroup.attachedBabies.indexOf(this);
                if (babyIndex === -1) babyIndex = totalAttached - 1;
                
                if (babyIndex <= 15) {
                    attachRadius = baseRadius + this.size * 6; // Inner ring
                } else if (babyIndex <= 35) {
                    attachRadius = baseRadius + this.size * 10; // Middle ring
                } else {
                    attachRadius = baseRadius + this.size * 14; // Outer ring
                }
            } else {
                attachRadius = baseRadius + this.size * 7; // Standard for pink/yellow
            }
            this.attachedPosition = createVector(
                this.transformedGroup.center.x + cos(this.attachedAngle) * attachRadius,
                this.transformedGroup.center.y + sin(this.attachedAngle) * attachRadius
            );
            
            // Apply damping to bounce velocity
            this.velocity.mult(0.95);
            
            // Move towards attachment position
            let toAttach = p5.Vector.sub(this.attachedPosition, this.position);
            let distToAttach = toAttach.mag();
            
            if (distToAttach > 5) {
                // Still moving towards attachment position
                toAttach.normalize();
                toAttach.mult(2.0); // Move towards attachment
                this.velocity.add(toAttach);
                this.velocity.limit(this.maxSpeed * 1.5);
            } else {
                // Reached attachment position - stop
                this.position.set(this.attachedPosition);
                this.velocity.mult(0);
            }
            
            // Update position
            this.position.add(this.velocity);
            return;
        }
        
        // If attached, stay at attachment position (evenly distributed)
        if (this.isAttached && this.transformedGroup && this.attachedPosition) {
            // Update attachment position using stored angle for even distribution
            // For blue: use multi-ring system; others: standard spacing
            let baseRadius = this.transformedGroup.size / 2;
            let attachRadius;
            if (this.transformedGroup === blueGroup) {
                // Use cached index instead of indexOf (performance optimization)
                let babyIndex = (this.attachedIndex >= 0) ? this.attachedIndex : this.transformedGroup.attachedBabies.length - 1;
                
                if (babyIndex <= 15) {
                    attachRadius = baseRadius + this.size * 6; // Inner ring
                } else if (babyIndex <= 35) {
                    attachRadius = baseRadius + this.size * 10; // Middle ring
                } else {
                    attachRadius = baseRadius + this.size * 14; // Outer ring
                }
            } else {
                attachRadius = baseRadius + this.size * 7; // Standard for pink/yellow
            }
            this.attachedPosition = createVector(
                this.transformedGroup.center.x + cos(this.attachedAngle) * attachRadius,
                this.transformedGroup.center.y + sin(this.attachedAngle) * attachRadius
            );
            this.position.set(this.attachedPosition);
            return;
        }
        
        // Update velocity with distance-based modulation to blue reference
        this.velocity.add(this.acceleration);
        const mod = getBlueDistanceMod(this.position);
        this.velocity.mult(mod.speedMult);
        this.velocity.limit(this.maxSpeed * mod.speedMult);
        
        // Update position
        this.position.add(this.velocity);
        
        // Wrap around edges (only if not attached and not transforming)
        if (!this.isAttached && !this.isTransforming) {
            if (this.position.x < 0) this.position.x = width;
            if (this.position.x > width) this.position.x = 0;
            if (this.position.y < 0) this.position.y = height;
            if (this.position.y > height) this.position.y = 0;
        }
        
        // Reset acceleration
        this.acceleration.mult(0);
    }
    
    // Draw the baby
    display() {
        push();
        // Apply cursor jitter only for blue babies (target or transformed to blue) - only in stage2, not stage3
        // BUT: Only apply when babies are transformed (not during flocking animation)
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
        if (!isStage3 && this.hasTransformed && ((this.transformedGroup === blueGroup) || (this.targetGroup === blueGroup))) {
            // Only apply jitter when transformed (not during flocking)
            const cj = getCursorJitterOffset();
            translate(this.position.x + cj.x, this.position.y + cj.y);
        } else {
            translate(this.position.x, this.position.y);
        }
        
        // Check if transformation is complete
        if (this.isTransforming && this.transitionStartTime > 0) {
            const elapsed = millis() - this.transitionStartTime;
            const progress = min(elapsed / this.transitionDuration, 1); // Clamp to 1
            
            if (progress >= 1) {
                // Transformation complete
                this.hasTransformed = true;
                this.isTransforming = false;
                this.isAttached = true;
            }
        }
        
        // If transformed, draw the shape icon
        if (this.hasTransformed && this.transformedGroup) {
            let shapeImage = null;
            let aspectRatio = 1;
            
            if (this.transformedGroup === blueGroup && blueShapeImage) {
                shapeImage = blueShapeImage;
                aspectRatio = blueShapeImage.width / blueShapeImage.height;
            } else if (this.transformedGroup === pinkGroup && iconImage) {
                shapeImage = iconImage;
                aspectRatio = iconImage.width / iconImage.height;
            } else if (this.transformedGroup === yellowGroup && yellowShapeImage) {
                shapeImage = yellowShapeImage;
                aspectRatio = yellowShapeImage.width / yellowShapeImage.height;
            }
            
            if (shapeImage && shapeImage.width > 0) {
                // Blue babies glow scales with cursor jitter magnitude (match blue shape feel)
                // Only apply when transformed (not during flocking)
                if (this.transformedGroup === blueGroup && this.hasTransformed) {
                    const jitterMag = getCursorJitterMag();
                    if (jitterMag > 0.01) {
                        const jp = getCursorJitterParams();
                        const t = millis() * 0.001; // Cache millis()/1000
                        const pulse = 1 + 0.4 * sin(TWO_PI * jp.freq * t + this.id);
                        drawingContext.shadowBlur = 25 * jitterMag * pulse; // match blue shape hover base
                        drawingContext.shadowColor = `rgba(7,109,242,0.85)`;
                    } else {
                        drawingContext.shadowBlur = 0;
                        drawingContext.shadowColor = 'transparent';
                    }
                } else {
                    drawingContext.shadowBlur = 0;
                    drawingContext.shadowColor = 'transparent';
                }
                imageMode(CENTER);
                const iconSize = this.initialSize * 2; // Same size as transformation
                image(shapeImage, 0, 0, iconSize * aspectRatio, iconSize);
                imageMode(CORNER);
                drawingContext.shadowBlur = 0;
                drawingContext.shadowColor = 'transparent';
            }
        } else if (this.isTransforming && this.transitionStartTime > 0 && this.transformedGroup) {
            // Transformation in progress - draw circle fading out and shape fading in
            const elapsed = millis() - this.transitionStartTime;
            const progress = min(elapsed / this.transitionDuration, 1);
            
            const iconDrawSize = this.initialSize * 2.5;
            const radius = iconDrawSize / 2;
            const currentRadius = radius * progress;
            
            let shapeImage = null;
            let aspectRatio = 1;
            
            if (this.transformedGroup === blueGroup && blueShapeImage) {
                shapeImage = blueShapeImage;
                aspectRatio = blueShapeImage.width / blueShapeImage.height;
            } else if (this.transformedGroup === pinkGroup && iconImage) {
                shapeImage = iconImage;
                aspectRatio = iconImage.width / iconImage.height;
            } else if (this.transformedGroup === yellowGroup && yellowShapeImage) {
                shapeImage = yellowShapeImage;
                aspectRatio = yellowShapeImage.width / yellowShapeImage.height;
            }
            
            // Draw circle fading out (only if not stage3)
            const currentPageTransform = window.location.pathname.split('/').pop() || 'index.html';
            const isStage3Transform = currentPageTransform === 'stage3.html' || currentPageTransform === 'stage3.htm';
            if (!isStage3Transform && progress < 1) {
                noStroke();
                fill(255, 255, 255, 255 * (1 - progress)); // White circle fading out
                circle(0, 0, currentRadius * 2);
            }
            
            // Draw shape icon fading in
            if (shapeImage && shapeImage.width > 0) {
                tint(255, 255 * progress); // Fade in icon
                imageMode(CENTER);
                image(shapeImage, 0, 0, currentRadius * 2 * aspectRatio, currentRadius * 2);
                noTint(); // Reset tint
                imageMode(CORNER);
            }
        } else {
            // Normal state - draw circle
            // Rotate based on velocity direction
            let angle = atan2(this.velocity.y, this.velocity.x);
            rotate(angle);

            // Blue babies glow scales with cursor jitter magnitude (when target is blue)
            // Only apply when transformed (not during flocking)
            if (this.targetGroup === blueGroup && this.hasTransformed) {
                    const jitterMag = getCursorJitterMag();
                    if (jitterMag > 0.01) {
                        const jp = getCursorJitterParams();
                        const t = millis() * 0.001; // Cache millis()/1000
                        const pulse = 1 + 0.4 * sin(TWO_PI * jp.freq * t + this.id);
                        drawingContext.shadowBlur = 25 * jitterMag * pulse; // match blue shape hover base
                        drawingContext.shadowColor = `rgba(7,109,242,0.85)`;
                    } else {
                        drawingContext.shadowBlur = 0;
                        drawingContext.shadowColor = 'transparent';
                    }
            } else {
                drawingContext.shadowBlur = 0;
                drawingContext.shadowColor = 'transparent';
            }
            
            // Draw baby as a circle with glow effect (only if not stage3)
            const currentPageBaby = window.location.pathname.split('/').pop() || 'index.html';
            const isStage3Baby = currentPageBaby === 'stage3.html' || currentPageBaby === 'stage3.htm';
            if (!isStage3Baby) {
                // Outer glow
                fill(255, 255, 255, 100);
                noStroke();
                circle(0, 0, this.size * 1.5);
                
                // Main circle
                fill(255, 255, 255, 220); // White with more opacity
                stroke(255, 255, 255);
                strokeWeight(1.5);
                circle(0, 0, this.size);
            }
            
            // Draw a small dot in center to show direction
            fill(200, 200, 200);
            noStroke();
            circle(3, 0, 4);

            // Reset shadow if set
            drawingContext.shadowBlur = 0;
            drawingContext.shadowColor = 'transparent';
        }
        
        pop();
    }
}

// Initialize color groups for stage2
function initColorGroups() {
    const shapeSize = min(width, height) * 0.25;
    
    // Blue group - left side
    blueGroup.center = createVector(width * 0.25, height * 0.25);
    blueGroup.size = shapeSize;
    blueGroup.mainShape = blueShapeImage; // Set main shape image
    blueGroup.replicas = [];
    // Create replicas around blue group
    for (let i = 0; i < 8; i++) {
        let angle = (TWO_PI / 8) * i;
        let radius = shapeSize * 0.4;
        let replicaPos = createVector(
            blueGroup.center.x + cos(angle) * radius,
            blueGroup.center.y + sin(angle) * radius
        );
        blueGroup.replicas.push(replicaPos);
    }
    
    // Pink group - top right
    if (!pinkGroup.center) {
        pinkGroup.center = createVector(0, 0);
    }
    pinkGroup.center.set(width * 0.75, height * 0.25);
    pinkGroup.size = shapeSize;
    pinkGroup.mainShape = iconImage; // Set main shape image (pink icon)
    pinkGroup.replicas = [];
    // Create replicas around pink group
    for (let i = 0; i < 6; i++) {
        let angle = (TWO_PI / 6) * i;
        let radius = shapeSize * 0.35;
        let replicaPos = createVector(
            pinkGroup.center.x + cos(angle) * radius,
            pinkGroup.center.y + sin(angle) * radius
        );
        pinkGroup.replicas.push(replicaPos);
    }
    
    // Yellow group - bottom right
    yellowGroup.center = createVector(width * 0.75, height * 0.75);
    yellowGroup.size = shapeSize;
    yellowGroup.mainShape = yellowShapeImage; // Set main shape image
    yellowGroup.replicas = [];
    // Create replicas around yellow group
    for (let i = 0; i < 3; i++) {
        let angle = (TWO_PI / 3) * i;
        let radius = shapeSize * 0.3;
        let replicaPos = createVector(
            yellowGroup.center.x + cos(angle) * radius,
            yellowGroup.center.y + sin(angle) * radius
        );
        yellowGroup.replicas.push(replicaPos);
    }
}

// Initialize babies
function initBabies() {
    babies = [];
    
    // Reset attached babies lists
    blueGroup.attachedBabies = [];
    pinkGroup.attachedBabies = [];
    yellowGroup.attachedBabies = [];
    
    // Check if we're on stage3 - if so, skip creating initial circles
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
    if (isStage3) {
        return; // Don't create circles in stage3
    }
    
    // Create babies at center of screen
    const centerX = width / 2;
    const centerY = height / 2;
    const spawnRadius = 20; // Small radius at center
    
    // Distribution: 50 to blue, 7 to pink, 3 to yellow
    let babyIndex = 0;
    
    // 50 babies going to blue
    for (let i = 0; i < 50; i++) {
        let angle = random(TWO_PI);
        let radius = random(spawnRadius);
        let x = centerX + cos(angle) * radius;
        let y = centerY + sin(angle) * radius;
        let baby = new Baby(x, y, blueGroup);
        
        // Give initial velocity towards blue group
        let targetAngle = atan2(blueGroup.center.y - centerY, blueGroup.center.x - centerX);
        let disperseAngle = targetAngle + random(-PI/6, PI/6); // Small spread
        let disperseSpeed = random(1, 2.5);
        baby.velocity = createVector(cos(disperseAngle) * disperseSpeed, sin(disperseAngle) * disperseSpeed);
        
        babies.push(baby);
        babyIndex++;
    }
    
    // 7 babies going to pink
    for (let i = 0; i < 7; i++) {
        let angle = random(TWO_PI);
        let radius = random(spawnRadius);
        let x = centerX + cos(angle) * radius;
        let y = centerY + sin(angle) * radius;
        let baby = new Baby(x, y, pinkGroup);
        
        // Give initial velocity towards pink group
        let targetAngle = atan2(pinkGroup.center.y - centerY, pinkGroup.center.x - centerX);
        let disperseAngle = targetAngle + random(-PI/6, PI/6); // Small spread
        let disperseSpeed = random(1, 2.5);
        baby.velocity = createVector(cos(disperseAngle) * disperseSpeed, sin(disperseAngle) * disperseSpeed);
        
        babies.push(baby);
        babyIndex++;
    }
    
    // 3 babies going to yellow
    for (let i = 0; i < 3; i++) {
        let angle = random(TWO_PI);
        let radius = random(spawnRadius);
        let x = centerX + cos(angle) * radius;
        let y = centerY + sin(angle) * radius;
        let baby = new Baby(x, y, yellowGroup);
        
        // Give initial velocity towards yellow group
        let targetAngle = atan2(yellowGroup.center.y - centerY, yellowGroup.center.x - centerX);
        let disperseAngle = targetAngle + random(-PI/6, PI/6); // Small spread
        let disperseSpeed = random(1, 2.5);
        baby.velocity = createVector(cos(disperseAngle) * disperseSpeed, sin(disperseAngle) * disperseSpeed);
        
        babies.push(baby);
        babyIndex++;
    }
}

// Draw color groups
function drawColorGroups() {
    // Debug log (remove after testing)
    if (frameCount % 60 === 0) {
        const currentPageCheck = window.location.pathname.split('/').pop() || 'index.html';
        console.log('drawColorGroups: Called, currentPageCheck:', currentPageCheck);
    }
    
    // Safety check: ensure width/height are available
    if (typeof width === 'undefined' || typeof height === 'undefined' || width === 0 || height === 0) {
        console.warn('drawColorGroups: width/height not available');
        return;
    }
    
    // Check if we're on stage3 - disable pink and yellow interaction completely
    const currentPageCheck = window.location.pathname.split('/').pop() || 'index.html';
    const isStage3Check = currentPageCheck === 'stage3.html' || currentPageCheck === 'stage3.htm';
    
    // Initialize stage3 hover state to false at start of function
    if (isStage3Check) {
        window.stage3HoveringBlue = false;
        // Debug log (remove after testing)
        if (frameCount % 60 === 0) {
            console.log('drawColorGroups: isStage3Check:', isStage3Check, 'currentPageCheck:', currentPageCheck);
        }
    }
    
    // Debug: log if drawing in stage2
    if (!isStage3Check && frameCount % 60 === 0) {
        console.log('drawColorGroups: Drawing in stage2, blueGroup.center:', blueGroup.center, 'babies.length:', typeof babies !== 'undefined' ? babies.length : 0);
    }
    if (isStage3Check) {
        // Force disable pink and yellow hover/click states in stage3
        isHoveringPinkStage2 = false;
        pinkHoverProgressStage2 = 0;
        isPinkShapeClickingStage2 = false;
        pinkShapeClickProgressStage2 = 0;
        pinkShapeClickHandledStage2 = false;
        
        isHoveringYellowStage2 = false;
        yellowHoverProgressStage2 = 0;
        isYellowShapeClickingStage2 = false;
        yellowShapeClickProgressStage2 = 0;
        yellowShapeClickHandledStage2 = false;
        
        // In stage3, ONLY draw blue group - skip pink and yellow completely
        // Draw blue group only
        if (blueGroup && blueGroup.center) {
            const shapeSize = min(width, height) * 0.25;
            const halfShapeSize = shapeSize * 0.5;
            const blueX = blueGroup.center.x - halfShapeSize;
            const blueY = blueGroup.center.y - halfShapeSize;
            const blueX2 = blueX + shapeSize;
            const blueY2 = blueY + shapeSize;
            
            // Blue hover detection (only for stage3)
            const vcx = (typeof virtualCursor !== 'undefined') ? virtualCursor.x : mouseX;
            const vcy = (typeof virtualCursor !== 'undefined') ? virtualCursor.y : mouseY;
            // In stage3, only allow hover/click if cursor is in left half (where blue shape is)
            const isInRightHalfStage3 = vcx > width / 2;
            if (!isInRightHalfStage3) {
                isHoveringBlueStage2 = (vcx >= blueX && vcx <= blueX2 && vcy >= blueY && vcy <= blueY2);
            } else {
                isHoveringBlueStage2 = false;
            }
            
            // Check for click on blue shape in stage3
            if (mouseIsPressed && isHoveringBlueStage2 && !blueShapeClickHandledStage2 && !isInRightHalfStage3) {
                // Stage3: play distorted/echo sound, then trigger intense glitch and fade to black, then navigate to stagex
                if (typeof playTurntableKnobSound === 'function') {
                    playTurntableKnobSound();
                }
                if (typeof playCNoteWithDistortAndEcho === 'function') {
                    playCNoteWithDistortAndEcho();
                }
                if (typeof startStage3GlitchFadeOut === 'function') {
                    startStage3GlitchFadeOut();
                }
                blueShapeClickHandledStage2 = true;
            } else if (!mouseIsPressed) {
                blueShapeClickHandledStage2 = false;
            }
            
            // Draw blue group
            push();
            translate(blueGroup.center.x, blueGroup.center.y);
            
            // Blue glow effect (only in stage3)
            const blueImageReady = typeof blueShapeImage !== 'undefined' && blueShapeImage && blueShapeImage.width > 0;
            if (isHoveringBlueStage2) {
                const glowIntensity = 0.9;
                drawingContext.shadowBlur = 30;
                drawingContext.shadowColor = `rgba(7, 109, 242, ${glowIntensity})`;
            } else {
                drawingContext.shadowBlur = 0;
                drawingContext.shadowColor = 'transparent';
            }
            
            imageMode(CENTER);
            if (blueImageReady) {
                const blueAspectRatio = blueShapeImage.width / blueShapeImage.height;
                image(blueShapeImage, 0, 0, blueGroup.size * blueAspectRatio, blueGroup.size);
            } else {
                fill(7, 109, 242);
                noStroke();
                rectMode(CENTER);
                rect(0, 0, blueGroup.size * 0.8, blueGroup.size);
                rectMode(CORNER);
            }
            imageMode(CORNER);
            drawingContext.shadowBlur = 0;
            drawingContext.shadowColor = 'transparent';
            pop();
        }
        
        // EARLY RETURN - don't draw pink and yellow in stage3
        return;
    }
    
    // Check if delay is complete and trigger effects
    if (isShapeClickDelayedStage2 && shapeClickDelayStartTimeStage2 > 0 && pendingClickGroupStage2) {
        const delayElapsed = millis() - shapeClickDelayStartTimeStage2;
        if (delayElapsed >= shapeClickDelayDurationStage2) {
            // Delay complete - trigger all effects
            const group = pendingClickGroupStage2;
            
            // Change text state to 'clicked' (shows "System stress increased" with shake)
            if (typeof stage2TextState !== 'undefined') {
                stage2TextState = 'clicked';
            }
            
            // Spawn blue babies
            spawnBabiesAroundShape(group, 300);
            
            // Play analog noise with fade-in (volume increases gradually during animation)
            if (typeof createAnalogNoiseFadeIn === 'function') {
                const noiseDuration = 5.0; // Noise duration (5 seconds to cover animation)
                const maxVolume = 0.25; // Maximum volume (louder than normal)
                const fadeInDuration = 2.0; // Fade in over 2 seconds
                createAnalogNoiseFadeIn(noiseDuration, maxVolume, fadeInDuration);
            }
            
            // Trigger strong jitter effect
            if (typeof virtualCursor !== 'undefined') {
                virtualCursor.clickJitterBoost = 1.0;
                virtualCursor.clickJitterStartTime = millis();
            }
            
            // Trigger screen shake effect
            screenShakeStartTimeStage2 = millis();
            screenShakeIntensityStage2 = 15; // Strong screen shake intensity
            
            // Trigger screen fade out effect
            isScreenFadingOutStage2 = true;
            screenFadeOutStartTimeStage2 = millis();
            
            // Reset delay state
            isShapeClickDelayedStage2 = false;
            shapeClickDelayStartTimeStage2 = 0;
            pendingClickGroupStage2 = null;
        }
    }
    
    // Recompute centers/sizes each frame to avoid missing state
    const shapeSize = min(width, height) * 0.25;
    if (!blueGroup.center) blueGroup.center = createVector(0, 0);
    if (!pinkGroup.center) pinkGroup.center = createVector(0, 0);
    if (!yellowGroup.center) yellowGroup.center = createVector(0, 0);
    blueGroup.center.set(width * 0.25, height * 0.25);
    pinkGroup.center.set(width * 0.75, height * 0.25);
    yellowGroup.center.set(width * 0.75, height * 0.75);
    blueGroup.size = shapeSize;
    pinkGroup.size = shapeSize;
    yellowGroup.size = shapeSize;
    // Assign images (will be checked before drawing)
    if (typeof blueShapeImage !== 'undefined') blueGroup.mainShape = blueShapeImage;
    if (typeof iconImage !== 'undefined') pinkGroup.mainShape = iconImage;
    if (typeof yellowShapeImage !== 'undefined') yellowGroup.mainShape = yellowShapeImage;
    
    // Cursor jitter offset (used to make blue shape follow cursor wobble)
    const cursorJitter = getCursorJitterOffset();
    
    // Check hover states for blue group (cache calculations)
    const halfShapeSize = shapeSize * 0.5;
    const blueX = blueGroup.center.x - halfShapeSize;
    const blueY = blueGroup.center.y - halfShapeSize;
    const blueX2 = blueX + shapeSize;
    const blueY2 = blueY + shapeSize;
    const wasHoveringBlue = isHoveringBlueStage2;
    const vcx = (typeof virtualCursor !== 'undefined') ? virtualCursor.x : mouseX;
    const vcy = (typeof virtualCursor !== 'undefined') ? virtualCursor.y : mouseY;
    
    // In stage3, disable hover and click for right half of screen (except speaker button)
    let isInRightHalf = false;
    if (isStage3Check) {
        isInRightHalf = vcx > width / 2;
    }
    
    // Only check hover if not in right half of stage3
    if (!isInRightHalf) {
        isHoveringBlueStage2 = (vcx >= blueX && vcx <= blueX2 && vcy >= blueY && vcy <= blueY2);
    } else {
        // In right half of stage3, disable hover
        isHoveringBlueStage2 = false;
    }
    
    // Expose hover state to global scope for cursor logic in sketch.js (for stage3)
    if (isStage3Check) {
        window.stage3HoveringBlue = isHoveringBlueStage2;
        // Debug log (remove after testing)
        if (frameCount % 60 === 0) {
            console.log('sketchstage2.js: isStage3Check:', isStage3Check, 'isHoveringBlueStage2:', isHoveringBlueStage2, 'window.stage3HoveringBlue:', window.stage3HoveringBlue, 'vcx:', vcx, 'vcy:', vcy, 'blueX:', blueX, 'blueY:', blueY, 'blueX2:', blueX2, 'blueY2:', blueY2, 'isInRightHalf:', isInRightHalf);
        }
    }
    
    if (isHoveringBlueStage2 && !wasHoveringBlue) {
        blueHoverStartTimeStage2 = millis();
        // In stage3, use distorted/echo version; in stage2, use normal
        if (isStage3Check) {
            if (typeof playCNoteWithDistortAndEcho === 'function') {
                playCNoteWithDistortAndEcho();
            }
        } else {
            if (typeof playCNote === 'function') {
                playCNote();
            }
        }
    } else if (!isHoveringBlueStage2 && wasHoveringBlue) {
        blueHoverStartTimeStage2 = millis();
    }
    
    const hoverDuration = 300;
    if (isHoveringBlueStage2) {
        blueHoverProgressStage2 = min((millis() - blueHoverStartTimeStage2) / hoverDuration, 1);
    } else {
        blueHoverProgressStage2 = max(1 - (millis() - blueHoverStartTimeStage2) / hoverDuration, 0);
    }
    
    // Check for click on blue shape
    // In stage3, disable click if in right half of screen
    if (mouseIsPressed && isHoveringBlueStage2 && !blueShapeClickHandledStage2 && !isInRightHalf) {
        // Check if we're on stage3 - if so, trigger intense glitch and fade to black, then navigate to stagex
        if (isStage3Check) {
            // Stage3: play distorted/echo sound, then trigger intense glitch and fade to black
            if (typeof playTurntableKnobSound === 'function') {
                playTurntableKnobSound();
            }
            if (typeof playCNoteWithDistortAndEcho === 'function') {
                playCNoteWithDistortAndEcho();
            }
            if (typeof startStage3GlitchFadeOut === 'function') {
                startStage3GlitchFadeOut();
            }
            blueShapeClickHandledStage2 = true;
        } else {
            // Stage2: normal behavior - spawn babies with delay
            if (typeof playTurntableKnobSound === 'function') {
                playTurntableKnobSound();
            }
            if (typeof playCNote === 'function') {
                playCNote();
            }
            if (typeof playLowPianoNote === 'function') {
                playLowPianoNote();
            }
            blueShapeClickHandledStage2 = true;
            isBlueShapeClickingStage2 = true;
            blueShapeClickStartTimeStage2 = millis();
            
            // Set up delay before spawning babies (2 seconds)
            isShapeClickDelayedStage2 = true;
            shapeClickDelayStartTimeStage2 = millis();
            pendingClickGroupStage2 = blueGroup; // Store blue group for delayed spawn
        }
        
        // Stage3: play distorted/echo sound on click
        if (isStage3Check) {
            if (typeof playTurntableKnobSound === 'function') {
                playTurntableKnobSound();
            }
            if (typeof playCNoteWithDistortAndEcho === 'function') {
                playCNoteWithDistortAndEcho();
            }
            if (typeof startStage3GlitchFadeOut === 'function') {
                startStage3GlitchFadeOut();
            }
            blueShapeClickHandledStage2 = true;
            isScreenFadingOutStage2 = true;
            screenFadeOutStartTimeStage2 = millis();
        }
    } else if (!mouseIsPressed) {
        blueShapeClickHandledStage2 = false;
    }
    
    // Animate click shake effect for blue shape
    const blueClickDuration = 300;
    if (isBlueShapeClickingStage2) {
        const elapsed = millis() - blueShapeClickStartTimeStage2;
        blueShapeClickProgressStage2 = min(elapsed / blueClickDuration, 1);
        if (blueShapeClickProgressStage2 >= 1) {
            isBlueShapeClickingStage2 = false;
            blueShapeClickProgressStage2 = 0;
        }
    }
    
    // Draw blue group (ensure images are loaded or use fallback)
    const blueImageReady = typeof blueShapeImage !== 'undefined' && blueShapeImage && blueShapeImage.width > 0;
    if (blueGroup.center) {
        push();
        translate(blueGroup.center.x + cursorJitter.x, blueGroup.center.y + cursorJitter.y);
        
        // In stage3, disable hover animation if cursor is in right half of screen
        let shouldAnimate = true;
        if (isStage3Check) {
            const vcx = (typeof virtualCursor !== 'undefined') ? virtualCursor.x : mouseX;
            shouldAnimate = vcx <= width / 2; // Only animate if cursor is in left half
        }
        
        // Apply hover animation: zoom + shake (only if should animate)
        if (shouldAnimate) {
            const zoomAmount = 1 + (blueHoverProgressStage2 * 0.15); // 15% zoom on hover
            scale(zoomAmount);
            
            // Shake/vibrate effect - gentle on hover, strong on click
            let shakeX = 0;
            let shakeY = 0;
            
            // Cache millis() call (used multiple times)
            const currentMillis = millis();
            if (isBlueShapeClickingStage2) {
                // Strong shake on click
                const shakeIntensity = 4 * (1 - blueShapeClickProgressStage2);
                const shakeSpeed = 20;
                shakeX = sin(currentMillis / shakeSpeed) * shakeIntensity;
                shakeY = cos(currentMillis / shakeSpeed * 1.3) * shakeIntensity;
            } else if (isHoveringBlueStage2) {
                const hoverElapsed = currentMillis - blueHoverStartTimeStage2;
                const shakeDuration = 1500; // 1.5 seconds
                if (hoverElapsed <= shakeDuration) {
                    const shakeProgress = hoverElapsed / shakeDuration;
                    const shakeIntensity = 0.8 * (1 - shakeProgress);
                    const shakeSpeed = 30;
                    shakeX = sin(currentMillis / shakeSpeed) * shakeIntensity;
                    shakeY = cos(currentMillis / shakeSpeed * 1.3) * shakeIntensity;
                }
            }
            
            if (shakeX !== 0 || shakeY !== 0) {
                translate(shakeX, shakeY);
            }
        }

        // Glow effect (stronger on click, gentle on hover) - boosted (only if should animate)
        // Cache jitter calculations (only compute once per frame)
        const jitterMag = getCursorJitterMag(); // 0..~3
        let glowIntensity = 0;
        if (jitterMag > 0.01) {
            const jp = getCursorJitterParams();
            const t = millis() * 0.001; // Cache millis()/1000
            const pulse = 1 + 0.4 * sin(TWO_PI * jp.freq * t);
            glowIntensity = 25 * jitterMag * pulse;
            if (isBlueShapeClickingStage2) {
                glowIntensity = 60 * jitterMag * (1 - blueShapeClickProgressStage2) * pulse;
            } else if (isHoveringBlueStage2) {
                glowIntensity = 35 * jitterMag * pulse;
            }
        }
        drawingContext.shadowBlur = glowIntensity;
        drawingContext.shadowColor = `rgba(7, 109, 242, ${jitterMag > 0.01 ? 0.9 : 0})`;

        imageMode(CENTER);
        if (blueImageReady) {
            const blueAspectRatio = blueShapeImage.width / blueShapeImage.height;
            image(blueShapeImage, 0, 0, blueGroup.size * blueAspectRatio, blueGroup.size);
        } else {
            // Fallback: draw blue rectangle if image not loaded
            fill(7, 109, 242);
            noStroke();
            rectMode(CENTER);
            rect(0, 0, blueGroup.size * 0.8, blueGroup.size);
            rectMode(CORNER);
        }
        imageMode(CORNER);
        // Reset shadow
        drawingContext.shadowBlur = 0;
        drawingContext.shadowColor = 'transparent';
        pop();
        
        // Draw blue replicas - commented out to remove faint circles
        // fill(7, 109, 242, 180);
        // noStroke();
        // for (let replica of blueGroup.replicas) {
        //     circle(replica.x, replica.y, 20);
        // }
    }
    
    // Check if stage3 - disable pink animation and sound in stage3
    // Use the same isStage3Check from beginning of function
    const isStage3Pink = isStage3Check;
    
    // In stage3, completely skip all pink interaction logic
    if (isStage3Pink) {
        // Force disable all pink states immediately
        isHoveringPinkStage2 = false;
        pinkHoverProgressStage2 = 0;
        isPinkShapeClickingStage2 = false;
        pinkShapeClickProgressStage2 = 0;
        pinkShapeClickHandledStage2 = false;
        // Skip all hover/click detection for pink in stage3 - DO NOTHING
    } else if (!isStage3Check) {
        // Only check hover/click in stage2 (double check to prevent stage3)
        const pinkX = pinkGroup.center.x - shapeSize / 2;
        const pinkY = pinkGroup.center.y - shapeSize / 2;
        const wasHoveringPink = isHoveringPinkStage2;
        isHoveringPinkStage2 = (vcx >= pinkX && vcx <= pinkX + shapeSize &&
                                vcy >= pinkY && vcy <= pinkY + shapeSize);
        
        if (isHoveringPinkStage2 && !wasHoveringPink) {
            pinkHoverStartTimeStage2 = millis();
            // Play sound for pink hover (only in stage2)
            if (typeof mouseEnteredIcon === 'function') {
                mouseEnteredIcon();
            }
        } else if (!isHoveringPinkStage2 && wasHoveringPink) {
            pinkHoverStartTimeStage2 = millis();
        }
        
        if (isHoveringPinkStage2) {
            pinkHoverProgressStage2 = min((millis() - pinkHoverStartTimeStage2) / hoverDuration, 1);
        } else {
            pinkHoverProgressStage2 = max(1 - (millis() - pinkHoverStartTimeStage2) / hoverDuration, 0);
        }
        
        // Check for click on pink shape (skip in stage3)
        if (mouseIsPressed && isHoveringPinkStage2 && !pinkShapeClickHandledStage2) {
            // Play sound for pink click (only in stage2)
            if (typeof playTurntableKnobSound === 'function') {
                playTurntableKnobSound();
            }
            if (typeof playPianoNote === 'function') {
                playPianoNote();
            }
            pinkShapeClickHandledStage2 = true;
            isPinkShapeClickingStage2 = true;
            pinkShapeClickStartTimeStage2 = millis();
            // Start delay before effects (2 seconds)
            isShapeClickDelayedStage2 = true;
            shapeClickDelayStartTimeStage2 = millis();
            pendingClickGroupStage2 = blueGroup; // Always spawn from blue
        } else if (!mouseIsPressed) {
            pinkShapeClickHandledStage2 = false;
        }
        
        // Animate click glow effect for pink shape (skip in stage3)
        const pinkClickDuration = 600;
        if (isPinkShapeClickingStage2) {
            const elapsed = millis() - pinkShapeClickStartTimeStage2;
            pinkShapeClickProgressStage2 = min(elapsed / pinkClickDuration, 1);
            if (pinkShapeClickProgressStage2 >= 1) {
                isPinkShapeClickingStage2 = false;
                pinkShapeClickProgressStage2 = 0;
            }
        }
    }
    
    // Draw pink group (mother icon) - ensure image loaded or use fallback
    // In stage3, skip drawing pink here (will be drawn separately in sketchstage3.js)
    if (!isStage3Check) {
        const pinkImageReady = typeof iconImage !== 'undefined' && iconImage && iconImage.width > 0;
        if (pinkGroup.center) {
            push();
            translate(pinkGroup.center.x, pinkGroup.center.y);
            
            // Apply hover animation: zoom + rotation (only for stage2)
            // Stage2: normal animation
            const finalZoom = 1 + (pinkHoverProgressStage2 * 0.15); // 15% zoom on hover
            const finalRotation = pinkHoverProgressStage2 * 45; // 45 degrees rotation on hover
            scale(finalZoom);
            rotate(radians(finalRotation));
            
            // Add glow effect when clicking
            if (isPinkShapeClickingStage2) {
                const glowIntensity = pinkShapeClickProgressStage2 < 0.5 
                    ? pinkShapeClickProgressStage2 * 2 
                    : (1 - pinkShapeClickProgressStage2) * 2;
                drawingContext.shadowBlur = 20 * glowIntensity;
                drawingContext.shadowColor = `rgba(242, 53, 141, ${0.8 * glowIntensity})`;
            } else {
                drawingContext.shadowBlur = 0;
                drawingContext.shadowColor = 'transparent';
            }
            
            imageMode(CENTER);
            // Stage2: normal pink image
            noTint(); // Normal color
            blendMode(BLEND); // Normal blend mode
            if (pinkImageReady) {
                const pinkAspectRatio = iconImage.width / iconImage.height;
                image(iconImage, 0, 0, pinkGroup.size * pinkAspectRatio, pinkGroup.size);
            } else {
                // Fallback: draw pink circle if image not loaded
                fill(242, 53, 141);
                noStroke();
                circle(0, 0, pinkGroup.size * 0.8);
            }
            noTint(); // Reset tint
            blendMode(BLEND); // Reset blend mode
            imageMode(CORNER);
            
            // Reset shadow
            drawingContext.shadowBlur = 0;
            drawingContext.shadowColor = 'transparent';
            pop();
            
            // Draw pink replicas - commented out to remove faint circles
            // fill(242, 53, 141, 180);
            // noStroke();
            // for (let replica of pinkGroup.replicas) {
            //     circle(replica.x, replica.y, 18);
            // }
        }
    }
    
    // Check if stage3 - disable yellow animation and sound in stage3
    // Use the same isStage3Check from beginning of function
    const isStage3Yellow = isStage3Check;
    
    // In stage3, completely skip ALL yellow interaction logic - NO HOVER, NO CLICK, NO ANIMATION
    if (isStage3Yellow) {
        // Force disable all yellow states immediately - COMPLETELY DISABLE
        isHoveringYellowStage2 = false;
        yellowHoverProgressStage2 = 0;
        isYellowShapeClickingStage2 = false;
        yellowShapeClickProgressStage2 = 0;
        yellowShapeClickHandledStage2 = false;
        yellowHoverStartTimeStage2 = 0;
        // COMPLETELY SKIP all hover/click detection for yellow in stage3 - DO NOTHING
    } else if (!isStage3Check) {
        // Only check hover/click in stage2 (double check to prevent stage3)
        const yellowX = yellowGroup.center.x - halfShapeSize;
        const yellowY = yellowGroup.center.y - halfShapeSize;
        const yellowX2 = yellowX + shapeSize;
        const yellowY2 = yellowY + shapeSize;
        const wasHoveringYellow = isHoveringYellowStage2;
        isHoveringYellowStage2 = (vcx >= yellowX && vcx <= yellowX2 && vcy >= yellowY && vcy <= yellowY2);
        
        if (isHoveringYellowStage2 && !wasHoveringYellow) {
            yellowHoverStartTimeStage2 = millis();
            // Play sound for yellow hover (only in stage2)
            if (typeof playBNote === 'function') {
                playBNote();
            }
        } else if (!isHoveringYellowStage2 && wasHoveringYellow) {
            yellowHoverStartTimeStage2 = millis();
        }
        
        if (isHoveringYellowStage2) {
            yellowHoverProgressStage2 = min((millis() - yellowHoverStartTimeStage2) / hoverDuration, 1);
        } else {
            yellowHoverProgressStage2 = max(1 - (millis() - yellowHoverStartTimeStage2) / hoverDuration, 0);
        }
        
        // Check for click on yellow shape (skip in stage3)
        if (mouseIsPressed && isHoveringYellowStage2 && !yellowShapeClickHandledStage2) {
            // Play sound for yellow click (only in stage2)
            if (typeof playTurntableKnobSound === 'function') {
                playTurntableKnobSound();
            }
            if (typeof playBNote === 'function') {
                playBNote();
            }
            if (typeof playHighPianoNote === 'function') {
                playHighPianoNote();
            }
            yellowShapeClickHandledStage2 = true;
            isYellowShapeClickingStage2 = true;
            yellowShapeClickStartTimeStage2 = millis();
            // Start delay before effects (2 seconds)
            isShapeClickDelayedStage2 = true;
            shapeClickDelayStartTimeStage2 = millis();
            pendingClickGroupStage2 = blueGroup; // Always spawn from blue
        } else if (!mouseIsPressed) {
            yellowShapeClickHandledStage2 = false;
        }
        
        // Animate click zoom effect for yellow shape (skip in stage3)
        const yellowClickDuration = 300;
        if (isYellowShapeClickingStage2) {
            const elapsed = millis() - yellowShapeClickStartTimeStage2;
            yellowShapeClickProgressStage2 = min(elapsed / yellowClickDuration, 1);
            if (yellowShapeClickProgressStage2 >= 1) {
                isYellowShapeClickingStage2 = false;
                yellowShapeClickProgressStage2 = 0;
            }
        }
    }
    
    // Draw yellow group - ensure image loaded or use fallback
    // In stage3, skip drawing yellow here (will be drawn separately in sketchstage3.js)
    if (!isStage3Check && yellowGroup.center) {
        const yellowImageReady = typeof yellowShapeImage !== 'undefined' && yellowShapeImage && yellowShapeImage.width > 0;
        push();
        translate(yellowGroup.center.x, yellowGroup.center.y);
        
        // Apply hover and click animation: zoom in/out (only for stage2)
        // Stage2: normal animation
        let zoomAmount = 1;
        // Strong zoom on click
        if (isYellowShapeClickingStage2) {
            const clickZoom = 1 + (yellowShapeClickProgressStage2 * 0.4); // 40% zoom on click
            zoomAmount = clickZoom;
        } else if (isHoveringYellowStage2) {
            const hoverElapsed = millis() - yellowHoverStartTimeStage2;
            const zoomDuration = 1500; // 1.5 seconds
            if (hoverElapsed <= zoomDuration) {
                const cyclesPerSecond = 4; // 4 cycles per second
                const totalCycles = (hoverElapsed / 1000) * cyclesPerSecond;
                const cycleProgress = totalCycles % 1;
                const zoomCycle = cycleProgress < 0.5 
                    ? cycleProgress * 2  // 0 to 1 (zoom in)
                    : (1 - cycleProgress) * 2; // 1 to 0 (zoom out)
                zoomAmount = 1 + (zoomCycle * 0.1); // 10% zoom range
            }
        }
        scale(zoomAmount);
        
        imageMode(CENTER);
        // Stage2: normal yellow image
        noTint(); // Normal color
        blendMode(BLEND); // Normal blend mode
        if (yellowImageReady) {
            const yellowAspectRatio = yellowShapeImage.width / yellowShapeImage.height;
            image(yellowShapeImage, 0, 0, yellowGroup.size * yellowAspectRatio, yellowGroup.size);
        } else {
            // Fallback: draw yellow star if image not loaded
            fill(242, 226, 5);
            noStroke();
            beginShape();
            for (let i = 0; i < 5; i++) {
                const angle = (TWO_PI / 5) * i - HALF_PI;
                const x1 = cos(angle) * yellowGroup.size * 0.4;
                const y1 = sin(angle) * yellowGroup.size * 0.4;
                vertex(x1, y1);
                const angle2 = angle + (TWO_PI / 10);
                const x2 = cos(angle2) * yellowGroup.size * 0.2;
                const y2 = sin(angle2) * yellowGroup.size * 0.2;
                vertex(x2, y2);
            }
            endShape(CLOSE);
        }
        noTint(); // Reset tint
        blendMode(BLEND); // Reset blend mode
        imageMode(CORNER);
        pop();
        
        // Draw yellow replicas - commented out to remove faint circles
        // fill(242, 226, 5, 180);
        // noStroke();
        // for (let replica of yellowGroup.replicas) {
        //     circle(replica.x, replica.y, 18);
        // }
    }
}

// Update and draw babies with flocking
function updateAndDrawBabies() {
    // Safety check: ensure width/height are available
    if (typeof width === 'undefined' || typeof height === 'undefined' || width === 0 || height === 0) {
        console.warn('updateAndDrawBabies: width/height not available');
        return;
    }
    
    // Check if we're on stage3 - if so, skip all updates (everything is static)
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isStage3 = currentPage === 'stage3.html' || currentPage === 'stage3.htm';
    
    // Early exit if no babies
    if (!babies || babies.length === 0) {
        if (!isStage3 && frameCount % 60 === 0) {
            console.warn('updateAndDrawBabies: No babies to draw! babies:', typeof babies, babies);
        }
        return;
    }
    
    // Debug: log if updating in stage2
    if (!isStage3 && frameCount % 60 === 0) {
        console.log('updateAndDrawBabies: Updating', babies.length, 'babies in stage2');
    }
    
    // In stage3, only draw babies (no updates, no flocking - everything is static)
    if (isStage3) {
        for (let i = 0; i < babies.length; i++) {
            babies[i].display();
        }
        return;
    }
    
    // Cache babies array length to avoid repeated lookups
    const babiesCount = babies.length;
    
    // Update all babies
    for (let i = 0; i < babiesCount; i++) {
        const baby = babies[i];
        // Apply flocking behavior
        baby.flock(babies);
        
        // Check collisions with color groups
        baby.checkColorGroupCollisions();
        
        // Update position
        baby.update();
    }
    
    // Draw all babies
    for (let i = 0; i < babiesCount; i++) {
        babies[i].display();
    }
}

// Stage2-specific initialization
function initStage2() {
    console.log('Stage 2 initialized with flocking system');
    console.log('Width:', width, 'Height:', height);
    console.log('blueShapeImage:', typeof blueShapeImage, blueShapeImage);
    console.log('iconImage:', typeof iconImage, iconImage);
    console.log('yellowShapeImage:', typeof yellowShapeImage, yellowShapeImage);
    
    // Reset text state
    if (typeof stage2TextState !== 'undefined') {
        stage2TextState = 'normal';
    }
    if (typeof stage2FadeCompleteTime !== 'undefined') {
        stage2FadeCompleteTime = null;
    }
    if (typeof stage2TextShakeOffset !== 'undefined') {
        stage2TextShakeOffset = { x: 0, y: 0 };
    }
    
    // Initialize virtual cursor starting point for stage2
    if (typeof virtualCursor !== 'undefined') {
        if (typeof mouseX === 'number' && typeof mouseY === 'number') {
            virtualCursor.x = mouseX;
            virtualCursor.y = mouseY;
        } else {
            virtualCursor.x = width / 2;
            virtualCursor.y = height / 2;
        }
        // Lock cursor at center until babies transformed (stage2 only)
        stage2CursorLocked = true;
    } else {
        // Fallback for safety
        smoothedMouseX = width / 2;
        smoothedMouseY = height / 2;
    }
    
    // Initialize color groups
    initColorGroups();
    
    // Initialize babies
    initBabies();
}

// Override draw function for stage2 to add flocking
let originalDraw = null;

function setupStage2Flocking() {
    // Store original draw function
    if (typeof draw === 'function' && !originalDraw) {
        originalDraw = draw;
    }
}

// Glitch effect for stage3 moved to sketchstage3.js

// initStage2 is called from sketch.js setup when on stage2
