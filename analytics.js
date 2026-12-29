/**
 * AAA Games Data Analytics & Market Intelligence Module
 * Computes multi-dimensional metrics, renders 6 Chart.js interactive charts,
 * populates 2 analytical data tables, and provides dataset export.
 */

let chartInstances = {};
let currentGamesData = [];

// Color Palette for Dark Glassmorphic Theme (No harsh blues, high contrast harmonious tones)
const PALETTE = {
  gold: 'rgba(245, 158, 11, 0.85)',
  goldBg: 'rgba(245, 158, 11, 0.18)',
  emerald: 'rgba(16, 185, 129, 0.85)',
  emeraldBg: 'rgba(16, 185, 129, 0.18)',
  purple: 'rgba(139, 92, 246, 0.85)',
  purpleBg: 'rgba(139, 92, 246, 0.18)',
  cyan: 'rgba(6, 182, 212, 0.85)',
  cyanBg: 'rgba(6, 182, 212, 0.18)',
  rose: 'rgba(244, 63, 94, 0.85)',
  roseBg: 'rgba(244, 63, 94, 0.18)',
  amber: 'rgba(249, 115, 22, 0.85)',
  amberBg: 'rgba(249, 115, 22, 0.18)',
  indigo: 'rgba(99, 102, 241, 0.85)',
  indigoBg: 'rgba(99, 102, 241, 0.18)',
  teal: 'rgba(20, 184, 166, 0.85)',
  tealBg: 'rgba(20, 184, 166, 0.18)',
  silver: 'rgba(226, 232, 240, 0.85)',
  silverBg: 'rgba(226, 232, 240, 0.15)',
  textDim: 'rgba(255, 255, 255, 0.55)',
  gridLine: 'rgba(255, 255, 255, 0.06)'
};

// Global Chart.js defaults
function configureChartDefaults() {
  if (typeof Chart === 'undefined') return;
  Chart.defaults.color = 'rgba(255, 255, 255, 0.65)';
  Chart.defaults.font.family = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  Chart.defaults.font.size = 11;
  Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(14, 16, 26, 0.95)';
  Chart.defaults.plugins.tooltip.borderColor = 'rgba(255, 255, 255, 0.15)';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 10;
  Chart.defaults.plugins.tooltip.titleColor = '#ffffff';
  Chart.defaults.plugins.tooltip.bodyColor = '#e2e8f0';
}

/**
 * Format raw numbers with human-friendly suffixes
 */
function formatNum(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
  return num.toLocaleString();
}

/**
 * Aggregate normalized genre data
 */
function aggregateGenreData(games) {
  const map = {};
  games.forEach(g => {
    let genre = g.genre;
    if (genre.includes('RPG') && !genre.includes('MMORPG') && !genre.includes('Tactical')) genre = 'Action RPG';
    else if (genre.includes('Action-Adventure') || genre.includes('Adventure')) genre = 'Action-Adventure';
    else if (genre.includes('FPS') || genre.includes('Shooter')) genre = 'FPS / Shooter';
    else if (genre.includes('Open World')) genre = 'Open World';
    else if (genre.includes('Survival Horror') || genre.includes('Horror')) genre = 'Survival Horror';
    else if (genre.includes('MMORPG') || genre.includes('MMO')) genre = 'MMORPG';
    else if (genre.includes('Fighting')) genre = 'Fighting';
    else if (genre.includes('Racing') || genre.includes('Sports')) genre = 'Racing / Sports';
    else if (genre.includes('Strategy') || genre.includes('RTS')) genre = 'Strategy';
    else genre = 'Action & Sandbox';

    if (!map[genre]) {
      map[genre] = {
        name: genre,
        count: 0,
        totalRating: 0,
        totalActive: 0,
        totalPeak: 0,
        topGame: g
      };
    }
    const entry = map[genre];
    entry.count++;
    entry.totalRating += g.rating || 0;
    entry.totalActive += g.activePlayers || 0;
    entry.totalPeak += g.concurrentPeak || 0;
    if (
      (g.rating || 0) > (entry.topGame.rating || 0) ||
      ((g.rating || 0) === (entry.topGame.rating || 0) && (g.activePlayers || 0) > (entry.topGame.activePlayers || 0))
    ) {
      entry.topGame = g;
    }
  });

  return Object.values(map).sort((a, b) => b.count - a.count);
}

/**
 * Update the Top KPI Cards
 */
