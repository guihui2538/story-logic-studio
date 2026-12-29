/**
 * Story Logic Studio — Main WebUI Application Controller
 * Coordinates ComfyUI Canvas, Inspector, Plain-Chinese Live Audit Radar,
 * Welcome Launcher, 6-Step Spotlight Tour, Focus Spotlight Dimming,
 * History, File/Export & Optional LLM Copilot (100% zero-deletion).
 */
(function () {
  'use strict';

  const NODE_KINDS = window.STORY_NODE_KINDS;
  const EDGE_KINDS = window.STORY_EDGE_KINDS;
  const LLM = window.StoryLLM;
  const SKIP_WELCOME_KEY = 'sls_skip_welcome';
  const THEME_STORAGE_KEY = 'sls_theme';

  function getActiveTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function edgeDisplayColor(meta) {
    return getActiveTheme() === 'light' ? (meta.lightColor || meta.color) : meta.color;
  }

  function applyTheme(theme, persist = true) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    if (persist) {
      try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (_) {}
    }
    const btn = document.getElementById('btn-toggle-theme');
    if (btn) {
      btn.textContent = next === 'light' ? '🌙 暗色' : '☀️ 明色';
      btn.title = next === 'light' ? '切换至深邃暗色工作室主题' : '切换至极简明色工作室主题';
    }
    if (canvas) {
      canvas.renderWires();
      canvas.renderMinimap();
    }
    renderInspector();
    if (state.auditNorm) renderAuditRadar();
    if (document.getElementById('legend-modal')?.classList.contains('open')) {
      renderLegendModal();
    }
  }

  const PLAIN_CATEGORY_FALLBACK = {
    EPISTEMIC_LEAK: '角色提前剧透（信息差穿帮）',
    HARD_CONFLICT: '设定前后打架（硬冲突）',
    SPATIOTEMPORAL_CONFLICT: '人物时空分身穿帮',
    CASCADE_FAILURE: '前置条件崩塌',
    LOGIC_GAP: '剧情因果断层',
    DEUS_EX_MACHINA_RISK: '强行巧合 / 缺少铺垫',
    OOC_RISK: '人物言行违背人设（OOC）',
    MULTI_INTERPRETATION_TIEBREAK: '多套解释平局待拍板',
    UNRESOLVED_GOAL: '主线悬念未收束',
    UNPAID_FORESHADOW: '伏笔埋了没回收',
    PENDING_APPROVAL: 'AI / 推论草稿待你拍板',
    REDUNDANT_CLUE: '伪关键线索（删了不影响结论）',
    ISLAND: '孤立设定 / 未连主线',
    PREFERRED_TRUNCATED: '解释分支过多已截断（部分展示）',
    BRIDGE_OPPORTUNITY: '跨场次伏笔联动建议',
  };

  // =========================================================================
  // Application State
  // =========================================================================
  const state = {
    ledger: createStarterBlankLedger(),
    examples: [],
    currentExample: '',
    auditRaw: null,
    auditNorm: null,
    activeExtKey: 'grounded',
    showBridges: false,
    showSceneLinks: false, // Default OFF for crisp uncluttered logic graph (toggleable anytime!)
    spotlightIds: null,
    spotlightLabel: '',
    selectedNodeId: null,
    selectedEdgeId: null,
    activeLeftTab: 'nodes', // 'nodes' | 'writer'
    activeRightTab: 'inspector', // 'ai' | 'inspector' | 'audit'
    activeFactorTarget: null,
    accordionOpen: {
      dung: true,
      focus: true,
      bridges: false,
      factor: false,
    },
    workflowStep: 1,
    tour: { active: false, step: 0, timer: null, prevShowBridges: false },
    writer: {
      paragraphs: [],
      totalChars: 0,
      activeSceneId: null,
      demoRunning: false,
    },
    aiChat: {
      messages: [],
      focusOnly: false,
      compactContext: '',
      contextStats: null,
      busy: false,
      lastPromptSent: '',
    },
    blueprints: {
      list: [],
      selectedId: null,
      selectedFull: null,
    },
    proseStudio: {
      plan: null,
      auditSummary: null,
      activeSceneId: null,
      customNotesByScene: {},
      draftsByScene: {},
      promptBundleByScene: {},
      contextStatsByScene: {},
      viewMode: 'preview', // 'preview' | 'edit'
      generating: false,
      styleTouched: false,
    },
    undoStack: [],
    redoStack: [],
    deriveFocusIssue: null,
    exportModal: { filename: 'export.md', markdown: '' },
    searchPalette: { open: false, worldX: 0, worldY: 0, activeIdx: 0, items: [] },
  };

  let canvas = null;

  function createStarterBlankLedger() {
    return {
      schema_version: '2.0',
      meta: {
        title: '我的新故事',
        format: 'novel',
        genre: '悬疑 / 剧情',
        logline: '点击右侧「属性检查器」写下你的故事核心卖点与冲突。',
        act_structure: '三幕式',
        version: '2.0',
      },
      characters: [
        {
          id: 'char_protag',
          name: '主角',
          role: 'protagonist',
          core_motivation: '解开故事核心悬念',
          secrets: [],
          initial_knowledge: ['F01'],
        },
      ],
      scenes: [
        {
          id: 'S01',
          order: 1,
          act_or_chapter: '第 1 场',
          title: '故事开端（点我编辑 5 槽位）',
          summary: '在右侧属性栏填写本场戏的「谁 / 何时 / 何地 / 发生什么 / 谁新知道了什么」。',
          source_ref: 'ch01',
          slots: {
            who: ['char_protag'],
            when: '开场时刻',
            where: '核心舞台',
            what: ['触发激励事件，抛出主线悬念'],
            epistemic: {
              learns: [{ character: 'char_protag', info_id: 'F01', via: '开场亲眼目击' }],
              requires: [],
              conceals: [],
            },
          },
          hook_or_payoff: '本场结尾钩子：留下让读者想继续追问的悬念',
          position: { x: 80, y: 120 },
        },
      ],
      nodes: [
        {
          id: 'F01',
          kind: 'Fact',
          title: '第 1 条既定事实',
          text: '客观呈现的开场事件或关键物证。点击节点可在右侧修改文字，或拖右侧圆点连向其他卡片。',
          source_ref: 'ch01',
          status: 'locked',
          scene_id: 'S01',
          anchors: { who: ['主角'], when: '开场时刻', where: '核心舞台', what: ['核心道具'], theme: ['悬念'] },
          assumptions_cost: { unseeded_assumptions: 0, coincidence_level: 'low', ooc_risk: false, note: '' },
          position: { x: 450, y: 135 },
        },
        {
          id: 'Q01',
          kind: 'Question',
          title: '核心主线疑问（Q_goal）',
          text: '整个故事最核心要回答的问题是什么？（例如：真凶是谁？主角如何翻盘？）',
          source_ref: 'ch01',
          status: 'open',
          scene_id: 'S01',
          q_type: 'Q_goal',
          anchors: { who: ['主角'], when: '', where: '', what: [], theme: ['主线目标'] },
          assumptions_cost: { unseeded_assumptions: 0, coincidence_level: 'low', ooc_risk: false, note: '' },
          position: { x: 790, y: 135 },
        },
      ],
      edges: [
        {
          id: 'E01',
          source: 'F01',
          target: 'Q01',
          kind: 'supports',
          note: '开场事实引出主线核心悬念',
        },
      ],
    };
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, type = 'info', duration = 3200) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : type === 'warn' ? '⚠' : '✦';
    el.innerHTML = `<span>${icon}</span><span>${escHtml(msg)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  // =========================================================================
  // Workflow Bar & Focus Spotlight Mode
  // =========================================================================
  function setWorkflowStep(stepNum) {
    state.workflowStep = stepNum;
    document.querySelectorAll('.wf-step').forEach(btn => {
      const s = Number(btn.dataset.wfStep);
      btn.classList.toggle('active', s === stepNum);
      btn.classList.toggle('done', s < stepNum);
    });
  }

  function enterSpotlight(ids, labelText) {
    const valid = (ids || []).filter(id => canvas && canvas.findItem(id));
    if (!valid.length) return;
    state.spotlightIds = valid;
    state.spotlightLabel = labelText || `聚焦模式：仅高亮当前问题相关节点（${valid.join(', ')}）`;
    const banner = document.getElementById('spotlight-banner');
    const txt = document.getElementById('spotlight-banner-text');
    if (txt) txt.textContent = state.spotlightLabel;
    if (banner) banner.style.display = 'flex';
    canvas.setSpotlight(valid);
    canvas.focusNodes(valid, true, 0.88);
  }

  function exitSpotlight(silent = false) {
    if (!state.spotlightIds) return;
    state.spotlightIds = null;
    state.spotlightLabel = '';
    const banner = document.getElementById('spotlight-banner');
    if (banner) banner.style.display = 'none';
    if (canvas) canvas.setSpotlight(null);
    if (!silent) showToast('已退出聚焦模式，显示全部节点', 'info', 1600);
  }

  // =========================================================================
  // History (Undo / Redo)
  // =========================================================================
  function pushHistory() {
    state.undoStack.push(deepClone(state.ledger));
    if (state.undoStack.length > 40) state.undoStack.shift();
    state.redoStack = [];
    syncHistoryButtons();
  }

  function undo() {
    if (!state.undoStack.length) return;
    state.redoStack.push(deepClone(state.ledger));
    state.ledger = state.undoStack.pop();
    syncHistoryButtons();
    refreshAllViews(false);
    showToast('已撤销上一步操作', 'info', 1800);
  }

  function redo() {
    if (!state.redoStack.length) return;
    state.undoStack.push(deepClone(state.ledger));
    state.ledger = state.redoStack.pop();
    syncHistoryButtons();
    refreshAllViews(false);
    showToast('已重做操作', 'info', 1800);
  }

  function syncHistoryButtons() {
    document.getElementById('btn-undo').disabled = state.undoStack.length === 0;
    document.getElementById('btn-redo').disabled = state.redoStack.length === 0;
  }

  // =========================================================================
  // ID Generators & Ledger Helpers
  // =========================================================================
  function getAllExistingIds() {
    const ids = new Set();
    for (const s of (state.ledger.scenes || [])) ids.add(s.id);
    for (const n of (state.ledger.nodes || [])) ids.add(n.id);
    for (const e of (state.ledger.edges || [])) ids.add(e.id);
    return ids;
  }

  function generateNextId(prefix) {
    const existing = getAllExistingIds();
    let idx = 1;
    while (existing.has(`${prefix}${idx}`)) idx++;
    return `${prefix}${idx}`;
  }

  function kindPrefix(kind) {
    const map = {
      Scene: 'S', Fact: 'F', Claim: 'CL', Rule: 'R',
      Foreshadow: 'FS', Question: 'Q', Candidate: 'C', Hyp: 'H', Gap: 'G',
    };
    return map[kind] || 'N';
  }

  function addNodeOrScene(kind, worldX, worldY) {
    pushHistory();
    exitSpotlight(true);
    setWorkflowStep(2);
    const id = generateNextId(kindPrefix(kind));
    const jitterX = worldX !== undefined ? worldX : Math.round(canvas.getViewportCenterWorld().x - 130 + (Math.random() - 0.5) * 60);
    const jitterY = worldY !== undefined ? worldY : Math.round(canvas.getViewportCenterWorld().y - 60 + (Math.random() - 0.5) * 60);

    if (kind === 'Scene') {
      const maxOrder = (state.ledger.scenes || []).reduce((m, s) => Math.max(m, Number(s.order) || 0), 0);
      const scene = {
        id,
        order: maxOrder + 1,
        act_or_chapter: `第${maxOrder + 1}场`,
        title: `新场景 ${id}`,
        summary: '',
        source_ref: '',
        slots: {
          who: [],
          when: '',
          where: '',
          what: [],
          epistemic: { learns: [], requires: [], conceals: [] },
        },
        hook_or_payoff: '',
        position: { x: jitterX, y: jitterY },
      };
      state.ledger.scenes = state.ledger.scenes || [];
      state.ledger.scenes.push(scene);
    } else {
      const isPendingKind = kind === 'Candidate' || kind === 'Hyp';
      const isOpenKind = kind === 'Question' || kind === 'Gap';
      const node = {
        id,
        kind,
        title: `新${NODE_KINDS[kind]?.zh || kind} ${id}`,
        text: '',
        source_ref: '',
        status: isPendingKind ? 'pending' : (isOpenKind ? 'open' : 'locked'),
        scene_id: '',
        speaker: kind === 'Claim' ? '' : undefined,
        q_type: kind === 'Question' ? 'Q_goal' : undefined,
        anchors: { who: [], when: '', where: '', what: [], theme: [] },
        assumptions_cost: { unseeded_assumptions: 0, coincidence_level: 'low', ooc_risk: false, note: '' },
        position: { x: jitterX, y: jitterY },
      };
      state.ledger.nodes = state.ledger.nodes || [];
      state.ledger.nodes.push(node);
    }

    state.selectedNodeId = id;
    state.selectedEdgeId = null;
    switchRightTab('inspector');
    refreshAllViews(false);
    showToast(`已添加 ${NODE_KINDS[kind]?.zh || kind} (${id})`, 'success', 1800);
    return id;
  }

  function createEdge(sourceId, targetId, kind = 'supports', note = '', stayOnCurrentTab = false) {
    state.ledger.edges = state.ledger.edges || [];
    const dup = state.ledger.edges.find(e => e.source === sourceId && e.target === targetId && e.kind === kind);
    if (dup) {
      showToast('这两个节点之间已存在相同类型的连线', 'warn', 2000);
      state.selectedEdgeId = dup.id;
      state.selectedNodeId = null;
      refreshAllViews(false);
      return dup.id;
    }
    pushHistory();
    setWorkflowStep(2);
    const id = generateNextId('E');
    state.ledger.edges.push({ id, source: sourceId, target: targetId, kind, note });
    state.selectedEdgeId = id;
    state.selectedNodeId = null;
    if (!stayOnCurrentTab) switchRightTab('inspector');
    refreshAllViews(false);
    showToast(`已连接 ${sourceId} → ${targetId} (${EDGE_KINDS[kind]?.zh || kind})`, 'success', 2000);
    return id;
  }

  function showEdgeKindPicker(edgeId, clientX, clientY) {
    const picker = document.getElementById('edge-kind-picker');
    if (!picker) return;
    const edge = (state.ledger.edges || []).find(e => e.id === edgeId);
    if (!edge) return;

    picker.innerHTML = `
      <div class="edge-kind-picker-head">
        <span>选择连线语义 (${escHtml(edge.source)} → ${escHtml(edge.target)})</span>
        <button class="btn btn-ghost btn-xs" id="btn-close-edge-picker" style="height:18px;padding:0 4px">✕</button>
      </div>
      <div class="edge-kind-picker-grid">
        ${Object.entries(EDGE_KINDS).map(([k, m]) => {
          const col = edgeDisplayColor(m);
          return `<button class="edge-kind-chip" data-pick-kind="${escHtml(k)}" style="color:${col};border-color:${edge.kind === k ? col : 'var(--border-subtle)'}" title="${escHtml(m.dung)}">${escHtml(m.zh)}</button>`;
        }).join('')}
      </div>
    `;
    picker.style.display = 'flex';
    const maxW = window.innerWidth - 292;
    const maxH = window.innerHeight - 110;
    picker.style.left = `${Math.max(12, Math.min(clientX - 120, maxW))}px`;
    picker.style.top = `${Math.max(60, Math.min(clientY + 12, maxH))}px`;

    picker.querySelector('#btn-close-edge-picker')?.addEventListener('click', closeEdgeKindPicker);
    picker.querySelectorAll('[data-pick-kind]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextKind = btn.dataset.pickKind;
        edge.kind = nextKind;
        closeEdgeKindPicker();
        refreshAllViews(false);
        showToast(`连线 ${edge.source} → ${edge.target} 已设为「${EDGE_KINDS[nextKind]?.zh || nextKind}」`, 'success', 1800);
        if (state.auditRaw) runAudit(false);
      });
    });
  }

  function closeEdgeKindPicker() {
    const picker = document.getElementById('edge-kind-picker');
    if (picker) picker.style.display = 'none';
  }

  function deleteSelected() {
    if (state.selectedNodeId) {
      const id = state.selectedNodeId;
      pushHistory();
      const wasScene = (state.ledger.scenes || []).some(s => s.id === id);
      state.ledger.scenes = (state.ledger.scenes || []).filter(s => s.id !== id);
      state.ledger.nodes = (state.ledger.nodes || []).filter(n => n.id !== id);
      state.ledger.edges = (state.ledger.edges || []).filter(e => e.source !== id && e.target !== id);

      // Scrub ALL dangling references so schema stays 100% valid after deletion!
      if (wasScene) {
        for (const n of (state.ledger.nodes || [])) {
          if (n.scene_id === id) n.scene_id = '';
        }
        if (state.writer.activeSceneId === id) {
          const rem = state.ledger.scenes || [];
          state.writer.activeSceneId = rem.length ? rem[rem.length - 1].id : null;
        }
      } else {
        for (const sc of (state.ledger.scenes || [])) {
          const epi = sc.slots && sc.slots.epistemic;
          if (!epi) continue;
          if (Array.isArray(epi.learns)) epi.learns = epi.learns.filter(x => x && x.info_id !== id);
          if (Array.isArray(epi.requires)) epi.requires = epi.requires.filter(x => x && x.info_id !== id);
          if (Array.isArray(epi.conceals)) epi.conceals = epi.conceals.filter(x => x && x.info_id !== id);
        }
        for (const ch of (state.ledger.characters || [])) {
          if (Array.isArray(ch.initial_knowledge)) {
            ch.initial_knowledge = ch.initial_knowledge.filter(k => k !== id);
          }
        }
        if (Array.isArray(state.ledger.rules)) {
          state.ledger.rules = state.ledger.rules.filter(r => {
            if (!r || typeof r !== 'object') return false;
            if (r.conclusion_id === id) return false;
            if (Array.isArray(r.required_premises) && r.required_premises.includes(id)) return false;
            return true;
          });
        }
      }

      if (state.spotlightIds && state.spotlightIds.includes(id)) {
        exitSpotlight(true);
      }
      state.selectedNodeId = null;
      refreshAllViews(false);
      showToast(`已删除 ${wasScene ? '场景' : '节点'} ${id} 并清理全部关联引用`, 'info', 2200);
      if (state.auditRaw) runAudit(false);
      return;
    }
    if (state.selectedEdgeId) {
      const id = state.selectedEdgeId;
      pushHistory();
      state.ledger.edges = (state.ledger.edges || []).filter(e => e.id !== id);
      state.selectedEdgeId = null;
      refreshAllViews(false);
      showToast(`已删除连线 ${id}`, 'info', 1800);
      if (state.auditRaw) runAudit(false);
    }
  }

  function promoteNode(nodeId) {
    const node = (state.ledger.nodes || []).find(n => n.id === nodeId);
    if (!node) return;
    pushHistory();
    if (node.kind === 'Candidate' || node.kind === 'Hyp') {
      node.kind = 'Fact';
    }
    node.status = 'locked';
    refreshAllViews(false);
    showToast(`已拍板转正：${node.id} (${node.title}) → 硬事实 [LOCKED]`, 'success');
    if (state.auditRaw) {
      runAudit(false);
    }
  }

  function setNodeStatusQuick(nodeId, nextStatus, labelZh) {
    const node = (state.ledger.nodes || []).find(n => n.id === nodeId);
    if (!node) return;
    pushHistory();
    node.status = nextStatus;
    refreshAllViews(false);
    showToast(`已将 ${node.id} 标记为「${labelZh}」`, 'success');
    if (state.auditRaw) {
      runAudit(false);
    }
  }

  function adoptSwansonBridge(br) {
    const src = br.source || br.node_a || br.from;
    const tgt = br.target || br.node_b || br.to;
    if (!src || !tgt) return;
    const anchor = br.anchor || br.shared_anchor || (Array.isArray(br.shared_anchors) ? br.shared_anchors.join(' / ') : '共享锚点');
    createEdge(src, tgt, 'foreshadows', `采纳伏笔联动桥接（共享锚点：${anchor}）`, true);
    if (state.auditRaw) {
      runAudit(false);
    }
  }

  function startBlankStory() {
    pushHistory();
    exitSpotlight(true);
    resetProseStudioState();
    state.ledger = createStarterBlankLedger();
    state.currentExample = '';
    const sel = document.getElementById('example-switcher');
    if (sel) sel.value = '';
    state.auditRaw = null;
    state.auditNorm = null;
    state.activeExtKey = 'grounded';
    state.selectedNodeId = 'S01';
    state.selectedEdgeId = null;
    document.getElementById('audit-count-badge').style.display = 'none';
    syncTopbarMeta();
    renderAuditEmptyState();
    switchRightTab('inspector');
    // Reset writer manuscript state for fresh story
    state.writer.paragraphs = [];
    state.writer.totalChars = 0;
    state.writer.activeSceneId = 'S01';
    renderWriterParagraphList();
    setWorkflowStep(2);
    refreshAllViews(true);
    showToast('已创建 3 节点空白起步画布，点选卡片即可在右侧修改！', 'success', 3200);
  }

  // =========================================================================
  // Audit Response Normalizer
  // =========================================================================
  function normalizeAuditResult(raw) {
    if (!raw || typeof raw !== 'object') return null;

    const dung = raw.dung || {};
    const groundedRaw = dung.grounded || {};
    const grounded = { in: new Set(), out: new Set(), undecided: new Set() };

    if (groundedRaw && !Array.isArray(groundedRaw)) {
      if (Array.isArray(groundedRaw.in) || Array.isArray(groundedRaw.out)) {
        (groundedRaw.in || []).forEach(id => grounded.in.add(id));
        (groundedRaw.out || []).forEach(id => grounded.out.add(id));
        (groundedRaw.undecided || []).forEach(id => grounded.undecided.add(id));
      } else {
        for (const [nid, lbl] of Object.entries(groundedRaw)) {
          if (lbl === 'IN') grounded.in.add(nid);
          else if (lbl === 'OUT') grounded.out.add(nid);
          else grounded.undecided.add(nid);
        }
      }
    }

    const prefListRaw = dung.preferred_extensions || [];
    const preferred = prefListRaw.map((ext, idx) => {
      if (Array.isArray(ext)) {
        return {
          key: `pref_${idx}`,
          label: `解释分支 #${idx + 1}`,
          in: new Set(ext),
          out: new Set(),
          undecided: new Set(),
          distinguishing: [],
        };
      }
      return {
        key: `pref_${idx}`,
        label: ext.label || `解释分支 #${idx + 1}`,
        in: new Set(ext.in_nodes || ext.in || ext.IN || []),
        out: new Set(ext.out_nodes || ext.out || ext.OUT || []),
        undecided: new Set(ext.undecided_nodes || ext.undecided || ext.UNDECIDED || []),
        distinguishing: ext.distinguishing_in || [],
      };
    });

    const claimHonesty = dung.claim_honesty || {};
    const underminedClaims = dung.undermined_claims || [];
    const hardConflicts = dung.hard_conflicts || raw.hard_conflicts || [];
    const cascadeFailures = dung.cascade_failures || raw.cascade_failures || [];
    const epistemicLeaks = (raw.epistemic && raw.epistemic.leaks) || raw.epistemic_leaks || [];
    const spatioConflicts = (raw.spatiotemporal && raw.spatiotemporal.conflicts) || raw.spatiotemporal_conflicts || [];
    const sieve2 = raw.sieve2 || {};
    const islands = sieve2.orphan_islands || raw.orphan_islands || [];
    const unpaidForeshadows = sieve2.unpaid_foreshadows || raw.unpaid_foreshadows || [];
    const sieve3 = raw.sieve3 || {};
    const deusEx = [
      ...(sieve3.deus_ex_machina_warnings || []),
      ...(sieve3.ooc_warnings || []),
    ];
    const bridges = raw.bridges || raw.swanson_bridges || [];
    const focusQueue = raw.focus_queue || [];
    const allIssues = raw.all_issues || focusQueue;
    const factorAudit = raw.factor_audit || raw.factor_sensitivity || null;
    const stats = raw.stats || {};

    return {
      raw,
      grounded,
      preferred,
      claimHonesty,
      underminedClaims,
      hardConflicts,
      cascadeFailures,
      epistemicLeaks,
      spatioConflicts,
      islands,
      unpaidForeshadows,
      deusEx,
      bridges,
      focusQueue,
      allIssues,
      factorAudit,
      stats,
    };
  }

  function buildCanvasOverlayFromAudit() {
    const norm = state.auditNorm;
    if (!norm) {
      return {
        extStatusMap: {},
        nodeBadges: {},
        brokenHonestIds: new Set(),
        leakedRequires: new Set(),
        bridges: [],
        showBridges: state.showBridges,
        showSceneLinks: state.showSceneLinks,
        spotlightIds: state.spotlightIds ? new Set(state.spotlightIds) : null,
      };
    }

    const extStatusMap = {};
    const nodeIds = new Set((state.ledger.nodes || []).map(n => n.id));
    let activeSet = norm.grounded;
    if (state.activeExtKey !== 'grounded') {
      const found = norm.preferred.find(p => p.key === state.activeExtKey);
      if (found) activeSet = found;
    }

    for (const nid of nodeIds) {
      if (activeSet.in.has(nid)) extStatusMap[nid] = 'IN';
      else if (activeSet.out.has(nid)) extStatusMap[nid] = 'OUT';
      else if (activeSet.undecided.has(nid)) extStatusMap[nid] = 'UNDECIDED';
    }

    const brokenHonestIds = new Set();
    for (const uc of norm.underminedClaims) {
      if (uc.claim_id) brokenHonestIds.add(uc.claim_id);
      if (uc.p_honest_id) brokenHonestIds.add(uc.p_honest_id);
    }
    for (const [cid, info] of Object.entries(norm.claimHonesty)) {
      if (info && info.p_honest_status === 'OUT') {
        brokenHonestIds.add(cid);
        if (info.p_honest_id) brokenHonestIds.add(info.p_honest_id);
      }
    }
    for (const n of (state.ledger.nodes || [])) {
      if (n.kind === 'Claim' && extStatusMap[n.id] === 'OUT') {
        brokenHonestIds.add(n.id);
      }
    }

    const leakedRequires = new Set();
    for (const leak of norm.epistemicLeaks) {
      const sid = leak.scene_id || '';
      const info = leak.info_id || '';
      if (sid && info) {
        leakedRequires.add(`${sid}::${info}`);
        if (leak.character) leakedRequires.add(`${sid}::${leak.character}::${info}`);
        if (leak.character_display) leakedRequires.add(`${sid}::${leak.character_display}::${info}`);
      }
    }

    const nodeBadges = {};
    const addBadge = (id, text, cls) => {
      if (!id) return;
      if (!nodeBadges[id]) nodeBadges[id] = [];
      if (!nodeBadges[id].some(b => b.text === text)) {
        nodeBadges[id].push({ text, cls });
      }
    };

    for (const leak of norm.epistemicLeaks) {
      addBadge(leak.scene_id, '👁 信息差穿帮', 'leak');
      if (leak.info_id) addBadge(leak.info_id, '👁 提前剧透', 'leak');
    }
    for (const sc of norm.spatioConflicts) {
      for (const sid of (sc.scene_ids || [])) addBadge(sid, '⏱ 时空分身', 'crit');
    }
    for (const hc of norm.hardConflicts) {
      for (const nid of (hc.node_ids || [])) addBadge(nid, '🔴 设定打架', 'crit');
    }
    for (const cf of norm.cascadeFailures) {
      addBadge(cf.node_id, '⛓ 前提塌方', 'crit');
    }
    for (const dw of norm.deusEx) {
      addBadge(dw.node_id, '⚡ 强行巧合', 'warn');
    }
    for (const uf of norm.unpaidForeshadows) {
      addBadge(uf.node_id, '🔫 伏笔未收', 'warn');
    }
    for (const isl of norm.islands) {
      addBadge(isl.node_id, '🏝 孤立设定', 'info');
    }
    for (const item of norm.allIssues) {
      const type = item.type || '';
      const ids = [...(item.node_ids || []), ...(item.scene_ids || [])];
      if (type === 'LOGIC_GAP') ids.forEach(id => addBadge(id, '🕳 因果断层', 'crit'));
      if (type === 'PENDING_APPROVAL') ids.forEach(id => addBadge(id, '⏳ 待你拍板', 'info'));
    }

    return {
      extStatusMap,
      nodeBadges,
      brokenHonestIds,
      leakedRequires,
      bridges: norm.bridges,
      showBridges: state.showBridges,
      showSceneLinks: state.showSceneLinks,
      spotlightIds: state.spotlightIds ? new Set(state.spotlightIds) : null,
    };
  }

  // =========================================================================
  // Backend API Interactions
  // =========================================================================
  async function loadExamplesList() {
    try {
      const res = await fetch('/api/examples');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.examples = Array.isArray(data) ? data : (data.examples || []);
      const sel = document.getElementById('example-switcher');
      sel.innerHTML = '<option value="">✨ 切换内置范例...</option>';
      for (const ex of state.examples) {
        const opt = document.createElement('option');
        opt.value = ex.name || ex.id || ex.filename;
        const fmtIcon = ex.is_tutorial ? '🎓' : (ex.format === 'short_drama' ? '📱' : ex.format === 'mystery_script' ? '🔍' : '📖');
        opt.textContent = `${fmtIcon} ${ex.title || opt.value}`;
        sel.appendChild(opt);
      }

      // Default boot loads the spacious beginner tutorial ledger first!
      const tutorial = state.examples.find(e => e.is_tutorial || (e.name || '').includes('quickstart'))
        || state.examples[0];
      if (tutorial) {
        const exName = tutorial.name || tutorial.id || tutorial.filename;
        sel.value = exName;
        await loadExample(exName, true);
      } else {
        refreshAllViews(true);
      }
    } catch (err) {
      console.error('Failed to load examples:', err);
      refreshAllViews(true);
    }

    // Show First-Open Welcome Launcher unless user opted out
    let skip = false;
    try { skip = localStorage.getItem(SKIP_WELCOME_KEY) === '1'; } catch (_) {}
    if (!skip) {
      openWelcomeModal();
    }
  }

  async function loadExample(name, silentToast = false) {
    if (!name) return;
    try {
      const res = await fetch(`/api/examples/${encodeURIComponent(name)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ledger = await res.json();
      exitSpotlight(true);
      state.ledger = ledger;
      state.currentExample = name;
      const sel = document.getElementById('example-switcher');
      if (sel) sel.value = name;
      state.auditRaw = null;
      state.auditNorm = null;
      state.activeExtKey = 'grounded';
      state.showBridges = false;
      state.selectedNodeId = null;
      state.selectedEdgeId = null;
      state.undoStack = [];
      state.redoStack = [];
      state.writer.paragraphs = [];
      state.writer.totalChars = 0;
      state.writer.activeSceneId = (ledger.scenes && ledger.scenes.length) ? ledger.scenes[ledger.scenes.length - 1].id : null;
      resetProseStudioState();
      renderWriterParagraphList();
      syncHistoryButtons();
      syncTopbarMeta();
      document.getElementById('audit-count-badge').style.display = 'none';
      renderAuditEmptyState();
      setWorkflowStep(1);
      refreshAllViews(true);
      if (!silentToast) {
        showToast(`已加载：${ledger.meta?.title || name}`, 'success', 2400);
      }
    } catch (err) {
      showToast(`加载范例失败: ${err.message}`, 'error');
    }
  }

  function applyAuditPayload(data, switchToAuditTab = false) {
    state.auditRaw = data;
    state.auditNorm = normalizeAuditResult(data);
    if (state.activeExtKey !== 'grounded' && !state.auditNorm.preferred.some(p => p.key === state.activeExtKey)) {
      state.activeExtKey = 'grounded';
    }
    const badge = document.getElementById('audit-count-badge');
    const issueCount = state.auditNorm.focusQueue.length;
    if (badge) {
      badge.textContent = String(issueCount);
      badge.className = `tab-badge${issueCount === 0 ? ' ok' : ''}`;
      badge.style.display = 'inline-block';
    }
    setWorkflowStep(3);
    if (switchToAuditTab) switchRightTab('audit');
  }

  async function runAudit(switchToAuditTab = true) {
    const btn = document.getElementById('btn-run-audit');
    btn.classList.add('loading');
    const origHtml = btn.innerHTML;
    btn.innerHTML = '<span>⏳ 逻辑体检中...</span>';

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ledger: state.ledger, top_k: 12 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      applyAuditPayload(data, switchToAuditTab);
      refreshAllViews(false);
      renderAuditRadar();
      const issueCount = state.auditNorm.focusQueue.length;
      showToast(`逻辑体检完成：发现 ${issueCount} 项待修问题 · ${state.auditNorm.preferred.length} 套自洽解释`, issueCount > 0 ? 'warn' : 'success');
    } catch (err) {
      showToast(`审计运行失败: ${err.message}`, 'error', 4200);
    } finally {
      btn.classList.remove('loading');
      btn.innerHTML = origHtml;
    }
  }

  async function exportMarkdown(kind) {
    const endpoint = kind === 'outline' ? '/api/export/outline' : '/api/export/report';
    const label = kind === 'outline' ? '反向大纲 (Reverse Outline)' : '逻辑审计报告 (Audit Report)';
    const slug = (state.ledger.meta?.title || 'story').replace(/[\\/:*?"<>|\s]+/g, '_');
    const filename = `${slug}_${kind}.md`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ledger: state.ledger }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const md = data.markdown || data.content || '';
      openExportModal(label, filename, md);
    } catch (err) {
      showToast(`生成${label}失败: ${err.message}`, 'error');
    }
  }

  // =========================================================================
  // Rendering Orchestration
  // =========================================================================
  function syncTopbarMeta() {
    const meta = state.ledger.meta || {};
    const titleStr = meta.title || '未命名故事';
    const titleInp = document.getElementById('project-title');
    if (titleInp) {
      titleInp.value = titleStr;
      titleInp.title = `${titleStr}（点击编辑项目名称）`;
    }
    const fmtSel = document.getElementById('project-format');
    if ([...fmtSel.options].some(o => o.value === meta.format)) {
      fmtSel.value = meta.format;
    }
  }

  function fitCanvasAfterLayoutShift() {
    if (!canvas) return;
    const doRefit = () => {
      if (!canvas) return;
      if (!state.spotlightIds && !state.tour.active) {
        canvas.fitToView(false);
      } else {
        canvas.renderMinimap();
      }
    };
    requestAnimationFrame(doRefit);
    setTimeout(doRefit, 240);
  }

  let _ctxRefreshTimer = null;
  function scheduleContextRefresh() {
    if (_ctxRefreshTimer) clearTimeout(_ctxRefreshTimer);
    _ctxRefreshTimer = setTimeout(() => { refreshCompactContext(); }, 180);
  }

  function refreshAllViews(fitView = false) {
    if (!canvas) return;
    canvas.setOverlay(buildCanvasOverlayFromAudit());
    canvas.setLedger(state.ledger);
    canvas.setSelection(state.selectedNodeId, state.selectedEdgeId);
    if (fitView) {
      requestAnimationFrame(() => canvas.fitToView(false));
    }
    renderInspector();
    if (state.auditNorm) {
      renderAuditRadar();
    }
    syncBridgeToggleButtons();
    scheduleContextRefresh();
  }

  function switchLeftTab(tabName) {
    state.activeLeftTab = tabName;
    const dock = document.getElementById('left-dock');
    const ws = document.getElementById('studio-workspace');
    dock.classList.remove('collapsed');
    ws.classList.remove('left-collapsed');
    document.getElementById('btn-toggle-left').textContent = '◀';
    dock.classList.toggle('mode-writer', tabName === 'writer');

    document.querySelectorAll('[data-left-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.leftTab === tabName);
    });
    document.getElementById('left-pane-nodes').classList.toggle('active', tabName === 'nodes');
    document.getElementById('left-pane-writer').classList.toggle('active', tabName === 'writer');
    const topBtn = document.getElementById('btn-open-writer');
    if (topBtn) topBtn.classList.toggle('active', tabName === 'writer');

    if (tabName === 'writer') {
      refreshCompactContext();
      renderWriterParagraphList();
    }
    fitCanvasAfterLayoutShift();
  }

  function switchRightTab(tabName) {
    state.activeRightTab = tabName;
    const ws = document.getElementById('studio-workspace');
    ws.classList.remove('right-collapsed');
    document.getElementById('btn-toggle-right').textContent = '▶';

    document.querySelectorAll('#right-panel .panel-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.getElementById('pane-ai').classList.toggle('active', tabName === 'ai');
    document.getElementById('pane-inspector').classList.toggle('active', tabName === 'inspector');
    document.getElementById('pane-audit').classList.toggle('active', tabName === 'audit');

    const aiTopBtn = document.getElementById('btn-open-copilot');
    if (aiTopBtn) aiTopBtn.classList.toggle('active', tabName === 'ai');

    if (tabName === 'ai') {
      hydrateLlmSettingsForm();
      refreshCompactContext();
      renderAiChatStream();
    }
  }

  function syncBridgeToggleButtons() {
    const tbBtn = document.getElementById('btn-toggle-bridges');
    if (tbBtn) tbBtn.classList.toggle('active', state.showBridges);
    const scBtn = document.getElementById('btn-toggle-scene-links');
    if (scBtn) scBtn.classList.toggle('active-blue', state.showSceneLinks);
  }

  // =========================================================================
  // Left Node Library Dock
  // =========================================================================
  function renderNodeLibrary(filterText = '') {
    const root = document.getElementById('node-palette-list');
    const q = filterText.trim().toLowerCase();
    const groups = new Map();
    for (const [kind, meta] of Object.entries(NODE_KINDS)) {
      if (q && !`${kind} ${meta.zh} ${meta.desc}`.toLowerCase().includes(q)) continue;
      if (!groups.has(meta.cat)) groups.set(meta.cat, []);
      groups.get(meta.cat).push({ kind, ...meta });
    }

    let html = '';
    for (const [cat, items] of groups.entries()) {
      html += `<div class="dock-group-title">${escHtml(cat)}</div>`;
      for (const it of items) {
        const isDashed = it.kind === 'Candidate' || it.kind === 'Hyp' || it.kind === 'Gap';
        html += `
          <div class="palette-item" draggable="true" data-kind="${escHtml(it.kind)}" title="点击添加或拖拽到画布：${escHtml(it.desc)}">
            <div class="palette-swatch" style="background:${it.color};${isDashed ? 'opacity:0.85;border:1px dashed #fff;' : ''}"></div>
            <div class="palette-info">
              <div class="palette-name">
                <span>${escHtml(it.zh)}</span>
                <span class="palette-tag">${escHtml(it.label)}</span>
              </div>
              <div class="palette-desc">${escHtml(it.desc)}</div>
            </div>
          </div>
        `;
      }
    }
    root.innerHTML = html || '<div style="color:var(--text-muted);font-size:12px;padding:8px">无匹配节点类型</div>';

    root.querySelectorAll('.palette-item').forEach(el => {
      el.addEventListener('click', () => addNodeOrScene(el.dataset.kind));
      el.addEventListener('dragstart', (ev) => {
        ev.dataTransfer.setData('text/story-node-kind', el.dataset.kind);
        ev.dataTransfer.effectAllowed = 'copy';
      });
    });
  }

  // =========================================================================
  // Tab 1: Inspector Renderer (Project / Node / 5-Slot Scene / Edge)
  // =========================================================================
  function renderInspector() {
    const root = document.getElementById('inspector-root');
    if (!root) return;

    if (state.selectedEdgeId) {
      const edge = (state.ledger.edges || []).find(e => e.id === state.selectedEdgeId);
      if (edge) {
        renderEdgeInspector(root, edge);
        return;
      }
    }

    if (state.selectedNodeId) {
      const scene = (state.ledger.scenes || []).find(s => s.id === state.selectedNodeId);
      if (scene) {
        renderSceneInspector(root, scene);
        return;
      }
      const node = (state.ledger.nodes || []).find(n => n.id === state.selectedNodeId);
      if (node) {
        renderNodeInspector(root, node);
        return;
      }
    }

    renderProjectInspector(root);
  }

  function renderProjectInspector(root) {
    const meta = state.ledger.meta || (state.ledger.meta = {});
    const chars = state.ledger.characters || (state.ledger.characters = []);

    root.innerHTML = `
      <div class="insp-card">
        <div class="insp-card-title">
          <span>📋 项目元数据 (Story Meta)</span>
          <span style="font-family:var(--font-mono);color:var(--text-muted)">v${escHtml(meta.version || '2.0')}</span>
        </div>
        <div class="field-row">
          <label class="field-label">作品标题</label>
          <input id="insp-meta-title" class="field-input" value="${escHtml(meta.title || '')}" />
        </div>
        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">类型 / 题材</label>
            <input id="insp-meta-genre" class="field-input" value="${escHtml(meta.genre || '')}" placeholder="如：古典密室推理" />
          </div>
          <div class="field-row">
            <label class="field-label">结构模板</label>
            <input id="insp-meta-act" class="field-input" value="${escHtml(meta.act_structure || '')}" placeholder="三幕式 / 黄金三章" />
          </div>
        </div>
        <div class="field-row">
          <label class="field-label">一句话梗概 (Logline)</label>
          <textarea id="insp-meta-logline" class="field-textarea">${escHtml(meta.logline || '')}</textarea>
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">
          <span>👥 角色与开场已知信息 (${chars.length})</span>
          <button id="btn-add-char" class="btn btn-xs btn-promote">+ 添加角色</button>
        </div>
        <div id="insp-char-list" style="display:flex;flex-direction:column;gap:8px">
          ${chars.length ? chars.map((ch, idx) => `
            <div class="subtle-row-box" style="border-radius:7px;padding:8px;display:flex;flex-direction:column;gap:5px">
              <div style="display:flex;gap:5px;align-items:center">
                <input class="field-input char-name" data-idx="${idx}" value="${escHtml(ch.name || '')}" placeholder="角色名" style="flex:1;font-weight:600" />
                <input class="field-input char-role" data-idx="${idx}" value="${escHtml(ch.role || '')}" placeholder="身份/定位" style="width:92px" />
                <button class="btn btn-danger btn-xs btn-del-char" data-idx="${idx}" title="移除角色">×</button>
              </div>
              <input class="field-input char-init" data-idx="${idx}" value="${escHtml((ch.initial_knowledge || []).join(', '))}" placeholder="开场前已知 info_id（逗号分隔，如 F01）" style="font-family:var(--font-mono);font-size:11px" />
            </div>
          `).join('') : '<div style="font-size:11.5px;color:var(--text-muted)">暂无角色记录。点击「+ 添加角色」以设定初始知情边界。</div>'}
        </div>
      </div>
    `;

    root.querySelector('#insp-meta-title').addEventListener('change', (e) => {
      pushHistory(); meta.title = e.target.value; syncTopbarMeta();
    });
    root.querySelector('#insp-meta-genre').addEventListener('change', (e) => { pushHistory(); meta.genre = e.target.value; });
    root.querySelector('#insp-meta-act').addEventListener('change', (e) => { pushHistory(); meta.act_structure = e.target.value; });
    root.querySelector('#insp-meta-logline').addEventListener('change', (e) => { pushHistory(); meta.logline = e.target.value; });

    root.querySelector('#btn-add-char').addEventListener('click', () => {
      pushHistory();
      chars.push({ id: `CH${chars.length + 1}`, name: `角色${chars.length + 1}`, role: '', core_motivation: '', secrets: [], initial_knowledge: [] });
      renderInspector();
    });
    root.querySelectorAll('.char-name').forEach(inp => inp.addEventListener('change', e => { pushHistory(); chars[Number(e.target.dataset.idx)].name = e.target.value; }));
    root.querySelectorAll('.char-role').forEach(inp => inp.addEventListener('change', e => { pushHistory(); chars[Number(e.target.dataset.idx)].role = e.target.value; }));
    root.querySelectorAll('.char-init').forEach(inp => inp.addEventListener('change', e => {
      pushHistory();
      chars[Number(e.target.dataset.idx)].initial_knowledge = e.target.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
    }));
    root.querySelectorAll('.btn-del-char').forEach(btn => btn.addEventListener('click', e => {
      pushHistory();
      chars.splice(Number(e.target.dataset.idx), 1);
      renderInspector();
    }));
  }

  function renderNodeInspector(root, node) {
    const kindMeta = NODE_KINDS[node.kind] || NODE_KINDS.Fact;
    const anchors = node.anchors || { who: [], when: '', where: '', what: [], theme: [] };
    const cost = node.assumptions_cost || { unseeded_assumptions: 0, coincidence_level: 'low', ooc_risk: false, note: '' };
    const scenes = state.ledger.scenes || [];
    const chars = state.ledger.characters || [];
    const relatedEdges = (state.ledger.edges || []).filter(e => e.source === node.id || e.target === node.id);
    const isPending = (
      node.status === 'pending' ||
      ((node.kind === 'Candidate' || node.kind === 'Hyp') && !['locked', 'red_herring', 'cold_backup', 'resolved'].includes(node.status))
    );

    root.innerHTML = `
      <div class="insp-card" style="border-top:3px solid ${kindMeta.color}">
        <div class="insp-card-title">
          <span>${escHtml(kindMeta.zh)} (${escHtml(node.kind)})</span>
          <span class="node-id-badge">${escHtml(node.id)}</span>
        </div>

        ${isPending ? `
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button id="insp-btn-promote" class="btn btn-promote btn-sm" style="flex:1">✓ 拍板转正为硬事实</button>
            <button id="insp-btn-redherring" class="btn btn-warn btn-sm">🏷 烟雾弹</button>
            <button id="insp-btn-cold" class="btn btn-sm">❄ 冷备份</button>
          </div>
        ` : ''}

        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">节点类型 (Kind)</label>
            <select id="insp-node-kind" class="field-select">
              ${Object.keys(NODE_KINDS).filter(k => k !== 'Scene').map(k => `<option value="${k}" ${node.kind === k ? 'selected' : ''}>${NODE_KINDS[k].zh} (${k})</option>`).join('')}
            </select>
          </div>
          <div class="field-row">
            <label class="field-label">审计状态 (Status)</label>
            <select id="insp-node-status" class="field-select">
              <option value="locked" ${node.status === 'locked' ? 'selected' : ''}>locked (已锁定)</option>
              <option value="pending" ${node.status === 'pending' ? 'selected' : ''}>pending (待拍板)</option>
              <option value="red_herring" ${node.status === 'red_herring' ? 'selected' : ''}>red_herring (烟雾弹)</option>
              <option value="cold_backup" ${node.status === 'cold_backup' ? 'selected' : ''}>cold_backup (冷备份)</option>
              <option value="open" ${node.status === 'open' ? 'selected' : ''}>open (待解)</option>
              <option value="resolved" ${node.status === 'resolved' ? 'selected' : ''}>resolved (已解)</option>
            </select>
          </div>
        </div>

        <div class="field-row">
          <label class="field-label">标题 (Title)</label>
          <input id="insp-node-title" class="field-input" value="${escHtml(node.title || '')}" />
        </div>

        <div class="field-row">
          <label class="field-label">详细陈述 / 证据内容</label>
          <textarea id="insp-node-text" class="field-textarea">${escHtml(node.text || '')}</textarea>
        </div>

        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">所属场景 (scene_id)</label>
            <select id="insp-node-scene" class="field-select">
              <option value="">（全局 / 跨场景）</option>
              ${scenes.map(s => `<option value="${escHtml(s.id)}" ${node.scene_id === s.id ? 'selected' : ''}>${escHtml(s.id)} · ${escHtml(s.title || '')}</option>`).join('')}
            </select>
          </div>
          <div class="field-row">
            <label class="field-label">出处锚点 (source_ref)</label>
            <input id="insp-node-ref" class="field-input" value="${escHtml(node.source_ref || '')}" placeholder="如：第2章 p.14" />
          </div>
        </div>

        ${node.kind === 'Claim' ? `
          <div class="field-row-2">
            <div class="field-row">
              <label class="field-label">发言角色 (speaker)</label>
              <input id="insp-node-speaker" class="field-input" list="char-datalist" value="${escHtml(node.speaker || '')}" placeholder="如：管家" />
              <datalist id="char-datalist">${chars.map(c => `<option value="${escHtml(c.id)}">${escHtml(c.name)}</option>`).join('')}</datalist>
            </div>
            <div class="field-row">
              <label class="field-label">诚实前提 (p_honest_id)</label>
              <input id="insp-node-phonest" class="field-input" value="${escHtml(node.p_honest_id || '')}" placeholder="自动: P_honest_${escHtml(node.id)}" style="font-family:var(--font-mono);font-size:11px" />
            </div>
          </div>
        ` : ''}

        ${node.kind === 'Question' ? `
          <div class="field-row">
            <label class="field-label">疑问分类 (q_type)</label>
            <select id="insp-node-qtype" class="field-select">
              <option value="Q_goal" ${node.q_type === 'Q_goal' ? 'selected' : ''}>Q_goal (核心目标疑问)</option>
              <option value="Q_conflict" ${node.q_type === 'Q_conflict' ? 'selected' : ''}>Q_conflict (场景冲突疑问)</option>
              <option value="Q_tiebreak" ${node.q_type === 'Q_tiebreak' ? 'selected' : ''}>Q_tiebreak (多套解释破局疑问)</option>
            </select>
          </div>
        ` : ''}
      </div>

      <div class="insp-card">
        <div class="insp-card-title">🔗 跨场伏笔联动锚点 (Anchors)</div>
        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">人物 (who)</label>
            <input id="insp-anc-who" class="field-input" value="${escHtml((anchors.who || []).join(', '))}" placeholder="逗号分隔" />
          </div>
          <div class="field-row">
            <label class="field-label">物品/事件 (what)</label>
            <input id="insp-anc-what" class="field-input" value="${escHtml((anchors.what || []).join(', '))}" placeholder="红泥, 钥匙" />
          </div>
        </div>
        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">地点 (where)</label>
            <input id="insp-anc-where" class="field-input" value="${escHtml(anchors.where || '')}" />
          </div>
          <div class="field-row">
            <label class="field-label">主题词 (theme)</label>
            <input id="insp-anc-theme" class="field-input" value="${escHtml((anchors.theme || []).join(', '))}" placeholder="背叛, 身份" />
          </div>
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">⚖ 合理性与巧合代价 (防机械降神)</div>
        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">未铺垫假设数</label>
            <input id="insp-cost-unseeded" class="field-input" type="number" min="0" max="10" value="${Number(cost.unseeded_assumptions || 0)}" />
          </div>
          <div class="field-row">
            <label class="field-label">巧合程度</label>
            <select id="insp-cost-coinc" class="field-select">
              <option value="low" ${cost.coincidence_level === 'low' ? 'selected' : ''}>low (自然合理)</option>
              <option value="medium" ${cost.coincidence_level === 'medium' ? 'selected' : ''}>medium (轻度巧合)</option>
              <option value="high" ${cost.coincidence_level === 'high' ? 'selected' : ''}>high (高危机械降神)</option>
            </select>
          </div>
        </div>
        <label class="field-checkbox-row">
          <input id="insp-cost-ooc" type="checkbox" ${cost.ooc_risk ? 'checked' : ''} />
          <span>存在人设崩塌 / OOC 风险</span>
        </label>
        <input id="insp-cost-note" class="field-input" value="${escHtml(cost.note || '')}" placeholder="代价说明（可选）" />
      </div>

      <div class="insp-card">
        <div class="insp-card-title">⇄ 关联连线 (${relatedEdges.length})</div>
        ${relatedEdges.length ? relatedEdges.map(e => {
          const em = EDGE_KINDS[e.kind] || EDGE_KINDS.supports;
          const isOut = e.source === node.id;
          const peer = isOut ? e.target : e.source;
          return `
            <div class="subtle-row-box" style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 7px;border-radius:6px;font-size:11.5px">
              <span style="cursor:pointer" class="edge-jump-item" data-edge-id="${escHtml(e.id)}">
                ${isOut ? '→' : '←'} <strong style="color:${em.color}">${escHtml(em.zh)}</strong> <code>${escHtml(peer)}</code>
              </span>
              <button class="btn btn-ghost btn-xs btn-jump-peer" data-peer="${escHtml(peer)}">跳转</button>
            </div>
          `;
        }).join('') : '<div style="font-size:11.5px;color:var(--text-muted)">暂无连线。从卡片右侧圆点拖拽到其他卡片即可建立连线。</div>'}
      </div>

      <div style="display:flex;gap:8px">
        <button id="insp-btn-ai-derive" class="btn btn-ai" style="flex:1">✦ AI 派生推论 / 修复</button>
        <button id="insp-btn-delete" class="btn btn-danger">🗑 删除</button>
      </div>
    `;

    const ensureAnchors = () => (node.anchors = node.anchors || { who: [], when: '', where: '', what: [], theme: [] });
    const ensureCost = () => (node.assumptions_cost = node.assumptions_cost || { unseeded_assumptions: 0, coincidence_level: 'low', ooc_risk: false, note: '' });
    const splitTags = (s) => s.split(/[,，]/).map(x => x.trim()).filter(Boolean);

    const bindVal = (sel, fn) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('change', (e) => { pushHistory(); fn(e.target); refreshAllViews(false); });
    };

    bindVal('#insp-node-kind', el => { node.kind = el.value; });
    bindVal('#insp-node-status', el => { node.status = el.value; });
    bindVal('#insp-node-title', el => { node.title = el.value; });
    bindVal('#insp-node-text', el => { node.text = el.value; });
    bindVal('#insp-node-scene', el => { node.scene_id = el.value; });
    bindVal('#insp-node-ref', el => { node.source_ref = el.value; });
    bindVal('#insp-node-speaker', el => { node.speaker = el.value; });
    bindVal('#insp-node-phonest', el => { node.p_honest_id = el.value; });
    bindVal('#insp-node-qtype', el => { node.q_type = el.value; });

    bindVal('#insp-anc-who', el => { ensureAnchors().who = splitTags(el.value); });
    bindVal('#insp-anc-what', el => { ensureAnchors().what = splitTags(el.value); });
    bindVal('#insp-anc-where', el => { ensureAnchors().where = el.value.trim(); });
    bindVal('#insp-anc-theme', el => { ensureAnchors().theme = splitTags(el.value); });

    bindVal('#insp-cost-unseeded', el => { ensureCost().unseeded_assumptions = Number(el.value) || 0; });
    bindVal('#insp-cost-coinc', el => { ensureCost().coincidence_level = el.value; });
    bindVal('#insp-cost-ooc', el => { ensureCost().ooc_risk = el.checked; });
    bindVal('#insp-cost-note', el => { ensureCost().note = el.value; });

    const btnProm = root.querySelector('#insp-btn-promote');
    if (btnProm) btnProm.addEventListener('click', () => promoteNode(node.id));
    const btnRh = root.querySelector('#insp-btn-redherring');
    if (btnRh) btnRh.addEventListener('click', () => setNodeStatusQuick(node.id, 'red_herring', '烟雾弹'));
    const btnCold = root.querySelector('#insp-btn-cold');
    if (btnCold) btnCold.addEventListener('click', () => setNodeStatusQuick(node.id, 'cold_backup', '冷备份'));

    root.querySelectorAll('.edge-jump-item').forEach(el => {
      el.addEventListener('click', () => {
        state.selectedEdgeId = el.dataset.edgeId;
        state.selectedNodeId = null;
        refreshAllViews(false);
      });
    });
    root.querySelectorAll('.btn-jump-peer').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.peer;
        state.selectedNodeId = pid;
        state.selectedEdgeId = null;
        refreshAllViews(false);
        canvas.focusNodes([pid]);
      });
    });

    root.querySelector('#insp-btn-ai-derive').addEventListener('click', () => {
      state.deriveFocusIssue = null;
      openDockedAi('chat', `请基于当前选中节点 [${node.id}: ${node.title}]，用门 A 正向推论给出 2 个有意思的后续发展或冲突修复候选节点（待审态）。`);
    });
    root.querySelector('#insp-btn-delete').addEventListener('click', deleteSelected);
  }

  function renderSceneInspector(root, scene) {
    const slots = scene.slots || (scene.slots = { who: [], when: '', where: '', what: [], epistemic: { learns: [], requires: [], conceals: [] } });
    const epi = slots.epistemic || (slots.epistemic = { learns: [], requires: [], conceals: [] });
    epi.learns = epi.learns || [];
    epi.requires = epi.requires || [];
    epi.conceals = epi.conceals || [];

    root.innerHTML = `
      <div class="insp-card" style="border-top:3px solid var(--c-scene)">
        <div class="insp-card-title">
          <span>🎬 5槽位场景卡 (Scene)</span>
          <span class="node-id-badge">${escHtml(scene.id)}</span>
        </div>
        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">时间序 (order)</label>
            <input id="sc-order" class="field-input" type="number" step="0.5" value="${escHtml(scene.order ?? 1)}" />
          </div>
          <div class="field-row">
            <label class="field-label">幕/章节/集数</label>
            <input id="sc-act" class="field-input" value="${escHtml(scene.act_or_chapter || '')}" placeholder="如：第1集 / 第一幕" />
          </div>
        </div>
        <div class="field-row">
          <label class="field-label">场景标题</label>
          <input id="sc-title" class="field-input" value="${escHtml(scene.title || '')}" />
        </div>
        <div class="field-row">
          <label class="field-label">剧情概要</label>
          <textarea id="sc-summary" class="field-textarea">${escHtml(scene.summary || '')}</textarea>
        </div>
        <div class="field-row">
          <label class="field-label">本场钩子 / 爽点 / 反转</label>
          <input id="sc-hook" class="field-input" value="${escHtml(scene.hook_or_payoff || '')}" placeholder="短剧卡点或章节结尾悬念" />
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">🧭 时空与在场槽位（防人物分身穿帮）</div>
        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">何时 (When)</label>
            <input id="sc-when" class="field-input" value="${escHtml(slots.when || '')}" placeholder="如：雨夜 21:30" />
          </div>
          <div class="field-row">
            <label class="field-label">何地 (Where)</label>
            <input id="sc-where" class="field-input" value="${escHtml(slots.where || '')}" placeholder="如：二楼书房" />
          </div>
        </div>
        <div class="field-row">
          <label class="field-label">在场人物 (Who，逗号分隔)</label>
          <input id="sc-who" class="field-input" value="${escHtml((slots.who || []).join(', '))}" />
        </div>
        <div class="field-row">
          <label class="field-label">发生了什么 (What，每行一条事件)</label>
          <textarea id="sc-what" class="field-textarea">${escHtml((slots.what || []).join('\n'))}</textarea>
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">
          <span>👁 谁新知道了什么 (Learns)</span>
          <button id="btn-add-learn" class="btn btn-xs btn-promote">+ 获知</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${epi.learns.length ? epi.learns.map((it, idx) => `
            <div class="epistemic-row-item">
              <input class="field-input epi-l-char" data-idx="${idx}" value="${escHtml(it.character || '')}" placeholder="角色" />
              <input class="field-input epi-l-info" data-idx="${idx}" value="${escHtml(it.info_id || '')}" placeholder="info_id (如 F01)" style="font-family:var(--font-mono)" />
              <button class="btn btn-danger btn-xs btn-del-learn" data-idx="${idx}">×</button>
              <input class="field-input full-span epi-l-via" data-idx="${idx}" value="${escHtml(it.via || '')}" placeholder="获知途径 (via)" />
            </div>
          `).join('') : '<div style="font-size:11px;color:var(--text-muted)">无获知记录</div>'}
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">
          <span>⚠ 必须提前知道什么 (Requires · 抓剧透穿帮)</span>
          <button id="btn-add-req" class="btn btn-xs btn-warn">+ 前置要求</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${epi.requires.length ? epi.requires.map((it, idx) => `
            <div class="epistemic-row-item">
              <input class="field-input epi-r-char" data-idx="${idx}" value="${escHtml(it.character || '')}" placeholder="角色" />
              <input class="field-input epi-r-info" data-idx="${idx}" value="${escHtml(it.info_id || '')}" placeholder="需已知 info_id" style="font-family:var(--font-mono)" />
              <button class="btn btn-danger btn-xs btn-del-req" data-idx="${idx}">×</button>
              <input class="field-input full-span epi-r-reason" data-idx="${idx}" value="${escHtml(it.reason || '')}" placeholder="为何此时必须已知 (reason)" />
            </div>
          `).join('') : '<div style="font-size:11px;color:var(--text-muted)">无前置知情要求</div>'}
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">
          <span>🕶 谁隐瞒了什么 (Conceals)</span>
          <button id="btn-add-conc" class="btn btn-xs">+ 隐瞒</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${epi.conceals.length ? epi.conceals.map((it, idx) => `
            <div class="epistemic-row-item">
              <input class="field-input epi-c-char" data-idx="${idx}" value="${escHtml(it.character || '')}" placeholder="角色" />
              <input class="field-input epi-c-info" data-idx="${idx}" value="${escHtml(it.info_id || '')}" placeholder="隐瞒 info_id" style="font-family:var(--font-mono)" />
              <button class="btn btn-danger btn-xs btn-del-conc" data-idx="${idx}">×</button>
            </div>
          `).join('') : '<div style="font-size:11px;color:var(--text-muted)">无隐瞒记录</div>'}
        </div>
      </div>

      <button id="sc-btn-delete" class="btn btn-danger">🗑 删除此场景节点</button>
    `;

    const bind = (sel, fn) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('change', (e) => { pushHistory(); fn(e.target); refreshAllViews(false); });
    };
    bind('#sc-order', el => { scene.order = Number(el.value) || 0; });
    bind('#sc-act', el => { scene.act_or_chapter = el.value; });
    bind('#sc-title', el => { scene.title = el.value; });
    bind('#sc-summary', el => { scene.summary = el.value; });
    bind('#sc-hook', el => { scene.hook_or_payoff = el.value; });
    bind('#sc-when', el => { slots.when = el.value; });
    bind('#sc-where', el => { slots.where = el.value; });
    bind('#sc-who', el => { slots.who = el.value.split(/[,，]/).map(s => s.trim()).filter(Boolean); });
    bind('#sc-what', el => { slots.what = el.value.split('\n').map(s => s.trim()).filter(Boolean); });

    root.querySelector('#btn-add-learn').addEventListener('click', () => { pushHistory(); epi.learns.push({ character: '', info_id: '', via: '' }); refreshAllViews(false); });
    root.querySelector('#btn-add-req').addEventListener('click', () => { pushHistory(); epi.requires.push({ character: '', info_id: '', reason: '' }); refreshAllViews(false); });
    root.querySelector('#btn-add-conc').addEventListener('click', () => { pushHistory(); epi.conceals.push({ character: '', info_id: '' }); refreshAllViews(false); });

    root.querySelectorAll('.epi-l-char').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.learns[e.target.dataset.idx].character = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.epi-l-info').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.learns[e.target.dataset.idx].info_id = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.epi-l-via').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.learns[e.target.dataset.idx].via = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.btn-del-learn').forEach(el => el.addEventListener('click', e => { pushHistory(); epi.learns.splice(Number(e.target.dataset.idx), 1); refreshAllViews(false); }));

    root.querySelectorAll('.epi-r-char').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.requires[e.target.dataset.idx].character = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.epi-r-info').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.requires[e.target.dataset.idx].info_id = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.epi-r-reason').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.requires[e.target.dataset.idx].reason = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.btn-del-req').forEach(el => el.addEventListener('click', e => { pushHistory(); epi.requires.splice(Number(e.target.dataset.idx), 1); refreshAllViews(false); }));

    root.querySelectorAll('.epi-c-char').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.conceals[e.target.dataset.idx].character = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.epi-c-info').forEach(el => el.addEventListener('change', e => { pushHistory(); epi.conceals[e.target.dataset.idx].info_id = e.target.value; refreshAllViews(false); }));
    root.querySelectorAll('.btn-del-conc').forEach(el => el.addEventListener('click', e => { pushHistory(); epi.conceals.splice(Number(e.target.dataset.idx), 1); refreshAllViews(false); }));

    root.querySelector('#sc-btn-delete').addEventListener('click', deleteSelected);
  }

  function renderEdgeInspector(root, edge) {
    const meta = EDGE_KINDS[edge.kind] || EDGE_KINDS.supports;
    root.innerHTML = `
      <div class="insp-card" style="border-top:3px solid ${meta.color}">
        <div class="insp-card-title">
          <span>〰 逻辑连线属性 (Edge)</span>
          <span class="node-id-badge">${escHtml(edge.id)}</span>
        </div>

        <div class="subtle-row-box" style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px 10px;border-radius:7px;font-family:var(--font-mono);font-size:12px">
          <button class="btn btn-ghost btn-xs edge-jump-node" data-nid="${escHtml(edge.source)}">${escHtml(edge.source)}</button>
          <span style="color:${meta.color};font-weight:700">── ${escHtml(meta.zh)} →</span>
          <button class="btn btn-ghost btn-xs edge-jump-node" data-nid="${escHtml(edge.target)}">${escHtml(edge.target)}</button>
        </div>

        <div class="field-row">
          <label class="field-label">连线逻辑含义 (Kind)</label>
          <select id="edge-kind-sel" class="field-select">
            ${Object.entries(EDGE_KINDS).map(([k, m]) => `<option value="${k}" ${edge.kind === k ? 'selected' : ''}>${m.zh} (${k})</option>`).join('')}
          </select>
        </div>

        <div style="font-size:11px;color:var(--text-secondary);background:rgba(255,255,255,0.03);padding:7px 9px;border-radius:6px;border:1px solid var(--border-subtle)">
          <strong>底层逻辑含义：</strong>${escHtml(meta.dung)}
        </div>

        <div class="field-row">
          <label class="field-label">备注说明 (Note)</label>
          <textarea id="edge-note-inp" class="field-textarea" placeholder="这条逻辑关系的简短解释...">${escHtml(edge.note || '')}</textarea>
        </div>

        <div style="display:flex;gap:8px">
          <button id="edge-btn-reverse" class="btn" style="flex:1">⇄ 反转方向</button>
          <button id="edge-btn-delete" class="btn btn-danger">🗑 删除连线</button>
        </div>
      </div>
    `;

    root.querySelectorAll('.edge-jump-node').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedNodeId = btn.dataset.nid;
        state.selectedEdgeId = null;
        refreshAllViews(false);
        canvas.focusNodes([btn.dataset.nid]);
      });
    });

    root.querySelector('#edge-kind-sel').addEventListener('change', (e) => { pushHistory(); edge.kind = e.target.value; refreshAllViews(false); });
    root.querySelector('#edge-note-inp').addEventListener('change', (e) => { pushHistory(); edge.note = e.target.value; });
    root.querySelector('#edge-btn-reverse').addEventListener('click', () => {
      pushHistory();
      const tmp = edge.source; edge.source = edge.target; edge.target = tmp;
      refreshAllViews(false);
    });
    root.querySelector('#edge-btn-delete').addEventListener('click', deleteSelected);
  }

  // =========================================================================
  // Tab 2: Plain-Chinese Live Audit Radar & Max-Heap Focus Queue
  // =========================================================================
  function renderAuditEmptyState() {
    const root = document.getElementById('audit-root');
    if (!root) return;
    root.innerHTML = `
      <div class="empty-state-box">
        <div style="font-size:28px">🛡</div>
        <div style="font-weight:700;color:var(--text-primary)">点击一键体检，自动抓穿帮与未收伏笔</div>
        <div style="font-size:12px">系统 100% 本地离线运行，无需 API Key：自动检查角色提前剧透（信息差）、设定前后吃书、没回收的伏笔、强行巧合，以及推荐跨场伏笔联动灵感。</div>
        <button id="btn-audit-empty-cta" class="btn btn-audit-primary">▶ 立即运行逻辑审计</button>
      </div>
    `;
    const cta = root.querySelector('#btn-audit-empty-cta');
    if (cta) cta.addEventListener('click', () => runAudit(true));
  }

  function helpTooltipHtml(tipText) {
    return `<span class="help-q" tabindex="0" title="${escHtml(tipText)}">?<span class="help-tooltip">${escHtml(tipText)}</span></span>`;
  }

  function renderAuditRadar() {
    const root = document.getElementById('audit-root');
    const norm = state.auditNorm;
    if (!root || !norm) return;

    // Warm empty-canvas state when story has 0 scenes and 0 nodes
    if ((state.ledger.scenes || []).length === 0 && (state.ledger.nodes || []).length === 0) {
      root.innerHTML = `
        <div class="empty-state-box">
          <div style="font-size:28px">✨</div>
          <div style="font-weight:700;color:var(--text-primary)">当前画布还是空的，还没有可体检的故事卡片</div>
          <div style="font-size:12px">你可以直接写下第一段剧情让画布实时长图、从模版库套入经典骨架，或生成一个 3 卡片空白起步模板：</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:4px">
            <button id="btn-empty-audit-writer" class="btn btn-writer btn-sm">✍️ 打开边写边画</button>
            <button id="btn-empty-audit-bp" class="btn btn-blueprint btn-sm">📚 从模版库套入</button>
            <button id="btn-empty-audit-blank" class="btn btn-promote btn-sm">🧩 3 卡片起步模板</button>
          </div>
        </div>
      `;
      root.querySelector('#btn-empty-audit-writer')?.addEventListener('click', () => switchLeftTab('writer'));
      root.querySelector('#btn-empty-audit-bp')?.addEventListener('click', () => openBlueprintModal('library'));
      root.querySelector('#btn-empty-audit-blank')?.addEventListener('click', startBlankStory);
      return;
    }

    const hardCnt = norm.hardConflicts.length + norm.cascadeFailures.length + norm.spatioConflicts.length;
    const leakCnt = norm.epistemicLeaks.length;
    const islandCnt = norm.islands.length + norm.unpaidForeshadows.length;
    const deusCnt = norm.deusEx.length;
    const prefCnt = norm.preferred.length;

    const overlay = buildCanvasOverlayFromAudit();
    const extValues = Object.values(overlay.extStatusMap);
    const inCnt = extValues.filter(v => v === 'IN').length;
    const outCnt = extValues.filter(v => v === 'OUT').length;
    const undecCnt = extValues.filter(v => v === 'UNDECIDED').length;

    // Focus Queue Cards HTML (Plain-Chinese first + inline offline repair options!)
    const focusHtml = norm.focusQueue.length ? norm.focusQueue.map((item, idx) => {
      const sev = (item.severity || 'medium').toLowerCase();
      const sevClass = sev === 'critical' ? 'sev-critical' : sev === 'high' ? 'sev-high' : sev === 'low' || sev === 'info' ? 'sev-low' : 'sev-medium';
      const type = item.type || 'ISSUE';
      const plainCat = item.plain_category || PLAIN_CATEGORY_FALLBACK[type] || item.category_label || type;
      const prio = item.priority != null ? Number(item.priority).toFixed(2) : '';
      const nodeIds = item.node_ids || [];
      const sceneIds = item.scene_ids || [];
      const firstNodeId = nodeIds[0];
      const opts = Array.isArray(item.suggested_options) ? item.suggested_options : [];

      const quickBtns = [
        `<button class="btn btn-xs btn-promote fq-act-locate" data-fq-idx="${idx}" title="在画布放大聚光到问题相关卡片">📍 定位到画布</button>`,
      ];
      if (type === 'PENDING_APPROVAL' && firstNodeId) {
        quickBtns.push(`<button class="btn btn-promote btn-xs fq-act-promote" data-nid="${escHtml(firstNodeId)}">✓ 拍板转正</button>`);
        quickBtns.push(`<button class="btn btn-warn btn-xs fq-act-rh" data-nid="${escHtml(firstNodeId)}">🏷 烟雾弹</button>`);
      } else if ((type === 'ISLAND' || type === 'UNPAID_FORESHADOW') && firstNodeId) {
        quickBtns.push(`<button class="btn btn-xs fq-act-cold" data-nid="${escHtml(firstNodeId)}">❄ 冷备份</button>`);
        quickBtns.push(`<button class="btn btn-warn btn-xs fq-act-rh" data-nid="${escHtml(firstNodeId)}">🏷 烟雾弹</button>`);
      } else if (type === 'BRIDGE_OPPORTUNITY' && nodeIds.length >= 2) {
        quickBtns.push(`<button class="btn btn-warn btn-xs fq-act-bridge" data-src="${escHtml(nodeIds[0])}" data-tgt="${escHtml(nodeIds[1])}">+ 采纳为伏笔连线</button>`);
      }
      quickBtns.push(`<button class="btn btn-ai btn-xs fq-act-ai" data-fq-idx="${idx}">✦ AI 帮我修</button>`);

      return `
        <div class="focus-item ${sevClass}" data-fq-idx="${idx}">
          <div class="focus-head">
            <span class="focus-plain-cat">
              <span>${escHtml(plainCat)}</span>
              <span class="focus-raw-code">${escHtml(type)}</span>
            </span>
            <span class="focus-score">${prio ? `严重度 ${prio}` : ''}</span>
          </div>
          <div class="focus-title">${escHtml(item.title || plainCat)}</div>
          <div class="focus-desc">${escHtml(item.message || item.description || '')}</div>
          ${item.why_it_matters ? `<div class="focus-why-line">⚡ <strong>为什么重要：</strong>${escHtml(item.why_it_matters)}</div>` : ''}
          ${item.question ? `<div class="focus-question-box">❓ ${escHtml(item.question)}</div>` : ''}
          ${opts.length ? `
            <details class="focus-repair-box" ${idx < 2 ? 'open' : ''}>
              <summary>💡 参考修复方案（免 API 离线可用 · ${opts.length} 条）</summary>
              <ul class="focus-repair-list">
                ${opts.map(o => `<li>${escHtml(o)}</li>`).join('')}
              </ul>
            </details>
          ` : ''}
          <div style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted)">
            涉及卡片：${escHtml([...sceneIds, ...nodeIds].join(', ') || '全局')}
          </div>
          <div class="focus-actions">${quickBtns.join('')}</div>
        </div>
      `;
    }).join('') : `
      <div class="empty-state-box" style="padding:16px">
        <div style="font-size:22px">✅</div>
        <div class="text-ok-accent" style="font-weight:600">所有高优先级逻辑体检已通过！</div>
      </div>
    `;

    // FactorGraph Sensitivity Accordion HTML
    let factorAccordionHtml = '';
    const fa = norm.factorAudit;
    if (fa && !fa.skipped && fa.sensitivity && typeof fa.sensitivity === 'object') {
      const targets = fa.targets || Object.keys(fa.sensitivity);
      const activeTgt = (state.activeFactorTarget && fa.sensitivity[state.activeFactorTarget])
        ? state.activeFactorTarget
        : (fa.primary_target || targets[0]);
      const clueRows = activeTgt ? (fa.sensitivity[activeTgt] || []) : [];
      if (clueRows.length) {
        const maxDelta = Math.max(0.5, ...clueRows.map(c => Math.abs(Number(c.delta_log_odds ?? 0))));
        const targetTabs = targets.map(t => {
          const prob = fa.posteriors && fa.posteriors[t] != null ? `${(Number(fa.posteriors[t]) * 100).toFixed(1)}%` : '';
          return `<button class="ext-btn factor-tgt-btn ${t === activeTgt ? 'active' : ''}" data-ftgt="${escHtml(t)}">${escHtml(t)}${prob ? ` (${prob})` : ''}</button>`;
        }).join('');

        factorAccordionHtml = `
          <div id="audit-acc-factor" class="audit-accordion ${state.accordionOpen.factor ? 'open' : ''}" data-acc="factor">
            <button class="audit-acc-header" type="button" data-acc-toggle="factor">
              <span class="audit-acc-title-wrap">
                <span class="audit-acc-chev">▶</span>
                <span>📊 关键线索含金量检验</span>
                <span class="count-pill">${clueRows.length}</span>
                <span class="tech-subbadge">FactorGraph</span>
                ${helpTooltipHtml('用留一法测算每条证据删掉后结论概率变化（ΔlogOdds），帮你揪出“删了也不影响破案”的伪关键线索。')}
              </span>
            </button>
            <div class="audit-acc-body">
              <div class="ext-switcher">${targetTabs}</div>
              <div style="display:flex;flex-direction:column;gap:6px">
                ${clueRows.map(c => {
                  const name = c.label || c.clue || '?';
                  const val = Number(c.delta_log_odds ?? 0);
                  const absVal = Math.abs(val);
                  const pct = Math.min(100, Math.max(4, (absVal / maxDelta) * 100));
                  const isRedundant = c.impact_level === 'redundant' || absVal < 0.05;
                  return `
                    <div class="factor-bar-item">
                      <div class="factor-bar-head">
                        <span style="font-weight:600;color:${isRedundant ? 'var(--text-muted)' : 'var(--text-primary)'}">${escHtml(name)}</span>
                        <span class="${isRedundant ? 'text-warn-msg' : 'text-ok-accent'}" style="font-family:var(--font-mono);font-size:11px;font-weight:700">
                          ${val >= 0 ? '+' : ''}${val.toFixed(2)} ${isRedundant ? '⚠ 冗余' : ''}
                        </span>
                      </div>
                      <div class="factor-bar-track">
                        <div class="factor-bar-fill ${isRedundant ? 'redundant' : 'strong'}" style="width:${pct.toFixed(1)}%"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        `;
      }
    }

    // Swanson Bridge Radar Accordion HTML
    const bridgesAccordionHtml = `
      <div id="audit-acc-bridges" class="audit-accordion ${state.accordionOpen.bridges ? 'open' : ''}" data-acc="bridges">
        <button class="audit-acc-header" type="button" data-acc-toggle="bridges">
          <span class="audit-acc-title-wrap">
            <span class="audit-acc-chev">▶</span>
            <span>⚡ 伏笔联动灵感推荐</span>
            <span class="count-pill">${norm.bridges.length}</span>
            <span class="tech-subbadge">Swanson 桥接</span>
            ${helpTooltipHtml('自动扫描跨场次共享同一物品、人物或主题词但尚未连线的卡片，帮你发现高价值的伏笔回收或前后呼应机会。')}
          </span>
        </button>
        <div class="audit-acc-body">
          <div class="bridge-toggle-bar">
            <span>在画布上叠加金线推荐连线</span>
            <label class="field-checkbox-row" style="font-size:11px;font-weight:600">
              <input id="audit-toggle-bridges" type="checkbox" ${state.showBridges ? 'checked' : ''} />
              <span>显示金线</span>
            </label>
          </div>
          ${norm.bridges.length ? norm.bridges.slice(0, 6).map((br, idx) => {
            const src = br.source || br.node_a || br.from;
            const tgt = br.target || br.node_b || br.to;
            const anchor = Array.isArray(br.shared_anchors) ? br.shared_anchors.join(', ') : (br.anchor || '共享锚点');
            const score = br.score != null ? Number(br.score).toFixed(2) : '';
            return `
              <div class="bridge-list-item" data-bridge-idx="${idx}">
                <div class="bridge-nodes-line">
                  <code>${escHtml(src)}</code>
                  <span>⇄</span>
                  <code>${escHtml(tgt)}</code>
                  <span class="bridge-anchor-tag">${escHtml(anchor)}</span>
                  ${score ? `<span class="bridge-score-text">${score}</span>` : ''}
                </div>
                ${br.rationale || br.reason ? `<div style="font-size:11px;color:var(--text-secondary)">${escHtml(br.rationale || br.reason)}</div>` : ''}
                <div style="display:flex;gap:6px">
                  <button class="btn btn-warn btn-xs btn-adopt-bridge" data-bridge-idx="${idx}">+ 采纳为伏笔连线</button>
                  <button class="btn btn-ghost btn-xs btn-focus-bridge" data-bridge-idx="${idx}">定位节点</button>
                </div>
              </div>
            `;
          }).join('') : '<div style="font-size:11.5px;color:var(--text-muted)">当前无未连接的跨场高价值共享锚点。</div>'}
        </div>
      </div>
    `;

    root.innerHTML = `
      <!-- 5 Summary Metric Pills -->
      <div class="metrics-grid">
        <div class="metric-pill" title="设定前后打架 / 时空分身 / 前置塌方">
          <div class="metric-val ${hardCnt > 0 ? 'crit' : 'zero'}">${hardCnt}</div>
          <div class="metric-lbl">硬冲突</div>
        </div>
        <div class="metric-pill" title="角色提前剧透（信息差穿帮）">
          <div class="metric-val ${leakCnt > 0 ? 'crit' : 'zero'}">${leakCnt}</div>
          <div class="metric-lbl">信息差</div>
        </div>
        <div class="metric-pill" title="未回收伏笔与未连主线的孤立设定">
          <div class="metric-val ${islandCnt > 0 ? 'warn' : 'zero'}">${islandCnt}</div>
          <div class="metric-lbl">孤岛/伏笔</div>
        </div>
        <div class="metric-pill" title="强行巧合 / 缺少铺垫 / OOC 预警">
          <div class="metric-val ${deusCnt > 0 ? 'warn' : 'zero'}">${deusCnt}</div>
          <div class="metric-lbl">巧合/OOC</div>
        </div>
        <div class="metric-pill" title="当前故事可同时自圆其说的解释版本数">
          <div class="metric-val ${prefCnt > 1 ? 'info' : 'ok'}">${prefCnt}</div>
          <div class="metric-lbl">自洽解释</div>
        </div>
      </div>

      <!-- Accordion 1 (Default Open): Plain-Chinese Dung Extension Switcher -->
      <div id="audit-acc-dung" class="audit-accordion ${state.accordionOpen.dung ? 'open' : ''}" data-acc="dung">
        <button class="audit-acc-header" type="button" data-acc-toggle="dung">
          <span class="audit-acc-title-wrap">
            <span class="audit-acc-chev">▶</span>
            <span>🔀 多套自洽解释切换</span>
            <span class="tech-subbadge">Dung 不动点</span>
            ${helpTooltipHtml('当故事存在多种都能自圆其说的解释时，点击切换即可在画布上实时看到：哪些设定成立（绿框 IN）、哪些被打脸（红框划掉 OUT）。')}
          </span>
        </button>
        <div class="audit-acc-body">
          <div class="ext-switcher">
            <button class="ext-btn ${state.activeExtKey === 'grounded' ? 'active' : ''}" data-ext="grounded">共同底线 (Grounded)</button>
            ${norm.preferred.map(p => `
              <button class="ext-btn ${state.activeExtKey === p.key ? 'active' : ''}" data-ext="${escHtml(p.key)}">${escHtml(p.label)}</button>
            `).join('')}
          </div>
          <div class="ext-legend">
            <span><i class="legend-dot" style="background:#10b981"></i>成立 IN: ${inCnt}</span>
            <span><i class="legend-dot" style="background:#ef4444"></i>被打脸 OUT: ${outCnt}</span>
            <span><i class="legend-dot" style="background:#f59e0b"></i>待定 UNDEC: ${undecCnt}</span>
          </div>
        </div>
      </div>

      <!-- Accordion 2 (Default Open, ABOVE THE FOLD): Plain-Chinese Focus Queue -->
      <div id="audit-acc-focus" class="audit-accordion ${state.accordionOpen.focus ? 'open' : ''}" data-acc="focus">
        <button class="audit-acc-header" type="button" data-acc-toggle="focus">
          <span class="audit-acc-title-wrap">
            <span class="audit-acc-chev">▶</span>
            <span>🎯 待修复问题清单（按严重度排）</span>
            <span class="count-pill">${norm.focusQueue.length}</span>
            <span class="tech-subbadge">Max-Heap</span>
            ${helpTooltipHtml('系统按严重程度从高到低排队（0.98 最高危）。点任意卡片会自动在画布聚光放大到相关节点，并直接给出免 API 的参考修复方案！')}
          </span>
        </button>
        <div class="audit-acc-body">
          ${focusHtml}
        </div>
      </div>

      <!-- Accordion 3 (Default Collapsed with Count): Swanson Bridge Radar -->
      ${bridgesAccordionHtml}

      <!-- Accordion 4 (Default Collapsed with Count): FactorGraph Sensitivity -->
      ${factorAccordionHtml}
    `;

    // Bind Accordion Toggle Headers (ignore clicks on ? tooltip)
    root.querySelectorAll('[data-acc-toggle]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (e.target.closest('.help-q')) return;
        const key = btn.dataset.accToggle;
        state.accordionOpen[key] = !state.accordionOpen[key];
        const box = btn.closest('.audit-accordion');
        if (box) box.classList.toggle('open', state.accordionOpen[key]);
      });
    });

    // Bind click toggle on ? tooltips so touch/click works in addition to hover
    root.querySelectorAll('.help-q').forEach(q => {
      q.addEventListener('click', (e) => {
        e.stopPropagation();
        const wasOpen = q.classList.contains('tip-open');
        root.querySelectorAll('.help-q.tip-open').forEach(x => x.classList.remove('tip-open'));
        if (!wasOpen) q.classList.add('tip-open');
      });
    });

    // Bind Extension Switcher
    root.querySelectorAll('.ext-btn:not(.factor-tgt-btn)').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeExtKey = btn.dataset.ext;
        canvas.setOverlay(buildCanvasOverlayFromAudit());
        renderAuditRadar();
      });
    });

    // Bind FactorGraph Target Switcher
    root.querySelectorAll('.factor-tgt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeFactorTarget = btn.dataset.ftgt;
        renderAuditRadar();
      });
    });

    // Bind Swanson Bridge Toggle & Actions
    const brChk = root.querySelector('#audit-toggle-bridges');
    if (brChk) {
      brChk.addEventListener('change', (e) => {
        state.showBridges = e.target.checked;
        syncBridgeToggleButtons();
        canvas.setOverlay(buildCanvasOverlayFromAudit());
      });
    }
    root.querySelectorAll('.btn-adopt-bridge').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const br = norm.bridges[Number(btn.dataset.bridgeIdx)];
        if (br) adoptSwansonBridge(br);
      });
    });
    root.querySelectorAll('.btn-focus-bridge, .bridge-list-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.btn-adopt-bridge')) return;
        const br = norm.bridges[Number(el.dataset.bridgeIdx)];
        if (!br) return;
        const ids = [br.source || br.node_a || br.from, br.target || br.node_b || br.to].filter(Boolean);
        state.showBridges = true;
        syncBridgeToggleButtons();
        canvas.setOverlay(buildCanvasOverlayFromAudit());
        enterSpotlight(ids, `聚焦桥接灵感：${ids.join(' ⇄ ')}`);
      });
    });

    // Bind Focus Queue Click & Quick Actions (triggers Focus Spotlight!)
    const locateIssue = (idx) => {
      const item = norm.focusQueue[idx];
      if (!item) return;
      const ids = [...(item.scene_ids || []), ...(item.node_ids || [])].filter(Boolean);
      if (ids.length) {
        state.selectedNodeId = ids[0];
        state.selectedEdgeId = null;
        canvas.setSelection(ids[0], null);
        const cat = item.plain_category || PLAIN_CATEGORY_FALLBACK[item.type] || item.type;
        enterSpotlight(ids, `聚焦问题：${cat}（${ids.join(', ')}）`);
      }
    };

    root.querySelectorAll('.focus-item').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('summary') || e.target.closest('.focus-repair-box')) return;
        locateIssue(Number(card.dataset.fqIdx));
      });
    });
    root.querySelectorAll('.fq-act-locate').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        locateIssue(Number(btn.dataset.fqIdx));
      });
    });
    root.querySelectorAll('.fq-act-promote').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); promoteNode(btn.dataset.nid); }));
    root.querySelectorAll('.fq-act-rh').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); setNodeStatusQuick(btn.dataset.nid, 'red_herring', '烟雾弹'); }));
    root.querySelectorAll('.fq-act-cold').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); setNodeStatusQuick(btn.dataset.nid, 'cold_backup', '冷备份'); }));
    root.querySelectorAll('.fq-act-bridge').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      createEdge(btn.dataset.src, btn.dataset.tgt, 'foreshadows', '采纳焦点队列推荐伏笔桥接', true);
      runAudit(false);
    }));
    root.querySelectorAll('.fq-act-ai').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const fq = norm.focusQueue[Number(btn.dataset.fqIdx)] || null;
      state.deriveFocusIssue = fq;
      const fqPrompt = fq
        ? `请帮我修复这条体检问题：【${fq.plain_category || fq.type}】${fq.title}。${fq.message || ''} 请给出 2 个不吃书、不机械降神的修复方案，并附带待审态 JSON 候选节点。`
        : '请帮我修复当前最高优先级的逻辑问题。';
      openDockedAi('chat', fqPrompt);
    }));
  }

  // =========================================================================
  // Welcome Launcher Modal & Visual Legend Modal
  // =========================================================================
  function openWelcomeModal() {
    let skip = false;
    try { skip = localStorage.getItem(SKIP_WELCOME_KEY) === '1'; } catch (_) {}
    const chk = document.getElementById('chk-skip-welcome');
    if (chk) chk.checked = skip;
    document.getElementById('welcome-modal').classList.add('open');
  }

  function closeWelcomeModal() {
    document.getElementById('welcome-modal').classList.remove('open');
  }

  function renderLegendModal() {
    const root = document.getElementById('legend-content-root');
    if (!root) return;

    const nodesRows = Object.entries(NODE_KINDS).map(([k, m]) => {
      const dashed = k === 'Candidate' || k === 'Hyp' || k === 'Gap';
      return `
        <div class="legend-row">
          <span class="legend-swatch" style="background:${m.color};${dashed ? 'border:1.5px dashed #fff;opacity:0.85' : ''}"></span>
          <div>
            <strong>${escHtml(m.zh)}</strong> <span class="tech-subbadge">${escHtml(k)}</span>
            <div style="font-size:11px;color:var(--text-secondary)">${escHtml(m.desc)}</div>
          </div>
        </div>
      `;
    }).join('');

    const edgesRows = Object.entries(EDGE_KINDS).map(([k, m]) => {
      const col = edgeDisplayColor(m);
      return `
      <div class="legend-row">
        <span class="legend-wire-bar" style="border-top-color:${col};border-top-style:${m.dashed ? 'dashed' : 'solid'}"></span>
        <div>
          <strong style="color:${col}">${escHtml(m.zh)}</strong> <span class="tech-subbadge">${escHtml(k)}</span>
          <div style="font-size:11px;color:var(--text-secondary)">${escHtml(m.dung)}</div>
        </div>
      </div>
    `;
    }).join('');

    root.innerHTML = `
      <div class="legend-col">
        <h4>🧩 9 种故事卡片（全部保留）</h4>
        ${nodesRows}
      </div>
      <div class="legend-col">
        <h4>〰 8 种逻辑连线与画布状态</h4>
        ${edgesRows}
        <hr style="border:none;border-top:1px solid var(--border-subtle);margin:4px 0" />
        <h4>🎨 审计发光环与快捷键</h4>
        <div class="legend-row"><span class="legend-dot" style="background:#10b981;width:10px;height:10px"></span><span><strong>绿环 IN</strong>：当前解释分支下成立</span></div>
        <div class="legend-row"><span class="legend-dot" style="background:#ef4444;width:10px;height:10px"></span><span><strong>红环划掉 OUT</strong>：被反驳或前提坍塌</span></div>
        <div class="legend-row"><span class="legend-dot" style="background:#f59e0b;width:10px;height:10px"></span><span><strong>黄环 UNDEC</strong>：平局未决，需补证据破局</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;font-size:11px;color:var(--text-secondary)">
          <span><span class="kbd-chip">双击 / 右键</span> 模糊搜索</span>
          <span><span class="kbd-chip">拖右点→左点</span> 连线</span>
          <span><span class="kbd-chip">Ctrl+Z/Y</span> 撤销重做</span>
          <span><span class="kbd-chip">Delete</span> 删除</span>
          <span><span class="kbd-chip">Esc</span> 退出聚焦</span>
        </div>
      </div>
    `;
  }

  function openLegendModal() {
    renderLegendModal();
    document.getElementById('legend-modal').classList.add('open');
  }

  function closeLegendModal() {
    document.getElementById('legend-modal').classList.remove('open');
  }

  // =========================================================================
  // 6-Step Interactive Spotlight Guided Tour (Zero Deletions, Full Walkthrough)
  // =========================================================================
  const TOUR_STEPS = [
    {
      title: '认识你的故事画布与节点库',
      body: `
        <p>整个工具的核心特别简单：<strong>卡片 = 剧情元素，连线 = 逻辑关系</strong>。</p>
        <ul>
          <li>点击左侧任意卡片（或直接拖进画布）即可新增；<strong>双击或右键画布</strong>还能呼出模糊搜索面板。</li>
          <li>把任意卡片<strong>右侧小圆点</strong>拖到另一张卡片<strong>左侧小圆点</strong>，就能建立支持、矛盾、伏笔等逻辑连线。</li>
        </ul>
      `,
      preferredSide: 'right',
      prepare: async () => {
        exitSpotlight(true);
        const dock = document.getElementById('left-dock');
        if (dock && dock.classList.contains('collapsed')) {
          dock.classList.remove('collapsed');
          document.getElementById('btn-toggle-left').textContent = '◀';
        }
        return document.getElementById('left-dock');
      },
    },
    {
      title: '场景卡的秘密武器：5 槽位与信息差',
      body: `
        <p>绿色 <strong>Scene 场景卡</strong> 是防穿帮的关键！除了记录「谁 / 何时 / 何地 / 发生什么」，还追踪最关键的<strong>信息差（Epistemic）</strong>：</p>
        <ul>
          <li><strong class="tour-hl-learn">+ 获知 (Learns)</strong>：某角色在这场戏里刚刚知道的信息。</li>
          <li><strong class="tour-hl-req">? 必须提前知道 (Requires)</strong>：角色做出某句台词或推理前必须已掌握的前提——如果他还没学过就说漏嘴，系统会立刻亮红灯报警！</li>
        </ul>
      `,
      preferredSide: 'bottom',
      prepare: async () => {
        exitSpotlight(true);
        const firstScene = (state.ledger.scenes || [])[0];
        if (firstScene) {
          state.selectedNodeId = firstScene.id;
          state.selectedEdgeId = null;
          switchRightTab('inspector');
          refreshAllViews(false);
          // Snap immediately (animate=false) so getBoundingClientRect() wraps sc_01 pixel-perfectly on every frame rate
          canvas.focusNodes([firstScene.id], false, 0.92, false);
          await sleep(60);
          return canvas.getNodeElement(firstScene.id) || document.getElementById('canvas-stage');
        }
        return document.getElementById('canvas-stage');
      },
    },
    {
      title: '一键运行逻辑体检（100% 本地离线）',
      body: `
        <p>搭好卡片后，点击右上角高亮的 <strong>▶ 运行逻辑审计 (Run Audit)</strong> 按钮（无需配置任何 API Key，全本地毫秒计算）：</p>
        <ul>
          <li>自动检测<strong>角色提前剧透（信息差穿帮）</strong>、<strong>设定吃书硬冲突</strong>、<strong>时空分身</strong>与<strong>埋了忘收的伏笔</strong>。</li>
          <li>点击下方「下一步」，我将直接为你运行本次演示的逻辑体检！</li>
        </ul>
      `,
      preferredSide: 'bottom',
      prepare: async () => {
        exitSpotlight(true);
        return document.getElementById('btn-run-audit');
      },
    },
    {
      title: '按严重度看「待修问题」并聚光定位',
      body: `
        <p>右侧「逻辑体检」已把所有问题按严重度排好队（<strong>0.98 最高危</strong>）：</p>
        <ul>
          <li>点击任意问题卡（或「📍 定位到画布」），画布会自动<strong>放大并聚光高亮</strong>相关卡片，其余无关节点柔化变暗，大项目再也不眼花！</li>
          <li>每张问题卡内都自带<strong>「💡 参考修复方案」</strong>，完全离线可用；虚线待审卡片还可一键<strong>「✓ 拍板转正」</strong>。</li>
        </ul>
      `,
      preferredSide: 'left',
      prepare: async () => {
        if (!state.auditNorm) {
          await runAudit(true);
        } else {
          switchRightTab('audit');
        }
        state.accordionOpen.focus = true;
        renderAuditRadar();
        // Demonstrate live Focus Spotlight on the #1 issue!
        const topIssue = state.auditNorm?.focusQueue?.[0];
        if (topIssue) {
          const ids = [...(topIssue.scene_ids || []), ...(topIssue.node_ids || [])].filter(Boolean);
          if (ids.length) enterSpotlight(ids, `演示聚光：${topIssue.plain_category || topIssue.title}`);
        }
        await sleep(380);
        const focusAcc = document.getElementById('audit-acc-focus');
        if (focusAcc) focusAcc.scrollIntoView({ block: 'nearest' });
        return focusAcc || document.getElementById('right-panel');
      },
    },
    {
      title: '三个硬核进阶工具（全保留，一分钟看懂）',
      body: `
        <p>为了保持清爽，进阶工具平时折叠收起，但 <strong>100% 完整保留</strong>，随时一键展开（已为你全部展开并点亮金线）：</p>
        <ul>
          <li><strong>🔀 多套自洽解释切换 (Dung)</strong>：当存在多种都能自圆其说的版本时，一键切换看谁成立、谁被打脸。</li>
          <li><strong>⚡ 伏笔联动灵感推荐 (Swanson 金线)</strong>：画布上的金色虚线就是跨场共享锚点推荐，点一下就能「采纳为伏笔连线」。</li>
          <li><strong>📊 关键线索含金量检验 (FactorGraph)</strong>：定量揪出“删掉也不影响破案”的伪关键线索。</li>
        </ul>
      `,
      preferredSide: 'left',
      prepare: async () => {
        exitSpotlight(true);
        if (!state.auditNorm) await runAudit(true);
        switchRightTab('audit');
        state.accordionOpen.dung = true;
        state.accordionOpen.bridges = true;
        state.accordionOpen.factor = true;
        state.showBridges = true;
        syncBridgeToggleButtons();
        canvas.setOverlay(buildCanvasOverlayFromAudit());
        canvas.fitToView(true);
        renderAuditRadar();
        await sleep(380);
        const brAcc = document.getElementById('audit-acc-bridges');
        if (brAcc) brAcc.scrollIntoView({ block: 'center' });
        return document.getElementById('right-panel');
      },
    },
    {
      title: '边写边长图 + 常驻 AI 助手 + 双轨导出',
      body: `
        <p>不想手动一张张建卡片？现在支持完整的 <strong>3 栏实时写作 + 极省 Token AI 协作</strong>：</p>
        <ul>
          <li><strong>✍️ 边写边画</strong>（左侧标签）：每写完一段就按段实时长出节点与连线，AI 只看紧凑图谱节点不读万字上文，省 85%+ Token，免 Key 也能一键试玩！</li>
          <li><strong>✦ AI 助手</strong>（右侧常驻栏）：不遮挡画布，随时构思下一段、修复穿帮或批量反抓整篇原文；<strong>📁 文件 / 导出</strong>支持一键输出 JSON、反向大纲与体检报告。</li>
        </ul>
      `,
      preferredSide: 'bottom',
      prepare: async () => {
        exitSpotlight(true);
        return document.querySelector('.topbar-right');
      },
    },
  ];

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function startGuidedTour(loadTutorialFirst = false) {
    closeWelcomeModal();
    closeLegendModal();
    if (loadTutorialFirst) {
      const tut = state.examples.find(e => e.is_tutorial || (e.name || '').includes('quickstart'));
      if (tut) {
        await loadExample(tut.name, true);
        await sleep(160);
      }
    }
    state.tour.active = true;
    state.tour.step = 0;
    state.tour.prevShowBridges = state.showBridges;
    document.getElementById('tour-layer').style.display = 'block';
    await renderTourStep(0);
  }

  function endGuidedTour(completed = false) {
    state.tour.active = false;
    if (state.tour.timer) {
      clearTimeout(state.tour.timer);
      state.tour.timer = null;
    }
    document.getElementById('tour-layer').style.display = 'none';
    // Restore pre-tour bridge wire state so Step 5's demo gold wires don't linger post-tour
    state.showBridges = Boolean(state.tour.prevShowBridges);
    syncBridgeToggleButtons();
    if (canvas) canvas.setOverlay(buildCanvasOverlayFromAudit());
    if (state.auditNorm) renderAuditRadar();
    if (completed) {
      showToast('🎉 恭喜完成 6 步互动引导！现在可以自由编辑卡片、切换范例或开始创作了。', 'success', 4200);
    }
  }

  async function renderTourStep(idx) {
    if (!state.tour.active) return;
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, idx));
    state.tour.step = clamped;
    const stepDef = TOUR_STEPS[clamped];

    const targetEl = await stepDef.prepare();
    if (!state.tour.active) return; // user might have skipped during async prepare

    // Update popover text & controls
    document.getElementById('tour-step-badge').textContent = `步骤 ${clamped + 1} / ${TOUR_STEPS.length}`;
    document.getElementById('tour-pop-title').textContent = stepDef.title;
    document.getElementById('tour-pop-body').innerHTML = stepDef.body;
    document.getElementById('btn-tour-prev').disabled = clamped === 0;
    document.getElementById('btn-tour-next').textContent = clamped === TOUR_STEPS.length - 1 ? '✓ 完成引导' : '下一步 →';

    const dotsEl = document.getElementById('tour-dots');
    dotsEl.innerHTML = TOUR_STEPS.map((_, i) =>
      `<span class="tour-dot ${i === clamped ? 'active' : (i < clamped ? 'done' : '')}"></span>`
    ).join('');

    positionTourSpotlight(targetEl, stepDef.preferredSide);
    // Safety follow-up settle re-measure so spotlight ring stays pixel-locked even after transitions/scroll
    if (state.tour.timer) clearTimeout(state.tour.timer);
    requestAnimationFrame(() => {
      if (state.tour.active && state.tour.step === clamped) {
        positionTourSpotlight(targetEl, stepDef.preferredSide);
      }
    });
    state.tour.timer = setTimeout(() => {
      if (state.tour.active && state.tour.step === clamped) {
        positionTourSpotlight(targetEl, stepDef.preferredSide);
      }
    }, 360);
  }

  function positionTourSpotlight(targetEl, preferredSide = 'right') {
    const ring = document.getElementById('tour-spotlight-ring');
    const pop = document.getElementById('tour-popover');
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let rect = targetEl ? targetEl.getBoundingClientRect() : { left: vw * 0.35, top: vh * 0.3, width: 320, height: 180, right: vw * 0.35 + 320, bottom: vh * 0.3 + 180 };
    // Clamp tall/scrolled targets cleanly inside visible viewport (never bleed over topbar for workspace panels)
    const inWorkspace = Boolean(targetEl && !targetEl.closest('.studio-topbar'));
    const minTop = inWorkspace ? 58 : 4;
    const pad = 6;
    const rLeft = Math.max(4, rect.left - pad);
    const rTop = Math.max(minTop, rect.top - pad);
    const rRight = Math.min(vw - 4, rect.right + pad);
    const rBottom = Math.min(vh - 4, rect.bottom + pad);
    const rW = Math.max(40, rRight - rLeft);
    const rH = Math.max(32, rBottom - rTop);

    ring.style.left = `${rLeft}px`;
    ring.style.top = `${rTop}px`;
    ring.style.width = `${rW}px`;
    ring.style.height = `${rH}px`;

    // Measure popover after text update
    const popW = pop.offsetWidth || 370;
    const popH = pop.offsetHeight || 240;
    const gap = 16;

    let px = 0, py = 0;
    const trySide = (side) => {
      if (side === 'right' && rRight + gap + popW <= vw - 12) {
        return { x: rRight + gap, y: Math.max(66, Math.min(rTop + 20, vh - popH - 16)) };
      }
      if (side === 'left' && rLeft - gap - popW >= 12) {
        return { x: rLeft - gap - popW, y: Math.max(66, Math.min(rTop + 40, vh - popH - 16)) };
      }
      if (side === 'bottom' && rBottom + gap + popH <= vh - 12) {
        return { x: Math.max(14, Math.min(rLeft + (rW - popW) * 0.5, vw - popW - 14)), y: rBottom + gap };
      }
      if (side === 'top' && rTop - gap - popH >= 60) {
        return { x: Math.max(14, Math.min(rLeft + (rW - popW) * 0.5, vw - popW - 14)), y: rTop - gap - popH };
      }
      return null;
    };

    const order = [preferredSide, 'left', 'right', 'bottom', 'top'];
    let placed = null;
    for (const s of order) {
      placed = trySide(s);
      if (placed) break;
    }
    if (placed) {
      px = placed.x;
      py = placed.y;
    } else {
      px = Math.max(14, Math.min((vw - popW) * 0.5, vw - popW - 14));
      py = Math.max(66, Math.min((vh - popH) * 0.5, vh - popH - 16));
    }

    pop.style.left = `${Math.round(px)}px`;
    pop.style.top = `${Math.round(py)}px`;
  }

  // =========================================================================
  // ComfyUI Fuzzy Node Search Palette
  // =========================================================================
  function openSearchPalette(clientX, clientY, worldX, worldY) {
    const pal = document.getElementById('search-palette');
    const inp = document.getElementById('search-palette-input');
    const maxW = window.innerWidth - 326;
    const maxH = window.innerHeight - 404;
    pal.style.left = `${Math.max(14, Math.min(clientX, maxW))}px`;
    pal.style.top = `${Math.max(62, Math.min(clientY, maxH))}px`;
    pal.classList.add('open');

    state.searchPalette = { open: true, worldX, worldY, activeIdx: 0, items: [] };
    inp.value = '';
    renderSearchPaletteItems('');
    inp.focus();
  }

  function closeSearchPalette() {
    document.getElementById('search-palette').classList.remove('open');
    state.searchPalette.open = false;
  }

  function renderSearchPaletteItems(query) {
    const q = (query || '').trim().toLowerCase();
    const list = [];

    for (const [kind, meta] of Object.entries(NODE_KINDS)) {
      const hay = `${kind} ${meta.zh} ${meta.desc}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({ type: 'add', kind, label: `+ 添加 ${meta.zh} (${meta.label})`, sub: meta.cat, color: meta.color });
      }
    }
    for (const sc of (state.ledger.scenes || [])) {
      const hay = `${sc.id} ${sc.title || ''} scene`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({ type: 'jump', id: sc.id, label: `🎯 跳转场景: [${sc.id}] ${sc.title || ''}`, sub: 'Scene', color: '#10b981' });
      }
    }
    for (const n of (state.ledger.nodes || [])) {
      const hay = `${n.id} ${n.title || ''} ${n.kind}`.toLowerCase();
      if (!q || hay.includes(q)) {
        const km = NODE_KINDS[n.kind] || NODE_KINDS.Fact;
        list.push({ type: 'jump', id: n.id, label: `🎯 跳转: [${n.id}] ${n.title || ''}`, sub: n.kind, color: km.color });
      }
    }
    const actions = [
      { type: 'action', act: 'audit', label: '▶ 运行逻辑审计 (Run Audit)', sub: 'Action', color: '#10b981' },
      { type: 'action', act: 'layout', label: '⚡ 自动排布画布 (Auto Layout)', sub: 'Action', color: '#38bdf8' },
      { type: 'action', act: 'fit', label: '⊞ 适配全图视野 (Fit to View)', sub: 'Action', color: '#94a3b8' },
      { type: 'action', act: 'tour', label: '🎓 重播 6 步新手互动引导', sub: 'Guide', color: '#38bdf8' },
    ];
    for (const a of actions) {
      if (!q || a.label.toLowerCase().includes(q)) list.push(a);
    }

    state.searchPalette.items = list.slice(0, 18);
    state.searchPalette.activeIdx = 0;

    const listEl = document.getElementById('search-palette-list');
    listEl.innerHTML = state.searchPalette.items.map((it, idx) => `
      <div class="search-palette-item ${idx === 0 ? 'active' : ''}" data-sp-idx="${idx}">
        <span class="sp-left">
          <span class="node-kind-dot" style="background:${it.color}"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(it.label)}</span>
        </span>
        <span class="sp-sub">${escHtml(it.sub)}</span>
      </div>
    `).join('') || '<div style="padding:10px;color:var(--text-muted);font-size:12px">无匹配结果</div>';

    listEl.querySelectorAll('.search-palette-item').forEach(el => {
      el.addEventListener('click', () => executeSearchPaletteItem(Number(el.dataset.spIdx)));
    });
  }

  function executeSearchPaletteItem(idx) {
    const it = state.searchPalette.items[idx];
    if (!it) return;
    closeSearchPalette();
    if (it.type === 'add') {
      addNodeOrScene(it.kind, Math.round(state.searchPalette.worldX - 130), Math.round(state.searchPalette.worldY - 50));
    } else if (it.type === 'jump') {
      state.selectedNodeId = it.id;
      state.selectedEdgeId = null;
      refreshAllViews(false);
      canvas.focusNodes([it.id], true);
    } else if (it.type === 'action') {
      if (it.act === 'audit') runAudit(true);
      if (it.act === 'layout') triggerAutoLayout();
      if (it.act === 'fit') canvas.fitToView(true);
      if (it.act === 'tour') startGuidedTour(false);
    }
  }

  // =========================================================================
  // Round 3: Compact Graph Context HUD, Live Write-to-Graph Studio &
  // Persistent Docked AI Assistant Sidebar (100% Zero-Deletion)
  // =========================================================================
  function syncAiIndicator() {
    const dot = document.getElementById('ai-status-dot');
    const cfg = LLM.loadSettings();
    const ok = LLM.isConfigured(cfg);
    if (dot) dot.classList.toggle('configured', ok);
    // Smart default for writer extraction mode when user hasn't explicitly chosen prompt
    const modeSel = document.getElementById('writer-engine-mode');
    if (modeSel && modeSel.dataset.userTouched !== '1') {
      modeSel.value = ok ? 'llm' : 'offline';
    }
  }

  function openDockedAi(mode = 'chat', autoPrompt = '') {
    switchRightTab('ai');
    const batchBox = document.getElementById('ai-batch-extract-box');
    const settingsBox = document.getElementById('ai-inline-settings');
    if (mode === 'extract') {
      if (batchBox) batchBox.style.display = 'block';
      if (settingsBox) settingsBox.style.display = 'none';
    } else if (mode === 'settings') {
      if (settingsBox) settingsBox.style.display = 'block';
      if (batchBox) batchBox.style.display = 'none';
    }
    if (autoPrompt) {
      const inp = document.getElementById('ai-chat-input');
      if (inp) inp.value = autoPrompt;
      sendAiChatMessage(autoPrompt);
    }
  }

  function hydrateLlmSettingsForm() {
    const cfg = LLM.loadSettings();
    const bu = document.getElementById('llm-base-url');
    const ak = document.getElementById('llm-api-key');
    const md = document.getElementById('llm-model');
    const px = document.getElementById('llm-use-proxy');
    if (bu) bu.value = cfg.baseUrl || '';
    if (ak) ak.value = cfg.apiKey || '';
    if (md) md.value = cfg.model || '';
    if (px) px.checked = cfg.useProxy !== false;
  }

  function getActiveFocusNodeIds() {
    if (!state.aiChat.focusOnly) return null;
    if (state.spotlightIds && state.spotlightIds.length) return state.spotlightIds;
    if (state.selectedNodeId) return [state.selectedNodeId];
    return null;
  }

  async function refreshCompactContext() {
    try {
      const focusIds = getActiveFocusNodeIds();
      const res = await fetch('/api/context', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ledger: state.ledger,
          focus_node_ids: focusIds,
          raw_text_chars: state.writer.totalChars || 0,
        }),
      });
      if (!res.ok) return null;
      const ctx = await res.json();
      updateContextHudFromPayload(ctx);
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function updateContextHudFromPayload(ctx) {
    if (!ctx || !ctx.stats) return;
    state.aiChat.compactContext = ctx.prompt_context || '';
    state.aiChat.contextStats = ctx.stats;
    const st = ctx.stats;

    const pill = document.getElementById('ai-token-pill');
    if (pill) {
      const pctText = (st.raw_text_chars > 0 && st.saved_pct > 0)
        ? `较已写原文省 ${st.saved_pct}%`
        : `比 5 万字上文省 ${st.baseline_50k_novel_saved_pct}%`;
      const focusTag = st.focus_mode ? '·极省聚焦' : '';
      pill.textContent = `⚡ 仅传 ${st.nodes_included}/${st.total_nodes} 节点 (~${st.estimated_graph_tokens} tokens${focusTag}) · ${pctText}`;
    }

    const pre = document.getElementById('ai-ctx-preview-pre');
    if (pre) {
      pre.textContent = ctx.prompt_context || '(当前画布为空)';
    }

    const wStats = document.getElementById('writer-token-stats');
    const wSaved = document.getElementById('writer-token-saved');
    if (wStats) {
      wStats.textContent = `已写 ${state.writer.totalChars} 字 · AI 仅读 ${st.nodes_included} 节点 (~${st.estimated_graph_tokens} tokens)`;
    }
    if (wSaved) {
      const pct = (st.raw_text_chars > 0 && st.saved_pct > 0) ? st.saved_pct : st.baseline_50k_novel_saved_pct;
      wSaved.textContent = `省约 ${pct}%`;
    }
  }

  function applyServerMergePayload(data, focusNew = true) {
    if (!data || !data.ledger) return;
    state.ledger = data.ledger;
    const mr = data.merge_result || {};
    const newSceneIds = mr.added_scene_ids || [];
    const newNodeIds = mr.added_node_ids || [];
    const newEdgeIds = mr.added_edge_ids || [];
    const spawned = [...newSceneIds, ...newNodeIds];

    if (newSceneIds.length) {
      state.writer.activeSceneId = newSceneIds[newSceneIds.length - 1];
    }
    if (data.audit) {
      applyAuditPayload(data.audit, false);
    }
    if (data.context) {
      updateContextHudFromPayload(data.context);
    }
    refreshAllViews(false);
    if (focusNew && spawned.length && canvas) {
      canvas.focusNodes(spawned, true, 0.86);
    }
    return { spawned, newSceneIds, newNodeIds, newEdgeIds };
  }

  async function mergePatchViaServer(patchObj, paragraphId = '', enforcePending = false) {
    if (!patchObj || typeof patchObj !== 'object') throw new Error('补丁 JSON 结构无效');
    const normalized = deepClone(patchObj);
    if (enforcePending && Array.isArray(normalized.nodes)) {
      for (const n of normalized.nodes) {
        if (!n.kind || n.kind === 'Fact') n.kind = 'Candidate';
        if (n.kind === 'Candidate' || n.kind === 'Hyp') n.status = 'pending';
      }
    }
    pushHistory();
    exitSpotlight(true);
    const res = await fetch('/api/merge/patch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ledger: state.ledger,
        patch: normalized,
        paragraph_id: paragraphId,
        paragraph_index: state.writer.paragraphs.length + 1,
        raw_text_chars: state.writer.totalChars,
        top_k: 12,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return applyServerMergePayload(data, true);
  }

  // ---- Live Write-to-Graph Studio (Left Tab 2) ----
  const DEMO_WRITER_PARAGRAPHS = [
    '第一章 22:00 雾港夜班列车餐车。车长冷冷宣布：“列车规则：午夜零点后严禁任何人进入三号行李车厢，违者后果自负。”林岚注意到餐桌上遗落着一把刻有玫瑰暗纹的黄铜钥匙。',
    '22:30 三号车厢外走廊。商人周明冷笑否认：“我整晚都在餐车喝红酒，根本没见过什么黄铜钥匙，也从未靠近过行李车厢。”林岚却满腹疑惑：为什么周明大衣袖口沾着三号车厢独有的黑煤灰？',
    '22:45 列车监控室。林岚调取走廊监控录像，画面清晰拍到周明在 22:15 手持玫瑰暗纹黄铜钥匙潜入三号行李车厢，彻底戳穿了周明的谎言。',
  ];

  async function submitWriterParagraph(rawOverride = null, forceMode = null) {
    const ta = document.getElementById('writer-textarea');
    const text = String(rawOverride !== null ? rawOverride : (ta ? ta.value : '')).trim();
    if (!text) {
      showToast('请先在写作区输入一段小说或剧本内容', 'warn');
      return null;
    }

    const modeSel = document.getElementById('writer-engine-mode');
    const mode = forceMode || (modeSel ? modeSel.value : 'offline');
    const nextIdx = state.writer.paragraphs.length + 1;
    const pid = `P${String(nextIdx).padStart(2, '0')}`;
    const btn = document.getElementById('btn-writer-submit');
    const statusEl = document.getElementById('writer-last-status');

    if (btn) { btn.disabled = true; btn.textContent = '⏳ 生成节点中...'; }

    try {
      // Mode: copy compact token-saving prompt for external LLM
      if (mode === 'prompt') {
        const ctx = await refreshCompactContext();
        const msgs = LLM.buildIncrementalParagraphMessages(
          ctx?.prompt_context || state.aiChat.compactContext,
          text,
          pid,
          state.writer.activeSceneId
        );
        const combined = `【SYSTEM】\n${msgs[0].content}\n\n【USER】\n${msgs[1].content}`;
        await navigator.clipboard?.writeText(combined).catch(() => {});
        openDockedAi('chat');
        const pasteBox = document.getElementById('ai-paste-patch-box');
        if (pasteBox) pasteBox.style.display = 'block';
        showToast(`已复制 ${pid} 省 Token 增量提示词！把外部 AI 返回 JSON 贴入右侧即可合并上画布`, 'success', 4200);
        return null;
      }

      let mergeSummary = null;
      let auditIssuesCount = 0;
      const nextTotalChars = state.writer.totalChars + text.length;

      if (mode === 'llm') {
        if (!LLM.isConfigured()) {
          showToast('未配置 API Key，已自动切换为「⚡ 本地即时快抽（零 Key 离线）」', 'warn', 3200);
          return await submitWriterParagraph(text, 'offline');
        }
        const ctx = await refreshCompactContext();
        const msgs = LLM.buildIncrementalParagraphMessages(
          ctx?.prompt_context || state.aiChat.compactContext,
          text,
          pid,
          state.writer.activeSceneId
        );
        const content = await LLM.callChatCompletion(msgs);
        const parsedPatch = LLM.extractJsonObject(content);
        state.writer.totalChars = nextTotalChars;
        mergeSummary = await mergePatchViaServer(parsedPatch, pid, false);
        auditIssuesCount = state.auditNorm?.focusQueue?.length || 0;
      } else {
        // Zero-Key Offline Instant Incremental Extraction via /api/extract/paragraph
        pushHistory();
        exitSpotlight(true);
        const res = await fetch('/api/extract/paragraph', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ledger: state.ledger,
            paragraph_text: text,
            paragraph_id: pid,
            paragraph_index: nextIdx,
            scene_id: state.writer.activeSceneId,
            raw_text_chars: nextTotalChars,
            top_k: 12,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        state.writer.totalChars = nextTotalChars;
        mergeSummary = applyServerMergePayload(data, true);
        auditIssuesCount = state.auditNorm?.focusQueue?.length || 0;
      }

      const spawned = mergeSummary?.spawned || [];
      const edgeCnt = mergeSummary?.newEdgeIds?.length || 0;

      state.writer.paragraphs.push({
        id: pid,
        text,
        chars: text.length,
        spawnedIds: spawned,
        edgeCount: edgeCnt,
        issuesCount: auditIssuesCount,
      });

      if (rawOverride === null && ta) ta.value = '';
      renderWriterParagraphList();
      await refreshCompactContext();

      if (statusEl) {
        statusEl.style.display = 'block';
        const critCnt = state.auditNorm?.stats?.critical_issues_count || 0;
        statusEl.className = `writer-last-status${critCnt > 0 ? ' warn' : ''}`;
        statusEl.textContent = `✓ ${pid} 已同步：+${spawned.length} 卡片 +${edgeCnt} 连线 · 当前体检 ${auditIssuesCount} 项关注`;
      }
      showToast(`${pid} 实时生成 +${spawned.length} 节点、+${edgeCnt} 连线`, 'success', 2200);
      return mergeSummary;
    } catch (err) {
      showToast(`段落抽取失败: ${err.message}`, 'error', 3600);
      return null;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '⚡ 本段生成节点'; }
    }
  }

  function renderWriterParagraphList() {
    const listEl = document.getElementById('writer-para-list');
    const cntEl = document.getElementById('writer-para-count');
    if (cntEl) cntEl.textContent = String(state.writer.paragraphs.length);
    if (!listEl) return;

    if (!state.writer.paragraphs.length) {
      listEl.innerHTML = `
        <div class="writer-empty-hint">
          还没有已同步段落。点击上方<strong>「▶ 试玩：逐段写故事看图生长」</strong>，或直接输入一段剧情体验实时长图！
        </div>
      `;
      return;
    }

    listEl.innerHTML = [...state.writer.paragraphs].reverse().map(p => `
      <div class="writer-para-item" data-para-id="${escHtml(p.id)}" title="点击在画布上聚光高亮本段生成的卡片">
        <div class="writer-para-top">
          <span class="writer-para-id">${escHtml(p.id)} · ${p.chars}字</span>
          <span class="writer-para-badge">+${p.spawnedIds.length}卡 +${p.edgeCount}线</span>
        </div>
        <div class="writer-para-text">${escHtml(p.text)}</div>
      </div>
    `).join('');

    listEl.querySelectorAll('.writer-para-item').forEach(el => {
      el.addEventListener('click', () => {
        const p = state.writer.paragraphs.find(x => x.id === el.dataset.paraId);
        if (p && p.spawnedIds.length) {
          enterSpotlight(p.spawnedIds, `聚焦段落 ${p.id} 生成的卡片 (${p.spawnedIds.join(', ')})`);
        }
      });
    });
  }

  async function runInteractiveWriterDemo() {
    if (state.writer.demoRunning) return;
    state.writer.demoRunning = true;
    const demoBtn = document.getElementById('btn-writer-demo');
    if (demoBtn) { demoBtn.disabled = true; demoBtn.textContent = '⏳ 正在逐段写入并生长画布...'; }

    try {
      pushHistory();
      exitSpotlight(true);
      switchLeftTab('writer');
      // Initialize a clean empty canvas specifically for the live 3-paragraph growth demo
      state.ledger = {
        schema_version: '2.0',
        meta: {
          title: '雾港列车失踪案（边写边画演示）',
          format: 'novel',
          genre: '悬疑推理 · 实时长图演示',
          logline: '演示按段落实时从文字生成场景卡、规则、伏笔、证词与自动戳穿谎言连线。',
          act_structure: '三幕式',
          version: '2.0',
        },
        characters: [],
        scenes: [],
        nodes: [],
        edges: [],
        rules: [],
      };
      state.currentExample = '';
      const sel = document.getElementById('example-switcher');
      if (sel) sel.value = '';
      state.auditRaw = null;
      state.auditNorm = null;
      state.writer.paragraphs = [];
      state.writer.totalChars = 0;
      state.writer.activeSceneId = null;
      syncTopbarMeta();
      refreshAllViews(false);

      const ta = document.getElementById('writer-textarea');
      for (let i = 0; i < DEMO_WRITER_PARAGRAPHS.length; i++) {
        const para = DEMO_WRITER_PARAGRAPHS[i];
        if (ta) ta.value = para;
        await sleep(220);
        await submitWriterParagraph(para, 'offline');
        if (ta) ta.value = '';
        await sleep(420);
      }

      canvas.fitToView(true);
      showToast('🎉 3 段剧情已实时长成完整逻辑流程图！点击左侧段落可聚光定位对应节点。', 'success', 4200);
    } finally {
      state.writer.demoRunning = false;
      if (demoBtn) { demoBtn.disabled = false; demoBtn.textContent = '▶ 试玩：逐段写故事看图生长（免 Key）'; }
    }
  }

  function exportManuscriptMarkdown() {
    if (!state.writer.paragraphs.length) {
      showToast('当前「边写边画」还没有已同步段落，请先写段落或点「试玩」', 'warn');
      return;
    }
    const title = state.ledger.meta?.title || '未命名故事';
    const md = [
      `# ${title}`,
      '',
      `> 由 Story Logic Studio「边写边画」生成，共 ${state.writer.paragraphs.length} 段 / ${state.writer.totalChars} 字。`,
      '',
      ...state.writer.paragraphs.map(p => `### ${p.id}（生成节点：${p.spawnedIds.join(', ') || '无'}）\n\n${p.text}\n`),
    ].join('\n');
    const slug = title.replace(/[\\/:*?"<>|\s]+/g, '_');
    openExportModal('边写边画全文稿 (.md)', `${slug}_manuscript.md`, md);
  }

  // ---- Persistent Docked Right AI Assistant Sidebar ----
  function renderAiChatStream() {
    const stream = document.getElementById('ai-chat-stream');
    if (!stream) return;

    if (!state.aiChat.messages.length) {
      stream.innerHTML = `
        <div class="ai-msg assistant">
          <div class="ai-msg-meta"><span>✦ 常驻侧边 AI 逻辑助手</span><span>仅传图谱节点 · 省 Token</span></div>
          <div class="ai-msg-body">你好！我会常驻在画布右侧，绝不遮挡你的节点图。\n\n• 每次对话<strong>只发送上方紧凑图谱摘要</strong>（不发万字原文），大幅节约 Token。\n• 未配 API Key 也能点上方快捷芯片获取<strong>本地图谱诊断</strong>，或一键复制省 Token 提示词给任意外部 AI 再贴回 JSON 上画布！</div>
        </div>
      `;
      return;
    }

    stream.innerHTML = state.aiChat.messages.map((m, idx) => {
      const hasPatch = Boolean(m.patch && ((m.patch.nodes && m.patch.nodes.length) || (m.patch.scenes && m.patch.scenes.length) || (m.patch.edges && m.patch.edges.length)));
      const patchCnt = hasPatch
        ? `+${(m.patch.scenes?.length || 0) + (m.patch.nodes?.length || 0)} 节点 +${m.patch.edges?.length || 0} 连线`
        : '';
      const actions = [];
      if (hasPatch) {
        actions.push(`<button class="btn btn-promote btn-xs btn-ai-apply-patch" data-msg-idx="${idx}">➕ 一键添加到画布（待审态 · ${patchCnt}）</button>`);
      }
      if (m.role === 'assistant' && m.copyPromptText) {
        actions.push(`<button class="btn btn-xs btn-ai-copy-msg-prompt" data-msg-idx="${idx}">📋 复制省Token提示词</button>`);
        actions.push(`<button class="btn btn-ghost btn-xs btn-ai-open-paste-inline">📥 贴 JSON 上画布</button>`);
      }

      return `
        <div class="ai-msg ${m.role}">
          <div class="ai-msg-meta">
            <span>${m.role === 'user' ? '你' : '✦ AI 助手'}</span>
            <span>${escHtml(m.badge || '')}</span>
          </div>
          <div class="ai-msg-body">${escHtml(m.content)}</div>
          ${actions.length ? `<div class="ai-msg-actions">${actions.join('')}</div>` : ''}
        </div>
      `;
    }).join('');

    stream.scrollTop = stream.scrollHeight;

    stream.querySelectorAll('.btn-ai-apply-patch').forEach(btn => {
      btn.addEventListener('click', async () => {
        const msg = state.aiChat.messages[Number(btn.dataset.msgIdx)];
        if (!msg || !msg.patch) return;
        try {
          const res = await mergePatchViaServer(msg.patch, 'AI', true);
          showToast(`已将 AI 候选方案加入画布：+${res.spawned.length} 待审节点（虚线），审阅后可点击「✓ 拍板转正」`, 'success', 3800);
        } catch (err) {
          showToast(`合并补丁失败: ${err.message}`, 'error');
        }
      });
    });

    stream.querySelectorAll('.btn-ai-copy-msg-prompt').forEach(btn => {
      btn.addEventListener('click', async () => {
        const msg = state.aiChat.messages[Number(btn.dataset.msgIdx)];
        if (!msg?.copyPromptText) return;
        await navigator.clipboard?.writeText(msg.copyPromptText).catch(() => {});
        showToast('已复制「紧凑图谱 + 问题」省 Token 提示词！可贴给 ChatGPT/DeepSeek/Claude 后把 JSON 贴回画布', 'success', 4200);
      });
    });

    stream.querySelectorAll('.btn-ai-open-paste-inline').forEach(btn => {
      btn.addEventListener('click', () => {
        const box = document.getElementById('ai-paste-patch-box');
        if (box) {
          box.style.display = 'block';
          document.getElementById('ai-paste-patch-input')?.focus();
        }
      });
    });
  }

  async function buildOfflineSmartReply(userPrompt, actionKey, compactCtxText) {
    // Ensure we have live audit data for high-signal offline graph advice!
    if (!state.auditNorm) {
      await runAudit(false);
    }
    const norm = state.auditNorm;
    const nodes = state.ledger.nodes || [];
    const scenes = state.ledger.scenes || [];
    const openQs = nodes.filter(n => n.kind === 'Question' && n.status !== 'resolved');
    const unpaidFs = norm?.unpaidForeshadows || [];
    const topIssue = norm?.focusQueue?.[0];
    const bridges = norm?.bridges || [];

    const msgs = LLM.buildSideChatMessages(compactCtxText, [], userPrompt);
    const copyPromptText = `【SYSTEM（含紧凑图谱节点，已省去长篇上文）】\n${msgs[0].content}\n\n【USER】\n${msgs[msgs.length - 1].content}`;

    if (actionKey === 'fix_top_issue' || /修|穿帮|冲突|吃书/.test(userPrompt)) {
      if (!topIssue) {
        return {
          content: '【本地图谱体检】当前画布未发现高危穿帮或硬冲突！如需深度脑暴反转，可配置 API Key 或点击下方「复制省Token提示词」让外部大模型基于紧凑图谱出谋划策。',
          patch: null,
          copyPromptText,
          badge: '离线本地诊断',
        };
      }
      const opts = (topIssue.suggested_options || []).map((o, i) => `${i + 1}. ${o}`).join('\n');
      const targetAnchor = (topIssue.node_ids && topIssue.node_ids[0]) || (nodes[0] && nodes[0].id);
      const draftPatch = targetAnchor ? {
        nodes: [{
          id: `H_fix_${Date.now().toString().slice(-3)}`,
          kind: 'Hyp',
          status: 'pending',
          title: `修复方案：解决「${(topIssue.plain_category || topIssue.type).slice(0, 14)}」`,
          text: (topIssue.suggested_options && topIssue.suggested_options[0]) || '补充前置铺垫或修正冲突设定。',
          anchors: { who: [], what: ['逻辑修复'], theme: ['补丁'] },
        }],
        edges: [{
          source: `H_fix_${Date.now().toString().slice(-3)}`,
          target: targetAnchor,
          kind: 'supports',
          note: '针对最高优穿帮的待审修复假设',
        }],
      } : null;
      if (draftPatch) {
        draftPatch.edges[0].source = draftPatch.nodes[0].id;
      }
      return {
        content: `【本地最高优穿帮定位】${topIssue.plain_category || topIssue.type}（严重度 ${Number(topIssue.priority || 0).toFixed(2)}）\n问题：${topIssue.title}\n详情：${topIssue.message || ''}\n${topIssue.why_it_matters ? `原因：${topIssue.why_it_matters}\n` : ''}\n💡 推荐修复路径：\n${opts || '1. 补充前置获知铺垫或调整场景顺序'}\n\n你可直接点下方按钮把「修复假设草稿」作为虚线待审卡片加到画布，或复制紧凑图谱让外部 AI 写出具体桥段！`,
        patch: draftPatch,
        copyPromptText,
        badge: '离线本地诊断',
      };
    }

    if (actionKey === 'payoff_foreshadow' || /伏笔|回收|桥接/.test(userPrompt)) {
      const lines = ['【本地伏笔与跨场联动扫描】'];
      if (unpaidFs.length) {
        lines.push(`发现 ${unpaidFs.length} 处尚未回收的伏笔：`);
        unpaidFs.slice(0, 4).forEach(u => lines.push(`• [${u.node_id}] ${u.title}：${u.detail}`));
      } else {
        lines.push('✓ 当前所有 Foreshadow 伏笔节点均已接入主线！');
      }
      if (bridges.length) {
        lines.push(`\n⚡ Swanson 跨场共享锚点推荐（Top ${Math.min(3, bridges.length)}）：`);
        bridges.slice(0, 3).forEach(b => lines.push(`• ${b.source} ⇄ ${b.target}（锚点：${(b.shared_anchors || []).join(', ')}）`));
      }
      const firstUnpaid = unpaidFs[0];
      const targetQ = openQs[0] || nodes[nodes.length - 1];
      const patch = (firstUnpaid && targetQ && firstUnpaid.node_id !== targetQ.id) ? {
        nodes: [{
          id: `C_payoff_${Date.now().toString().slice(-3)}`,
          kind: 'Candidate',
          status: 'pending',
          title: `回收伏笔「${firstUnpaid.title}」的关键反转`,
          text: `让前期伏笔 ${firstUnpaid.node_id} 在高潮处爆发，直接推进 ${targetQ.id} 的解答。`,
          anchors: { who: [], what: ['伏笔回收'], theme: ['高潮反转'] },
        }],
        edges: [
          { source: firstUnpaid.node_id, target: `C_payoff_${Date.now().toString().slice(-3)}`, kind: 'foreshadows', note: '伏笔回收兑现' },
          { source: `C_payoff_${Date.now().toString().slice(-3)}`, target: targetQ.id, kind: 'answers', note: '推进主线解答' },
        ],
      } : null;
      if (patch) {
        patch.edges[0].target = patch.nodes[0].id;
        patch.edges[1].source = patch.nodes[0].id;
      }
      return { content: lines.join('\n'), patch, copyPromptText, badge: '离线伏笔雷达' };
    }

    if (actionKey === 'detective_critique' || /侦探|挑刺|漏洞|Mode 4/i.test(userPrompt)) {
      const lines = ['【🕵️ Mode 4 侦探盲推与挑刺报告（本地即时生成）】'];
      lines.push(`• 当前图谱：${scenes.length} 场戏 / ${nodes.length} 卡片 / ${(state.ledger.edges || []).length} 连线`);
      lines.push(`• 信息差穿帮：${norm?.epistemicLeaks?.length || 0} 处 · 硬冲突：${norm?.hardConflicts?.length || 0} 处 · 时空分身：${norm?.spatioConflicts?.length || 0} 处`);
      lines.push(`• 证词戳穿：${norm?.underminedClaims?.length || 0} 条 · 竞争解释分支：${norm?.preferred?.length || 0} 套`);
      if (norm?.preferred?.length >= 2) {
        lines.push(`⚠ 侦探质疑：目前有 ${norm.preferred.length} 套解释都能自圆其说，缺少一击锁死唯一真相的「破局铁证」(${norm.preferred.map(p => p.distinguishing.join('/')).filter(Boolean).join(' vs ')})！`);
      }
      if (norm?.factorAudit?.redundant_clues?.length) {
        lines.push(`⚠ 假关键线索警告：${norm.factorAudit.redundant_clues.map(c => c.label || c.clue).join('、')} 删掉也不影响结论概率（|ΔlogOdds|<0.05），建议强化或降级为烟雾弹。`);
      }
      if (topIssue) {
        lines.push(`🎯 最优先堵住的漏洞：[${topIssue.plain_category || topIssue.type}] ${topIssue.title}`);
      }
      lines.push('\n如需 AI 扮演硬核读者逐句反驳，点下方「复制省Token提示词」或配置 API Key 即可！');
      return { content: lines.join('\n'), patch: null, copyPromptText, badge: '离线 Mode 4 挑刺' };
    }

    // Default / next_beat (Gate A)
    const lastScene = scenes[scenes.length - 1];
    const targetNode = openQs[0] || nodes[nodes.length - 1];
    const cid = `C_next_${Date.now().toString().slice(-3)}`;
    const patch = {
      nodes: [{
        id: cid,
        kind: 'Candidate',
        status: 'pending',
        scene_id: lastScene ? lastScene.id : '',
        title: openQs[0] ? `推进「${openQs[0].title.slice(0, 14)}」的新转折` : '门 A 下一段冲突升级推论',
        text: unpaidFs[0]
          ? `利用前期伏笔 [${unpaidFs[0].node_id}: ${unpaidFs[0].title}] 制造意外反证，迫使关键角色在下一场戏摊牌。`
          : '抛出一条直接挑战现有证词的新物证，把剧情从僵局推向下一幕高潮。',
        anchors: { who: [], what: ['新转折'], theme: ['冲突升级'] },
      }],
      edges: targetNode ? [{ source: cid, target: targetNode.id, kind: targetNode.kind === 'Question' ? 'answers' : 'supports', note: '门 A 下一段推论候选' }] : [],
    };
    return {
      content: `【💡 门 A 下一段构思（基于紧凑图谱，免读上文）】\n当前画布共有 ${scenes.length} 场戏、${nodes.length} 个逻辑节点` +
        (openQs[0] ? `，主线核心悬念为「${openQs[0].title}」` : '') +
        (unpaidFs[0] ? `，且还有未回收伏笔「${unpaidFs[0].title}」可顺手引爆！` : '。') +
        `\n\n已为你生成 1 张虚线待审候选卡，可一键添加到画布（或点「复制省Token提示词」/配置 API Key 让大模型写出 3 条发散脑洞）。`,
      patch,
      copyPromptText,
      badge: '离线门 A 助手',
    };
  }

  async function sendAiChatMessage(rawPrompt, actionKey = '') {
    const inp = document.getElementById('ai-chat-input');
    const text = String(rawPrompt !== undefined ? rawPrompt : (inp ? inp.value : '')).trim();
    if (!text || state.aiChat.busy) return;
    if (rawPrompt === undefined && inp) inp.value = '';

    state.aiChat.busy = true;
    state.aiChat.messages.push({ role: 'user', content: text, badge: state.aiChat.focusOnly ? '极省聚焦' : '紧凑图谱' });
    renderAiChatStream();

    const sendBtn = document.getElementById('btn-ai-send');
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = '思考中...'; }

    try {
      const ctx = await refreshCompactContext();
      const compactCtxText = ctx?.prompt_context || state.aiChat.compactContext || '';
      const tok = ctx?.stats?.estimated_graph_tokens || 0;

      if (LLM.isConfigured()) {
        const msgs = LLM.buildSideChatMessages(compactCtxText, state.aiChat.messages.slice(-5, -1), text);
        const replyRaw = await LLM.callChatCompletion(msgs);
        let extractedPatch = null;
        let displayReply = replyRaw;
        try {
          if (/\{[\s\S]*"(?:nodes|scenes|edges)"[\s\S]*\}/.test(replyRaw)) {
            extractedPatch = LLM.extractJsonObject(replyRaw);
            displayReply = replyRaw.replace(/```(?:json)?[\s\S]*?```/gi, '').trim() || '已为你生成待审候选节点补丁，请点击下方按钮添加到画布：';
          }
        } catch (_) {}
        state.aiChat.messages.push({
          role: 'assistant',
          content: displayReply,
          patch: extractedPatch,
          badge: `LLM · 仅耗 ~${tok} 图谱 tokens`,
        });
      } else {
        const offline = await buildOfflineSmartReply(text, actionKey, compactCtxText);
        state.aiChat.messages.push({
          role: 'assistant',
          content: offline.content,
          patch: offline.patch,
          copyPromptText: offline.copyPromptText,
          badge: `${offline.badge} · ~${tok} tokens`,
        });
      }
      renderAiChatStream();
    } catch (err) {
      state.aiChat.messages.push({
        role: 'assistant',
        content: `调用出错：${err.message}\n提示：你仍可点击下方「📋 复制省Token提示词」使用外部大模型，或点击「⚙ API」检查配置。`,
        badge: '错误',
      });
      renderAiChatStream();
    } finally {
      state.aiChat.busy = false;
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = '发送 ↵'; }
    }
  }

  function mergeExtractedPayload(parsed, replaceMode = false) {
    if (!parsed || typeof parsed !== 'object') throw new Error('JSON 根结构无效');
    if (!replaceMode) {
      mergePatchViaServer(parsed, 'BATCH', false)
        .then(res => {
          showToast(`已批量合并上画布：+${res.spawned.length} 卡片 +${res.newEdgeIds.length} 连线`, 'success', 3600);
          document.getElementById('ai-batch-extract-box').style.display = 'none';
        })
        .catch(err => showToast(`合并失败: ${err.message}`, 'error'));
      return;
    }
    pushHistory();
    exitSpotlight(true);
    state.ledger.characters = [];
    state.ledger.scenes = [];
    state.ledger.nodes = [];
    state.ledger.edges = [];
    mergePatchViaServer(parsed, 'BATCH', false)
      .then(res => {
        canvas.computeAutoLayout(true);
        refreshAllViews(true);
        showToast(`已替换并写入画布：+${res.spawned.length} 卡片 +${res.newEdgeIds.length} 连线`, 'success', 3600);
        document.getElementById('ai-batch-extract-box').style.display = 'none';
      })
      .catch(err => showToast(`替换合并失败: ${err.message}`, 'error'));
  }

  // =========================================================================
  // Blueprint Library & Article Structural Deconstruction Modal
  // =========================================================================
  function openBlueprintModal(tabName = 'library') {
    document.getElementById('blueprint-modal').classList.add('open');
    switchBlueprintTab(tabName);
    loadBlueprintsList();
  }

  function closeBlueprintModal() {
    document.getElementById('blueprint-modal').classList.remove('open');
  }

  function switchBlueprintTab(tabName) {
    document.querySelectorAll('[data-bp-tab]').forEach(b => b.classList.toggle('active', b.dataset.bpTab === tabName));
    document.getElementById('bp-pane-library').classList.toggle('active', tabName === 'library');
    document.getElementById('bp-pane-extract').classList.toggle('active', tabName === 'extract');
  }

  async function loadBlueprintsList(selectIdAfter = null) {
    try {
      const res = await fetch('/api/blueprints');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.blueprints.list = data.blueprints || [];
      if (selectIdAfter) {
        state.blueprints.selectedId = selectIdAfter;
      } else if (!state.blueprints.selectedId || !state.blueprints.list.some(b => b.id === state.blueprints.selectedId)) {
        state.blueprints.selectedId = state.blueprints.list[0]?.id || null;
      }
      renderBlueprintsList();
      if (state.blueprints.selectedId) {
        await selectBlueprint(state.blueprints.selectedId);
      } else {
        document.getElementById('bp-detail-root').innerHTML = '<div class="empty-state-box">模版库暂无模版，可切换到「🧬 好文章拆解并存模版」创建你的第一个结构模版！</div>';
      }
    } catch (err) {
      showToast(`加载模版库失败: ${err.message}`, 'error');
    }
  }

  function renderBlueprintsList() {
    const root = document.getElementById('bp-list-root');
    if (!root) return;
    if (!state.blueprints.list.length) {
      root.innerHTML = '<div class="empty-state-box" style="padding:16px">暂无已保存模版</div>';
      return;
    }

    root.innerHTML = state.blueprints.list.map(bp => {
      const dna = bp.structure_dna || {};
      const sel = bp.id === state.blueprints.selectedId;
      const fmtIcon = bp.format === 'short_drama' ? '📱' : bp.format === 'mystery_script' ? '🔍' : bp.format === 'screenplay' ? '🎬' : '📖';
      return `
        <div class="bp-list-item ${sel ? 'selected' : ''}" data-bp-id="${escHtml(bp.id)}">
          <div class="bp-item-head">
            <span class="bp-item-title">${fmtIcon} ${escHtml(bp.name)}</span>
            <div style="display:flex;align-items:center;gap:4px">
              <span class="${bp.is_builtin ? 'bp-badge-builtin' : 'bp-badge-custom'}">${bp.is_builtin ? '官方精选' : '自定义'}</span>
              ${bp.is_builtin ? '' : `<button class="btn btn-danger btn-xs btn-bp-del" data-del-id="${escHtml(bp.id)}" title="删除此自定义模版">🗑</button>`}
            </div>
          </div>
          ${bp.source_work ? `<div style="font-size:10.5px;color:var(--text-muted)">参考：${escHtml(bp.source_work)}</div>` : ''}
          <div class="bp-dna-row">
            <span>${dna.scenes_count ?? 0} 场戏</span>·
            <span>${dna.nodes_count ?? 0} 节点</span>·
            <span>${dna.edges_count ?? 0} 连线</span>·
            <span>${dna.foreshadows_count ?? 0} 伏笔</span>
          </div>
          ${(bp.tags || []).length ? `<div style="display:flex;flex-wrap:wrap;gap:4px">${bp.tags.slice(0, 4).map(t => `<span class="tech-subbadge">#${escHtml(t)}</span>`).join('')}</div>` : ''}
        </div>
      `;
    }).join('');

    root.querySelectorAll('.bp-list-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.btn-bp-del')) return;
        selectBlueprint(el.dataset.bpId);
      });
    });

    root.querySelectorAll('.btn-bp-del').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.dataset.delId;
        try {
          const res = await fetch(`/api/blueprints/${encodeURIComponent(id)}`, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
          showToast(`已删除自定义模版：${id}`, 'info');
          if (state.blueprints.selectedId === id) state.blueprints.selectedId = null;
          await loadBlueprintsList();
        } catch (err) {
          showToast(`删除失败: ${err.message}`, 'error');
        }
      });
    });
  }

  async function selectBlueprint(bpId) {
    state.blueprints.selectedId = bpId;
    renderBlueprintsList();
    const detailRoot = document.getElementById('bp-detail-root');
    if (!detailRoot) return;
    try {
      const res = await fetch(`/api/blueprints/${encodeURIComponent(bpId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const bp = await res.json();
      state.blueprints.selectedFull = bp;
      renderBlueprintDetail(bp);
    } catch (err) {
      detailRoot.innerHTML = `<div class="empty-state-box">读取模版详情失败：${escHtml(err.message)}</div>`;
    }
  }

  function renderBlueprintDetail(bp) {
    const root = document.getElementById('bp-detail-root');
    const slots = bp.slots || {};
    const roles = slots.roles || [];
    const locs = slots.locations || [];
    const props = slots.props || [];
    const dna = bp.structure_dna || {};

    const renderSlotInputs = (list, groupIcon) => list.map(s => `
      <div class="field-row">
        <label class="field-label">
          <span>${groupIcon} ${escHtml(s.label || s.key)}</span>
          <span class="tech-subbadge">{{${escHtml(s.key)}}}</span>
        </label>
        <input class="field-input bp-slot-input" data-slot-key="${escHtml(s.key)}" placeholder="默认：${escHtml(s.default_value || s.default_name || '')}" title="${escHtml(s.hint || s.motivation_hint || '')}" />
      </div>
    `).join('');

    root.innerHTML = `
      <div class="insp-card" style="border-top:3px solid #f59e0b">
        <div class="insp-card-title">
          <span>✨ ${escHtml(bp.name)}</span>
          <span class="tech-subbadge">${escHtml(bp.format || 'novel')} · ${escHtml(bp.genre || '')}</span>
        </div>
        ${bp.description ? `<div style="font-size:12px;color:var(--text-secondary);line-height:1.48">${escHtml(bp.description)}</div>` : ''}
        <div class="bp-dna-row">
          <span>结构 DNA：${dna.scenes_count ?? 0} 场戏</span>·
          <span>${dna.nodes_count ?? 0} 卡片</span>·
          <span>${dna.edges_count ?? 0} 连线</span>·
          <span>${dna.claims_count ?? 0} 证词</span>·
          <span>${dna.foreshadows_count ?? 0} 伏笔</span>·
          <span>${dna.rules_count ?? 0} 规则</span>
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">📝 新故事基础信息与模版槽位填空（留空则沿用默认值）</div>
        <div class="field-row-2">
          <div class="field-row">
            <label class="field-label">新故事标题</label>
            <input id="bp-apply-title" class="field-input" placeholder="${escHtml(bp.name)}（新故事）" />
          </div>
          <div class="field-row">
            <label class="field-label">新题材 / 梗概（可选）</label>
            <input id="bp-apply-logline" class="field-input" placeholder="例：赛博朋克空间站背景的密室复仇" />
          </div>
        </div>

        ${roles.length ? `<div class="dock-group-title">👥 角色槽位 (Roles)</div><div class="bp-slot-grid">${renderSlotInputs(roles, '👤')}</div>` : ''}
        ${locs.length ? `<div class="dock-group-title">📍 地点槽位 (Locations)</div><div class="bp-slot-grid">${renderSlotInputs(locs, '📍')}</div>` : ''}
        ${props.length ? `<div class="dock-group-title">🔑 关键道具 / 伏笔槽位 (Props)</div><div class="bp-slot-grid">${renderSlotInputs(props, '🔑')}</div>` : ''}
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button id="btn-bp-apply-now" class="btn btn-audit-primary" style="flex:1">✨ 套入模版生成画布</button>
        <button id="btn-bp-apply-prose" class="btn btn-prose-launch" title="套入模版生成画布后，直接打开流程图→章纲→正文工作台">✨ 套入并生成章纲/正文</button>
        <button id="btn-bp-apply-ai" class="btn btn-ai" title="先套入结构骨架，再调用配置的 LLM 按新题材改写剧情细节">✦ 套入并让 AI 按新题材改写</button>
      </div>
    `;

    const collectBindings = () => {
      const bindings = {};
      root.querySelectorAll('.bp-slot-input').forEach(inp => {
        const val = inp.value.trim();
        if (val) bindings[inp.dataset.slotKey] = val;
      });
      return bindings;
    };

    const doApply = async (adaptWithAi = false, openProseAfter = false) => {
      const bindings = collectBindings();
      const newTitle = document.getElementById('bp-apply-title').value.trim();
      const newLogline = document.getElementById('bp-apply-logline').value.trim();
      if (adaptWithAi && !LLM.isConfigured()) {
        showToast('按新题材改写需要配置 API Key，你可直接点「✨ 套入模版生成画布」（100% 离线可用）！', 'warn', 3800);
        return;
      }

      const btnId = adaptWithAi ? 'btn-bp-apply-ai' : (openProseAfter ? 'btn-bp-apply-prose' : 'btn-bp-apply-now');
      const btn = document.getElementById(btnId);
      const origLabel = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = adaptWithAi ? '⏳ 套入并 AI 改写中...' : '⏳ 正在套入模版...'; }
      try {
        const res = await fetch('/api/blueprints/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            blueprint_id: bp.id,
            bindings,
            new_title: newTitle,
            new_logline: newLogline,
            top_k: 12,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

        let finalLedger = data.ledger;
        if (adaptWithAi) {
          const msgs = LLM.buildAdaptBlueprintMessages(finalLedger, newTitle || finalLedger.meta?.title, newLogline);
          const reply = await LLM.callChatCompletion(msgs);
          const adapted = LLM.extractJsonObject(reply);
          if (adapted && Array.isArray(adapted.nodes)) {
            finalLedger = { ...finalLedger, ...adapted };
          }
        }

        pushHistory();
        exitSpotlight(true);
        state.ledger = finalLedger;
        state.currentExample = '';
        const sel = document.getElementById('example-switcher');
        if (sel) sel.value = '';
        state.selectedNodeId = null;
        state.selectedEdgeId = null;
        state.writer.paragraphs = [];
        state.writer.totalChars = 0;
        resetProseStudioState();
        renderWriterParagraphList();
        syncTopbarMeta();
        if (data.audit && !adaptWithAi) {
          applyAuditPayload(data.audit, true);
        }
        closeBlueprintModal();
        refreshAllViews(true);
        if (adaptWithAi) await runAudit(true);
        if (openProseAfter) {
          showToast(`✨ 已套入模版「${bp.name}」，正在自动编译章节大纲与反剧透护栏...`, 'success', 3200);
          openProseStudioModal(true);
        } else {
          showToast(`✨ 已套入模版「${bp.name}」生成画布！点击左侧「✨ 生成章纲/正文」可直接一键出稿。`, 'success', 4200);
        }
      } catch (err) {
        showToast(`套入模版失败: ${err.message}`, 'error');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origLabel;
        }
      }
    };

    root.querySelector('#btn-bp-apply-now').addEventListener('click', () => doApply(false, false));
    root.querySelector('#btn-bp-apply-prose').addEventListener('click', () => doApply(false, true));
    root.querySelector('#btn-bp-apply-ai').addEventListener('click', () => doApply(true, false));
  }

  // =========================================================================
  // Flowchart -> Chapter Outline -> Constrained Prose Generator Studio
  // =========================================================================
  function resetProseStudioState() {
    state.proseStudio.plan = null;
    state.proseStudio.auditSummary = null;
    state.proseStudio.activeSceneId = null;
    state.proseStudio.customNotesByScene = {};
    state.proseStudio.draftsByScene = {};
    state.proseStudio.promptBundleByScene = {};
    state.proseStudio.contextStatsByScene = {};
    state.proseStudio.styleTouched = false;
  }

  function mapLedgerFormatToProseStyle(fmt) {
    if (fmt === 'mystery_script') return 'mystery';
    if (fmt === 'short_drama') return 'short_drama';
    if (fmt === 'screenplay') return 'screenplay';
    return 'novel';
  }

  function getProseSettings() {
    return {
      style: document.getElementById('prose-style')?.value || 'novel',
      pov: document.getElementById('prose-pov')?.value || '第三人称限知视角',
      tone: document.getElementById('prose-tone')?.value || '冷峻克制、强画面感',
      word_target: Number(document.getElementById('prose-word-target')?.value || 1500),
    };
  }

  function openProseStudioModal(autoCompile = true) {
    const modal = document.getElementById('prose-studio-modal');
    if (!modal) return;
    if (!state.proseStudio.styleTouched) {
      const styleSel = document.getElementById('prose-style');
      if (styleSel) styleSel.value = mapLedgerFormatToProseStyle(state.ledger.meta?.format);
    }
    modal.classList.add('open');
    if (autoCompile) {
      compileChapterPlan();
    } else {
      renderProseChapterList();
      renderProseConstraintsStrip();
      renderProseOutput();
    }
  }

  function closeProseStudioModal() {
    document.getElementById('prose-studio-modal')?.classList.remove('open');
  }

  function getActiveProseChapter() {
    const chapters = state.proseStudio.plan?.chapters || [];
    if (!chapters.length) return null;
    return chapters.find(c => c.scene_id === state.proseStudio.activeSceneId) || chapters[0];
  }

  function formatProseItemText(item, fallbackKey = 'title') {
    if (typeof item === 'string') return item;
    if (!item || typeof item !== 'object') return '';
    return item[fallbackKey] || item.title || item.text || item.name || item.detail || item.info_id || item.id || '';
  }

  async function compileChapterPlan() {
    const btn = document.getElementById('btn-compile-chapter-plan');
    const listEl = document.getElementById('prose-chapter-list');
    const origLabel = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span>⏳ 正在编译章纲与护栏...</span>'; }
    if (listEl && !state.proseStudio.plan) {
      listEl.innerHTML = '<div class="empty-state-box">⏳ 正在扫描流程图 5 槽位场景、伏笔链与信息差边界...</div>';
    }

    try {
      const cfg = getProseSettings();
      const res = await fetch('/api/generate/chapter-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ledger: state.ledger,
          style: cfg.style,
          pov: cfg.pov,
          tone: cfg.tone,
          word_target: cfg.word_target,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      state.proseStudio.plan = data.plan || { chapters: [], summary: {} };
      state.proseStudio.auditSummary = data.audit_summary || null;
      // Clear stale cached prompt bundles when settings/plan recompiled
      state.proseStudio.promptBundleByScene = {};
      state.proseStudio.contextStatsByScene = {};

      const chapters = state.proseStudio.plan.chapters || [];
      if (!chapters.some(c => c.scene_id === state.proseStudio.activeSceneId)) {
        state.proseStudio.activeSceneId = chapters[0]?.scene_id || null;
      }

      renderProsePlanSummary();
      renderProseChapterList();
      renderProseConstraintsStrip();
      renderProseOutput();

      if (state.proseStudio.activeSceneId) {
        // Pre-fetch compact context stats for the selected chapter quietly
        fetchChapterPromptBundle(state.proseStudio.activeSceneId, false).catch(() => {});
      }
    } catch (err) {
      if (listEl) {
        listEl.innerHTML = `<div class="empty-state-box"><span class="text-err-msg">编译章纲失败：${escHtml(err.message)}</span></div>`;
      }
      showToast(`章纲编译失败: ${err.message}`, 'error', 3600);
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = origLabel || '<span>📋 1. 从流程图编排章纲</span>'; }
    }
  }

  function renderProsePlanSummary() {
    const pillsEl = document.getElementById('prose-plan-summary-pills');
    if (!pillsEl) return;
    const plan = state.proseStudio.plan;
    if (!plan) { pillsEl.innerHTML = ''; return; }
    const chapters = plan.chapters || [];
    const sum = plan.summary || {};
    const guardCnt = sum.total_guardrails ?? chapters.reduce((acc, c) => acc + (c.do_not_leak?.length || 0), 0);
    const warnCnt = sum.total_warnings ?? chapters.reduce((acc, c) => acc + (c.audit_warnings?.length || 0), 0);
    pillsEl.innerHTML = `
      <span class="prose-sum-pill">${chapters.length} 章</span>
      ${guardCnt > 0 ? `<span class="prose-sum-pill lock">🚫 ${guardCnt} 剧透锁</span>` : ''}
      ${warnCnt > 0 ? `<span class="prose-sum-pill warn">⚠ ${warnCnt} 预警</span>` : ''}
    `;
  }

  function renderProseChapterList() {
    const listEl = document.getElementById('prose-chapter-list');
    if (!listEl) return;
    const chapters = state.proseStudio.plan?.chapters || [];
    if (!chapters.length) {
      listEl.innerHTML = '<div class="empty-state-box">当前流程图暂无可编排的节点或场景，请先在画布添加卡片或加载范例。</div>';
      return;
    }

    listEl.innerHTML = chapters.map((ch) => {
      const sid = ch.scene_id;
      const isActive = sid === state.proseStudio.activeSceneId;
      const hasDraft = Boolean(state.proseStudio.draftsByScene[sid] && state.proseStudio.draftsByScene[sid].trim());
      const facts = ch.must_include_facts || [];
      const claims = ch.character_claims || [];
      const locks = ch.do_not_leak || [];
      const fsPlant = ch.foreshadow_plant || [];
      const fsPayoff = ch.foreshadow_payoff || [];
      const warns = ch.audit_warnings || [];
      const whoList = (ch.who || []).map(w => (typeof w === 'string' ? w : (w.name || w.display || w.id || ''))).filter(Boolean);
      const customNote = state.proseStudio.customNotesByScene[sid] || '';

      const lockRowsHtml = locks.length ? `
        <details class="prose-beat-locks" ${isActive ? 'open' : ''}>
          <summary>🚫 严禁剧透锁（本场必须屏蔽 ${locks.length} 条后续机密）</summary>
          <ul>
            ${locks.map(lk => {
              if (typeof lk === 'string') return `<li>${escHtml(lk)}</li>`;
              const who = lk.character_name || lk.character_display || lk.character || '角色';
              const info = lk.title || lk.info_title || lk.info_id || '后续机密';
              const laterLabel = lk.learned_in_scene_title
                ? `（直到「${lk.learned_in_scene_title}」才获知）`
                : (lk.learned_in_scene_id ? `（直到 ${lk.learned_in_scene_id} 才获知）` : '');
              return `<li><strong>${escHtml(who)}</strong> 尚不知晓「${escHtml(info)}」${escHtml(laterLabel)}</li>`;
            }).join('')}
          </ul>
        </details>
      ` : '';

      const claimsPreview = claims.length ? `
        <details class="prose-beat-details">
          <summary>💬 角色台词与潜台词暗线 (${claims.length})</summary>
          <ul>${claims.map(cl => {
            const spk = cl.speaker_name || cl.speaker || '角色';
            const sub = cl.is_undermined_later ? ' <strong class="text-warn-msg">[后文戳穿·埋潜台词]</strong>' : '';
            return `<li><code>${escHtml(cl.id || 'Claim')}</code> <strong>${escHtml(spk)}</strong>：${escHtml(formatProseItemText(cl))}${sub}</li>`;
          }).join('')}</ul>
        </details>
      ` : '';

      const factsPreview = facts.length ? `
        <details class="prose-beat-details">
          <summary>✓ 必写事实与设定明细 (${facts.length})</summary>
          <ul>${facts.map(f => `<li><code>${escHtml(f.id || f.kind || 'Fact')}</code> ${escHtml(formatProseItemText(f))}</li>`).join('')}</ul>
        </details>
      ` : '';

      const warnHtml = warns.length ? `
        <div class="prose-beat-warn">
          ⚠ 体检预警：${warns.map(w => escHtml(typeof w === 'string' ? w : (w.title || w.message || w.type))).join('；')}
        </div>
      ` : '';

      return `
        <div class="prose-beat-card ${isActive ? 'active' : ''}" data-prose-sid="${escHtml(sid)}">
          <div class="prose-beat-head">
            <div class="prose-beat-title">
              <span class="prose-beat-idx">第${ch.chapter_index || ''}章</span>
              <span>${escHtml(ch.title || ch.act_or_chapter || sid)}</span>
            </div>
            <span class="prose-draft-pill ${hasDraft ? 'done' : ''}">${hasDraft ? '✓ 已出稿' : escHtml(sid)}</span>
          </div>
          <div class="prose-beat-meta">
            ${ch.when ? `<span>🕒 ${escHtml(ch.when)}</span>` : ''}
            ${ch.where ? `<span>📍 ${escHtml(ch.where)}</span>` : ''}
            ${whoList.length ? `<span>👥 ${escHtml(whoList.slice(0, 4).join('、'))}</span>` : ''}
          </div>
          <div class="prose-beat-badges">
            <span class="prose-b-chip fact">✓ 必写事实 ${facts.length}</span>
            ${claims.length ? `<span class="prose-b-chip claim">💬 台词/暗线 ${claims.length}</span>` : ''}
            ${locks.length ? `<span class="prose-b-chip lock">🚫 严禁剧透锁 ${locks.length}</span>` : ''}
            ${(fsPlant.length || fsPayoff.length) ? `<span class="prose-b-chip fs">🎯 伏笔 埋${fsPlant.length}/收${fsPayoff.length}</span>` : ''}
            ${warns.length ? `<span class="prose-b-chip warn">⚠ 预警 ${warns.length}</span>` : ''}
          </div>
          ${ch.ending_hook ? `<div class="prose-beat-hook">🪝 <strong>章末钩子：</strong>${escHtml(ch.ending_hook)}</div>` : ''}
          ${lockRowsHtml}
          ${claimsPreview}
          ${factsPreview}
          ${warnHtml}
          <div class="prose-beat-note-wrap">
            <label>补充本场写作要求 / 调整章纲（可选）</label>
            <textarea class="prose-beat-note-input" data-note-sid="${escHtml(sid)}" placeholder="例：重点描写雨夜推门的窒息感，对白再冷峻简短些...">${escHtml(customNote)}</textarea>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.prose-beat-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('textarea') || e.target.closest('summary') || e.target.closest('details')) return;
        selectProseChapter(card.dataset.proseSid);
      });
    });

    listEl.querySelectorAll('.prose-beat-note-input').forEach(ta => {
      ta.addEventListener('focus', () => {
        if (state.proseStudio.activeSceneId !== ta.dataset.noteSid) {
          selectProseChapter(ta.dataset.noteSid, false);
        }
      });
      ta.addEventListener('input', () => {
        const sid = ta.dataset.noteSid;
        state.proseStudio.customNotesByScene[sid] = ta.value;
        delete state.proseStudio.promptBundleByScene[sid];
      });
    });
  }

  function selectProseChapter(sceneId, rerenderList = true) {
    state.proseStudio.activeSceneId = sceneId;
    if (rerenderList) {
      renderProseChapterList();
    } else {
      document.querySelectorAll('.prose-beat-card').forEach(c => {
        c.classList.toggle('active', c.dataset.proseSid === sceneId);
      });
    }
    renderProseConstraintsStrip();
    renderProseOutput();
    if (!state.proseStudio.promptBundleByScene[sceneId]) {
      fetchChapterPromptBundle(sceneId, false).catch(() => {});
    }
  }

  function getPreviousChapterEnding(sceneId) {
    const chapters = state.proseStudio.plan?.chapters || [];
    const idx = chapters.findIndex(c => c.scene_id === sceneId);
    if (idx <= 0) return '';
    const prevSid = chapters[idx - 1].scene_id;
    const rawDraft = String(state.proseStudio.draftsByScene[prevSid] || '');
    const cleanDraft = rawDraft
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<!--[\s\S]*$/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!cleanDraft) return '';
    return cleanDraft.slice(-200).trim();
  }

  async function fetchChapterPromptBundle(sceneId, includeOfflineDraft = true) {
    const cfg = getProseSettings();
    const prevEnding = getPreviousChapterEnding(sceneId);
    const customNote = (state.proseStudio.customNotesByScene[sceneId] || '').trim();
    const res = await fetch('/api/generate/prose-prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ledger: state.ledger,
        scene_id: sceneId,
        chapter_plan: state.proseStudio.plan || undefined,
        style: cfg.style,
        pov: cfg.pov,
        tone: cfg.tone,
        word_target: cfg.word_target,
        previous_ending: prevEnding,
        custom_beat_notes: customNote,
        include_offline_draft: includeOfflineDraft,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    if (data.prompt_bundle) {
      state.proseStudio.promptBundleByScene[sceneId] = data.prompt_bundle;
    }
    if (data.context_stats) {
      state.proseStudio.contextStatsByScene[sceneId] = data.context_stats;
    }
    if (sceneId === state.proseStudio.activeSceneId) {
      renderProseConstraintsStrip();
    }
    return data;
  }

  function renderProseConstraintsStrip() {
    const strip = document.getElementById('prose-constraints-strip');
    if (!strip) return;
    const ch = getActiveProseChapter();
    if (!ch) {
      strip.innerHTML = '<span class="prose-c-chip">⚡ 等待编译章纲...</span>';
      return;
    }
    const sid = ch.scene_id;
    const stats = state.proseStudio.contextStatsByScene[sid] || state.aiChat.contextStats || null;
    const savedPct = stats ? (stats.baseline_50k_novel_saved_pct ?? stats.saved_pct ?? 95) : 95;
    const graphTok = stats?.estimated_graph_tokens;
    const factsCnt = (ch.must_include_facts || []).length;
    const lockCnt = (ch.do_not_leak || []).length;
    const fsCnt = (ch.foreshadow_plant || []).length + (ch.foreshadow_payoff || []).length;
    const hasHook = Boolean(ch.ending_hook);
    const prevEnding = getPreviousChapterEnding(sid);

    strip.innerHTML = `
      <span class="prose-c-chip ok">⚡ 已传紧凑图谱${graphTok ? ` (~${graphTok} tok)` : ''} · 省 ${savedPct}% Token</span>
      <span class="prose-c-chip ok">✓ 必写事实 ${factsCnt} 条</span>
      <span class="prose-c-chip ${lockCnt > 0 ? 'lock' : 'ok'}">🚫 ${lockCnt > 0 ? `已注入 ${lockCnt} 条严禁剧透锁` : '无跨场剧透风险'}</span>
      ${fsCnt > 0 ? `<span class="prose-c-chip hook">🎯 伏笔联动 ${fsCnt} 条</span>` : ''}
      ${hasHook ? `<span class="prose-c-chip hook">🪝 已绑定章末钩子</span>` : ''}
      ${prevEnding ? `<span class="prose-c-chip ok">🔗 已自动衔接上章结尾</span>` : ''}
    `;
  }

  function setProseViewMode(mode) {
    state.proseStudio.viewMode = mode === 'edit' ? 'edit' : 'preview';
    const prevEl = document.getElementById('prose-output-preview');
    const editEl = document.getElementById('prose-output-editor');
    const bPrev = document.getElementById('btn-prose-view-preview');
    const bEdit = document.getElementById('btn-prose-view-edit');
    if (prevEl) prevEl.style.display = state.proseStudio.viewMode === 'preview' ? 'block' : 'none';
    if (editEl) editEl.style.display = state.proseStudio.viewMode === 'edit' ? 'block' : 'none';
    if (bPrev) bPrev.classList.toggle('btn-promote', state.proseStudio.viewMode === 'preview');
    if (bEdit) bEdit.classList.toggle('btn-promote', state.proseStudio.viewMode === 'edit');
    renderProseOutput();
  }

  function renderProseOutput() {
    const ch = getActiveProseChapter();
    const labelEl = document.getElementById('prose-active-ch-label');
    const prevEl = document.getElementById('prose-output-preview');
    const editEl = document.getElementById('prose-output-editor');
    const statsEl = document.getElementById('prose-word-stats');

    const chapters = state.proseStudio.plan?.chapters || [];
    const doneCnt = chapters.filter(c => (state.proseStudio.draftsByScene[c.scene_id] || '').trim().length > 0).length;

    if (!ch) {
      if (labelEl) labelEl.textContent = '尚未选择章节';
      if (statsEl) statsEl.textContent = '本章 0 字 · 已生成 0 / 0 章';
      return;
    }

    const sid = ch.scene_id;
    const text = state.proseStudio.draftsByScene[sid] || '';
    const charLen = text.replace(/\s+/g, '').length;
    if (labelEl) {
      labelEl.textContent = `第 ${ch.chapter_index || ''} 章 · ${ch.title || sid}`;
    }
    if (statsEl) {
      statsEl.textContent = `本章 ${charLen} 字 · 已生成 ${doneCnt} / ${chapters.length} 章`;
    }
    if (editEl && document.activeElement !== editEl) {
      editEl.value = text;
    }
    if (prevEl) {
      if (text.trim()) {
        prevEl.innerHTML = simpleMarkdownToHtml(text);
      } else {
        const beatMd = ch.beat_outline_markdown || '';
        prevEl.innerHTML = `
          <div class="empty-state-box" style="margin:12px auto 16px;max-width:500px">
            <div style="font-size:24px">✍️</div>
            <div style="font-weight:700;color:var(--text-primary)">第 ${ch.chapter_index || ''} 章「${escHtml(ch.title || sid)}」待生成正文</div>
            <div style="font-size:12px">点击上方 <strong>✦ AI 生成本章正文</strong>、<strong>⚡ 顺序生成全章</strong>、<strong>🧩 离线生成正文初稿</strong>（免 Key），或 <strong>📋 复制强约束 Prompt</strong> 给任意大模型！</div>
          </div>
          ${beatMd ? `<div style="border-top:1px dashed var(--border-subtle);padding-top:12px">${simpleMarkdownToHtml(beatMd)}</div>` : ''}
        `;
      }
    }
  }

  function setProseGeneratingUI(busy, statusText = '') {
    state.proseStudio.generating = busy;
    const statusEl = document.getElementById('prose-gen-status');
    if (statusEl) statusEl.textContent = statusText;
    ['btn-prose-gen-ai', 'btn-prose-gen-all', 'btn-prose-gen-offline', 'btn-prose-copy-prompt'].forEach(id => {
      const b = document.getElementById(id);
      if (b) b.disabled = busy;
    });
  }

  async function generateChapterProse(mode = 'offline', targetSceneId = null) {
    if (!state.proseStudio.plan) await compileChapterPlan();
    const ch = targetSceneId
      ? (state.proseStudio.plan?.chapters || []).find(c => c.scene_id === targetSceneId)
      : getActiveProseChapter();
    if (!ch) {
      showToast('没有可生成的章节，请先编译章纲', 'warn');
      return false;
    }

    const sid = ch.scene_id;
    state.proseStudio.activeSceneId = sid;

    if (mode === 'ai' && !LLM.isConfigured()) {
      showToast('未配置 API Key：已为你展示「🧩 离线生成正文初稿」或可点「📋 复制强约束 Prompt」给外部 AI！也可先在右侧 AI 助手点「⚙ API」配置。', 'warn', 4200);
      return await generateChapterProse('offline', sid);
    }

    setProseGeneratingUI(true, mode === 'ai' ? `✦ AI 正在撰写第 ${ch.chapter_index} 章...` : `⏳ 正在生成第 ${ch.chapter_index} 章...`);
    try {
      const data = await fetchChapterPromptBundle(sid, true);
      const bundle = data.prompt_bundle || {};

      if (mode === 'copy') {
        const promptText = bundle.combined_prompt || `【SYSTEM】\n${bundle.system_prompt || ''}\n\n【USER】\n${bundle.user_prompt || ''}`;
        await navigator.clipboard?.writeText(promptText).catch(() => {});
        showToast(`已复制第 ${ch.chapter_index} 章强约束写作 Prompt（含紧凑图谱 + 严禁剧透锁）！`, 'success', 3800);
        return true;
      }

      if (mode === 'offline') {
        const draft = bundle.offline_draft_markdown || ch.beat_outline_markdown || '';
        state.proseStudio.draftsByScene[sid] = draft;
        renderProseChapterList();
        renderProseConstraintsStrip();
        renderProseOutput();
        showToast(`🧩 已离线生成第 ${ch.chapter_index} 章结构化正文初稿（含反剧透检查表）`, 'success', 2600);
        return true;
      }

      // mode === 'ai'
      const msgs = [
        { role: 'system', content: bundle.system_prompt || '' },
        { role: 'user', content: bundle.user_prompt || '' },
      ];
      const reply = await LLM.callChatCompletion(msgs);
      state.proseStudio.draftsByScene[sid] = String(reply || '').trim();
      renderProseChapterList();
      renderProseConstraintsStrip();
      renderProseOutput();
      showToast(`✦ AI 已完成第 ${ch.chapter_index} 章正文生成！`, 'success', 2800);
      return true;
    } catch (err) {
      showToast(`生成正文失败: ${err.message}`, 'error', 4000);
      return false;
    } finally {
      setProseGeneratingUI(false, '');
    }
  }

  async function generateAllChaptersSequentially() {
    if (!state.proseStudio.plan) await compileChapterPlan();
    const chapters = state.proseStudio.plan?.chapters || [];
    if (!chapters.length) {
      showToast('当前没有可顺序生成的章节', 'warn');
      return;
    }
    const useAi = LLM.isConfigured();
    const mode = useAi ? 'ai' : 'offline';
    if (!useAi) {
      showToast('未配置 API Key，已自动使用「🧩 离线结构化初稿」顺序生成全章并衔接上下文！', 'info', 3400);
    }

    setProseGeneratingUI(true, `⚡ 准备顺序生成 1 / ${chapters.length} 章...`);
    let okCount = 0;
    try {
      for (let i = 0; i < chapters.length; i++) {
        const ch = chapters[i];
        const sid = ch.scene_id;
        state.proseStudio.activeSceneId = sid;
        setProseGeneratingUI(true, `⚡ 正在生成第 ${i + 1} / ${chapters.length} 章：${ch.title || sid}...`);
        const data = await fetchChapterPromptBundle(sid, true);
        const bundle = data.prompt_bundle || {};
        if (mode === 'ai') {
          const reply = await LLM.callChatCompletion([
            { role: 'system', content: bundle.system_prompt || '' },
            { role: 'user', content: bundle.user_prompt || '' },
          ]);
          state.proseStudio.draftsByScene[sid] = String(reply || '').trim();
        } else {
          state.proseStudio.draftsByScene[sid] = bundle.offline_draft_markdown || ch.beat_outline_markdown || '';
        }
        okCount += 1;
        renderProseChapterList();
        renderProseConstraintsStrip();
        renderProseOutput();
      }
      showToast(`⚡ 已按时间线顺序完成全部 ${okCount} 章生成！可点击右下角导入左侧写作台或导出 Markdown。`, 'success', 4200);
    } catch (err) {
      showToast(`顺序生成中断（已完成 ${okCount}/${chapters.length} 章）: ${err.message}`, 'error', 4200);
    } finally {
      setProseGeneratingUI(false, '');
    }
  }

  function exportChapterPlanMarkdown() {
    const plan = state.proseStudio.plan;
    if (!plan) return showToast('请先编排章纲', 'warn');
    const md = plan.full_outline_markdown || (plan.chapters || []).map(c => c.beat_outline_markdown || '').join('\n\n---\n\n');
    const slug = (state.ledger.meta?.title || 'story').replace(/[\\/:*?"<>|\s]+/g, '_');
    openExportModal('智能章节大纲 (.md)', `${slug}_chapter_plan.md`, md);
  }

  function exportProseAndPlanMarkdown() {
    const plan = state.proseStudio.plan;
    if (!plan || !(plan.chapters || []).length) return showToast('请先编排章纲或生成正文', 'warn');
    const title = state.ledger.meta?.title || '未命名作品';
    const chapters = plan.chapters || [];
    const sections = [
      `# ${title} — 章纲与剧情正文`,
      '',
      `> 由 Story Logic Studio「流程图 → 章纲 → 剧情正文」强约束工作台生成（共 ${chapters.length} 章）。`,
      '',
      '## 一、流程图编译智能章纲',
      '',
      plan.full_outline_markdown || chapters.map(c => c.beat_outline_markdown || '').join('\n\n'),
      '',
      '---',
      '',
      '## 二、剧情正文稿',
      '',
    ];
    let hasAnyDraft = false;
    for (const ch of chapters) {
      const draft = (state.proseStudio.draftsByScene[ch.scene_id] || '').trim();
      if (draft) {
        hasAnyDraft = true;
        sections.push(draft, '', '---', '');
      } else {
        sections.push(`### 第 ${ch.chapter_index} 章 · ${ch.title || ch.scene_id}`, '', '> （本章尚未生成正文，请回到工作台点击生成）', '');
      }
    }
    if (!hasAnyDraft) {
      showToast('提示：当前仅包含章纲，生成正文后此处会自动附带完整正文稿', 'info', 3000);
    }
    const slug = title.replace(/[\\/:*?"<>|\s]+/g, '_');
    openExportModal('章纲 + 剧情正文 (.md)', `${slug}_outline_and_prose.md`, sections.join('\n'));
  }

  function importProseToWriter() {
    const chapters = state.proseStudio.plan?.chapters || [];
    const drafted = chapters
      .map(ch => ({ ch, text: (state.proseStudio.draftsByScene[ch.scene_id] || '').trim() }))
      .filter(x => x.text.length > 0);
    if (!drafted.length) {
      showToast('请先生成至少一章正文（点击「🧩 离线生成正文初稿」或「✦ AI 生成本章正文」）后再导入写作台', 'warn', 3400);
      return;
    }

    let added = 0;
    for (const { ch, text } of drafted) {
      const nextIdx = state.writer.paragraphs.length + 1;
      const pid = `CH${String(ch.chapter_index || nextIdx).padStart(2, '0')}`;
      state.writer.paragraphs.push({
        id: pid,
        text,
        chars: text.length,
        spawnedIds: [ch.scene_id].filter(Boolean),
        edgeCount: (ch.must_include_facts || []).length,
        issuesCount: (ch.audit_warnings || []).length,
      });
      state.writer.totalChars += text.length;
      added += 1;
    }

    renderWriterParagraphList();
    refreshCompactContext();
    closeProseStudioModal();
    switchLeftTab('writer');
    showToast(`📥 已将 ${added} 章生成正文导入左侧「✍️ 边写边画」写作台，点击段落即可在画布聚光定位！`, 'success', 4000);
  }

  // =========================================================================
  // Markdown Preview & Export Modal
  // =========================================================================
  function simpleMarkdownToHtml(md) {
    // Strip hidden HTML comment checklists (e.g. <!-- 严禁剧透检查表 ... -->) so Reading View stays 100% clean prose
    const normalizedMd = String(md || '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<!--[\s\S]*$/g, '')
      .replace(/\n{3,}/g, '\n\n');
    const lines = normalizedMd.split('\n');
    let html = '';
    let inList = false;
    let inTable = false;

    const inline = (txt) => escHtml(txt)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');

    const closeOpen = () => {
      if (inList) { html += '</ul>'; inList = false; }
      if (inTable) { html += '</tbody></table>'; inTable = false; }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*\|/.test(line)) {
        if (inList) { html += '</ul>'; inList = false; }
        const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue;
        if (!inTable) {
          inTable = true;
          html += `<table><thead><tr>${cells.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>`;
        } else {
          html += `<tr>${cells.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`;
        }
        continue;
      } else if (inTable) {
        html += '</tbody></table>';
        inTable = false;
      }

      if (/^###\s+/.test(line)) { closeOpen(); html += `<h3>${inline(line.replace(/^###\s+/, ''))}</h3>`; }
      else if (/^##\s+/.test(line)) { closeOpen(); html += `<h2>${inline(line.replace(/^##\s+/, ''))}</h2>`; }
      else if (/^#\s+/.test(line)) { closeOpen(); html += `<h1>${inline(line.replace(/^#\s+/, ''))}</h1>`; }
      else if (/^>\s?/.test(line)) { closeOpen(); html += `<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`; }
      else if (/^\s*[-*]\s+/.test(line)) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${inline(line.replace(/^\s*[-*]\s+/, ''))}</li>`;
      } else if (/^\s*---\s*$/.test(line)) {
        closeOpen();
        html += '<hr style="border:none;border-top:1px solid var(--border-subtle);margin:12px 0" />';
      } else if (line.trim() === '') {
        closeOpen();
      } else {
        closeOpen();
        html += `<p style="margin:6px 0">${inline(line)}</p>`;
      }
    }
    closeOpen();
    return html;
  }

  function openExportModal(title, filename, markdown) {
    state.exportModal = { filename, markdown };
    document.getElementById('export-modal-title').textContent = title;
    document.getElementById('export-md-preview').innerHTML = simpleMarkdownToHtml(markdown);
    document.getElementById('export-md-raw').textContent = markdown;
    document.getElementById('export-md-preview').style.display = 'block';
    document.getElementById('export-md-raw').style.display = 'none';
    document.getElementById('btn-md-view-preview').classList.add('btn-promote');
    document.getElementById('btn-md-view-raw').classList.remove('btn-promote');
    document.getElementById('export-modal').classList.add('open');
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function triggerAutoLayout() {
    pushHistory();
    canvas.computeAutoLayout(true);
    refreshAllViews(true);
    showToast('已按场景时间线与逻辑层级自动排布', 'success', 2000);
  }

  // =========================================================================
  // Event Binding & Boot
  // =========================================================================
  function bindUIEvents() {
    // Topbar meta
    document.getElementById('project-title').addEventListener('change', (e) => {
      pushHistory();
      state.ledger.meta = state.ledger.meta || {};
      state.ledger.meta.title = e.target.value;
      e.target.title = `${e.target.value || '未命名故事'}（点击编辑项目名称）`;
      renderInspector();
    });
    document.getElementById('project-format').addEventListener('change', (e) => {
      pushHistory();
      state.ledger.meta = state.ledger.meta || {};
      state.ledger.meta.format = e.target.value;
      renderInspector();
    });

    // Example switcher
    document.getElementById('example-switcher').addEventListener('change', (e) => {
      if (e.target.value) loadExample(e.target.value);
    });

    // Undo / Redo / Auto-Layout
    document.getElementById('btn-undo').addEventListener('click', undo);
    document.getElementById('btn-redo').addEventListener('click', redo);
    document.getElementById('btn-autolayout').addEventListener('click', triggerAutoLayout);

    // Import file handler
    const fileInp = document.getElementById('file-import-input');
    fileInp.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          pushHistory();
          exitSpotlight(true);
          state.ledger = parsed;
          state.auditRaw = null;
          state.auditNorm = null;
          state.selectedNodeId = null;
          state.selectedEdgeId = null;
          resetProseStudioState();
          syncTopbarMeta();
          renderAuditEmptyState();
          refreshAllViews(true);
          showToast(`已导入账本：${file.name}`, 'success');
        } catch (err) {
          showToast(`JSON 解析失败: ${err.message}`, 'error');
        }
      };
      reader.readAsText(file);
      fileInp.value = '';
    });

    // Grouped File / Export Dropdown
    const expDrop = document.getElementById('export-dropdown');
    document.getElementById('btn-export-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      expDrop.classList.toggle('open');
    });
    document.addEventListener('click', () => expDrop.classList.remove('open'));
    expDrop.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', () => {
        expDrop.classList.remove('open');
        const fileAct = item.dataset.fileAction;
        if (fileAct === 'import') { fileInp.click(); return; }
        if (fileAct === 'blank') { startBlankStory(); return; }
        if (fileAct === 'prose_studio') { openProseStudioModal(true); return; }
        const kind = item.dataset.export;
        if (kind === 'json') {
          const slug = (state.ledger.meta?.title || 'story_ledger').replace(/[\\/:*?"<>|\s]+/g, '_');
          downloadBlob(JSON.stringify(state.ledger, null, 2), `${slug}.json`, 'application/json;charset=utf-8');
          showToast('已导出 story_ledger.json', 'success');
        } else if (kind === 'manuscript') {
          exportManuscriptMarkdown();
        } else if (kind) {
          exportMarkdown(kind);
        }
      });
    });

    // Theme Toggle button (Light / Dark Studio Theme)
    document.getElementById('btn-toggle-theme').addEventListener('click', () => {
      const next = getActiveTheme() === 'light' ? 'dark' : 'light';
      applyTheme(next, true);
      showToast(next === 'light' ? '☀️ 已切换至极简明色主题' : '🌙 已切换至深邃暗色主题', 'info', 1800);
    });

    // Legend & Welcome Launcher buttons
    document.getElementById('btn-open-legend').addEventListener('click', openLegendModal);
    document.getElementById('btn-close-legend').addEventListener('click', closeLegendModal);
    document.getElementById('btn-legend-ok').addEventListener('click', closeLegendModal);
    document.getElementById('btn-legend-start-tour').addEventListener('click', () => startGuidedTour(false));
    document.getElementById('legend-modal').addEventListener('click', (e) => {
      if (e.target.id === 'legend-modal') closeLegendModal();
    });

    document.getElementById('btn-open-welcome').addEventListener('click', openWelcomeModal);
    document.getElementById('btn-close-welcome').addEventListener('click', closeWelcomeModal);
    document.getElementById('welcome-modal').addEventListener('click', (e) => {
      if (e.target.id === 'welcome-modal') closeWelcomeModal();
    });
    document.getElementById('chk-skip-welcome').addEventListener('change', (e) => {
      try { localStorage.setItem(SKIP_WELCOME_KEY, e.target.checked ? '1' : '0'); } catch (_) {}
    });
    document.getElementById('btn-welcome-tour').addEventListener('click', () => startGuidedTour(true));
    document.getElementById('btn-welcome-writer').addEventListener('click', () => {
      closeWelcomeModal();
      switchLeftTab('writer');
      switchRightTab('ai');
      showToast('已开启 3 栏实时写作工坊！点左侧「▶ 试玩」看图实时生长，或直接写段落。', 'success', 3800);
    });
    document.getElementById('btn-welcome-blueprints').addEventListener('click', () => {
      closeWelcomeModal();
      openBlueprintModal('library');
    });
    document.getElementById('btn-welcome-blank').addEventListener('click', () => {
      closeWelcomeModal();
      startBlankStory();
    });
    document.getElementById('btn-welcome-extract').addEventListener('click', () => {
      closeWelcomeModal();
      openDockedAi('extract');
    });
    document.querySelectorAll('[data-welcome-example]').forEach(btn => {
      btn.addEventListener('click', async () => {
        closeWelcomeModal();
        await loadExample(btn.dataset.welcomeExample);
      });
    });

    // 6-Step Spotlight Tour controls
    document.getElementById('btn-tour-skip').addEventListener('click', () => endGuidedTour(false));
    document.getElementById('btn-tour-prev').addEventListener('click', () => renderTourStep(state.tour.step - 1));
    document.getElementById('btn-tour-next').addEventListener('click', () => {
      if (state.tour.step >= TOUR_STEPS.length - 1) {
        endGuidedTour(true);
      } else {
        renderTourStep(state.tour.step + 1);
      }
    });
    window.addEventListener('resize', () => {
      if (state.tour.active) renderTourStep(state.tour.step);
    });

    // 3-Step Workflow Bar clicks
    document.querySelectorAll('.wf-step').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = Number(btn.dataset.wfStep);
        if (s === 1) openWelcomeModal();
        else if (s === 2) {
          setWorkflowStep(2);
          const dock = document.getElementById('left-dock');
          if (dock && dock.classList.contains('collapsed')) {
            dock.classList.remove('collapsed');
            document.getElementById('btn-toggle-left').textContent = '◀';
            fitCanvasAfterLayoutShift();
          }
          showToast('点击左侧节点库卡片添加，或拖拽节点左右圆点连线！', 'info', 2800);
        } else if (s === 3) {
          runAudit(true);
        }
      });
    });
    document.getElementById('btn-dismiss-wf-bar').addEventListener('click', () => {
      document.getElementById('workflow-guide-bar').style.display = 'none';
    });

    // Exit Focus Spotlight button
    document.getElementById('btn-exit-spotlight').addEventListener('click', () => exitSpotlight(false));

    // Run Audit CTA
    document.getElementById('btn-run-audit').addEventListener('click', () => runAudit(true));
    const emptyCta = document.getElementById('btn-audit-empty-cta');
    if (emptyCta) emptyCta.addEventListener('click', () => runAudit(true));

    // Left Panel dual tabs, topbar quick writer toggle, collapse & search
    document.querySelectorAll('[data-left-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchLeftTab(btn.dataset.leftTab));
    });
    document.getElementById('btn-open-writer').addEventListener('click', () => {
      const dock = document.getElementById('left-dock');
      if (state.activeLeftTab === 'writer' && !dock.classList.contains('collapsed')) {
        switchLeftTab('nodes');
      } else {
        switchLeftTab('writer');
      }
    });
    document.getElementById('btn-toggle-left').addEventListener('click', () => {
      const dock = document.getElementById('left-dock');
      const ws = document.getElementById('studio-workspace');
      const collapsed = dock.classList.toggle('collapsed');
      ws.classList.toggle('left-collapsed', collapsed);
      document.getElementById('btn-toggle-left').textContent = collapsed ? '▶' : '◀';
      fitCanvasAfterLayoutShift();
    });
    document.getElementById('dock-search').addEventListener('input', (e) => renderNodeLibrary(e.target.value));

    // Live Write-to-Graph Studio Events
    const wMode = document.getElementById('writer-engine-mode');
    if (wMode) wMode.addEventListener('change', () => { wMode.dataset.userTouched = '1'; });
    document.getElementById('btn-writer-demo').addEventListener('click', runInteractiveWriterDemo);
    document.getElementById('btn-writer-open-prose').addEventListener('click', () => openProseStudioModal(true));
    document.getElementById('btn-writer-submit').addEventListener('click', () => submitWriterParagraph());
    document.getElementById('btn-export-manuscript').addEventListener('click', exportManuscriptMarkdown);
    const wTa = document.getElementById('writer-textarea');
    if (wTa) {
      wTa.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          submitWriterParagraph();
        }
      });
      wTa.addEventListener('input', () => {
        const autoSync = document.getElementById('writer-autosync-chk')?.checked;
        if (!autoSync || state.writer.demoRunning) return;
        const val = wTa.value;
        // Trigger incremental extraction when user finishes a paragraph with blank line (\n\n)
        if (val.endsWith('\n\n') && val.trim().length >= 12) {
          const completed = val.trim();
          wTa.value = '';
          submitWriterParagraph(completed);
        }
      });
    }

    // Right Panel collapse & 3 persistent tabs
    document.getElementById('btn-toggle-right').addEventListener('click', () => {
      const ws = document.getElementById('studio-workspace');
      const collapsed = ws.classList.toggle('right-collapsed');
      document.getElementById('btn-toggle-right').textContent = collapsed ? '◀' : '▶';
      fitCanvasAfterLayoutShift();
    });
    document.querySelectorAll('#right-panel .panel-tab').forEach(tab => {
      tab.addEventListener('click', () => switchRightTab(tab.dataset.tab));
    });

    // Bottom Canvas Toolbar
    document.getElementById('btn-zoom-in').addEventListener('click', () => canvas.setZoom(canvas.zoom * 1.18));
    document.getElementById('btn-zoom-out').addEventListener('click', () => canvas.setZoom(canvas.zoom / 1.18));
    document.getElementById('zoom-readout').addEventListener('click', () => canvas.setZoom(1.0));
    document.getElementById('btn-fit-view').addEventListener('click', () => canvas.fitToView(true));
    document.getElementById('btn-toggle-scene-links').addEventListener('click', () => {
      state.showSceneLinks = !state.showSceneLinks;
      syncBridgeToggleButtons();
      canvas.setOverlay(buildCanvasOverlayFromAudit());
    });
    document.getElementById('btn-toggle-bridges').addEventListener('click', () => {
      if (!state.auditNorm) {
        state.showBridges = true;
        state.accordionOpen.bridges = true;
        runAudit(true);
        return;
      }
      state.showBridges = !state.showBridges;
      syncBridgeToggleButtons();
      canvas.setOverlay(buildCanvasOverlayFromAudit());
      renderAuditRadar();
    });

    // Fuzzy Search Palette Keyboard & Click-outside
    const spInput = document.getElementById('search-palette-input');
    spInput.addEventListener('input', (e) => renderSearchPaletteItems(e.target.value));
    spInput.addEventListener('keydown', (e) => {
      if (!state.searchPalette.open) return;
      const items = state.searchPalette.items;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.searchPalette.activeIdx = (state.searchPalette.activeIdx + 1) % Math.max(1, items.length);
        updateSearchPaletteActive();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.searchPalette.activeIdx = (state.searchPalette.activeIdx - 1 + Math.max(1, items.length)) % Math.max(1, items.length);
        updateSearchPaletteActive();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeSearchPaletteItem(state.searchPalette.activeIdx);
      } else if (e.key === 'Escape') {
        closeSearchPalette();
      }
    });
    document.addEventListener('mousedown', (e) => {
      if (state.searchPalette.open && !e.target.closest('#search-palette')) {
        closeSearchPalette();
      }
      if (!e.target.closest('#edge-kind-picker')) {
        closeEdgeKindPicker();
      }
    });

    // Docked Right AI Assistant Topbar Toggle & Controls
    document.getElementById('btn-open-copilot').addEventListener('click', () => openDockedAi('chat'));
    document.getElementById('ai-focus-only-chk').addEventListener('change', (e) => {
      state.aiChat.focusOnly = e.target.checked;
      refreshCompactContext();
    });
    document.getElementById('btn-toggle-ai-settings').addEventListener('click', () => {
      const box = document.getElementById('ai-inline-settings');
      const batch = document.getElementById('ai-batch-extract-box');
      if (batch) batch.style.display = 'none';
      if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
      hydrateLlmSettingsForm();
    });
    document.getElementById('btn-close-inline-settings').addEventListener('click', () => {
      document.getElementById('ai-inline-settings').style.display = 'none';
    });
    document.getElementById('btn-toggle-batch-extract').addEventListener('click', () => {
      const batch = document.getElementById('ai-batch-extract-box');
      const settings = document.getElementById('ai-inline-settings');
      if (settings) settings.style.display = 'none';
      if (batch) batch.style.display = batch.style.display === 'none' ? 'block' : 'none';
    });
    document.getElementById('btn-close-batch-extract').addEventListener('click', () => {
      document.getElementById('ai-batch-extract-box').style.display = 'none';
    });

    // Smart Action Chips inside Docked AI Assistant
    document.querySelectorAll('[data-ai-action]').forEach(chip => {
      chip.addEventListener('click', () => {
        const act = chip.dataset.aiAction;
        if (act === 'open_batch') {
          const batch = document.getElementById('ai-batch-extract-box');
          if (batch) batch.style.display = batch.style.display === 'none' ? 'block' : 'none';
          return;
        }
        if (act === 'open_prose') {
          openProseStudioModal(true);
          return;
        }
        const prompts = {
          next_beat: '请根据现有图谱节点，用门 A 正向推论帮我构思下一段最有张力的剧情发展，并附待审态候选节点 JSON。',
          fix_top_issue: '请帮我定位并修复当前最高优先级的逻辑穿帮或硬冲突，给出不吃书的方案。',
          payoff_foreshadow: '请检查当前还没回收的伏笔与跨场共享锚点，推荐一个绝佳的伏笔回收反转方案。',
          detective_critique: '请以 Mode 4 硬核侦探视角挑刺当前故事：有没有信息差漏洞、伪关键线索或解释不唯一的地方？',
        };
        sendAiChatMessage(prompts[act] || '请分析当前故事图谱。', act);
      });
    });

    // Persistent Chat Send / Copy Compact Prompt / Paste Patch JSON
    document.getElementById('btn-ai-send').addEventListener('click', () => sendAiChatMessage());
    document.getElementById('ai-chat-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendAiChatMessage();
      }
    });
    document.getElementById('btn-ai-copy-prompt').addEventListener('click', async () => {
      const ctx = await refreshCompactContext();
      const userQ = document.getElementById('ai-chat-input').value.trim() || '请根据以上紧凑图谱帮我构思下一段剧情或修复穿帮，并在末尾输出 JSON 节点补丁。';
      const msgs = LLM.buildSideChatMessages(ctx?.prompt_context || state.aiChat.compactContext, [], userQ);
      const combined = `【SYSTEM（仅含紧凑图谱节点，免传长篇上文）】\n${msgs[0].content}\n\n【USER】\n${msgs[msgs.length - 1].content}`;
      await navigator.clipboard?.writeText(combined).catch(() => {});
      showToast('已复制「紧凑图谱 + 问题」省 Token 提示词！贴给任意外部 AI 后把返回 JSON 贴入即可', 'success', 4200);
    });
    document.getElementById('btn-ai-open-paste').addEventListener('click', () => {
      const box = document.getElementById('ai-paste-patch-box');
      if (box) {
        box.style.display = box.style.display === 'none' ? 'block' : 'none';
        if (box.style.display === 'block') document.getElementById('ai-paste-patch-input')?.focus();
      }
    });
    document.getElementById('btn-close-paste-patch').addEventListener('click', () => {
      document.getElementById('ai-paste-patch-box').style.display = 'none';
    });
    document.getElementById('btn-apply-paste-patch').addEventListener('click', async () => {
      try {
        const raw = document.getElementById('ai-paste-patch-input').value;
        const parsed = LLM.extractJsonObject(raw);
        const res = await mergePatchViaServer(parsed, 'PASTE', false);
        document.getElementById('ai-paste-patch-input').value = '';
        document.getElementById('ai-paste-patch-box').style.display = 'none';
        showToast(`已成功合并外部 AI 补丁：+${res.spawned.length} 卡片 +${res.newEdgeIds.length} 连线`, 'success', 3400);
      } catch (err) {
        showToast(`JSON 解析或合并失败: ${err.message}`, 'error');
      }
    });

    // LLM Settings Form
    document.querySelectorAll('[data-llm-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = LLM.PRESETS[btn.dataset.llmPreset];
        if (!p) return;
        document.getElementById('llm-base-url').value = p.baseUrl;
        document.getElementById('llm-model').value = p.model;
      });
    });
    document.getElementById('btn-toggle-key-vis').addEventListener('click', () => {
      const inp = document.getElementById('llm-api-key');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });
    document.getElementById('btn-save-llm-settings').addEventListener('click', () => {
      LLM.saveSettings({
        baseUrl: document.getElementById('llm-base-url').value,
        apiKey: document.getElementById('llm-api-key').value,
        model: document.getElementById('llm-model').value,
        useProxy: document.getElementById('llm-use-proxy').checked,
      });
      syncAiIndicator();
      showToast('API 配置已保存至浏览器 localStorage（服务端不落盘）', 'success');
    });
    document.getElementById('btn-clear-llm-settings').addEventListener('click', () => {
      LLM.clearSettings();
      hydrateLlmSettingsForm();
      syncAiIndicator();
      showToast('已清除本机保存的 API Key', 'info');
    });

    // Batch Full-Text Extract (Mode A preserved inside Docked AI Tab!)
    document.getElementById('btn-copy-extract-prompt').addEventListener('click', async () => {
      const src = document.getElementById('extract-source-text').value.trim();
      if (!src) return showToast('请先粘贴需要反抓的原文片段', 'warn');
      const fmt = document.getElementById('extract-format-hint').value;
      const msgs = LLM.buildExtractMessages(src, fmt === 'auto' ? state.ledger.meta?.format : fmt, [...getAllExistingIds()]);
      const combined = `【SYSTEM】\n${msgs[0].content}\n\n【USER】\n${msgs[1].content}`;
      await navigator.clipboard?.writeText(combined).catch(() => {});
      document.getElementById('ai-paste-patch-box').style.display = 'block';
      showToast('已复制整篇反抓提示词！贴给任意外部 AI 后把返回 JSON 贴入下方导入', 'success', 4200);
    });
    document.getElementById('btn-run-extract').addEventListener('click', async () => {
      const src = document.getElementById('extract-source-text').value.trim();
      if (!src) return showToast('请先粘贴小说/剧本原文片段', 'warn');
      const statusBox = document.getElementById('extract-status-box');
      if (!LLM.isConfigured()) {
        statusBox.innerHTML = '<span class="text-warn-msg">⚠ 当前未配置 API Key。点「⚙ API」填写，或点「📋 复制提示词」后用下方「📥 贴 JSON」离线导入！</span>';
        showToast('未配置 API Key，可点「📋 复制提示词」离线使用', 'warn', 3400);
        return;
      }
      statusBox.textContent = '⏳ 正在调用 LLM 进行整篇反幻觉结构化反抓...';
      try {
        const fmt = document.getElementById('extract-format-hint').value;
        const msgs = LLM.buildExtractMessages(src, fmt === 'auto' ? state.ledger.meta?.format : fmt, [...getAllExistingIds()]);
        const content = await LLM.callChatCompletion(msgs);
        const parsed = LLM.extractJsonObject(content);
        const replace = document.getElementById('extract-merge-mode').value === 'replace';
        statusBox.textContent = '';
        mergeExtractedPayload(parsed, replace);
      } catch (err) {
        statusBox.innerHTML = `<span class="text-err-msg">✕ ${escHtml(err.message)}</span>`;
      }
    });

    // Blueprint Library Modal Events
    document.getElementById('btn-open-blueprints').addEventListener('click', () => openBlueprintModal('library'));
    document.getElementById('btn-close-blueprint-modal').addEventListener('click', closeBlueprintModal);
    document.getElementById('blueprint-modal').addEventListener('click', (e) => {
      if (e.target.id === 'blueprint-modal') closeBlueprintModal();
    });
    document.querySelectorAll('[data-bp-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchBlueprintTab(btn.dataset.bpTab));
    });
    document.getElementById('btn-bp-refresh').addEventListener('click', () => loadBlueprintsList());

    document.getElementById('btn-bp-extract-offline').addEventListener('click', async () => {
      const article = document.getElementById('bp-ext-article').value.trim();
      const name = document.getElementById('bp-ext-name').value.trim() || '文章拆解骨架模版';
      if (!article) return showToast('请先粘贴好文章或章节原文', 'warn');
      const status = document.getElementById('bp-ext-status');
      status.textContent = '⏳ 正在离线拆解结构并脱敏实体槽位...';
      try {
        const res = await fetch('/api/blueprints/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            article_text: article,
            name,
            format: document.getElementById('bp-ext-format').value,
            source_work: document.getElementById('bp-ext-source').value.trim(),
            tags: document.getElementById('bp-ext-tags').value.trim(),
            save: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        status.textContent = `✓ 已保存模版「${data.blueprint.name}」(${data.saved_id})！`;
        showToast(`已成功脱敏拆解并保存模版：${data.blueprint.name}`, 'success', 3600);
        switchBlueprintTab('library');
        await loadBlueprintsList(data.saved_id);
      } catch (err) {
        status.innerHTML = `<span class="text-err-msg">✕ ${escHtml(err.message)}</span>`;
      }
    });

    document.getElementById('btn-bp-extract-llm').addEventListener('click', async () => {
      const article = document.getElementById('bp-ext-article').value.trim();
      const name = document.getElementById('bp-ext-name').value.trim() || 'AI 拆解架构模版';
      if (!article) return showToast('请先粘贴好文章或章节原文', 'warn');
      const status = document.getElementById('bp-ext-status');
      if (!LLM.isConfigured()) {
        status.innerHTML = '<span class="text-warn-msg">⚠ 当前未配置 API Key。请点「⚡ 离线即时拆解并存模版（免 Key）」，或点「📋 复制拆书提示词」给外部 AI 再贴回 JSON！</span>';
        showToast('未配置 API Key：可直接点「⚡ 离线即时拆解」免 Key 体验！', 'warn', 3600);
        return;
      }
      status.textContent = '⏳ 正在调用 LLM 进行深度架构脱敏拆解...';
      try {
        const tags = document.getElementById('bp-ext-tags').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        const msgs = LLM.buildDeconstructBlueprintMessages(
          article,
          name,
          document.getElementById('bp-ext-format').value,
          '',
          document.getElementById('bp-ext-source').value.trim(),
          tags
        );
        const content = await LLM.callChatCompletion(msgs);
        const parsedBp = LLM.extractJsonObject(content);
        parsedBp.name = parsedBp.name || name;
        const saveRes = await fetch('/api/blueprints/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ blueprint: parsedBp }),
        });
        const saved = await saveRes.json();
        if (!saveRes.ok) throw new Error(saved.error || `HTTP ${saveRes.status}`);
        status.textContent = `✓ AI 拆解完成并已保存至模版库 (${saved.saved_id})！`;
        showToast(`AI 架构拆解并保存成功：${saved.blueprint.name}`, 'success', 3600);
        switchBlueprintTab('library');
        await loadBlueprintsList(saved.saved_id);
      } catch (err) {
        status.innerHTML = `<span class="text-err-msg">✕ ${escHtml(err.message)}</span>`;
      }
    });

    document.getElementById('btn-bp-copy-prompt').addEventListener('click', async () => {
      const article = document.getElementById('bp-ext-article').value.trim();
      if (!article) return showToast('请先粘贴好文章原文', 'warn');
      const tags = document.getElementById('bp-ext-tags').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
      const msgs = LLM.buildDeconstructBlueprintMessages(
        article,
        document.getElementById('bp-ext-name').value.trim(),
        document.getElementById('bp-ext-format').value,
        '',
        document.getElementById('bp-ext-source').value.trim(),
        tags
      );
      const combined = `【SYSTEM】\n${msgs[0].content}\n\n【USER】\n${msgs[1].content}`;
      await navigator.clipboard?.writeText(combined).catch(() => {});
      showToast('已复制 AI 架构拆书提示词！把外部 AI 返回的 JSON 贴入下方即可保存为模版', 'success', 4200);
    });

    document.getElementById('btn-bp-save-pasted').addEventListener('click', async () => {
      try {
        const parsed = LLM.extractJsonObject(document.getElementById('bp-paste-json').value);
        const res = await fetch('/api/blueprints/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ blueprint: parsed }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        document.getElementById('bp-paste-json').value = '';
        showToast(`已保存外部 AI 模版：${data.blueprint.name}`, 'success');
        switchBlueprintTab('library');
        await loadBlueprintsList(data.saved_id);
      } catch (err) {
        showToast(`保存模版 JSON 失败: ${err.message}`, 'error');
      }
    });

    document.getElementById('btn-bp-save-current').addEventListener('click', async () => {
      const customName = document.getElementById('bp-cur-name').value.trim();
      try {
        const res = await fetch('/api/blueprints/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ledger: state.ledger,
            name: customName || `${state.ledger.meta?.title || '当前故事'}（脱敏模版）`,
            source_work: state.ledger.meta?.title || '',
            save: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        document.getElementById('bp-cur-name').value = '';
        showToast(`已将当前画布脱敏保存为模版：${data.blueprint.name}`, 'success', 3600);
        switchBlueprintTab('library');
        await loadBlueprintsList(data.saved_id);
      } catch (err) {
        showToast(`保存当前画布为模版失败: ${err.message}`, 'error');
      }
    });

    // Flowchart -> Chapter Outline -> Prose Studio Modal Events
    document.getElementById('btn-close-prose-modal').addEventListener('click', closeProseStudioModal);
    document.getElementById('prose-studio-modal').addEventListener('click', (e) => {
      if (e.target.id === 'prose-studio-modal') closeProseStudioModal();
    });
    document.getElementById('prose-style').addEventListener('change', () => {
      state.proseStudio.styleTouched = true;
      state.proseStudio.promptBundleByScene = {};
    });
    ['prose-pov', 'prose-tone', 'prose-word-target'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', () => {
        state.proseStudio.promptBundleByScene = {};
      });
    });
    document.getElementById('btn-compile-chapter-plan').addEventListener('click', compileChapterPlan);
    document.getElementById('btn-export-chapter-plan').addEventListener('click', exportChapterPlanMarkdown);
    document.getElementById('btn-prose-gen-ai').addEventListener('click', () => generateChapterProse('ai'));
    document.getElementById('btn-prose-gen-all').addEventListener('click', generateAllChaptersSequentially);
    document.getElementById('btn-prose-gen-offline').addEventListener('click', () => generateChapterProse('offline'));
    document.getElementById('btn-prose-copy-prompt').addEventListener('click', () => generateChapterProse('copy'));
    document.getElementById('btn-prose-view-preview').addEventListener('click', () => setProseViewMode('preview'));
    document.getElementById('btn-prose-view-edit').addEventListener('click', () => setProseViewMode('edit'));
    document.getElementById('prose-output-editor').addEventListener('input', (e) => {
      const ch = getActiveProseChapter();
      if (!ch) return;
      state.proseStudio.draftsByScene[ch.scene_id] = e.target.value;
      const chapters = state.proseStudio.plan?.chapters || [];
      const doneCnt = chapters.filter(c => (state.proseStudio.draftsByScene[c.scene_id] || '').trim().length > 0).length;
      const charLen = e.target.value.replace(/\s+/g, '').length;
      const statsEl = document.getElementById('prose-word-stats');
      if (statsEl) statsEl.textContent = `本章 ${charLen} 字 · 已生成 ${doneCnt} / ${chapters.length} 章`;
    });
    document.getElementById('btn-prose-import-writer').addEventListener('click', importProseToWriter);
    document.getElementById('btn-prose-export-all').addEventListener('click', exportProseAndPlanMarkdown);

    // Export Modal Events
    const closeExport = () => document.getElementById('export-modal').classList.remove('open');
    document.getElementById('btn-close-export-modal').addEventListener('click', closeExport);
    document.getElementById('export-modal').addEventListener('click', (e) => {
      if (e.target.id === 'export-modal') closeExport();
    });
    document.getElementById('btn-md-view-preview').addEventListener('click', () => {
      document.getElementById('export-md-preview').style.display = 'block';
      document.getElementById('export-md-raw').style.display = 'none';
      document.getElementById('btn-md-view-preview').classList.add('btn-promote');
      document.getElementById('btn-md-view-raw').classList.remove('btn-promote');
    });
    document.getElementById('btn-md-view-raw').addEventListener('click', () => {
      document.getElementById('export-md-preview').style.display = 'none';
      document.getElementById('export-md-raw').style.display = 'block';
      document.getElementById('btn-md-view-raw').classList.add('btn-promote');
      document.getElementById('btn-md-view-preview').classList.remove('btn-promote');
    });
    document.getElementById('btn-copy-export-md').addEventListener('click', async () => {
      await navigator.clipboard?.writeText(state.exportModal.markdown).catch(() => {});
      showToast('已复制 Markdown 到剪贴板', 'success');
    });
    document.getElementById('btn-download-export-md').addEventListener('click', () => {
      downloadBlob(state.exportModal.markdown, state.exportModal.filename, 'text/markdown;charset=utf-8');
      showToast(`已下载 ${state.exportModal.filename}`, 'success');
    });

    // Global Keyboard Shortcuts (strictly blocked while typing or when any modal is open)
    window.addEventListener('keydown', (e) => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
      const modalOpen = Boolean(document.querySelector('.modal-overlay.open'));
      if (e.key === 'Escape') {
        if (state.tour.active) { endGuidedTour(false); return; }
        closeSearchPalette();
        closeEdgeKindPicker();
        closeExport();
        closeWelcomeModal();
        closeLegendModal();
        closeBlueprintModal();
        closeProseStudioModal();
        exitSpotlight(true);
        return;
      }
      if (typing || modalOpen) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedNodeId || state.selectedEdgeId) {
          e.preventDefault();
          deleteSelected();
        }
        return;
      }
      if (e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const center = canvas.getViewportCenterWorld();
        openSearchPalette(window.innerWidth * 0.42, window.innerHeight * 0.35, center.x, center.y);
      }
    });
  }

  function updateSearchPaletteActive() {
    document.querySelectorAll('.search-palette-item').forEach((el, idx) => {
      el.classList.toggle('active', idx === state.searchPalette.activeIdx);
      if (idx === state.searchPalette.activeIdx) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function init() {
    canvas = new window.StoryCanvas({
      stage: document.getElementById('canvas-stage'),
      world: document.getElementById('canvas-world'),
      wiresLayer: document.getElementById('wires-layer'),
      nodesLayer: document.getElementById('nodes-layer'),
      minimapCanvas: document.getElementById('minimap-canvas'),
      callbacks: {
        onZoomChange: (z) => {
          document.getElementById('zoom-readout').textContent = `${Math.round(z * 100)}%`;
        },
        onStatsUpdate: (nCount, eCount) => {
          document.getElementById('canvas-stats-pill').textContent = `${nCount} 节点 · ${eCount} 连线`;
        },
        onSelectNode: (id) => {
          state.selectedNodeId = id;
          state.selectedEdgeId = null;
          setWorkflowStep(2);
          canvas.setSelection(id, null);
          renderInspector();
        },
        onSelectEdge: (id) => {
          state.selectedEdgeId = id;
          state.selectedNodeId = null;
          setWorkflowStep(2);
          canvas.setSelection(null, id);
          switchRightTab('inspector');
          renderInspector();
        },
        onClearSelection: () => {
          state.selectedNodeId = null;
          state.selectedEdgeId = null;
          closeEdgeKindPicker();
          if (!state.tour.active) exitSpotlight(true);
          canvas.setSelection(null, null);
          renderInspector();
        },
        onNodeMoved: () => {
          pushHistory();
        },
        onCreateEdge: (sourceId, targetId, coords) => {
          const eid = createEdge(sourceId, targetId, 'supports');
          if (eid && coords) {
            showEdgeKindPicker(eid, coords.clientX, coords.clientY);
          }
        },
        onPromoteNode: (nodeId) => {
          promoteNode(nodeId);
        },
        onAdoptBridge: (br) => {
          adoptSwansonBridge(br);
        },
        onOpenSearchPalette: (cx, cy, wx, wy) => {
          openSearchPalette(cx, cy, wx, wy);
        },
        onDropNewNode: (kind, wx, wy) => {
          addNodeOrScene(kind, wx, wy);
        },
      },
    });

    renderNodeLibrary();
    renderWriterParagraphList();
    renderAiChatStream();
    bindUIEvents();
    applyTheme(getActiveTheme(), false);
    syncAiIndicator();
    syncBridgeToggleButtons();
    loadExamplesList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
