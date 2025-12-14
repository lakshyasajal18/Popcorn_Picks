import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.43.4/+esm";

/* ======================
   API KEYS
====================== */
const WATCHMODE_API_KEY = "WdMJvuOMdWYItPR2NJIqqJBWMlxguS1Q3GsVwQzk";

const SUPABASE_URL = "https://dvuanstjyrykpkqxrwod.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2dWFuc3RqeXJ5a3BrcXhyd29kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU1NjM2NDEsImV4cCI6MjA4MTEzOTY0MX0.fkC0mqZ_a5592tvCz2fNRhwIiZZvVFaqBJiv6PCneGg";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ======================
   DOM ELEMENTS
====================== */
const list = document.getElementById("recent-list");
const loading = document.getElementById("loading");
const detailsBox = document.getElementById("movie-details");

const FALLBACK_POSTER =
  "https://via.placeholder.com/300x450?text=🍿+No+Poster";

/* ======================
   LOAD RECENTLY VIEWED
====================== */
async function loadRecentlyViewed() {
  const { data, error } = await supabase
    .from("user_movies")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(12);

  loading.style.display = "none";

  if (error) {
    console.error(error);
    list.innerHTML = "<p>Unable to load recently viewed movies.</p>";
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = "<p>No movies viewed yet.</p>";
    return;
  }

  data.forEach(movie => {
    const card = document.createElement("div");
    card.className = "movie-card";

    card.innerHTML = `
      <img src="${movie.poster_url || FALLBACK_POSTER}" alt="${movie.title}">
      <h3>${movie.title}</h3>
      <p>⭐ ${movie.rating ? movie.rating.toFixed(1) : "N/A"}</p>
    `;

    card.addEventListener("click", () => {
      document.querySelectorAll(".movie-card").forEach(c =>
        c.classList.remove("selected")
      );
      card.classList.add("selected");
      loadWatchmodeDetails(movie.watchmode_id);
    });

    list.appendChild(card);
  });
}

/* ======================
   WATCHMODE DETAILS
====================== */
async function loadWatchmodeDetails(id) {
  detailsBox.innerHTML = "<p>🍿 Loading movie details...</p>";

  try {
    const d = await fetch(
      `https://api.watchmode.com/v1/title/${id}/details/?apiKey=${WATCHMODE_API_KEY}&append_to_response=sources`
    ).then(r => r.json());

    const trailerId =
      d.trailer && d.trailer.includes("v=")
        ? d.trailer.split("v=")[1]
        : null;

    let streamingText = "Not available";

    if (d.sources && d.sources.length > 0) {
      const uniqueSources = [
        ...new Set(
          d.sources
            .filter(s => ["sub", "free", "rent", "buy"].includes(s.type))
            .map(s => s.name)
        )
      ];
      if (uniqueSources.length > 0) {
        streamingText = uniqueSources.slice(0, 8).join(", ");
      }
    }

    detailsBox.innerHTML = `
      <h2>${d.title}</h2>
      ${
        trailerId
          ? `<iframe src="https://www.youtube.com/embed/${trailerId}" allowfullscreen></iframe>`
          : "<p>No trailer available.</p>"
      }
      <p>${d.plot_overview || "No description available."}</p>
      <p class="streaming">Streaming / Rent / Buy on: ${streamingText}</p>
    `;

    detailsBox.scrollIntoView({ behavior: "smooth" });

  } catch (err) {
    console.error(err);
    detailsBox.innerHTML = "<p>Unable to load movie details.</p>";
  }
}

loadRecentlyViewed();
