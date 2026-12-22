# Supabase 多用户学习进度配置

网站继续使用 GitHub Pages 托管静态 HTML。Supabase 负责邮箱账号认证和学习进度云端存储，不需要单独购买服务器。

## 1. 创建 Supabase 项目

1. 打开 [Supabase Dashboard](https://supabase.com/dashboard)，注册并登录。
2. 点击 **New project**。
3. 选择 Organization，项目名称可填写 `fiber-review`。
4. 设置数据库密码并妥善保存。
5. 选择离主要使用者较近的 Region，创建项目，等待初始化完成。

## 2. 创建学习进度表

1. 进入刚创建的 Supabase 项目。
2. 打开左侧 **SQL Editor**，点击 **New query**。
3. 打开仓库文件 `04_HTML复习网站/supabase/setup.sql`，复制全部 SQL。
4. 粘贴到 SQL Editor，点击 **Run**。
5. 打开 **Table Editor**，确认出现 `learning_progress` 表。

SQL 已开启 RLS，并配置 select / insert / update / delete 四类策略。每条策略都要求 `user_id = auth.uid()`，数据库会强制用户只能访问自己的学习记录。

## 3. 配置邮箱登录与回跳地址

1. 打开 **Authentication → Sign In / Providers**（界面名称可能随 Supabase 版本调整）。
2. 确认 Email 登录方式已启用。
3. 建议保留邮箱验证，避免用户随意注册他人邮箱。
4. 打开 **Authentication → URL Configuration**。
5. 将 Site URL 设置为：

   `https://reallyhwh.github.io/optical-fiber-communications-review/`

6. 在 Redirect URLs 中加入同一个网址。如果界面支持通配符，可额外加入：

   `https://reallyhwh.github.io/optical-fiber-communications-review/**`

## 4. 配置网站连接信息

1. 在 Supabase 项目中打开 **Project Settings → API Keys**，或项目的 **Connect** 面板。
2. 复制 **Project URL**。
3. 复制 **Publishable key**（通常以 `sb_publishable_` 开头）。
4. 打开仓库文件：

   `04_HTML复习网站/assets/js/supabase-config.js`

5. 把占位内容替换为刚刚复制的 Project URL 和 Publishable Key，保存并提交到 main 分支。

示例格式：

```js
window.FIBER_SUPABASE_CONFIG = {
  url: "https://你的项目编号.supabase.co",
  publishableKey: "sb_publishable_你的公开密钥"
};
```

**安全注意：**

- 前端只能使用 Publishable Key（旧项目也可能显示 anon public key）。
- 绝对不能把 Secret Key 或 service_role key 放进 HTML、JavaScript、GitHub 或聊天消息。
- Publishable Key 本身是公开的，真正的数据隔离依赖 RLS 策略。不要关闭 RLS。

## 5. 部署和验收

1. 提交配置后，等待 GitHub Actions 的 Pages 部署完成。
2. 打开 [光纤通信复习网站](https://reallyhwh.github.io/optical-fiber-communications-review/)。
3. 点击顶部 **登录 / 注册**，注册一个邮箱账号并完成邮箱验证。
4. 登录后勾选任意一节的学习进度，页面会自动同步。
5. 退出登录，再用另一个邮箱注册 / 登录，确认第二个账号的进度独立。
6. 用同一账号在另一台设备登录，确认进度能够同步。

## 6. 旧进度迁移

浏览器中原来使用 localStorage 保存的旧进度不会自动归到任何人名下。

首次登录时，如果当前浏览器发现旧进度，会询问是否迁移到当前账号。只有确认这些旧进度属于自己时才选择确定。迁移成功后，旧记录会写入当前账号，并从旧的匿名本地键中清除。

## 当前行为

- Supabase 尚未配置：网站继续以本地模式运行，便于预览。
- Supabase 配置完成但未登录：可以浏览内容，学习进度勾选项会锁定。
- 登录后：读取当前账号的云端进度，勾选后自动保存。
- 退出登录：不显示其他账号的进度。
