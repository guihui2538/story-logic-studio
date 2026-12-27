/**
 * Story Logic Studio — Optional OpenAI-Compatible LLM Copilot Client
 * API keys are stored strictly in browser localStorage and NEVER persisted on server disk.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'story_logic_studio_llm_v2';

  const PRESETS = {
    openai:     { baseUrl: 'https://api.openai.com/v1',     model: 'gpt-4o-mini' },
    deepseek:   { baseUrl: 'https://api.deepseek.com/v1',   model: 'deepseek-chat' },
    ollama:     { baseUrl: 'http://localhost:11434/v1',     model: 'qwen2.5:14b' },
    openrouter: { baseUrl: 'https://openrouter.ai/api/v1',  model: 'openai/gpt-4o-mini' },
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          baseUrl: parsed.baseUrl || PRESETS.openai.baseUrl,
          apiKey: parsed.apiKey || '',
          model: parsed.model || PRESETS.openai.model,
          useProxy: parsed.useProxy !== false,
        };
      }
    } catch (_) {
      // ignore storage errors
    }
    return {
      baseUrl: PRESETS.openai.baseUrl,
      apiKey: '',
      model: PRESETS.openai.model,
      useProxy: true,
    };
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        baseUrl: (settings.baseUrl || '').trim(),
        apiKey: (settings.apiKey || '').trim(),
        model: (settings.model || '').trim(),
        useProxy: Boolean(settings.useProxy),
      }));
    } catch (_) {
      // ignore
    }
  }

  function clearSettings() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      // ignore
    }
  }

  function isConfigured(settings) {
    const s = settings || loadSettings();
    if (!s.baseUrl || !s.model) return false;
    // Allow localhost Ollama without API key
    if (/localhost|127\.0\.0\.1/i.test(s.baseUrl)) return true;
    return Boolean(s.apiKey && s.apiKey.trim().length > 0);
  }

  /**
   * Robust JSON object extraction from LLM output.
   * Handles <think> blocks, multiple fenced blocks (preferring ```json),
   * and balanced-brace scanning when surrounding prose contains stray '{' / '}' or '{{SLOT}}'.
   */
  function extractJsonObject(rawText) {
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('输入内容为空，请粘贴或等待模型返回合法 JSON');
    }
    const cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    if (!cleaned) {
      throw new Error('模型输出为空（仅包含思考标签）');
    }

    const tryParseObj = (candidate) => {
      if (!candidate || typeof candidate !== 'string') return null;
      try {
        const parsed = JSON.parse(candidate.trim());
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      } catch (_) {}
      return null;
    };

    // 1. Prefer explicit ```json ... ``` fenced blocks (check all matches)
    const jsonFenceRe = /```json\s*([\s\S]*?)```/gi;
    let m;
    while ((m = jsonFenceRe.exec(cleaned)) !== null) {
      const obj = tryParseObj(m[1]);
      if (obj) return obj;
    }

    // 2. Fallback to any generic ``` ... ``` fenced blocks
    const anyFenceRe = /```(?:[a-zA-Z0-9_-]*)\s*([\s\S]*?)```/g;
    while ((m = anyFenceRe.exec(cleaned)) !== null) {
      const obj = tryParseObj(m[1]);
      if (obj) return obj;
    }

    // 3. Direct parse if entire output is clean JSON
    const direct = tryParseObj(cleaned);
    if (direct) return direct;

    // 4. Balanced string-aware brace scan (immune to stray '{{ROLE_1}}' or prose braces)
    const candidates = [];
    let i = 0;
    while (i < cleaned.length) {
      if (cleaned[i] !== '{') { i++; continue; }
      let depth = 0;
      let inStr = false;
      let escaped = false;
      let j = i;
      for (; j < cleaned.length; j++) {
        const ch = cleaned[j];
        if (inStr) {
          if (escaped) { escaped = false; }
          else if (ch === '\\') { escaped = true; }
          else if (ch === '"') { inStr = false; }
        } else {
          if (ch === '"') { inStr = true; }
          else if (ch === '{') { depth++; }
          else if (ch === '}') {
            depth--;
            if (depth === 0) {
              const slice = cleaned.slice(i, j + 1);
              const parsed = tryParseObj(slice);
              if (parsed) candidates.push(parsed);
              break;
            }
          }
        }
      }
      i = depth === 0 ? j + 1 : i + 1;
    }

    if (candidates.length) {
      // Prefer the richest JSON object (most keys / story fields)
      candidates.sort((a, b) => {
        const score = (o) => (('nodes' in o ? 10 : 0) + ('scenes' in o ? 10 : 0) + ('template_ledger' in o ? 15 : 0) + Object.keys(o).length);
        return score(b) - score(a);
      });
      return candidates[0];
    }

    throw new Error('未能从内容中提取合法 JSON 对象，请检查大括号与双引号是否完整');
  }

  /**
   * Mode A Prompt: Strict Anti-Hallucination Reverse Extraction from Raw Novel / Script Text.
   */
  function buildExtractMessages(sourceText, formatHint, existingIds) {
    const sys = [
      '你是 Story Logic Studio 的【反幻觉原文结构化反抓引擎】。',
      '请将用户提供的小说/剧本/短剧原文严格拆解为 story_ledger v2.0 JSON 片段。',
      '【严格纪律】',
      '1. 严禁把角色口述/转述当成客观事实！镜头/旁白客观呈现 → kind="Fact"(status="locked")；角色声称/供词/转述 → kind="Claim"(必须填写 speaker，status="locked")。',
      '2. 严禁自行脑补填坑！若原文因果跳跃、缺关键证物或动机断链，必须显式生成 kind="Gap"(status="open") 节点标注缺口。',
      '3. 提取 5 槽位 Scene 场景卡：order(数字时间序)、title、summary、slots:{who:[], when:"", where:"", what:[], epistemic:{learns:[{character,info_id,via}], requires:[{character,info_id,reason}], conceals:[{character,info_id}]}}、hook_or_payoff。',
      '4. 提取世界设定规则(Rule)、伏笔道具(Foreshadow)、核心疑问(Question，q_type 为 Q_goal/Q_conflict/Q_tiebreak)。',
      '5. 为每个节点打上 anchors:{who:[], when:"", where:"", what:[], theme:[]} 以便 Swanson ABC 跨场桥接。',
      '6. edges.kind 仅限: supports | attacks | contradicts | requires | undermines | learns | foreshadows | answers。',
      '7. 仅输出一个合法 JSON 对象，结构为：{"characters":[...],"scenes":[...],"nodes":[...],"edges":[...]}，不要输出解释性文字。',
    ].join('\n');

    const user = [
      `目标作品体裁偏好: ${formatHint || 'novel'}`,
      existingIds && existingIds.length ? `画布已有 ID（新生成 ID 请避免重复，如使用 EX_S1, EX_F1 等）: ${existingIds.slice(0, 30).join(', ')}` : '',
      '--- 原文开始 ---',
      sourceText.trim(),
      '--- 原文结束 ---',
    ].filter(Boolean).join('\n');

    return [
      { role: 'system', content: sys },
      { role: 'user', content: user },
    ];
  }

  /**
   * Mode B Prompt: Gate-A Forward Derivation / Gate-B Conflict Repair (strictly PENDING!).
   */
  function buildDeriveMessages(contextSummary, authorHint, ledgerSummary) {
    const sys = [
      '你是 Story Logic Studio 的【门A正向推论 / 门B冲突修复助手】。',
      '请针对用户提供的目标节点或逻辑体检问题，提出 2–3 条差异化的创意修复假设或推论路径。',
      '【严格纪律】',
      '1. 所有新生成的节点 kind 必须是 "Candidate" 或 "Hyp"，且 status 必须严格为 "pending"（等待作者在画布上点击"拍板转正"）。',
      '2. 诚实标注每条方案的 assumptions_cost: {unseeded_assumptions: 整数, coincidence_level: "low"|"medium"|"high", ooc_risk: true|false, note: "简短说明"}，禁止偷渡机械降神。',
      '3. 为每条新节点提供连接到现有节点 ID 的语义边 edges (supports/attacks/contradicts/requires/undermines/foreshadows/answers)。',
      '4. 仅输出一个合法 JSON 对象：{"nodes":[...],"edges":[...]}，不要输出多余说明。',
    ].join('\n');

    const user = [
      '【当前故事摘要与已有节点】',
      ledgerSummary,
      '',
      '【当前聚焦目标 / 冲突问题】',
      contextSummary,
      authorHint ? `\n【作者方向要求】${authorHint}` : '',
    ].filter(Boolean).join('\n');

    return [
      { role: 'system', content: sys },
      { role: 'user', content: user },
    ];
  }

  async function callChatCompletion(messages, overrideSettings) {
    const cfg = overrideSettings || loadSettings();
    if (!isConfigured(cfg)) {
      throw new Error('尚未配置 LLM API Key（或本地 Ollama 地址）。请先在「API 设置」中填写，或使用「复制提示词」离线模式。');
    }

    const payload = {
      model: cfg.model,
      messages,
      temperature: 0.35,
    };

    let resp;
    if (cfg.useProxy) {
      resp = await fetch('/api/llm/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base_url: cfg.baseUrl,
          api_key: cfg.apiKey,
          payload,
        }),
      });
    } else {
      const endpoint = cfg.baseUrl.replace(/\/+$/, '') + '/chat/completions';
      const headers = { 'Content-Type': 'application/json' };
      if (cfg.apiKey) headers['Authorization'] = `Bearer ${cfg.apiKey}`;
      resp = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
    }

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const errMsg = data.error?.message || data.error || `HTTP ${resp.status}`;
      throw new Error(`LLM 调用失败: ${errMsg}`);
    }

    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('LLM 返回结构中未找到 choices[0].message.content');
    }
    return content;
  }

  /**
   * Mode C (Token-Saving Incremental Paragraph Extraction):
   * Sends ONLY the compact graph digest + 1 newly written paragraph (zero prior prose!).
   */
  function buildIncrementalParagraphMessages(compactContext, paragraphText, paragraphId, activeSceneId) {
    const sys = [
      '你是 Story Logic Studio 的【以图代文·逐段增量节点提取器】。',
      '为了极致节约 Token，你不需要读上文全文，只需根据下方的【紧凑图谱节点摘要】和【用户刚写完的这一段】，输出本段新增的增量 JSON 补丁。',
      '【严格纪律】',
      '1. 只输出本段新产生的增量内容：{"characters":[...],"scenes":[...],"nodes":[...],"edges":[...]}（无新增的数组可为空）。',
      '2. 绝对不要重复创建图谱摘要里已存在的节点！若本段内容与已有节点构成支持、矛盾、伏笔回收、戳穿谎言或回答疑问，请在 edges 中直接引用已有节点 ID！',
      '3. 角色台词/否认/转述一律用 kind="Claim"（填 speaker），客观发生的事用 kind="Fact"，关键道具/异常细节用 kind="Foreshadow"，世界规则用 kind="Rule"，悬念疑问用 kind="Question"。',
      '4. 必须填写 anchors:{who:[], when:"", where:"", what:[], theme:[]}，并将新增节点的 source_ref 设为本段编号。',
      '5. 仅输出合法 JSON 对象，不要输出多余说明。',
    ].join('\n');

    const user = [
      '【现有紧凑图谱摘要（不含长篇上文）】',
      compactContext || '(空画布)',
      '',
      activeSceneId ? `当前活跃场景 ID: ${activeSceneId}` : '',
      `【新写段落 ${paragraphId || 'P01'}】`,
      paragraphText.trim(),
    ].filter(Boolean).join('\n');

    return [
      { role: 'system', content: sys },
      { role: 'user', content: user },
    ];
  }

  /**
   * Mode D (Persistent Docked Side AI Assistant):
   * Sends ONLY the compact graph context + recent chat turns + user query.
   * Replies with concise Chinese guidance AND optional ```json patch block for 1-click canvas add!
   */
  function buildSideChatMessages(compactContext, recentHistory, userPrompt) {
    const sys = [
      '你是 Story Logic Studio 的【常驻侧边叙事逻辑助手】。',
      '你只阅读精简的【紧凑图谱节点摘要】（无需长篇原文），帮作者构思下一段、修复穿帮/吃书、回收伏笔或做侦探挑刺。',
      '【回复规范】',
      '1. 用清晰、有条理的中文直接给可落地建议（200~400字以内，少讲学术黑话）。',
      '2. 如果你的建议包含可以上画布的新节点/连线/假设，请在回复末尾附上一个 ```json 代码块，格式为：',
      '   {"scenes":[], "nodes":[{"id":"C_new1","kind":"Candidate","status":"pending","title":"...","text":"...","anchors":{"who":[],"what":[],"theme":[]}}], "edges":[{"source":"...","target":"...","kind":"supports","note":"..."}]}',
      '3. 所有你新提出的推论/修复假设节点必须用 kind="Candidate" 或 "Hyp" 且 status="pending"，让作者在画布拍板转正！',
      '4. 连线请优先引用图谱摘要里已有的真实节点 ID。',
    ].join('\n');

    const msgs = [
      { role: 'system', content: `${sys}\n\n【当前紧凑图谱上下文】\n${compactContext || '(空画布)'}` },
    ];
    for (const turn of (recentHistory || []).slice(-4)) {
      if (turn.role === 'user' || turn.role === 'assistant') {
        msgs.push({ role: turn.role, content: String(turn.content || '').slice(0, 1200) });
      }
    }
    msgs.push({ role: 'user', content: userPrompt.trim() });
    return msgs;
  }

  /**
   * Mode E (Article Structural Deconstruction -> Reusable Entity-Invariant Blueprint JSON v1.0)
   */
  function buildDeconstructBlueprintMessages(articleText, name, fmt, genre, sourceWork, tags) {
    const sys = [
      '你是 Story Logic Studio 的【好文章架构脱敏拆解师】。',
      '请将用户粘贴的好文章/小说章节/短剧剧本，抽离出可复用的故事骨架 Blueprint JSON v1.0（Entity Invariance 实体脱敏）。',
      '【严格纪律】',
      '1. 将具体人名替换为 {{ROLE_1}}, {{ROLE_2}}...；关键地点替换为 {{LOC_1}}, {{LOC_2}}...；关键伏笔道具替换为 {{PROP_1}}, {{PROP_2}}...。',
      '2. 保留完整的叙事拓扑：5 槽位 scenes（含时间顺序与 epistemic learns/requires）、8 类 nodes（Fact/Claim/Rule/Foreshadow/Question/Hyp 等）和语义 edges（supports/attacks/contradicts/requires/undermines/foreshadows/answers）。',
      '3. 输出唯一合法 JSON 对象：',
      '   {"blueprint_version":"1.0","name":"...","format":"novel|short_drama|screenplay|mystery_script","genre":"...","source_work":"...","description":"一句话概括这套结构为什么精彩","tags":[...],"slots":{"roles":[{"key":"ROLE_1","label":"主角/侦探","role":"protagonist","default_value":"原角色名","hint":"人物定位"}],"locations":[{"key":"LOC_1","label":"主舞台","default_value":"原地点"}],"props":[{"key":"PROP_1","label":"关键伏笔物","default_value":"原道具"}]},"template_ledger":{"schema_version":"2.0","meta":{"title":"{{STORY_TITLE}}","format":"..."},"characters":[...],"scenes":[...],"nodes":[...],"edges":[...]}}',
      '4. 仅输出 JSON 对象，不要输出任何额外解释。',
    ].join('\n');

    const user = [
      `模版名称: ${name || '自定义文章结构模版'}`,
      `体裁: ${fmt || 'novel'} | 题材: ${genre || '通用'} | 来源参考: ${sourceWork || '用户原文'}`,
      tags && tags.length ? `标签: ${tags.join(', ')}` : '',
      '--- 好文章原文开始 ---',
      articleText.trim(),
      '--- 好文章原文结束 ---',
    ].filter(Boolean).join('\n');

    return [
      { role: 'system', content: sys },
      { role: 'user', content: user },
    ];
  }

  /**
   * Mode F (Adapt Instantiated Blueprint to New Genre / Premise while preserving structure)
   */
  function buildAdaptBlueprintMessages(instantiatedLedger, newTitle, newLogline) {
    const sys = [
      '你是 Story Logic Studio 的【模版新题材改写助手】。',
      '请在**完全保留原有节点 ID、场景 ID、连线关系（edges）和节点类型（kind）**的前提下，把每个场景和节点的 title/text/summary 改写为更贴合新标题与新梗概的剧情细节。',
      '仅输出更新后的合法 story_ledger JSON 对象（包含 meta, characters, scenes, nodes, edges），不要增删节点 ID。',
    ].join('\n');

    const user = [
      `新故事标题: ${newTitle || ''}`,
      `新故事梗概/题材要求: ${newLogline || ''}`,
      '--- 待改写骨架 JSON ---',
      JSON.stringify({
        meta: instantiatedLedger.meta,
        characters: instantiatedLedger.characters,
        scenes: instantiatedLedger.scenes,
        nodes: instantiatedLedger.nodes,
        edges: instantiatedLedger.edges,
      }),
    ].join('\n');

    return [
      { role: 'system', content: sys },
      { role: 'user', content: user },
    ];
  }

  global.StoryLLM = {
    PRESETS,
    loadSettings,
    saveSettings,
    clearSettings,
    isConfigured,
    extractJsonObject,
    buildExtractMessages,
    buildDeriveMessages,
    buildIncrementalParagraphMessages,
    buildSideChatMessages,
    buildDeconstructBlueprintMessages,
    buildAdaptBlueprintMessages,
    callChatCompletion,
  };
})(window);
