const API_KEY = "AIzaSyDwTmzjj63MwT4q1zX9y36RGbBM7JVvQKU"; // Tu API Key
const SEARCH_QUERY = "gym motivation pain training music";
const MAX_RESULTS = 20;

const videoFeed = document.getElementById("video-feed");
let loadedVideos = new Set();
let players = {};
let isLoading = false;

function waitForYT() {
  return new Promise(resolve => {
    if (window.YT && window.YT.Player) resolve();
    else {
      const interval = setInterval(() => {
        if (window.YT && window.YT.Player) {
          clearInterval(interval);
          resolve();
        }
      }, 100);
    }
  });
}

async function getRandomVideoId() {
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&maxResults=${MAX_RESULTS}&q=${encodeURIComponent(SEARCH_QUERY)}&key=${API_KEY}`;
  const res = await fetch(url);
  const data = await res.json();

  if (!data.items || data.items.length === 0) return null;

  const newVideos = data.items.filter(item => !loadedVideos.has(item.id.videoId));
  if (newVideos.length === 0) {
    loadedVideos.clear();
    return getRandomVideoId();
  }

  const randomVideo = newVideos[Math.floor(Math.random() * newVideos.length)];
  loadedVideos.add(randomVideo.id.videoId);
  return randomVideo.id.videoId;
}

async function addNewVideo() {
  if (isLoading) return;
  isLoading = true;
  const videoId = await getRandomVideoId();
  if (!videoId) {
    isLoading = false;
    return;
  }

  const container = document.createElement("div");
  container.classList.add("video-container");
  container.id = "container_" + videoId;
  videoFeed.appendChild(container);

  await waitForYT();

  players[videoId] = new YT.Player(container, {
    videoId: videoId,
    playerVars: {
      autoplay: 0,
      controls: 1,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
    },
    events: {
      onReady: () => {},
      onStateChange: (event) => {
        if (event.data === YT.PlayerState.ENDED) {
          scrollToNextVideo(container);
        }
      },
    },
  });

  isLoading = false;
}

function scrollToNextVideo(currentContainer) {
  const containers = Array.from(document.querySelectorAll(".video-container"));
  const currentIndex = containers.indexOf(currentContainer);
  let nextIndex = currentIndex + 1;
  if (nextIndex >= containers.length) {
    nextIndex = 0;
  }
  containers[nextIndex].scrollIntoView({ behavior: "smooth" });
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const container = entry.target;
      const videoId = container.id.replace("container_", "");
      const player = players[videoId];
      if (!player) return;

      if (entry.isIntersecting && entry.intersectionRatio >= 0.8) {
        player.playVideo();
      } else {
        player.pauseVideo();
      }
    });
  },
  { threshold: [0.8] }
);

const mutationObserver = new MutationObserver(() => {
  document.querySelectorAll(".video-container").forEach((container) => {
    observer.observe(container);
  });
});

mutationObserver.observe(videoFeed, { childList: true });

async function init() {
  for (let i = 0; i < 3; i++) {
    await addNewVideo();
  }
}

videoFeed.addEventListener("scroll", async () => {
  if (videoFeed.scrollTop + videoFeed.clientHeight >= videoFeed.scrollHeight - 50) {
    await addNewVideo();
  }
});

init();
