import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = id => JSON.parse(readFileSync(new URL("../data/" + id + ".json",import.meta.url)));
const checkId = (id, seen) => {
  assert.equal(typeof id,"string");
  assert.match(id,/^[a-z0-9_-]+$/);
  assert(!seen.has(id), "Duplicate id: " + id);
  seen.add(id);
};
function checkDate(value) {
  if (value == null) return;
  assert.match(value,/^\d{4}-\d\d-\d\d$/);
  assert.equal(new Date(value).toISOString().slice(0,10),value);
}
function checkUrl(value) {
  const url = new URL(value);
  assert(["http:","https:"].includes(url.protocol) && !url.username && !url.password);
}

function checkPhoto(photo) {
  assert.match(photo.src,/^assets\/images\/[a-z0-9_/-]+\.(webp|jpe?g|png)$/i);
  assert(readFileSync(new URL("../" + photo.src,import.meta.url)).length);
  for (const field of ["alt","caption","author","license"]) assert(photo[field].trim());
  checkUrl(photo.sourceUrl);
  checkUrl(photo.licenseUrl);
}

const {destinations} = load("trip");
assert(destinations.length);
const ids = new Set();
for (const place of destinations) {
  checkId(place.id,ids);
  assert(place.name.trim());
  if (place.timezone) new Intl.DateTimeFormat("en",{timeZone:place.timezone});
  const data = load(place.id);
  (data.previews ?? []).forEach(checkPhoto);
  for (const zone of data.referenceZones ?? []) assert(Number.isFinite(data.utcOffsets[zone]));
  checkDate(data.startDate);
  checkDate(data.endDate);
  if (data.startDate && data.endDate) assert(data.startDate <= data.endDate);
  assert(Array.isArray(data.notes) && data.notes.every(n => typeof n === "string"));
  assert(Array.isArray(data.days));
  const days = new Set(), activities = new Set();
  let previous = data.startDate;
  for (const day of data.days) {
    checkId(day.id,days);
    checkDate(day.date);
    if (day.date) {
      if (previous) assert(previous <= day.date);
      if (data.endDate) assert(day.date <= data.endDate);
      previous = day.date;
    }
    assert(Array.isArray(day.activities));
    const slots = new Map();
    let start = "";
    for (const item of day.activities) {
      if (item.id != null) checkId(item.id,activities);
      if (item.status) assert(["pending","confirmed","tentative","planned","fixed","optional","booked","flexible"].includes(item.status));
      if (item.credentials) assert(item.credentials.trim());
      if (item.privateTicketUrl) {
        assert.equal(item.status, "booked");
        checkUrl(item.privateTicketUrl);
        assert.equal(new URL(item.privateTicketUrl).protocol, "https:");
      }
      if (item.parallelGroup) {
        assert.match(item.parallelGroup,/^[a-z0-9_-]+$/);
        assert(item.participants.trim() && item.startTime && item.endTime);
        const span = item.startTime + "/" + item.endTime;
        const slot = slots.get(item.parallelGroup) ?? {span,count:0};
        assert.equal(slot.span,span);
        slot.count++;
        slots.set(item.parallelGroup,slot);
      }
      const photos = item.image ? [item.image] : [];
      if (item.alternatives) {
        assert(Array.isArray(item.alternatives));
        for (const option of item.alternatives) {
          assert(option.title.trim());
          for (const key of ["googleMapsUrl","websiteUrl","menuUrl","reservationUrl"]) {
            if (option[key]) checkUrl(option[key]);
          }
          if (option.reservationPhone) assert.match(option.reservationPhone,/^\+[0-9 ]+$/);
          if (option.images) {
            assert(Array.isArray(option.images));
            photos.push(...option.images);
          }
        }
      }
      photos.forEach(checkPhoto);
      if (item.startZone || item.endZone) {
        assert(item.startTime && Number.isFinite(data.utcOffsets[item.startZone]));
        if (item.endTime) assert(Number.isFinite(data.utcOffsets[item.endZone || item.startZone]));
      }
      for (const t of [item.startTime,item.endTime]) {
        if (t) assert.match(t,/^([01]\d|2[0-3]):[0-5]\d$/);
      }
      if (item.startTime) {
        assert(item.startTime >= start);
        start = item.startTime;
      }
      for (const key of ["websiteUrl","googleMapsUrl","reservationUrl"]) {
        if (item[key]) checkUrl(item[key]);
      }
      for (const link of item.navigationUrls ?? []) {
        assert(link.label.trim());
        checkUrl(link.url);
      }
    }
    for (const slot of slots.values()) assert(slot.count >= 2, "Incomplete parallel group");
  }
  console.log(place.name, days.size, "days,", activities.size, "activity IDs");
}
