import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.43.4/+esm";

/* ======================
   API KEYS
====================== */
const TMDB_API_KEY = "f1c150e94917dbca8eba932568530f13";
const WATCHMODE_API_KEY = "WdMJvuOMdWYItPR2NJIqqJBWMlxguS1Q3GsVwQzk";

const SUPABASE_URL = "https://dvuanstjyrykpkqxrwod.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2dWFuc3RqeXJ5a3BrcXhyd29kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU1NjM2NDEsImV4cCI6MjA4MTEzOTY0MX0.fkC0mqZ_a5592tvCz2fNRhwIiZZvVFaqBJiv6PCneGg";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ======================
   DOM ELEMENTS
====================== */
const genreSelect = document.getElementById("genre-select");
const languageSelect = document.getElementById("language-select");
const getRecsButton = document.getElementById("get-recs");
const resultsBox = document.getElementById("results");
const detailsBox = document.getElementById("movie-details");
const loading = document.getElementById("loading");

/* ======================
   CONSTANTS
====================== */
const FALLBACK_POSTER =
  "https://via.placeholder.com/300x450?text=🍿+No+Poster";

/* ======================
   LOAD GENRES
====================== */
fetch(`https://api.themoviedb.org/3/genre/movie/list?api_key=${TMDB_API_KEY}`)
  .then(res => res.json())
  .then(data => {
    data.genres.forEach(g => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.name;
      genreSelect.appendChild(opt);
    });
  });

/* ======================
   LOAD & SORT LANGUAGES
====================== */
fetch(`https://api.themoviedb.org/3/configuration/languages?api_key=${TMDB_API_KEY}`)
  .then(res => res.json())
  .then(data => {
    const valid = data
      .filter(l => l.iso_639_1 && l.english_name)
      .sort((a, b) => a.english_name.localeCompare(b.english_name));

    valid.forEach(l => {
      const opt = document.createElement("option");
      opt.value = l.iso_639_1;
      opt.textContent = l.english_name;
      languageSelect.appendChild(opt);
    });

    const english = [...languageSelect.options].find(o => o.value === "en");
    if (english) languageSelect.insertBefore(english, languageSelect.children[1]);
  });

/* ======================
   FETCH MOVIES
====================== */
getRecsButton.addEventListener("click", async () => {
  resultsBox.innerHTML = "";
  detailsBox.innerHTML = "";
  loading.classList.remove("hidden");

  const genre = genreSelect.value;
  const language = languageSelect.value;

  if (!genre || !language) {
    loading.classList.add("hidden");
    resultsBox.innerHTML = "<p>Please select both genre and language.</p>";
    return;
  }

  const tmdbRes = await fetch(
    `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}&with_genres=${genre}&with_original_language=${language}`
  ).then(r => r.json());

  const candidates = tmdbRes.results
    .filter(m => m.vote_average > 0)
    .sort((a, b) => b.vote_average - a.vote_average)
    .slice(0, 12);

  const validMovies = [];

  for (const movie of candidates) {
    if (validMovies.length === 6) break;

    const search = await fetch(
      `https://api.watchmode.com/v1/search/?apiKey=${WATCHMODE_API_KEY}&search_field=name&search_value=${encodeURIComponent(movie.title)}&types=movie`
    ).then(r => r.json());

    if (!search.title_results || search.title_results.length === 0) continue;

    const watchmodeId = search.title_results[0].id;

    const details = await fetch(
      `https://api.watchmode.com/v1/title/${watchmodeId}/details/?apiKey=${WATCHMODE_API_KEY}&append_to_response=sources`
    ).then(r => r.json());

    if (details.sources?.some(s => ["sub", "free", "rent", "buy"].includes(s.type))) {
      validMovies.push({ ...movie, watchmodeId });
    }
  }

  loading.classList.add("hidden");

  if (validMovies.length === 0) {
    resultsBox.innerHTML = "<p>No available movies found.</p>";
    return;
  }

  for (const movie of validMovies) {
    const card = document.createElement("div");
    card.className = "movie-card";

    const poster = movie.poster_path
      ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
      : FALLBACK_POSTER;

    card.innerHTML = `
      <img src="${poster}">
      <h3>${movie.title}</h3>
      <p>⭐ ${movie.vote_average.toFixed(1)}</p>
      <button class="save-btn">Save </button>
    `;

    const saveBtn = card.querySelector(".save-btn");

    const { data: existing } = await supabase
      .from("user_movies")
      .select("id, liked")
      .eq("watchmode_id", movie.watchmodeId)
      .limit(1);

    if (existing?.[0]?.liked) {
      saveBtn.classList.add("saved");
      saveBtn.textContent = "Saved ";
    }

    saveBtn.addEventListener("click", async (e) => {
      e.stopPropagation();

      if (!existing || existing.length === 0) {
        await supabase.from("user_movies").insert([{
          title: movie.title,
          rating: movie.vote_average,
          language: movie.original_language,
          watchmode_id: movie.watchmodeId,
          poster_url: poster,
          liked: true
        }]);
        saveBtn.classList.add("saved");
        saveBtn.textContent = "Saved ";
      } else {
        const newVal = !existing[0].liked;
        await supabase.from("user_movies")
          .update({ liked: newVal })
          .eq("id", existing[0].id);

        saveBtn.classList.toggle("saved", newVal);
        saveBtn.textContent = newVal ? "Saved " : "Save ";
      }
    });

    card.addEventListener("click", async () => {
      document.querySelectorAll(".movie-card").forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");

      await supabase.from("user_movies").insert([{
        title: movie.title,
        rating: movie.vote_average,
        language: movie.original_language,
        watchmode_id: movie.watchmodeId,
        poster_url: poster,
        liked: false
      }]);

      loadWatchmodeDetails(movie.watchmodeId);
    });

    resultsBox.appendChild(card);
  }
});

/* ======================
   WATCHMODE DETAILS
====================== */
async function loadWatchmodeDetails(id) {
  detailsBox.innerHTML = "<p>🍿 Loading details...</p>";

  const d = await fetch(
    `https://api.watchmode.com/v1/title/${id}/details/?apiKey=${WATCHMODE_API_KEY}&append_to_response=sources`
  ).then(r => r.json());

  const trailerId =
    d.trailer && d.trailer.includes("v=") ? d.trailer.split("v=")[1] : null;

  const sources = d.sources
    ? [...new Set(d.sources.filter(s => ["sub","free","rent","buy"].includes(s.type)).map(s => s.name))]
    : [];

  detailsBox.innerHTML = `
    <h2>${d.title}</h2>
    ${trailerId ? `<iframe src="https://www.youtube.com/embed/${trailerId}" allowfullscreen></iframe>` : ""}
    <p>${d.plot_overview || "No description available."}</p>
    <p><strong>Available on:</strong> ${sources.length ? sources.join(", ") : "Not available"}</p>
  `;

  detailsBox.scrollIntoView({ behavior: "smooth" });
}
