# 协作说明

当前远端仓库：<https://github.com/BTFzds/Upeace>

## 1. 开发前准备

1. 让小程序管理员在微信公众平台「成员管理」中把你加为**项目成员 → 开发者**。
2. 安装微信开发者工具和 Node.js 20+。
3. 在自己的电脑上拉取仓库：

```bash
git clone git@github.com:BTFzds/Upeace.git
cd Upeace
npm test
```

4. 用微信开发者工具导入仓库目录，AppID 使用 `wxd27a61e8fd9cc2e0`。
5. 不要提交 `project.private.config.json`、AppSecret、代码上传密钥、`.env` 或任何私有证书。

角色约定：

- 写代码的人：小程序项目成员「开发者」+ GitHub 仓库协作者；
- 只体验产品的人：小程序「体验成员」，不需要 GitHub 权限；
- 管理员权限只给核心负责人。小程序开发者默认拥有较高的云开发权限，管理员需要在云开发控制台按需收紧。

## 2. 分支和提交

建议约定：

- `main` 保持可用，不直接提交功能代码；
- 功能分支用 `feature/简短功能名`，修复用 `fix/简短问题名`；
- 每个功能或修复单独一个 Pull Request；
- 合并前至少一人 review；
- 合并前必须通过 `npm run check` 和 `npm test`。

示例：

```bash
git checkout -b feature/cloud-ticket-api
# 开发
npm run check
npm test
git add .
git commit -m "feat: add cloud ticket API"
git push -u origin feature/cloud-ticket-api
```

GitHub 仓库建好后，建议由管理员在 Settings → Branches 中开启 `main` 的分支保护，要求 PR 和测试通过后再合并。

## 3. 本地运行与测试

```bash
npm run check   # 检查 JavaScript 语法
npm test        # 业务规则测试
```

当前测试只覆盖本地演示数据层，不依赖微信运行时。`tests/helpers/fake-wx.js` 用内存模拟了 `wx.getStorageSync` 等接口。

## 4. 开发约束

- 页面不得绕过 `utils/store.js`（云开发阶段改为 `services/`）直接改数据。
- 所有涉及权限的规则，必须在数据层/云函数里校验，不能只靠页面隐藏按钮。
- 图片选完后先压缩；云开发阶段改为上传云存储，不再把临时路径写入业务数据。
- 新增通知时带 `circleId`。
- 不要给普通成员开放管理员接口；圈子创建人不可移除或降级。
- 任何涉及金额、隐私、删除的数据操作要单独说明和 review。

## 5. 目录

```text
pages/          小程序页面
utils/          数据层与工具
components/     组件
tests/          Node 测试
docs/           研究、审计与整改记录
reference/      原始资料快照，不参与小程序打包
```

## 6. 文档

- [项目研究](docs/Palord-项目研究.md)
- [整改前审计](docs/Palord-整改前审计.md)
- [第一批整改记录](docs/Palord-第一批整改记录.md)
- [视觉规范与设计提示词](docs/Palord-设计系统.md)
