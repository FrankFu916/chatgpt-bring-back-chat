# Sol Chat Picker

[安装 v0.4.0](https://raw.githubusercontent.com/FrankFu916/sol-chat-picker/v0.4.0/Sol-Retry.user.js) · [查看源码](Sol-Retry.user.js)

Chrome + Tampermonkey 用户脚本，适用于 ChatGPT 网页版普通对话。

- 在输入框的模型菜单选择 **Chat 6.2 Thinking（中、高、极高）** 或 **Chat 6 Pro**。右下角显示请求目标，刷新或新建对话后保留。
- 回复下方「更多操作」里的指定重试只影响该次生成。
- 选择「使用网页原生模型」取消保持。停用脚本后请刷新页面。

脚本匹配同源对话请求，修改 `model` 和 `thinking_effort`。浏览器仅保存档位，同一浏览器配置下的标签页和账号共享这一选择。无第三方上报，无自动更新。

非官方工具，依赖网页内部接口。实际路由和用量由服务端决定，页面改版可能导致失效。

## English

[Install v0.4.0](https://raw.githubusercontent.com/FrankFu916/sol-chat-picker/v0.4.0/Sol-Retry.user.js) with Tampermonkey and refresh ChatGPT. Tested in Chrome with the Chinese UI in regular chats.

Choose **Chat 6.2 Thinking** (中 Medium, 高 High, 极高 Extra High) or **Chat 6 Pro**. The composer shows the requested selection. It persists across chats, tabs and accounts in the same browser profile. A reply-menu override applies to one retry. Select **使用网页原生模型** to return to native settings.

This unofficial script changes `model` and `thinking_effort` on matching same-origin requests. It stores only the selection locally, with no third-party reporting or automatic updates. Internal interfaces can change. Server routing and usage limits still apply.
