document.addEventListener("DOMContentLoaded", () => {

  /* NAVIGATION BUTTONS */
  const recsButton = document.getElementById("go-to-recs");
  const aboutButton = document.getElementById("go-to-about");

  if (recsButton) {
    recsButton.addEventListener("click", () => {
      window.location.href = "movie_recs.html";
    });
  }

  if (aboutButton) {
    aboutButton.addEventListener("click", () => {
      window.location.href = "about.html";
    });
  }

  /* MOVIE MOOD TEASER */
  const moods = [
    "Feeling like an Action-packed night?",
    "In the mood for a cozy Romance?",
    "Comedy night with friends?",
    "Ready for a thrilling Mystery?",
    "How about a lighthearted Animation?"
  ];

  const randomMood = moods[Math.floor(Math.random() * moods.length)];
  const moodElement = document.getElementById("movie-mood");

  if (moodElement) {
    moodElement.textContent = randomMood;
  }

  /* TRENDING MOVIE FETCH (TMDb) */
  const TMDB_API_KEY = "f1c150e94917dbca8eba932568530f13";

  fetch(`https://api.themoviedb.org/3/trending/movie/day?api_key=${TMDB_API_KEY}`)
    .then(response => response.json())
    .then(data => {
      if (!data.results || data.results.length === 0) {
        throw new Error("No trending movies found");
      }

      const movie = data.results[0];

      const trendingText = document.getElementById("trending-movie");
      const trendingPoster = document.getElementById("trending-poster");

      if (trendingText) {
        trendingText.textContent =
          `${movie.title}: ${movie.overview.slice(0, 140)}...`;
      }

      if (trendingPoster && movie.poster_path) {
        trendingPoster.src =
          `https://image.tmdb.org/t/p/w500${movie.poster_path}`;
      }
    })
    .catch(error => {
      console.error("TMDb fetch error:", error);

      const trendingText = document.getElementById("trending-movie");
      if (trendingText) {
        trendingText.textContent = "Unable to load trending movie.";
      }
    });

});
