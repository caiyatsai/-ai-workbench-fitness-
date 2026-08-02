# 菜菜的健身工作台

个人 AI 健身计划与记录 PWA，数据存储在 GitHub 私有仓库。

## 功能

- 📋 每日训练计划（热身 + 主训练 + 拉伸）
- ⏱️ 动作计时器
- ✏️ 练后记录（动作、重量、组数、次数、感受）
- 📊 训练历史与月度总结
- ☁️ GitHub 私有仓库同步（待配置）

## 技术栈

- Vanilla HTML/CSS/JS
- PWA（可添加到主屏幕、离线缓存）
- GitHub Pages 或 Vercel 托管
- GitHub API 自动同步数据

## 本地预览

在项目目录下启动一个本地服务器：

```bash
python3 -m http.server 8080
```

然后浏览器访问 `http://localhost:8080`。

## 部署到 GitHub Pages

1. 在 GitHub 创建仓库 `ai-workbench-fitness`（可公开）。
2. 把本目录所有文件 push 到仓库。
3. 进入仓库 Settings → Pages → Source 选择 main 分支 / root。
4. 等待几分钟后，访问 `https://你的用户名.github.io/ai-workbench-fitness`。

## 数据仓库配置

1. 在 GitHub 创建私有仓库 `ai-workbench-data`。
2. 申请 Personal Access Token（Classic），勾选 `repo` 权限。
3. 在 PWA 中点击"同步到 GitHub"，输入用户名、Token、仓库名。
4. Token 只保存在手机浏览器本地，不要分享给他人。

## 动作库来源

动作数据来自 [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)，图片版权归原作者 Gym visual，使用需保留署名。
