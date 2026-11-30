export const texturedVertexCode = `
uniform float pointMultiplier;

void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = pointMultiplier / gl_Position.w;
}
`

export const texturedFragmentCode = `
uniform sampler2D texture;

void main() {
    gl_FragColor = texture2D(texture, gl_PointCoord);
}
`



export const solidVertexCode = `
float size;
uniform float pointMultiplier;

void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = pointMultiplier / gl_Position.z;
}
`

export const solidFragmentCode = `
uniform vec3 color;
uniform float alpha;

void main() {
    gl_FragColor = vec4(color, alpha);
}
`