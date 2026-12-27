/**
 * Story Logic Studio — ComfyUI-Style Infinite Node-Graph Canvas Engine
 * Pure vanilla ES6+, zero external dependencies.
 */
(function (global) {
  'use strict';

  const NODE_KIND_META = {
    Scene:      { label: 'Scene',      zh: '场景卡',   color: '#10b981', cat: '场景与结构', desc: '5槽位舞台 (Who/When/Where/What/Epistemic)' },
    Fact:       { label: 'Fact',       zh: '硬事实',   color: '#3b82f6', cat: '事实与证词', desc: '客观镜头/物理证据 (默认成立)' },
    Claim:      { label: 'Claim',      zh: '角色证词', color: '#a855f7', cat: '事实与证词', desc: '角色转述/供词 (挂接 P_honest)' },
    Rule:       { label: 'Rule',       zh: '世界规则', color: '#f59e0b', cat: '事实与证词', desc: '设定法则 / 物理常识约束' },
    Foreshadow: { label: 'Foreshadow', zh: '伏笔',     color: '#f97316', cat: '事实与证词', desc: '契诃夫之枪 / 跨章呼应道具' },
    Question:   { label: 'Question',   zh: '核心疑问', color: '#ef4444', cat: '推理与待审', desc: 'Q_goal / Q_conflict / Q_tiebreak' },
    Candidate:  { label: 'Candidate',  zh: '门A候选',  color: '#06b6d4', cat: '推理与待审', desc: '待审正向推论 (虚线·需拍板转正)' },
    Hyp:        { label: 'Hyp',        zh: '门B假设',  color: '#38bdf8', cat: '推理与待审', desc: '待审修复假设 (虚线·需拍板转正)' },
    Gap:        { label: 'Gap',        zh: '逻辑缺口', color: '#dc2626', cat: '推理与待审', desc: '原文反抓发现的断链/缺环' },
  };

  const EDGE_KIND_META = {
    supports:    { zh: '支持', color: '#10b981', lightColor: '#059669', dashed: false, dung: '自动归约为攻击 ¬target（防御目标）' },
    attacks:     { zh: '攻击', color: '#ef4444', lightColor: '#dc2626', dashed: false, dung: 'Dung 纯攻击边 source → target' },
    contradicts: { zh: '矛盾', color: '#f43f5e', lightColor: '#e11d48', dashed: false, dung: '双向互斥攻击 source ↔ target' },
    requires:    { zh: '依赖', color: '#60a5fa', lightColor: '#2563eb', dashed: true,  dung: '必要前提 ¬target → source（前提失效则级联淘汰）' },
    undermines:  { zh: '削弱', color: '#e879f9', lightColor: '#9333ea', dashed: true,  dung: '攻击证词脚下的 P_honest 或桥梁前提' },
    learns:      { zh: '获知', color: '#22d3ee', lightColor: '#0891b2', dashed: false, dung: '信息传递 / 认知边界更新' },
    foreshadows: { zh: '伏笔', color: '#fb923c', lightColor: '#ea580c', dashed: false, dung: '跨场景铺垫与回收映射' },
    answers:     { zh: '回答', color: '#2dd4bf', lightColor: '#0d9488', dashed: false, dung: '指向 Question 节点的解答案件链路' },
  };

  function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function edgeStrokeColor(meta) {
    return isLightTheme() ? (meta.lightColor || meta.color) : meta.color;
  }

  const STATUS_ZH = {
    locked: 'LOCKED',
    pending: 'PENDING',
    red_herring: '烟雾弹',
    cold_backup: '冷备份',
    resolved: '已解',
    open: '待解',
  };

  function escHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
      }
    }
    return el;
  }

  class StoryCanvas {
    constructor(options) {
      this.stage = options.stage;
      this.world = options.world;
      this.wiresLayer = options.wiresLayer;
      this.nodesLayer = options.nodesLayer;
      this.minimapCanvas = options.minimapCanvas;
      this.callbacks = options.callbacks || {};

      // Viewport transform
      this.tx = 260;
      this.ty = 80;
      this.zoom = 0.85;
      this.minZoom = 0.22;
      this.maxZoom = 2.1;

      // Data & selection
      this.ledger = null;
      this.selectedNodeId = null;
      this.selectedEdgeId = null;
      this.overlay = {
        extStatusMap: {},
        nodeBadges: {},
        brokenHonestIds: new Set(),
        leakedRequires: new Set(),
        bridges: [],
        showBridges: false,
        showSceneLinks: false,
        spotlightIds: null, // Set<string> | null for Focus Spotlight dimming
      };

      // DOM lookup maps
      this.nodeEls = new Map();
      this.nodeSizes = new Map();

      // Interaction states
      this.spacePressed = false;
      this.panState = null;
      this.dragState = null;
      this.wireDraft = null;
      this.minimapDrag = false;
      this.animFrame = null;

      this._bindStageEvents();
      this._bindMinimapEvents();
      this._updateWorldTransform();
    }

    setLedger(ledger) {
      this.ledger = ledger;
      this.ensurePositions();
      this.renderAll();
    }

    setOverlay(partial) {
      Object.assign(this.overlay, partial);
      this.renderAll();
    }

    setSelection(nodeId, edgeId) {
      this.selectedNodeId = nodeId || null;
      this.selectedEdgeId = edgeId || null;
      this._syncSelectionStyles();
      this.renderWires();
      this.renderMinimap();
    }

    getAllCanvasItems() {
      if (!this.ledger) return [];
      const items = [];
      for (const s of (this.ledger.scenes || [])) {
        items.push({ isScene: true, kind: 'Scene', data: s });
      }
      for (const n of (this.ledger.nodes || [])) {
        items.push({ isScene: false, kind: n.kind || 'Fact', data: n });
      }
      return items;
    }

    findItem(id) {
      if (!this.ledger || !id) return null;
      const scene = (this.ledger.scenes || []).find(s => s.id === id);
      if (scene) return { isScene: true, kind: 'Scene', data: scene };
      const node = (this.ledger.nodes || []).find(n => n.id === id);
      if (node) return { isScene: false, kind: node.kind || 'Fact', data: node };
      return null;
    }

    ensurePositions() {
      if (!this.ledger) return;
      const items = this.getAllCanvasItems();
      const needsLayout = items.some(it => !it.data.position || typeof it.data.position.x !== 'number' || typeof it.data.position.y !== 'number');
      if (needsLayout) {
        this.computeAutoLayout(false);
      }
    }

    /**
     * Organize scenes chronologically across X axis and place linked nodes cleanly beneath each scene.
     */
    computeAutoLayout(forceAll = true) {
      if (!this.ledger) return;
      const scenes = [...(this.ledger.scenes || [])].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      const nodes = this.ledger.nodes || [];

      const COL_GAP = 360;
      const START_X = 80;
      const SCENE_Y = 50;
      const ROW_START_Y = 300;
      const ROW_GAP = 188;

      const sceneXMap = new Map();
      scenes.forEach((sc, idx) => {
        const x = START_X + idx * COL_GAP;
        sceneXMap.set(sc.id, x);
        if (forceAll || !sc.position || typeof sc.position.x !== 'number') {
          sc.position = { x, y: SCENE_Y };
        }
      });

      // Bucket nodes by scene_id (or '__global__')
      const buckets = new Map();
      const kindOrder = { Fact: 0, Claim: 1, Rule: 2, Foreshadow: 3, Candidate: 4, Hyp: 5, Gap: 6, Question: 7 };

      for (const n of nodes) {
        const key = (n.scene_id && sceneXMap.has(n.scene_id)) ? n.scene_id : '__global__';
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(n);
      }

      // Position nodes belonging to each scene column
      for (const [key, list] of buckets.entries()) {
        list.sort((a, b) => (kindOrder[a.kind] ?? 9) - (kindOrder[b.kind] ?? 9));
        if (key === '__global__') {
          // Place global nodes in a tidy horizontal row below all columns, or on right if few scenes
          const baseX = START_X;
          const maxColCount = Math.max(2, ...[...buckets.entries()].filter(([k]) => k !== '__global__').map(([, v]) => v.length));
          const globalY = scenes.length > 0 ? ROW_START_Y + maxColCount * ROW_GAP + 30 : 120;
          list.forEach((n, idx) => {
            const col = idx % Math.max(3, scenes.length || 3);
            const row = Math.floor(idx / Math.max(3, scenes.length || 3));
            if (forceAll || !n.position || typeof n.position.x !== 'number') {
              n.position = { x: baseX + col * 320, y: globalY + row * 185 };
            }
          });
        } else {
          const colX = sceneXMap.get(key);
          list.forEach((n, rowIdx) => {
            if (forceAll || !n.position || typeof n.position.x !== 'number') {
              n.position = { x: colX + 12, y: ROW_START_Y + rowIdx * ROW_GAP };
            }
          });
        }
      }
    }

    screenToWorld(clientX, clientY) {
      const rect = this.stage.getBoundingClientRect();
      return {
        x: (clientX - rect.left - this.tx) / this.zoom,
        y: (clientY - rect.top - this.ty) / this.zoom,
      };
    }

    getViewportCenterWorld() {
      const rect = this.stage.getBoundingClientRect();
      return {
        x: (rect.width * 0.5 - this.tx) / this.zoom,
        y: (rect.height * 0.5 - this.ty) / this.zoom,
      };
    }

    _updateWorldTransform() {
      this.world.style.transform = `translate(${this.tx}px, ${this.ty}px) scale(${this.zoom})`;
      // Sync dot grid smoothly with pan & zoom
      const minor = 24 * this.zoom;
      const major = 120 * this.zoom;
      this.stage.style.backgroundSize = `${major}px ${major}px, ${minor}px ${minor}px`;
      this.stage.style.backgroundPosition = `${this.tx}px ${this.ty}px, ${this.tx}px ${this.ty}px`;
      if (this.callbacks.onZoomChange) {
        this.callbacks.onZoomChange(this.zoom);
      }
      this.renderMinimap();
    }

    setZoom(nextZoom, pivotClientX, pivotClientY) {
      const clamped = Math.max(this.minZoom, Math.min(this.maxZoom, nextZoom));
      const rect = this.stage.getBoundingClientRect();
      const px = pivotClientX !== undefined ? (pivotClientX - rect.left) : rect.width * 0.5;
      const py = pivotClientY !== undefined ? (pivotClientY - rect.top) : rect.height * 0.5;

      const wx = (px - this.tx) / this.zoom;
      const wy = (py - this.ty) / this.zoom;
      this.zoom = clamped;
      this.tx = px - wx * this.zoom;
      this.ty = py - wy * this.zoom;
      this._updateWorldTransform();
    }

    animateTransform(targetTx, targetTy, targetZoom, durationMs = 340) {
      if (this.animFrame) cancelAnimationFrame(this.animFrame);
      const startTx = this.tx;
      const startTy = this.ty;
      const startZoom = this.zoom;
      const t0 = performance.now();

      const step = (now) => {
        const p = Math.min(1, (now - t0) / durationMs);
        const ease = 1 - Math.pow(1 - p, 3);
        this.tx = startTx + (targetTx - startTx) * ease;
        this.ty = startTy + (targetTy - startTy) * ease;
        this.zoom = startZoom + (targetZoom - startZoom) * ease;
        this._updateWorldTransform();
        if (p < 1) {
          this.animFrame = requestAnimationFrame(step);
        } else {
          this.animFrame = null;
        }
      };
      this.animFrame = requestAnimationFrame(step);
    }

    fitToView(animate = true) {
      const items = this.getAllCanvasItems();
      const rect = this.stage.getBoundingClientRect();
      if (!items.length || rect.width === 0) return;

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const it of items) {
        const pos = it.data.position || { x: 0, y: 0 };
        const sz = this._getNodeSize(it.data.id, it.isScene);
        minX = Math.min(minX, pos.x);
        minY = Math.min(minY, pos.y);
        maxX = Math.max(maxX, pos.x + sz.w);
        maxY = Math.max(maxY, pos.y + sz.h);
      }

      // Left & right panels are now true flex siblings, so stage rect is 100% open canvas!
      const padX = 42;
      const padTop = 64;
      const padBottom = 64;
      const availW = Math.max(220, rect.width - padX * 2);
      const availH = Math.max(180, rect.height - padTop - padBottom);

      const contentW = Math.max(100, maxX - minX);
      const contentH = Math.max(100, maxY - minY);
      const targetZoom = Math.max(0.28, Math.min(1.05, Math.min(availW / contentW, availH / contentH)));
      const targetTx = padX + (availW - contentW * targetZoom) * 0.5 - minX * targetZoom;
      const targetTy = padTop + (availH - contentH * targetZoom) * 0.5 - minY * targetZoom;

      if (animate) {
        this.animateTransform(targetTx, targetTy, targetZoom, 320);
      } else {
        this.tx = targetTx;
        this.ty = targetTy;
        this.zoom = targetZoom;
        this._updateWorldTransform();
      }
    }

    setSpotlight(ids) {
      if (ids && ids.length) {
        this.overlay.spotlightIds = new Set(ids);
      } else {
        this.overlay.spotlightIds = null;
      }
      this._syncSelectionStyles();
      this.renderWires();
      this.renderMinimap();
    }

    getNodeElement(id) {
      return this.nodeEls.get(id) || null;
    }

    focusNodes(ids, flash = true, minReadableZoom = 0.72, animate = true) {
      const validIds = (ids || []).filter(id => this.findItem(id));
      if (!validIds.length) return;
      const rect = this.stage.getBoundingClientRect();
      const padX = 36;
      const availW = Math.max(220, rect.width - padX * 2);
      const availH = Math.max(200, rect.height - 130);

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const id of validIds) {
        const it = this.findItem(id);
        const pos = it.data.position || { x: 0, y: 0 };
        const sz = this._getNodeSize(id, it.isScene);
        minX = Math.min(minX, pos.x);
        minY = Math.min(minY, pos.y);
        maxX = Math.max(maxX, pos.x + sz.w);
        maxY = Math.max(maxY, pos.y + sz.h);
      }

      const contentW = Math.max(280, maxX - minX + 96);
      const contentH = Math.max(180, maxY - minY + 96);
      const fitZoom = Math.min(availW / contentW, availH / contentH);
      const desiredMin = Math.min(minReadableZoom, fitZoom * 1.15);
      const targetZoom = Math.max(0.56, Math.min(1.12, Math.max(fitZoom, desiredMin)));
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      const targetTx = rect.width * 0.5 - cx * targetZoom;
      const targetTy = rect.height * 0.52 - cy * targetZoom;

      if (animate) {
        this.animateTransform(targetTx, targetTy, targetZoom, 360);
      } else {
        if (this.animFrame) {
          cancelAnimationFrame(this.animFrame);
          this.animFrame = null;
        }
        this.tx = targetTx;
        this.ty = targetTy;
        this.zoom = targetZoom;
        this._updateWorldTransform();
      }

      if (flash) {
        for (const id of validIds) {
          const el = this.nodeEls.get(id);
          if (el) {
            el.classList.remove('focus-flash');
            void el.offsetWidth; // trigger reflow
            el.classList.add('focus-flash');
            setTimeout(() => el.classList.remove('focus-flash'), 2100);
          }
        }
      }
    }

    _getNodeSize(id, isScene = false) {
      const cached = this.nodeSizes.get(id);
      if (cached && cached.w > 0 && cached.h > 0) return cached;
      return isScene ? { w: 296, h: 176 } : { w: 266, h: 130 };
    }

    _measureNodeSizes() {
      for (const [id, el] of this.nodeEls.entries()) {
        this.nodeSizes.set(id, { w: el.offsetWidth || 266, h: el.offsetHeight || 130 });
      }
    }

    renderAll() {
      this.renderNodes();
      this._measureNodeSizes();
      this.renderWires();
      this.renderMinimap();
      if (this.callbacks.onStatsUpdate && this.ledger) {
        const countNodes = (this.ledger.scenes || []).length + (this.ledger.nodes || []).length;
        const countEdges = (this.ledger.edges || []).length;
        this.callbacks.onStatsUpdate(countNodes, countEdges);
      }
    }

    renderNodes() {
      this.nodesLayer.innerHTML = '';
      this.nodeEls.clear();
      if (!this.ledger) return;

      const items = this.getAllCanvasItems();
      const frag = document.createDocumentFragment();

      for (const it of items) {
        const el = this._buildNodeElement(it);
        this.nodeEls.set(it.data.id, el);
        frag.appendChild(el);
      }
      this.nodesLayer.appendChild(frag);
      this._syncSelectionStyles();
    }

    _buildNodeElement(it) {
      const data = it.data;
      const kind = it.kind;
      const meta = NODE_KIND_META[kind] || NODE_KIND_META.Fact;
      const pos = data.position || { x: 0, y: 0 };

      const el = document.createElement('div');
      const status = it.isScene ? 'locked' : (data.status || 'locked');
      const extStatus = this.overlay.extStatusMap[data.id] || '';

      el.className = `story-node kind-${kind} status-${status}` + (extStatus ? ` ext-${extStatus}` : '');
      el.dataset.id = data.id;
      el.dataset.kind = kind;
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;

      // Audit badges floating at top-right
      const badges = this.overlay.nodeBadges[data.id] || [];
      let badgesHtml = '';
      if (badges.length) {
        badgesHtml = `<div class="node-audit-badges">${badges.slice(0, 2).map(b => `<span class="audit-chip ${b.cls}">${escHtml(b.text)}</span>`).join('')}</div>`;
      }

      // Header right pills
      const rightPills = [];
      if (it.isScene) {
        rightPills.push(`<span class="status-pill locked">#${escHtml(data.order ?? '?')}</span>`);
      } else if (status && status !== 'locked') {
        rightPills.push(`<span class="status-pill ${escHtml(status)}">${escHtml(STATUS_ZH[status] || status)}</span>`);
      }
      if (extStatus) {
        rightPills.push(`<span class="ext-pill ${extStatus}">${extStatus === 'UNDECIDED' ? 'UNDEC' : extStatus}</span>`);
      }

      let bodyHtml = '';
      if (it.isScene) {
        bodyHtml = this._buildSceneBody(data);
      } else {
        bodyHtml = this._buildRegularNodeBody(data, kind);
      }

      el.innerHTML = `
        ${badgesHtml}
        <div class="node-socket socket-in" data-socket="in" data-node-id="${escHtml(data.id)}" title="输入端口 (拖线接入)"></div>
        <div class="node-socket socket-out" data-socket="out" data-node-id="${escHtml(data.id)}" title="输出端口 (拖拽连线到其他节点)"></div>
        <div class="node-header">
          <div class="node-header-left">
            <span class="node-kind-dot" style="background:${meta.color}"></span>
            <span class="node-kind-label">${escHtml(meta.label)}</span>
            <span class="node-id-badge" title="${escHtml(data.id)}">${escHtml(data.id)}</span>
          </div>
          <div class="node-header-right">${rightPills.join('')}</div>
        </div>
        <div class="node-body">${bodyHtml}</div>
      `;

      this._bindNodeElementEvents(el, data.id);
      return el;
    }

    _charName(idOrName) {
      if (!idOrName) return '';
      const chars = (this.ledger && this.ledger.characters) || [];
      const found = chars.find(c => c.id === idOrName || c.name === idOrName);
      return found ? (found.name || idOrName) : idOrName;
    }

    _buildSceneBody(scene) {
      const slots = scene.slots || {};
      const whoList = Array.isArray(slots.who) ? slots.who.map(w => this._charName(w)) : (slots.who ? [this._charName(slots.who)] : []);
      const who = whoList.join('、');
      const when = slots.when || '';
      const where = slots.where || '';
      const epi = slots.epistemic || {};
      const learns = Array.isArray(epi.learns) ? epi.learns : [];
      const requires = Array.isArray(epi.requires) ? epi.requires : [];

      const epiChips = [];
      for (const l of learns.slice(0, 3)) {
        const chRaw = l.character || l.who || '?';
        const ch = this._charName(chRaw);
        const info = l.info_id || l.info || '?';
        epiChips.push(`<span class="epi-chip learns" title="获知: ${escHtml(ch)} ← ${escHtml(info)} (${escHtml(l.via || '')})">+${escHtml(ch)}:${escHtml(info)}</span>`);
      }
      for (const r of requires.slice(0, 3)) {
        const chRaw = r.character || r.who || '?';
        const ch = this._charName(chRaw);
        const info = r.info_id || r.info || '?';
        const isLeaked =
          this.overlay.leakedRequires.has(`${scene.id}::${chRaw}::${info}`) ||
          this.overlay.leakedRequires.has(`${scene.id}::${ch}::${info}`) ||
          this.overlay.leakedRequires.has(`${scene.id}::${info}`);
        epiChips.push(`<span class="epi-chip requires ${isLeaked ? 'leaked' : ''}" title="需已知: ${escHtml(ch)} 知道 ${escHtml(info)} (${escHtml(r.reason || '')})">${isLeaked ? '⚠ ' : '?'}${escHtml(ch)}:${escHtml(info)}</span>`);
      }
      if (learns.length + requires.length > 6) {
        epiChips.push(`<span class="epi-chip learns">+${learns.length + requires.length - 6}项</span>`);
      }

      return `
        <div class="node-title">${escHtml(scene.title || '未命名场景')}</div>
        ${scene.summary ? `<div class="node-snippet">${escHtml(scene.summary)}</div>` : ''}
        <div class="scene-slots-box">
          ${when || where ? `<div class="scene-slot-line"><strong>时空</strong><span>${escHtml([when, where].filter(Boolean).join(' · '))}</span></div>` : ''}
          ${who ? `<div class="scene-slot-line"><strong>在场</strong><span>${escHtml(who)}</span></div>` : ''}
          ${epiChips.length ? `<div class="epistemic-chips">${epiChips.join('')}</div>` : ''}
        </div>
        ${scene.hook_or_payoff ? `<div class="node-meta-row"><span class="meta-chip cost" title="本场钩子/爽点">🎣 ${escHtml(scene.hook_or_payoff)}</span></div>` : ''}
      `;
    }

    _buildRegularNodeBody(node, kind) {
      const chips = [];
      if (node.scene_id) {
        chips.push(`<span class="meta-chip scene-ref">@${escHtml(node.scene_id)}</span>`);
      }
      if (kind === 'Claim') {
        if (node.speaker) {
          chips.push(`<span class="meta-chip speaker">🗣 ${escHtml(this._charName(node.speaker))}</span>`);
        }
        const broken = this.overlay.brokenHonestIds.has(node.id) || this.overlay.brokenHonestIds.has(node.p_honest_id);
        chips.push(`<span class="meta-chip phonest ${broken ? 'broken' : ''}">P_honest ${broken ? '✕ 受损' : '✓'}</span>`);
      }
      if (kind === 'Question' && node.q_type) {
        chips.push(`<span class="meta-chip qtype">${escHtml(node.q_type)}</span>`);
      }
      const cost = node.assumptions_cost || {};
      if ((cost.unseeded_assumptions || 0) >= 2 || cost.coincidence_level === 'high' || cost.ooc_risk) {
        const parts = [];
        if (cost.coincidence_level === 'high') parts.push('高巧合');
        if ((cost.unseeded_assumptions || 0) >= 2) parts.push(`假设+${cost.unseeded_assumptions}`);
        if (cost.ooc_risk) parts.push('OOC');
        chips.push(`<span class="meta-chip cost">⚡ ${escHtml(parts.join('/'))}</span>`);
      }

      const canPromote = (
        node.status === 'pending' ||
        ((kind === 'Candidate' || kind === 'Hyp') && !['locked', 'red_herring', 'cold_backup', 'resolved'].includes(node.status))
      );
      const inlineActions = canPromote ? `
        <div class="node-inline-actions">
          <button class="btn btn-promote btn-xs btn-node-promote" data-promote-id="${escHtml(node.id)}" title="确认采纳并转正为已锁定的 Fact 事实">✓ 拍板转正</button>
        </div>
      ` : '';

      return `
        <div class="node-title">${escHtml(node.title || '未命名节点')}</div>
        ${node.text ? `<div class="node-snippet">${escHtml(node.text)}</div>` : ''}
        ${chips.length ? `<div class="node-meta-row">${chips.join('')}</div>` : ''}
        ${inlineActions}
      `;
    }

    _syncSelectionStyles() {
      const spot = this.overlay.spotlightIds;
      const hasSpot = spot && spot.size > 0;
      for (const [id, el] of this.nodeEls.entries()) {
        el.classList.toggle('selected', id === this.selectedNodeId);
        el.classList.toggle('spotlight-active', Boolean(hasSpot && spot.has(id)));
        el.classList.toggle('spotlight-dimmed', Boolean(hasSpot && !spot.has(id)));
      }
    }

    _getSocketPoint(id, side) {
      const it = this.findItem(id);
      if (!it) return null;
      const pos = it.data.position || { x: 0, y: 0 };
      const sz = this._getNodeSize(id, it.isScene);
      return {
        x: side === 'out' ? pos.x + sz.w : pos.x,
        y: pos.y + sz.h * 0.5,
      };
    }

    _cubicBezierPath(p1, p2) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      if (dx >= 40) {
        const c = Math.max(55, Math.min(220, dx * 0.46));
        return {
          d: `M ${p1.x} ${p1.y} C ${p1.x + c} ${p1.y}, ${p2.x - c} ${p2.y}, ${p2.x} ${p2.y}`,
          mx: (p1.x + p2.x) * 0.5,
          my: (p1.y + p2.y) * 0.5,
        };
      }
      // Graceful loop curve when target is to the left or vertically stacked
      const loopOffset = Math.max(95, Math.min(200, Math.abs(dx) * 0.35 + 80));
      const arcY = Math.abs(dy) < 50 ? -68 : 0;
      const cx1 = p1.x + loopOffset;
      const cy1 = p1.y + arcY;
      const cx2 = p2.x - loopOffset;
      const cy2 = p2.y + arcY;
      // Exact cubic midpoint at t = 0.5
      const mx = 0.125 * p1.x + 0.375 * cx1 + 0.375 * cx2 + 0.125 * p2.x;
      const my = 0.125 * p1.y + 0.375 * cy1 + 0.375 * cy2 + 0.125 * p2.y;
      return {
        d: `M ${p1.x} ${p1.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p2.x} ${p2.y}`,
        mx,
        my,
      };
    }

    renderWires() {
      this.wiresLayer.innerHTML = '';
      if (!this.ledger) return;

      // Build arrowhead marker defs (theme-aware colors!)
      const light = isLightTheme();
      const defs = svgEl('defs');
      for (const [kind, meta] of Object.entries(EDGE_KIND_META)) {
        const col = edgeStrokeColor(meta);
        const marker = svgEl('marker', {
          id: `arrow-${kind}`,
          viewBox: '0 0 10 10',
          refX: 8.5,
          refY: 5,
          markerWidth: 6.5,
          markerHeight: 6.5,
          orient: 'auto-start-reverse',
        });
        marker.appendChild(svgEl('path', { d: 'M 0 1.2 L 9 5 L 0 8.8 z', fill: col }));
        defs.appendChild(marker);
      }
      this.wiresLayer.appendChild(defs);

      // 1. Optional faint Scene Membership Links
      if (this.overlay.showSceneLinks) {
        const sceneIds = new Set((this.ledger.scenes || []).map(s => s.id));
        for (const n of (this.ledger.nodes || [])) {
          if (n.scene_id && sceneIds.has(n.scene_id)) {
            const scItem = this.findItem(n.scene_id);
            const scPos = scItem.data.position || { x: 0, y: 0 };
            const scSz = this._getNodeSize(n.scene_id, true);
            const nPos = n.position || { x: 0, y: 0 };
            const nSz = this._getNodeSize(n.id, false);
            const x1 = scPos.x + scSz.w * 0.5;
            const y1 = scPos.y + scSz.h;
            const x2 = nPos.x + nSz.w * 0.5;
            const y2 = nPos.y;
            const midY = (y1 + y2) * 0.5;
            const d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
            this.wiresLayer.appendChild(svgEl('path', { d, class: 'wire-path scene-link' }));
          }
        }
      }

      // 2. Semantic Ledger Edges
      const spot = this.overlay.spotlightIds;
      const hasSpot = spot && spot.size > 0;
      for (const edge of (this.ledger.edges || [])) {
        const p1 = this._getSocketPoint(edge.source, 'out');
        const p2 = this._getSocketPoint(edge.target, 'in');
        if (!p1 || !p2) continue;

        const meta = EDGE_KIND_META[edge.kind] || EDGE_KIND_META.supports;
        const col = edgeStrokeColor(meta);
        const { d, mx, my } = this._cubicBezierPath(p1, p2);
        const isSel = edge.id === this.selectedEdgeId;
        const isSpotHit = !hasSpot || spot.has(edge.source) || spot.has(edge.target);

        const g = svgEl('g', {
          class: `wire-group${isSel ? ' selected' : ''}${hasSpot && !isSpotHit ? ' spotlight-dimmed' : ''}`,
          'data-edge-id': edge.id,
        });

        g.appendChild(svgEl('path', { d, class: 'wire-hit' }));
        g.appendChild(svgEl('path', {
          d,
          class: `wire-path${meta.dashed ? ' dashed' : ''}`,
          stroke: col,
          style: `color:${col}`,
          'marker-end': `url(#arrow-${edge.kind in EDGE_KIND_META ? edge.kind : 'supports'})`,
        }));

        // Midpoint label pill
        const lbl = meta.zh;
        const pillW = Math.max(36, lbl.length * 13 + 12);
        g.appendChild(svgEl('rect', {
          x: mx - pillW / 2,
          y: my - 9.5,
          width: pillW,
          height: 19,
          class: 'wire-label-bg',
          stroke: isSel ? (light ? '#0284c7' : '#38bdf8') : col,
        }));
        const txt = svgEl('text', {
          x: mx,
          y: my,
          class: 'wire-label-text',
          fill: col,
        });
        txt.textContent = lbl;
        g.appendChild(txt);

        g.addEventListener('mousedown', (ev) => {
          ev.stopPropagation();
          if (this.callbacks.onSelectEdge) {
            this.callbacks.onSelectEdge(edge.id);
          }
        });

        this.wiresLayer.appendChild(g);
      }

      // 3. Swanson ABC Bridge Overlay Wires (Gold Dashed)
      if (this.overlay.showBridges && Array.isArray(this.overlay.bridges)) {
        for (const br of this.overlay.bridges) {
          const srcId = br.source || br.node_a || br.from;
          const tgtId = br.target || br.node_b || br.to;
          const p1 = this._getSocketPoint(srcId, 'out');
          const p2 = this._getSocketPoint(tgtId, 'in');
          if (!p1 || !p2) continue;

          // Arch gracefully upward so bridge stands out cleanly from standard edges
          const mx = (p1.x + p2.x) * 0.5;
          const arch = Math.min(180, Math.max(70, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.22));
          const cy = Math.min(p1.y, p2.y) - arch;
          const d = `M ${p1.x} ${p1.y} Q ${mx} ${cy}, ${p2.x} ${p2.y}`;
          const labelY = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;

          const isBrSpotHit = !hasSpot || (spot.has(srcId) && spot.has(tgtId));
          const g = svgEl('g', { class: `bridge-wire-group${hasSpot && !isBrSpotHit ? ' spotlight-dimmed' : ''}` });
          g.appendChild(svgEl('path', { d, class: 'wire-hit' }));
          g.appendChild(svgEl('path', { d, class: 'bridge-wire-path' }));

          const anchorText = `⚡ ${br.anchor || br.shared_anchor || (Array.isArray(br.shared_anchors) ? br.shared_anchors[0] : 'ABC桥接')}`;
          const pillW = Math.min(180, Math.max(66, anchorText.length * 10 + 18));
          g.appendChild(svgEl('rect', {
            x: mx - pillW / 2,
            y: labelY - 11,
            width: pillW,
            height: 22,
            class: 'bridge-pill-bg',
          }));
          const txt = svgEl('text', { x: mx, y: labelY, class: 'bridge-pill-text' });
          txt.textContent = anchorText.length > 18 ? anchorText.slice(0, 17) + '…' : anchorText;
          g.appendChild(txt);

          g.addEventListener('mousedown', (ev) => {
            ev.stopPropagation();
            if (this.callbacks.onAdoptBridge) {
              this.callbacks.onAdoptBridge(br);
            }
          });
          this.wiresLayer.appendChild(g);
        }
      }

      // 4. Active draft wire while dragging from socket
      if (this.wireDraft) {
        const { fromPoint, toPoint } = this.wireDraft;
        const { d } = this._cubicBezierPath(fromPoint, toPoint);
        this.wiresLayer.appendChild(svgEl('path', { d, class: 'wire-draft' }));
      }
    }

    renderMinimap() {
      const cvs = this.minimapCanvas;
      if (!cvs || !this.ledger) return;
      const ctx = cvs.getContext('2d');
      const W = cvs.width;
      const H = cvs.height;
      ctx.clearRect(0, 0, W, H);

      const items = this.getAllCanvasItems();
      if (!items.length) return;

      // Compute world bounds including current viewport
      const rect = this.stage.getBoundingClientRect();
      const vpLeft = -this.tx / this.zoom;
      const vpTop = -this.ty / this.zoom;
      const vpW = rect.width / this.zoom;
      const vpH = rect.height / this.zoom;

      let minX = vpLeft, minY = vpTop, maxX = vpLeft + vpW, maxY = vpTop + vpH;
      for (const it of items) {
        const pos = it.data.position || { x: 0, y: 0 };
        const sz = this._getNodeSize(it.data.id, it.isScene);
        minX = Math.min(minX, pos.x);
        minY = Math.min(minY, pos.y);
        maxX = Math.max(maxX, pos.x + sz.w);
        maxY = Math.max(maxY, pos.y + sz.h);
      }

      const pad = 120;
      minX -= pad; minY -= pad; maxX += pad; maxY += pad;
      const spanW = Math.max(1, maxX - minX);
      const spanH = Math.max(1, maxY - minY);
      const scale = Math.min((W - 12) / spanW, (H - 12) / spanH);
      const offX = (W - spanW * scale) * 0.5;
      const offY = (H - spanH * scale) * 0.5;

      this._minimapTransform = { minX, minY, scale, offX, offY };

      const toM = (wx, wy) => ({
        x: offX + (wx - minX) * scale,
        y: offY + (wy - minY) * scale,
      });

      // Draw edges (theme-aware)
      const light = isLightTheme();
      ctx.strokeStyle = light ? 'rgba(100, 116, 139, 0.42)' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      for (const edge of (this.ledger.edges || [])) {
        const p1 = this._getSocketPoint(edge.source, 'out');
        const p2 = this._getSocketPoint(edge.target, 'in');
        if (!p1 || !p2) continue;
        const m1 = toM(p1.x, p1.y);
        const m2 = toM(p2.x, p2.y);
        ctx.beginPath();
        ctx.moveTo(m1.x, m1.y);
        ctx.lineTo(m2.x, m2.y);
        ctx.stroke();
      }

      // Draw nodes
      for (const it of items) {
        const pos = it.data.position || { x: 0, y: 0 };
        const sz = this._getNodeSize(it.data.id, it.isScene);
        const m = toM(pos.x, pos.y);
        const mw = Math.max(4, sz.w * scale);
        const mh = Math.max(3, sz.h * scale);
        const meta = NODE_KIND_META[it.kind] || NODE_KIND_META.Fact;
        ctx.fillStyle = it.data.id === this.selectedNodeId ? (light ? '#0f172a' : '#ffffff') : meta.color;
        ctx.fillRect(m.x, m.y, mw, mh);
      }

      // Draw viewport rectangle
      const vm = toM(vpLeft, vpTop);
      ctx.strokeStyle = light ? '#0284c7' : '#38bdf8';
      ctx.fillStyle = light ? 'rgba(2, 132, 199, 0.14)' : 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1.4;
      ctx.fillRect(vm.x, vm.y, vpW * scale, vpH * scale);
      ctx.strokeRect(vm.x, vm.y, vpW * scale, vpH * scale);
    }

    _bindNodeElementEvents(el, nodeId) {
      // Promote button click
      const promoteBtn = el.querySelector('.btn-node-promote');
      if (promoteBtn) {
        promoteBtn.addEventListener('mousedown', (ev) => ev.stopPropagation());
        promoteBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (this.callbacks.onPromoteNode) this.callbacks.onPromoteNode(nodeId);
        });
      }

      // Socket wiring start
      el.querySelectorAll('.node-socket').forEach((sock) => {
        sock.addEventListener('mousedown', (ev) => {
          if (ev.button !== 0) return;
          ev.stopPropagation();
          ev.preventDefault();
          const side = sock.dataset.socket; // 'out' or 'in'
          const pt = this._getSocketPoint(nodeId, side);
          this.wireDraft = {
            originNodeId: nodeId,
            originSide: side,
            fromPoint: pt,
            toPoint: pt,
            snapTargetNodeId: null,
          };
          sock.classList.add('socket-active');
          this.stage.classList.add('wiring');
        });
      });

      // Node drag & selection
      el.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0 || this.spacePressed) return;
        if (ev.target.closest('.node-socket') || ev.target.closest('button')) return;
        ev.stopPropagation();

        if (this.callbacks.onSelectNode) {
          this.callbacks.onSelectNode(nodeId);
        }

        const item = this.findItem(nodeId);
        if (!item) return;
        const pos = item.data.position || { x: 0, y: 0 };
        this.dragState = {
          nodeId,
          item,
          el,
          startClientX: ev.clientX,
          startClientY: ev.clientY,
          origX: pos.x,
          origY: pos.y,
          moved: false,
        };
        el.classList.add('dragging');
      });
    }

    _bindStageEvents() {
      // Keyboard Space for pan (strictly blocked while typing, on buttons/summaries, or inside open modals)
      window.addEventListener('keydown', (ev) => {
        if (ev.code === 'Space' && !this._isTyping(ev.target) && !document.querySelector('.modal-overlay.open')) {
          this.spacePressed = true;
          this.stage.classList.add('panning');
        }
      });
      window.addEventListener('keyup', (ev) => {
        if (ev.code === 'Space') {
          this.spacePressed = false;
          if (!this.panState) this.stage.classList.remove('panning');
        }
      });

      // Pan start on empty stage
      this.stage.addEventListener('mousedown', (ev) => {
        if (ev.target.closest('.left-dock') || ev.target.closest('.canvas-toolbar') || ev.target.closest('.minimap-wrap')) {
          return;
        }
        const isMiddle = ev.button === 1;
        const isEmptyLeft = ev.button === 0 && (this.spacePressed || !ev.target.closest('.story-node'));
        if (!isMiddle && !isEmptyLeft) return;

        if (isEmptyLeft && !this.spacePressed && !ev.target.closest('.wire-group') && !ev.target.closest('.bridge-wire-group')) {
          if (this.callbacks.onClearSelection) this.callbacks.onClearSelection();
        }

        this.panState = {
          startX: ev.clientX,
          startY: ev.clientY,
          origTx: this.tx,
          origTy: this.ty,
        };
        this.stage.classList.add('panning');
      });

      // Mousemove for pan / node drag / wire drag
      window.addEventListener('mousemove', (ev) => {
        if (this.panState) {
          this.tx = this.panState.origTx + (ev.clientX - this.panState.startX);
          this.ty = this.panState.origTy + (ev.clientY - this.panState.startY);
          this._updateWorldTransform();
          return;
        }

        if (this.dragState) {
          const dx = (ev.clientX - this.dragState.startClientX) / this.zoom;
          const dy = (ev.clientY - this.dragState.startClientY) / this.zoom;
          if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragState.moved = true;
          const nx = Math.round(this.dragState.origX + dx);
          const ny = Math.round(this.dragState.origY + dy);
          this.dragState.item.data.position = { x: nx, y: ny };
          this.dragState.el.style.left = `${nx}px`;
          this.dragState.el.style.top = `${ny}px`;
          this.renderWires();
          this.renderMinimap();
          return;
        }

        if (this.wireDraft) {
          const wp = this.screenToWorld(ev.clientX, ev.clientY);
          // Clear previous snap highlights
          this.nodesLayer.querySelectorAll('.socket-snap').forEach(s => s.classList.remove('socket-snap'));
          this.wireDraft.snapTargetNodeId = null;

          // Check hover over compatible socket or node
          const elUnder = document.elementFromPoint(ev.clientX, ev.clientY);
          const wantSide = this.wireDraft.originSide === 'out' ? 'in' : 'out';
          const targetSock = elUnder ? elUnder.closest(`.node-socket.socket-${wantSide}`) : null;
          const targetNodeEl = elUnder ? elUnder.closest('.story-node') : null;

          if (targetSock && targetSock.dataset.nodeId !== this.wireDraft.originNodeId) {
            targetSock.classList.add('socket-snap');
            this.wireDraft.snapTargetNodeId = targetSock.dataset.nodeId;
            const snapPt = this._getSocketPoint(targetSock.dataset.nodeId, wantSide);
            this._setDraftEndpoints(snapPt);
          } else if (targetNodeEl && targetNodeEl.dataset.id !== this.wireDraft.originNodeId) {
            const tid = targetNodeEl.dataset.id;
            const autoSock = targetNodeEl.querySelector(`.socket-${wantSide}`);
            if (autoSock) autoSock.classList.add('socket-snap');
            this.wireDraft.snapTargetNodeId = tid;
            this._setDraftEndpoints(this._getSocketPoint(tid, wantSide));
          } else {
            this._setDraftEndpoints(wp);
          }
          this.renderWires();
        }
      });

      // Mouseup finishes pan / drag / wiring
      window.addEventListener('mouseup', (ev) => {
        if (this.panState) {
          this.panState = null;
          if (!this.spacePressed) this.stage.classList.remove('panning');
        }

        if (this.dragState) {
          const ds = this.dragState;
          ds.el.classList.remove('dragging');
          this.dragState = null;
          if (ds.moved && this.callbacks.onNodeMoved) {
            this.callbacks.onNodeMoved(ds.nodeId);
          }
        }

        if (this.wireDraft) {
          const wd = this.wireDraft;
          this.wireDraft = null;
          this.stage.classList.remove('wiring');
          this.nodesLayer.querySelectorAll('.socket-active, .socket-snap').forEach(s => {
            s.classList.remove('socket-active', 'socket-snap');
          });
          if (wd.snapTargetNodeId && wd.snapTargetNodeId !== wd.originNodeId) {
            const sourceId = wd.originSide === 'out' ? wd.originNodeId : wd.snapTargetNodeId;
            const targetId = wd.originSide === 'out' ? wd.snapTargetNodeId : wd.originNodeId;
            if (this.callbacks.onCreateEdge) {
              this.callbacks.onCreateEdge(sourceId, targetId, { clientX: ev.clientX, clientY: ev.clientY });
            }
          }
          this.renderWires();
        }
      });

      // Cursor-centered mousewheel zoom
      this.stage.addEventListener('wheel', (ev) => {
        if (ev.target.closest('.left-dock')) return;
        ev.preventDefault();
        const factor = ev.deltaY < 0 ? 1.11 : 0.90;
        this.setZoom(this.zoom * factor, ev.clientX, ev.clientY);
      }, { passive: false });

      // Double-click empty canvas -> ComfyUI Fuzzy Node Search Palette
      this.stage.addEventListener('dblclick', (ev) => {
        if (ev.target.closest('.story-node') || ev.target.closest('.left-dock') || ev.target.closest('.canvas-toolbar') || ev.target.closest('.minimap-wrap')) {
          return;
        }
        const wp = this.screenToWorld(ev.clientX, ev.clientY);
        if (this.callbacks.onOpenSearchPalette) {
          this.callbacks.onOpenSearchPalette(ev.clientX, ev.clientY, wp.x, wp.y);
        }
      });

      // Right-click canvas -> Fuzzy Node Search Palette
      this.stage.addEventListener('contextmenu', (ev) => {
        if (ev.target.closest('.left-dock') || ev.target.closest('.canvas-toolbar') || ev.target.closest('.minimap-wrap')) {
          return;
        }
        ev.preventDefault();
        const wp = this.screenToWorld(ev.clientX, ev.clientY);
        if (this.callbacks.onOpenSearchPalette) {
          this.callbacks.onOpenSearchPalette(ev.clientX, ev.clientY, wp.x, wp.y);
        }
      });

      // Drag-and-drop from left Node Library onto canvas
      this.stage.addEventListener('dragover', (ev) => {
        if (ev.dataTransfer.types.includes('text/story-node-kind')) {
          ev.preventDefault();
          ev.dataTransfer.dropEffect = 'copy';
        }
      });

      this.stage.addEventListener('drop', (ev) => {
        const kind = ev.dataTransfer.getData('text/story-node-kind');
        if (!kind) return;
        ev.preventDefault();
        const wp = this.screenToWorld(ev.clientX, ev.clientY);
        if (this.callbacks.onDropNewNode) {
          this.callbacks.onDropNewNode(kind, Math.round(wp.x - 130), Math.round(wp.y - 50));
        }
      });
    }

    _setDraftEndpoints(cursorPt) {
      const originPt = this._getSocketPoint(this.wireDraft.originNodeId, this.wireDraft.originSide);
      if (this.wireDraft.originSide === 'out') {
        this.wireDraft.fromPoint = originPt;
        this.wireDraft.toPoint = cursorPt;
      } else {
        this.wireDraft.fromPoint = cursorPt;
        this.wireDraft.toPoint = originPt;
      }
    }

    _bindMinimapEvents() {
      const cvs = this.minimapCanvas;
      if (!cvs) return;
      const panFromEvent = (ev) => {
        if (!this._minimapTransform) return;
        const r = cvs.getBoundingClientRect();
        const mx = (ev.clientX - r.left) * (cvs.width / r.width);
        const my = (ev.clientY - r.top) * (cvs.height / r.height);
        const { minX, minY, scale, offX, offY } = this._minimapTransform;
        const wx = (mx - offX) / scale + minX;
        const wy = (my - offY) / scale + minY;
        const stageRect = this.stage.getBoundingClientRect();
        this.tx = stageRect.width * 0.5 - wx * this.zoom;
        this.ty = stageRect.height * 0.5 - wy * this.zoom;
        this._updateWorldTransform();
      };

      cvs.addEventListener('mousedown', (ev) => {
        ev.stopPropagation();
        this.minimapDrag = true;
        panFromEvent(ev);
      });
      window.addEventListener('mousemove', (ev) => {
        if (this.minimapDrag) panFromEvent(ev);
      });
      window.addEventListener('mouseup', () => {
        this.minimapDrag = false;
      });
    }

    _isTyping(target) {
      if (!target) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'SUMMARY' || target.isContentEditable;
    }
  }

  global.STORY_NODE_KINDS = NODE_KIND_META;
  global.STORY_EDGE_KINDS = EDGE_KIND_META;
  global.StoryCanvas = StoryCanvas;
})(window);
