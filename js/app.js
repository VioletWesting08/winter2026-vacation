"use strict";
const main = document.querySelector("main");
const nav = document.querySelector("nav");
const share = document.querySelector("#share");
const dialog = document.querySelector("dialog");
const input = dialog.querySelector("input");
const feedback = dialog.querySelector('[role="status"]');

share.onclick = () => {
  input.value = location.href;
  feedback.textContent = "";
  dialog.showModal();
  input.select();
};
document.querySelector("#close").onclick = () => dialog.close();
document.querySelector("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(input.value);
    feedback.textContent = "Link copied";
  } catch {
    input.select();
    feedback.textContent = "Copy the selected link to share it.";
  }
};

const icons = {
  location: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  calendar: "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2",
  sightseeing: "M2 9l10-6 10 6zM5 12v6m7-6v6m7-6v6M2 21h20",
  restaurant: "M4 3v6q3 4 6 0V3M7 3v18m12 0V3q-5 3-5 11h5",
  transportation: "M3 17V11l3-6h12l3 6v6zM3 11h18M6 14h1m10 0h1M6 17v3m12-3v3",
  flight: "M21 3q2 2-6 9l1 9-2 1-3-8-5 4v3l-4-4h3l4-5-7-3 1-2 9 1q7-7 9-5Z",
  train: "M5 3h14v14H5zM5 11h14M8 14h1m6 0h1M8 17l-3 4m11-4 3 4",
  accommodation: "M3 5v15m18 0v-8H3v5h18M6 9h3",
  "check-in": "M3 12l6 6L21 5",
  shopping: "M4 8h16l1 13H3zM9 10V6a3 3 0 0 1 6 0v4",
  "free-time": "M3 7h14v7q0 6-7 6t-7-6zM17 8q10 3 0 7M7 2v2m5-2v2",
  other: "M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z",
  external: "M6 18 18 6M7 6h11v11"
};

function icon(key, size = 17) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("d", Object.hasOwn(icons, key) ? icons[key] : icons.other);
  svg.append(path);
  return svg;
}

const clean = value => typeof value === "string" ? value.trim() : "";
const list = value => Array.isArray(value) ? value : [];
const validId = value => /^[a-z0-9_-]+$/.test(clean(value));
const label = text => text.charAt(0).toUpperCase() + text.slice(1).replaceAll("-", " ");
const time = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(clean(value)) ? value : "";

function add(parent, tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}

// Treat ISO dates as calendar labels, independent of the device timezone.
function date(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(clean(value))) return "";
  const d = new Date(value + "T00:00:00Z");
  if (isNaN(d) || !d.toISOString().startsWith(value)) return "";
  return d.toLocaleDateString("en-GB", {dateStyle:"medium", timeZone:"UTC"});
}

function showPhoto(photo) {
  const viewer = add(document.body, "dialog", "", "viewer");
  viewer.setAttribute("aria-label", photo.caption);
  const close = add(viewer, "button", "Close");
  close.onclick = () => viewer.close();
  viewer.onclose = () => viewer.remove();
  const image = add(viewer, "img");
  image.alt = photo.alt;
  image.onerror = () => viewer.close();
  image.src = photo.src;
  add(viewer, "strong", photo.caption);
  const credit = add(viewer, "div");
  for (const [text, url] of [[photo.author,photo.sourceUrl],[photo.license,photo.licenseUrl]]) {
    const link = add(credit, "a", text);
    link.href = url;
    link.target = "_blank";
    link.rel = "noreferrer";
  }
  if (clean(photo.changes)) add(viewer, "small", photo.changes);
  viewer.showModal();
}

