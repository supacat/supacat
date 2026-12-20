struct View {
  color: vec4f,
  size: vec2f,
  time: f32,
  grain: f32,
  drift: f32,
}

struct Particle {
  position: vec2f,
  velocity: vec2f,
}

struct VertexOut {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) alpha: f32,
}

@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<storage, read> particles: array<Particle>;

fn hash(n: u32) -> f32 {
  var x = n * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return f32((x >> 22u) ^ x) / 4294967295.0;
}

@vertex
fn vs_main(@builtin(vertex_index) vertex: u32, @builtin(instance_index) i: u32) -> VertexOut {
  var quad = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0),
    vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
  );
  let corner = quad[vertex];
  let a = hash(i * 4u + 1u);
  let b = hash(i * 4u + 2u);
  let c = hash(i * 4u + 3u);
  var position = particles[i].position;
  var alpha = mix(0.3, 0.75, c);

  // Most particles leave the letters on a slow wind, fade out and start again.
  if (a < 0.82) {
    let life = fract(b + view.time * mix(0.02, 0.06, c));
    let travel = life * life * view.drift * mix(0.15, 1.0, c * c);
    let wave = sin(position.x * 0.008 + position.y * 0.005 + view.time * 0.35 + b * 2.0);
    position += vec2f(1.0, -0.42 + wave * 0.28) * travel;
    alpha *= pow(1.0 - life, 1.4) * smoothstep(0.0, 0.08, life);
  }

  var out: VertexOut;
  let clip = (position + corner * view.grain) / view.size * 2.0 - 1.0;
  out.position = vec4f(clip.x, -clip.y, 0.0, 1.0);
  out.local = corner;
  out.alpha = alpha;
  return out;
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4f {
  let edge = 1.0 - smoothstep(0.5, 1.0, length(in.local));
  return vec4f(view.color.rgb, view.color.a * in.alpha * edge);
}
