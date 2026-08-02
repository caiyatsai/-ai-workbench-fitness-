// GitHub 数据仓库读写模块
// 用于把训练记录自动同步到 GitHub 私有仓库

const GitHubStore = {
  config: null,

  init(config) {
    this.config = config;
  },

  isConfigured() {
    return this.config && this.config.username && this.config.token && this.config.repo;
  },

  apiUrl(path) {
    return `https://api.github.com/repos/${this.config.username}/${this.config.repo}/contents/${path}`;
  },

  headers() {
    return {
      'Authorization': `Bearer ${this.config.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
  },

  // Base64 编码（支持中文）
  utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    bytes.forEach(b => binary += String.fromCharCode(b));
    return btoa(binary);
  },

  // Base64 解码（支持中文）
  base64ToUtf8(str) {
    const binary = atob(str.replace(/\s/g, ''));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  },

  // 读取文件，返回 { content, sha }
  async readFile(path) {
    const res = await fetch(this.apiUrl(path), {
      method: 'GET',
      headers: this.headers()
    });

    if (res.status === 404) {
      return null;
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`读取失败 ${res.status}: ${err.message || '未知错误'}`);
    }

    const data = await res.json();
    return {
      content: JSON.parse(this.base64ToUtf8(data.content)),
      sha: data.sha
    };
  },

  // 写入文件
  async writeFile(path, content, message, sha = null) {
    const body = {
      message,
      content: this.utf8ToBase64(JSON.stringify(content, null, 2))
    };
    if (sha) {
      body.sha = sha;
    }

    const res = await fetch(this.apiUrl(path), {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`写入失败 ${res.status}: ${err.message || '未知错误'}`);
    }

    return await res.json();
  },

  // 同步一条训练记录
  async syncSession(session) {
    if (!this.isConfigured()) {
      throw new Error('GitHub 未配置');
    }

    const yearMonth = session.date.slice(0, 7);
    const path = `fitness/logs/${yearMonth}.json`;

    let existing = null;
    let sha = null;

    try {
      const file = await this.readFile(path);
      if (file) {
        existing = file.content;
        sha = file.sha;
      }
    } catch (e) {
      console.warn('读取现有日志失败，将创建新文件:', e.message);
    }

    const monthData = existing || { month: yearMonth, sessions: [] };

    // 同一天只保留一条记录（避免重复）
    monthData.sessions = monthData.sessions.filter(s => s.date !== session.date);
    monthData.sessions.push(session);

    await this.writeFile(
      path,
      monthData,
      `更新 ${session.date} 训练记录 · ${session.planName || '训练'}`,
      sha
    );

    return true;
  }
};
