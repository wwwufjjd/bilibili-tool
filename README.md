# Bilibili Userscripts

两个自用的 B站油猴脚本，装到 Tampermonkey / Violentmonkey 里就能用。

- **B站收藏夹封面提取**：在收藏夹页面批量提取视频封面。
- **B站直播分区筛选**：在直播分区页面按观众数、粉丝数、舰长数筛选直播间。

## 脚本一：B站收藏夹封面提取

![B站收藏夹封面提取](assets/favorites-cover-extractor.png)

用于 B站收藏夹页面。打开收藏夹后，脚本会弹出封面提取面板，可以把收藏夹里的视频封面集中列出来。

常用功能：

- 批量提取收藏夹视频封面
- 自动跳过失效视频
- 支持全选、取消全选、反选
- 支持复制图片链接
- 支持导出 TXT / CSV / HTML
- 支持选择文件夹下载
- 支持把选中的封面打包成 ZIP

脚本文件：

```text
scripts/bilibili-fav-cover-extractor-enhanced.user.js
```

适用页面：

```text
https://space.bilibili.com/*/favlist*
https://www.bilibili.com/medialist/detail/*
https://www.bilibili.com/list/ml*
```

## 脚本二：B站直播分区筛选

![B站直播分区筛选](assets/live-area-filter.png)

用于 B站直播分区页面。打开直播分区后，右上角会出现筛选面板，可以按直播间数据筛掉不想看的内容。

常用功能：

- 按真实观看人数筛选
- 按粉丝数筛选
- 按舰长数筛选
- 支持自动向下滚动加载
- 保存筛选条件后刷新页面继续生效

脚本文件：

```text
scripts/bilibili-live-area-filter-helper-v4.user.js
```

适用页面：

```text
https://live.bilibili.com/*
```

## 安装方法

先安装一个脚本管理器：

- Tampermonkey
- Violentmonkey

然后打开本仓库里的 `.user.js` 脚本文件，点击 Raw，脚本管理器会自动弹出安装页面。

GitHub Raw 地址格式：

```text
https://raw.githubusercontent.com/你的用户名/你的仓库名/main/scripts/bilibili-fav-cover-extractor-enhanced.user.js
https://raw.githubusercontent.com/你的用户名/你的仓库名/main/scripts/bilibili-live-area-filter-helper-v4.user.js
```

把 `你的用户名` 和 `你的仓库名` 换成自己的 GitHub 信息即可。

## 上传到 GitHub

网页上传最简单：

1. 新建 GitHub 仓库
2. 把这些文件拖进去上传
3. 提交保存
4. README 会自动显示成说明页

也可以用 Git：

```bash
git init
git add .
git commit -m "Add bilibili userscripts"
git branch -M main
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

## 说明

这两个脚本只是为了方便个人浏览和整理内容，不要高频请求接口，也不要用于批量滥用。

## License

MIT
