# 钓鱼邮件 AI 识别（Phishing Email Detector）

一款基于大模型的钓鱼邮件文本识别浏览器扩展（支持 Chrome / Edge）。打开网页邮件后，插件自动读取当前页面文字，调用 DeepSeek 大模型判断是否为钓鱼邮件，输出风险等级、可疑特征与风险说明。

## 功能特性

- **自动读取**：打开网页邮件后点开插件，自动抓取当前页面文字，无需手动复制粘贴
- **一键识别**：判断是否为钓鱼邮件，输出风险等级（高 / 中 / 低）
- **特征标注**：列出可疑特征（伪造发件人、虚假链接、诱导话术、索取敏感信息等）
- **灵活输入**：支持右键选中文本识别、手动粘贴 / 编辑
- **本地配置**：API Key 保存在浏览器本地存储，可随时修改

## 技术栈

- Chrome Extension Manifest V3
- 原生 JavaScript（无框架、无构建依赖）
- DeepSeek API（OpenAI 兼容格式，JSON 结构化输出）
- Chrome API：`scripting`、`activeTab`、`contextMenus`、`storage`

## 目录结构

```
├── manifest.json      # 扩展配置（Manifest V3）
├── background.js      # 右键菜单（选中文本识别）
├── popup.html         # 弹窗界面
├── popup.css          # 弹窗样式
├── popup.js           # 核心逻辑：读取页面文字 + 调用模型 + 渲染结果
└── icons/             # 图标（16 / 48 / 128）
```

## 本地安装

1. 打开 `chrome://extensions`（Edge 为 `edge://extensions`）
2. 打开右上角「开发者模式」
3. 点击「加载已解压的扩展程序」，选择本目录

## 使用

1. 点击插件图标 → 点击右上角齿轮 → 填入 DeepSeek API Key → 保存
2. 打开一封网页邮件（Gmail / QQ 邮箱 / Outlook Web 等）
3. 点击插件图标 → 自动读取页面文字并识别
4. 结果展示：是否为钓鱼邮件 + 风险等级 + 可疑特征 + 风险说明

## 配置

| 项 | 说明 |
|---|---|
| DeepSeek API Key | 在插件设置中填写，保存在 `chrome.storage.local` |
| 模型 | `deepseek-chat`（可在 `popup.js` 顶部修改 `MODEL`） |

## 隐私说明

识别时插件会将当前页面文字发送到 DeepSeek API；不收集、不存储、不共享任何用户数据。
