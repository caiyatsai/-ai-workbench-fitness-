// 菜菜的健身工作台 - 核心应用逻辑

const App = {
  data: {
    exercises: [],
    plans: [],
    schedule: [],
    todayPlan: null,
    logs: [],
    config: {
      username: localStorage.getItem('gh_username') || '',
      token: localStorage.getItem('gh_token') || '',
      repo: localStorage.getItem('gh_repo') || 'ai-workbench-data'
    }
  },

  async init() {
    this.showDate();
    await this.loadData();
    this.generateTodayPlan();
    this.renderToday();
    this.setupNavigation();
    this.setupTimer();
    this.setupLogForm();
    this.setupExport();
    this.loadLocalLogs();
    this.renderHistory();
    this.updateSyncButton();
    this.setupConfigModal();
    this.registerServiceWorker();
  },

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('service-worker.js')
        .then(reg => console.log('Service Worker 注册成功:', reg.scope))
        .catch(err => console.error('Service Worker 注册失败:', err));
    }
  },

  showDate() {
    const now = new Date();
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    document.getElementById('date-display').textContent = now.toLocaleDateString('zh-CN', options);
  },

  async loadData() {
    try {
      const [exRes, planRes] = await Promise.all([
        fetch('data/exercise-library.json'),
        fetch('data/workout-plans.json')
      ]);

      const exerciseData = await exRes.json();
      const planData = await planRes.json();

      this.data.exercises = exerciseData.exercises;
      this.data.plans = planData.plans;
      this.data.schedule = planData.schedule.default;
    } catch (err) {
      console.error('加载数据失败:', err);
      this.showToast('数据加载失败，请检查网络');
    }
  },

  getExercise(id) {
    return this.data.exercises.find(e => e.id === id);
  },

  generateTodayPlan() {
    const dayIndex = new Date().getDay(); // 0=周日
    const planId = this.data.schedule[dayIndex] || 'rest';
    this.data.todayPlan = this.data.plans.find(p => p.id === planId) || this.data.plans.find(p => p.id === 'rest');
  },

  renderToday() {
    const plan = this.data.todayPlan;
    if (!plan) return;

    document.getElementById('plan-name').textContent = plan.name;
    document.getElementById('plan-desc').textContent = plan.description;
    document.getElementById('stat-duration').textContent = plan.estimatedMinutes;

    const exerciseCount = plan.exercises.length;
    document.getElementById('stat-exercises').textContent = exerciseCount;

    this.renderExerciseList('warmup-list', plan.warmUp || []);
    this.renderExerciseList('exercises-list', plan.exercises || []);
    this.renderExerciseList('cooldown-list', plan.coolDown || []);
  },

  renderExerciseList(containerId, items) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    if (!items || items.length === 0) {
      container.innerHTML = '<div class="empty-state">今日无内容</div>';
      return;
    }

    items.forEach(item => {
      const exercise = this.getExercise(item.exerciseId);
      if (!exercise) return;

      const card = document.createElement('div');
      card.className = 'exercise-card';

      const setsReps = item.sets
        ? `<span class="tag">${item.sets} 组 × ${item.reps} 次</span>`
        : `<span class="tag">${item.durationSec} 秒</span>`;

      card.innerHTML = `
        <div class="exercise-header">
          <img src="${exercise.image}" alt="${exercise.name}" class="exercise-image" loading="lazy">
          <div class="exercise-info">
            <div class="exercise-name">${exercise.name}</div>
            <div class="exercise-meta">${this.translateBodyPart(exercise.bodyPart)} · ${exercise.equipment}</div>
            <div class="exercise-tags">
              ${setsReps}
              <span class="tag tag-equipment">${exercise.equipment}</span>
            </div>
          </div>
        </div>
        <div class="exercise-details">
          ${item.note ? `<div class="exercise-note">💡 ${item.note}</div>` : ''}
          <ul class="exercise-instructions">
            ${exercise.instructions.slice(0, 3).map(i => `<li>${i}</li>`).join('')}
          </ul>
          <div class="exercise-actions">
            <button class="btn btn-secondary btn-timer" data-duration="${exercise.durationSec}">计时</button>
            ${exercise.videoUrl ? `<a href="${exercise.videoUrl}" target="_blank" class="btn btn-secondary">视频</a>` : ''}
          </div>
        </div>
      `;

      // 计时按钮事件
      const timerBtn = card.querySelector('.btn-timer');
      if (timerBtn) {
        timerBtn.addEventListener('click', () => {
          const duration = parseInt(timerBtn.dataset.duration) || 60;
          this.startTimer(duration);
          this.switchView('timer');
        });
      }

      container.appendChild(card);
    });
  },

  translateBodyPart(part) {
    const map = {
      chest: '胸部', back: '背部', shoulders: '肩部',
      'upper arms': '手臂', 'upper legs': '臀腿', 'lower legs': '小腿',
      waist: '核心', cardio: '有氧'
    };
    return map[part] || part;
  },

  setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const view = item.dataset.view;
        this.switchView(view);
      });
    });
  },

  switchView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const targetView = document.getElementById(`view-${viewName}`);
    const targetNav = document.querySelector(`.nav-item[data-view="${viewName}"]`);

    if (targetView) targetView.classList.add('active');
    if (targetNav) targetNav.classList.add('active');

    if (viewName === 'log') {
      this.renderLogForm();
    }
  },

  // 计时器
  timerInterval: null,
  timerSeconds: 0,
  timerRunning: false,

  setupTimer() {
    document.getElementById('timer-toggle').addEventListener('click', () => this.toggleTimer());
    document.getElementById('timer-reset').addEventListener('click', () => this.resetTimer());
    document.getElementById('timer-plus').addEventListener('click', () => this.adjustTimer(10));
    document.getElementById('timer-minus').addEventListener('click', () => this.adjustTimer(-10));
  },

  startTimer(seconds) {
    this.timerSeconds = seconds;
    this.timerRunning = false;
    this.updateTimerDisplay();
    this.toggleTimer();
  },

  toggleTimer() {
    const btn = document.getElementById('timer-toggle');
    if (this.timerRunning) {
      clearInterval(this.timerInterval);
      this.timerRunning = false;
      btn.textContent = '继续';
    } else {
      this.timerRunning = true;
      btn.textContent = '暂停';
      this.timerInterval = setInterval(() => {
        if (this.timerSeconds > 0) {
          this.timerSeconds--;
          this.updateTimerDisplay();
        } else {
          this.pauseTimer();
          this.playBeep();
        }
      }, 1000);
    }
  },

  pauseTimer() {
    clearInterval(this.timerInterval);
    this.timerRunning = false;
    document.getElementById('timer-toggle').textContent = '开始';
  },

  resetTimer() {
    this.pauseTimer();
    this.timerSeconds = 60;
    this.updateTimerDisplay();
  },

  adjustTimer(delta) {
    this.timerSeconds = Math.max(0, this.timerSeconds + delta);
    this.updateTimerDisplay();
  },

  updateTimerDisplay() {
    const m = Math.floor(this.timerSeconds / 60).toString().padStart(2, '0');
    const s = (this.timerSeconds % 60).toString().padStart(2, '0');
    document.getElementById('timer-display').textContent = `${m}:${s}`;
  },

  playBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.connect(ctx.destination);
      osc.frequency.value = 800;
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
      console.log('无法播放提示音');
    }
  },

  // 记录表单
  setupLogForm() {
    // 感受评分
    document.querySelectorAll('#feeling-rating button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#feeling-rating button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        btn.dataset.selected = 'true';
      });
    });

    document.getElementById('log-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveLog();
    });

    document.getElementById('btn-sync').addEventListener('click', () => {
      this.syncToGitHub();
    });
  },

  renderLogForm() {
    const container = document.getElementById('exercise-logs');
    container.innerHTML = '';

    const plan = this.data.todayPlan;
    if (!plan || !plan.exercises || plan.exercises.length === 0) return;

    plan.exercises.forEach((item, index) => {
      const exercise = this.getExercise(item.exerciseId);
      if (!exercise) return;

      const div = document.createElement('div');
      div.className = 'exercise-log-item';
      div.innerHTML = `
        <div class="exercise-log-name">${exercise.name}</div>
        <div class="log-row">
          <div class="form-group">
            <label>重量</label>
            <input type="text" class="form-input log-weight" placeholder="kg" value="">
          </div>
          <div class="form-group">
            <label>组数</label>
            <input type="number" class="form-input log-sets" value="${item.sets}" min="1">
          </div>
          <div class="form-group">
            <label>次数</label>
            <input type="number" class="form-input log-reps" value="${item.reps}" min="1">
          </div>
        </div>
        <input type="hidden" class="log-exercise-id" value="${exercise.id}">
        <input type="hidden" class="log-exercise-name" value="${exercise.name}">
      `;
      container.appendChild(div);
    });
  },

  saveLog() {
    const plan = this.data.todayPlan;
    const feelingBtn = document.querySelector('#feeling-rating button.active');
    const feeling = feelingBtn ? parseInt(feelingBtn.dataset.value) : 3;
    const duration = parseInt(document.getElementById('log-duration').value) || 0;
    const notes = document.getElementById('log-notes').value || '';

    const exercises = [];
    document.querySelectorAll('.exercise-log-item').forEach(item => {
      exercises.push({
        exerciseId: item.querySelector('.log-exercise-id').value,
        name: item.querySelector('.log-exercise-name').value,
        weight: item.querySelector('.log-weight').value || '',
        sets: parseInt(item.querySelector('.log-sets').value) || 0,
        reps: parseInt(item.querySelector('.log-reps').value) || 0
      });
    });

    const session = {
      id: `sess-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
      date: new Date().toISOString().slice(0, 10),
      planId: plan ? plan.id : '',
      planName: plan ? plan.name : '',
      durationMin: duration,
      feeling: feeling,
      notes: notes,
      exercises: exercises,
      synced: false
    };

    // 避免重复记录同一天
    this.data.logs = this.data.logs.filter(l => l.date !== session.date);
    this.data.logs.push(session);

    localStorage.setItem('fitness_logs', JSON.stringify(this.data.logs));
    this.showToast('已保存到本地');
    this.updateSyncButton();
    this.renderHistory();
  },

  loadLocalLogs() {
    try {
      const saved = localStorage.getItem('fitness_logs');
      if (saved) {
        this.data.logs = JSON.parse(saved);
      }
    } catch (e) {
      console.error('读取本地记录失败:', e);
    }
  },

  renderHistory() {
    const count = this.data.logs.length;
    const minutes = this.data.logs.reduce((sum, l) => sum + (l.durationMin || 0), 0);

    document.getElementById('history-count').textContent = count;
    document.getElementById('history-minutes').textContent = minutes;

    const list = document.getElementById('history-list');
    list.innerHTML = '';

    if (count === 0) {
      list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div>还没有训练记录</div>';
      return;
    }

    // 按日期倒序
    const sorted = [...this.data.logs].sort((a, b) => b.date.localeCompare(a.date));

    sorted.forEach(log => {
      const item = document.createElement('div');
      item.className = 'history-item';
      item.innerHTML = `
        <div class="history-date">${log.date} ${log.synced ? '✓ 已同步' : ''}</div>
        <div class="history-plan">${log.planName || '训练记录'}</div>
        <div class="history-summary">${log.durationMin} 分钟 · ${log.exercises.length} 个动作 · 感受 ${log.feeling}/5</div>
      `;
      list.appendChild(item);
    });
  },

  // GitHub 配置弹窗
  setupConfigModal() {
    document.getElementById('btn-save-config').addEventListener('click', () => {
      this.data.config.username = document.getElementById('gh-username').value.trim();
      this.data.config.token = document.getElementById('gh-token').value.trim();
      this.data.config.repo = document.getElementById('gh-repo').value.trim() || 'ai-workbench-data';

      localStorage.setItem('gh_username', this.data.config.username);
      localStorage.setItem('gh_token', this.data.config.token);
      localStorage.setItem('gh_repo', this.data.config.repo);

      this.closeConfigModal();
      this.updateSyncButton();
      this.showToast('配置已保存');
    });

    document.getElementById('btn-close-config').addEventListener('click', () => {
      this.closeConfigModal();
    });
  },

  openConfigModal() {
    document.getElementById('gh-username').value = this.data.config.username;
    document.getElementById('gh-token').value = this.data.config.token;
    document.getElementById('gh-repo').value = this.data.config.repo;
    document.getElementById('config-modal').classList.remove('hidden');
  },

  closeConfigModal() {
    document.getElementById('config-modal').classList.add('hidden');
  },

  updateSyncButton() {
    const btn = document.getElementById('btn-sync');
    const hasLogs = this.data.logs.some(l => !l.synced);
    btn.disabled = !hasLogs;
    btn.textContent = hasLogs ? '同步到 GitHub' : '已同步';
  },

  async syncToGitHub() {
    const unsynced = this.data.logs.filter(l => !l.synced);
    if (unsynced.length === 0) {
      this.showToast('没有需要同步的记录');
      return;
    }

    // 检查配置
    if (!this.data.config.username || !this.data.config.token) {
      this.openConfigModal();
      return;
    }

    GitHubStore.init(this.data.config);
    const btn = document.getElementById('btn-sync');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '同步中...';

    try {
      for (const session of unsynced) {
        await GitHubStore.syncSession(session);
        session.synced = true;
      }

      localStorage.setItem('fitness_logs', JSON.stringify(this.data.logs));
      this.showToast('同步成功');
      this.renderHistory();
    } catch (err) {
      console.error('同步失败:', err);
      this.showToast('同步失败: ' + err.message);
    } finally {
      this.updateSyncButton();
    }
  },

  setupExport() {
    const btn = document.getElementById('btn-export-summary');
    if (btn) {
      btn.addEventListener('click', () => this.exportMonthlySummary());
    }
  },

  exportMonthlySummary() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const monthStr = `${year}-${month.toString().padStart(2, '0')}`;

    const monthLogs = this.data.logs.filter(l => l.date.startsWith(monthStr));
    if (monthLogs.length === 0) {
      this.showToast('本月还没有训练记录');
      return;
    }

    const totalMinutes = monthLogs.reduce((sum, l) => sum + (l.durationMin || 0), 0);
    const totalExercises = monthLogs.reduce((sum, l) => sum + (l.exercises ? l.exercises.length : 0), 0);
    const avgFeeling = (monthLogs.reduce((sum, l) => sum + (l.feeling || 0), 0) / monthLogs.length).toFixed(1);

    let markdown = `# ${year}年${month}月训练总结\n\n`;
    markdown += `> 本月共训练 **${monthLogs.length}** 次，累计 **${totalMinutes}** 分钟，完成 **${totalExercises}** 个动作，平均感受 **${avgFeeling}/5**。\n\n`;
    markdown += `## 训练明细\n\n`;
    markdown += `| 日期 | 计划 | 时长 | 感受 | 备注 |\n`;
    markdown += `|------|------|------|------|------|\n`;

    monthLogs.sort((a, b) => a.date.localeCompare(b.date));
    monthLogs.forEach(log => {
      markdown += `| ${log.date} | ${log.planName || '-'} | ${log.durationMin}min | ${log.feeling}/5 | ${log.notes || '-'} |\n`;
    });

    markdown += `\n## 动作记录\n\n`;
    monthLogs.forEach(log => {
      markdown += `### ${log.date} · ${log.planName || '训练'}\n\n`;
      log.exercises.forEach(ex => {
        const weight = ex.weight ? ` · ${ex.weight}` : '';
        markdown += `- ${ex.name}${weight} · ${ex.sets}组x${ex.reps}次\n`;
      });
      markdown += `\n`;
    });

    markdown += `\n---\n*记录来自菜菜的健身工作台*\n`;

    // 复制到剪贴板
    navigator.clipboard.writeText(markdown).then(() => {
      this.showToast('月度总结已复制到剪贴板');
    }).catch(err => {
      console.error('复制失败:', err);
      // 降级：提供下载
      this.downloadFile(`training-summary-${monthStr}.md`, markdown);
    });
  },

  downloadFile(filename, content) {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this.showToast('月度总结已下载');
  },

  showToast(message) {
    // 简单实现：用 alert 或 console。后续可替换为 toast 组件。
    console.log(message);
    // 临时用 alert，手机上明显
    setTimeout(() => alert(message), 100);
  }
};

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
