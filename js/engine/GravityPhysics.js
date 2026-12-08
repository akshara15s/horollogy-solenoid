/**
 * @fileoverview Four-direction gravity physics solver with sub-stepped circle-vs-AABB
 * platform collisions, central solenoid hub collision, and inner chamber rim clamping.
 */
(function (global) {
  'use strict';

  const Horology = (global.Horology = global.Horology || {});

  /**
   * Resolves gravity integration and non-tunneling solid collisions for the
   * PlayerBot and movable chamber counterweights.
   */
  class GravityPhysics {
    /**
     * @param {Object} [options]
     * @param {number} [options.gravityStrength=540]
     * @param {number} [options.substeps=3]
     */
    constructor(options = {}) {
      this.gravityStrength = options.gravityStrength || 540;
      this.substeps = options.substeps || 3;
    }

    /**
     * Steps gravity and solid collisions for a body (PlayerBot or MovableCounterweight).
     * @param {Object} body Body with { x, y, vx, vy, radius }.
     * @param {number} dt Delta time in seconds.
     * @param {{ x: number, y: number }} gVec Normalized gravity vector.
     * @param {Horology.ChamberPlatforms} chamber
     * @param {Object} [options]
     * @param {number} [options.restitution=0]
     */
    stepBody(body, dt, gVec, chamber, options = {}) {
      const restitution = options.restitution !== undefined ? options.restitution : 0;
      const subDt = dt / this.substeps;

      body.grounded = false;
      body.supportedSurface = 'airborne';

      for (let s = 0; s < this.substeps; s += 1) {
        body.vx += gVec.x * this.gravityStrength * subDt;
        body.vy += gVec.y * this.gravityStrength * subDt;

        // Clamp max fall velocity to prevent extreme speeds on rotation
        const speed = Math.hypot(body.vx, body.vy);
        if (speed > 480) {
          const scale = 480 / speed;
          body.vx *= scale;
          body.vy *= scale;
        }

        body.x += body.vx * subDt;
        body.y += body.vy * subDt;

        // 1. Solid rectangular platforms
        for (let i = 0; i < chamber.platforms.length; i += 1) {
          const plat = chamber.platforms[i];
          const hit = this._resolveCircleRect(body, plat, restitution);
          if (hit && hit.nx * gVec.x + hit.ny * gVec.y < -0.45) {
            body.grounded = true;
            body.supportedSurface = plat.id || 'platform';
            body.supportedNormal = { x: hit.nx, y: hit.ny };
            if (options.highlightPlatform) {
              plat.supported = true;
            }
          }
        }

        // 2. Solid central solenoid core hub
        const coreHit = this._resolveCircleOutsideCircle(
          body,
          chamber.cx,
          chamber.cy,
          chamber.coreRadius,
          restitution
        );
        if (coreHit && coreHit.nx * gVec.x + coreHit.ny * gVec.y < -0.45) {
          body.grounded = true;
          body.supportedSurface = 'center-hub';
          body.supportedNormal = { x: coreHit.nx, y: coreHit.ny };
        }

        // 3. Solid circular outer pocketwatch boundary
        const rimHit = this._resolveCircleInsideCircle(
          body,
          chamber.cx,
          chamber.cy,
          chamber.chamberRadius,
          restitution
        );
        if (rimHit && rimHit.nx * gVec.x + rimHit.ny * gVec.y < -0.45) {
          body.grounded = true;
          body.supportedSurface = 'chamber-rim';
          body.supportedNormal = { x: rimHit.nx, y: rimHit.ny };
        }
      }
    }

    /**
     * Gently separates two circular dynamic bodies (e.g. PlayerBot vs Counterweight).
     * @param {Object} a
     * @param {Object} b
     */
    resolveDynamicPair(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist >= minDist) {
        return;
      }
      const nx = dist > 0.0001 ? dx / dist : 1;
      const ny = dist > 0.0001 ? dy / dist : 0;
      const overlap = minDist - dist;

      // Push counterweight slightly more than player so player never gets jammed
      a.x -= nx * overlap * 0.3;
      a.y -= ny * overlap * 0.3;
      b.x += nx * overlap * 0.7;
      b.y += ny * overlap * 0.7;

      const relVx = b.vx - a.vx;
      const relVy = b.vy - a.vy;
      const relAlongNormal = relVx * nx + relVy * ny;
      if (relAlongNormal < 0) {
        const impulse = -relAlongNormal * 0.65;
        a.vx -= impulse * nx * 0.3;
        a.vy -= impulse * ny * 0.3;
        b.vx += impulse * nx * 0.7;
        b.vy += impulse * ny * 0.7;
      }
    }

    /**
     * Resolves collision between a circle body and a solid AABB platform.
     * @private
     */
    _resolveCircleRect(body, rect, restitution) {
      const closestX = Math.max(rect.x, Math.min(body.x, rect.x + rect.width));
      const closestY = Math.max(rect.y, Math.min(body.y, rect.y + rect.height));
      let dx = body.x - closestX;
      let dy = body.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= body.radius * body.radius) {
        return null;
      }

      let nx = 0;
      let ny = 0;
      let penetration = 0;

      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        ny = dy / dist;
        penetration = body.radius - dist;
      } else {
        // Fallback if circle center is inside the rectangle
        const leftPen = body.x - rect.x;
        const rightPen = rect.x + rect.width - body.x;
        const topPen = body.y - rect.y;
        const bottomPen = rect.y + rect.height - body.y;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === topPen) {
          ny = -1;
          penetration = topPen + body.radius;
        } else if (minPen === bottomPen) {
          ny = 1;
          penetration = bottomPen + body.radius;
        } else if (minPen === leftPen) {
          nx = -1;
          penetration = leftPen + body.radius;
        } else {
          nx = 1;
          penetration = rightPen + body.radius;
        }
      }

      body.x += nx * penetration;
      body.y += ny * penetration;

      const vn = body.vx * nx + body.vy * ny;
      if (vn < 0) {
        body.vx -= (1 + restitution) * vn * nx;
        body.vy -= (1 + restitution) * vn * ny;
      }

      return { nx, ny };
    }

    /**
     * Keeps a circle body outside a solid circular hub.
     * @private
     */
    _resolveCircleOutsideCircle(body, hx, hy, hubRadius, restitution) {
      const dx = body.x - hx;
      const dy = body.y - hy;
      const dist = Math.hypot(dx, dy);
      const minDist = body.radius + hubRadius;
      if (dist >= minDist) {
        return null;
      }
      const nx = dist > 0.0001 ? dx / dist : 0;
      const ny = dist > 0.0001 ? dy / dist : -1;
      const pen = minDist - dist;
      body.x += nx * pen;
      body.y += ny * pen;

      const vn = body.vx * nx + body.vy * ny;
      if (vn < 0) {
        body.vx -= (1 + restitution) * vn * nx;
        body.vy -= (1 + restitution) * vn * ny;
      }
      return { nx, ny };
    }

    /**
     * Keeps a circle body inside the circular pocketwatch boundary.
     * @private
     */
    _resolveCircleInsideCircle(body, cx, cy, chamberRadius, restitution) {
      const dx = body.x - cx;
      const dy = body.y - cy;
      const dist = Math.hypot(dx, dy);
      const maxDist = Math.max(8, chamberRadius - body.radius);
      if (dist <= maxDist) {
        return null;
      }
      const nx = -dx / dist;
      const ny = -dy / dist;
      body.x = cx - nx * maxDist;
      body.y = cy - ny * maxDist;

      const vn = body.vx * nx + body.vy * ny;
      if (vn < 0) {
        body.vx -= (1 + restitution) * vn * nx;
        body.vy -= (1 + restitution) * vn * ny;
      }
      return { nx, ny };
    }
  }

  Horology.GravityPhysics = GravityPhysics;
})(window);
