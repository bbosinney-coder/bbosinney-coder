import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ASSETS_DIR = path.join(ROOT, "assets");

const USER = process.env.GH_USER || "bbosinney-coder";
const SKILL_ICON_MAP = {
  typescript: { id: "ts", label: "TypeScript", bg: "#007ACC", fg: "#ffffff", short: "TS" },
  javascript: { id: "js", label: "JavaScript", bg: "#F0DB4F", fg: "#323330", short: "JS" },
  html: { id: "html", label: "HTML5", bg: "#E44D26", fg: "#ffffff", short: "HTML" },
  css: { id: "css", label: "CSS3", bg: "#264DE4", fg: "#ffffff", short: "CSS" },
  python: { id: "py", label: "Python", bg: "#3776AB", fg: "#FFD43B", short: "PY" },
  java: { id: "java", label: "Java", bg: "#242938", fg: "#f89820", short: "JAVA" },
  "c#": { id: "cs", label: "C#", bg: "#68217A", fg: "#ffffff", short: "C#" },
  "c++": { id: "cpp", label: "C++", bg: "#00599C", fg: "#ffffff", short: "C++" },
  c: { id: "c", label: "C", bg: "#283593", fg: "#ffffff", short: "C" },
  go: { id: "go", label: "Go", bg: "#00ADD8", fg: "#ffffff", short: "GO" },
  rust: { id: "rust", label: "Rust", bg: "#242938", fg: "#DEA584", short: "RS" },
  php: { id: "php", label: "PHP", bg: "#777BB4", fg: "#ffffff", short: "PHP" },
  ruby: { id: "ruby", label: "Ruby", bg: "#CC342D", fg: "#ffffff", short: "RB" },
  swift: { id: "swift", label: "Swift", bg: "#F05138", fg: "#ffffff", short: "SW" },
  kotlin: { id: "kotlin", label: "Kotlin", bg: "#7F52FF", fg: "#ffffff", short: "KT" },
  dart: { id: "dart", label: "Dart", bg: "#0175C2", fg: "#ffffff", short: "DT" },
  vue: { id: "vue", label: "Vue", bg: "#242938", fg: "#41B883", short: "VUE" },
  svelte: { id: "svelte", label: "Svelte", bg: "#FF3E00", fg: "#ffffff", short: "SV" },
  scss: { id: "sass", label: "Sass", bg: "#CD6799", fg: "#ffffff", short: "SASS" },
  dockerfile: { id: "docker", label: "Docker", bg: "#2496ED", fg: "#ffffff", short: "DKR" },
  shell: { id: "bash", label: "Bash", bg: "#242938", fg: "#4EAA25", short: "SH" },
  powershell: { id: "powershell", label: "PowerShell", bg: "#012456", fg: "#ffffff", short: "PS" },
  luau: { id: "lua", label: "Luau / Lua", bg: "#000080", fg: "#ffffff", short: "LUA" },
  lua: { id: "lua", label: "Lua", bg: "#000080", fg: "#ffffff", short: "LUA" },
  react: { id: "react", label: "React", bg: "#242938", fg: "#61DAFB", short: "JSX" },
  nodejs: { id: "nodejs", label: "Node.js", bg: "#242938", fg: "#8CC84B", short: "NODE" },
  git: { id: "git", label: "Git", bg: "#F05032", fg: "#ffffff", short: "GIT" },
  github: { id: "github", label: "GitHub", bg: "#242938", fg: "#ffffff", short: "GH" },
};
const LINKEDIN_URL =
  process.env.LINKEDIN_URL || "https://www.linkedin.com/in/bradley-sean-bosinney-08044b430";
const LINKEDIN_HANDLE = process.env.LINKEDIN_NAME || "Bradley Sean Bosinney";
const DISPLAY_NAME_FALLBACK = "Bradley_Bos";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";

function getHeaders(extra = {}) {
  const headers = {
    "User-Agent": `${USER}-profile-sync`,
    Accept: "application/vnd.github+json",
    ...extra,
  };
  if (TOKEN) {
    headers.Authorization = `Bearer ${TOKEN}`;
  }
  return headers;
}

async function fetchJson(url, extraHeaders = {}) {
  const res = await fetch(url, { headers: getHeaders(extraHeaders) });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": `${USER}-profile-sync`,
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.text();
}

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function truncate(str = "", max = 44) {
  const clean = String(str).replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + "…";
}

function wrapTwoLines(str = "", lineMax = 42) {
  const clean = String(str).replace(/\s+/g, " ").trim();
  if (!clean) return ["Active development repository.", ""];
  if (clean.length <= lineMax) return [clean, ""];
  const words = clean.split(" ");
  let line1 = "";
  let idx = 0;
  while (idx < words.length) {
    const candidate = line1 ? `${line1} ${words[idx]}` : words[idx];
    if (candidate.length > lineMax && line1) break;
    line1 = candidate;
    idx++;
    if (line1.length >= lineMax) break;
  }
  const rest = words.slice(idx).join(" ");
  return [truncate(line1, lineMax), rest ? truncate(rest, lineMax) : ""];
}

function formatRelativeTime(isoDate) {
  if (!isoDate) return "recently";
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 5) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

