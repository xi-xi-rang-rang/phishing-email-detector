const API_URL = "https://api.deepseek.com/chat/completions";
const MODEL = "deepseek-chat";

const SYSTEM_PROMPT = `你是一名资深网络安全专家，擅长识别钓鱼邮件。请分析用户提供的邮件文本，判断其是否为钓鱼邮件。

重点识别以下钓鱼特征：
1. 伪造发件人或冒用知名机构身份
2. 虚假链接：链接文字与实际跳转地址不符、短链接、IP 直连、可疑域名
3. 诱导性话术：制造紧迫感、威胁（账号冻结）、利诱（中奖、补贴）
4. 索取敏感信息：密码、验证码、银行卡、身份证
5. 异常：语法拼写错误、称呼含糊、可疑附件

严格只输出一个 JSON 对象，不要输出任何其他文字，格式如下：
{
  "is_phishing": true,
  "risk_level": "高",
  "suspicious_features": ["特征1", "特征2"],
  "explanation": "简要风险说明"
}
其中 risk_level 取值仅限：高 / 中 / 低。`;

document.addEventListener("DOMContentLoaded", async () => {
  const analyzeBtn = document.getElementById("analyze-btn");
  const readPageBtn = document.getElementById("read-page-btn");
  const settingsBtn = document.getElementById("settings-btn");
  const saveKeyBtn = document.getElementById("save-key");
  const apiKeyInput = document.getElementById("api-key");
  const mailText = document.getElementById("mail-text");
  const settingsPanel = document.getElementById("settings-panel");

  const keyData = await chrome.storage.local.get("apiKey");
  if (keyData.apiKey) apiKeyInput.value = keyData.apiKey;

  const pending = await chrome.storage.local.get("pendingText");
  let autoText = "";
  if (pending.pendingText) {
    autoText = pending.pendingText;
    chrome.storage.local.remove("pendingText");
  } else {
    autoText = await getPageText();
  }
  if (autoText) mailText.value = autoText;

  settingsBtn.addEventListener("click", () => {
    settingsPanel.classList.toggle("hidden");
  });

  saveKeyBtn.addEventListener("click", async () => {
    await chrome.storage.local.set({ apiKey: apiKeyInput.value.trim() });
    settingsPanel.classList.add("hidden");
    showStatus("API Key 已保存", "ok");
  });

  analyzeBtn.addEventListener("click", async () => {
    const text = mailText.value.trim();
    if (!text) {
      showStatus("没有可识别的文本，请打开网页邮件或手动粘贴", "error");
      return;
    }
    const apiKey = (await chrome.storage.local.get("apiKey")).apiKey;
    if (!apiKey) {
      settingsPanel.classList.remove("hidden");
      showStatus("请先设置 DeepSeek API Key", "error");
      return;
    }
    analyze(text, apiKey);
  });

  readPageBtn.addEventListener("click", async () => {
    readPageBtn.disabled = true;
    const text = await getPageText();
    readPageBtn.disabled = false;
    if (text) {
      mailText.value = text;
      showStatus("已读取当前页面文字（" + text.length + " 字）", "ok");
    } else {
      showStatus("无法读取当前页面（可能是浏览器内置页面），请手动粘贴", "error");
    }
  });

  if (keyData.apiKey && mailText.value.trim()) {
    analyze(mailText.value.trim(), keyData.apiKey);
  }
});

async function getPageText() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return "";
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPageText
    });
    return (results && results[0] && results[0].result) || "";
  } catch (e) {
    return "";
  }
}

function extractPageText() {
  const sel = window.getSelection().toString().trim();
  if (sel) return sel;

  const selectors = [
    'div[role="main"]', '.message-body', '.mail-body', '.email-body',
    'div[data-message-body]', '.a3s', '.gs', 'article'
  ];
  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el && el.innerText && el.innerText.trim().length > 20) {
      return el.innerText;
    }
  }

  const body = document.body ? document.body.innerText : "";
  return body.slice(0, 8000);
}

function showStatus(msg, type) {
  const status = document.getElementById("status");
  status.textContent = msg;
  status.className = "status " + type;
  status.classList.remove("hidden");
}

function showResult(data) {
  const result = document.getElementById("result");
  result.classList.remove("hidden");

  const badge = document.getElementById("risk-badge");
  const level = (data.risk_level || "低").toString();
  badge.textContent = (data.is_phishing ? "钓鱼邮件" : "正常邮件") + " · 风险" + level;
  badge.className = "badge " +
    (level === "高" ? "high" : level === "中" ? "medium" : "low");

  const features = document.getElementById("features");
  features.innerHTML = "";
  (data.suspicious_features || []).forEach((f) => {
    const li = document.createElement("li");
    li.textContent = f;
    features.appendChild(li);
  });
  if (!data.suspicious_features || data.suspicious_features.length === 0) {
    features.innerHTML = "<li>未发现明显可疑特征</li>";
  }

  document.getElementById("explanation").textContent = data.explanation || "";
}

async function analyze(text, apiKey) {
  const analyzeBtn = document.getElementById("analyze-btn");
  const result = document.getElementById("result");

  analyzeBtn.disabled = true;
  result.classList.add("hidden");
  showStatus("正在分析...", "ok");

  try {
    const resp = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + apiKey
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text }
        ],
        temperature: 0.2,
        response_format: { type: "json_object" }
      })
    });

    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error("请求失败(" + resp.status + "): " + errText);
    }

    const data = await resp.json();
    const content = data.choices[0].message.content;
    const parsed = JSON.parse(content);
    showResult(parsed);
    showStatus("分析完成", "ok");
  } catch (e) {
    showStatus("分析失败: " + e.message, "error");
  } finally {
    analyzeBtn.disabled = false;
  }
}
