let song, fft, amp;
let silhouetteImg;
let particles = [];
let targetPoints = [];
let smokeAngle = 0;

function preload() {
  soundFormats('mp3', 'wav');
  song = loadSound('song.mp3');
  silhouetteImg = loadImage('silhouette.png');
}

function setup() {

  createCanvas(windowWidth, windowHeight);
  colorMode(HSB, 360, 100, 100, 100);

  fft = new p5.FFT(0.8, 256);
  fft.setInput(song);

  amp = new p5.Amplitude();
  amp.setInput(song);

  buildTargetPoints();

  for (let i = 0; i < targetPoints.length; i++) {
    let pt = targetPoints[i];
    particles.push(new Particle(pt.x, pt.y));
  }

  for (let i = 0; i < targetPoints.length; i++) {
    let pt = targetPoints[i];
    particles.push(new Particle2(pt.x, pt.y));
  }

  background(0);
}

function draw() {
  background(0, 0, 0, 18);

  let bass = fft.getEnergy("bass");
  let mid = fft.getEnergy("mid");
  let treble = fft.getEnergy("treble");
  let level = amp.getLevel();

  drawSmoke(level, bass, treble);

  for (let p of particles) {
    p.update(bass, mid, treble, level);
    p.display(bass, treble, level);
  }

  fill(0, 0, 100, 75);
  noStroke();
  textAlign(CENTER);
  textSize(16);
  text("click anywhere to play / pause", width / 2, height - 30);
}