async function fetchAvatarDataUri(username) {
  try {
    const res = await fetch(`https://github.com/${username}.png?size=240`, {
      headers: { "User-Agent": `${USER}-profile-sync` },
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "image/png").split(";")[0];
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

async function fetchContributionCalendar(username) {
  const html = await fetchText(`https://github.com/users/${username}/contributions`);

  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const reportedTotal = totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : 0;

  // Map tooltip counts by cell id
  const tooltipCounts = new Map();
  const tipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi;
  let m;
  while ((m = tipRegex.exec(html)) !== null) {
    const id = m[1];
    const text = m[2].replace(/<[^>]+>/g, "").trim();
    const numMatch = text.match(/^([\d,]+)\s+contributions?/i);
    tooltipCounts.set(id, numMatch ? Number(numMatch[1].replace(/,/g, "")) : 0);
  }

  // Parse all ContributionCalendar-day cells
  const days = [];
  const tdRegex = /<td\b[^>]*class="[^"]*ContributionCalendar-day[^"]*"[^>]*>/gi;
  while ((m = tdRegex.exec(html)) !== null) {
    const tag = m[0];
    const dateMatch = tag.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/);
    if (!dateMatch) continue;
    const idMatch = tag.match(/\bid="([^"]+)"/);
    const levelMatch = tag.match(/\bdata-level="(\d+)"/);
    const ixMatch = tag.match(/\bdata-ix="(\d+)"/);

    const date = dateMatch[1];
    const id = idMatch ? idMatch[1] : "";
    const level = levelMatch ? Number(levelMatch[1]) : 0;
    const weekCol = ixMatch ? Number(ixMatch[1]) : null;
    const count = tooltipCounts.has(id)
      ? tooltipCounts.get(id)
      : level > 0
        ? level * 2
        : 0;

    const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sun .. 6 = Sat
    days.push({ date, level, count, weekCol, dayOfWeek });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  // Assign sequential week columns if data-ix wasn't present
  if (days.length > 0) {
    const firstDate = new Date(`${days[0].date}T00:00:00Z`);
    const firstSunday = new Date(firstDate);
    firstSunday.setUTCDate(firstSunday.getUTCDate() - firstSunday.getUTCDay());
    for (const d of days) {
      const dt = new Date(`${d.date}T00:00:00Z`);
      d.weekIndex = Math.floor((dt - firstSunday) / (7 * 86400000));
    }
  }

  const summedTotal = days.reduce((acc, d) => acc + d.count, 0);
  const totalContributions = reportedTotal || summedTotal;
  const activeDays = days.filter((d) => d.count > 0 || d.level > 0).length;

  let busiestDay = { date: "", count: 0 };
  for (const d of days) {
    if (d.count > busiestDay.count) {
      busiestDay = { date: d.date, count: d.count };
    }
  }

  // Compute longest & current streak
  let longestStreak = 0;
  let running = 0;
  for (const d of days) {
    if (d.count > 0 || d.level > 0) {
      running++;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }
  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0 || days[i].level > 0) {
      currentStreak++;
    } else if (i === days.length - 1) {
      // Allow today to have 0 if yesterday had activity
      continue;
    } else {
      break;
    }
  }

  return {
    totalContributions,
    activeDays,
    busiestDay,
    longestStreak,
    currentStreak,
    days,
  };
}

async function fetchProfileAndProjects(username) {
  const userProfile = await fetchJson(`https://api.github.com/users/${username}`);

  // 1. Owned repos (if authenticated with a PAT for the same user, /user/repos returns private+collab too)
  let ownedRepos = [];
  try {
    ownedRepos = await fetchJson(
      `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`
    );
  } catch {
    ownedRepos = [];
  }

  // 2. Commit search across ALL GitHub repos (catches org & collaborative projects too!)
  let commitSearch = { total_count: 0, items: [] };
  try {
    commitSearch = await fetchJson(
      `https://api.github.com/search/commits?q=author:${username}&sort=author-date&order=desc&per_page=100`
    );
  } catch {
    commitSearch = { total_count: 0, items: [] };
  }

  // 3. Pull requests authored
  let prCount = 0;
  try {
    const prSearch = await fetchJson(
      `https://api.github.com/search/issues?q=author:${username}+type:pr&per_page=1`
    );
    prCount = prSearch.total_count || 0;
  } catch {
    prCount = 0;
  }

  // Merge unique repositories from owned repos + commit history
  const repoMap = new Map();

  for (const r of ownedRepos) {
    repoMap.set(r.full_name.toLowerCase(), {
      name: r.name,
      fullName: r.full_name,
      owner: r.owner?.login || username,
      htmlUrl: r.html_url,
      description: r.description || "",
      language: r.language || "",
      stars: r.stargazers_count || 0,
      forks: r.forks_count || 0,
      topics: r.topics || [],
      createdAt: r.created_at,
      updatedAt: r.pushed_at || r.updated_at,
      latestCommitMsg: "",
      userCommitsSampled: 0,
      isOwned: true,
      isProfileRepo: r.name.toLowerCase() === username.toLowerCase(),
    });
  }

  const recentCommits = [];
  for (const item of commitSearch.items || []) {
    const repo = item.repository;
    if (!repo || !repo.full_name) continue;
    const key = repo.full_name.toLowerCase();
    const commitDate = item.commit?.author?.date || item.commit?.committer?.date || null;
    const firstLine = (item.commit?.message || "").split("\n")[0].trim();

    if (recentCommits.length < 8) {
      recentCommits.push({
        repoFullName: repo.full_name,
        repoUrl: repo.html_url,
        sha: (item.sha || "").slice(0, 7),
        commitUrl: item.html_url,
        message: firstLine,
        date: commitDate,
      });
    }

    if (!repoMap.has(key)) {
      repoMap.set(key, {
        name: repo.name,
        fullName: repo.full_name,
        owner: repo.owner?.login || repo.full_name.split("/")[0],
        htmlUrl: repo.html_url,
        description: repo.description || "",
        language: "",
        stars: 0,
        forks: 0,
        topics: [],
        createdAt: null,
        updatedAt: commitDate,
        latestCommitMsg: firstLine,
        userCommitsSampled: 1,
        isOwned: repo.full_name.toLowerCase().startsWith(`${username.toLowerCase()}/`),
        isProfileRepo: repo.name.toLowerCase() === username.toLowerCase(),
      });
    } else {
      const entry = repoMap.get(key);
      entry.userCommitsSampled += 1;
      if (!entry.latestCommitMsg && firstLine) {
        entry.latestCommitMsg = firstLine;
      }
      if (commitDate && (!entry.updatedAt || new Date(commitDate) > new Date(entry.updatedAt))) {
        entry.updatedAt = commitDate;
      }
    }
  }

  // Enrich discovered collaborative repos with full metadata (stars, language, created_at, description)
  const enrichTargets = [...repoMap.values()].filter((r) => !r.createdAt || !r.language);
  await Promise.all(
    enrichTargets.slice(0, 12).map(async (entry) => {
      try {
        const meta = await fetchJson(`https://api.github.com/repos/${entry.fullName}`);
        entry.description = meta.description || entry.description;
        entry.language = meta.language || entry.language || "Code";
        entry.stars = meta.stargazers_count ?? entry.stars;
        entry.forks = meta.forks_count ?? entry.forks;
        entry.topics = Array.isArray(meta.topics) && meta.topics.length ? meta.topics : entry.topics;
        entry.createdAt = meta.created_at || entry.createdAt;
        if (meta.pushed_at && (!entry.updatedAt || new Date(meta.pushed_at) > new Date(entry.updatedAt))) {
          entry.updatedAt = meta.pushed_at;
        }
      } catch {
        // Ignore if private or unavailable
      }
    })
  );

  const allRepos = [...repoMap.values()].sort(
    (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  );

  const currentYear = new Date().getUTCFullYear();
  const newProjectsThisYear = allRepos.filter((r) => {
    if (!r.createdAt) return true;
    return new Date(r.createdAt).getUTCFullYear() === currentYear;
  }).length;

  // Prefer non-profile repos in Landmarks showcase unless the profile repo is the only repo
  const nonProfileRepos = allRepos.filter((r) => !r.isProfileRepo);
  const activeProjects = (nonProfileRepos.length > 0 ? nonProfileRepos : allRepos).slice(0, 6);

  const totalStars = allRepos.reduce((sum, r) => sum + (r.stars || 0), 0);
  const totalReposWorkedOn = Math.max(allRepos.length, userProfile.public_repos || 0);
  const totalCommits = Math.max(
    commitSearch.total_count || 0,
    allRepos.reduce((s, r) => s + (r.userCommitsSampled || 0), 0)
  );

  // Fetch per-repo language breakdowns across active repositories to compute Top 6 Tech Arsenal
  const langStats = new Map();
  const nonProfileTargets = allRepos.filter((r) => !r.isProfileRepo).slice(0, 12);
  await Promise.all(
    nonProfileTargets.map(async (entry) => {
      try {
        const langs = await fetchJson(`https://api.github.com/repos/${entry.fullName}/languages`);
        for (const [langName, bytes] of Object.entries(langs || {})) {
          const key = langName.toLowerCase();
          if (!SKILL_ICON_MAP[key]) continue;
          const prev = langStats.get(key) || {
            key,
            ...SKILL_ICON_MAP[key],
            bytes: 0,
            repoCount: 0,
            primaryCount: 0,
          };
          prev.bytes += Number(bytes) || 0;
          prev.repoCount += 1;
          if ((entry.language || "").toLowerCase() === key) {
            prev.primaryCount += 1;
          }
          langStats.set(key, prev);
        }
      } catch {
        const fallbackKey = (entry.language || "").toLowerCase();
        if (SKILL_ICON_MAP[fallbackKey]) {
          const prev = langStats.get(fallbackKey) || {
            key: fallbackKey,
            ...SKILL_ICON_MAP[fallbackKey],
            bytes: 1000,
            repoCount: 0,
            primaryCount: 0,
          };
          prev.repoCount += 1;
          prev.primaryCount += 1;
          langStats.set(fallbackKey, prev);
        }
      }
    })
  );

  // Rank top 4 languages/tech used most across repos, then always include Git & GitHub to make Top 6
  const rankedLangs = [...langStats.values()]
    .filter((item) => item.id !== "git" && item.id !== "github")
    .sort((a, b) => {
      const scoreA = a.repoCount * 10 + a.primaryCount * 6 + Math.log10(a.bytes + 1);
      const scoreB = b.repoCount * 10 + b.primaryCount * 6 + Math.log10(b.bytes + 1);
      return scoreB - scoreA;
    });

  const seenSkillIds = new Set();
  const topFourTech = [];
  for (const item of rankedLangs) {
    if (!seenSkillIds.has(item.id)) {
      seenSkillIds.add(item.id);
      topFourTech.push(item);
    }
    if (topFourTech.length === 4) break;
  }

  const fallbackDefaults = ["typescript", "javascript", "html", "css"];
  for (const fb of fallbackDefaults) {
    if (topFourTech.length >= 4) break;
    const info = SKILL_ICON_MAP[fb];
    if (!seenSkillIds.has(info.id)) {
      seenSkillIds.add(info.id);
      topFourTech.push({ key: fb, ...info, bytes: 0, repoCount: 0, primaryCount: 0 });
    }
  }

  const techArsenal = [
    ...topFourTech,
    { key: "git", ...SKILL_ICON_MAP.git, bytes: 0, repoCount: totalReposWorkedOn, primaryCount: 0, alwaysIncluded: true },
    { key: "github", ...SKILL_ICON_MAP.github, bytes: 0, repoCount: totalReposWorkedOn, primaryCount: 0, alwaysIncluded: true },
  ];
  const totalLangBytes = [...langStats.values()].reduce((s, l) => s + l.bytes, 0);

  return {
    username,
    displayName: userProfile.name || DISPLAY_NAME_FALLBACK,
    bio: userProfile.bio || "Building with code on GitHub.",
    followers: userProfile.followers || 0,
    following: userProfile.following || 0,
    publicRepos: userProfile.public_repos || 0,
    totalReposWorkedOn,
    totalCommits,
    prCount,
    newProjectsThisYear,
    totalStars,
    allRepos,
    activeProjects,
    recentCommits,
    techArsenal,
    rankedLangs,
    totalLangBytes,
  };
}

function generateHeroSvg({ username, displayName, bio, avatarDataUri, totalReposWorkedOn, activeProjects }) {
  const splitIdx = displayName.indexOf("_");
  const nameMarkup =
    splitIdx !== -1
      ? `${escapeXml(displayName.slice(0, splitIdx))}<tspan class="cursor-blink" fill="#5eead4">_</tspan>${escapeXml(displayName.slice(splitIdx + 1))}`
      : `${escapeXml(displayName)}<tspan class="cursor-blink" fill="#5eead4">_</tspan>`;

  const avatarContent = avatarDataUri
    ? `<image x="68" y="50" width="92" height="92" href="${avatarDataUri}" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect x="68" y="50" width="92" height="92" fill="#ffffff"/>
    <path d="M 114 60 C 102 60 96 68 97 80 C 97.5 87 100 94 104 97 L 104 103 L 124 103 L 124 97 C 128 94 130.5 87 131 80 C 132 68 126 60 114 60 Z" fill="#0d1117"/>
    <path d="M 74 146 C 77 120 92 108 104 105 L 114 128 L 124 105 C 136 108 151 120 154 146 Z" fill="#0d1117"/>
    <polygon points="104,105 114,129 124,105 119,104 114,116 109,104" fill="#ffffff"/>
    <polygon points="111.5,108 116.5,108 115.5,113 117.5,134 114,140 110.5,134 112.5,113" fill="#0d1117"/>`;

  const currentFocus = activeProjects[0]?.name || "Systems";
  const nameFontSize = displayName.length > 14 ? 40 : 46;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 240" width="900" height="240" role="img" aria-label="${escapeXml(displayName)} GitHub Profile Banner">
  <defs>
    <linearGradient id="bgOuter" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b463d"/>
      <stop offset="48%" stop-color="#0a2e30"/>
      <stop offset="100%" stop-color="#0f2b3c"/>
    </linearGradient>
    <linearGradient id="bgInner" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#062221" stop-opacity="0.88"/>
      <stop offset="55%" stop-color="#061b20" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#091a24" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.65"/>
      <stop offset="50%" stop-color="#2dd4bf" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.55"/>
    </linearGradient>
    <radialGradient id="topGlow" cx="35%" cy="0%" r="65%">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bottomGlow" cx="65%" cy="100%" r="55%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pillBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#113837" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#0a2429" stop-opacity="0.88"/>
    </linearGradient>
    <filter id="glowDot" x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="ringGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <clipPath id="avatarClip">
      <circle cx="114" cy="96" r="46"/>
    </clipPath>
    <style>
      @keyframes pulseDot {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
      @keyframes glowShift {
        0%, 100% { opacity: 0.75; }
        50% { opacity: 1; }
      }
      @keyframes blinkCursor {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0.15; }
      }
      @keyframes subtleFloat {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-2px); }
      }
      .dot-pulse { animation: pulseDot 2.6s ease-in-out infinite; }
      .ambient-glow { animation: glowShift 5s ease-in-out infinite; }
      .cursor-blink { animation: blinkCursor 1.2s step-end infinite; }
      .badge-float-1 { animation: subtleFloat 4s ease-in-out infinite; }
      .badge-float-2 { animation: subtleFloat 4s ease-in-out 0.6s infinite; }
      .badge-float-3 { animation: subtleFloat 4s ease-in-out 1.2s infinite; }
      .badge-float-4 { animation: subtleFloat 4s ease-in-out 1.8s infinite; }
      .mono { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <!-- Outer glass frame -->
  <rect x="2" y="2" width="896" height="236" rx="18" fill="url(#bgOuter)" stroke="url(#borderGrad)" stroke-width="1.5"/>
  <rect x="2" y="2" width="896" height="236" rx="18" fill="url(#topGlow)" class="ambient-glow"/>
  <rect x="2" y="2" width="896" height="236" rx="18" fill="url(#bottomGlow)" class="ambient-glow"/>

  <!-- Inner dark card -->
  <rect x="26" y="26" width="848" height="184" rx="14" fill="url(#bgInner)" stroke="#2dd4bf" stroke-opacity="0.28" stroke-width="1"/>

  <!-- Decorative signal arc -->
  <path d="M 185 56 Q 310 38 430 80" fill="none" stroke="#5eead4" stroke-opacity="0.22" stroke-width="1.2"/>

  <!-- Live status badge top-right -->
  <g transform="translate(684, 42)">
    <rect x="0" y="0" width="170" height="26" rx="13" fill="#072726" fill-opacity="0.88" stroke="#2dd4bf" stroke-opacity="0.35" stroke-width="1"/>
    <circle cx="15" cy="13" r="4" fill="#34d399" filter="url(#glowDot)" class="dot-pulse"/>
    <text x="27" y="17" fill="#99f6e4" font-size="11" font-weight="600" class="mono">${escapeXml(truncate(`ACTIVE: ${currentFocus}`, 20))}</text>
  </g>

  <!-- Avatar Ring -->
  <circle cx="114" cy="96" r="49" fill="none" stroke="#5eead4" stroke-opacity="0.72" stroke-width="2.5" filter="url(#ringGlow)"/>
  <circle cx="114" cy="96" r="46" fill="#ffffff"/>

  <g clip-path="url(#avatarClip)">
    ${avatarContent}
  </g>

  <!-- Handle -->
  <text x="184" y="68" fill="#5eead4" font-size="16" font-weight="600" letter-spacing="1.2" class="mono">@${escapeXml(username)}</text>

  <!-- Display Name -->
  <text x="182" y="121" fill="#ffffff" font-size="${nameFontSize}" font-weight="800" letter-spacing="-0.5" class="sans">${nameMarkup}</text>

  <!-- Tagline -->
  <text x="184" y="149" fill="#99f6e4" fill-opacity="0.82" font-size="15.5" font-weight="400" class="sans">${escapeXml(truncate(bio || "Building with code on GitHub.", 68))}</text>

  <!-- Pills -->
  <g class="badge-float-1">
    <rect x="46" y="164" width="118" height="30" rx="15" fill="url(#pillBg)" stroke="#2dd4bf" stroke-opacity="0.38" stroke-width="1"/>
    <text x="105" y="184" fill="#e2e8f0" font-size="13" font-weight="600" text-anchor="middle" class="sans">Open Source</text>
  </g>
  <g class="badge-float-2">
    <rect x="176" y="164" width="118" height="30" rx="15" fill="url(#pillBg)" stroke="#2dd4bf" stroke-opacity="0.38" stroke-width="1"/>
    <text x="235" y="184" fill="#e2e8f0" font-size="13" font-weight="600" text-anchor="middle" class="sans">${totalReposWorkedOn} Projects</text>
  </g>
  <g class="badge-float-3">
    <rect x="306" y="164" width="104" height="30" rx="15" fill="url(#pillBg)" stroke="#2dd4bf" stroke-opacity="0.38" stroke-width="1"/>
    <text x="358" y="184" fill="#e2e8f0" font-size="13" font-weight="600" text-anchor="middle" class="sans">Systems</text>
  </g>
  <g class="badge-float-4">
    <rect x="422" y="164" width="132" height="30" rx="15" fill="url(#pillBg)" stroke="#38bdf8" stroke-opacity="0.38" stroke-width="1"/>
    <text x="488" y="184" fill="#99f6e4" font-size="12.5" font-weight="600" text-anchor="middle" class="mono">● Auto-Synced</text>
  </g>

  <text x="868" y="225" fill="#94a3b8" fill-opacity="0.52" font-size="11" text-anchor="end" class="sans">gitskins.com</text>
</svg>
`;
}

function generateContributionCitySvg({ username, calendar }) {
  const { totalContributions, activeDays, busiestDay, currentStreak, longestStreak, days } = calendar;

  // Build 53 weeks x 7 days lookup
  const maxWeek = days.reduce((mx, d) => Math.max(mx, d.weekIndex ?? 0), 52);
  const numWeeks = Math.max(52, Math.min(53, maxWeek + 1));
  const weekOffset = Math.max(0, maxWeek + 1 - numWeeks);

  const cellMap = new Map();
  for (const d of days) {
    const w = (d.weekIndex ?? 0) - weekOffset;
    if (w >= 0 && w < numWeeks) {
      cellMap.set(`${w}:${d.dayOfWeek}`, d);
    }
  }

  const maxCount = Math.max(1, busiestDay.count || 1);

  // Isometric projection matching exact GitSkins Contribution City geometry
  const originX = 325.0;
  const originY = 118.0;
  const stepWX = 8.4;
  const stepWY = 4.85;
  const stepDX = -8.2;
  const stepDY = 4.75;

  const shapes = [];

  for (let w = 0; w < numWeeks; w++) {
    for (let d = 0; d < 7; d++) {
      const cell = cellMap.get(`${w}:${d}`);
      const count = cell ? cell.count : 0;
      const level = cell ? cell.level : 0;

      // Top of base tile corners (top, right, bottom, left)
      const tx = originX + w * stepWX + d * stepDX;
      const ty = originY + w * stepWY + d * stepDY;
      const rx = tx + stepWX;
      const ry = ty + stepWY;
      const bx = rx + stepDX;
      const by = ry + stepDY;
      const lx = tx + stepDX;
      const ly = ty + stepDY;

      const f = (n) => n.toFixed(2);

      if (count <= 0 && level <= 0) {
        shapes.push(
          `    <polygon points="${f(tx)},${f(ty)} ${f(rx)},${f(ry)} ${f(bx)},${f(by)} ${f(lx)},${f(ly)}" fill="#144d47" fill-opacity="0.72" stroke="#0b2f2d" stroke-width="0.65"/>`
        );
      } else {
        const ratio = Math.min(1, count / maxCount);
        const h = Math.round(10 + Math.pow(ratio, 0.78) * 58);

        let leftFill = "#0d9488";
        let rightFill = "#115e59";
        let topFill = "#2dd4bf";
        if (ratio >= 0.68 || level >= 4) {
          leftFill = "#2dd4bf";
          rightFill = "#0d9488";
          topFill = "#99f6e4";
        } else if (ratio >= 0.34 || level >= 3) {
          leftFill = "#14b8a6";
          rightFill = "#0f766e";
          topFill = "#5eead4";
        }

        const delay = (((w * 7 + d) % 18) * 0.06).toFixed(2);
        const title = cell
          ? `<title>${escapeXml(`${cell.date}: ${count} contribution${count === 1 ? "" : "s"}`)}</title>`
          : "";

        // Left face (lx,ly -> bx,by extruded upward by h), Right face (bx,by -> rx,ry extruded upward by h), Roof
        shapes.push(
          `    <g class="bldg" style="animation-delay:${delay}s">${title}<polygon points="${f(lx)},${f(ly)} ${f(bx)},${f(by)} ${f(bx)},${f(by - h)} ${f(lx)},${f(ly - h)}" fill="${leftFill}" stroke="#072625" stroke-width="0.5"/><polygon points="${f(rx)},${f(ry)} ${f(bx)},${f(by)} ${f(bx)},${f(by - h)} ${f(rx)},${f(ry - h)}" fill="${rightFill}" stroke="#072625" stroke-width="0.5"/><polygon points="${f(tx)},${f(ty - h)} ${f(rx)},${f(ry - h)} ${f(bx)},${f(by - h)} ${f(lx)},${f(ly - h)}" fill="${topFill}" stroke="#0d3b38" stroke-width="0.45"/></g>`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 440" width="900" height="440" role="img" aria-label="Contribution City 3D Skyline - ${totalContributions} contributions">
  <defs>
    <linearGradient id="cityBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b463d"/>
      <stop offset="50%" stop-color="#0a2e30"/>
      <stop offset="100%" stop-color="#0c2633"/>
    </linearGradient>
    <linearGradient id="cityBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.45"/>
    </linearGradient>
    <radialGradient id="cityGlow" cx="76%" cy="82%" r="36%">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0"/>
    </radialGradient>
    <style>
      @keyframes towerPulse {
        0%, 100% { opacity: 0.92; }
        50% { opacity: 1; filter: brightness(1.12); }
      }
      .bldg { animation: towerPulse 3.6s ease-in-out infinite; }
      .mono { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect x="2" y="2" width="896" height="436" rx="18" fill="url(#cityBg)" stroke="url(#cityBorder)" stroke-width="1.5"/>
  <rect x="2" y="2" width="896" height="436" rx="18" fill="url(#cityGlow)"/>

  <!-- Top-Left Live Stats -->
  <text x="42" y="64" fill="#5eead4" fill-opacity="0.85" font-size="12" font-weight="600" letter-spacing="2.2" class="mono">CONTRIBUTION CITY</text>
  <text x="40" y="108" fill="#ffffff" font-size="40" font-weight="800" class="sans">${totalContributions}</text>
  <text x="42" y="130" fill="#99f6e4" fill-opacity="0.8" font-size="14" class="sans">contributions in the last year</text>
  <text x="42" y="162" fill="#5eead4" fill-opacity="0.88" font-size="13" class="sans">${activeDays} active days</text>
  <text x="42" y="182" fill="#5eead4" fill-opacity="0.88" font-size="13" class="sans">Busiest day: ${busiestDay.count}${busiestDay.date ? ` (${busiestDay.date})` : ""}</text>
  <text x="42" y="202" fill="#99f6e4" fill-opacity="0.72" font-size="12.5" class="sans">Best streak: ${longestStreak}d · Current: ${currentStreak}d</text>

  <!-- Isometric 3D City -->
  <g transform="translate(22, 16)">
${shapes.join("\n")}
  </g>

  <!-- Bottom-Left & Bottom-Right Footer -->
  <text x="42" y="394" fill="#5eead4" fill-opacity="0.85" font-size="12.5" font-weight="600" class="mono">@${escapeXml(username)}</text>
  <text x="42" y="414" fill="#94a3b8" fill-opacity="0.72" font-size="11.5" class="sans">3D view: live GitHub contribution skyline</text>
  <text x="868" y="424" fill="#94a3b8" fill-opacity="0.5" font-size="11" text-anchor="end" class="sans">gitskins.com</text>
</svg>
`;
}

function generateProfileSignalSvg({ profile, calendar }) {
  const {
    totalStars,
    totalReposWorkedOn,
    publicRepos,
    totalCommits,
    newProjectsThisYear,
    followers,
    prCount,
  } = profile;
  const { totalContributions, activeDays } = calendar;

  const barWidth = (val, target, maxPx = 152) =>
    Math.max(12, Math.min(maxPx, Math.round((Math.min(val, target) / Math.max(1, target)) * maxPx)));

  const currentYear = new Date().getUTCFullYear();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 356" width="900" height="356" role="img" aria-label="Profile Signal Live GitHub Stats">
  <defs>
    <linearGradient id="sigOuter" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b463d"/>
      <stop offset="50%" stop-color="#0a2e30"/>
      <stop offset="100%" stop-color="#0f2b3c"/>
    </linearGradient>
    <linearGradient id="sigInner" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#062221" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#091a24" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="sigBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.5"/>
    </linearGradient>
    <style>
      @keyframes barPulse {
        0%, 100% { opacity: 0.85; }
        50% { opacity: 1; filter: brightness(1.18); }
      }
      .bar-anim { animation: barPulse 2.8s ease-in-out infinite; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
      .mono { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; }
    </style>
  </defs>

  <rect x="2" y="2" width="896" height="352" rx="18" fill="url(#sigOuter)" stroke="url(#sigBorder)" stroke-width="1.5"/>
  <rect x="24" y="22" width="852" height="310" rx="14" fill="url(#sigInner)" stroke="#2dd4bf" stroke-opacity="0.28" stroke-width="1"/>

  <!-- Header -->
  <text x="48" y="60" fill="#ffffff" font-size="28" font-weight="800" class="sans">Profile Signal</text>
  <text x="48" y="82" fill="#2dd4bf" font-size="14" font-weight="600" class="sans">Live GitHub stats styled by GitSkins · Auto-synced telemetry</text>

  <!-- Primary Row (matches video layout: Stars, Contributions, Repos, Followers) -->
  <!-- Card 1: Stars -->
  <g transform="translate(46, 98)">
    <rect x="0" y="0" width="188" height="122" rx="14" fill="#041819" fill-opacity="0.88" stroke="#2dd4bf" stroke-opacity="0.32" stroke-width="1"/>
    <text x="18" y="34" fill="#99f6e4" font-size="13.5" font-weight="700" class="sans">Stars</text>
    <text x="18" y="78" fill="#2dd4bf" font-size="38" font-weight="800" class="sans">${totalStars}</text>
    <rect x="18" y="98" width="152" height="6" rx="3" fill="#1e293b"/>
    <rect x="18" y="98" width="${barWidth(totalStars, 25)}" height="6" rx="3" fill="#2dd4bf" class="bar-anim"/>
  </g>

  <!-- Card 2: Contributions -->
  <g transform="translate(252, 98)">
    <rect x="0" y="0" width="188" height="122" rx="14" fill="#041819" fill-opacity="0.88" stroke="#2dd4bf" stroke-opacity="0.32" stroke-width="1"/>
    <text x="18" y="34" fill="#99f6e4" font-size="13.5" font-weight="700" class="sans">Contributions</text>
    <text x="18" y="78" fill="#a78bfa" font-size="38" font-weight="800" class="sans">${totalContributions}</text>
    <rect x="18" y="98" width="152" height="6" rx="3" fill="#1e293b"/>
    <rect x="18" y="98" width="${barWidth(totalContributions, 150)}" height="6" rx="3" fill="#a78bfa" class="bar-anim"/>
  </g>

  <!-- Card 3: Repos Done -->
  <g transform="translate(458, 98)">
    <rect x="0" y="0" width="188" height="122" rx="14" fill="#041819" fill-opacity="0.88" stroke="#2dd4bf" stroke-opacity="0.32" stroke-width="1"/>
    <text x="18" y="34" fill="#99f6e4" font-size="13.5" font-weight="700" class="sans">Repos</text>
    <text x="18" y="78" fill="#60a5fa" font-size="38" font-weight="800" class="sans">${totalReposWorkedOn}</text>
    <rect x="18" y="98" width="152" height="6" rx="3" fill="#1e293b"/>
    <rect x="18" y="98" width="${barWidth(totalReposWorkedOn, 12)}" height="6" rx="3" fill="#60a5fa" class="bar-anim"/>
  </g>

  <!-- Card 4: Followers -->
  <g transform="translate(664, 98)">
    <rect x="0" y="0" width="188" height="122" rx="14" fill="#041819" fill-opacity="0.88" stroke="#2dd4bf" stroke-opacity="0.32" stroke-width="1"/>
    <text x="18" y="34" fill="#99f6e4" font-size="13.5" font-weight="700" class="sans">Followers</text>
    <text x="18" y="78" fill="#38bdf8" font-size="38" font-weight="800" class="sans">${followers}</text>
    <rect x="18" y="98" width="152" height="6" rx="3" fill="#1e293b"/>
    <rect x="18" y="98" width="${barWidth(followers, 20)}" height="6" rx="3" fill="#38bdf8" class="bar-anim"/>
  </g>

  <!-- Secondary Telemetry Row: Commits Done · New Projects Started · Pull Requests & Active Days -->
  <!-- Sub-Card 1: Commits Done -->
  <g transform="translate(46, 234)">
    <rect x="0" y="0" width="258" height="80" rx="12" fill="#041819" fill-opacity="0.88" stroke="#34d399" stroke-opacity="0.32" stroke-width="1"/>
    <text x="18" y="27" fill="#99f6e4" font-size="12" font-weight="700" letter-spacing="0.8" class="mono">COMMITS AUTHORED</text>
    <text x="18" y="59" fill="#34d399" font-size="28" font-weight="800" class="sans">${totalCommits}</text>
    <text x="240" y="56" fill="#94a3b8" font-size="11.5" text-anchor="end" class="mono">across ${totalReposWorkedOn} repos</text>
  </g>

  <!-- Sub-Card 2: New Projects Started -->
  <g transform="translate(321, 234)">
    <rect x="0" y="0" width="258" height="80" rx="12" fill="#041819" fill-opacity="0.88" stroke="#2dd4bf" stroke-opacity="0.32" stroke-width="1"/>
    <text x="18" y="27" fill="#99f6e4" font-size="12" font-weight="700" letter-spacing="0.8" class="mono">NEW PROJECTS (${currentYear})</text>
    <text x="18" y="59" fill="#5eead4" font-size="28" font-weight="800" class="sans">${newProjectsThisYear}</text>
    <text x="240" y="56" fill="#94a3b8" font-size="11.5" text-anchor="end" class="mono">${publicRepos} owned · ${Math.max(0, totalReposWorkedOn - publicRepos)} collab</text>
  </g>

  <!-- Sub-Card 3: PRs & Active Days -->
  <g transform="translate(596, 234)">
    <rect x="0" y="0" width="256" height="80" rx="12" fill="#041819" fill-opacity="0.88" stroke="#38bdf8" stroke-opacity="0.32" stroke-width="1"/>
    <text x="18" y="27" fill="#99f6e4" font-size="12" font-weight="700" letter-spacing="0.8" class="mono">PULL REQUESTS &amp; DAYS</text>
    <text x="18" y="59" fill="#38bdf8" font-size="28" font-weight="800" class="sans">${prCount} <tspan fill="#64748b" font-size="18">/</tspan> <tspan fill="#a78bfa">${activeDays}d</tspan></text>
    <text x="238" y="56" fill="#94a3b8" font-size="11.5" text-anchor="end" class="mono">PRs · active days</text>
  </g>

  <text x="868" y="346" fill="#94a3b8" fill-opacity="0.5" font-size="11" text-anchor="end" class="sans">gitskins.com</text>
</svg>
`;
}

function generateLandmarksSvg({ activeProjects, totalCommits }) {
  const shown = activeProjects.slice(0, 4);
  const rows = Math.max(1, Math.ceil(shown.length / 2));
  const cardHeight = 178;
  const rowGap = 20;
  const topOffset = 80;
  const svgHeight = topOffset + rows * cardHeight + (rows - 1) * rowGap + 28;

  const circumference = 2 * Math.PI * 24; // ~150.8

  const cardsSvg = shown
    .map((proj, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = col === 0 ? 30 : 458;
      const y = topOffset + row * (cardHeight + rowGap);

      const summarySource =
        proj.description ||
        (proj.latestCommitMsg ? `Latest: ${proj.latestCommitMsg}` : "Active repository in development.");
      const [line1, line2] = wrapTwoLines(summarySource, 38);

      const tagLabel = proj.language || (proj.isOwned ? "personal" : "collab");
      const tagWidth = Math.max(76, tagLabel.length * 8.2 + 24);

      const commitShare =
        totalCommits > 0 && proj.userCommitsSampled > 0
          ? Math.min(99, Math.max(12, Math.round((proj.userCommitsSampled / totalCommits) * 100)))
          : 100;
      const dash = ((commitShare / 100) * circumference).toFixed(1);

      const dotColor = idx === 0 ? "#34d399" : idx === 1 ? "#38bdf8" : "#a78bfa";
      const headerLabel = proj.isOwned ? proj.name : proj.fullName;

      return `  <!-- Project Card ${idx + 1}: ${escapeXml(proj.fullName)} -->
  <g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="412" height="${cardHeight}" rx="12" fill="#061d21" fill-opacity="0.92" stroke="#2dd4bf" stroke-opacity="0.34" stroke-width="1"/>
    <text x="16" y="24" fill="#5eead4" font-size="12" class="mono">• ${escapeXml(truncate(headerLabel, 38))}</text>
    <circle cx="394" cy="20" r="4" fill="${dotColor}" class="dot"/>
    <line x1="1" y1="36" x2="411" y2="36" stroke="#2dd4bf" stroke-opacity="0.22" stroke-width="1"/>

    <text x="18" y="66" fill="#ffffff" font-size="18" font-weight="700" class="mono">${escapeXml(truncate(proj.name, 24))} <tspan fill="#2dd4bf" class="cursor">_</tspan></text>
    <text x="18" y="90" fill="#99f6e4" fill-opacity="0.8" font-size="12" class="mono">${escapeXml(line1)}</text>
    ${line2 ? `<text x="18" y="107" fill="#99f6e4" fill-opacity="0.75" font-size="12" class="mono">${escapeXml(line2)}</text>` : ""}

    <!-- Tag pills -->
    <rect x="18" y="120" width="${tagWidth.toFixed(0)}" height="22" rx="11" fill="#0d3534" stroke="#2dd4bf" stroke-opacity="0.4" stroke-width="1"/>
    <text x="${(18 + tagWidth / 2).toFixed(1)}" y="135" fill="#5eead4" font-size="11" text-anchor="middle" class="mono">${escapeXml(tagLabel)}</text>

    <rect x="${(26 + tagWidth).toFixed(0)}" y="120" width="96" height="22" rx="11" fill="#0a2536" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1"/>
    <text x="${(26 + tagWidth + 48).toFixed(1)}" y="135" fill="#93c5fd" font-size="11" text-anchor="middle" class="mono">${proj.userCommitsSampled || 1} commits</text>

    <!-- Footer -->
    <text x="18" y="161" fill="#60a5fa" font-size="12" class="mono">★ <tspan fill="#e2e8f0" font-weight="700">${proj.stars || 0}</tspan>  <tspan fill="#94a3b8" font-size="11.5">updated ${escapeXml(formatRelativeTime(proj.updatedAt))}</tspan></text>

    <!-- Activity Share Ring -->
    <g transform="translate(364, 102)">
      <circle cx="0" cy="0" r="24" fill="none" stroke="#1e293b" stroke-width="6.5"/>
      <circle cx="0" cy="0" r="24" fill="none" stroke="url(#ringGrad)" stroke-width="6.5" stroke-linecap="round"
              stroke-dasharray="${dash} ${circumference.toFixed(1)}" transform="rotate(-90)"/>
      <text x="0" y="4" fill="#ffffff" font-size="11" font-weight="700" text-anchor="middle" class="mono">${commitShare}%</text>
    </g>
  </g>`;
    })
    .join("\n\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${svgHeight}" width="900" height="${svgHeight}" role="img" aria-label="Projects List - ${activeProjects.length} active projects">
  <defs>
    <linearGradient id="landBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b463d"/>
      <stop offset="50%" stop-color="#0a2e30"/>
      <stop offset="100%" stop-color="#0f2b3c"/>
    </linearGradient>
    <linearGradient id="landBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#38bdf8" stroke-opacity="0.5"/>
    </linearGradient>
    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="55%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#a78bfa"/>
    </linearGradient>
    <style>
      @keyframes blink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0.15; }
      }
      @keyframes statusPulse {
        0%, 100% { opacity: 0.55; }
        50% { opacity: 1; }
      }
      .cursor { animation: blink 1.15s step-end infinite; }
      .dot { animation: statusPulse 2.4s ease-in-out infinite; }
      .mono { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect x="2" y="2" width="896" height="${svgHeight - 4}" rx="18" fill="url(#landBg)" stroke="url(#landBorder)" stroke-width="1.5"/>

  <!-- Top Terminal Bar -->
  <text x="32" y="42" fill="#5eead4" font-size="13.5" font-weight="700" letter-spacing="1.6" class="mono">PROJECTS.LIST</text>
  <text x="190" y="42" fill="#99f6e4" fill-opacity="0.65" font-size="12.5" class="mono">./projects.sh --active --live</text>
  <text x="866" y="42" fill="#5eead4" fill-opacity="0.82" font-size="12.5" text-anchor="end" class="mono">${activeProjects.length} active project${activeProjects.length === 1 ? "" : "s"}</text>
  <line x1="30" y1="56" x2="870" y2="56" stroke="#2dd4bf" stroke-opacity="0.28" stroke-width="1"/>

${cardsSvg}

  <text x="868" y="${svgHeight - 8}" fill="#94a3b8" fill-opacity="0.5" font-size="11" text-anchor="end" class="sans">gitskins.com</text>
</svg>
`;
}

function generateSingleProjectCardSvg(proj, idx, totalCommits) {
  const circumference = 2 * Math.PI * 22;
  const summarySource =
    proj.description ||
    (proj.latestCommitMsg ? `Latest: ${proj.latestCommitMsg}` : "Active repository in development.");
  const [line1, line2] = wrapTwoLines(summarySource, 38);
  const tagLabel = proj.language || (proj.isOwned ? "personal" : "collab");
  const tagWidth = Math.max(76, tagLabel.length * 8.2 + 24);
  const commitShare =
    totalCommits > 0 && proj.userCommitsSampled > 0
      ? Math.min(99, Math.max(12, Math.round((proj.userCommitsSampled / totalCommits) * 100)))
      : 100;
  const dash = ((commitShare / 100) * circumference).toFixed(1);
  const dotColor = idx === 0 ? "#34d399" : idx === 1 ? "#38bdf8" : "#a78bfa";
  const headerLabel = proj.isOwned ? proj.name : proj.fullName;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 432 186" width="432" height="186" role="img" aria-label="${escapeXml(proj.fullName)}">
  <defs>
    <linearGradient id="cardOuter" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#082829"/>
      <stop offset="100%" stop-color="#071b24"/>
    </linearGradient>
    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="55%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#a78bfa"/>
    </linearGradient>
    <style>
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.15; } }
      @keyframes statusPulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
      .cursor { animation: blink 1.15s step-end infinite; }
      .dot { animation: statusPulse 2.4s ease-in-out infinite; }
      .mono { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; }
    </style>
  </defs>
  <rect x="2" y="2" width="428" height="182" rx="14" fill="url(#cardOuter)" stroke="#2dd4bf" stroke-opacity="0.42" stroke-width="1.3"/>
  <text x="18" y="27" fill="#5eead4" font-size="12" class="mono">• ${escapeXml(truncate(headerLabel, 38))}</text>
  <circle cx="408" cy="23" r="4.2" fill="${dotColor}" class="dot"/>
  <line x1="3" y1="39" x2="429" y2="39" stroke="#2dd4bf" stroke-opacity="0.22" stroke-width="1"/>
  <text x="20" y="69" fill="#ffffff" font-size="18" font-weight="700" class="mono">${escapeXml(truncate(proj.name, 24))} <tspan fill="#2dd4bf" class="cursor">_</tspan></text>
  <text x="20" y="93" fill="#99f6e4" fill-opacity="0.82" font-size="12" class="mono">${escapeXml(line1)}</text>
  ${line2 ? `<text x="20" y="110" fill="#99f6e4" fill-opacity="0.76" font-size="12" class="mono">${escapeXml(line2)}</text>` : ""}
  <rect x="20" y="124" width="${tagWidth.toFixed(0)}" height="22" rx="11" fill="#0d3534" stroke="#2dd4bf" stroke-opacity="0.42" stroke-width="1"/>
  <text x="${(20 + tagWidth / 2).toFixed(1)}" y="139" fill="#5eead4" font-size="11" text-anchor="middle" class="mono">${escapeXml(tagLabel)}</text>
  <rect x="${(28 + tagWidth).toFixed(0)}" y="124" width="96" height="22" rx="11" fill="#0a2536" stroke="#38bdf8" stroke-opacity="0.38" stroke-width="1"/>
  <text x="${(28 + tagWidth + 48).toFixed(1)}" y="139" fill="#93c5fd" font-size="11" text-anchor="middle" class="mono">${proj.userCommitsSampled || 1} commits</text>
  <text x="20" y="167" fill="#60a5fa" font-size="12" class="mono">★ <tspan fill="#e2e8f0" font-weight="700">${proj.stars || 0}</tspan>  <tspan fill="#94a3b8" font-size="11.5">updated ${escapeXml(formatRelativeTime(proj.updatedAt))} · click to open ↗</tspan></text>
  <g transform="translate(380, 106)">
    <circle cx="0" cy="0" r="22" fill="none" stroke="#1e293b" stroke-width="6"/>
    <circle cx="0" cy="0" r="22" fill="none" stroke="url(#ringGrad)" stroke-width="6" stroke-linecap="round"
            stroke-dasharray="${dash} ${circumference.toFixed(1)}" transform="rotate(-90)"/>
    <text x="0" y="4" fill="#ffffff" font-size="10.5" font-weight="700" text-anchor="middle" class="mono">${commitShare}%</text>
  </g>
</svg>
`;
}

function generateVisitGithubSvg({ username }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 442 132" width="442" height="132" role="img" aria-label="Visit GitHub @${escapeXml(username)}">
  <defs>
    <linearGradient id="visOuterGh" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b463d"/>
      <stop offset="50%" stop-color="#0a2e30"/>
      <stop offset="100%" stop-color="#0f2b3c"/>
    </linearGradient>
    <linearGradient id="visInnerGh" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#062221" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#091a24" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="visBorderGh" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.5"/>
    </linearGradient>
    <filter id="btnGlowGh" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <style>
      @keyframes pillGlow {
        0%, 100% { stroke-opacity: 0.65; }
        50% { stroke-opacity: 1; }
      }
      .glow-pill { animation: pillGlow 2.6s ease-in-out infinite; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect x="2" y="2" width="438" height="128" rx="18" fill="url(#visOuterGh)" stroke="url(#visBorderGh)" stroke-width="1.5"/>
  <rect x="20" y="22" width="402" height="88" rx="14" fill="url(#visInnerGh)" stroke="#2dd4bf" stroke-opacity="0.28" stroke-width="1"/>

  <!-- Centered Glowing GitHub Pill Button -->
  <g transform="translate(103, 38)">
    <rect x="0" y="0" width="236" height="56" rx="28" fill="#06191e" stroke="#5eead4" stroke-width="1.6" filter="url(#btnGlowGh)" class="glow-pill"/>
    <circle cx="28" cy="28" r="15" fill="#1e293b" stroke="#475569" stroke-width="1"/>
    <path transform="translate(18, 18) scale(1.25)" fill="#ffffff" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
    <text x="53" y="24" fill="#5eead4" font-size="11.5" font-weight="700" class="sans">GitHub</text>
    <text x="53" y="41" fill="#ffffff" font-size="13.5" font-weight="800" class="sans">@${escapeXml(username)}</text>
  </g>

  <text x="416" y="122" fill="#94a3b8" fill-opacity="0.5" font-size="10.5" text-anchor="end" class="sans">gitskins.com</text>
</svg>
`;
}

