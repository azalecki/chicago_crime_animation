const canvas = document.getElementById("map");
const context = canvas.getContext("2d");
const width = canvas.width;
const height = canvas.height;

async function init() {
  const [chicago, crimes] = await Promise.all([
    d3.json("community_areas_chi.geojson"),
    d3.csv("chi_crime_narc.csv") // change to your crimes file path
  ]);

  console.log(chicago.features[0].properties);
  
  const projection = d3.geoMercator().fitSize([width, height], chicago);
  const path = d3.geoPath(projection, context);

  // Project every point once, up front, so drawing stays fast

const points = crimes
  .filter(d => d.LATITUDE && d.LONGITUDE)
  .map(d => {
    const [x, y] = projection([+d.LONGITUDE, +d.LATITUDE]);
    return { x, y, date: new Date(d["DATE  OF OCCURRENCE"]) };
  })
.filter(d => !isNaN(d.date) && !isNaN(d.x));

  // Sort chronologically
  points.sort((a, b) => a.date - b.date);

  const start = +points[0].date;
  const end = +points[points.length - 1].date;
  const bisect = d3.bisector(d => +d.date).right;

  const dayMs = 24 * 60 * 60 * 1000;
  const daysPerSecond = 30;   // animation speed: days of data per real second
  const fadeDays = 30;        // how long a dot stays visible (use Infinity to keep all dots)

  const slider = document.getElementById("slider");
  const label = document.getElementById("label");
  const playButton = document.getElementById("play");
  slider.min = start;
  slider.max = end;
  slider.step = dayMs;

  const format = d3.timeFormat("%b %d, %Y");

  function draw(t) {
    context.clearRect(0, 0, width, height);

    // Base map
    context.beginPath();
    path(chicago);
    context.fillStyle = "#f5f5f5";
    context.fill();
    context.strokeStyle = "#999";
    context.stroke();

    // Find the points that have happened but haven't faded yet
    const hi = bisect(points, t);
    const lo = bisect(points, t - fadeDays * dayMs);

    context.fillStyle = "rgb(200, 30, 30)";
    for (let j = lo; j < hi; j++) {
      const d = points[j];
      const age = (t - d.date) / (fadeDays * dayMs); // 0 = brand new, 1 = about to vanish
      context.globalAlpha = 0.7 * (1 - age);
      context.beginPath();
      context.arc(d.x, d.y, 1.5, 0, 2 * Math.PI);
      context.fill();
    }
    context.globalAlpha = 1;

    slider.value = t;
    label.textContent = format(new Date(t));
  }

  // Animation clock
  let current = start;
  let last = performance.now();
  let playing = true;

  d3.timer(() => {
    const now = performance.now();
    if (playing) {
      current += ((now - last) / 1000) * daysPerSecond * dayMs;
      if (current > end) current = start; // loop
      draw(current);
    }
    last = now;
  });

  playButton.addEventListener("click", () => {
    playing = !playing;
    playButton.textContent = playing ? "Pause" : "Play";
  });

  // Manual scrubbing
  slider.addEventListener("input", () => {
    current = +slider.value;
    draw(current);
  });
}

init();