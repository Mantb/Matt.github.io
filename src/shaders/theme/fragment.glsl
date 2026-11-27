uniform sampler2D uDayTexture1;
uniform sampler2D uNightTexture1;
uniform sampler2D uDayTexture2;
uniform sampler2D uNightTexture2;
uniform sampler2D uDayTexture3;
uniform sampler2D uNightTexture3;
uniform sampler2D uDayTexture4;
uniform sampler2D uNightTexture4;
uniform float uMixRatio;
uniform int uTextureSet;

varying vec2 vUv;
varying vec3 vWorldPos;

bool inBox(vec3 p, vec3 bmin, vec3 bmax) {
    return all(greaterThanEqual(p, bmin)) && all(lessThanEqual(p, bmax));
}

bool isHardwareRegion(vec3 p) {
    // PC tower (widened to cover full chassis)
    if (inBox(p, vec3(-3.40, 2.90, -4.20), vec3(-1.40, 4.70, -3.05))) return true;
    // Left drawer unit
    if (inBox(p, vec3(-3.22, 0.50, 0.40), vec3(-1.76, 2.34, 2.00))) return true;
    // Office chair (top + base)
    if (inBox(p, vec3(-1.66, 0.50, -2.66), vec3(0.06, 3.94, -0.98))) return true;
    // Keyboard body + X-stand
    if (inBox(p, vec3(-0.98, 0.50, -4.08), vec3(2.62, 2.95, -3.15))) return true;
    return false;
}

vec3 gradeStudioColor(vec3 color, vec3 worldPos) {
    float luma = dot(color, vec3(0.299, 0.587, 0.114));

    // Soften dark baked AO shadow on the right wall where the poster was removed
    if (inBox(worldPos, vec3(-1.75, 3.75, -4.32), vec3(-0.15, 4.95, -4.10))) {
        float wallLuma = mix(0.18, 0.42, 1.0 - uMixRatio);
        return vec3(wallLuma * 0.96, wallLuma * 0.97, wallLuma * 1.02);
    }

    if (isHardwareRegion(worldPos)) {
        // Sleek matte dark charcoal / slate gray for IT hardware
        float tone = clamp(luma * 0.42 + 0.025, 0.02, 0.34);
        return vec3(tone * 0.94, tone * 0.97, tone * 1.04);
    }

    // Neutralize pink/magenta/lavender baked hues into slate & warm wood
    float pinkBias = clamp((color.r - color.g) * 2.4, 0.0, 1.0);
    float violetBias = clamp((color.b - color.g * 0.92) * 2.0, 0.0, 1.0);
    float suppress = max(pinkBias, violetBias);

    vec3 neutral = vec3(luma);
    vec3 warmWood = vec3(luma * 1.04, luma * 0.96, luma * 0.87);
    vec3 graded = mix(color, mix(neutral, warmWood, 0.32), suppress * 0.82);

    // Overall minimal studio desaturation + subtle warm charcoal balance
    float finalLuma = dot(graded, vec3(0.299, 0.587, 0.114));
    graded = mix(vec3(finalLuma), graded, 0.58);
    graded *= vec3(0.96, 0.95, 0.93);

    return clamp(graded, 0.0, 1.0);
}

void main() {
    vec3 dayColor;
    vec3 nightColor;

    if (uTextureSet == 1) {
        dayColor = texture2D(uDayTexture1, vUv).rgb;
        nightColor = texture2D(uNightTexture1, vUv).rgb;
    } else if (uTextureSet == 2) {
        dayColor = texture2D(uDayTexture2, vUv).rgb;
        nightColor = texture2D(uNightTexture2, vUv).rgb;
    } else if (uTextureSet == 3) {
        dayColor = texture2D(uDayTexture3, vUv).rgb;
        nightColor = texture2D(uNightTexture3, vUv).rgb;
    } else {
        dayColor = texture2D(uDayTexture4, vUv).rgb;
        nightColor = texture2D(uNightTexture4, vUv).rgb;
    }

    vec3 finalColor = mix(dayColor, nightColor, uMixRatio);
    finalColor = gradeStudioColor(finalColor, vWorldPos);
    finalColor = pow(finalColor, vec3(1.0 / 2.2));

    gl_FragColor = vec4(finalColor, 1.0);
}
