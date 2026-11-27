const canvas = document.getElementById("map");
const context = canvas.getContext("2d");
const width = canvas.width;
const height = canvas.height;

async function init() {
  const [chicago, crimes] = await Promise.all([
    d3.json("community_areas_chi.geojson"),
    d3.csv("chi_crime_narc.csv") // change to your crimes file path
  ]);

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


  // Group by month
  const byMonth = d3.group(points, d => +d3.timeMonth(d.date));
  const months = Array.from(byMonth.keys()).sort(d3.ascending);

  const slider = document.getElementById("slider");
  const label = document.getElementById("label");
  const playButton = document.getElementById("play");
  slider.max = months.length - 1;

  const format = d3.timeFormat("%B %Y");

  function draw(i) {
    context.clearRect(0, 0, width, height);

    // Base map
    context.beginPath();
    path(chicago);
    context.fillStyle = "#f5f5f5";
    context.fill();
    context.strokeStyle = "#999";
    context.stroke();

    // Current month at full strength, previous two months fading out
    for (let k = 2; k >= 0; k--) {
      const idx = i - k;
      if (idx < 0) continue;
      const alpha = 0.5 * (1 - k / 3);
      context.fillStyle = `rgba(200, 30, 30, ${alpha})`;
      for (const d of byMonth.get(months[idx])) {
        context.beginPath();
        context.arc(d.x, d.y, 1.5, 0, 2 * Math.PI);
        context.fill();
      }
    }

    slider.value = i;
    label.textContent = format(new Date(months[i]));
  }

  // Animation
  let i = 0;
  let timer = d3.interval(() => {
    i = (i + 1) % months.length;
    draw(i);
  }, 200); // milliseconds per month

  playButton.addEventListener("click", () => {
    if (timer) {
      timer.stop();
      timer = null;
      playButton.textContent = "Play";
    } else {
      timer = d3.interval(() => {
        i = (i + 1) % months.length;
        draw(i);
      }, 200);
      playButton.textContent = "Pause";
    }
  });

  // Manual scrubbing
  slider.addEventListener("input", () => {
    i = +slider.value;
    draw(i);
  });

  draw(0);
}

init();