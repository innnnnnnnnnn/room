# 密室脫逃：暖光咖啡館的失竊案（網頁版）

15 分鐘推理密室脫逃，小品單頁遊戲（純前端，免伺服器）。

## 玩法
1. 打開 `index.html`（Chrome/Edge/Safari 都可）。
2. 依畫面探索、收集線索。
3. 用右側「解碼器」輸入 4 位數密碼。
4. 成功後做最後指認，完成逃脫。

## 小提醒
- 右側筆記會自動保存（localStorage）。
- 右上角「重來」可清空進度。

## 開發（可選）
若你想用本機伺服器：

```bash
cd project/escape-room
python3 -m http.server 5173
# 然後打開 http://localhost:5173
```
