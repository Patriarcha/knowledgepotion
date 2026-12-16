import { Filter, GlProgram } from 'pixi.js';

// Buildings are painted in flat colours; this filter adds the light. The sun stands in the upper
// left: that side is warmer and brighter, the lower right side is cooler and darker, like in the
// painted look of the old city builders. It only changes colours, never the shape.

const vertex = `
in vec2 aPosition;
out vec2 vTextureCoord;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

vec4 filterVertexPosition( void )
{
    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
    return vec4(position, 0.0, 1.0);
}

vec2 filterTextureCoord( void )
{
    return aPosition * (uOutputFrame.zw * uInputSize.zw);
}

void main(void)
{
    gl_Position = filterVertexPosition();
    vTextureCoord = filterTextureCoord();
}
`;

const fragment = `
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;

void main(void)
{
    vec4 c = texture(uTexture, vTextureCoord);
    if (c.a <= 0.0) {
        finalColor = c;
        return;
    }
    vec3 rgb = c.rgb / c.a;

    // 1.0 at the upper left of the building, 0.0 at the lower right.
    float lit = 1.0 - clamp(vTextureCoord.x * 0.7 + vTextureCoord.y * 0.3, 0.0, 1.0);
    float t = smoothstep(0.1, 0.9, lit);

    vec3 shade = vec3(0.74, 0.80, 0.95);  // cool and dark
    vec3 light = vec3(1.09, 1.04, 0.93);  // warm and bright
    rgb = clamp(rgb * mix(shade, light, t), 0.0, 1.0);

    finalColor = vec4(rgb * c.a, c.a);
}
`;

/** One filter can be shared by all buildings. */
export function createLightFilter(): Filter {
  return new Filter({
    glProgram: GlProgram.from({ vertex, fragment, name: 'village-light' }),
    resources: {},
    antialias: 'inherit',
  });
}
