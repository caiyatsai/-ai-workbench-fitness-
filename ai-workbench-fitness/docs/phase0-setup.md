# Phase 0：环境准备指南

本指南带你完成从零到 PWA 可访问的所有基础配置。预计耗时 20-40 分钟。

---

## 步骤 1：注册 GitHub 账号

1. 打开 <https://github.com>。
2. 点击右上角 **Sign up**。
3. 按提示填写邮箱、密码、用户名。
4. 完成邮箱验证。

> 如果你已有 GitHub 账号，直接登录即可。

---

## 步骤 2：创建两个仓库

### 2.1 创建前端仓库（可公开）

1. 登录 GitHub 后，点击右上角 **+** → **New repository**。
2. 填写：
   - **Repository name**: `ai-workbench-fitness`
   - **Description**: 菜菜的健身工作台 PWA
   - **Visibility**: 选择 **Public**（PWA 网页需要被访问）
   - 勾选 **Add a README file**
3. 点击 **Create repository**。

### 2.2 创建数据仓库（必须私有）

1. 再次点击 **+** → **New repository**。
2. 填写：
   - **Repository name**: `ai-workbench-data`
   - **Description**: 个人 AI 工作台数据
   - **Visibility**: 选择 **Private**
   - 勾选 **Add a README file**
3. 点击 **Create repository**。

> ⚠️ 数据仓库一定要设为 Private，否则你的训练记录会公开。

---

## 步骤 3：安装 GitHub Desktop

1. 打开 <https://desktop.github.com>。
2. 下载 macOS 版本并安装。
3. 打开 GitHub Desktop，登录你的 GitHub 账号。
4. 授权它访问你的仓库。

---

## 步骤 4：把本地项目推送到前端仓库

### 4.1 用 GitHub Desktop 克隆前端仓库

1. 打开 GitHub Desktop。
2. 点击 **File** → **Clone repository**。
3. 找到 `ai-workbench-fitness`，选择本地保存路径（例如 `~/Documents/GitHub/ai-workbench-fitness`）。
4. 点击 **Clone**。

### 4.2 复制项目文件

1. 把本目录下的所有文件（`index.html`、`css/`、`js/`、`data/`、`images/`、`icons/`、`manifest.json`、`service-worker.js`、`README.md`、`docs/`）复制到刚才克隆的本地仓库文件夹中。
2. 覆盖仓库中默认创建的 `README.md`。

### 4.3 提交并推送

1. 回到 GitHub Desktop，你应该能看到所有变更文件。
2. 在 **Summary** 框中填写：`初始化健身工作台 PWA`。
3. 点击 **Commit to main**。
4. 点击 **Push origin**。

---

## 步骤 5：开启 GitHub Pages

1. 浏览器打开 `https://github.com/你的用户名/ai-workbench-fitness`。
2. 点击上方 **Settings** 标签。
3. 左侧菜单找到 **Pages**。
4. 在 **Source** 部分：
   - Branch: 选择 **main**
   - Folder: 选择 **/(root)**
5. 点击 **Save**。
6. 等待 1-3 分钟，页面会显示访问链接：
   - `https://你的用户名.github.io/ai-workbench-fitness`

---

## 步骤 6：申请 GitHub Personal Access Token

PWA 需要这个 token 来自动写入数据仓库。

1. 点击右上角头像 → **Settings**。
2. 左侧最下方 **Developer settings**。
3. 左侧 **Personal access tokens** → **Tokens (classic)**。
4. 点击 **Generate new token (classic)**。
5. 输入 **Note**：`健身工作台同步`。
6. **Expiration**：选择 **No expiration**（或 90 天后重新申请）。
7. **Scopes**：勾选 **repo**（完整仓库权限）。
8. 点击页面底部 **Generate token**。
9. ⚠️ **立刻复制生成的 token**（页面关闭后无法再次查看）。

> 安全提示：这个 token 相当于你的 GitHub 密码，不要截图发给别人，也不要上传到公开仓库。

---

## 步骤 7：手机访问并配置 PWA

1. 在手机浏览器（Safari / Chrome）中打开：
   - `https://你的用户名.github.io/ai-workbench-fitness`
2. 首次打开后，点击浏览器菜单：
   - iOS Safari：底部分享按钮 → **添加到主屏幕**
   - Android Chrome：菜单 → **添加到主屏幕**
3. 从主屏幕打开应用，进入 **记录** 页面。
4. 点击 **同步到 GitHub**，输入：
   - **用户名**：你的 GitHub 用户名
   - **Token**：刚才复制的 token
   - **仓库名**：`ai-workbench-data`
5. 点击 **保存**。

---

## 步骤 8：验证同步

1. 填写一次训练记录，点击 **保存到本地**。
2. 点击 **同步到 GitHub**。
3. 浏览器打开 `https://github.com/你的用户名/ai-workbench-data`。
4. 查看是否出现 `fitness/logs/2026-08.json` 文件。
5. 如果文件出现且内容正确，说明自动同步已配置成功。

---

## 常见问题

### Q1: 同步失败，提示 401/403？

- Token 可能复制不完整或已过期。
- 重新申请 token，确保勾选了 **repo** 权限。

### Q2: GitHub Pages 打开是 404？

- 确认 Settings → Pages 中 Source 选择了 main/(root)。
- 等待 1-3 分钟再刷新。

### Q3: 图片显示不出来？

- 确认 `images/` 文件夹已 push 到仓库。
- 检查 GitHub Pages 链接是否正确。

### Q4: 手机添加到主屏幕后打开还是网页？

- 确认 `manifest.json` 和 `service-worker.js` 已 push。
- iOS 需要 Safari 的"添加到主屏幕"才能以 PWA 模式打开。