function generateVisitLinkedinSvg({ linkedinName }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 442 132" width="442" height="132" role="img" aria-label="Visit LinkedIn ${escapeXml(linkedinName)}">
  <defs>
    <linearGradient id="visOuterLi" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b463d"/>
      <stop offset="50%" stop-color="#0a2e30"/>
      <stop offset="100%" stop-color="#0f2b3c"/>
    </linearGradient>
    <linearGradient id="visInnerLi" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#062221" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#091a24" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="visBorderLi" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="#34d399" stop-opacity="0.52"/>
    </linearGradient>
    <filter id="btnGlowLi" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <style>
      @keyframes pillGlow {
        0%, 100% { stroke-opacity: 0.65; }
        50% { stroke-opacity: 1; }
      }
      .glow-pill { animation: pillGlow 2.6s ease-in-out 0.6s infinite; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect x="2" y="2" width="438" height="128" rx="18" fill="url(#visOuterLi)" stroke="url(#visBorderLi)" stroke-width="1.5"/>
  <rect x="20" y="22" width="402" height="88" rx="14" fill="url(#visInnerLi)" stroke="#38bdf8" stroke-opacity="0.3" stroke-width="1"/>

  <!-- Centered Glowing LinkedIn Pill Button -->
  <g transform="translate(85, 38)">
    <rect x="0" y="0" width="272" height="56" rx="28" fill="#06191e" stroke="#38bdf8" stroke-width="1.6" filter="url(#btnGlowLi)" class="glow-pill"/>
    <circle cx="28" cy="28" r="15" fill="#0a66c2" stroke="#38bdf8" stroke-opacity="0.65" stroke-width="1"/>
    <path transform="translate(19.5, 19.5) scale(1.06)" fill="#ffffff" d="M13.63 13.63h-2.37V9.92c0-.88-.02-2.02-1.23-2.02-1.23 0-1.42.96-1.42 1.96v3.77H6.24V6h2.27v1.04h.03c.32-.6 1.09-1.23 2.24-1.23 2.4 0 2.85 1.58 2.85 3.63v4.19zM3.56 4.96a1.38 1.38 0 110-2.76 1.38 1.38 0 010 2.76zm1.19 8.67H2.37V6h2.38v7.63z"/>
    <text x="53" y="24" fill="#38bdf8" font-size="11.5" font-weight="700" class="sans">LinkedIn</text>
    <text x="53" y="41" fill="#ffffff" font-size="13.5" font-weight="800" class="sans">${escapeXml(truncate(linkedinName, 24))}</text>
  </g>

  <text x="416" y="122" fill="#94a3b8" fill-opacity="0.5" font-size="10.5" text-anchor="end" class="sans">gitskins.com</text>
</svg>
`;
}

function generateVisitSvg({ username, linkedinName = LINKEDIN_HANDLE }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 132" width="900" height="132" role="img" aria-label="Visit GitHub @${escapeXml(username)} and LinkedIn ${escapeXml(linkedinName)}">
  <defs>
    <linearGradient id="visOuter" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b463d"/>
      <stop offset="50%" stop-color="#0a2e30"/>
      <stop offset="100%" stop-color="#0f2b3c"/>
    </linearGradient>
    <linearGradient id="visInner" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#062221" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#091a24" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="visBorder" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.5"/>
    </linearGradient>
    <filter id="btnGlow" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <style>
      @keyframes pillGlow {
        0%, 100% { stroke-opacity: 0.65; }
        50% { stroke-opacity: 1; }
      }
      .glow-pill { animation: pillGlow 2.6s ease-in-out infinite; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect x="2" y="2" width="896" height="128" rx="18" fill="url(#visOuter)" stroke="url(#visBorder)" stroke-width="1.5"/>
  <rect x="24" y="22" width="852" height="88" rx="14" fill="url(#visInner)" stroke="#2dd4bf" stroke-opacity="0.28" stroke-width="1"/>

  <g transform="translate(178, 38)">
    <rect x="0" y="0" width="236" height="56" rx="28" fill="#06191e" stroke="#5eead4" stroke-width="1.6" filter="url(#btnGlow)" class="glow-pill"/>
    <circle cx="28" cy="28" r="15" fill="#1e293b" stroke="#475569" stroke-width="1"/>
    <path transform="translate(18, 18) scale(1.25)" fill="#ffffff" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
    <text x="53" y="24" fill="#5eead4" font-size="11.5" font-weight="700" class="sans">GitHub</text>
    <text x="53" y="41" fill="#ffffff" font-size="13.5" font-weight="800" class="sans">@${escapeXml(username)}</text>
  </g>

  <g transform="translate(446, 38)">
    <rect x="0" y="0" width="276" height="56" rx="28" fill="#06191e" stroke="#38bdf8" stroke-width="1.6" filter="url(#btnGlow)" class="glow-pill"/>
    <circle cx="28" cy="28" r="15" fill="#0a66c2" stroke="#38bdf8" stroke-opacity="0.65" stroke-width="1"/>
    <path transform="translate(19.5, 19.5) scale(1.06)" fill="#ffffff" d="M13.63 13.63h-2.37V9.92c0-.88-.02-2.02-1.23-2.02-1.23 0-1.42.96-1.42 1.96v3.77H6.24V6h2.27v1.04h.03c.32-.6 1.09-1.23 2.24-1.23 2.4 0 2.85 1.58 2.85 3.63v4.19zM3.56 4.96a1.38 1.38 0 110-2.76 1.38 1.38 0 010 2.76zm1.19 8.67H2.37V6h2.38v7.63z"/>
    <text x="53" y="24" fill="#38bdf8" font-size="11.5" font-weight="700" class="sans">LinkedIn</text>
    <text x="53" y="41" fill="#ffffff" font-size="13.5" font-weight="800" class="sans">${escapeXml(truncate(linkedinName, 24))}</text>
  </g>

  <text x="868" y="122" fill="#94a3b8" fill-opacity="0.5" font-size="11" text-anchor="end" class="sans">gitskins.com</text>
</svg>
`;
}

async function generateTechArsenalSvg(techArsenal) {
  const iconIds = techArsenal.map((t) => t.id).join(",");
  try {
    const res = await fetch(`https://skillicons.dev/icons?i=${iconIds}`, {
      headers: { "User-Agent": `${USER}-profile-sync` },
    });
    if (res.ok) {
      const svgText = await res.text();
      if (svgText.includes("<svg")) {
        return svgText;
      }
    }
  } catch {
    // Fallback to clean built-in rounded-square icons below if offline
  }

  const size = 48;
  const gap = 10;
  const totalWidth = techArsenal.length * size + (techArsenal.length - 1) * gap;
  const tiles = techArsenal
    .map((t, idx) => {
      const x = idx * (size + gap);
      return `  <g transform="translate(${x}, 0)">
    <title>${escapeXml(t.label)}</title>
    <rect x="0" y="0" width="${size}" height="${size}" rx="11" fill="${t.bg}"/>
    <text x="${size / 2}" y="30" fill="${t.fg}" font-size="14" font-weight="800" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif">${escapeXml(t.short)}</text>
  </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${size}" width="${totalWidth}" height="${size}" role="img" aria-label="Tech Arsenal">
${tiles}
</svg>
`;
}

function generateNavPillSvg({ label, value, accent = "#2dd4bf", width = 214 }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 36" width="${width}" height="36" role="img" aria-label="${escapeXml(`${label}: ${value}`)}">
  <defs>
    <linearGradient id="pBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0a3330"/>
      <stop offset="100%" stop-color="#071d24"/>
    </linearGradient>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
      .mono { font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; }
    </style>
  </defs>
  <rect x="1.5" y="1.5" width="${width - 3}" height="33" rx="16.5" fill="url(#pBg)" stroke="${accent}" stroke-opacity="0.52" stroke-width="1.2"/>
  <circle cx="16" cy="18" r="3.5" fill="${accent}"/>
  <text x="26" y="22" fill="#e2e8f0" font-size="11.5" font-weight="700" class="sans">${escapeXml(label)}</text>
  <text x="${width - 14}" y="22" fill="${accent}" font-size="11.5" font-weight="700" text-anchor="end" class="mono">${escapeXml(value)}</text>
</svg>
`;
}

function generateMarkdown({ profile, calendar }) {
  const {
    username,
    displayName,
    totalReposWorkedOn,
    publicRepos,
    totalCommits,
    prCount,
    newProjectsThisYear,
    totalStars,
    followers,
    activeProjects,
    allRepos,
    recentCommits,
    techArsenal = [],
    totalLangBytes = 0,
  } = profile;
  const { totalContributions, activeDays, busiestDay, longestStreak, currentStreak } = calendar;
  const currentYear = new Date().getUTCFullYear();
  const syncedAt = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";

  const topFour = activeProjects.slice(0, 4);
  const clickableProjectRows = [];
  for (let i = 0; i < topFour.length; i += 2) {
    const left = topFour[i];
    const right = topFour[i + 1];
    clickableProjectRows.push(
      `  <tr>
    <td width="50%" align="center">
      <a href="${left.htmlUrl}" title="Open ${escapeXml(left.fullName)} on GitHub">
        <img src="./assets/project-${i + 1}.svg" alt="${escapeXml(left.fullName)}" width="100%" />
      </a>
    </td>
    <td width="50%" align="center">
      ${
        right
          ? `<a href="${right.htmlUrl}" title="Open ${escapeXml(right.fullName)} on GitHub">
        <img src="./assets/project-${i + 2}.svg" alt="${escapeXml(right.fullName)}" width="100%" />
      </a>`
          : ""
      }
    </td>
  </tr>`
    );
  }

  const recentCommitRows = recentCommits
    .map(
      (c) =>
        `| [\`${c.sha}\`](${c.commitUrl}) | [**${c.repoFullName}**](${c.repoUrl}) | ${c.message.replace(/\|/g, "\\|")} | ${formatRelativeTime(c.date)} |`
    )
    .join("\n");

  const allRepoRows = allRepos
    .map((r) => {
      const status =
        Date.now() - new Date(r.updatedAt || 0).getTime() < 30 * 86400000
          ? "🟢 Active"
          : "🔵 Maintained";
      const summary = (r.description || r.latestCommitMsg || "GitHub repository").replace(/\|/g, "\\|");
      return `| [**${r.fullName}**](${r.htmlUrl}) | ${status} | \`${r.language || "Code"}\` | **${r.userCommitsSampled || "—"}** | ★ ${r.stars || 0} | ${formatRelativeTime(r.updatedAt)} | ${truncate(summary, 58)} |`;
    })
    .join("\n");

  return `<div id="top"></div>

<p align="center">
  <a href="https://github.com/${username}">
    <img src="./assets/hero.svg" alt="${escapeXml(displayName)} - @${username}" width="100%" />
  </a>
</p>

<p align="center">
  <a href="#the-city-i-built-this-year"><img src="./assets/nav-city.svg" alt="Contribution City" /></a>
  <a href="#population"><img src="./assets/nav-stats.svg" alt="Commits and Repos" /></a>
  <a href="#landmarks"><img src="./assets/nav-projects.svg" alt="Active Projects" /></a>
  <a href="#visit"><img src="./assets/nav-new.svg" alt="New Projects Started" /></a>
</p>

## The city I built this year

<p align="center">
  <a href="https://github.com/${username}?tab=overview&from=${currentYear}-01-01">
    <img src="./assets/contribution-city.svg" alt="Contribution City 3D Skyline" width="100%" />
  </a>
</p>

<p align="center">
  Every building is a day; taller means more contributions.
</p>

<details>
<summary><b>🔍 Interactive Skyline &amp; Live Commit Feed (Click to expand)</b></summary>

<br />

| Metric | Live Value | Details |
| :--- | :--- | :--- |
| **Yearly Contributions** | **${totalContributions}** | Commits, PRs, issues &amp; code reviews over the last 12 months |
| **Total Commits Authored** | **${totalCommits}** | Tracked across owned &amp; collaborative repositories |
| **Active Coding Days** | **${activeDays} days** | Peak day: **${busiestDay.count} contributions**${busiestDay.date ? ` on \`${busiestDay.date}\`` : ""} |
| **Coding Streaks** | **${longestStreak}d best** | Current active streak: **${currentStreak}d** |

#### ⚡ Latest Commits Across Repositories

| Commit | Repository | Summary | When |
| :--- | :--- | :--- | :--- |
${recentCommitRows || "| — | — | No public commits found yet | — |"}

</details>

## Population

<p align="center">
  <a href="https://github.com/${username}?tab=repositories">
    <img src="./assets/profile-signal.svg" alt="Profile Signal - Live GitHub Stats" width="100%" />
  </a>
</p>

<details>
<summary><b>📈 Interactive Telemetry Breakdown — Repos, Commits &amp; New Projects (Click to expand)</b></summary>

<br />

| Category | Count | Live Breakdown |
| :--- | :---: | :--- |
| **Repositories Worked On** | **${totalReposWorkedOn}** | **${publicRepos}** owned public repos + **${Math.max(0, totalReposWorkedOn - publicRepos)}** collaborative/org repos |
| **Commits Done** | **${totalCommits}** | Live commit count authored by \`@${username}\` |
| **New Projects Started (${currentYear})** | **${newProjectsThisYear}** | Repositories initialized &amp; built in ${currentYear} |
| **Pull Requests Opened** | **${prCount}** | Merged &amp; active pull requests across projects |
| **Stars &amp; Followers** | **★ ${totalStars} · 👥 ${followers}** | Community reach on GitHub |

<sub>🔄 Auto-synced: <code>${syncedAt}</code></sub>

</details>

## ⚔️ Tech Arsenal

<p align="center">
  <a href="https://github.com/${username}?tab=repositories" title="Top 6 Most Used Technologies: ${escapeXml(techArsenal.map((t) => t.label).join(", "))}">
    <img src="./assets/tech-arsenal.svg" alt="Tech Arsenal: ${escapeXml(techArsenal.map((t) => t.label).join(", "))}" height="52" />
  </a>
</p>

<details>
<summary><b>🛠️ Top 6 Most-Used Stack Breakdown (Click to expand)</b></summary>

<br />

| Rank | Technology | Used Across | Share / Role |
| :---: | :--- | :---: | :--- |
${techArsenal
  .map((t, i) => {
    const pct =
      !t.alwaysIncluded && totalLangBytes > 0 && t.bytes > 0
        ? `${Math.max(1, Math.round((t.bytes / totalLangBytes) * 100))}% of repo code`
        : t.alwaysIncluded
          ? "Core version control & CI/CD workflow"
          : "Active stack";
    const usedIn = `${t.repoCount} ${t.repoCount === 1 ? "repo" : "repos"}`;
    return `| **#${i + 1}** | **${t.label}** | ${usedIn} | ${pct} |`;
  })
  .join("\n")}