function renderPhoto(card, photo) {
  if (!photo || !["alt","caption","author","license"].every(key => clean(photo[key]))) return;
  if (!/^assets\/images\/[a-z0-9_/-]+\.(webp|jpe?g|png)$/i.test(photo.src)) return;
  if (![photo.sourceUrl,photo.licenseUrl].every(url => /^https?:\/\//i.test(url))) return;
  const button = add(card, "button", "", "thumbnail");
  button.setAttribute("aria-label", "Enlarge photo — " + photo.caption);
  button.setAttribute("aria-haspopup", "dialog");
  button.onclick = () => showPhoto(photo);
  const image = add(button, "img");
  image.loading = "lazy";
  image.alt = photo.alt;
  image.onerror = () => button.remove();
  image.src = photo.src;
  if (photo.illustrative) add(button, "span", "Illustrative");
}

// Offsets in minutes apply to this trip's dates, independently of the viewer's clock.
function renderReferences(card, item, data) {
  const offsets = data.utcOffsets || {};
  function convert(value, from, to) {
    if (!time(value) || !Number.isFinite(offsets[from]) || !Number.isFinite(offsets[to])) return "";
    const [hours, minutes] = value.split(":").map(Number);
    const total = hours * 60 + minutes + offsets[to] - offsets[from];
    const clock = new Date(total * 60000).toISOString().slice(11,16);
    if (total < 0) return clock + " (previous day)";
    if (total >= 1440) return clock + " (next day)";
    return clock;
  }
  for (const zone of list(data.referenceZones)) {
    const start = convert(item.startTime, item.startZone, zone);
    if (!start) continue;
    const end = convert(item.endTime, item.endZone || item.startZone, zone);
    const row = add(card, "div", "", "reference");
    add(row, "strong", zone);
    add(row, "span", (item.approximate ? "Around " : "") + [start,end].filter(Boolean).join(" → "));
  }
}

function renderTimeline(timeline, activities, data) {
  const groups = new Map();
  for (const item of list(activities)) {
    if (!item) continue;
    const start = time(item.startTime);
    const end = time(item.endTime);
    if (!validId(item.parallelGroup) || !start || !end) {
      renderActivity(timeline, item, data);
      continue;
    }
    const key = [item.parallelGroup,start,end].join("/");
    if (!groups.has(key)) {
      const row = add(timeline, "li", "", "parallel");
      add(row, "h3", start + " – " + end + " · At the same time");
      groups.set(key, add(row, "div", "", "choices"));
    }
    renderActivity(groups.get(key), item, data, true);
  }
}

function renderActivity(parent, item, data, parallel = false) {
  if (!item) return;
  const row = document.createElement(parallel ? "div" : "li");
  const card = add(row, "article", "", "panel activity");
  const line = add(card, "div", "", "statusline");
  const start = time(item.startTime);
  const end = time(item.endTime);
  const departure = start && [start, clean(item.startZone)].filter(Boolean).join(" ");
  const arrival = end && [end, clean(item.endZone)].filter(Boolean).join(" ");
  const times = start ? (item.approximate ? "Around " : "") +
    [departure,arrival].filter(Boolean).join(item.endZone ? " → " : " – ") : end && "Until " + arrival;
  const category = clean(item.category);
  const status = clean(item.status);
  if (category && !parallel) {
    line.append(icon(category.split(" / ")[0]), label(category));
  }
  if (clean(item.participants)) add(line, "strong", item.participants);
  const timing = [parallel ? "" : times,clean(item.timeWindow)].filter(Boolean).join(" · ");
  if (timing) add(line, "span", timing);
  if (["confirmed","tentative","pending","fixed","optional","booked","planned","flexible"].includes(status)) {
    if (status === "fixed") card.classList.add("commitment");
    add(line, "span", label(status), "badge " + status);
  }
  if (!line.childNodes.length) line.remove();
  if (clean(item.title)) add(card, "h3", item.title);
  if (item.startZone) renderReferences(card, item, data);
  if (clean(item.credentials)) {
    const reminder = add(card, "aside", "", "credentials");
    add(reminder, "strong", "Bring ID");
    add(reminder, "p", item.credentials);
  }
  renderPhoto(card, item.image);
  for (const [field, prefix] of [
    ["description",""], ["locationName",""], ["address",""],
    ["transportation","Getting there — "], ["travelDuration","Travel time — "], ["notes","Note — "]
  ]) {
    if (clean(item[field])) add(card, "p", prefix + item[field]);
  }
  renderLinks(card, item);
  const alternatives = list(item.alternatives).filter(option => clean(option?.title));
  if (alternatives.length) {
    const grid = add(card, "div", "", "alternatives");
    for (const option of alternatives) {
      const section = add(grid, "section");
      add(section, "h4", option.title);
      if (clean(option.timeWindow)) add(section, "strong", option.timeWindow);
      const gallery = add(section, "div", "", "gallery");
      for (const photo of list(option.images)) renderPhoto(gallery, photo);
      for (const text of [option.description, option.address, option.hours]) {
        if (clean(text)) add(section, "p", text);
      }
      renderLinks(section, option);
    }
  }
  if (card.children.length) parent.append(row);
}

function renderLinks(card, item) {
  const links = add(card, "div", "", "links");
  for (const link of [
    {label:"Google Maps",url:item.googleMapsUrl}, ...list(item.navigationUrls),
    {label:"Private tickets", url:item.status === "booked" && /^https:\/\//i.test(clean(item.privateTicketUrl))
      ? item.privateTicketUrl : null},
    {label:"Menu",url:item.menuUrl},
    {label:item.menuUrl ? "Reservations" : "Reservation / tickets",url:item.reservationUrl},
    {label:"Website",url:item.websiteUrl}
  ]) {
    if (!clean(link?.label) || !/^https?:\/\//i.test(clean(link.url))) continue;
    let url;
    try { url = new URL(link.url); } catch { continue; }
    if (!["https:","http:"].includes(url.protocol) || url.username || url.password) continue;
    const a = add(links,"a",link.label);
    a.href = url.href;
    a.rel = "noreferrer";
    a.target = "_blank";
    a.append(icon("external",15));
  }
  const phone = clean(item.reservationPhone);
  if (/^\+[0-9 ]+$/.test(phone)) {
    add(links, "a", "Call " + phone).href = "tel:" + phone.replaceAll(" ", "");
  }
  if (!links.children.length) links.remove();
}

function renderHeading(place, data) {
  const hero = add(main,"div","","hero");
  const info = add(hero,"div");
  const index = places.indexOf(place);
  add(info,"div","Stop " + String(index+1).padStart(2,"0") + " of " +
    String(places.length).padStart(2,"0"),"kicker");
  add(info,"h1",place.name);
  const meta = add(info,"div","","meta");
  const range = [...new Set([date(data.startDate),date(data.endDate)])].filter(Boolean).join(" – ");
  for (const [key,value] of [["location",place.country],["clock",place.timezone],["calendar",range]]) {
    if (clean(value)) add(meta,"span",value).prepend(icon(key));
  }
  const stamp = add(hero,"img","","stamp");
  stamp.alt = "";
  stamp.onerror = () => stamp.remove();
  stamp.src = "assets/images/" + place.id + ".svg";
}

function route(place, day) {
  return "#" + place.id + (day ? "/" + day.id : "");
}

function renderSchedule(place, data, dayId) {
  add(main,"h2","Daily itinerary").prepend(icon("calendar",22));
  const days = list(data.days).filter(day => validId(day?.id));
  const active = days.find(day => day.id === dayId) || days[0];
  if (!active) {
    const box = add(main,"section","","panel empty");
    const map = add(box,"img");
    map.src = "assets/images/map.svg";
    map.alt = "";
    add(box,"h3","Planning in progress");
    add(box,"p","The daily schedule for " + place.name + " will appear here.");
  } else {
    const picker = add(main,"div","","daylist");
    picker.setAttribute("role","navigation");
    picker.setAttribute("aria-label","Itinerary days");
    for (const [i,day] of days.entries()) {
      const a = add(picker,"a",clean(day.label) || "Day " + (i+1));
      a.href = route(place,day);
      if (day === active) {
        a.setAttribute("aria-current","page");
        picker.scrollLeft = a.offsetLeft - picker.offsetLeft - picker.clientWidth/2;
      }
    }
    const heading = [date(active.date),clean(active.title)].filter(Boolean).join(" · ");
    if (heading) add(main,"h2",heading);
    if (clean(data.timeNote)) add(main,"p",data.timeNote,"time-note");
    const timeline = add(main,"ol");
    renderTimeline(timeline, active.activities, data);
    if (!timeline.children.length) add(main,"p","No activities planned yet.","panel");
  }
  const previews = list(data.previews).filter(photo => clean(photo?.caption));
  if (previews.length) {
    add(main,"h2","Destination previews");
    add(main,"p","These places are shown for inspiration. Visits are still undecided.","time-note");
    const grid = add(main,"div","","previews");
    for (const photo of previews) {
      const figure = add(grid,"figure");
      renderPhoto(figure,photo);
      add(figure,"figcaption",photo.caption);
    }
  }
  const notes = list(data.notes).map(clean).filter(Boolean);
  if (notes.length) {
    add(main,"h2","Destination notes");
    const box = add(main,"section","","panel");
    for (const note of notes) add(box,"p",note);
  }
}

async function load(id) {
  const response = await fetch("data/" + id + ".json");
  if (!response.ok) throw Error("Unavailable data");
  const data = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("Invalid data");
  return data;
}

let places = [];
let revision = 0;
async function render() {
  const current = ++revision;
  dialog.close();
  document.querySelector(".viewer")?.close();
  try {
    if (!places.length) {
      const trip = await load("trip");
      if (current !== revision) return;
      places = list(trip.destinations).filter(p => validId(p?.id) && clean(p.name));
      if (!places.length) throw Error("Missing destinations");
      for (const p of places) {
        const a = add(nav,"a",p.name);
        a.href = route(p);
        if (validId(p.flag)) {
          const flag = new Image();
          flag.alt = "";
          flag.onerror = () => flag.remove();
          flag.src = "assets/icons/" + p.flag + ".svg";
          a.prepend(flag);
        }
      }
    }
    const [id,dayId] = location.hash.slice(1).split("/");
    const place = places.find(p => p.id === id) || places[0];
    const data = await load(place.id);
    if (current !== revision) return;
    document.title = place.name + " · Tripbook";
    if (!location.hash || id !== place.id || (dayId && !list(data.days).some(d => d?.id === dayId))) {
      history.replaceState(null,"",route(place));
    }
    for (const a of nav.children) {
      if (a.hash === route(place)) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
    }
    const dayFocused = document.activeElement.closest(".daylist");
    main.replaceChildren();
    renderHeading(place,data);
    renderSchedule(place,data,dayId);
    if (dayFocused) main.querySelector(".daylist [aria-current]")?.focus({preventScroll:true});
    share.hidden = false;
  } catch {
    if (current !== revision) return;
    share.hidden = true;
    for (const a of nav.children) a.removeAttribute("aria-current");
    main.replaceChildren();
    add(main,"h2","Itinerary unavailable");
    add(main,"button","Try again").onclick = render;
  }
}

window.addEventListener("hashchange", render);
render();
