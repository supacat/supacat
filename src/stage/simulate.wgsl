struct Params {
  pointer: vec2f,
  delta: f32,
  time: f32,
  reach: f32,
}

struct Particle {
  position: vec2f,
  velocity: vec2f,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read> homes: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> particles: array<Particle>;

fn hash(n: u32) -> f32 {
  var x = n * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return f32((x >> 22u) ^ x) / 4294967295.0;
}

// Divergence-free swirl, so travelling particles curl instead of crossing in straight lines.
fn swirl(p: vec2f) -> vec2f {
  return vec2f(
    sin(p.y * 0.011 + params.time * 0.7) + sin(p.y * 0.023 - p.x * 0.007),
    cos(p.x * 0.013 - params.time * 0.5) + cos(p.x * 0.019 + p.y * 0.007),
  );
}

@compute @workgroup_size(64)
fn cs_main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= arrayLength(&particles)) {
    return;
  }
  var particle = particles[i];
  let toHome = homes[i] - particle.position;
  let stiffness = mix(4.0, 11.0, hash(i));
  var force = toHome * stiffness * stiffness - particle.velocity * 2.0 * stiffness;
  force += swirl(particle.position) * min(length(toHome), 160.0) * 5.0;

  let away = particle.position - params.pointer;
  let distance = length(away);
  let push = max(1.0 - distance / params.reach, 0.0);
  force += away / max(distance, 1.0) * push * push * 9000.0;

  particle.velocity += force * params.delta;
  particle.position += particle.velocity * params.delta;
  particles[i] = particle;
}
