(() => {
  'use strict';

  const N8N_WEBHOOK_URL = 'https://teamdable.app.n8n.cloud/webhook/jira/brief';
  const SCRIPT_VERSION = 1;
  const BTN_ID = '__tm_jira_ai_brief_btn__';
  const MODAL_ID = '__tm_jira_ai_brief_modal__';
  const STYLE_ID = '__tm_jira_ai_brief_style__';

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (e) {
      return dateStr;
    }
  }

  function getIssueKeyFromUrl() {
    const m = location.pathname.match(/\/browse\/([A-Z][A-Z0-9_]+-\d+)/);
    return m ? m[1] : null;
  }

  function getIssueUrl() {
    return location.origin + location.pathname;
  }

  function cacheKey(issueKey) {
    return `jiraAiBrief::v${SCRIPT_VERSION}::${location.host}::${issueKey}`;
  }

  function readCache(issueKey) {
    try {
      const raw = localStorage.getItem(cacheKey(issueKey));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== SCRIPT_VERSION) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function writeCache(issueKey, data) {
    try {
      localStorage.setItem(cacheKey(issueKey), JSON.stringify(data));
    } catch (e) {
      console.warn('[Jira AI Brief] Failed to write cache:', e);
    }
  }

  function deleteCache(issueKey) {
    try {
      localStorage.removeItem(cacheKey(issueKey));
    } catch (e) {}
  }

  function safeJsonParse(raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  function injectStyleOnce() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: none;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans KR", Arial, sans-serif;
        overflow: hidden;
      }
      #${MODAL_ID}[data-open="true"] { display: block; }
      body.tm-modal-open { overflow: hidden; }

      #${MODAL_ID} .tm-backdrop {
        position: absolute; inset: 0;
        background: rgba(0,0,0,0.3);
      }
      #${MODAL_ID} .tm-panel {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: min(980px, 92vw);
        max-height: 90vh;
        background: #ffffff;
        color: #1f2937;
        border: 1px solid rgba(0,0,0,0.1);
        border-radius: 14px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.15);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      #${MODAL_ID} .tm-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 16px;
        background: #f9fafb;
        border-bottom: 1px solid rgba(0,0,0,0.08);
        flex-shrink: 0;
      }
      #${MODAL_ID} .tm-title {
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.2px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #111827;
      }
      #${MODAL_ID} .tm-meta {
        font-size: 12px;
        opacity: 0.7;
        font-weight: 500;
        color: #6b7280;
      }
      #${MODAL_ID} .tm-actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      #${MODAL_ID} .tm-btn {
        appearance: none;
        border: 1px solid rgba(0,0,0,0.12);
        background: #ffffff;
        color: #374151;
        padding: 6px 10px;
        border-radius: 10px;
        font-size: 12px;
        cursor: pointer;
        transition: all 0.2s;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        outline: none;
      }
      #${MODAL_ID} .tm-btn:focus {
        outline: none;
      }
      #${MODAL_ID} .tm-btn svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .tm-btn:hover {
        background: #f3f4f6;
        border-color: rgba(0,0,0,0.2);
      }
      #${MODAL_ID} .tm-btn.tm-primary {
        border-color: #10b981;
        background: #d1fae5;
        color: #065f46;
      }
      #${MODAL_ID} .tm-btn.tm-primary:hover {
        background: #a7f3d0;
      }
      #${MODAL_ID} .tm-btn.tm-danger {
        border-color: #ef4444;
        background: #fee2e2;
        color: #991b1b;
      }
      #${MODAL_ID} .tm-btn.tm-danger:hover {
        background: #fecaca;
      }

      #${MODAL_ID} .tm-body {
        padding: 14px 16px 16px;
        overflow-y: auto;
        overflow-x: hidden;
        flex: 1;
        min-height: 0;
        background: #ffffff;
      }
      #${MODAL_ID} .tm-section {
        margin-bottom: 14px;
      }
      #${MODAL_ID} .tm-section:last-child {
        margin-bottom: 0;
      }
      #${MODAL_ID} .tm-section h3 {
        margin: 0 0 3px 3px;
        font-size: 13px;
        color: #111827;
        font-weight: 600;
      }
      #${MODAL_ID} .tm-pre {
        white-space: pre-wrap;
        word-break: break-word;
        background: #f9fafb;
        border: 1px solid rgba(0,0,0,0.08);
        border-radius: 12px;
        padding: 12px;
        font-size: 12px;
        line-height: 1.6;
        margin: 0;
        color: #1f2937;
      }
      #${MODAL_ID} .tm-markdown {
        background: #f9fafb;
        border: 1px solid rgba(0,0,0,0.08);
        border-radius: 12px;
        padding: 10px 13px;
        font-size: 12px;
        line-height: 1.6;
        color: #1f2937;
      }
      #${MODAL_ID} .tm-markdown h1, #${MODAL_ID} .tm-markdown h2, #${MODAL_ID} .tm-markdown h3 {
        margin: 8px 0 4px 0;
        font-weight: 600;
        color: #111827;
      }
      #${MODAL_ID} .tm-markdown h1 { font-size: 16px; }
      #${MODAL_ID} .tm-markdown h2 { font-size: 14px; }
      #${MODAL_ID} .tm-markdown h3 { font-size: 13px; }
      #${MODAL_ID} .tm-markdown p { margin: 4px 0; }
      #${MODAL_ID} .tm-markdown ul { margin: 4px 0; padding-left: 20px; }
      #${MODAL_ID} .tm-markdown li { margin: 2px 0; }
      #${MODAL_ID} .tm-markdown code {
        background: rgba(0,0,0,0.06);
        padding: 2px 4px;
        border-radius: 3px;
        font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
        font-size: 11px;
      }
      #${MODAL_ID} .tm-markdown .tm-code-block {
        background: #1f2937;
        color: #f9fafb;
        padding: 12px;
        border-radius: 6px;
        overflow-x: auto;
        margin: 8px 0;
      }
      #${MODAL_ID} .tm-markdown .tm-code-block code {
        background: transparent;
        padding: 0;
        color: inherit;
      }
      #${MODAL_ID} .tm-markdown a {
        color: #2563eb;
        text-decoration: none;
      }
      #${MODAL_ID} .tm-markdown a:hover {
        text-decoration: underline;
      }
      #${MODAL_ID} .tm-markdown strong {
        font-weight: 600;
        color: #111827;
      }
      #${MODAL_ID} .tm-markdown em {
        font-style: italic;
      }
      #${MODAL_ID} .tm-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      @media (max-width: 860px) {
        #${MODAL_ID} .tm-grid { grid-template-columns: 1fr; }
      }
      #${MODAL_ID} .tm-status {
        font-size: 12px;
        color: #6b7280;
        margin-bottom: 12px;
        background: #f9fafb;
        border: 1px solid rgba(0,0,0,0.08);
        border-radius: 12px;
        padding: 10px 13px;
      }
      #${MODAL_ID} .tm-error {
        color: #dc2626;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureModal() {
    injectStyleOnce();
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.innerHTML = `
      <div class="tm-backdrop"></div>
      <div class="tm-panel">
        <div class="tm-header">
          <div class="tm-title">
            <span>AI 요약 리포트</span>
            <span id="tmIssueKey" class="tm-meta"></span>
            <span id="tmCacheMeta" class="tm-meta"></span>
          </div>
          <div class="tm-actions">
            <button id="tmCopyAll" class="tm-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              전체 복사
            </button>
            <button id="tmForceRefresh" class="tm-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              재요청
            </button>
          </div>
        </div>
        <div class="tm-body">
          <div id="tmStatus" class="tm-status"></div>
          <div class="tm-section">
            <h3>✅ 요약</h3>
            <div id="tmSummary"></div>
          </div>
          <div class="tm-section">
            <h3>✅ 체크리스트</h3>
            <div id="tmChecklist"></div>
          </div>
          <div class="tm-section">
            <h3>✅ 브랜치명 추천</h3>
            <div id="tmBranch"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const backdrop = modal.querySelector('.tm-backdrop');
    if (backdrop) backdrop.addEventListener('click', closeModal);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.getAttribute('data-open') === 'true')
        closeModal();
    });

    return modal;
  }

  function openModal() {
    const modal = ensureModal();
    modal.setAttribute('data-open', 'true');
    document.body.classList.add('tm-modal-open');
  }

  function closeModal() {
    const modal = ensureModal();
    modal.setAttribute('data-open', 'false');
    document.body.classList.remove('tm-modal-open');
  }

  function setStatus(text, isError = false) {
    const el = document.getElementById('tmStatus');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('tm-error', !!isError);
  }

  function parseChecklistSections(md) {
    const text = (md || '').replace(/\r\n/g, '\n').trim();
    if (!text) return [];

    const lines = text.split('\n');
    // items: (string | { title: string, items: string[] })[] — 단일 항목이거나 하위 항목이 있는 그룹
    const items = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const topLevel = line.match(/^- (.+)$/);
      const indented = line.match(/^\s{2,}- (.+)$/);

      if (topLevel) {
        const content = topLevel[1].trim();
        // 다음에 들여쓴 - 가 연속으로 오면 이 줄은 "제목", 그 다음들은 하위 항목
        const subItems = [];
        let j = i + 1;
        while (j < lines.length && lines[j].match(/^\s{2,}- (.+)$/)) {
          const m = lines[j].match(/^\s{2,}- (.+)$/);
          subItems.push(m[1].trim());
          j++;
        }
        if (subItems.length > 0) {
          items.push({ title: content, items: subItems });
          i = j;
        } else {
          items.push(content);
          i++;
        }
      } else if (indented) {
        // 상위 없이 들여쓴 줄만 있으면 그냥 최상위 항목으로 처리
        items.push(indented[1].trim());
        i++;
      } else {
        i++;
      }
    }

    if (items.length === 0) return [];
    return [{ title: 'Checklist', items }];
  }

  function simpleMarkdownToHtml(md) {
    if (!md) return '';
    let html = md;

    // 코드 블록 (```...```) - 먼저 처리하여 내부 내용 보호
    html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
      const escaped = code
        .trim()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<pre class="tm-code-block"><code>${escaped}</code></pre>`;
    });

    // 인라인 코드 (`...`) - 강조(_)보다 먼저 처리하고, 내부 < > _ 이스케이프해 깨지지 않게 함
    html = html.replace(/`([^`]+)`/g, (_, codeContent) => {
      const escaped = codeContent
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/_/g, '&#95;');
      return `<code class="tm-inline-code">${escaped}</code>`;
    });

    // 코드 블록 밖의 raw HTML(예: <meta>, <link>)을 이스케이프해 문자 그대로 보이게 함
    html = html.replace(/<(meta|link)\s[^>]*>/gi, (tag) =>
      tag.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    );

    // 링크 [text](url)
    html = html.replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>',
    );

    // 강조 **text** 또는 __text__
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');

    // 기울임 *text* 또는 _text_ (강조가 아닌 경우만, 리스트 마커와 구분)
    html = html.replace(/\*([^*\n]+?)\*/g, (match, content) => {
      // 이미 처리된 강조나 코드 블록 내부가 아니고, 리스트 마커가 아닌 경우
      if (match.includes('<strong>') || match.includes('<code>')) return match;
      return `<em>${content}</em>`;
    });
    html = html.replace(/_([^_\n]+?)_/g, (match, content) => {
      // 이미 처리된 강조나 코드 블록 내부가 아니고, 리스트 마커가 아닌 경우
      if (match.includes('<strong>') || match.includes('<code>')) return match;
      return `<em>${content}</em>`;
    });

    // 제목 (# ## ###)
    html = html.replace(/^### (.*$)/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');

    // 리스트 처리: 연속된 리스트 항목을 하나의 <ul>로 묶기
    const lines = html.split('\n');
    const result = [];
    let inList = false;
    let listItems = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const listMatch = line.match(/^[\s]*[-*] (.+)$/);

      if (listMatch) {
        if (!inList) {
          inList = true;
          listItems = [];
        }
        listItems.push(`<li>${listMatch[1]}</li>`);
      } else {
        if (inList) {
          result.push(`<ul>${listItems.join('')}</ul>`);
          listItems = [];
          inList = false;
        }
        result.push(line);
      }
    }

    if (inList) {
      result.push(`<ul>${listItems.join('')}</ul>`);
    }

    html = result.join('\n');

    // 줄바꿈 처리: 빈 줄만 단락 구분으로 처리, 일반 줄바꿈은 공백으로 처리
    // 먼저 블록 요소(제목, 리스트, 코드 블록) 주변의 줄바꿈을 보호
    html = html.replace(/\n\n+/g, '\n\n'); // 여러 빈 줄을 하나로 정리

    // 블록 요소 앞뒤의 줄바꿈을 임시 마커로 변경
    html = html.replace(/\n+(<[h|u|o|p])/g, '___BLOCK_START___$1');
    html = html.replace(/(<\/[h|u|o|p]>)+\n+/g, '$1___BLOCK_END___');

    // 빈 줄(두 개 이상의 줄바꿈)만 단락 구분으로 변환
    html = html.replace(/\n\n/g, '___PARAGRAPH_BREAK___');

    // 나머지 단일 줄바꿈은 공백으로 변환 (일반 텍스트 라인 연결)
    html = html.replace(/\n/g, ' ');

    // 단락 구분을 </p><p>로 변환
    html = html.replace(/___PARAGRAPH_BREAK___/g, '</p><p>');

    // 블록 요소 마커 제거
    html = html.replace(/___BLOCK_START___/g, '');
    html = html.replace(/___BLOCK_END___/g, '');

    // 전체를 <p>로 감싸기
    html = '<p>' + html + '</p>';

    // 빈 p 태그 정리 및 블록 요소 정리
    html = html.replace(/<p><\/p>/g, '');
    html = html.replace(/<p>(<[h|u|o|p])/g, '$1');
    html = html.replace(/(<\/[h|u|o|p]>)<\/p>/g, '$1');
    html = html.replace(/\s+(<[h|u|o|p])/g, '$1');
    html = html.replace(/(<\/[h|u|o|p]>)\s+/g, '$1');

    // 연속된 공백 정리
    html = html.replace(/\s+/g, ' ');
    html = html.replace(/<p>\s+/g, '<p>');
    html = html.replace(/\s+<\/p>/g, '</p>');

    return html;
  }

  function renderChecklist(md) {
    const container = document.getElementById('tmChecklist');
    if (!container) return;

    container.innerHTML = '';

    const sections = parseChecklistSections(md);
    if (!sections.length) {
      const empty = document.createElement('div');
      empty.className = 'tm-markdown';
      empty.innerHTML = simpleMarkdownToHtml(md) || '<p>(없음)</p>';
      container.appendChild(empty);
      return;
    }

    const content = document.createElement('div');
    content.className = 'tm-markdown';

    const section = sections[0];
    const lis = section.items.map((item) => {
      if (typeof item === 'string') {
        return '<li>' + simpleMarkdownToHtml(item) + '</li>';
      }
      const subLis = item.items
        .map((sub) => '<li>' + simpleMarkdownToHtml(sub) + '</li>')
        .join('');
      return (
        '<li>' +
        simpleMarkdownToHtml(item.title) +
        '<ul>' +
        subLis +
        '</ul></li>'
      );
    });

    content.innerHTML =
      '<h3>' + section.title + '</h3><ul>' + lis.join('') + '</ul>';
    container.appendChild(content);
  }

  function renderResult(payload) {
    const summaryEl = document.getElementById('tmSummary');
    const branchEl = document.getElementById('tmBranch');

    const summaryParts = [];
    if (payload.summaryMd) summaryParts.push(payload.summaryMd);
    if (payload.decisionsMd)
      summaryParts.push('\n## Decisions\n' + payload.decisionsMd);
    if (payload.openQuestionsMd)
      summaryParts.push('\n## Open Questions\n' + payload.openQuestionsMd);

    if (summaryEl) {
      const summaryMd = summaryParts.join('\n').trim() || '(없음)';
      summaryEl.innerHTML = '';
      const markdownDiv = document.createElement('div');
      markdownDiv.className = 'tm-markdown';
      markdownDiv.innerHTML = simpleMarkdownToHtml(summaryMd);
      summaryEl.appendChild(markdownDiv);
    }

    renderChecklist(payload.checklistMd);

    const branches = payload.branchNames || [];
    if (branchEl) {
      branchEl.innerHTML = '';
      const branchMd = branches.length
        ? branches.map((x) => `- ${x}`).join('\n')
        : '(없음)';
      const markdownDiv = document.createElement('div');
      markdownDiv.className = 'tm-markdown';
      markdownDiv.innerHTML = simpleMarkdownToHtml(branchMd);
      branchEl.appendChild(markdownDiv);
    }
  }

  function setHeaderMeta(issueKey, cacheInfo) {
    const issueKeyEl = document.getElementById('tmIssueKey');
    const cacheMetaEl = document.getElementById('tmCacheMeta');
    if (issueKeyEl) issueKeyEl.textContent = issueKey ? `#${issueKey}` : '';
    if (cacheMetaEl) {
      if (!cacheInfo) {
        cacheMetaEl.textContent = '';
      } else {
        const { createdAt, mode } = cacheInfo;
        const formattedDate = formatDate(createdAt);
        cacheMetaEl.textContent = `${mode} • ${formattedDate}`;
      }
    }
  }

  function getRenderedAllText() {
    const getText = (id) =>
      (document.getElementById(id)?.textContent || '').trim();
    const checklistText = (
      document.getElementById('tmChecklist')?.innerText || ''
    ).trim();

    return [
      getText('tmIssueKey'),
      '',
      '## 요약',
      getText('tmSummary'),
      '',
      '## 체크리스트',
      checklistText || '(없음)',
      '',
      '## Branch',
      getText('tmBranch'),
    ].join('\n');
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('클립보드에 복사했습니다.');
    } catch (e) {
      setStatus('복사 실패: 브라우저 권한/정책을 확인하세요.', true);
    }
  }

  function callN8nWebhook({ issueKey, issueUrl, force }) {
    return new Promise((resolve, reject) => {
      if (!N8N_WEBHOOK_URL || N8N_WEBHOOK_URL.includes('YOUR_N8N_DOMAIN')) {
        reject(new Error('N8N_WEBHOOK_URL을 설정하세요.'));
        return;
      }

      const body = {
        issueKey,
        issueUrl,
        force: !!force,
        client: {
          ua: navigator.userAgent,
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown',
        },
      };

      GM_xmlhttpRequest({
        method: 'POST',
        url: N8N_WEBHOOK_URL,
        headers: { 'Content-Type': 'application/json' },
        data: JSON.stringify(body),
        timeout: 60_000,
        onload: (res) => {
          if (res.status < 200 || res.status >= 300) {
            reject(
              new Error(
                `HTTP ${res.status}: ${res.responseText?.slice(0, 200) || ''}`,
              ),
            );
            return;
          }
          const json = safeJsonParse(res.responseText);
          if (!json) {
            reject(new Error('응답 JSON 파싱 실패'));
            return;
          }
          resolve(json);
        },
        ontimeout: () => reject(new Error('요청 타임아웃')),
        onerror: () =>
          reject(new Error('요청 실패: 네트워크/CORS/접근 정책 확인')),
      });
    });
  }

  function findReasonableHeaderMount() {
    const candidates = [
      '[data-testid="issue.views.issue-base.foundation.summary.heading-wrapper"]',
      '[data-testid="issue.views.issue-base.foundation.breadcrumbs.breadcrumbs-wrapper"]',
      '[data-testid="issue.views.issue-base.foundation.summary.header"]',
      'header[role="banner"]',
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function createButton({ fixed }) {
    const btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.textContent = 'AI 요약';
    btn.addEventListener('click', onClickAiButton);

    btn.style.cssText = `
    padding: 6px 10px;
    border-radius: 10px;
    border: 1px solid rgba(0,0,0,0.15);
    background: #ffffff;
    color: #374151;
    cursor: pointer;
    font-size: 12px;
    font-weight: 700;
  `;

    if (fixed) {
      btn.style.cssText += `
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 999999;
      background: #ffffff;
      color: #111827;
      border: 1px solid rgba(0,0,0,0.15);
      box-shadow: 0 12px 30px rgba(0,0,0,0.15);
    `;
    } else {
      btn.style.cssText += `margin-left: 8px;`;
    }

    return btn;
  }

  async function injectButtonWhenReady() {
    const issueKey = getIssueKeyFromUrl();
    if (!issueKey) return;

    const existing = document.getElementById(BTN_ID);
    if (existing) {
      if (existing.dataset.issueKey === issueKey) return;
      existing.remove();
    }

    const mount = findReasonableHeaderMount();
    if (mount) {
      const btn = createButton({ fixed: false });
      btn.dataset.issueKey = issueKey;
      mount.appendChild(btn);
      return;
    }

    const btn = createButton({ fixed: true });
    btn.dataset.issueKey = issueKey;
    document.body.appendChild(btn);
  }

  async function onClickAiButton() {
    const issueKey = getIssueKeyFromUrl();
    if (!issueKey) {
      alert('이슈 키를 찾지 못했습니다. /browse/ABC-123 형태인지 확인하세요.');
      return;
    }

    openModal();
    setHeaderMeta(issueKey, null);

    const modal = ensureModal();
    const copyBtn = modal.querySelector('#tmCopyAll');
    const forceRefreshBtn = modal.querySelector('#tmForceRefresh');

    if (copyBtn) copyBtn.onclick = () => copyToClipboard(getRenderedAllText());
    if (forceRefreshBtn)
      forceRefreshBtn.onclick = () => fetchAndRender({ issueKey, force: true });

    const cached = readCache(issueKey);
    if (cached?.result) {
      setHeaderMeta(issueKey, { createdAt: cached.createdAt, mode: 'CACHE' });
      setStatus('캐시된 결과를 표시 중입니다.');
      renderResult(cached.result);
      return;
    }

    await fetchAndRender({ issueKey, force: false });
  }

  async function fetchAndRender({ issueKey, force }) {
    const issueUrl = getIssueUrl();

    setHeaderMeta(issueKey, {
      createdAt: force ? 'force refresh…' : 'generating…',
      mode: force ? 'REFRESH' : 'NEW',
    });
    setStatus(force ? '재요청 중…' : '생성 중…');

    try {
      const res = await callN8nWebhook({ issueKey, issueUrl, force });
      const result = res?.[0]?.result ?? res;

      if (
        !result ||
        !result.summaryMd ||
        !result.checklistMd ||
        !result.branchNames?.length ||
        !result.openQuestionsMd
      ) {
        throw new Error(
          '응답 포맷이 예상과 다릅니다. (summaryMd/checklistMd/branchNames 확인)',
        );
      }

      const cachePayload = {
        version: SCRIPT_VERSION,
        issueKey,
        createdAt: nowIso(),
        result,
      };

      writeCache(issueKey, cachePayload);

      setHeaderMeta(issueKey, {
        createdAt: cachePayload.createdAt,
        mode: force ? 'REFRESHED' : 'CREATED',
      });
      setStatus(
        force
          ? '재요청 완료. 결과를 갱신했습니다.'
          : '생성 완료. 결과를 로컬에 저장했습니다.',
      );
      renderResult(result);
    } catch (e) {
      setStatus(`에러: ${e?.message || String(e)}`, true);
    }
  }

  async function boot() {
    await injectButtonWhenReady();

    const obs = new MutationObserver(() => injectButtonWhenReady());
    obs.observe(document.documentElement, { childList: true, subtree: true });

    let lastHref = location.href;
    setInterval(async () => {
      if (location.href !== lastHref) {
        lastHref = location.href;
        await sleep(400);
        await injectButtonWhenReady();
      }
    }, 800);
  }

  boot();
})();