function updateKPICards(games, genreList) {
  const totalActive = games.reduce((acc, g) => acc + (g.activePlayers || 0), 0);
  const totalPeak = games.reduce((acc, g) => acc + (g.concurrentPeak || 0), 0);
  const avgRating = games.reduce((acc, g) => acc + (g.rating || 0), 0) / (games.length || 1);

  const kpiActive = document.getElementById('kpi-active-players');
  const kpiPeak = document.getElementById('kpi-peak-players');
  const kpiRating = document.getElementById('kpi-avg-rating');
  const kpiGenres = document.getElementById('kpi-genre-count');
  const kpiSpan = document.getElementById('kpi-year-span');

  if (kpiActive) kpiActive.textContent = (totalActive / 1000000).toFixed(1) + 'M+';
  if (kpiPeak) kpiPeak.textContent = (totalPeak / 1000000).toFixed(1) + 'M+';
  if (kpiRating) kpiRating.textContent = avgRating.toFixed(2) + ' ★';
  if (kpiGenres) kpiGenres.textContent = genreList.length + ' Ecosystems';
  if (kpiSpan) {
    const years = games.map(g => g.releaseYear).filter(Boolean);
    const min = Math.min(...years);
    const max = Math.max(...years);
    kpiSpan.textContent = `${max - min + 1} Years (${min}–${max})`;
  }
}

/**
 * Render Chart 1: Genre Market Share (Doughnut)
 */
function renderGenreChart(genreList) {
  const ctx = document.getElementById('chart-genre-distribution');
  if (!ctx || typeof Chart === 'undefined') return;

  if (chartInstances.genre) chartInstances.genre.destroy();

  const labels = genreList.map(g => g.name);
  const data = genreList.map(g => g.count);
  const colors = [
    PALETTE.gold, PALETTE.emerald, PALETTE.purple, PALETTE.cyan,
    PALETTE.rose, PALETTE.amber, PALETTE.indigo, PALETTE.teal,
    PALETTE.silver, 'rgba(168, 85, 247, 0.85)'
  ];

  chartInstances.genre = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderColor: 'rgba(14, 16, 26, 0.9)',
        borderWidth: 2,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            boxWidth: 12,
            padding: 10,
            color: 'rgba(255, 255, 255, 0.75)',
            font: { size: 11 }
          }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const val = ctx.raw;
              const total = data.reduce((a, b) => a + b, 0);
              const pct = ((val / total) * 100).toFixed(1);
              return ` ${ctx.label}: ${val} titles (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

/**
 * Render Chart 2: Release Timeline & Critic Evolution (Mixed Bar + Line)
 */
function renderTimelineChart(games) {
  const ctx = document.getElementById('chart-timeline-evolution');
  if (!ctx || typeof Chart === 'undefined') return;

  if (chartInstances.timeline) chartInstances.timeline.destroy();

  const yearMap = {};
  games.forEach(g => {
    const yr = g.releaseYear;
    if (!yr) return;
    if (!yearMap[yr]) yearMap[yr] = { count: 0, totalRating: 0 };
    yearMap[yr].count++;
    yearMap[yr].totalRating += (g.rating || 0);
  });

  // Filter 2011 to current year
  const sortedYears = Object.keys(yearMap).map(Number).sort((a, b) => a - b).filter(y => y >= 2012);
  const counts = sortedYears.map(y => yearMap[y].count);
  const ratings = sortedYears.map(y => (yearMap[y].totalRating / yearMap[y].count).toFixed(2));

  chartInstances.timeline = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sortedYears,
      datasets: [
        {
          type: 'line',
          label: 'Avg Critic Score (★)',
          data: ratings,
          borderColor: PALETTE.gold,
          backgroundColor: PALETTE.goldBg,
          borderWidth: 2.5,
          pointBackgroundColor: PALETTE.gold,
          pointBorderColor: '#ffffff',
          pointRadius: 4,
          pointHoverRadius: 6,
          yAxisID: 'yRating',
          tension: 0.35
        },
        {
          type: 'bar',
          label: 'Game Releases',
          data: counts,
          backgroundColor: PALETTE.emerald,
          borderRadius: 6,
          yAxisID: 'yCount',
          maxBarThickness: 28
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: PALETTE.textDim }
        },
        yCount: {
          type: 'linear',
          position: 'left',
          grid: { color: PALETTE.gridLine },
          ticks: { color: PALETTE.textDim, precision: 0 },
          title: { display: true, text: 'Release Volume', color: PALETTE.textDim }
        },
        yRating: {
          type: 'linear',
          position: 'right',
          min: 7,
          max: 10,
          grid: { display: false },
          ticks: { color: PALETTE.gold, stepSize: 0.5 },
          title: { display: true, text: 'Avg Metascore', color: PALETTE.gold }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { boxWidth: 12, color: 'rgba(255, 255, 255, 0.75)' }
        }
      }
    }
  });
}

/**
 * Render Chart 3: Active vs Peak Traffic by Genre (Grouped Bar)
 */
function renderTrafficChart(genreList) {
  const ctx = document.getElementById('chart-active-vs-peak');
  if (!ctx || typeof Chart === 'undefined') return;

  if (chartInstances.traffic) chartInstances.traffic.destroy();

  const topGenres = genreList.slice(0, 8);
  const labels = topGenres.map(g => g.name);
  const activeData = topGenres.map(g => Math.round(g.totalActive / 1000));
  const peakData = topGenres.map(g => Math.round(g.totalPeak / 1000));

  chartInstances.traffic = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Active Players (Thousands)',
          data: activeData,
          backgroundColor: PALETTE.cyan,
          borderRadius: 6,
          maxBarThickness: 16
        },
        {
          label: 'Peak Concurrent (Thousands)',
          data: peakData,
          backgroundColor: PALETTE.purple,
          borderRadius: 6,
          maxBarThickness: 16
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      scales: {
        x: {
          grid: { color: PALETTE.gridLine },
          ticks: {
            color: PALETTE.textDim,
            callback: (val) => val >= 1000 ? (val / 1000) + 'M' : val + 'K'
          }
        },
        y: {
          grid: { display: false },
          ticks: { color: 'rgba(255, 255, 255, 0.85)' }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { boxWidth: 12, color: 'rgba(255, 255, 255, 0.75)' }
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${formatNum(ctx.raw * 1000)} players`
          }
        }
      }
    }
  });
}