function mousePressed() {
  userStartAudio();

  if (!song.isPlaying()) {
    song.play();
  } else {
    song.pause();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  targetPoints = [];
  particles = [];
  buildTargetPoints();

  for (let i = 0; i < targetPoints.length; i++) {
    let pt = targetPoints[i];
    particles.push(new Particle(pt.x, pt.y));
  }
}

function buildTargetPoints() {
  silhouetteImg.loadPixels();

  let scaleFactor =
    min(width / silhouetteImg.width, height / silhouetteImg.height) * 0.65;

  let imgW = silhouetteImg.width * scaleFactor;
  let imgH = silhouetteImg.height * scaleFactor;

  let offsetX = width / 2 - imgW / 2;
  let offsetY = height / 2 - imgH / 2;

  let step = 6; // smaller = more particles, more detail

  for (let y = 0; y < silhouetteImg.height; y += step) {
    for (let x = 0; x < silhouetteImg.width; x += step) {
      let index = (x + y * silhouetteImg.width) * 4;
      let r = silhouetteImg.pixels[index];
      let g = silhouetteImg.pixels[index + 1];
      let b = silhouetteImg.pixels[index + 2];
      let a = silhouetteImg.pixels[index + 3];

      let brightnessVal = (r + g + b) / 3;

      // WHITE silhouette on BLACK background
      if (a > 10 && brightnessVal > 180) {
        let sx = offsetX + x * scaleFactor;
        let sy = offsetY + y * scaleFactor;
        targetPoints.push(createVector(sx, sy));
      }
    }
  }

  console.log("target points:", targetPoints.length);
}

class Particle {
  constructor(tx, ty) {
    this.home = createVector(tx, ty);
    this.pos = createVector(random(width), random(height));
    this.vel = p5.Vector.random2D().mult(random(0.5, 2));
    this.acc = createVector(0, 0);
    this.size = random(1, 3.5);
    this.seed = random(100);
  }

  update(bass, mid, treble, level) {
    let toHome = p5.Vector.sub(this.home, this.pos);
    let distToHome = toHome.mag();

    // pull back toward silhouette
    toHome.setMag(map(distToHome, 0, 200, 0, 0.15, true));
    this.acc.add(toHome);

    // bass pushes particles outward from center
    let center = createVector(width / 2, height / 2);
    let away = p5.Vector.sub(this.pos, center);
    away.setMag(map(bass, 0, 255, 0.1, 40));
    this.acc.add(away);

    // mids add wave motion
    let wobble = createVector(
      sin(frameCount * 0.03 + this.seed) * map(mid, 0, 255, 0, 1),
      cos(frameCount * 0.02 + this.seed) * map(mid, 0, 255, 0, 1)
    );
    this.acc.add(wobble);

    // treble adds shimmer/jitter
    this.acc.add(
      createVector(
        random(-1, 1) * map(treble, 0, 255, 0, 0.6),
        random(-1, 1) * map(treble, 0, 255, 0, 0.6)
      )
    );

    this.vel.add(this.acc);
    this.vel.mult(0.9);
    this.vel.limit(8);
    this.pos.add(this.vel);
    this.acc.mult(0);
  }

  display(bass, treble, level) {
    let hueShift = map(bass, 0, 255, 3, 180);
    let satShift = map(treble, 0, 255, 30, 95);
    let brightShift = map(level, 0, 0.35, 65, 100, true);

    noStroke();

    fill(hueShift, satShift, brightShift, 10);
    circle(this.pos.x, this.pos.y, this.size * 5);

    fill((hueShift + 20) % 360, satShift, brightShift, 22);
    circle(this.pos.x, this.pos.y, this.size * 2.5);

    fill((hueShift + 40) % 360, satShift * 0.8, 100, 80);
    circle(this.pos.x, this.pos.y, this.size);
  }
}

class Particle2 {
  constructor(tx, ty) {
    this.home = createVector(tx, ty);
    this.pos = createVector(random(width), random(height));
    this.vel = p5.Vector.random2D().mult(random(0.5, 2));
    this.acc = createVector(0, 0);
    this.size = random(2, 3.5);
    this.seed = random(100);
  }

  update(bass, mid, treble, level) {
    let toHome = p5.Vector.sub(this.home, this.pos);
    let distToHome = toHome.mag();

    // pull back toward silhouette
    toHome.setMag(map(distToHome, 0, 50, 0, 0.13, true));
    this.acc.add(toHome);

    // bass pushes particles outward from center
    let center = createVector(width / 2, height / 2);
    let away = p5.Vector.sub(this.pos, center);
    away.setMag(map(bass, 0, 255, 0.1, 400));
    this.acc.add(away);

    // mids add wave motion
    let wobble = createVector(
      sin(frameCount * 0.03 + this.seed) * map(mid, 0, 255, 0, 20),
      cos(frameCount * 0.02 + this.seed) * map(mid, 0, 255, 0, 1)
    );
    this.acc.add(wobble);

    // treble adds shimmer/jitter
    this.acc.add(
      createVector(
        random(-1, 1) * map(treble, 0, 255, 0, 0.6),
        random(-1, 1) * map(treble, 0, 255, 0, 0.6)
      )
    );

    this.vel.add(this.acc);
    this.vel.mult(0.9);
    this.vel.limit(8);
    this.pos.add(this.vel);
    this.acc.mult(0);
  }

  display(bass, treble, level) {
    let hueShift = map(bass, 0, 255, 40, 360);
    let satShift = map(treble, 0, 255, 30, 95);
    let brightShift = map(level, 0, 0.35, 65, 100, true);

    noStroke();

    fill(hueShift, satShift, brightShift, 10);
    circle(this.pos.x, this.pos.y, this.size * 5);

    fill((hueShift + 20) % 360, satShift, brightShift, 22);
    circle(this.pos.x, this.pos.y, this.size * 2.5);

    fill((hueShift + 40) % 360, satShift * 0.8, 100, 80);
    circle(this.pos.x, this.pos.y, this.size);
  }
}

function drawSmoke(level, bass, treble) {
  push();
  translate(width / 2, height / 2);

  // clockwise rotation
  smokeAngle += 0.03 + map(bass, 0, 255, 0, 1);
  rotate(smokeAngle);

  //noStroke();

  let smokeSize = map(level, 0, 0.35, 120, 260, true);
  let smokeAlpha = map(level, 0, 0.35, 4, 24, true);
  //24
  for (let i = 0; i < 40; i++) {
    let angle = map(i, 0, 255, 0, TWO_PI);
    let radius = 20 + sin(frameCount * 0.01 + i) * 75;

    let x = cos(angle) * radius;
    let y = sin(angle) * radius * 0.6;

    let wobbleX = map(noise(i * 0.2, frameCount * 0.01), 0, 1, -30, 60);
    let wobbleY = map(noise(i * 10 + 100, frameCount * 0.01), 0, 1, -30, 30);

    fill(25, 25, 55, smokeAlpha);
    ellipse(
      x + wobbleX,
      y + wobbleY,
      smokeSize + random(-3, 3),
      smokeSize * 0.55 + random(-2, 155)
    );
  }

  pop();
}