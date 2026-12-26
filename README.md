# Sol Chat Picker

[Greasy Fork](https://greasyfork.org/en/scripts/613060-chatgpt-网页模型偏好) · [GitHub 安装 / Install v0.5.3](https://raw.githubusercontent.com/FrankFu916/sol-chat-picker/v0.5.3/Sol-Retry.user.js) · [MIT](LICENSE)

## 中文

记住你在 ChatGPT 网页版选择的模型和推理档位。点击回复下方的模型编号，对比请求与回传值。

用 Tampermonkey 从上方任选一个来源安装，刷新 ChatGPT。两个版本请只启用一个。

- 在输入框的模型菜单选择 **Chat 6.2 Thinking**（中、高、极高）或 **Chat 6 Pro**。选择「使用网页原生模型」可取消。回复菜单中的指定重试只影响一次。
- 输入框显示请求目标，回复下方「…」右侧优先显示服务器回传的模型编号。点击编号可分别核对模型和推理强度。刷新后只显示历史记录中可用的字段。

脚本按选择修改同源对话请求中的 `model` 和 `thinking_effort`。模型偏好保存在本地，同一浏览器配置下的标签页和账号共用。监测记录只保留在页面内存中，不向第三方发送数据。GitHub 版需手动更新。

## English

Keep your Thinking or Pro selection and reasoning effort across ChatGPT chats. Click a reply’s model ID to compare the request with the server response.

Install from either link above with Tampermonkey, then refresh ChatGPT. Enable only one copy.

- Choose **Chat 6.2 Thinking** (中 Medium, 高 High, 极高 Extra High) or **Chat 6 Pro** in the composer. Select **使用网页原生模型** to restore native controls. A reply-menu override applies to one retry.
- The composer shows your requested model. The ID beside **…** under a reply prioritizes the server response. Click it to compare the model and effort separately. After a refresh, only fields available in chat history remain.

The script updates `model` and `thinking_effort` on matching same-origin chat requests. Tabs and accounts in the same browser profile share the locally saved preference. Monitoring data stays in page memory. No data is sent to third parties. The GitHub version requires manual updates.
