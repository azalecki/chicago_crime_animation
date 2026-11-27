const canvas = document.getElementById("map");
const context = canvas.getContext("2d");
const width = canvas.width;
const height = canvas.height;

async function init() {
  const chicago = await d3.json("community_areas_chi.geojson");

  const projection = d3.geoMercator().fitSize([width, height], chicago);
  const path = d3.geoPath(projection, context);

  context.beginPath();
  path(chicago);
  context.strokeStyle = "#999";
  context.stroke();
}

init();