/* ======================
   SUPABASE SETUP (v1)
====================== */
const SUPABASE_URL = "https://dvuanstjyrykpkqxrwod.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2dWFuc3RqeXJ5a3BrcXhyd29kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU1NjM2NDEsImV4cCI6MjA4MTEzOTY0MX0.fkC0mqZ_a5592tvCz2fNRhwIiZZvVFaqBJiv6PCneGg";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ======================
   DOM
====================== */
const list = document.getElementById("saved-list");
const loading = document.getElementById("loading");

/* ======================
   LOAD SAVED MOVIES
====================== */
async function loadSavedMovies() {
  loading.style.display = "block";
  list.innerHTML = "";

  const { data, error } = await db
    .from("user_movies")
    .select("*")
    .eq("liked", true)
    .order("created_at", { ascending: false });

  loading.style.display = "none";

  if (error) {
    console.error(error);
    list.innerHTML = "<p>Error loading saved movies.</p>";
    return;
  }

  if (!data || data.length === 0) {
    list.innerHTML = "<p>No saved movies yet.</p>";
    return;
  }

  data.forEach(movie => {
    const card = document.createElement("div");
    card.className = "movie-card";

    card.innerHTML = `
      <img src="${movie.poster_url}" alt="${movie.title}">
      <h3>${movie.title}</h3>
      <p>⭐ ${movie.rating?.toFixed(1) ?? "N/A"} / 10</p>
      <button class="unsave-btn">Remove from Saved</button>
    `;

    card.querySelector(".unsave-btn").addEventListener("click", async () => {
      await db
        .from("user_movies")
        .update({ liked: false })
        .eq("id", movie.id);

      card.remove();

      if (list.children.length === 0) {
        list.innerHTML = "<p>No saved movies yet.</p>";
      }
    });

    list.appendChild(card);
  });
}

/* ======================
   INIT
====================== */
loadSavedMovies();