</details>

## Landmarks

<p align="center">
  <a href="https://github.com/${username}?tab=repositories">
    <img src="./assets/landmarks.svg" alt="Projects List - Current Repositories" width="100%" />
  </a>
</p>

<details open>
<summary><b>🕹️ Interactive Project Cards — Click any repository to open on GitHub</b></summary>

<br />

<table width="100%">
${clickableProjectRows.join("\n")}
</table>

</details>

<details>
<summary><b>🗂️ All ${allRepos.length} Repositories &amp; Current Work Status (Click to expand)</b></summary>

<br />

| Repository | Status | Stack | Commits | Stars | Updated | Latest Focus / Description |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- |
${allRepoRows}

</details>

## Visit

<p align="center">
  <a href="https://github.com/${username}" title="Visit GitHub @${username}">
    <img src="./assets/visit-github.svg" alt="GitHub @${username}" width="49%" />
  </a>
  <a href="${LINKEDIN_URL}" title="Visit LinkedIn - ${escapeXml(LINKEDIN_HANDLE)}">
    <img src="./assets/visit-linkedin.svg" alt="LinkedIn ${escapeXml(LINKEDIN_HANDLE)}" width="49%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/${username}"><b>GitHub</b></a> · <a href="${LINKEDIN_URL}"><b>LinkedIn</b></a> · <a href="https://github.com/${username}?tab=repositories"><b>Repositories</b></a> · <a href="#top"><b>Back to Top ↑</b></a>
