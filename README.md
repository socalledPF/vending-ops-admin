# 智能售货柜运营后台

虚构业务的演示项目，用来在组件库之外检验 [hotshoe](https://github.com/socalledPF/frontend-bizkit)：依赖从 npm 安装，后端是真实的 RuoYi-Vue（[vending-ops-server](https://github.com/socalledPF/vending-ops-server)）。

```bash
echo 'API_TARGET=http://localhost:8080' > .env.local   # 后端地址
pnpm install
pnpm dev
```

- 骨架由 `pnpm create @hotshoe --template admin` 生成。
- `@hotshoe/*` 固定为精确版本：从 0.1.1 起步，依次升级到 0.1.2 和 0.2，每次记录改动。

## 对接 RuoYi 的几个坑

- **修改用户会先清空角色和岗位**再按提交内容写回，所以编辑前必须取详情。
- **用户详情的 `postIds`、`roleIds` 在 `data` 之外**，见 `views/system/user/api.ts` 的 `wholeResponse`。
- **父子联动时，后端返回的已选菜单不含上级**，保存前要补上，否则整个目录会从侧栏消失，见 `utils/tree.ts`。
- **角色的两个联动标记不传会存成 `false`**，启停用时也要带上。
