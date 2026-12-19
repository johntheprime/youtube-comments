// content.js
function initCrawler() {
    // 创建 UI 容器；样式放在 Shadow DOM 中，避免影响 YouTube 原页面
    const container = document.createElement('div');
    container.id = 'youtube-comment-downloader';
    const shadow = container.attachShadow({ mode: 'open' });

    // 添加样式（仅作用于 Shadow DOM 内部）
    const style = document.createElement('style');
    style.textContent = `
        :host {
            position: fixed;
            bottom: 20px;
            right: 45px;
            z-index: 9999;
            display: block;
            background: #ffffff !important;
            background-color: #ffffff !important;
            border: 1px solid #e7e7e7;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            padding: 0;
            width: 300px;
            font-family: 'Microsoft YaHei', sans-serif;
            overflow: hidden;
            transition: box-shadow 0.2s ease;
        }
        /* 折叠状态：只显示一个圆形logo，不再占据横向空间 */
        :host(:not(.expanded)) {
            width: 48px;
            height: 48px;
            border: none;
            border-radius: 50%;
            box-shadow: 0 2px 12px rgba(0,0,0,0.25);
        }
        :host(:not(.expanded)):hover {
            box-shadow: 0 4px 16px rgba(255,0,0,0.45);
        }
        :host(:not(.expanded)) .crawler-header {
            height: 48px;
            padding: 0;
            justify-content: center;
            background: #ff0000;
            border-bottom: none;
            border-radius: 50%;
        }
        :host(:not(.expanded)) .crawler-title,
        :host(:not(.expanded)) .crawler-toggle {
            display: none;
        }
        :host(:not(.expanded)) .crawler-logo svg {
            width: 26px;
            height: 26px;
            fill: #fff;
        }
        .crawler-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            padding: 10px 15px;
            background: #f5f5f5;
            background-color: #f5f5f5;
            cursor: pointer;
            border-bottom: 1px solid #eee;
        }
        .crawler-logo {
            display: flex;
            align-items: center;
        }
        .crawler-logo svg {
            width: 20px;
            height: 20px;
            fill: #ff0000;
        }
        .crawler-title {
            flex: 1;
            font-size: 16px;
            font-weight: bold;
            color: #ff0000;
        }
        .crawler-toggle {
            font-size: 18px;
            color: #999;
            transition: transform 0.3s;
        }
        .crawler-body {
            padding: 15px;
            display: none;
            background: #ffffff;
        }
        .crawler-stats {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: #666;
            margin-bottom: 10px;
        }
        .crawler-options {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            font-size: 12px;
            color: #666;
            margin-bottom: 10px;
        }
        .crawler-options label {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            cursor: pointer;
        }
        .crawler-options select {
            font-size: 12px;
            color: #333;
            border: 1px solid #ddd;
            border-radius: 4px;
            padding: 2px 4px;
            background: #fff;
        }
        .crawler-buttons {
            display: flex;
            gap: 10px;
            margin-bottom: 10px;
        }
        .crawler-btn {
            flex: 1;
            padding: 8px 0;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            transition: all 0.2s;
        }
        .crawler-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .btn-start {
            background: #ff0000;
            color: white;
        }
        .btn-start:hover:not(:disabled) {
            background: #cc0000;
        }
        .btn-pause {
            background: #ff0000;
            color: white;
        }
        .btn-pause:hover:not(:disabled) {
            background: #cc0000;
        }
        /* 继续按钮样式 */
        .btn-continue {
            background: #f59b15;
            color: white;
        }
        .btn-continue:hover:not(:disabled) {
            background: #db7611;
        }
        .crawler-log {
            max-height: 150px;
            overflow-y: auto;
            font-size: 12px;
            color: #666;
            border: 1px solid #eee;
            border-radius: 4px;
            padding: 8px;
            background: #fafafa;
        }
        .log-entry {
            margin-bottom: 4px;
            line-height: 1.4;
            word-break: break-word;
        }
        .log-time {
            color: #999;
            margin-right: 5px;
        }
        .log-error {
            color: #ff4d4f;
        }
        .log-warning {
            color: #faad14;
        }
        :host(.expanded) .crawler-toggle {
            transform: rotate(180deg);
        }
        :host(.expanded) .crawler-body {
            display: block;
            animation: crawlerFadeIn 0.18s ease;
        }
        @keyframes crawlerFadeIn {
            from { opacity: 0; transform: translateY(4px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    shadow.appendChild(style);

    // 创建UI容器（内容放在 Shadow DOM 中，不与原页面 DOM/样式互相污染）
    const template = document.createElement('template');
    template.innerHTML = `
        <div class="crawler-header" title="YouTube Comments Downloader">
            <div class="crawler-logo" aria-hidden="true">
                <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M23 12s0-3.9-.5-5.7c-.3-1-1.1-1.8-2.1-2.1C18.6 3.7 12 3.7 12 3.7s-6.6 0-8.4.5c-1 .3-1.8 1.1-2.1 2.1C1 8.1 1 12 1 12s0 3.9.5 5.7c.3 1 1.1 1.8 2.1 2.1 1.8.5 8.4.5 8.4.5s6.6 0 8.4-.5c1-.3 1.8-1.1 2.1-2.1.5-1.8.5-5.7.5-5.7zM9.7 15.5V8.5l5.8 3.5-5.8 3.5z"/></svg>
            </div>
            <div class="crawler-title">YouTube Comments Downloader</div>
            <div class="crawler-toggle">▼</div>
        </div>
        <div class="crawler-body">
            <div class="crawler-stats">
                <span>Downloaded: <span id="crawled-count">0</span></span>
                <span>Status: <span id="crawler-status">Ready</span></span>
            </div>
            <div class="crawler-options">
                <label><input type="checkbox" id="include-replies" checked> Include replies</label>
                <label><input type="checkbox" id="print-friendly"> Black &amp; white</label>
                <label>Sort:
                    <select id="sort-order">
                        <option value="likes" selected>Likes: most first</option>
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="likes-asc">Likes: fewest first</option>
                        <option value="default">API order</option>
                    </select>
                </label>
            </div>
            <div class="crawler-buttons">
                <button class="crawler-btn btn-start" id="start-crawl">Start &amp; Export</button>
                <button class="crawler-btn btn-pause" id="pause-crawl" disabled>Pause</button>
            </div>
            <div class="crawler-log" id="crawler-log"></div>
        </div>
    `;
    shadow.appendChild(template.content.cloneNode(true));
    document.body.appendChild(container);

    // 获取UI元素（从 Shadow DOM 中查找）
    const header = shadow.querySelector('.crawler-header');
    const startBtn = shadow.querySelector('#start-crawl');
    const pauseBtn = shadow.querySelector('#pause-crawl');
    const includeRepliesBox = shadow.querySelector('#include-replies');
    const printFriendlyBox = shadow.querySelector('#print-friendly');
    const sortSelect = shadow.querySelector('#sort-order');
    const crawledCount = shadow.querySelector('#crawled-count');
    const crawlerStatus = shadow.querySelector('#crawler-status');
    const crawlerLog = shadow.querySelector('#crawler-log');

    // 折叠/展开功能
    let isExpanded = false;
    function togglePanel() {
        isExpanded = !isExpanded;
        if (isExpanded) {
            container.classList.add('expanded');
        } else {
            container.classList.remove('expanded');
        }
    }
    header.addEventListener('click', togglePanel);

    // 状态变量
    let isCrawling = false;
    let isPaused = false;
    let stopRequested = false;
    let comments = [];
    let videoId = '';
    let title = '';
    let videoAuthor = '';
    let videoDate = '';
    let videoDescription = '';
    let snapshotDate = new Date();
    let count = 0;
    let totalExpected = 0;
    let seenIds = new Set();
    let apiKey = '';
    let innertubeContext = null;

    const API_URL = 'https://www.youtube.com/youtubei/v1/next';

    // 添加日志
    function addLog(message, type = 'info') {
        const now = new Date();
        const timeStr = now.toTimeString().substring(0, 8);
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        if (type === 'error') logEntry.classList.add('log-error');
        if (type === 'warning') logEntry.classList.add('log-warning');
        logEntry.innerHTML = `<span class="log-time">[${timeStr}]</span> ${htmlEscape(message)}`;
        crawlerLog.appendChild(logEntry);
        crawlerLog.scrollTop = crawlerLog.scrollHeight;
    }

    // 简单睡眠
    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // 如果处于暂停，等待恢复
    async function waitIfPaused() {
        while (isPaused && !stopRequested) {
            await sleep(200);
        }
    }

    // 带暂停感知的等待
    async function pauseAwareSleep(ms) {
        const end = Date.now() + ms;
        while (Date.now() < end) {
            if (stopRequested) break;
            if (isPaused) await waitIfPaused();
            await sleep(200);
        }
    }

    // 从URL获取视频ID
    function getVideoId() {
        try {
            const url = new URL(window.location.href);
            if (url.hostname === 'youtu.be') {
                return url.pathname.split('/').filter(Boolean)[0] || '';
            }
            return url.searchParams.get('v') || '';
        } catch (e) {
            return '';
        }
    }

    function getYYMMDD(date = new Date()) {
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        return year + month + day;
    }

    // 统一格式化为 YYYY-MM-DD HH:mm:ss
    function formatDateTime(date) {
        if (!(date instanceof Date) || isNaN(date.getTime())) return '';
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }

    // 把视频的精确发布时间（ISO 字符串）转成本地时间文本
    function formatPublishedDate(value) {
        if (!value) return '';
        const s = String(value).trim();
        const date = new Date(s);
        if (!isNaN(date.getTime()) && /^\d{4}-\d{2}-\d{2}T/.test(s)) {
            return formatDateTime(date);
        }
        return s;
    }

    // YouTube 评论接口只返回相对时间（如 "2 days ago"），按抓取时刻换算成绝对时间。
    // 支持英文与中文，单位按自然日历回退；无法识别时保留原文。
    function relativeToAbsolute(text) {
        if (!text) return '';
        const s = String(text).trim();
        if (/^(just now|刚刚)$/i.test(s)) return formatDateTime(new Date());

        let amount = null;
        let unit = '';
        let m = s.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?\s+ago/i);
        if (m) {
            amount = parseInt(m[1], 10);
            unit = m[2].toLowerCase();
        } else {
            m = s.match(/(\d+)\s*(秒|分钟|小时|天|周|個?月|个月|年)\s*前/);
            if (m) {
                amount = parseInt(m[1], 10);
                const cn = m[2];
                unit = cn === '秒' ? 'second' :
                    cn === '分钟' ? 'minute' :
                        cn === '小时' ? 'hour' :
                            cn === '天' ? 'day' :
                                cn === '周' ? 'week' :
                                    cn === '年' ? 'year' : 'month';
            }
        }
        if (amount === null || isNaN(amount)) return s;

        const d = new Date();
        switch (unit) {
            case 'second': d.setSeconds(d.getSeconds() - amount); break;
            case 'minute': d.setMinutes(d.getMinutes() - amount); break;
            case 'hour': d.setHours(d.getHours() - amount); break;
            case 'day': d.setDate(d.getDate() - amount); break;
            case 'week': d.setDate(d.getDate() - amount * 7); break;
            case 'month': d.setMonth(d.getMonth() - amount); break;
            case 'year': d.setFullYear(d.getFullYear() - amount); break;
            default: return s;
        }
        return formatDateTime(d);
    }

    // 从 HTML 中按正则定位 JSON 起始花括号，并做括号配对扫描
    function extractBalancedJson(text, startBrace) {
        if (startBrace < 0 || startBrace >= text.length) return null;
        let depth = 0;
        let inString = false;
        let escaped = false;
        for (let i = startBrace; i < text.length; i++) {
            const ch = text[i];
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (ch === '\\') {
                    escaped = true;
                } else if (ch === '"') {
                    inString = false;
                }
                continue;
            }
            if (ch === '"') {
                inString = true;
            } else if (ch === '{') {
                depth++;
            } else if (ch === '}') {
                depth--;
                if (depth === 0) return text.slice(startBrace, i + 1);
            }
        }
        return null;
    }

    function extractJsonByRegex(text, re) {
        const m = re.exec(text);
        if (!m) return null;
        const braceIndex = m.index + m[0].length - 1;
        return extractBalancedJson(text, braceIndex);
    }

    function extractStringByRegex(text, re) {
        const m = re.exec(text);
        return m ? m[1] : '';
    }

    function textOf(node) {
        if (!node) return '';
        if (typeof node === 'string') return node;
        if (node.simpleText) return node.simpleText;
        if (Array.isArray(node.runs)) {
            return node.runs.map(r => (r && r.text) || '').join('');
        }
        return '';
    }

    // 深度取文本：兼容 .content / .simpleText / .runs 等现代 ViewModel 结构
    function deepText(node) {
        if (node === undefined || node === null) return '';
        if (typeof node === 'string') return node;
        if (typeof node === 'number') return String(node);
        if (Array.isArray(node)) return node.map(deepText).join('');
        if (typeof node !== 'object') return '';
        if (typeof node.simpleText === 'string') return node.simpleText;
        if (Array.isArray(node.runs)) return node.runs.map(r => (r && r.text) || '').join('');
        if (typeof node.content === 'string') return node.content;
        if (node.content) return deepText(node.content);
        return '';
    }

    // 现代评论响应把真实数据放在 frameworkUpdates.entityBatchUpdate.mutations 中，
    // 以 commentKey / commentId 与 commentThreadRenderer 关联。
    function buildEntityMap(resp) {
        const map = new Map();
        const mutations = (resp && resp.frameworkUpdates &&
            resp.frameworkUpdates.entityBatchUpdate &&
            resp.frameworkUpdates.entityBatchUpdate.mutations) || [];
        for (const m of mutations) {
            if (!m || !m.payload) continue;
            const payload = m.payload.commentEntityPayload;
            if (!payload) continue;
            const props = payload.properties || {};
            const author = payload.author || {};
            const toolbar = payload.toolbar || {};
            const entry = {
                id: props.commentId || '',
                author: typeof author.displayName === 'string'
                    ? author.displayName
                    : deepText(author.displayName),
                content: (props.content && typeof props.content.content === 'string')
                    ? props.content.content
                    : deepText(props.content),
                ctime: typeof props.publishedTime === 'string'
                    ? props.publishedTime
                    : deepText(props.publishedTime),
                likes: deepText(toolbar.likeCountNotliked) || '0'
            };
            const keys = [m.entityKey, payload.key, entry.id];
            for (const k of keys) {
                if (!k) continue;
                map.set(k, entry);
                try {
                    const decoded = decodeURIComponent(k);
                    if (decoded !== k) map.set(decoded, entry);
                } catch (e) { /* 非法转义时忽略 */ }
            }
        }
        return map;
    }

    // 解析现代响应中的 commentViewModel（一级评论为双层嵌套，回复为平铺）
    function viewModelToComment(vm, entities) {
        if (!vm) return null;
        if (vm.commentViewModel) {
            vm = vm.commentViewModel;
        }
        const id = vm.commentId || '';
        const key = vm.commentKey || '';
        let entity = null;
        if (entities) {
            const keys = [key, id];
            if (key) {
                try { keys.push(decodeURIComponent(key)); } catch (e) { /* ignore */ }
            }
            for (const k of keys) {
                if (!k) continue;
                if (entities.has(k)) { entity = entities.get(k); break; }
            }
        }

        const inlineAuthor = deepText(vm.author && vm.author.displayName);
        const inlineContent = deepText(vm.content);
        const inlineTime = deepText(vm.publishedTime);
        const inlineLikes = deepText(vm.toolbar && vm.toolbar.likeCountNotliked);

        return {
            id: id || (entity && entity.id) || key || '',
            author: inlineAuthor || (entity && entity.author) || '',
            content: inlineContent || (entity && entity.content) || '',
            ctime: inlineTime || (entity && entity.ctime) || '',
            likes: inlineLikes || (entity && entity.likes) || '0'
        };
    }

    function tokenOf(item) {
        if (!item || !item.continuationItemRenderer) return '';
        const cir = item.continuationItemRenderer;
        const ce = cir.continuationEndpoint;
        if (ce && ce.continuationCommand && ce.continuationCommand.token) {
            return ce.continuationCommand.token;
        }
        const btn = cir.button && cir.button.buttonRenderer && cir.button.buttonRenderer.command;
        if (btn && btn.continuationCommand && btn.continuationCommand.token) {
            return btn.continuationCommand.token;
        }
        return '';
    }

    // 在对象子树中递归查找任意 continuationCommand.token（回复 token 结构多变时兜底）
    function findContinuationTokenDeep(obj) {
        let token = '';
        (function walk(node) {
            if (!node || typeof node !== 'object' || token) return;
            if (node.continuationCommand && node.continuationCommand.token) {
                token = node.continuationCommand.token;
                return;
            }
            for (const key in node) {
                walk(node[key]);
                if (token) return;
            }
        })(obj);
        return token;
    }

    // 从 ytInitialData 中查找评论区第一页的续页 token
    function findCommentToken(data) {
        let token = '';
        function walk(obj) {
            if (!obj || typeof obj !== 'object' || token) return;
            if (obj.itemSectionRenderer &&
                obj.itemSectionRenderer.sectionIdentifier === 'comment-item-section') {
                const contents = obj.itemSectionRenderer.contents || [];
                for (const c of contents) {
                    const t = tokenOf(c);
                    if (t) { token = t; return; }
                    const ce = c.continuationItemRenderer &&
                        c.continuationItemRenderer.continuationEndpoint;
                    if (ce && ce.continuationCommand && ce.continuationCommand.token) {
                        token = ce.continuationCommand.token;
                        return;
                    }
                }
            }
            for (const key in obj) {
                walk(obj[key]);
            }
        }
        walk(data);
        return token;
    }

    // 读取视频标题、作者、精确发布时间与简介
    function findVideoMeta(data, player) {
        const meta = { title: '', author: '', date: '', description: '' };
        const vd = (player && player.videoDetails) || {};
        const micro = (player && player.microformat && player.microformat.playerMicroformatRenderer) || {};
        if (vd.title) meta.title = vd.title;
        if (vd.author) meta.author = vd.author;
        if (micro.ownerChannelName) meta.author = meta.author || micro.ownerChannelName;
        if (micro.publishDate) meta.date = micro.publishDate;
        else if (micro.uploadDate) meta.date = micro.uploadDate;
        if (vd.shortDescription) meta.description = vd.shortDescription;

        function walk(obj) {
            if (!obj || typeof obj !== 'object') return;
            if (obj.videoPrimaryInfoRenderer) {
                const v = obj.videoPrimaryInfoRenderer;
                if (!meta.title) meta.title = textOf(v.title);
                if (!meta.date) meta.date = textOf(v.dateText);
            }
            if (obj.videoSecondaryInfoRenderer) {
                const v = obj.videoSecondaryInfoRenderer;
                if (!meta.author && v.owner && v.owner.videoOwnerRenderer) {
                    meta.author = textOf(v.owner.videoOwnerRenderer.title);
                }
                if (!meta.description) {
                    if (v.attributedDescription && v.attributedDescription.content) {
                        meta.description = v.attributedDescription.content;
                    } else if (v.description) {
                        meta.description = textOf(v.description);
                    }
                }
                if (!meta.date) meta.date = textOf(v.dateText);
            }
            for (const key in obj) {
                walk(obj[key]);
            }
        }
        walk(data);
        return meta;
    }

    // 拉取当前视频页面并解析 Innertube 配置与初始数据
    async function loadBootstrap(id) {
        const url = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&hl=en`;
        const resp = await fetch(url, { credentials: 'include' });
        if (!resp.ok) throw new Error(`Failed to load the video page: ${resp.status}`);
        const html = await resp.text();

        const dataJson = extractJsonByRegex(html, /(?:var\s+)?(?:window\s*\[\s*["']ytInitialData["']\s*\]|ytInitialData)\s*=\s*\{/);
        const playerJson = extractJsonByRegex(html, /(?:var\s+)?(?:window\s*\[\s*["']ytInitialPlayerResponse["']\s*\]|ytInitialPlayerResponse)\s*=\s*\{/);
        const key = extractStringByRegex(html, /["']INNERTUBE_API_KEY["']\s*:\s*["']([^"']+)["']/);
        const clientVersion = extractStringByRegex(html, /["']INNERTUBE_CLIENT_VERSION["']\s*:\s*["']([^"']+)["']/);
        const visitorData = extractStringByRegex(html, /["']VISITOR_DATA["']\s*:\s*["']([^"']+)["']/);
        const contextJson = extractJsonByRegex(html, /["']INNERTUBE_CONTEXT["']\s*:\s*\{/);

        let data = null;
        if (dataJson) {
            try { data = JSON.parse(dataJson); } catch (e) { data = null; }
        }
        let player = null;
        if (playerJson) {
            try { player = JSON.parse(playerJson); } catch (e) { player = null; }
        }
        let context = null;
        if (contextJson) {
            try { context = JSON.parse(contextJson); } catch (e) { context = null; }
        }
        if (!context) {
            context = {
                client: {
                    clientName: 'WEB',
                    clientVersion: clientVersion || '2.20240101.00.00',
                    hl: 'en',
                    gl: 'US'
                }
            };
        }
        if (visitorData && context.client) {
            context.client.visitorData = visitorData;
        }

        if (!key) throw new Error('Unable to get the YouTube API key');
        return { data, player, apiKey: key, context };
    }

    // 调用 Innertube next 接口获取一页数据
    async function innertubeNext(token) {
        const body = {
            context: innertubeContext,
            continuation: token
        };
        const resp = await fetch(`${API_URL}?key=${encodeURIComponent(apiKey)}&prettyPrint=false`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                'X-Youtube-Client-Name': '1',
                'X-Youtube-Client-Version': (innertubeContext && innertubeContext.client && innertubeContext.client.clientVersion) || ''
            },
            body: JSON.stringify(body)
        });
        if (!resp.ok) throw new Error(`Request failed: ${resp.status}`);
        return resp.json();
    }

    // 从接口响应中收集 comments 条目以及下一页 token
    function splitItems(resp) {
        const items = [];
        const endpoints = (resp.onResponseReceivedEndpoints || [])
            .concat(resp.onResponseReceivedActions || [])
            .concat(resp.onResponseReceivedCommands || []);
        for (const ep of endpoints) {
            const append = ep.appendContinuationItemsAction && ep.appendContinuationItemsAction.continuationItems;
            const reload = ep.reloadContinuationItemsCommand && ep.reloadContinuationItemsCommand.continuationItems;
            if (Array.isArray(append)) items.push(...append);
            if (Array.isArray(reload)) items.push(...reload);
        }
        const cont = resp.continuationContents;
        let contNext = '';
        if (cont) {
            const section = cont.commentSectionContinuation || cont.commentRepliesContinuation || cont.itemSectionContinuation;
            if (section && Array.isArray(section.contents)) items.push(...section.contents);
            if (section && Array.isArray(section.continuations)) {
                for (const c of section.continuations) {
                    const t = c && c.nextContinuationData && c.nextContinuationData.continuation;
                    if (t) { contNext = t; break; }
                }
            }
        }
        let next = contNext;
        for (const item of items) {
            if (item.continuationItemRenderer) {
                next = tokenOf(item) || next;
            }
        }
        return { items, next };
    }

    // 解析 "1,234 Comments" / "1.2K comments" / "1.2万条评论" 之类的总数文本
    function parseCountText(text) {
        if (!text) return 0;
        const s = String(text).replace(/,/g, '').replace(/\s+/g, ' ').trim();
        if (/^no\b/i.test(s) || /没有|無|なし/.test(s)) return 0;
        const m = s.match(/([\d.]+)\s*([KkMmBb万萬亿億]?)/);
        if (!m) return 0;
        let value = parseFloat(m[1]);
        if (isNaN(value)) return 0;
        const unit = m[2];
        if (unit === 'K' || unit === 'k') value *= 1e3;
        else if (unit === 'M' || unit === 'm') value *= 1e6;
        else if (unit === 'B' || unit === 'b') value *= 1e9;
        else if (unit === '万' || unit === '萬') value *= 1e4;
        else if (unit === '亿' || unit === '億') value *= 1e8;
        return Math.round(value);
    }

    function sortTokenOf(item) {
        if (!item) return '';
        for (const ep of [item.serviceEndpoint, item.navigationEndpoint, item.continuationEndpoint]) {
            if (!ep) continue;
            if (ep.continuationCommand && ep.continuationCommand.token) {
                return ep.continuationCommand.token;
            }
            if (ep.command && ep.command.continuationCommand && ep.command.continuationCommand.token) {
                return ep.command.continuationCommand.token;
            }
        }
        return findContinuationTokenDeep(item);
    }

    // 从第一页响应中读取评论区总数与排序菜单（最新优先通常能拿到更完整的评论）
    function extractCommentsMeta(items, resp) {
        const meta = { total: 0, totalText: '', sortItems: [] };

        function readHeader(header) {
            if (!header) return;
            const countText = deepText(header.countText) || deepText(header.commentsCount);
            if (countText && !meta.total) {
                meta.totalText = countText;
                meta.total = parseCountText(countText);
            }
            const subs = header.sortMenu &&
                header.sortMenu.sortFilterSubMenuRenderer &&
                header.sortMenu.sortFilterSubMenuRenderer.subMenuItems;
            if (Array.isArray(subs) && subs.length) {
                meta.sortItems = subs.map(s => ({
                    title: deepText(s && s.title),
                    token: sortTokenOf(s)
                }));
            }
        }

        for (const item of items || []) {
            if (!item) continue;
            readHeader(item.commentsHeaderRenderer);
            const entry = item.commentsEntryPointHeaderRenderer;
            if (entry && !meta.total) {
                const countText = deepText(entry.commentCount) || deepText(entry.countText);
                if (countText) {
                    meta.totalText = countText;
                    meta.total = parseCountText(countText);
                }
            }
        }

        // 兼容旧的 continuationContents 结构：头部在 section.header 中
        const cont = resp && resp.continuationContents;
        if (cont) {
            const section = cont.itemSectionContinuation || cont.commentSectionContinuation ||
                cont.commentRepliesContinuation;
            if (section && section.header) {
                readHeader(section.header.commentsHeaderRenderer || section.header);
            }
        }
        return meta;
    }

    // 优先选择“最新优先”，无法识别时退回第二个排序项（YouTube 通常为 newest）
    function pickNewestSortToken(sortItems) {
        if (!Array.isArray(sortItems) || sortItems.length === 0) return '';
        let item = sortItems.find(s => s && /newest|最新/i.test(s.title));
        if (!item && sortItems.length > 1) item = sortItems[1];
        return item && item.token ? item.token : '';
    }

    // 统一 commentRenderer / commentViewModel 的字段
    function normalizeComment(node, fallbackId) {
        if (!node) return null;
        return {
            id: node.commentId || fallbackId || '',
            author: textOf(node.authorText),
            content: textOf(node.contentText),
            ctime: textOf(node.publishedTimeText),
            likes: textOf(node.voteCount) || '0'
        };
    }

    function extractThreadComment(thread, entities) {
        if (!thread) return null;
        if (thread.comment && thread.comment.commentRenderer) {
            return normalizeComment(thread.comment.commentRenderer);
        }
        if (thread.commentViewModel) {
            const vm = thread.commentViewModel;
            // 旧结构：commentViewModel.comment.commentRenderer
            if (vm.comment && vm.comment.commentRenderer) {
                return normalizeComment(vm.comment.commentRenderer, vm.commentId);
            }
            // 现代结构：commentViewModel.commentViewModel（双层嵌套）
            return viewModelToComment(vm, entities);
        }
        if (thread.commentRenderer) {
            return normalizeComment(thread.commentRenderer);
        }
        return null;
    }

    // 提取线程内已经内联展示的回复，以及回复续页 token
    function extractThreadReplies(thread, entities) {
        const result = { replies: [], replyToken: '' };
        const replies = thread && thread.replies;
        if (!replies) return result;
        const renderer = replies.commentRepliesRenderer || replies;
        const contents = renderer.contents;
        if (Array.isArray(contents)) {
            for (const c of contents) {
                if (!c) continue;
                if (c.commentRenderer) {
                    result.replies.push(normalizeComment(c.commentRenderer));
                } else if (c.commentViewModel) {
                    result.replies.push(viewModelToComment(c.commentViewModel, entities));
                } else if (c.continuationItemRenderer) {
                    result.replyToken = result.replyToken || tokenOf(c);
                }
            }
        }
        if (!result.replyToken) {
            const conts = renderer.continuations;
            if (Array.isArray(conts)) {
                for (const c of conts) {
                    const t = c.nextContinuationData && c.nextContinuationData.continuation;
                    if (t) { result.replyToken = t; break; }
                }
            }
        }
        // 结构变动兜底：在回复子树中递归寻找 continuation token
        if (!result.replyToken) {
            result.replyToken = findContinuationTokenDeep(renderer) || '';
        }
        return result;
    }

    // 追加一条评论/回复（按 commentId 去重），返回最终使用的 ID（失败返回 ''）
    function addComment(node, type, parentId) {
        if (!node) return '';
        if (!node.id && !node.content && !node.author) return '';
        const finalId = node.id || `auto:${parentId || ''}:${node.author || ''}:${(node.content || '').slice(0, 40)}`;
        if (seenIds.has(finalId)) return finalId;
        seenIds.add(finalId);
        comments.push({
            type: type,
            id: finalId,
            parent_id: parentId || '',
            author: node.author || '',
            content: node.content || '',
            ctime: relativeToAbsolute(node.ctime),
            likes: node.likes || '0'
        });
        count++;
        updateCountDisplay();
        return finalId;
    }

    function updateCountDisplay() {
        crawledCount.textContent = totalExpected ? `${count} / ${totalExpected}` : String(count);
    }

    // 每 100 条随机休息，每 1000 条休息 30 秒（均可被暂停/停止打断）
    async function rateLimitIfNeeded() {
        if (count === 0) return;
        if (count % 1000 === 0) {
            addLog(`Downloaded ${count} rows, pausing 30s...`, 'warning');
            crawlerStatus.textContent = 'Pausing...';
            await pauseAwareSleep(30000);
            if (!stopRequested) {
                crawlerStatus.textContent = 'Downloading...';
                addLog('Resuming download');
            }
        } else if (count % 100 === 0) {
            const wait = Math.max(Math.floor(Math.random() * 10000), 5000);
            addLog(`Downloaded ${count} rows, pausing ${wait}ms...`, 'warning');
            crawlerStatus.textContent = 'Pausing...';
            await pauseAwareSleep(wait);
            if (!stopRequested) {
                crawlerStatus.textContent = 'Downloading...';
                addLog('Resuming download');
            }
        }
    }

    // 下载某个评论下的回复；commentThreadRenderer 可继续向下递归（支持多层回复）
    async function crawlReplies(token, parentId, depth = 0, visitedTokens = null) {
        if (depth > 10) return;
        const usedTokens = visitedTokens || new Set();
        let current = token;
        while (current && !stopRequested) {
            if (usedTokens.has(current)) break;
            usedTokens.add(current);
            await waitIfPaused();
            const resp = await innertubeNext(current);
            const entities = buildEntityMap(resp);
            const page = splitItems(resp);
            const nestedJobs = [];

            for (const item of page.items) {
                if (stopRequested) break;
                await waitIfPaused();

                if (item.commentThreadRenderer) {
                    const thread = item.commentThreadRenderer;
                    const node = extractThreadComment(thread, entities);
                    const nodeId = node ? addComment(node, 'reply', parentId) : '';
                    if (nodeId) {
                        const rs = extractThreadReplies(thread, entities);
                        for (const r of rs.replies) {
                            if (addComment(r, 'reply', nodeId)) {
                                await rateLimitIfNeeded();
                            }
                        }
                        if (includeRepliesBox.checked && rs.replyToken) {
                            nestedJobs.push({ token: rs.replyToken, parentId: nodeId });
                        }
                        await rateLimitIfNeeded();
                    }
                    continue;
                }

                let node = null;
                if (item.commentRenderer) {
                    node = normalizeComment(item.commentRenderer);
                } else if (item.commentViewModel) {
                    node = viewModelToComment(item.commentViewModel, entities);
                }
                if (node && addComment(node, 'reply', parentId)) {
                    await rateLimitIfNeeded();
                }
            }

            for (const job of nestedJobs) {
                if (stopRequested) break;
                await crawlReplies(job.token, job.parentId, depth + 1, usedTokens);
            }

            current = page.next;
            if (current) await pauseAwareSleep(300);
        }
    }

    // 主循环：逐页下载评论及其回复
    async function crawl(firstToken) {
        let token = firstToken;
        const usedTokens = new Set();
        let isFirstResponse = true;
        let reportedTotal = 0;

        while (token && !stopRequested) {
            if (usedTokens.has(token)) break;
            usedTokens.add(token);
            await waitIfPaused();

            let resp;
            try {
                resp = await innertubeNext(token);
            } catch (error) {
                throw new Error(`Comment API error: ${error.message}`);
            }

            const entities = buildEntityMap(resp);
            const page = splitItems(resp);

            if (isFirstResponse) {
                isFirstResponse = false;
                const meta = extractCommentsMeta(page.items, resp);
                if (meta.total) {
                    reportedTotal = meta.total;
                    totalExpected = meta.total;
                    addLog(`Page reports about ${meta.total} comments (including replies)`);
                    updateCountDisplay();
                }
                const newestToken = pickNewestSortToken(meta.sortItems);
                if (newestToken && newestToken !== token) {
                    addLog('Switching to "Newest first" for more complete comments...');
                    token = newestToken;
                    continue;
                }
            }

            if (page.items.length === 0) {
                addLog('No comments returned on this page', 'warning');
                break;
            }

            const replyJobs = [];
            for (const item of page.items) {
                if (stopRequested) break;
                await waitIfPaused();

                if (item.commentThreadRenderer) {
                    const thread = item.commentThreadRenderer;
                    const top = extractThreadComment(thread, entities);
                    const topId = top ? addComment(top, 'comment', '') : '';
                    if (topId) {
                        const rs = extractThreadReplies(thread, entities);
                        for (const r of rs.replies) {
                            if (addComment(r, 'reply', topId)) {
                                await rateLimitIfNeeded();
                            }
                        }
                        if (includeRepliesBox.checked && rs.replyToken) {
                            replyJobs.push({ token: rs.replyToken, parentId: topId });
                        }
                        await rateLimitIfNeeded();
                    }
                } else if (item.commentRenderer) {
                    const node = normalizeComment(item.commentRenderer);
                    if (addComment(node, 'comment', '')) await rateLimitIfNeeded();
                } else if (item.commentViewModel) {
                    const node = viewModelToComment(item.commentViewModel, entities);
                    if (addComment(node, 'comment', '')) await rateLimitIfNeeded();
                }
            }

            if (includeRepliesBox.checked) {
                for (const job of replyJobs) {
                    if (stopRequested) break;
                    await crawlReplies(job.token, job.parentId);
                }
            }

            token = page.next;
            if (token) {
                addLog(`Downloaded ${count}${reportedTotal ? ` / ~${reportedTotal}` : ''}, fetching next page...`);
                await pauseAwareSleep(600);
            }
        }

        if (reportedTotal && count < reportedTotal) {
            addLog(`Note: the page reports ~${reportedTotal} comments but ${count} were exported; the gap may come from API pagination limits, deleted comments, or unfetched replies`, 'warning');
        }
    }

    function truncateString(str) {
        if (str.length > 60) {
            return str.substring(0, 40) + str.substring(str.length - 20);
        }
        return str;
    }

    // 下载文件名：标题 + 视频ID + 日期，避免标题过长
    function getFileBase() {
        const safe = (title || 'YouTubeComments').replace(/[\/\\:*?"<>|]/g, '_');
        return truncateString(`${safe}_${videoId}_${getYYMMDD()}`);
    }

    // HTML 转义
    function htmlEscape(text) {
        if (text === undefined || text === null) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // 把 "1.2K" / "1.2万" / "3M" 之类的点赞文本转成可比较的数值
    function parseLikeCount(text) {
        if (!text) return 0;
        const s = String(text).replace(/,/g, '').trim();
        const m = s.match(/([\d.]+)\s*([KkMm万萬亿億]?)/);
        if (!m) return 0;
        let value = parseFloat(m[1]);
        if (isNaN(value)) return 0;
        const unit = m[2];
        if (unit === 'K' || unit === 'k') value *= 1e3;
        else if (unit === 'M' || unit === 'm') value *= 1e6;
        else if (unit === '万' || unit === '萬') value *= 1e4;
        else if (unit === '亿' || unit === '億') value *= 1e8;
        return value;
    }

    function compareComments(a, b, criteria) {
        if (criteria === 'oldest' || criteria === 'newest') {
            const ta = a.ctime || '';
            const tb = b.ctime || '';
            if (!ta && !tb) return 0;
            if (!ta) return 1;
            if (!tb) return -1;
            return criteria === 'oldest' ? ta.localeCompare(tb) : tb.localeCompare(ta);
        }
        if (criteria === 'likes' || criteria === 'likes-asc') {
            const diff = parseLikeCount(a.likes) - parseLikeCount(b.likes);
            return criteria === 'likes' ? -diff : diff;
        }
        return 0;
    }

    // 按面板选择重排评论：一级评论与每层回复分别排序，并保持父子层级
    function sortCommentsForExport() {
        const criteria = sortSelect ? sortSelect.value : 'default';
        if (criteria === 'default') return;

        const cmp = (a, b) => compareComments(a, b, criteria);
        const all = comments.slice();
        const byParent = new Map();
        const tops = [];
        for (const c of all) {
            if (c.type === 'comment') {
                tops.push(c);
            } else {
                if (!byParent.has(c.parent_id)) byParent.set(c.parent_id, []);
                byParent.get(c.parent_id).push(c);
            }
        }
        tops.sort(cmp);
        for (const list of byParent.values()) list.sort(cmp);

        const allIds = new Set(all.map(c => c.id));
        const result = [];
        const seen = new Set();
        const emit = (row) => {
            if (!row || seen.has(row.id)) return;
            seen.add(row.id);
            result.push(row);
            for (const child of byParent.get(row.id) || []) emit(child);
        };

        for (const t of tops) emit(t);

        // 父级缺失的回复作为独立根节点处理
        const orphanRoots = all.filter(c =>
            c.type === 'reply' && (!c.parent_id || !allIds.has(c.parent_id))
        );
        orphanRoots.sort(cmp);
        for (const r of orphanRoots) emit(r);
        for (const r of all) emit(r);

        comments = result;
    }

    // 爬取结束后自动下载 CSV 和 HTML
    function autoDownloadIfAny() {
        if (comments.length === 0) {
            addLog('No comment data to download', 'warning');
            return;
        }
        sortCommentsForExport();
        addLog(`Downloading ${comments.length} comments...`);
        downloadCSV();
        downloadHTML();
    }

    // 恢复按钮初始状态
    function resetCrawlButtons() {
        isCrawling = false;
        isPaused = false;
        startBtn.disabled = false;
        startBtn.textContent = 'Start & Export';
        pauseBtn.disabled = true;
        pauseBtn.textContent = 'Pause';
        pauseBtn.classList.remove('btn-continue');
        pauseBtn.classList.add('btn-pause');
    }

    // 生成CSV并下载
    function downloadCSV() {
        if (comments.length === 0) {
            addLog('No comment data to download', 'error');
            return;
        }

        addLog('Generating CSV...');

        try {
            const headers = ['类型', '评论ID', '父级ID', '作者', '内容', '时间', '点赞数', '快照时间'];
            const BOM = '\uFEFF';
            const snapshotStamp = formatDateTime(snapshotDate);
            let csvContent = BOM + headers.join(',') + '\n';

            comments.forEach((comment) => {
                const row = [
                    comment.type || '',
                    comment.id || '',
                    comment.parent_id || '',
                    `"${(comment.author || '').replace(/"/g, '""')}"`,
                    `"${(comment.content || '').replace(/"/g, '""')}"`,
                    comment.ctime || '',
                    comment.likes || 0,
                    snapshotStamp
                ];
                csvContent += row.join(',') + '\n';
            });

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${getFileBase()}_评论.csv`;

            document.body.appendChild(a);
            a.click();

            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                addLog(`CSV download started: ${a.download}`);
            }, 100);
        } catch (error) {
            addLog(`Failed to generate CSV: ${error.message}`, 'error');
        }
    }

    // 生成HTML并下载：一级评论 + 嵌套在 blockquote 中的回复
    function downloadHTML() {
        if (comments.length === 0) {
            addLog('No comment data to download', 'error');
            return;
        }

        addLog('Generating HTML...');

        try {
            const byParent = {};
            for (const row of comments) {
                if (row.parent_id) {
                    if (!byParent[row.parent_id]) byParent[row.parent_id] = [];
                    byParent[row.parent_id].push(row);
                }
            }

            const printFriendly = printFriendlyBox && printFriendlyBox.checked;
            const parts = [];
            parts.push(`<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='author' content='John; co-author: Kilo'><meta name='viewport' content='width=device-width, initial-scale=1'><title>${htmlEscape(title || 'Comments')}</title>`);
            parts.push('<style>');
            // 屏幕阅读始终使用原本的彩色样式；黑白只作用于打印输出
            parts.push("body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:900px;margin:0 auto;padding:24px;background:#f6f8fa;color:#24292f}");
            parts.push('h1{font-size:22px;margin-bottom:4px}');
            parts.push('.meta{color:#57606a;font-size:13px;margin-bottom:24px}');
            parts.push('.meta a{word-break:break-all}');
            parts.push('.description{background:#fff;border:1px solid #d0d7de;border-radius:8px;padding:14px 16px;margin:0 0 24px;white-space:pre-wrap;line-height:1.6;color:#24292f}');
            parts.push('.comment{background:#fff;border:1px solid #d0d7de;border-radius:8px;padding:14px 16px;margin:12px 0;box-shadow:0 1px 2px rgba(0,0,0,.04)}');
            parts.push('.author{font-weight:600;color:#0969da}');
            parts.push('.time{color:#57606a;font-size:12px;margin-left:8px}');
            parts.push('.likes{color:#57606a;font-size:12px;margin-left:8px}');
            parts.push('.content{margin:8px 0;white-space:pre-wrap;line-height:1.6}');
            parts.push('blockquote{background:#f6f8fa;border-left:3px solid #d0d7de;margin:8px 0;padding:8px 12px;border-radius:4px}');
            parts.push('blockquote .author{color:#8250df}');
            parts.push('.print-btn{position:fixed;top:16px;right:16px;padding:8px 14px;border:1px solid #d0d7de;border-radius:6px;background:#fff;color:#24292f;cursor:pointer;font-size:13px}');
            if (printFriendly) {
                // 仅打印时切换为黑白，避免影响网页阅读体验
                parts.push('@media print{body{background:#fff;color:#000;max-width:none;padding:0}.print-btn{display:none}.description,.comment{box-shadow:none;border-color:#000;break-inside:avoid;page-break-inside:avoid}blockquote{background:#fff;border-left:2px solid #000}.author,.time,.likes,.meta,.description{color:#000}a{color:#000;text-decoration:none}@page{margin:16mm}}');
            } else {
                parts.push('@media print{body{background:#fff;color:#24292f;max-width:none;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.print-btn{display:none}.description,.comment{break-inside:avoid;page-break-inside:avoid}@page{margin:16mm}}');
            }
            parts.push('</style></head><body>');
            parts.push("<button class='print-btn' onclick='window.print()'>Print</button>");
            parts.push(`<h1>${htmlEscape(title)}</h1>`);
            const metaLine = [
                videoAuthor ? `Channel: ${htmlEscape(videoAuthor)}` : '',
                videoDate ? `Published: ${htmlEscape(formatPublishedDate(videoDate))}` : '',
                `Snapshot: ${htmlEscape(formatDateTime(snapshotDate))}`,
                `<a href='https://www.youtube.com/watch?v=${htmlEscape(videoId)}'>https://www.youtube.com/watch?v=${htmlEscape(videoId)}</a>`,
                `Total comments+replies: ${comments.length}${totalExpected ? ` (page reported ~${totalExpected})` : ''}`
            ].filter(Boolean).join(' &middot; ');
            parts.push(`<div class='meta'>${metaLine}</div>`);
            if (videoDescription) {
                parts.push(`<div class='description'>${htmlEscape(videoDescription)}</div>`);
            }

            const rendered = new Set();
            function renderReplies(parentId) {
                const list = byParent[parentId] || [];
                let html = '';
                for (const r of list) {
                    if (rendered.has(r.id)) continue;
                    rendered.add(r.id);
                    html += '<blockquote>';
                    html += `<span class='author'>${htmlEscape(r.author)}</span><span class='time'>${htmlEscape(r.ctime)}</span><span class='likes'>&#128077; ${htmlEscape(r.likes)}</span>`;
                    html += `<div class='content'>${htmlEscape(r.content)}</div>`;
                    html += renderReplies(r.id);
                    html += '</blockquote>';
                }
                return html;
            }

            for (const row of comments) {
                if (row.type !== 'comment' || rendered.has(row.id)) continue;
                rendered.add(row.id);
                parts.push("<div class='comment'>");
                parts.push(`<span class='author'>${htmlEscape(row.author)}</span><span class='time'>${htmlEscape(row.ctime)}</span><span class='likes'>&#128077; ${htmlEscape(row.likes)}</span>`);
                parts.push(`<div class='content'>${htmlEscape(row.content)}</div>`);
                parts.push(renderReplies(row.id));
                parts.push('</div>');
            }

            // 兜底：父评论缺失时也把回复（含其子回复）输出，避免丢数据
            for (const row of comments) {
                if (row.type !== 'reply' || rendered.has(row.id)) continue;
                rendered.add(row.id);
                parts.push("<div class='comment'>");
                parts.push(`<span class='author'>${htmlEscape(row.author)}</span><span class='time'>${htmlEscape(row.ctime)}</span><span class='likes'>&#128077; ${htmlEscape(row.likes)}</span>`);
                parts.push(`<div class='content'>${htmlEscape(row.content)}</div>`);
                parts.push(renderReplies(row.id));
                parts.push(`<div class='meta'>Reply to: ${htmlEscape(row.parent_id || 'unknown')}</div>`);
                parts.push('</div>');
            }
            parts.push('</body></html>');

            const blob = new Blob([parts.join('\n')], { type: 'text/html;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${getFileBase()}_评论.html`;

            document.body.appendChild(a);
            a.click();

            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                addLog(`HTML download started: ${a.download}`);
            }, 100);
        } catch (error) {
            addLog(`Failed to generate HTML: ${error.message}`, 'error');
        }
    }

    // 开始下载按钮事件
    startBtn.addEventListener('click', async () => {
        if (isCrawling) return;

        isCrawling = true;
        stopRequested = false;
        isPaused = false;
        startBtn.disabled = true;
        startBtn.textContent = 'Downloading...';
        pauseBtn.disabled = false;
        crawlerStatus.textContent = 'Downloading...';
        crawledCount.textContent = '0';
        comments = [];
        count = 0;
        totalExpected = 0;
        snapshotDate = new Date();
        seenIds = new Set();
        apiKey = '';
        innertubeContext = null;
        videoAuthor = '';
        videoDate = '';
        videoDescription = '';

        pauseBtn.classList.remove('btn-continue');
        pauseBtn.classList.add('btn-pause');
        pauseBtn.textContent = 'Pause';

        crawlerLog.innerHTML = '';
        let version = 'unknown';
        try {
            version = chrome.runtime.getManifest().version;
        } catch (e) {
            // Fallback for non-extension contexts
        }
        addLog(`YouTube Comments Downloader v${version}`);
        addLog('Reading video information...');

        try {
            const pageId = getVideoId();
            if (!pageId) throw new Error('Unable to get the video ID. Open a YouTube video page.');
            videoId = pageId;

            const boot = await loadBootstrap(videoId);
            apiKey = boot.apiKey;
            innertubeContext = boot.context;

            const meta = findVideoMeta(boot.data, boot.player);
            title = (meta.title || document.title.replace(/\s*-\s*YouTube\s*$/, '')).trim() || `YouTubeVideo_${videoId}`;
            videoAuthor = meta.author || '';
            videoDate = meta.date || '';
            videoDescription = meta.description || '';
            addLog(`Video title: ${title}`);
            addLog(`Video ID: ${videoId}`);
            if (videoAuthor) addLog(`Channel: ${videoAuthor}`);
            if (videoDate) addLog(`Published: ${formatPublishedDate(videoDate)}`);
            if (videoDescription) addLog('Video description loaded');

            const firstToken = boot.data ? findCommentToken(boot.data) : '';
            if (!firstToken) throw new Error('Comment section not found; comments may be disabled for this video.');

            crawlerStatus.textContent = 'Downloading...';
            await crawl(firstToken);
        } catch (error) {
            crawlerStatus.textContent = 'Error';
            resetCrawlButtons();
            addLog(`Initialization failed: ${error.message}`, 'error');
            autoDownloadIfAny();
            return;
        }

        if (stopRequested) {
            crawlerStatus.textContent = 'Stopped';
            resetCrawlButtons();
            addLog('Download stopped');
            autoDownloadIfAny();
            return;
        }

        crawlerStatus.textContent = 'Done';
        resetCrawlButtons();
        addLog(`Comment download complete. Total: ${count}`);
        autoDownloadIfAny();
    });

    // 暂停/继续按钮事件
    pauseBtn.addEventListener('click', () => {
        if (!isCrawling) return;
        if (!isPaused) {
            isPaused = true;
            pauseBtn.textContent = 'Continue';
            pauseBtn.classList.remove('btn-pause');
            pauseBtn.classList.add('btn-continue');
            crawlerStatus.textContent = 'Paused';
            addLog('Download paused');
        } else {
            isPaused = false;
            pauseBtn.textContent = 'Pause';
            pauseBtn.classList.remove('btn-continue');
            pauseBtn.classList.add('btn-pause');
            crawlerStatus.textContent = 'Downloading...';
            addLog('Resuming download...');
        }
    });
}

try {
    initCrawler();
} catch (e) {
    // 防止内容脚本异常影响原页面正常运行
    console.error('[YouTube Comments Downloader] Initialization failed:', e);
}
