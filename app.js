(() => {
  'use strict';

  const STORAGE_KEY = 'copa_de_jogos_static_v2';
  const ADMIN_PASS_KEY = 'copa_de_jogos_admin_pass_v2';
  const ROLE_SESSION_KEY = 'copa_de_jogos_role_v2';
  const DEFAULT_ADMIN_PASS = 'admin123';

  const SUPABASE_URL = 'https://augtilvwfxjcmawlbmjj.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Ab-zcny0GryhF0cAAX1iRg_LvTWCLwu';
  const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
  let lastLocalSaveAt = 0;
  let syncStatus = sb ? 'synced' : 'local'; // 'saving' | 'synced' | 'error' | 'local'
  let pendingCloudSaves = 0;

  window.addEventListener('beforeunload', (e) => {
    if (pendingCloudSaves > 0) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  function updateSyncBadgeDOM() {
    const el = document.getElementById('cloud-sync-pill');
    if (!el) return;
    if (syncStatus === 'saving') {
      el.className = 'pill pill-amber';
      el.textContent = 'Salvando...';
    } else if (syncStatus === 'synced') {
      el.className = 'pill pill-accent';
      el.textContent = 'Salvo na nuvem';
    } else if (syncStatus === 'error') {
      el.className = 'pill';
      el.style.color = '#fca5a5';
      el.style.borderColor = 'rgba(239,68,68,0.4)';
      el.textContent = 'Erro ao salvar';
    } else {
      el.className = 'pill';
      el.textContent = 'Local';
    }
  }

  // Crisp inline SVG icons (no emojis)
  const SVG = {
    trophy: '<svg class="icon" viewBox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    users: '<svg class="icon" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    shield: '<svg class="icon" viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>',
    eye: '<svg class="icon" viewBox="0 0 24 24"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>',
    plus: '<svg class="icon" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    trash: '<svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
    download: '<svg class="icon" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
    upload: '<svg class="icon" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>',
    back: '<svg class="icon" viewBox="0 0 24 24"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>',
    shuffle: '<svg class="icon" viewBox="0 0 24 24"><path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/></svg>',
    rotate: '<svg class="icon" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    lock: '<svg class="icon" viewBox="0 0 24 24"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    check: '<svg class="icon" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
    x: '<svg class="icon" viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    up: '<svg class="icon" viewBox="0 0 24 24"><path d="m18 15-6-6-6 6"/></svg>',
    down: '<svg class="icon" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
    edit: '<svg class="icon" viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    info: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    grip: '<svg class="icon" viewBox="0 0 24 24"><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></svg>',
    left: '<svg class="icon" viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg class="icon" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
    link: '<svg class="icon" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  };

  function slugify(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'gincana';
  }

  // Base path detection (e.g. "/gincana/" on GitHub Pages, "/" on localhost)
  const BASE_PATH = (() => {
    const p = window.location.pathname;
    if (p.endsWith('/index.html')) return p.slice(0, -10);
    const segs = p.split('/').filter(Boolean);
    if (window.location.hostname.endsWith('github.io') && segs.length >= 1) {
      return '/' + segs[0] + '/';
    }
    return '/';
  })();

  function getSlugFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const pParam = params.get('p');
    if (pParam) return slugify(decodeURIComponent(pParam));

    const path = window.location.pathname;
    if (path.startsWith(BASE_PATH)) {
      const rest = path.slice(BASE_PATH.length).replace(/^\/+|\/+$/g, '');
      if (rest && rest !== 'index.html') return slugify(decodeURIComponent(rest));
    }
    if (window.location.hash && window.location.hash.length > 1) {
      return slugify(decodeURIComponent(window.location.hash.slice(1)));
    }
    return null;
  }

  function updateBrowserUrl(cup, replace = false) {
    if (window.location.protocol === 'file:') return;
    const targetUrl = cup ? BASE_PATH + slugify(cup.name) : BASE_PATH;
    if (window.location.pathname + window.location.search !== targetUrl) {
      if (replace) window.history.replaceState(null, '', targetUrl);
      else window.history.pushState(null, '', targetUrl);
    }
  }

  function getCupShareUrl(cup) {
    if (window.location.protocol === 'file:') return window.location.href;
    return window.location.origin + BASE_PATH + slugify(cup.name);
  }

  let state = {
    role: sessionStorage.getItem(ROLE_SESSION_KEY) || null,
    showAdminPassInput: false,
    loginError: '',
    tournaments: loadTournaments(),
    selectedId: null,
    pendingSlug: getSlugFromUrl(),
    activeTab: 'overview',
    groupRoundView: {},
    koDraw: null, // interactive Champions League pot draw state
  };

  function syncSelectionFromSlug(replaceUrl = true) {
    if (!state.pendingSlug) return;
    const match = state.tournaments.find((t) => slugify(t.name) === state.pendingSlug);
    if (match) {
      state.selectedId = match.id;
      if (match.stage === 'knockout') state.activeTab = 'knockout';
      else if (match.stage === 'groups') state.activeTab = 'groups';
      else if (match.stage === 'draw') state.activeTab = 'draw';
      else state.activeTab = 'overview';
      updateBrowserUrl(match, replaceUrl);
      state.pendingSlug = null;
    }
  }

  syncSelectionFromSlug(true);

  window.addEventListener('popstate', () => {
    const slug = getSlugFromUrl();
    if (!slug) {
      state.selectedId = null;
      state.pendingSlug = null;
      render();
      return;
    }
    const match = state.tournaments.find((t) => slugify(t.name) === slug);
    if (match) {
      state.selectedId = match.id;
      state.pendingSlug = null;
      render();
    }
  });

  function getAdminPass() {
    return localStorage.getItem(ADMIN_PASS_KEY) || DEFAULT_ADMIN_PASS;
  }

  function loadTournaments() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTournaments(notifySaved = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tournaments));
    } catch (e) {
      console.error(e);
    }
    if (!sb) return Promise.resolve(true);

    lastLocalSaveAt = Date.now();
    pendingCloudSaves++;
    syncStatus = 'saving';
    updateSyncBadgeDOM();

    return sb
      .from('gincana_state')
      .upsert({
        id: 'main',
        data: state.tournaments,
        updated_at: new Date().toISOString(),
      })
      .then(({ error }) => {
        pendingCloudSaves = Math.max(0, pendingCloudSaves - 1);
        if (error) {
          console.error('Supabase save error:', error);
          syncStatus = 'error';
          updateSyncBadgeDOM();
          showToast('Erro ao salvar na nuvem', true);
          return false;
        }
        if (pendingCloudSaves === 0) {
          syncStatus = 'synced';
          updateSyncBadgeDOM();
        }
        if (notifySaved) showToast('Salvo na nuvem');
        return true;
      })
      .catch((err) => {
        pendingCloudSaves = Math.max(0, pendingCloudSaves - 1);
        console.error('Supabase network error:', err);
        syncStatus = 'error';
        updateSyncBadgeDOM();
        showToast('Sem conexão — não salvo na nuvem', true);
        return false;
      });
  }

  async function initCloudSync() {
    if (!sb) return;
    try {
      const { data, error } = await sb
        .from('gincana_state')
        .select('data')
        .eq('id', 'main')
        .single();

      if (!error && data && Array.isArray(data.data)) {
        if (data.data.length > 0) {
          state.tournaments = data.data;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tournaments));
          if (state.pendingSlug) {
            syncSelectionFromSlug(true);
          } else if (state.selectedId && !state.tournaments.some((t) => t.id === state.selectedId)) {
            state.selectedId = null;
            updateBrowserUrl(null, true);
          }
          render();
        } else if (state.tournaments.length > 0) {
          // Migrate existing local tournaments to cloud on first connection
          saveTournaments();
        }
      }

      sb.channel('gincana-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'gincana_state', filter: 'id=eq.main' },
          (payload) => {
            // Skip echo right after our own write
            if (Date.now() - lastLocalSaveAt < 1200) return;
            const next = payload?.new?.data;
            if (Array.isArray(next)) {
              state.tournaments = next;
              localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tournaments));
              if (state.selectedId && !state.tournaments.some((t) => t.id === state.selectedId)) {
                state.selectedId = null;
              }
              render();
            }
          }
        )
        .subscribe();
    } catch (err) {
      console.error('Supabase init error:', err);
    }
  }

  function genId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(val) {
    const n = Number(val) || 0;
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function showToast(text, isErr = false) {
    const root = document.getElementById('toast-root');
    root.innerHTML = `<div class="toast ${isErr ? 'err' : ''}">${esc(text)}</div>`;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => { root.innerHTML = ''; }, 3000);
  }

  // --- Adaptive Math Engine ---
  function isPowerOfTwo(n) {
    return n >= 4 && (n & (n - 1)) === 0;
  }

  function isPrime(n) {
    if (n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    for (let i = 3; i * i <= n; i += 2) {
      if (n % i === 0) return false;
    }
    return true;
  }

  function getPhaseName(count) {
    switch (count) {
      case 2: return 'Final';
      case 4: return 'Semifinal';
      case 8: return 'Quartas';
      case 16: return 'Oitavas';
      case 32: return '16-avos';
      default: return `Fase de ${count}`;
    }
  }

  function computeRules(n, matchMode, groupRoundsCount, groupRoundLayout = 'groups') {
    const isValid = n >= 3;
    const prime = isPrime(n);
    const directKnockout = isPowerOfTwo(n);
    const isGeneralTable = matchMode === 'group_round' && groupRoundLayout === 'general';

    if (!isValid) {
      return {
        n, isValid: false, isPrime: prime, directKnockout: false, isGeneralTable: false,
        groupCount: 0, groupSizes: [], qualifiersCount: 0,
        guaranteedPerGroup: 0, wildcardCount: 0,
        startingPhaseName: '-', totalGroupMatches: 0,
      };
    }

    if (directKnockout) {
      return {
        n, isValid: true, isPrime: false, directKnockout: true, isGeneralTable: false,
        groupCount: 0, groupSizes: [], qualifiersCount: n,
        guaranteedPerGroup: 0, wildcardCount: 0,
        startingPhaseName: getPhaseName(n), totalGroupMatches: 0,
      };
    }

    let groupSizes;
    if (isGeneralTable || n <= 5) {
      groupSizes = [n];
    } else {
      const g = Math.ceil(n / 4);
      const base = Math.floor(n / g);
      const rem = n % g;
      groupSizes = [];
      for (let i = 0; i < g; i++) groupSizes.push(i < rem ? base + 1 : base);
    }

    const groupCount = groupSizes.length;
    let k = 2;
    while (k * 2 < n) k *= 2;
    if (k < groupCount) {
      let p = 2;
      while (p < groupCount) p *= 2;
      k = Math.min(p, n);
    }

    const guaranteedPerGroup = Math.floor(k / groupCount);
    const wildcardCount = k - guaranteedPerGroup * groupCount;
    const totalGroupMatches = groupSizes.reduce((acc, sz) => {
      if (matchMode === '1v1') return acc + (sz * (sz - 1)) / 2;
      return acc + Math.max(1, groupRoundsCount || 1);
    }, 0);

    return {
      n, isValid: true, isPrime: prime, directKnockout: false, isGeneralTable,
      groupCount, groupSizes, qualifiersCount: k,
      guaranteedPerGroup, wildcardCount,
      startingPhaseName: getPhaseName(k), totalGroupMatches,
    };
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function calculateMatchTotal(scores, metrics) {
    if (!scores) return 0;
    const included = metrics.filter((m) => m.includeInTotal);
    const active = included.length > 0 ? included : metrics;
    return active.reduce((sum, m) => sum + (Number(scores[m.id]) || 0), 0);
  }

  function getTiebreakerLabel(tb, metrics, scoringSystem) {
    if (tb === 'table_points') return scoringSystem === 'cumulative' ? 'Soma de pontos' : 'Pontos na tabela';
    if (tb === 'head_to_head') return 'Confronto direto';
    if (tb === 'average_or_diff') return 'Saldo e média';
    if (tb === 'random_draw') return 'Sorteio';
    if (tb.startsWith('metric:')) {
      const mid = tb.slice(7);
      const m = metrics.find((x) => x.id === mid);
      return m ? m.name : 'Métrica';
    }
    return tb;
  }

  function generateRoundRobin(group) {
    const list = [...group.participantIds];
    if (list.length % 2 !== 0) list.push(null);
    const rounds = list.length - 1;
    const half = list.length / 2;
    const matches = [];
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < half; i++) {
        const p1 = list[i];
        const p2 = list[list.length - 1 - i];
        if (p1 && p2) {
          matches.push({
            id: genId('gm'),
            groupId: group.id,
            roundNumber: r + 1,
            participantIds: [p1, p2],
            scores: {},
            completed: false,
          });
        }
      }
      const last = list.pop();
      list.splice(1, 0, last);
    }
    return matches;
  }

  function generateGroupRounds(group, count) {
    const matches = [];
    for (let r = 1; r <= Math.max(1, count || 1); r++) {
      matches.push({
        id: genId('gm'),
        groupId: group.id,
        roundNumber: r,
        participantIds: [...group.participantIds],
        scores: {},
        completed: false,
      });
    }
    return matches;
  }

  function buildBracketSeedOrder(k) {
    let order = [0, 1];
    while (order.length < k) {
      const nextSize = order.length * 2;
      const next = [];
      for (const s of order) {
        next.push(s);
        next.push(nextSize - 1 - s);
      }
      order = next;
    }
    return order;
  }

  function performDraw(t) {
    const rules = computeRules(t.participants.length, t.matchMode, t.groupRoundsCount, t.groupRoundLayout);
    if (!rules.isValid) return t;

    const shuffled = shuffle(t.participants).map((p) => ({
      ...p,
      drawSeed: Math.random(),
    }));

    if (rules.directKnockout) {
      const k = shuffled.length;
      const totalRounds = Math.log2(k);
      const km = [];
      for (let i = 0; i < k; i += 2) {
        km.push({
          id: genId('km'),
          roundIndex: 0,
          matchIndex: i / 2,
          participantAId: shuffled[i].id,
          participantBId: shuffled[i + 1].id,
          scores: {},
          winnerId: null,
          completed: false,
        });
      }
      for (let r = 1; r < totalRounds; r++) {
        const mCount = k / Math.pow(2, r + 1);
        for (let m = 0; m < mCount; m++) {
          km.push({
            id: genId('km'),
            roundIndex: r,
            matchIndex: m,
            participantAId: null,
            participantBId: null,
            scores: {},
            winnerId: null,
            completed: false,
          });
        }
      }
      return {
        ...t,
        participants: shuffled,
        groups: [],
        groupMatches: [],
        knockoutMatches: km,
        drawDone: true,
        championId: null,
      };
    }

    const groups = [];
    let cursor = 0;
    rules.groupSizes.forEach((sz, idx) => {
      const letter = String.fromCharCode(65 + idx);
      const slice = shuffled.slice(cursor, cursor + sz);
      cursor += sz;
      groups.push({
        id: rules.isGeneralTable ? 'group_geral' : `group_${letter.toLowerCase()}`,
        name: rules.isGeneralTable
          ? 'Tabela Geral'
          : (rules.groupSizes.length === 1 ? 'Grupo Único' : `Grupo ${letter}`),
        participantIds: slice.map((p) => p.id),
      });
    });

    const groupMatches = [];
    groups.forEach((g) => {
      if (t.matchMode === '1v1') groupMatches.push(...generateRoundRobin(g));
      else groupMatches.push(...generateGroupRounds(g, t.groupRoundsCount));
    });

    return {
      ...t,
      participants: shuffled,
      groups,
      groupMatches,
      knockoutMatches: [],
      drawDone: true,
      championId: null,
    };
  }

  function compareHeadToHead(aId, bId, matches, metrics) {
    let sA = 0, sB = 0;
    for (const m of matches) {
      if (!m.completed) continue;
      if (m.participantIds.includes(aId) && m.participantIds.includes(bId)) {
        const tA = calculateMatchTotal(m.scores[aId], metrics);
        const tB = calculateMatchTotal(m.scores[bId], metrics);
        if (tA > tB) sA++;
        else if (tB > tA) sB++;
      }
    }
    return sB - sA;
  }

  function compareStandings(a, b, t, crossGroup) {
    if (crossGroup) {
      const d = b.avgTablePoints - a.avgTablePoints;
      if (Math.abs(d) > 1e-9) return d;
    }
    for (const c of t.tiebreakers) {
      if (c === 'table_points') {
        const d = crossGroup ? b.avgTablePoints - a.avgTablePoints : b.tablePoints - a.tablePoints;
        if (Math.abs(d) > 1e-9) return d;
      } else if (c.startsWith('metric:')) {
        const mid = c.slice(7);
        const vA = crossGroup ? a.metricAverages[mid] || 0 : a.metricTotals[mid] || 0;
        const vB = crossGroup ? b.metricAverages[mid] || 0 : b.metricTotals[mid] || 0;
        const d = vB - vA;
        if (Math.abs(d) > 1e-9) return d;
      } else if (c === 'head_to_head' && !crossGroup && a.groupId === b.groupId) {
        const h = compareHeadToHead(a.participantId, b.participantId, t.groupMatches, t.metrics);
        if (h !== 0) return h;
      } else if (c === 'average_or_diff') {
        const d = crossGroup
          ? b.avgMatchScore - a.avgMatchScore
          : b.scoreDiff - a.scoreDiff || b.avgMatchScore - a.avgMatchScore;
        if (Math.abs(d) > 1e-9) return d;
      } else if (c === 'random_draw') {
        const d = b.drawSeed - a.drawSeed;
        if (Math.abs(d) > 1e-9) return d;
      }
    }
    return b.drawSeed - a.drawSeed || a.participantName.localeCompare(b.participantName);
  }

  function computeGroupStandings(t) {
    const pMap = new Map(t.participants.map((p) => [p.id, p]));
    const rules = computeRules(t.participants.length, t.matchMode, t.groupRoundsCount, t.groupRoundLayout);
    const byGroup = {};
    const allRows = [];

    for (const g of t.groups) {
      const rMap = new Map();
      for (const pid of g.participantIds) {
        const p = pMap.get(pid);
        if (!p) continue;
        const metricTotals = {};
        const metricAverages = {};
        t.metrics.forEach((m) => { metricTotals[m.id] = 0; metricAverages[m.id] = 0; });
        rMap.set(pid, {
          participantId: pid,
          participantName: p.name,
          groupId: g.id,
          groupName: g.name,
          played: 0, wins: 0, draws: 0, losses: 0,
          tablePoints: 0, avgTablePoints: 0,
          totalMatchScore: 0, avgMatchScore: 0, scoreDiff: 0,
          metricTotals, metricAverages,
          rankInGroup: 1, qualified: false, qualificationType: null,
          disqualified: Boolean(p.disqualified),
          drawSeed: p.drawSeed,
        });
      }

      const matches = t.groupMatches.filter((m) => m.groupId === g.id);
      for (const m of matches) {
        if (t.matchMode === '1v1' && m.participantIds.length === 2) {
          if (!m.completed) continue;
          const [pA, pB] = m.participantIds;
          const rA = rMap.get(pA), rB = rMap.get(pB);
          if (!rA || !rB) continue;
          const sA = calculateMatchTotal(m.scores[pA], t.metrics);
          const sB = calculateMatchTotal(m.scores[pB], t.metrics);
          rA.played++; rB.played++;
          rA.totalMatchScore += sA; rB.totalMatchScore += sB;
          rA.scoreDiff += sA - sB; rB.scoreDiff += sB - sA;
          t.metrics.forEach((met) => {
            rA.metricTotals[met.id] += Number(m.scores[pA]?.[met.id]) || 0;
            rB.metricTotals[met.id] += Number(m.scores[pB]?.[met.id]) || 0;
          });
          if (sA > sB) {
            rA.wins++; rB.losses++;
            if (t.scoring.system === 'result') { rA.tablePoints += t.scoring.winPoints; rB.tablePoints += t.scoring.lossPoints; }
          } else if (sB > sA) {
            rB.wins++; rA.losses++;
            if (t.scoring.system === 'result') { rB.tablePoints += t.scoring.winPoints; rA.tablePoints += t.scoring.lossPoints; }
          } else {
            rA.draws++; rB.draws++;
            if (t.scoring.system === 'result') {
              const dp = t.scoring.allowDraw ? t.scoring.drawPoints : 0;
              rA.tablePoints += dp; rB.tablePoints += dp;
            }
          }
          if (t.scoring.system === 'cumulative') {
            rA.tablePoints += sA; rB.tablePoints += sB;
          }
        } else {
          // Include scored participants even on partially saved rounds
          const scoredIds = m.participantIds.filter((pid) => m.scores && m.scores[pid] !== undefined);
          if (!scoredIds.length) continue;
          const totals = scoredIds.map((pid) => ({
            pid,
            total: calculateMatchTotal(m.scores[pid], t.metrics),
          }));
          const maxS = Math.max(...totals.map((x) => x.total));
          const topCnt = totals.filter((x) => x.total === maxS).length;
          const avgR = totals.reduce((s, x) => s + x.total, 0) / Math.max(1, totals.length);
          for (const { pid, total } of totals) {
            const row = rMap.get(pid);
            if (!row) continue;
            row.played++;
            row.totalMatchScore += total;
            row.scoreDiff += total - avgR;
            t.metrics.forEach((met) => {
              row.metricTotals[met.id] += Number(m.scores[pid]?.[met.id]) || 0;
            });
            if (m.completed) {
              if (total === maxS && topCnt === 1) {
                row.wins++;
                if (t.scoring.system === 'result') row.tablePoints += t.scoring.winPoints;
              } else if (total === maxS && topCnt > 1) {
                row.draws++;
                if (t.scoring.system === 'result') row.tablePoints += t.scoring.allowDraw ? t.scoring.drawPoints : t.scoring.winPoints;
              } else {
                row.losses++;
                if (t.scoring.system === 'result') row.tablePoints += t.scoring.lossPoints;
              }
            }
            if (t.scoring.system === 'cumulative') row.tablePoints += total;
          }
        }
      }

      const rows = Array.from(rMap.values()).map((r) => {
        const mAvgs = {};
        t.metrics.forEach((m) => { mAvgs[m.id] = r.played > 0 ? r.metricTotals[m.id] / r.played : 0; });
        return {
          ...r,
          avgTablePoints: r.played > 0 ? r.tablePoints / r.played : 0,
          avgMatchScore: r.played > 0 ? r.totalMatchScore / r.played : 0,
          metricAverages: mAvgs,
        };
      });

      rows.sort((a, b) => compareStandings(a, b, t, false));
      rows.forEach((r, idx) => { r.rankInGroup = idx + 1; });
      byGroup[g.id] = rows;
      allRows.push(...rows);
    }

    const direct = [];
    const wcPool = [];
    if (rules.isValid && !rules.directKnockout) {
      for (const g of t.groups) {
        const eligible = (byGroup[g.id] || []).filter((row) => !row.disqualified);
        eligible.forEach((row, idx) => {
          if (idx < rules.guaranteedPerGroup) {
            row.qualified = true;
            row.qualificationType = 'direct';
            direct.push(row);
          } else if (idx === rules.guaranteedPerGroup) {
            wcPool.push(row);
          }
        });
      }
      wcPool.sort((a, b) => compareStandings(a, b, t, true));
      const selectedWc = wcPool.slice(0, rules.wildcardCount);
      selectedWc.forEach((w) => { w.qualified = true; w.qualificationType = 'wildcard'; });

      const qualifiedOrdered = [...direct, ...selectedWc].sort((a, b) => {
        if (a.rankInGroup !== b.rankInGroup) return a.rankInGroup - b.rankInGroup;
        return compareStandings(a, b, t, true);
      });
      return { byGroup, allRows, qualifiedOrdered };
    }

    return { byGroup, allRows, qualifiedOrdered: [] };
  }

  function getKnockoutPots(t) {
    const { qualifiedOrdered } = computeGroupStandings(t);
    const k = qualifiedOrdered.length;
    const half = Math.floor(k / 2);
    return {
      pot1: qualifiedOrdered.slice(0, half),
      pot2: qualifiedOrdered.slice(half, half * 2),
      total: half * 2,
    };
  }

  function buildKnockoutFromPairs(pairs, t) {
    const k = pairs.length * 2;
    const totalRounds = Math.log2(k);
    const matches = [];
    pairs.forEach(([a, b], idx) => {
      const labelA = t.groups.length === 1 ? `${a.rankInGroup}º` : `${a.rankInGroup}º ${a.groupName}`;
      const labelB = t.groups.length === 1 ? `${b.rankInGroup}º` : `${b.rankInGroup}º ${b.groupName}`;
      matches.push({
        id: genId('km'),
        roundIndex: 0,
        matchIndex: idx,
        participantAId: a.participantId,
        participantBId: b.participantId,
        seedLabelA: labelA,
        seedLabelB: labelB,
        scores: {},
        winnerId: null,
        completed: false,
      });
    });

    for (let r = 1; r < totalRounds; r++) {
      const mCount = k / Math.pow(2, r + 1);
      for (let m = 0; m < mCount; m++) {
        matches.push({
          id: genId('km'),
          roundIndex: r,
          matchIndex: m,
          participantAId: null,
          participantBId: null,
          scores: {},
          winnerId: null,
          completed: false,
        });
      }
    }
    return matches;
  }

  function startInteractiveKoDraw(t) {
    const { pot1, pot2 } = getKnockoutPots(t);
    if (pot1.length === 0 || pot2.length === 0) return;
    if (pot1.length === 1 && pot2.length === 1) {
      // Final only (K=2): no pot draw needed
      const matches = buildKnockoutFromPairs([[pot1[0], pot2[0]]], t);
      updateTournament(t.id, (cup) => ({ ...cup, knockoutMatches: matches, stage: 'knockout', championId: null }), true);
      state.activeTab = 'knockout';
      render();
      return;
    }

    state.koDraw = {
      cupId: t.id,
      pot1Remaining: [...pot1],
      pot2Remaining: [...pot2],
      slots: Array.from({ length: pot1.length }, () => ({ a: null, b: null })),
      currentSlot: 0,
      nextPot: 1, // 1 or 2
      isSpinning: false,
      lastRevealed: null, // { name, pot, slotIndex }
      done: false,
    };
    state.activeTab = 'knockout';
    render();
  }

  function drawNextKoBall(t) {
    const d = state.koDraw;
    if (!d || d.cupId !== t.id || d.isSpinning || d.done) return;

    d.isSpinning = true;
    d.lastRevealed = null;
    render();

    setTimeout(() => {
      if (!state.koDraw || state.koDraw.cupId !== t.id) return;
      const cur = state.koDraw;
      if (cur.nextPot === 1) {
        const idx = Math.floor(Math.random() * cur.pot1Remaining.length);
        const picked = cur.pot1Remaining.splice(idx, 1)[0];
        cur.slots[cur.currentSlot].a = picked;
        cur.lastRevealed = { name: picked.participantName, pot: 1, slotIndex: cur.currentSlot };
        cur.nextPot = 2;
      } else {
        const opponentA = cur.slots[cur.currentSlot].a;
        let candidates = cur.pot2Remaining;
        // Avoid same-group rematch in round 1 when possible
        if (t.groups.length > 1 && opponentA) {
          const diffGroup = candidates.filter((c) => c.groupId !== opponentA.groupId);
          if (diffGroup.length > 0) candidates = diffGroup;
        }
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        const remIdx = cur.pot2Remaining.findIndex((x) => x.participantId === chosen.participantId);
        cur.pot2Remaining.splice(remIdx, 1);
        cur.slots[cur.currentSlot].b = chosen;
        cur.lastRevealed = { name: chosen.participantName, pot: 2, slotIndex: cur.currentSlot };
        cur.currentSlot += 1;
        cur.nextPot = 1;
        if (cur.currentSlot >= cur.slots.length) {
          cur.done = true;
        }
      }
      cur.isSpinning = false;
      render();
    }, 1050);
  }

  function confirmKoDraw(t) {
    const d = state.koDraw;
    if (!d || d.cupId !== t.id || !d.done) return;
    const pairs = d.slots.map((s) => [s.a, s.b]);
    const matches = buildKnockoutFromPairs(pairs, t);
    state.koDraw = null;
    updateTournament(
      t.id,
      (cup) => ({
        ...cup,
        knockoutMatches: matches,
        stage: 'knockout',
        championId: null,
      }),
      true
    );
  }

  function resolveKnockoutWinner(match, t) {
    const pA = match.participantAId;
    const pB = match.participantBId;
    const totA = calculateMatchTotal(match.scores[pA], t.metrics);
    const totB = calculateMatchTotal(match.scores[pB], t.metrics);

    if (totA > totB) return { winnerId: pA, decidedBy: '' };
    if (totB > totA) return { winnerId: pB, decidedBy: '' };

    for (const c of t.tiebreakers) {
      if (c.startsWith('metric:')) {
        const mid = c.slice(7);
        const vA = Number(match.scores[pA]?.[mid]) || 0;
        const vB = Number(match.scores[pB]?.[mid]) || 0;
        if (vA !== vB) {
          const m = t.metrics.find((x) => x.id === mid);
          return { winnerId: vA > vB ? pA : pB, decidedBy: m ? m.name : 'Métrica' };
        }
      }
    }

    const partA = t.participants.find((p) => p.id === pA);
    const partB = t.participants.find((p) => p.id === pB);
    return {
      winnerId: (partA?.drawSeed ?? 0) >= (partB?.drawSeed ?? 0) ? pA : pB,
      decidedBy: 'Sorteio',
    };
  }

  function resetDownstream(matches, match) {
    match.completed = false;
    match.scores = {};
    match.winnerId = null;
    match.decidedBy = null;
    const next = matches.find(
      (m) => m.roundIndex === match.roundIndex + 1 && m.matchIndex === Math.floor(match.matchIndex / 2)
    );
    if (next) {
      if (match.matchIndex % 2 === 0) next.participantAId = null;
      else next.participantBId = null;
      resetDownstream(matches, next);
    }
  }

  function saveKnockoutScore(t, matchId, scores) {
    const matches = t.knockoutMatches.map((m) => ({ ...m }));
    const target = matches.find((m) => m.id === matchId);
    if (!target || !target.participantAId || !target.participantBId) return t;

    target.scores = scores;
    const bothScored = scores[target.participantAId] !== undefined && scores[target.participantBId] !== undefined;
    if (!bothScored) {
      target.completed = false;
      target.winnerId = null;
      target.decidedBy = null;
      return { ...t, knockoutMatches: matches };
    }

    target.completed = true;
    const { winnerId, decidedBy } = resolveKnockoutWinner(target, t);
    target.winnerId = winnerId;
    target.decidedBy = decidedBy;

    const maxRound = Math.max(...matches.map((m) => m.roundIndex));
    if (target.roundIndex === maxRound) {
      return { ...t, knockoutMatches: matches, championId: winnerId };
    }

    const next = matches.find(
      (m) => m.roundIndex === target.roundIndex + 1 && m.matchIndex === Math.floor(target.matchIndex / 2)
    );
    if (next) {
      const isA = target.matchIndex % 2 === 0;
      const prev = isA ? next.participantAId : next.participantBId;
      if (isA) next.participantAId = winnerId;
      else next.participantBId = winnerId;
      if (prev && prev !== winnerId && next.completed) {
        resetDownstream(matches, next);
      }
    }

    const finalM = matches.find((m) => m.roundIndex === maxRound);
    return {
      ...t,
      knockoutMatches: matches,
      championId: finalM?.completed ? finalM.winnerId : null,
    };
  }

  function isAdmin() { return state.role === 'admin'; }
  function getSelected() { return state.tournaments.find((t) => t.id === state.selectedId) || null; }
  function hasAnyResultSaved(t) {
    const hasGroup = (t.groupMatches || []).some((m) => m.completed || Object.keys(m.scores || {}).length > 0);
    const hasKo = (t.knockoutMatches || []).some((m) => m.completed || Object.keys(m.scores || {}).length > 0);
    return hasGroup || hasKo;
  }

  function updateTournament(id, fn, notifySaved = false) {
    state.tournaments = state.tournaments.map((t) => (t.id === id ? fn(t) : t));
    const savePromise = saveTournaments(notifySaved);
    render();
    return savePromise;
  }

  function getStatusInfo(t) {
    if (t.championId) return { label: 'Finalizada', cls: 'pill-amber' };
    if (t.stage === 'knockout') return { label: 'Mata-Mata', cls: 'pill-accent' };
    if (t.stage === 'groups') return { label: 'Grupos', cls: 'pill-accent' };
    if (t.stage === 'draw') return { label: 'Sorteio', cls: 'pill-amber' };
    return { label: 'Inscrições', cls: '' };
  }

  // --- Modals ---
  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }

  function openCreateModal(existing = null) {
    const isEdit = Boolean(existing);
    let draft = isEdit
      ? {
          name: existing.name,
          nameErr: '',
          matchMode: existing.matchMode || '1v1',
          groupRoundsCount: existing.groupRoundsCount || 3,
          groupRoundLayout: existing.groupRoundLayout || 'groups',
          metrics: (existing.metrics || []).map((m) => ({ ...m })),
          scoringSystem: existing.scoring?.system || 'result',
          winPoints: existing.scoring?.winPoints ?? 3,
          drawPoints: existing.scoring?.drawPoints ?? 1,
          lossPoints: existing.scoring?.lossPoints ?? 0,
          tiebreakers: [...(existing.tiebreakers || ['table_points', 'head_to_head', 'average_or_diff', 'random_draw'])],
          tiebreakersOpen: false,
          showModeInfo: false,
        }
      : {
          name: '',
          nameErr: '',
          matchMode: '1v1',
          metrics: [{ id: 'metric_default', name: 'Pontos', includeInTotal: true }],
          scoringSystem: 'result',
          winPoints: 3,
          drawPoints: 1,
          lossPoints: 0,
          tiebreakers: ['table_points', 'head_to_head', 'average_or_diff', 'random_draw'],
          tiebreakersOpen: false,
          showModeInfo: false,
        };
    let draggedIdx = null;

    function renderModal() {
      const root = document.getElementById('modal-root');
      root.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal">
            <div class="modal-header">
              <h3>${isEdit ? 'Editar Gincana' : 'Nova Gincana'}</h3>
              <button class="icon-btn" id="cm-close" aria-label="Fechar">${SVG.x}</button>
            </div>
            <div class="modal-body">
              <div class="field">
                <label for="cm-name">Nome do jogo</label>
                <input class="input" id="cm-name" value="${esc(draft.name)}" placeholder="WhenTaken, Sinuca, FIFA..." autofocus />
                ${draft.nameErr ? `<span class="inline-error">${esc(draft.nameErr)}</span>` : ''}
              </div>

              <div class="field">
                <div class="label-row">
                  <label>Formato da partida</label>
                  <button type="button" class="info-btn" id="cm-mode-info" aria-label="Explicação do formato">${SVG.info}</button>
                </div>
                <div class="segmented">
                  <button type="button" class="seg-btn ${draft.matchMode === '1v1' ? 'active' : ''}" id="cm-m-1v1">1x1</button>
                  <button type="button" class="seg-btn ${draft.matchMode === 'group_round' ? 'active' : ''}" id="cm-m-grp">Todos na rodada</button>
                </div>
                ${isEdit && existing.groups.length > 0 && draft.matchMode === 'group_round' ? `
                  <div class="segmented mt-3">
                    <button type="button" class="seg-btn ${draft.groupRoundLayout === 'groups' ? 'active' : ''}" id="cm-lay-grp">Em grupos</button>
                    <button type="button" class="seg-btn ${draft.groupRoundLayout === 'general' ? 'active' : ''}" id="cm-lay-gen">Tabela geral</button>
                  </div>
                  <div class="flex items-center justify-between mt-3">
                    <span class="text-sm text-muted">Rodadas</span>
                    <input type="number" min="1" max="10" id="cm-edit-rounds" value="${draft.groupRoundsCount}" class="input mono" style="width:72px;text-align:center;" />
                  </div>
                ` : ''}
              </div>

              <div class="field">
                <label>Classificação</label>
                <div class="segmented">
                  <button type="button" class="seg-btn ${draft.scoringSystem === 'result' ? 'active' : ''}" id="cm-s-res">Vitória / Empate / Derrota</button>
                  <button type="button" class="seg-btn ${draft.scoringSystem === 'cumulative' ? 'active' : ''}" id="cm-s-cum">Soma de pontos</button>
                </div>
                ${draft.scoringSystem === 'result' ? `
                  <div class="grid-3 mt-3">
                    <div class="field">
                      <label for="cm-win">Vitória</label>
                      <input type="number" step="0.5" class="input mono" id="cm-win" value="${draft.winPoints}" />
                    </div>
                    <div class="field">
                      <label for="cm-draw">Empate</label>
                      <input type="number" step="0.5" class="input mono" id="cm-draw" value="${draft.drawPoints}" />
                    </div>
                    <div class="field">
                      <label for="cm-loss">Derrota</label>
                      <input type="number" step="0.5" class="input mono" id="cm-loss" value="${draft.lossPoints}" />
                    </div>
                  </div>
                ` : ''}
              </div>

              <div class="field">
                <label>Métricas da partida</label>
                <div class="flex gap-2">
                  <input class="input" id="cm-new-metric" placeholder="Nova métrica" />
                  <button type="button" class="btn btn-secondary" id="cm-add-metric">${SVG.plus} Adicionar</button>
                </div>
                <div class="row-list mt-3">
                  ${draft.metrics.map((m) => `
                    <div class="row-item">
                      <span>${esc(m.name)}</span>
                      <div class="flex items-center gap-2">
                        <button type="button" class="pill ${m.includeInTotal ? 'pill-accent' : ''}" data-tog-m="${m.id}">
                          ${m.includeInTotal ? 'Soma no total' : 'Desempate'}
                        </button>
                        <button type="button" class="icon-btn danger" data-del-m="${m.id}" aria-label="Remover">${SVG.x}</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>

              <details class="collapsible" id="cm-tb-details" ${draft.tiebreakersOpen ? 'open' : ''}>
                <summary>
                  <span>Ordem de desempate</span>
                  ${SVG.down}
                </summary>
                <div class="row-list mt-3" id="cm-tb-list">
                  ${draft.tiebreakers.map((tb, idx) => {
                    const isFixed = tb === 'random_draw';
                    return `
                      <div
                        class="row-item ${isFixed ? '' : 'drag-item'}"
                        ${isFixed ? '' : 'draggable="true"'}
                        data-tb-idx="${idx}"
                      >
                        <span class="flex items-center gap-2">
                          ${isFixed ? `<span class="drag-handle" style="opacity:0.25">${SVG.lock}</span>` : `<span class="drag-handle">${SVG.grip}</span>`}
                          <span class="mono text-dim">${idx + 1}.</span>
                          <span>${esc(getTiebreakerLabel(tb, draft.metrics, draft.scoringSystem))}</span>
                        </span>
                        ${!isFixed ? `
                          <div class="flex gap-2">
                            <button type="button" class="icon-btn" data-tb-up="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Subir">${SVG.up}</button>
                            <button type="button" class="icon-btn" data-tb-down="${idx}" ${idx >= draft.tiebreakers.length - 2 ? 'disabled' : ''} aria-label="Descer">${SVG.down}</button>
                          </div>
                        ` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              </details>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" id="cm-cancel">Cancelar</button>
              <button type="button" class="btn btn-primary" id="cm-submit">${isEdit ? 'Salvar alterações' : 'Criar gincana'}</button>
            </div>
          </div>
        </div>
        ${draft.showModeInfo ? `
          <div class="info-popover-backdrop" id="cm-info-backdrop">
            <div class="info-popover">
              <div class="flex justify-between items-center">
                <span class="font-semibold">Formato da partida</span>
                <button type="button" class="icon-btn" id="cm-info-close" aria-label="Fechar">${SVG.x}</button>
              </div>
              <div>
                <div class="info-item-title">1x1</div>
                <div class="info-item-desc">Dois jogadores se enfrentam por partida. Na fase de grupos, todos jogam contra todos em duelos individuais.</div>
              </div>
              <div>
                <div class="info-item-title">Todos na rodada</div>
                <div class="info-item-desc">Todos os integrantes do grupo jogam a mesma rodada juntos e cada um registra sua pontuação.</div>
              </div>
            </div>
          </div>
        ` : ''}
      `;

      document.getElementById('cm-close').onclick = closeModal;
      document.getElementById('cm-cancel').onclick = closeModal;
      document.getElementById('cm-name').oninput = (e) => { draft.name = e.target.value; draft.nameErr = ''; };
      document.getElementById('cm-mode-info').onclick = () => { draft.showModeInfo = true; renderModal(); };
      const infoClose = document.getElementById('cm-info-close');
      if (infoClose) infoClose.onclick = () => { draft.showModeInfo = false; renderModal(); };
      const infoBackdrop = document.getElementById('cm-info-backdrop');
      if (infoBackdrop) {
        infoBackdrop.onclick = (e) => {
          if (e.target === infoBackdrop) { draft.showModeInfo = false; renderModal(); }
        };
      }

      document.getElementById('cm-m-1v1').onclick = () => { draft.matchMode = '1v1'; renderModal(); };
      document.getElementById('cm-m-grp').onclick = () => { draft.matchMode = 'group_round'; renderModal(); };
      const editRoundsIn = document.getElementById('cm-edit-rounds');
      if (editRoundsIn) editRoundsIn.oninput = (e) => { draft.groupRoundsCount = Math.max(1, Math.min(10, Number(e.target.value) || 1)); };
      const layGrpBtn = document.getElementById('cm-lay-grp');
      if (layGrpBtn) layGrpBtn.onclick = () => { draft.groupRoundLayout = 'groups'; renderModal(); };
      const layGenBtn = document.getElementById('cm-lay-gen');
      if (layGenBtn) layGenBtn.onclick = () => { draft.groupRoundLayout = 'general'; renderModal(); };

      document.getElementById('cm-s-res').onclick = () => { draft.scoringSystem = 'result'; renderModal(); };
      document.getElementById('cm-s-cum').onclick = () => { draft.scoringSystem = 'cumulative'; renderModal(); };

      const wIn = document.getElementById('cm-win');
      if (wIn) wIn.oninput = (e) => { draft.winPoints = Number(e.target.value) || 0; };
      const dIn = document.getElementById('cm-draw');
      if (dIn) dIn.oninput = (e) => { draft.drawPoints = Number(e.target.value) || 0; };
      const lIn = document.getElementById('cm-loss');
      if (lIn) lIn.oninput = (e) => { draft.lossPoints = Number(e.target.value) || 0; };

      const tbDetails = document.getElementById('cm-tb-details');
      tbDetails.ontoggle = () => { draft.tiebreakersOpen = tbDetails.open; };

      // Drag and drop for tiebreakers
      root.querySelectorAll('.drag-item[data-tb-idx]').forEach((el) => {
        el.addEventListener('dragstart', (e) => {
          draggedIdx = Number(el.dataset.tbIdx);
          el.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
        });
        el.addEventListener('dragend', () => {
          el.classList.remove('dragging');
          root.querySelectorAll('.drag-over').forEach((x) => x.classList.remove('drag-over'));
          draggedIdx = null;
        });
        el.addEventListener('dragover', (e) => {
          e.preventDefault();
          const targetIdx = Number(el.dataset.tbIdx);
          if (draggedIdx !== null && draggedIdx !== targetIdx) {
            el.classList.add('drag-over');
          }
        });
        el.addEventListener('dragleave', () => {
          el.classList.remove('drag-over');
        });
        el.addEventListener('drop', (e) => {
          e.preventDefault();
          const targetIdx = Number(el.dataset.tbIdx);
          if (draggedIdx === null || draggedIdx === targetIdx) return;
          const [moved] = draft.tiebreakers.splice(draggedIdx, 1);
          draft.tiebreakers.splice(targetIdx, 0, moved);
          draggedIdx = null;
          draft.tiebreakersOpen = true;
          renderModal();
        });
      });

      const addMetric = () => {
        const inp = document.getElementById('cm-new-metric');
        const val = inp.value.trim();
        if (!val) return;
        const m = { id: genId('m'), name: val, includeInTotal: true };
        if (draft.metrics.length === 1 && draft.metrics[0].id === 'metric_default') draft.metrics = [m];
        else draft.metrics.push(m);
        const withoutDraw = draft.tiebreakers.filter((x) => x !== 'random_draw');
        draft.tiebreakers = [...withoutDraw, `metric:${m.id}`, 'random_draw'];
        renderModal();
      };

      document.getElementById('cm-add-metric').onclick = addMetric;
      document.getElementById('cm-new-metric').onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addMetric(); }
      };

      root.querySelectorAll('[data-tog-m]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.togM;
          draft.metrics = draft.metrics.map((m) => (m.id === id ? { ...m, includeInTotal: !m.includeInTotal } : m));
          renderModal();
        };
      });

      root.querySelectorAll('[data-del-m]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.delM;
          draft.metrics = draft.metrics.filter((m) => m.id !== id);
          if (!draft.metrics.length) draft.metrics = [{ id: 'metric_default', name: 'Pontos', includeInTotal: true }];
          draft.tiebreakers = draft.tiebreakers.filter((x) => x !== `metric:${id}`);
          renderModal();
        };
      });

      root.querySelectorAll('[data-tb-up]').forEach((btn) => {
        btn.onclick = () => {
          const i = Number(btn.dataset.tbUp);
          if (i > 0) {
            [draft.tiebreakers[i - 1], draft.tiebreakers[i]] = [draft.tiebreakers[i], draft.tiebreakers[i - 1]];
            draft.tiebreakersOpen = true;
            renderModal();
          }
        };
      });

      root.querySelectorAll('[data-tb-down]').forEach((btn) => {
        btn.onclick = () => {
          const i = Number(btn.dataset.tbDown);
          if (i < draft.tiebreakers.length - 2) {
            [draft.tiebreakers[i + 1], draft.tiebreakers[i]] = [draft.tiebreakers[i], draft.tiebreakers[i + 1]];
            draft.tiebreakersOpen = true;
            renderModal();
          }
        };
      });

      document.getElementById('cm-submit').onclick = () => {
        if (!draft.name.trim()) {
          draft.nameErr = 'Informe o nome do jogo.';
          renderModal();
          return;
        }
        const metrics = draft.metrics.length ? draft.metrics : [{ id: 'metric_default', name: 'Pontos', includeInTotal: true }];
        if (!metrics.some((m) => m.includeInTotal)) metrics[0].includeInTotal = true;

        if (isEdit) {
          updateTournament(existing.id, (t) => {
            const nextRounds = draft.groupRoundsCount || t.groupRoundsCount || 3;
            const nextLayout = draft.matchMode === 'group_round' ? (draft.groupRoundLayout || t.groupRoundLayout || 'groups') : 'groups';
            const updated = {
              ...t,
              name: draft.name.trim(),
              matchMode: draft.matchMode,
              groupRoundsCount: nextRounds,
              groupRoundLayout: nextLayout,
              metrics,
              scoring: {
                system: draft.scoringSystem,
                winPoints: draft.winPoints,
                drawPoints: draft.drawPoints,
                lossPoints: draft.lossPoints,
                allowDraw: draft.drawPoints !== 0,
              },
              tiebreakers: draft.tiebreakers,
            };
            // If groups were already drawn and no match has been saved yet, regenerate groups/matches when layout, mode, or rounds changed
            if (
              t.groups.length > 0 &&
              !hasAnyResultSaved(t) &&
              (t.matchMode !== draft.matchMode ||
                (t.groupRoundLayout || 'groups') !== nextLayout ||
                (draft.matchMode === 'group_round' && t.groupRoundsCount !== nextRounds))
            ) {
              const redrawn = performDraw(updated);
              updated.groups = redrawn.groups;
              updated.groupMatches = redrawn.groupMatches;
              state.groupRoundView = {};
            }
            return updated;
          });
          closeModal();
          const editedCup = state.tournaments.find((x) => x.id === existing.id);
          if (editedCup) updateBrowserUrl(editedCup, true);
          showToast('Gincana atualizada');
          return;
        }

        const newT = {
          id: genId('cup'),
          name: draft.name.trim(),
          createdAt: new Date().toISOString(),
          stage: 'registration',
          drawDone: false,
          matchMode: draft.matchMode,
          groupRoundsCount: 3,
          groupRoundLayout: 'groups',
          metrics,
          scoring: {
            system: draft.scoringSystem,
            winPoints: draft.winPoints,
            drawPoints: draft.drawPoints,
            lossPoints: draft.lossPoints,
            allowDraw: draft.drawPoints !== 0,
          },
          tiebreakers: draft.tiebreakers,
          participants: [],
          groups: [],
          groupMatches: [],
          knockoutMatches: [],
          championId: null,
        };

        state.tournaments = [newT, ...state.tournaments];
        state.selectedId = newT.id;
        state.activeTab = 'overview';
        updateBrowserUrl(newT);
        saveTournaments();
        closeModal();
        render();
      };
    }

    renderModal();
  }

  function openScoreModal(title, subtitle, participants, metrics, initialScores, onSave) {
    const root = document.getElementById('modal-root');
    const localScores = {};
    participants.forEach((p) => {
      localScores[p.id] = {};
      metrics.forEach((m) => {
        const v = initialScores?.[p.id]?.[m.id];
        localScores[p.id][m.id] = v !== undefined ? String(v) : '';
      });
    });

    function getNumeric() {
      const out = {};
      participants.forEach((p) => {
        const hasAny = metrics.some((m) => String(localScores[p.id][m.id] ?? '').trim() !== '');
        if (!hasAny) return;
        out[p.id] = {};
        metrics.forEach((m) => {
          const raw = String(localScores[p.id][m.id] ?? '').trim();
          out[p.id][m.id] = raw === '' ? 0 : (Number(raw) || 0);
        });
      });
      return out;
    }

    const initNum = getNumeric();
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal">
          <div class="modal-header">
            <div>
              <h3>${esc(title)}</h3>
              ${subtitle ? `<div class="text-xs text-muted">${esc(subtitle)}</div>` : ''}
            </div>
            <button class="icon-btn" id="sm-close" aria-label="Fechar">${SVG.x}</button>
          </div>
          <form id="sm-form" class="modal-form">
            <div class="modal-body">
              ${participants.map((p) => {
                const hasVal = initNum[p.id] !== undefined;
                return `
                  <div class="panel" style="padding:14px;">
                    <div class="flex justify-between items-center mb-3">
                      <span class="font-semibold">${esc(p.name)}</span>
                      <span class="pill ${hasVal ? 'pill-accent' : ''} mono" id="sm-tot-${p.id}">${hasVal ? fmtNum(calculateMatchTotal(initNum[p.id], metrics)) : '—'}</span>
                    </div>
                    <div class="${metrics.length > 1 ? 'grid-2' : ''}">
                      ${metrics.map((m) => `
                        <div class="field">
                          <label>${esc(m.name)}</label>
                          <input type="number" inputmode="decimal" step="any" class="input mono" data-pid="${p.id}" data-mid="${m.id}" value="${esc(localScores[p.id][m.id])}" placeholder="—" />
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" id="sm-cancel">Cancelar</button>
              <button type="submit" class="btn btn-primary">Salvar</button>
            </div>
          </form>
        </div>
      </div>
    `;

    document.getElementById('sm-close').onclick = closeModal;
    document.getElementById('sm-cancel').onclick = closeModal;
    root.querySelectorAll('input[data-pid]').forEach((inp) => {
      inp.oninput = () => {
        localScores[inp.dataset.pid][inp.dataset.mid] = inp.value;
        const num = getNumeric();
        const badge = document.getElementById(`sm-tot-${inp.dataset.pid}`);
        if (badge) {
          if (num[inp.dataset.pid] !== undefined) {
            badge.textContent = fmtNum(calculateMatchTotal(num[inp.dataset.pid], metrics));
            badge.classList.add('pill-accent');
          } else {
            badge.textContent = '—';
            badge.classList.remove('pill-accent');
          }
        }
      };
    });

    document.getElementById('sm-form').onsubmit = async (e) => {
      e.preventDefault();
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Salvando...';
      }
      await Promise.resolve(onSave(getNumeric()));
      closeModal();
    };
  }

  function openPlayerSummaryModal(t, row) {
    const admin = isAdmin();
    const canToggleDq = admin && t.stage !== 'knockout';
    const root = document.getElementById('modal-root');

    const playerMatches = t.groupMatches.filter(
      (m) => m.groupId === row.groupId && m.participantIds.includes(row.participantId)
    );

    const statusPill = row.disqualified
      ? '<span class="pill">Desclassificado</span>'
      : row.qualified
      ? '<span class="pill pill-accent">Classificado</span>'
      : '<span class="pill">Fora da zona</span>';

    root.innerHTML = `
      <div class="modal-backdrop" id="ps-backdrop">
        <div class="modal" style="max-width:460px;">
          <div class="modal-header">
            <div class="flex items-center gap-2">
              <h3>${esc(row.participantName)}</h3>
              ${statusPill}
            </div>
            <button class="icon-btn" id="ps-close" aria-label="Fechar">${SVG.x}</button>
          </div>
          <div class="modal-body">
            <div class="grid-3">
              <div class="panel" style="padding:12px;">
                <div class="text-xs text-muted">Posição</div>
                <div class="mono font-semibold" style="font-size:20px;margin-top:2px;">${row.rankInGroup}º</div>
              </div>
              <div class="panel" style="padding:12px;">
                <div class="text-xs text-muted">${t.scoring.system === 'cumulative' ? 'Total' : 'Pontos'}</div>
                <div class="mono font-semibold" style="font-size:20px;margin-top:2px;color:var(--accent)">${fmtNum(row.tablePoints)}</div>
              </div>
              <div class="panel" style="padding:12px;">
                <div class="text-xs text-muted">Média</div>
                <div class="mono font-semibold" style="font-size:20px;margin-top:2px;">${row.avgTablePoints.toFixed(1)}</div>
              </div>
            </div>

            <div class="meta-list" style="margin-top:0;">
              <div class="meta-row">
                <span>Jogos</span>
                <span class="mono">${row.played}</span>
              </div>
              ${t.metrics.map((m) => `
                <div class="meta-row">
                  <span>${esc(m.name)}</span>
                  <span class="mono">${fmtNum(row.metricTotals[m.id] || 0)}</span>
                </div>
              `).join('')}
              <div class="meta-row">
                <span>Saldo</span>
                <span class="mono">${row.scoreDiff > 0 ? '+' : ''}${fmtNum(row.scoreDiff)}</span>
              </div>
            </div>

            ${playerMatches.length ? `
              <div>
                <div class="text-xs text-muted font-semibold mb-3">Por rodada</div>
                <div class="row-list">
                  ${playerMatches.map((m) => {
                    const sc = m.scores?.[row.participantId];
                    const has = sc !== undefined;
                    const tot = has ? calculateMatchTotal(sc, t.metrics) : null;
                    const breakdown = has && t.metrics.length > 1
                      ? t.metrics.map((met) => `${met.name}: ${fmtNum(sc[met.id] || 0)}`).join(' · ')
                      : '';
                    return `
                      <div class="row-item">
                        <div>
                          <div class="font-semibold">Rodada ${m.roundNumber}</div>
                          ${breakdown ? `<div class="text-xs text-dim mono">${esc(breakdown)}</div>` : ''}
                        </div>
                        <span class="mono font-semibold">${tot !== null ? fmtNum(tot) : '—'}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            ${canToggleDq ? `
              <button type="button" class="btn ${row.disqualified ? 'btn-secondary' : 'btn-danger'}" id="ps-toggle-dq">
                ${row.disqualified ? 'Reintegrar' : 'Desclassificar'}
              </button>
            ` : '<span></span>'}
            <button type="button" class="btn btn-ghost" id="ps-done">Fechar</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('ps-close').onclick = closeModal;
    document.getElementById('ps-done').onclick = closeModal;
    document.getElementById('ps-backdrop').onclick = (e) => {
      if (e.target.id === 'ps-backdrop') closeModal();
    };

    const btnDq = document.getElementById('ps-toggle-dq');
    if (btnDq) {
      btnDq.onclick = async () => {
        const nextDq = !row.disqualified;
        btnDq.disabled = true;
        await updateTournament(
          t.id,
          (cup) => {
            const nextParticipants = cup.participants.map((p) =>
              p.id === row.participantId ? { ...p, disqualified: nextDq } : p
            );
            return {
              ...cup,
              participants: nextParticipants,
              groupMatches: cup.groupMatches.map((m) => ({
                ...m,
                completed: isMatchCompleted(m, nextParticipants),
              })),
            };
          },
          true
        );
        closeModal();
      };
    }
  }

  function openConfirmModal(title, message, confirmLabel, onConfirm) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal" style="max-width:400px;">
          <div class="modal-header">
            <h3>${esc(title)}</h3>
            <button class="icon-btn" id="cf-close" aria-label="Fechar">${SVG.x}</button>
          </div>
          <div class="modal-body">
            <p class="text-sm text-muted">${message}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" id="cf-cancel">Cancelar</button>
            <button class="btn btn-danger" id="cf-ok">${esc(confirmLabel)}</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('cf-close').onclick = closeModal;
    document.getElementById('cf-cancel').onclick = closeModal;
    document.getElementById('cf-ok').onclick = () => { closeModal(); onConfirm(); };
  }

  // --- Views ---
  function renderAuthScreen() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="auth-screen">
        <div class="auth-wrap">
          <div class="auth-head">
            <div class="brand-mark">${SVG.trophy}</div>
            <h1>Gincana de Jogos</h1>
            <p>Selecione seu perfil de acesso</p>
          </div>

          <div class="role-stack">
            <button class="role-btn" id="btn-role-part">
              <div class="role-icon-box">${SVG.eye}</div>
              <div>
                <div class="role-title">Participante</div>
                <div class="role-sub">Acompanhar grupos, tabelas e chaves</div>
              </div>
            </button>

            <button class="role-btn" id="btn-role-adm">
              <div class="role-icon-box">${SVG.shield}</div>
              <div>
                <div class="role-title">Administrador</div>
                <div class="role-sub">Gerenciar gincanas, sorteios e placares</div>
              </div>
            </button>
          </div>

          ${state.showAdminPassInput ? `
            <form class="admin-form" id="admin-login-form">
              <div class="field">
                <label for="admin-pass-input">Senha</label>
                <input type="password" class="input" id="admin-pass-input" placeholder="Digite a senha" autofocus />
                ${state.loginError ? `<span class="inline-error">${esc(state.loginError)}</span>` : ''}
              </div>
              <div class="flex justify-between items-center">
                <button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-adm">Voltar</button>
                <button type="submit" class="btn btn-primary">Entrar</button>
              </div>
            </form>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('btn-role-part').onclick = () => {
      state.role = 'participant';
      sessionStorage.setItem(ROLE_SESSION_KEY, 'participant');
      render();
    };

    document.getElementById('btn-role-adm').onclick = () => {
      state.showAdminPassInput = true;
      state.loginError = '';
      render();
    };

    const form = document.getElementById('admin-login-form');
    if (form) {
      document.getElementById('btn-cancel-adm').onclick = () => {
        state.showAdminPassInput = false;
        state.loginError = '';
        render();
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        const val = document.getElementById('admin-pass-input').value;
        if (val === getAdminPass()) {
          state.role = 'admin';
          state.showAdminPassInput = false;
          state.loginError = '';
          sessionStorage.setItem(ROLE_SESSION_KEY, 'admin');
          render();
        } else {
          state.loginError = 'Senha incorreta.';
          render();
        }
      };
    }
  }

  function renderHeader() {
    const admin = isAdmin();
    return `
      <header class="topbar">
        <div class="topbar-inner">
          <button class="brand-btn" id="nav-home">
            <span class="brand-dot">${SVG.trophy}</span>
            <span>Gincana de Jogos</span>
          </button>

          <div class="topbar-right">
            ${admin ? `<span id="cloud-sync-pill" class="pill ${syncStatus === 'saving' ? 'pill-amber' : syncStatus === 'synced' ? 'pill-accent' : ''}">${syncStatus === 'saving' ? 'Salvando...' : syncStatus === 'synced' ? 'Salvo na nuvem' : syncStatus === 'error' ? 'Erro ao salvar' : 'Local'}</span>` : ''}
            <span class="pill ${admin ? 'pill-accent' : ''}">${admin ? 'Administrador' : 'Participante'}</span>
            ${admin ? `
              <button class="btn btn-primary btn-sm" id="btn-new-cup">${SVG.plus} Nova gincana</button>
            ` : ''}
            <button class="btn btn-ghost btn-sm" id="btn-switch-role">Sair</button>
          </div>
        </div>
      </header>
    `;
  }

  function renderDashboard() {
    const admin = isAdmin();
    return `
      <div class="page-head">
        <h2 class="page-title">Gincanas</h2>
        <span class="text-sm text-muted mono">${state.tournaments.length}</span>
      </div>

      ${state.tournaments.length === 0 ? `
        <div class="empty-state">
          <p>Nenhuma gincana cadastrada.</p>
          ${admin ? `<button class="btn btn-primary" id="btn-empty-new">${SVG.plus} Nova gincana</button>` : ''}
        </div>
      ` : `
        <div class="cup-grid">
          ${state.tournaments.map((t) => {
            const st = getStatusInfo(t);
            const champ = t.championId ? t.participants.find((p) => p.id === t.championId)?.name : null;
            return `
              <div class="cup-card" data-open-cup="${t.id}">
                <div class="flex justify-between items-center">
                  <span class="pill ${st.cls}">${st.label}</span>
                  ${admin ? `<button class="icon-btn danger" data-del-cup="${t.id}" aria-label="Excluir">${SVG.trash}</button>` : ''}
                </div>
                <div>
                  <h3 style="font-size:19px;font-weight:700;">${esc(t.name)}</h3>
                  <div class="text-xs text-muted mt-3 flex gap-3">
                    <span class="mono">${t.participants.length} inscritos</span>
                    <span>${t.scoring.system === 'cumulative' ? 'Soma de pontos' : `${t.scoring.winPoints}/${t.scoring.drawPoints}/${t.scoring.lossPoints}`}</span>
                  </div>
                </div>
                ${champ ? `
                  <div class="pill pill-amber" style="align-self:flex-start;">Campeão: ${esc(champ)}</div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  function renderOverviewTab(t) {
    const admin = isAdmin();
    const rules = computeRules(t.participants.length, t.matchMode, t.groupRoundsCount, t.groupRoundLayout);
    const isReg = t.stage === 'registration';
    const layout = t.groupRoundLayout || 'groups';

    let flowHtml = '';
    if (!rules.isValid) {
      flowHtml = `<div class="text-sm text-muted">Adicione pelo menos 3 inscritos.</div>`;
    } else if (rules.directKnockout) {
      const stages = [];
      let cur = rules.n;
      while (cur >= 2) { stages.push(getPhaseName(cur)); cur /= 2; }
      flowHtml = `
        <div class="scheme-flow">
          <span class="scheme-node mono">${rules.n} inscritos</span>
          ${stages.map((s) => `<span class="scheme-arrow">→</span><span class="scheme-node highlight">${s}</span>`).join('')}
        </div>
      `;
    } else if (rules.isGeneralTable) {
      flowHtml = `
        <div class="scheme-flow">
          <span class="scheme-node mono">${rules.n} inscritos</span>
          <span class="scheme-arrow">→</span>
          <span class="scheme-node">Tabela geral · <span class="mono">${t.groupRoundsCount || 3} rodadas</span></span>
          <span class="scheme-arrow">→</span>
          <span class="scheme-node highlight">${rules.qualifiersCount} avançam · ${rules.startingPhaseName}</span>
          <span class="scheme-arrow">→</span>
          <span class="scheme-node">Final</span>
        </div>
      `;
    } else {
      flowHtml = `
        <div class="scheme-flow">
          <span class="scheme-node mono">${rules.n} inscritos</span>
          <span class="scheme-arrow">→</span>
          <span class="scheme-node">${rules.groupCount} ${rules.groupCount === 1 ? 'grupo' : 'grupos'} · <span class="mono">${rules.groupSizes.join(', ')}</span></span>
          <span class="scheme-arrow">→</span>
          <span class="scheme-node highlight">${rules.qualifiersCount} avançam · ${rules.startingPhaseName}</span>
          <span class="scheme-arrow">→</span>
          <span class="scheme-node">Final</span>
        </div>
      `;
    }

    return `
      <div class="split-layout">
        <div class="panel">
          <div class="flex justify-between items-center mb-4">
            <h3 class="font-semibold">Inscritos <span class="mono text-muted">${t.participants.length}</span></h3>
            ${!isReg ? `<span class="pill">${SVG.lock} Fechado</span>` : ''}
          </div>

          ${admin && isReg ? `
            <form id="add-part-form" class="flex gap-2 mb-4">
              <input class="input" id="add-part-input" placeholder="Adicionar participante..." />
              <button type="submit" class="btn btn-primary">${SVG.plus}</button>
            </form>
          ` : ''}

          ${t.participants.length === 0 ? `
            <div class="text-sm text-dim" style="padding:20px 0;text-align:center;">Nenhum inscrito</div>
          ` : `
            <ul class="row-list">
              ${t.participants.map((p, i) => `
                <li class="row-item">
                  <span><span class="mono text-dim" style="margin-right:8px;">${i + 1}</span>${esc(p.name)}</span>
                  ${admin && isReg ? `<button class="icon-btn danger" data-rem-part="${p.id}" aria-label="Remover">${SVG.x}</button>` : ''}
                </li>
              `).join('')}
            </ul>
          `}

          ${admin && isReg ? `
            <div class="mt-4" style="display:grid;gap:12px;">
              ${rules.isValid && !rules.directKnockout && t.matchMode === 'group_round' ? `
                <div style="padding:12px;border-radius:8px;background:var(--bg);border:1px solid var(--border);display:grid;gap:10px;">
                  <div class="segmented">
                    <button type="button" class="seg-btn ${layout === 'groups' ? 'active' : ''}" id="reg-lay-grp">Em grupos</button>
                    <button type="button" class="seg-btn ${layout === 'general' ? 'active' : ''}" id="reg-lay-gen">Tabela geral</button>
                  </div>
                  <div class="flex items-center justify-between">
                    <label for="reg-group-rounds" class="text-sm text-muted">${layout === 'general' ? 'Rodadas' : 'Rodadas por grupo'}</label>
                    <input type="number" min="1" max="10" id="reg-group-rounds" value="${t.groupRoundsCount || 3}" class="input mono" style="width:72px;text-align:center;padding:6px 8px;" />
                  </div>
                </div>
              ` : ''}
              <button class="btn btn-primary btn-full" id="btn-close-reg" ${!rules.isValid ? 'disabled' : ''}>
                Encerrar inscrições
              </button>
            </div>
          ` : ''}
        </div>

        <div class="panel">
          <div class="flex justify-between items-center mb-4">
            <h3 class="font-semibold">Esquema</h3>
            <div class="flex gap-2">
              ${rules.directKnockout ? `<span class="pill pill-accent">Só Mata-Mata</span>` : ''}
              ${rules.isValid && !rules.directKnockout && rules.isPrime ? `<span class="pill">Primo</span>` : ''}
            </div>
          </div>

          ${flowHtml}

          <div class="meta-list">
            ${rules.isValid && !rules.directKnockout ? `
              <div class="meta-row">
                <span>${rules.isGeneralTable ? 'Classificados' : 'Vagas por grupo'}</span>
                <span class="mono">${rules.isGeneralTable ? `${rules.qualifiersCount} melhores` : `${rules.guaranteedPerGroup}${rules.wildcardCount > 0 ? ` + ${rules.wildcardCount} melhor geral` : ''}`}</span>
              </div>
              <div class="meta-row">
                <span>${rules.isGeneralTable ? 'Rodadas' : 'Jogos na fase de grupos'}</span>
                <span class="mono">${rules.totalGroupMatches}</span>
              </div>
            ` : ''}
            <div class="meta-row">
              <span>Formato</span>
              <span>${t.matchMode === '1v1' ? '1x1' : 'Todos na rodada'}</span>
            </div>
            <div class="meta-row">
              <span>Métricas</span>
              <span>${esc(t.metrics.map((m) => m.name).join(' · '))}</span>
            </div>
            <div class="meta-row">
              <span>Pontuação</span>
              <span class="mono">${t.scoring.system === 'cumulative' ? 'Soma de pontos' : `${t.scoring.winPoints} / ${t.scoring.drawPoints} / ${t.scoring.lossPoints}`}</span>
            </div>
            <div class="meta-row">
              <span>Desempate</span>
              <span>${esc(t.tiebreakers.map((tb) => getTiebreakerLabel(tb, t.metrics, t.scoring.system)).join(' → '))}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderDrawTab(t) {
    const admin = isAdmin();
    const rules = computeRules(t.participants.length, t.matchMode, t.groupRoundsCount, t.groupRoundLayout);
    const pMap = new Map(t.participants.map((p) => [p.id, p.name]));

    if (t.stage === 'registration') {
      return `
        <div class="empty-state">
          <p>Encerre as inscrições para liberar o sorteio.</p>
        </div>
      `;
    }

    const canDraw = admin && t.stage === 'draw';

    return `
      <div class="page-head">
        <h3 class="font-semibold" style="font-size:18px;">Sorteio</h3>
        ${canDraw ? `
          <div class="flex gap-2">
            <button class="btn btn-secondary" id="btn-run-draw">${SVG.shuffle} ${t.drawDone ? 'Sortear novamente' : 'Sortear'}</button>
            <button class="btn btn-primary" id="btn-confirm-draw" ${!t.drawDone ? 'disabled' : ''}>${SVG.check} Iniciar gincana</button>
          </div>
        ` : `<span class="pill pill-accent">Confirmado</span>`}
      </div>

      ${!t.drawDone ? `
        <div class="empty-state">
          <p>Aguardando sorteio.</p>
        </div>
      ` : rules.directKnockout ? `
        <div class="grid-3">
          ${t.knockoutMatches.filter((m) => m.roundIndex === 0).map((m, i) => `
            <div class="match-card">
              <div class="text-xs text-dim">${rules.startingPhaseName} · Jogo ${i + 1}</div>
              <div class="match-player">${esc(pMap.get(m.participantAId) || '')}</div>
              <div class="match-player">${esc(pMap.get(m.participantBId) || '')}</div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="grid-2">
          ${t.groups.map((g) => {
            const gMatches = t.groupMatches.filter((m) => m.groupId === g.id);
            return `
              <div class="panel">
                <div class="flex justify-between items-center mb-3">
                  <span class="font-semibold">${esc(g.name)}</span>
                  <span class="text-xs text-muted mono">${g.participantIds.length}</span>
                </div>
                <div class="flex flex-wrap gap-2 mb-4">
                  ${g.participantIds.map((pid) => `<span class="pill">${esc(pMap.get(pid) || '')}</span>`).join('')}
                </div>
                <div class="row-list">
                  ${gMatches.map((m) => `
                    <div class="row-item">
                      ${t.matchMode === '1v1'
                        ? `<span>${esc(pMap.get(m.participantIds[0]))} <span class="text-dim">vs</span> ${esc(pMap.get(m.participantIds[1]))}</span>`
                        : `<span>Rodada ${m.roundNumber}</span>`}
                      <span class="mono text-dim text-xs">R${m.roundNumber}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  function isMatchCompleted(m, participants) {
    const dqSet = new Set(participants.filter((p) => p.disqualified).map((p) => p.id));
    const activeIds = m.participantIds.filter((pid) => !dqSet.has(pid));
    if (!activeIds.length) return true;
    return activeIds.every((pid) => m.scores && m.scores[pid] !== undefined);
  }

  function renderGroupsTab(t) {
    const admin = isAdmin();
    const rules = computeRules(t.participants.length, t.matchMode, t.groupRoundsCount, t.groupRoundLayout);
    if (t.stage === 'registration' || t.stage === 'draw') {
      return `<div class="empty-state"><p>Confirme o sorteio para iniciar.</p></div>`;
    }

    const { byGroup } = computeGroupStandings(t);
    const pMap = new Map(t.participants.map((p) => [p.id, p.name]));
    const total = t.groupMatches.length;
    const done = t.groupMatches.filter((m) => m.completed || isMatchCompleted(m, t.participants)).length;
    const rem = total - done;
    const allDone = total > 0 && rem === 0;
    const koStarted = t.stage === 'knockout';

    return `
      <div class="page-head">
        <div class="flex items-center gap-3">
          <span class="text-sm text-muted">Concluídos</span>
          <span class="pill ${allDone ? 'pill-accent' : ''} mono">${done}/${total}</span>
        </div>
        ${admin ? `
          <button class="btn ${allDone && !koStarted ? 'btn-primary' : 'btn-secondary'}" id="btn-gen-ko" ${!allDone || koStarted ? 'disabled' : ''}>
            ${koStarted ? 'Mata-Mata gerado' : allDone ? 'Ir para sorteio do Mata-Mata' : `Faltam ${rem}`}
          </button>
        ` : ''}
      </div>

      ${t.groups.map((g) => {
        const rows = byGroup[g.id] || [];
        const matches = t.groupMatches.filter((m) => m.groupId === g.id);
        const roundNums = [...new Set(matches.map((m) => m.roundNumber))].sort((a, b) => a - b);
        const firstPending = matches.find((m) => !m.completed);
        const defaultRound = firstPending ? firstPending.roundNumber : (roundNums[roundNums.length - 1] || 1);
        const selectedRound = roundNums.includes(state.groupRoundView[g.id])
          ? state.groupRoundView[g.id]
          : defaultRound;
        const roundIdx = roundNums.indexOf(selectedRound);
        const visibleMatches = matches.filter((m) => m.roundNumber === selectedRound);

        return `
          <div class="panel mb-4" style="padding:0;overflow:hidden;">
            <div class="flex justify-between items-center" style="padding:14px 18px;border-bottom:1px solid var(--border);">
              <span class="font-semibold">${esc(g.name)}</span>
              <span class="text-xs text-dim">${rules.wildcardCount > 0 ? 'Verde: direto · Âmbar: melhor geral' : 'Verde: classificado'}</span>
            </div>

            <div class="group-body">
              <div class="group-table-col">
                <div class="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Jogador</th>
                        <th class="text-center">J</th>
                        ${t.scoring.system === 'result' ? '<th class="text-center">V</th><th class="text-center">E</th><th class="text-center">D</th>' : ''}
                        <th class="text-right">${t.scoring.system === 'cumulative' ? 'Total' : 'Pts'}</th>
                        <th class="text-right">Média</th>
                        ${t.metrics.map((m) => `<th class="text-right">${esc(m.name)}</th>`).join('')}
                        <th class="text-right">Saldo</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${rows.map((r) => `
                        <tr class="row-clickable ${r.disqualified ? 'row-disqualified' : r.qualificationType === 'direct' ? 'qual-direct' : r.qualificationType === 'wildcard' ? 'qual-wildcard' : ''}" data-player-row="${r.participantId}">
                          <td class="mono text-muted">${r.rankInGroup}</td>
                          <td class="font-semibold">${esc(r.participantName)}</td>
                          <td class="text-center mono">${r.played}</td>
                          ${t.scoring.system === 'result' ? `
                            <td class="text-center mono">${r.wins}</td>
                            <td class="text-center mono text-muted">${r.draws}</td>
                            <td class="text-center mono text-muted">${r.losses}</td>
                          ` : ''}
                          <td class="text-right mono font-semibold" style="color:var(--accent)">${fmtNum(r.tablePoints)}</td>
                          <td class="text-right mono text-muted">${r.avgTablePoints.toFixed(2)}</td>
                          ${t.metrics.map((m) => `<td class="text-right mono">${fmtNum(r.metricTotals[m.id] || 0)}</td>`).join('')}
                          <td class="text-right mono text-muted">${r.scoreDiff > 0 ? '+' : ''}${fmtNum(r.scoreDiff)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="group-matches-col">
                <div class="round-nav">
                  <button class="icon-btn" data-g-prev="${g.id}" ${roundIdx <= 0 ? 'disabled' : ''} aria-label="Rodada anterior">${SVG.left}</button>
                  <div class="round-pills">
                    ${roundNums.map((rNum) => `
                      <button class="round-pill ${rNum === selectedRound ? 'active' : ''}" data-g-round="${g.id}:${rNum}">
                        Rodada ${rNum}
                      </button>
                    `).join('')}
                  </div>
                  <button class="icon-btn" data-g-next="${g.id}" ${roundIdx >= roundNums.length - 1 ? 'disabled' : ''} aria-label="Próxima rodada">${SVG.right}</button>
                </div>

                <div class="round-matches-list">
                  ${visibleMatches.map((m) => {
                    const is1v1 = t.matchMode === '1v1' && m.participantIds.length === 2;
                    const scoredCount = m.participantIds.filter((pid) => m.scores && m.scores[pid] !== undefined).length;
                    const isPartial = !m.completed && scoredCount > 0;
                    const statusLabel = m.completed
                      ? 'Salvo'
                      : isPartial
                      ? `Parcial · ${scoredCount}/${m.participantIds.length}`
                      : 'Pendente';
                    return `
                      <div class="match-card ${m.completed ? 'done' : ''}">
                        <div class="flex justify-between text-xs text-dim">
                          <span class="mono">Rodada ${m.roundNumber}</span>
                          <span ${isPartial ? 'style="color:var(--amber)"' : ''}>${statusLabel}</span>
                        </div>
                        ${m.participantIds.map((pid) => {
                          const hasScore = m.scores && m.scores[pid] !== undefined;
                          const tot = hasScore ? calculateMatchTotal(m.scores[pid], t.metrics) : null;
                          let isWin = false;
                          if (is1v1 && m.completed) {
                            const other = m.participantIds.find((x) => x !== pid);
                            isWin = tot > calculateMatchTotal(m.scores[other], t.metrics);
                          }
                          return `
                            <div class="match-player ${isWin ? 'win' : ''}">
                              <span>${esc(pMap.get(pid) || '')}</span>
                              <span class="mono">${tot !== null ? fmtNum(tot) : '—'}</span>
                            </div>
                          `;
                        }).join('')}
                        ${admin && !koStarted ? `
                          <button class="btn btn-secondary btn-sm" data-edit-gm="${m.id}">
                            ${SVG.edit} ${m.completed || isPartial ? 'Editar' : 'Registrar'}
                          </button>
                        ` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  function renderKnockoutTab(t) {
    const admin = isAdmin();

    // 1) Interactive Champions League Pot Draw in progress
    if (t.stage !== 'knockout' && state.koDraw && state.koDraw.cupId === t.id) {
      const d = state.koDraw;
      const phaseTitle = getPhaseName(d.slots.length * 2);
      return `
        <div class="page-head">
          <div class="flex items-center gap-3">
            <h3 class="font-semibold" style="font-size:18px;">Sorteio · ${phaseTitle}</h3>
            <span class="pill pill-accent">Pote 1 × Pote 2</span>
          </div>
          <div class="flex gap-2">
            <button class="btn btn-secondary btn-sm" id="btn-ko-restart" ${d.isSpinning ? 'disabled' : ''}>${SVG.rotate} Recomeçar</button>
            <button class="btn btn-ghost btn-sm" id="btn-ko-cancel" ${d.isSpinning ? 'disabled' : ''}>Cancelar</button>
          </div>
        </div>

        <div class="pots-grid mb-4">
          <div class="pot-card ${!d.done && d.nextPot === 1 ? 'active-pot' : ''}">
            <div class="flex justify-between items-center">
              <span class="font-semibold">Pote 1</span>
              <span class="mono text-xs text-muted">${d.pot1Remaining.length} restante(s)</span>
            </div>
            <div class="pot-bowl">
              ${d.pot1Remaining.length === 0
                ? '<span class="text-xs text-dim">Vazio</span>'
                : d.pot1Remaining.map((_, i) => `<div class="draw-ball pot1 ${d.isSpinning && d.nextPot === 1 ? 'shaking' : ''}">${i + 1}</div>`).join('')}
            </div>
            <div class="flex flex-wrap gap-2">
              ${d.pot1Remaining.map((r) => `<span class="pill pill-accent">${esc(r.participantName)}</span>`).join('')}
            </div>
          </div>

          <div class="pot-card ${!d.done && d.nextPot === 2 ? 'active-pot' : ''}">
            <div class="flex justify-between items-center">
              <span class="font-semibold">Pote 2</span>
              <span class="mono text-xs text-muted">${d.pot2Remaining.length} restante(s)</span>
            </div>
            <div class="pot-bowl">
              ${d.pot2Remaining.length === 0
                ? '<span class="text-xs text-dim">Vazio</span>'
                : d.pot2Remaining.map((_, i) => `<div class="draw-ball ${d.isSpinning && d.nextPot === 2 ? 'shaking' : ''}">${i + 1}</div>`).join('')}
            </div>
            <div class="flex flex-wrap gap-2">
              ${d.pot2Remaining.map((r) => `<span class="pill">${esc(r.participantName)}</span>`).join('')}
            </div>
          </div>
        </div>

        <div class="reveal-stage mb-4">
          ${d.isSpinning ? `
            <div class="reveal-ball-big spinning">?</div>
            <div class="text-sm text-muted">Misturando bolinhas do Pote ${d.nextPot}...</div>
          ` : d.lastRevealed ? `
            <div class="text-xs text-muted">Pote ${d.lastRevealed.pot} · Jogo ${d.lastRevealed.slotIndex + 1}</div>
            <div class="reveal-name">${esc(d.lastRevealed.name)}</div>
          ` : `
            <div class="text-sm text-muted">Clique abaixo para sortear a primeira bolinha do Pote 1.</div>
          `}

          <div class="flex gap-2 mt-3">
            ${!d.done ? `
              <button class="btn btn-primary" id="btn-ko-next-ball" ${d.isSpinning ? 'disabled' : ''}>
                ${SVG.shuffle} ${d.isSpinning ? 'Sorteando...' : `Sortear bolinha do Pote ${d.nextPot}`}
              </button>
            ` : `
              <button class="btn btn-primary" id="btn-ko-confirm">
                ${SVG.check} Confirmar Chaveamento
              </button>
            `}
          </div>
        </div>

        <div class="draw-slots-grid">
          ${d.slots.map((s, idx) => `
            <div class="match-card ${s.a && s.b ? 'done' : ''}">
              <div class="text-xs text-dim mono">${phaseTitle} · Jogo ${idx + 1}</div>
              <div class="match-player ${s.a ? 'win' : ''}">
                <span>${s.a ? esc(s.a.participantName) : '<span class="text-dim">Pote 1...</span>'}</span>
                <span class="mono text-xs">${s.a ? `${s.a.rankInGroup}º` : '—'}</span>
              </div>
              <div class="match-player ${s.b ? '' : ''}">
                <span>${s.b ? esc(s.b.participantName) : '<span class="text-dim">Pote 2...</span>'}</span>
                <span class="mono text-xs">${s.b ? `${s.b.rankInGroup}º` : '—'}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // 2) Before Knockout starts: show Pote 1 and Pote 2 live from standings
    if (t.stage !== 'knockout') {
      if (t.groups.length === 0) {
        return `<div class="empty-state"><p>Mata-Mata ainda não iniciado.</p></div>`;
      }
      const { pot1, pot2 } = getKnockoutPots(t);
      if (!pot1.length) {
        return `<div class="empty-state"><p>Mata-Mata ainda não iniciado.</p></div>`;
      }
      const totalG = t.groupMatches.length;
      const doneG = t.groupMatches.filter((m) => m.completed || isMatchCompleted(m, t.participants)).length;
      const allGroupDone = totalG > 0 && doneG === totalG;

      return `
        <div class="page-head">
          <div class="flex items-center gap-3">
            <h3 class="font-semibold" style="font-size:18px;">Potes do Sorteio</h3>
            <span class="pill ${allGroupDone ? 'pill-accent' : 'pill-amber'}">${allGroupDone ? 'Pronto para sortear' : 'Classificação parcial'}</span>
          </div>
          ${admin ? `
            <button class="btn ${allGroupDone ? 'btn-primary' : 'btn-secondary'}" id="btn-start-ko-draw" ${!allGroupDone ? 'disabled' : ''}>
              ${SVG.shuffle} ${allGroupDone ? 'Sortear Mata-Mata' : `Faltam ${totalG - doneG}`}
            </button>
          ` : ''}
        </div>

        <div class="pots-grid">
          <div class="pot-card">
            <div class="flex justify-between items-center">
              <span class="font-semibold">Pote 1</span>
              <span class="pill pill-accent mono">1º – ${pot1.length}º</span>
            </div>
            <ul class="row-list">
              ${pot1.map((r, i) => `
                <li class="row-item">
                  <span><span class="mono text-dim" style="margin-right:8px;">${i + 1}</span>${esc(r.participantName)}</span>
                  <span class="mono text-xs text-muted">${fmtNum(r.tablePoints)}</span>
                </li>
              `).join('')}
            </ul>
          </div>

          <div class="pot-card">
            <div class="flex justify-between items-center">
              <span class="font-semibold">Pote 2</span>
              <span class="pill mono">${pot1.length + 1}º – ${pot1.length + pot2.length}º</span>
            </div>
            <ul class="row-list">
              ${pot2.map((r, i) => `
                <li class="row-item">
                  <span><span class="mono text-dim" style="margin-right:8px;">${pot1.length + i + 1}</span>${esc(r.participantName)}</span>
                  <span class="mono text-xs text-muted">${fmtNum(r.tablePoints)}</span>
                </li>
              `).join('')}
            </ul>
          </div>
        </div>
      `;
    }

    // 3) Live Knockout Bracket
    const matchesToRender = t.knockoutMatches;
    if (!matchesToRender.length) {
      return `<div class="empty-state"><p>Mata-Mata ainda não iniciado.</p></div>`;
    }

    const pMap = new Map(t.participants.map((p) => [p.id, p.name]));
    const maxR = Math.max(...matchesToRender.map((m) => m.roundIndex));
    const champName = t.championId ? pMap.get(t.championId) : null;

    const roundsHtml = Array.from({ length: maxR + 1 }, (_, r) => {
      const rMatches = matchesToRender.filter((m) => m.roundIndex === r).sort((a, b) => a.matchIndex - b.matchIndex);
      const title = getPhaseName(rMatches.length * 2);

      return `
        <div class="bracket-col">
          <div class="bracket-head">
            <span>${title}</span>
            <span class="mono text-xs text-dim">${rMatches.length}</span>
          </div>
          <div class="bracket-col-list">
            ${rMatches.map((m) => {
              const pA = m.participantAId ? pMap.get(m.participantAId) : null;
              const pB = m.participantBId ? pMap.get(m.participantBId) : null;
              const totA = m.participantAId && m.scores && m.scores[m.participantAId] !== undefined ? calculateMatchTotal(m.scores[m.participantAId], t.metrics) : null;
              const totB = m.participantBId && m.scores && m.scores[m.participantBId] !== undefined ? calculateMatchTotal(m.scores[m.participantBId], t.metrics) : null;
              const canPlay = admin && m.participantAId && m.participantBId;

              return `
                <div class="match-card ${m.completed ? 'done' : ''}">
                  ${m.decidedBy ? `<div class="text-xs text-muted">${esc(m.decidedBy)}</div>` : ''}
                  <div class="match-player ${m.winnerId && m.winnerId === m.participantAId ? 'win' : ''}">
                    <span>
                      ${m.seedLabelA ? `<span class="mono text-dim text-xs" style="margin-right:6px;">${esc(m.seedLabelA)}</span>` : ''}
                      ${pA ? esc(pA) : '<span class="text-dim">A definir</span>'}
                    </span>
                    <span class="mono">${totA !== null ? fmtNum(totA) : '—'}</span>
                  </div>
                  <div class="match-player ${m.winnerId && m.winnerId === m.participantBId ? 'win' : ''}">
                    <span>
                      ${m.seedLabelB ? `<span class="mono text-dim text-xs" style="margin-right:6px;">${esc(m.seedLabelB)}</span>` : ''}
                      ${pB ? esc(pB) : '<span class="text-dim">A definir</span>'}
                    </span>
                    <span class="mono">${totB !== null ? fmtNum(totB) : '—'}</span>
                  </div>
                  ${canPlay ? `
                    <button class="btn btn-secondary btn-sm" data-edit-km="${m.id}">
                      ${SVG.edit} ${m.completed ? 'Editar' : 'Registrar'}
                    </button>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');

    return `
      ${champName ? `
        <div class="champion-box">
          <div>
            <div class="text-xs text-muted">Campeão</div>
            <div class="champion-name">${esc(champName)}</div>
          </div>
          <div class="brand-dot" style="width:44px;height:44px;">${SVG.trophy}</div>
        </div>
      ` : ''}

      <div class="bracket-scroll">
        <div class="bracket-cols">${roundsHtml}</div>
      </div>
    `;
  }

  function renderTournamentDetail(t) {
    const admin = isAdmin();
    const st = getStatusInfo(t);
    const rules = computeRules(t.participants.length, t.matchMode, t.groupRoundsCount, t.groupRoundLayout);

    let tabContent = '';
    if (state.activeTab === 'overview') tabContent = renderOverviewTab(t);
    else if (state.activeTab === 'draw') tabContent = renderDrawTab(t);
    else if (state.activeTab === 'groups') tabContent = renderGroupsTab(t);
    else if (state.activeTab === 'knockout') tabContent = renderKnockoutTab(t);

    return `
      <div class="page-head divider-bottom">
        <div class="flex items-center gap-3">
          <button class="icon-btn" id="btn-back-dash" aria-label="Voltar">${SVG.back}</button>
          <h2 class="page-title">${esc(t.name)}</h2>
          <span class="pill ${st.cls}">${st.label}</span>
        </div>
        <div class="flex gap-2">
          <button class="btn btn-secondary btn-sm" id="btn-copy-link">${SVG.link} Link</button>
          ${admin ? `
            ${!hasAnyResultSaved(t) ? `<button class="btn btn-secondary btn-sm" id="btn-edit-cup">${SVG.edit} Editar</button>` : ''}
            <button class="btn btn-danger btn-sm" id="btn-reset-cup">${SVG.rotate} Resetar</button>
          ` : ''}
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${state.activeTab === 'overview' ? 'active' : ''}" data-tab="overview">Inscrições</button>
        <button class="tab-btn ${state.activeTab === 'draw' ? 'active' : ''}" data-tab="draw">Sorteio</button>
        ${!rules.directKnockout ? `
          <button class="tab-btn ${state.activeTab === 'groups' ? 'active' : ''}" data-tab="groups">${rules.isGeneralTable ? 'Tabela Geral' : 'Grupos'}</button>
        ` : ''}
        <button class="tab-btn ${state.activeTab === 'knockout' ? 'active' : ''}" data-tab="knockout">Mata-Mata</button>
      </div>

      ${tabContent}
    `;
  }

  // --- Main Render ---
  function render() {
    if (!state.role) {
      renderAuthScreen();
      return;
    }

    const app = document.getElementById('app');
    const selected = getSelected();

    app.innerHTML = `
      ${renderHeader()}
      <main class="container">
        ${selected ? renderTournamentDetail(selected) : renderDashboard()}
      </main>
    `;

    document.getElementById('nav-home').onclick = () => {
      state.selectedId = null;
      state.pendingSlug = null;
      updateBrowserUrl(null);
      render();
    };
    document.getElementById('btn-switch-role').onclick = () => {
      state.role = null;
      sessionStorage.removeItem(ROLE_SESSION_KEY);
      render();
    };

    const btnNew = document.getElementById('btn-new-cup');
    if (btnNew) btnNew.onclick = () => openCreateModal();
    const btnEmptyNew = document.getElementById('btn-empty-new');
    if (btnEmptyNew) btnEmptyNew.onclick = () => openCreateModal();

    app.querySelectorAll('[data-open-cup]').forEach((card) => {
      card.onclick = () => {
        const id = card.dataset.openCup;
        const cup = state.tournaments.find((x) => x.id === id);
        state.selectedId = id;
        state.pendingSlug = null;
        if (cup.stage === 'knockout') state.activeTab = 'knockout';
        else if (cup.stage === 'groups') state.activeTab = 'groups';
        else if (cup.stage === 'draw') state.activeTab = 'draw';
        else state.activeTab = 'overview';
        updateBrowserUrl(cup);
        render();
      };
    });

    app.querySelectorAll('[data-del-cup]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.dataset.delCup;
        openConfirmModal('Excluir gincana?', 'Todos os dados desta gincana serão apagados.', 'Excluir', () => {
          state.tournaments = state.tournaments.filter((x) => x.id !== id);
          if (state.selectedId === id) state.selectedId = null;
          saveTournaments();
          render();
        });
      };
    });

    if (!selected) return;

    document.getElementById('btn-back-dash').onclick = () => {
      state.selectedId = null;
      state.pendingSlug = null;
      updateBrowserUrl(null);
      render();
    };
    const btnCopyLink = document.getElementById('btn-copy-link');
    if (btnCopyLink) {
      btnCopyLink.onclick = () => {
        const url = getCupShareUrl(selected);
        if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(() => showToast('Link copiado'));
        } else {
          showToast(url);
        }
      };
    }
    app.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.onclick = () => { state.activeTab = btn.dataset.tab; render(); };
    });

    const btnEditCup = document.getElementById('btn-edit-cup');
    if (btnEditCup) btnEditCup.onclick = () => openCreateModal(selected);

    const btnReset = document.getElementById('btn-reset-cup');
    if (btnReset) {
      btnReset.onclick = () => {
        openConfirmModal('Resetar gincana?', 'Apaga o sorteio e todos os resultados. Os inscritos são mantidos.', 'Resetar', () => {
          updateTournament(selected.id, (t) => ({
            ...t,
            stage: 'registration',
            drawDone: false,
            groups: [],
            groupMatches: [],
            knockoutMatches: [],
            championId: null,
          }));
          state.activeTab = 'overview';
          render();
        });
      };
    }

    const addForm = document.getElementById('add-part-form');
    if (addForm) {
      addForm.onsubmit = (e) => {
        e.preventDefault();
        const inp = document.getElementById('add-part-input');
        const names = inp.value.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
        if (!names.length) return;
        updateTournament(selected.id, (t) => {
          const existing = new Set(t.participants.map((p) => p.name.toLowerCase()));
          const added = [];
          for (const n of names) {
            if (!existing.has(n.toLowerCase())) {
              existing.add(n.toLowerCase());
              added.push({ id: genId('p'), name: n, drawSeed: Math.random() });
            }
          }
          return { ...t, participants: [...t.participants, ...added] };
        });
        document.getElementById('add-part-input')?.focus();
      };
    }

    app.querySelectorAll('[data-rem-part]').forEach((btn) => {
      btn.onclick = () => {
        const pid = btn.dataset.remPart;
        updateTournament(selected.id, (t) => ({
          ...t,
          participants: t.participants.filter((p) => p.id !== pid),
        }));
      };
    });

    const regLayGrp = document.getElementById('reg-lay-grp');
    if (regLayGrp) {
      regLayGrp.onclick = () => updateTournament(selected.id, (t) => ({ ...t, groupRoundLayout: 'groups' }));
    }
    const regLayGen = document.getElementById('reg-lay-gen');
    if (regLayGen) {
      regLayGen.onclick = () => updateTournament(selected.id, (t) => ({ ...t, groupRoundLayout: 'general' }));
    }

    const regRoundsInput = document.getElementById('reg-group-rounds');
    if (regRoundsInput) {
      regRoundsInput.onchange = (e) => {
        const val = Math.max(1, Math.min(10, Number(e.target.value) || 1));
        updateTournament(selected.id, (t) => ({ ...t, groupRoundsCount: val }));
      };
    }

    const btnCloseReg = document.getElementById('btn-close-reg');
    if (btnCloseReg) {
      btnCloseReg.onclick = () => {
        updateTournament(selected.id, (t) => ({ ...t, stage: 'draw', drawDone: false }));
        state.activeTab = 'draw';
        render();
      };
    }

    const btnRunDraw = document.getElementById('btn-run-draw');
    if (btnRunDraw) {
      btnRunDraw.onclick = () => {
        updateTournament(selected.id, (t) => performDraw(t));
      };
    }

    const btnConfirmDraw = document.getElementById('btn-confirm-draw');
    if (btnConfirmDraw) {
      btnConfirmDraw.onclick = () => {
        const rules = computeRules(selected.participants.length, selected.matchMode, selected.groupRoundsCount, selected.groupRoundLayout);
        const nextStage = rules.directKnockout ? 'knockout' : 'groups';
        updateTournament(selected.id, (t) => ({ ...t, stage: nextStage }));
        state.activeTab = nextStage;
        render();
      };
    }

    const pMap = new Map(selected.participants.map((p) => [p.id, p.name]));

    // Click player row in standings to view summary / disqualify
    app.querySelectorAll('[data-player-row]').forEach((tr) => {
      tr.onclick = () => {
        const pid = tr.dataset.playerRow;
        const { allRows } = computeGroupStandings(selected);
        const row = allRows.find((r) => r.participantId === pid);
        if (row) openPlayerSummaryModal(selected, row);
      };
    });

    // Round navigation per group
    app.querySelectorAll('[data-g-round]').forEach((btn) => {
      btn.onclick = () => {
        const [gid, rStr] = btn.dataset.gRound.split(':');
        state.groupRoundView[gid] = Number(rStr);
        render();
      };
    });

    app.querySelectorAll('[data-g-prev]').forEach((btn) => {
      btn.onclick = () => {
        const gid = btn.dataset.gPrev;
        const gMatches = selected.groupMatches.filter((m) => m.groupId === gid);
        const rounds = [...new Set(gMatches.map((m) => m.roundNumber))].sort((a, b) => a - b);
        const firstPending = gMatches.find((m) => !m.completed);
        const cur = rounds.includes(state.groupRoundView[gid])
          ? state.groupRoundView[gid]
          : (firstPending ? firstPending.roundNumber : rounds[rounds.length - 1]);
        const idx = rounds.indexOf(cur);
        if (idx > 0) {
          state.groupRoundView[gid] = rounds[idx - 1];
          render();
        }
      };
    });

    app.querySelectorAll('[data-g-next]').forEach((btn) => {
      btn.onclick = () => {
        const gid = btn.dataset.gNext;
        const gMatches = selected.groupMatches.filter((m) => m.groupId === gid);
        const rounds = [...new Set(gMatches.map((m) => m.roundNumber))].sort((a, b) => a - b);
        const firstPending = gMatches.find((m) => !m.completed);
        const cur = rounds.includes(state.groupRoundView[gid])
          ? state.groupRoundView[gid]
          : (firstPending ? firstPending.roundNumber : rounds[rounds.length - 1]);
        const idx = rounds.indexOf(cur);
        if (idx < rounds.length - 1) {
          state.groupRoundView[gid] = rounds[idx + 1];
          render();
        }
      };
    });

    app.querySelectorAll('[data-edit-gm]').forEach((btn) => {
      btn.onclick = () => {
        const mid = btn.dataset.editGm;
        const m = selected.groupMatches.find((x) => x.id === mid);
        if (!m) return;
        const gName = selected.groups.find((g) => g.id === m.groupId)?.name || '';
        const title = selected.matchMode === '1v1'
          ? `${pMap.get(m.participantIds[0])} vs ${pMap.get(m.participantIds[1])}`
          : `Rodada ${m.roundNumber}`;
        openScoreModal(
          title,
          gName,
          m.participantIds.map((id) => ({ id, name: pMap.get(id) || '' })),
          selected.metrics,
          m.scores,
          (scores) => {
            const allScored = isMatchCompleted({ ...m, scores }, selected.participants);
            if (allScored) delete state.groupRoundView[m.groupId];
            return updateTournament(
              selected.id,
              (t) => ({
                ...t,
                groupMatches: t.groupMatches.map((x) => (x.id === mid ? { ...x, scores, completed: allScored } : x)),
              }),
              true
            );
          }
        );
      };
    });

    const btnGenKo = document.getElementById('btn-gen-ko');
    if (btnGenKo) {
      btnGenKo.onclick = () => startInteractiveKoDraw(selected);
    }

    const btnStartKoDraw = document.getElementById('btn-start-ko-draw');
    if (btnStartKoDraw) {
      btnStartKoDraw.onclick = () => startInteractiveKoDraw(selected);
    }

    const btnKoNext = document.getElementById('btn-ko-next-ball');
    if (btnKoNext) {
      btnKoNext.onclick = () => drawNextKoBall(selected);
    }

    const btnKoConfirm = document.getElementById('btn-ko-confirm');
    if (btnKoConfirm) {
      btnKoConfirm.onclick = () => confirmKoDraw(selected);
    }

    const btnKoRestart = document.getElementById('btn-ko-restart');
    if (btnKoRestart) {
      btnKoRestart.onclick = () => startInteractiveKoDraw(selected);
    }

    const btnKoCancel = document.getElementById('btn-ko-cancel');
    if (btnKoCancel) {
      btnKoCancel.onclick = () => { state.koDraw = null; render(); };
    }

    app.querySelectorAll('[data-edit-km]').forEach((btn) => {
      btn.onclick = () => {
        const mid = btn.dataset.editKm;
        const m = selected.knockoutMatches.find((x) => x.id === mid);
        if (!m || !m.participantAId || !m.participantBId) return;
        const rCount = selected.knockoutMatches.filter((x) => x.roundIndex === m.roundIndex).length;
        openScoreModal(
          `${pMap.get(m.participantAId)} vs ${pMap.get(m.participantBId)}`,
          getPhaseName(rCount * 2),
          [
            { id: m.participantAId, name: pMap.get(m.participantAId) || '' },
            { id: m.participantBId, name: pMap.get(m.participantBId) || '' },
          ],
          selected.metrics,
          m.scores,
          (scores) => updateTournament(selected.id, (t) => saveKnockoutScore(t, mid, scores), true)
        );
      };
    });
  }

  render();
  initCloudSync();
})();