/**
 * Render Chart 4: Critic Rating Score Tier Distribution
 */
function renderRatingTiersChart(games) {
  const ctx = document.getElementById('chart-rating-tiers');
  if (!ctx || typeof Chart === 'undefined') return;

  if (chartInstances.ratingTiers) chartInstances.ratingTiers.destroy();

  const tiers = {
    '9.5 - 10.0 (Masterpiece)': 0,
    '9.0 - 9.4 (Acclaimed)': 0,
    '8.5 - 8.9 (Exceptional)': 0,
    '8.0 - 8.4 (Great)': 0,
    '< 8.0 (Solid / Mixed)': 0
  };

  games.forEach(g => {
    const r = g.rating || 0;
    if (r >= 9.5) tiers['9.5 - 10.0 (Masterpiece)']++;
    else if (r >= 9.0) tiers['9.0 - 9.4 (Acclaimed)']++;
    else if (r >= 8.5) tiers['8.5 - 8.9 (Exceptional)']++;
    else if (r >= 8.0) tiers['8.0 - 8.4 (Great)']++;
    else tiers['< 8.0 (Solid / Mixed)']++;
  });

  const labels = Object.keys(tiers);
  const data = Object.values(tiers);

  chartInstances.ratingTiers = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Titles in Score Band',
        data,
        backgroundColor: [
          PALETTE.gold,
          PALETTE.emerald,
          PALETTE.teal,
          PALETTE.indigo,
          PALETTE.rose
        ],
        borderRadius: 8,
        maxBarThickness: 38
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: PALETTE.textDim, font: { size: 10 } }
        },
        y: {
          grid: { color: PALETTE.gridLine },
          ticks: { color: PALETTE.textDim, precision: 0 }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.raw} titles (${((ctx.raw / games.length) * 100).toFixed(1)}% of vault)`
          }
        }
      }
    }
  });
}

/**
 * Render Chart 5: Top 10 Most Played Titans
 */
function renderTopActiveChart(games) {
  const ctx = document.getElementById('chart-top-active-games');
  if (!ctx || typeof Chart === 'undefined') return;

  if (chartInstances.topActive) chartInstances.topActive.destroy();

  const top10 = [...games].sort((a, b) => (b.activePlayers || 0) - (a.activePlayers || 0)).slice(0, 10);
  const labels = top10.map(g => g.title);
  const data = top10.map(g => g.activePlayers);

  chartInstances.topActive = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Active Concurrents',
        data,
        backgroundColor: PALETTE.amber,
        borderRadius: 6,
        maxBarThickness: 18
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      scales: {
        x: {
          grid: { color: PALETTE.gridLine },
          ticks: {
            color: PALETTE.textDim,
            callback: (v) => formatNum(v)
          }
        },
        y: {
          grid: { display: false },
          ticks: { color: 'rgba(255, 255, 255, 0.85)', font: { size: 11 } }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` Live Active: ${formatNum(ctx.raw)} players`
          }
        }
      }
    }
  });
}

/**
 * Render Chart 6: Strategic Radar Matrix
 */
function renderRadarChart(genreList) {
  const ctx = document.getElementById('chart-strategic-radar');
  if (!ctx || typeof Chart === 'undefined') return;

  if (chartInstances.radar) chartInstances.radar.destroy();

  const top5 = genreList.slice(0, 5);
  const maxCount = Math.max(...top5.map(g => g.count));
  const maxActive = Math.max(...top5.map(g => g.totalActive));
  const maxPeak = Math.max(...top5.map(g => g.totalPeak));

  const datasets = top5.map((g, idx) => {
    const colors = [PALETTE.gold, PALETTE.emerald, PALETTE.purple, PALETTE.cyan, PALETTE.rose];
    const bgColors = [PALETTE.goldBg, PALETTE.emeraldBg, PALETTE.purpleBg, PALETTE.cyanBg, PALETTE.roseBg];

    // Normalized scores out of 100
    const volumeScore = Math.round((g.count / maxCount) * 100);
    const qualityScore = Math.round(((g.totalRating / g.count) / 10) * 100);
    const activeScore = Math.round((g.totalActive / maxActive) * 100);
    const peakScore = Math.round((g.totalPeak / maxPeak) * 100);
    const retentionScore = Math.round((g.totalActive / (g.totalPeak || 1)) * 100 * 2.5); // engagement ratio

    return {
      label: g.name,
      data: [volumeScore, qualityScore, activeScore, peakScore, Math.min(100, retentionScore)],
      borderColor: colors[idx % colors.length],
      backgroundColor: bgColors[idx % bgColors.length],
      borderWidth: 2,
      pointRadius: 3
    };
  });

  chartInstances.radar = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Catalog Volume', 'Critic Score', 'Active Traffic', 'Peak Capacity', 'Retention Index'],
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          angleLines: { color: PALETTE.gridLine },
          grid: { color: PALETTE.gridLine },
          pointLabels: {
            color: 'rgba(255, 255, 255, 0.75)',
            font: { size: 10 }
          },
          ticks: { display: false, max: 100, min: 0 }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          labels: { boxWidth: 10, color: 'rgba(255, 255, 255, 0.75)', font: { size: 10 } }
        }
      }
    }
  });
}

/**
 * Populate Table 1: Genre Strategic Matrix Table
 */
function populateGenreMatrixTable(genreList, totalGames) {
  const tbody = document.getElementById('genre-matrix-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';
  genreList.forEach(g => {
    const avgScore = (g.totalRating / g.count).toFixed(2);
    const sharePct = ((g.count / totalGames) * 100).toFixed(1);
    const retentionPct = ((g.totalActive / (g.totalPeak || 1)) * 100).toFixed(1);

    const scoreClass = avgScore >= 9.0 ? 'rating-pill gold' : avgScore >= 8.5 ? 'rating-pill green' : 'rating-pill';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <span class="genre-tag-cell">${g.name}</span>
      </td>
      <td class="font-bold">${g.count} titles</td>
      <td>
        <div class="progress-cell">
          <span>${sharePct}%</span>
          <div class="mini-bar-track"><div class="mini-bar-fill" style="width: ${sharePct * 2}%"></div></div>
        </div>
      </td>
      <td>
        <span class="${scoreClass}">★ ${avgScore}</span>
      </td>
      <td class="font-mono text-emerald">${formatNum(g.totalActive)}</td>
      <td class="font-mono">${formatNum(g.totalPeak)}</td>
      <td>
        <span class="flagship-title">${g.topGame ? g.topGame.title : '—'}</span>
      </td>
      <td>
        <span class="retention-pill">${retentionPct}%</span>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

/**
 * Populate Table 2: Top 25 Elite Power Rankings Table
 */
function populatePowerRankingsTable(games) {
  const tbody = document.getElementById('power-rankings-tbody');
  const searchInput = document.getElementById('power-rankings-search');
  const sortSelect = document.getElementById('power-rankings-sort');
  if (!tbody) return;

  const render = () => {
    const query = (searchInput?.value || '').toLowerCase().trim();
    const sortVal = sortSelect?.value || 'rating-desc';

    let list = [...games];

    if (query) {
      list = list.filter(g =>
        g.title.toLowerCase().includes(query) ||
        (g.genre && g.genre.toLowerCase().includes(query)) ||
        String(g.releaseYear).includes(query)
      );
    }

    if (sortVal === 'rating-desc') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    else if (sortVal === 'active-desc') list.sort((a, b) => (b.activePlayers || 0) - (a.activePlayers || 0));
    else if (sortVal === 'peak-desc') list.sort((a, b) => (b.concurrentPeak || 0) - (a.concurrentPeak || 0));
    else if (sortVal === 'year-desc') list.sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));
    else if (sortVal === 'title-asc') list.sort((a, b) => a.title.localeCompare(b.title));

    const top25 = list.slice(0, 25);
    tbody.innerHTML = '';

    if (top25.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 24px; color: #71717a;">No games matched ranking filter.</td></tr>`;
      return;
    }

    top25.forEach((g, idx) => {
      const rank = idx + 1;
      let medal = `<span class="rank-num">${rank}</span>`;
      if (rank === 1) medal = `<span class="medal-badge gold">🥇 1</span>`;
      else if (rank === 2) medal = `<span class="medal-badge silver">🥈 2</span>`;
      else if (rank === 3) medal = `<span class="medal-badge bronze">🥉 3</span>`;

      let badgeTag = 'Standard AAA';
      let badgeClass = 'tag-normal';
      if ((g.rating || 0) >= 9.5) {
        badgeTag = '👑 Masterpiece';
        badgeClass = 'tag-masterpiece';
      } else if ((g.activePlayers || 0) >= 400000) {
        badgeTag = '🔥 Live Titan';
        badgeClass = 'tag-titan';
      } else if ((g.concurrentPeak || 0) >= 1500000) {
        badgeTag = '⚡ Viral Peak';
        badgeClass = 'tag-viral';
      } else if (g.releaseYear <= 2015) {
        badgeTag = '💎 Timeless';
        badgeClass = 'tag-timeless';
      }

      const activeRatio = Math.min(100, Math.round(((g.activePlayers || 0) / 850000) * 100));

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="text-align: center;">${medal}</td>
        <td>
          <div class="table-game-info">
            <img class="table-thumb" src="${g.imageUrl || ''}" alt="${g.title}" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&q=80'" />
            <span class="table-game-name">${g.title}</span>
          </div>
        </td>
        <td><span class="genre-pill-table">${g.genre || 'Action'}</span></td>
        <td class="font-mono text-dim">${g.releaseYear || '—'}</td>
        <td><span class="rating-pill ${g.rating >= 9.5 ? 'gold' : g.rating >= 9.0 ? 'green' : ''}">★ ${g.rating}</span></td>
        <td>
          <div class="active-progress-cell">
            <span class="font-mono text-emerald">${formatNum(g.activePlayers || 0)}</span>
            <div class="mini-bar-track"><div class="mini-bar-fill active-fill" style="width: ${activeRatio}%"></div></div>
          </div>
        </td>
        <td class="font-mono">${formatNum(g.concurrentPeak || 0)}</td>
        <td><span class="status-tag ${badgeClass}">${badgeTag}</span></td>
      `;
      tbody.appendChild(tr);
    });
  };

  searchInput?.addEventListener('input', render);
  sortSelect?.addEventListener('change', render);
  render();
}

/**
 * Export 200 games to downloadable CSV
 */
function setupCSVExport(games) {
  const exportBtn = document.getElementById('analytics-export-csv-btn');
  if (!exportBtn) return;

  exportBtn.onclick = () => {
    if (!games || games.length === 0) return;
    const headers = ['ID', 'Title', 'Genre', 'Release Year', 'Metacritic Rating', 'Active Players', 'Peak Concurrent'];
    const rows = games.map(g => [
      `"${g.id || ''}"`,
      `"${(g.title || '').replace(/"/g, '""')}"`,
      `"${(g.genre || '').replace(/"/g, '""')}"`,
      g.releaseYear || '',
      g.rating || '',
      g.activePlayers || '',
      g.concurrentPeak || ''
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `aaa_games_analytics_200.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
}

/**
 * Public initialization function
 */
export function initAnalytics(games) {
  if (!games || games.length === 0) return;
  currentGamesData = games;
  configureChartDefaults();

  const genreList = aggregateGenreData(games);

  updateKPICards(games, genreList);
  renderGenreChart(genreList);
  renderTimelineChart(games);
  renderTrafficChart(genreList);
  renderRatingTiersChart(games);
  renderTopActiveChart(games);
  renderRadarChart(genreList);

  populateGenreMatrixTable(genreList, games.length);
  populatePowerRankingsTable(games);
  setupCSVExport(games);

  // Hook Refresh Button
  const refreshBtn = document.getElementById('analytics-refresh-btn');
  if (refreshBtn) {
    refreshBtn.onclick = () => {
      initAnalytics(currentGamesData);
      refreshBtn.classList.add('spinning');
      setTimeout(() => refreshBtn.classList.remove('spinning'), 600);
    };
  }
}

// Make accessible to window
if (typeof window !== 'undefined') {
  window.renderAnalytics = initAnalytics;
}
