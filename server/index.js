const express = require("express");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,DELETE,OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type,X-User-Id"
  );
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

const places = [
  {
    id: "fuji",
    title: "Mount Fuji",
    location: "Tokyo, Japan",
    rating: 4.8,
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "andes",
    title: "Andes",
    location: "Mendoza, Argentina",
    rating: 4.6,
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "alps",
    title: "Alps",
    location: "Zermatt, Switzerland",
    rating: 4.9,
    image:
      "https://images.unsplash.com/photo-1500043202995-1c4e1a1c7259?auto=format&fit=crop&w=800&q=80",
  },
];

const favoriteByUser = new Map();
const recentByUser = new Map();

function getUserId(req) {
  return req.header("X-User-Id") || "guest";
}

function ensureState(userId) {
  if (!favoriteByUser.has(userId)) {
    favoriteByUser.set(userId, new Set());
  }
  if (!recentByUser.has(userId)) {
    recentByUser.set(userId, []);
  }
}

function findPlace(placeId) {
  return places.find((p) => p.id === placeId);
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/places", (_req, res) => {
  res.json(places);
});

app.get("/favorites", (req, res) => {
  const userId = getUserId(req);
  ensureState(userId);
  const ids = favoriteByUser.get(userId);
  const data = places.filter((p) => ids.has(p.id));
  res.json(data);
});

app.post("/favorites/:placeId", (req, res) => {
  const userId = getUserId(req);
  ensureState(userId);
  const place = findPlace(req.params.placeId);
  if (!place) {
    return res.status(404).json({ error: "Place not found" });
  }
  favoriteByUser.get(userId).add(place.id);
  res.json({ ok: true });
});

app.delete("/favorites/:placeId", (req, res) => {
  const userId = getUserId(req);
  ensureState(userId);
  favoriteByUser.get(userId).delete(req.params.placeId);
  res.json({ ok: true });
});

app.get("/recents", (req, res) => {
  const userId = getUserId(req);
  ensureState(userId);
  const ids = recentByUser.get(userId);
  const data = ids
    .map((id) => findPlace(id))
    .filter(Boolean);
  res.json(data);
});

app.post("/recents/:placeId", (req, res) => {
  const userId = getUserId(req);
  ensureState(userId);
  const place = findPlace(req.params.placeId);
  if (!place) {
    return res.status(404).json({ error: "Place not found" });
  }
  const list = recentByUser.get(userId);
  const without = list.filter((id) => id !== place.id);
  without.unshift(place.id);
  recentByUser.set(userId, without.slice(0, 20));
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
