# ChatGPT – Bring Back Chat Mode

Choose **Chat Thinking** or **Chat Pro** again in the ChatGPT web model picker. Keep your reasoning effort and check each reply’s model ID in regular chats and in new or existing project chats.

[Greasy Fork](https://greasyfork.org/en/scripts/613060) · [Install v0.6.1 from GitHub](https://raw.githubusercontent.com/FrankFu916/chatgpt-bring-back-chat/v0.6.1/Sol-Retry.user.js) · [MIT](LICENSE)

Install one copy with Tampermonkey and refresh ChatGPT. The GitHub version requires manual updates.

- **Model** — In the composer, choose **Chat 6.2 Thinking** (Medium, High, or Extra High) or **Chat 6 Pro**. Select **Use native model** to restore the website’s settings. A reply-menu override applies to one retry.
- **Language** — Use the controls at the bottom of the model picker. **Auto** follows the ChatGPT page language first, then your browser language. Choosing English or Chinese changes only the script and persists across reloads.
- **Reply details** — Click the model ID beside **…** to compare the request with the server response. After a refresh, only fields available in chat history remain.

This unofficial script updates `model` and `thinking_effort` on matching same-origin requests. It cannot restore retired models or change account access. The server determines which model handles each request.

Model and language preferences are shared across tabs and accounts in the same browser profile. Monitoring data stays in page memory. The script sends no data to third parties.

## ChatGPT 找回 Chat 模式

在 ChatGPT 网页版的模型菜单里重新选择 **Chat Thinking** 或 **Chat Pro**，保留推理档位，查看每条回复的模型编号。支持普通聊天和项目中的新旧会话。

[Greasy Fork 中文页](https://greasyfork.org/zh-CN/scripts/613060) · [从 GitHub 安装 v0.6.1](https://raw.githubusercontent.com/FrankFu916/chatgpt-bring-back-chat/v0.6.1/Sol-Retry.user.js) · [MIT 许可](LICENSE)

用篡改猴任选一个来源安装，刷新 ChatGPT。请只启用一个版本。GitHub 版需手动更新。

- **模型**　打开输入框的模型菜单，选择 **Chat 6.2 Thinking**（中、高、极高）或 **Chat 6 Pro**。选择「使用网页原生模型」可恢复网页设置。回复菜单中的指定重试只影响一次。
- **语言**　在模型菜单底部选择「自动」「中文」或「English」。自动模式优先使用 ChatGPT 网页语言，其次使用浏览器语言。手动选择只影响脚本，刷新后仍然有效。
- **回复详情**　点击回复下方「…」右侧的模型编号，分别核对请求和服务器回传的模型与推理强度。刷新后只能显示历史消息保留的字段。

这是非官方脚本，按选择修改同源对话请求中的 `model` 和 `thinking_effort`。脚本无法恢复已下线的模型或改变账号权限，实际分配以服务端为准。

同一浏览器配置下的标签页和账号共用模型和语言偏好。监测记录只保留在页面内存中，脚本不向第三方发送数据。
