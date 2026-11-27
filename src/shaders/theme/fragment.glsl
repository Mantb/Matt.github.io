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

vec3 gradeStudioColor(vec3 color) {
    float luma = dot(color, vec3(0.299, 0.587, 0.114));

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
    finalColor = gradeStudioColor(finalColor);
    finalColor = pow(finalColor, vec3(1.0 / 2.2));

    gl_FragColor = vec4(finalColor, 1.0);
}