</p>

<p align="center">
  <sub>${escapeXml(displayName)} · Contribution city inspired by <a href="https://www.gitskins.com">GitSkins</a> · Auto-synced via GitHub Actions</sub>
</p>
`;
}

async function main() {
  await fs.mkdir(ASSETS_DIR, { recursive: true });

  console.log(`Syncing live GitHub profile for @${USER}...`);
  const [avatarDataUri, calendar, profile] = await Promise.all([
    fetchAvatarDataUri(USER),
    fetchContributionCalendar(USER),
    fetchProfileAndProjects(USER),
  ]);

  console.log(
    `Fetched: ${calendar.totalContributions} contributions (${calendar.activeDays} active days), ` +
      `${profile.totalCommits} commits across ${profile.totalReposWorkedOn} repos, ` +
      `${profile.newProjectsThisYear} new projects started this year.`
  );

  // Clean old project-*.svg cards
  const existingFiles = await fs.readdir(ASSETS_DIR).catch(() => []);
  for (const f of existingFiles) {
    if (/^project-\d+\.svg$/.test(f)) {
      await fs.unlink(path.join(ASSETS_DIR, f));
    }
  }

  const heroSvg = generateHeroSvg({ ...profile, avatarDataUri });
  const citySvg = generateContributionCitySvg({ username: USER, calendar });
  const signalSvg = generateProfileSignalSvg({ profile, calendar });
  const landmarksSvg = generateLandmarksSvg({
    activeProjects: profile.activeProjects,
    totalCommits: profile.totalCommits,
  });
  const visitSvg = generateVisitSvg({ username: USER, linkedinName: LINKEDIN_HANDLE });
  const visitGithubSvg = generateVisitGithubSvg({ username: USER });
  const visitLinkedinSvg = generateVisitLinkedinSvg({ linkedinName: LINKEDIN_HANDLE });
  const techArsenalSvg = await generateTechArsenalSvg(profile.techArsenal);

  const currentYear = new Date().getUTCFullYear();
  const writes = [
    fs.writeFile(path.join(ASSETS_DIR, "hero.svg"), heroSvg, "utf8"),
    fs.writeFile(path.join(ASSETS_DIR, "contribution-city.svg"), citySvg, "utf8"),
    fs.writeFile(path.join(ASSETS_DIR, "profile-signal.svg"), signalSvg, "utf8"),
    fs.writeFile(path.join(ASSETS_DIR, "landmarks.svg"), landmarksSvg, "utf8"),
    fs.writeFile(path.join(ASSETS_DIR, "tech-arsenal.svg"), techArsenalSvg, "utf8"),
    fs.writeFile(path.join(ASSETS_DIR, "visit.svg"), visitSvg, "utf8"),
    fs.writeFile(path.join(ASSETS_DIR, "visit-github.svg"), visitGithubSvg, "utf8"),
    fs.writeFile(path.join(ASSETS_DIR, "visit-linkedin.svg"), visitLinkedinSvg, "utf8"),
    fs.writeFile(
      path.join(ASSETS_DIR, "nav-city.svg"),
      generateNavPillSvg({ label: "Skyline", value: `${calendar.totalContributions} contribs`, accent: "#2dd4bf", width: 206 }),
      "utf8"
    ),
    fs.writeFile(
      path.join(ASSETS_DIR, "nav-stats.svg"),
      generateNavPillSvg({ label: "Telemetry", value: `${profile.totalCommits} commits`, accent: "#38bdf8", width: 214 }),
      "utf8"
    ),
    fs.writeFile(
      path.join(ASSETS_DIR, "nav-projects.svg"),
      generateNavPillSvg({ label: "Working On", value: `${profile.activeProjects.length} active`, accent: "#a78bfa", width: 208 }),
      "utf8"
    ),
    fs.writeFile(
      path.join(ASSETS_DIR, "nav-new.svg"),
      generateNavPillSvg({ label: `Started ${currentYear}`, value: `${profile.newProjectsThisYear} repos`, accent: "#34d399", width: 212 }),
      "utf8"
    ),
  ];

  profile.activeProjects.slice(0, 4).forEach((proj, idx) => {
    const cardSvg = generateSingleProjectCardSvg(proj, idx, profile.totalCommits);
    writes.push(fs.writeFile(path.join(ASSETS_DIR, `project-${idx + 1}.svg`), cardSvg, "utf8"));
  });

  const md = generateMarkdown({ profile, calendar });
  writes.push(fs.writeFile(path.join(ROOT, "READbb.md"), md, "utf8"));
  writes.push(fs.writeFile(path.join(ROOT, "README.md"), md, "utf8"));

  await Promise.all(writes);
  console.log("Successfully generated assets/*.svg, READbb.md, and README.md!");
}

main().catch((err) => {
  console.error("Profile sync failed:", err);
  process.exit(1);
});
