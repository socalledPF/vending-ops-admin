# 智能售货柜运营后台

虚构业务的演示项目，用来在组件库之外检验 [hotshoe](https://github.com/socalledPF/frontend-bizkit)：依赖从 npm 安装，后端是真实的 RuoYi-Vue（[vending-ops-server](https://github.com/socalledPF/vending-ops-server)）。

```bash
echo 'API_TARGET=http://localhost:8080' > .env.local   # 后端地址
pnpm install
pnpm dev
```

- 骨架由 `pnpm create @hotshoe --template admin` 生成。
- `@hotshoe/*` 固定为精确版本：从 0.1.1 起步，依次升级到 0.1.2 和 0.2，每次记录改动。

## 端到端测试

`e2e/` 用 Playwright 在真实后端上走完六个页面、登录和受限账号。每次推送时，GitHub Actions 会用 `vending-ops-server` 临时启动一整套服务（MySQL、Redis、应用），测完随机器销毁，不接触线上环境。

在本地运行需要先用 Docker 启动后端，`E2E_SERVER_DIR` 指向它的目录（默认 `../vending-ops-server`）：

```bash
E2E_SERVER_DIR=../vending-ops-server pnpm test:e2e
```

- **验证码不关闭**，答案从 Redis 里读；账号密码取自后端目录的 `.env`。
- 每个测试自己造数据，结束时删除，失败也会删。例外是上传的文件：后端没有删除接口，会留在它的数据卷里。
- 后端在别的机器上时，设 `E2E_SERVER_HOST=用户@主机`，经 SSH 读取验证码。测试会往那个后端写数据，不要指向有真实数据的环境。

## 对接 RuoYi 的几个坑

- **修改用户会先清空角色和岗位**再按提交内容写回，所以编辑前必须取详情。
- **用户详情的 `postIds`、`roleIds` 在 `data` 之外**，请求库默认只返回 `data`，要加上 `ruoyiWholeResponse`，见 `views/system/user/api.ts`。
- **父子联动时，后端返回的已选菜单不含上级**，保存前要补上，否则整个目录会从侧栏消失，见 `utils/tree.ts`。
- **角色的两个联动标记不传会存成 `false`**，启停用时也要带上。
