# 特效版免費素材與授權

- three.js r160 及 examples 加件（Sky、Reflector、BokehPass、UnrealBloomPass、RGBELoader、Water 相關、waternormals.jpg）：MIT License，https://github.com/mrdoob/three.js
- HDRI `kloofendal_48d_partly_cloudy_puresky_2k.hdr`：Poly Haven，CC0 1.0，https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
- 花瓣／葉片／花叢貼圖：本專案程序生成，CC0
- 步道油彩渦紋 `path-swirl.jpg`、水面彩帶 `water-swirl.jpg`、焦散 `caustics.png`：本專案程序生成，CC0
- 地形、樹葉實例、神光柱、蝴蝶與飛鳥為程序幾何，無第三方模型

## 第三輪（v3）新增
- 樹皮 `bark_brown_02_diff_512.jpg`、`bark_brown_02_nor_gl_512.jpg`：Poly Haven「Bark Brown 02」（作者 Rob Tuytel），CC0 1.0，https://polyhaven.com/a/bark_brown_02（原 1k 檔縮成 512）
- 扶桑花瓣 `v3-hibiscus-coral/peach/rose.png`、櫻花 `v3-sakura-white.png`（以實例色染成粉／白／緋紅）、落瓣 `v3-petal-fall.png`、閃光 `v3-glint.png`、散景光點 `v3-mote.png`、雲片 `v3-cloud.png`、蝶翼 `v3-wing.png`：本專案以 Python 程序生成，CC0
- 牛的絨毛凹凸貼圖：執行時以 canvas 程序生成，CC0
- 分枝樹幹、杯狀花瓣、雄蕊柱、絲緞飄帶、圓潤軀幹：程序幾何，無第三方模型
- 後製（深度霧、遮擋式神光、景深散景、膠片顆粒、暗角）：本專案自寫 shader；色調映射用 three.js 內建 ACES（MIT）

## 第四輪（v4）新增
- 背景音樂 `assets/audio/fx-garden-harp-loop.mp3`：〈A New Town (RPG Theme)〉豎琴獨奏，作者 cynicmusic（The Cynic Project / pixelsphere.org / cynicmusic.com），授權 CC0 1.0（公眾領域，可商用），來源 https://opengameart.org/content/a-new-town-rpg-theme （原檔 025_A_New_Town.mp3）。作者希望署名：Music by The Cynic Project / pixelsphere.org / cynicmusic.com。本專案處理：重採樣 44.1kHz、取前 58 秒並把尾音淡入開頭做成無縫循環、音量對齊原配樂（平均約 -23 dB）。原 App 的 `h-game-lobby.mp3` 未改動（特效版不再載入）。
- 宮殿塔樓、洋蔥圓頂、金飾拱廊、遠景城堡：程序幾何；石材拱窗、圓頂鱗片、蝴蝶翅膀貼圖集（8 種）、油彩條紋流貼圖：執行時以 canvas 程序生成，CC0
- 飛鳥（成群拍翅／滑翔、樹梢小鳥）與蝴蝶：程序幾何＋自寫 GPU 拍翅 shader，無第三方模型

## 耶誕季節背景音樂（2026-12-10）
- 耶誕背景音樂 `assets/audio/fx-xmas-deck-the-halls-loop.mp3`：〈Deck the Halls〉，美國空軍樂隊合唱團 Singing Sergeants（United States Air Force Band, The Singing Sergeants），專輯《Light One Candle》（2004 年錄音）第 14 軌，編曲 MSgt Robert Thurston，歌詞 Thomas Oliphant（1873 年逝世）。授權：公眾領域（美國聯邦政府雇員公務作品，PD US Air Force；Public Domain Mark 1.0），來源 https://commons.wikimedia.org/wiki/File:Deck_the_Halls_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3 （空軍原始發布頁 https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/ ）。
- 內容確認：用 Demucs（htdemucs）分離人聲，人聲軌 -23.7 LUFS、伴奏軌 -29.8 LUFS；以 Whisper medium 轉錄人聲軌，歌詞為「Deck the halls with boughs of holly, fa la la la la… 'Tis the season to be jolly… Don we now our gay apparel…」，確認是真人合唱在唱。
- 本專案處理：去掉內嵌封面圖、去掉開頭空白（從 0.27 秒起）、尾端用 50 毫秒等功率交叉淡化把結尾殘響接回開頭，做成 20.000 秒（882,000 取樣，44.1kHz 立體聲）無縫循環；循環接點前後的停頓約 1 秒，和曲中樂句之間的換氣停頓相近；音量 +2.4 dB 對齊原本豎琴配樂（兩者整體響度都約 -21 LUFS）；MP3 192 kbps。
- 何時播放：跟耶誕場景用同一個開關 `xmasActive()`（台北時間 12/10–12/29 自動開啟，`?xmas=1` 強制開、`?xmas=0` 強制關）；網址有明確指定 `?music=` 時不替換。耶誕關閉時仍是原本的 `fx-garden-harp-loop.mp3`。
- 線上部署：同一個 MP3 以 base64 文字封包 `assets/fxpack/xmas-00.txt`（`assets/fxpack/index.json` 的 `xmas` 封包）提供，由 `assets/fxpack.js` 還原成原始位元組再播放。
