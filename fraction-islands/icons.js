// Small, crisp sprites for the game controls. Paths share a 20-pixel grid.
const art = {
  star: '<path fill="#ffac24" d="M8 1h4v3h2v3h5v4h-2v2h-2v6h-3v-2H8v2H5v-6H3v-2H1V7h5V4h2z"/><path fill="#ffe668" d="M9 2h2v3h2v3h5v2h-2v2h-3v3l-3-2-3 2v-3H4v-2H2V8h5V5h2z"/><path fill="white" d="M8 6h2v2H8zM6 8h2v2H6z"/>',
  share: '<path d="M12 2h6v6h-6V7l-5 3 5 3v-1h6v6h-6v-3l-6-3H2V8h4l6-3z"/>',
  sound:
    '<path d="M1 7h4V5h2V3h3v14H7v-2H5v-2H1zm11 0h2v6h-2zm2-4h2v2h-2zm2 2h2v10h-2zm-2 10h2v2h-2z"/>',
  mute: '<path d="M1 7h4V5h2V3h3v14H7v-2H5v-2H1zm11 0h2v2h-2zm4 0h2v2h-2zm-2 2h2v2h-2zm-2 2h2v2h-2zm4 0h2v2h-2z"/>',
  next: '<path d="M11 2h4v3h-3v3H9v4h3v3h3v3h-4v-2H8v-3H5V7h3V4h3z"/>',
  play: '<path d="M5 2h3v2h3v2h3v2h3v4h-3v2h-3v2H8v2H5z"/>',
  close:
    '<path d="M3 3h3v2h2v2h4V5h2V3h3v3h-2v2h-2v4h2v2h2v3h-3v-2h-2v-2H8v2H6v2H3v-3h2v-2h2V8H5V6H3z"/>',
  map: '<path fill="#ffe098" d="M1 5l6-3 6 3 6-3v13l-6 3-6-3-6 3z"/><path fill="#ed9b46" d="M7 2l6 3v13l-6-3z"/><path fill="#33a789" d="M2 6l5-3v6H4v3H2zm11 4 5-4v8l-5 3z"/><path fill="#ca4134" d="M8 5h5v4h-2v3H9V9H8z"/>',
  bulb: '<path fill="#b76a18" d="M6 1h8v2h2v2h2v6h-2v2h-2v3H6v-3H4v-2H2V5h2V3h2z"/><path fill="#ffe057" d="M7 3h6v2h2v6h-3v3H8v-3H5V5h2z"/><path d="M7 17h6v2H7z"/><path fill="white" d="M7 5h3v2H7z"/>',
  check: '<path d="M1 10h3V8h2v2h2v2h2V9h2V7h2V5h2V3h3v5h-2v2h-2v2h-2v2h-2v2H7v-2H5v-2H3v-2z"/>',
  spark: '<path d="M9 1h2v5h3v3h5v2h-5v3h-3v5H9v-5H6v-3H1V9h5V6h3z"/>',
};
export function icon(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.classList.add("icon", id);
  svg.innerHTML = art[id === "back" ? "next" : id];
  return svg;
}
