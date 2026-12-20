# Christmas backgrounds generator

Draws the Christmas pictures and video loops in `data/backgrounds/christmas` with a canvas (no photos, nothing copyrighted).

    npm i puppeteer-core          # once, in this folder
    node render.js still out/stills      # 1920x1080 JPGs (video posters are the first frame)
    CRF=19 node render.js video out/videos   # 12-second seamless MP4 loops (needs ffmpeg)

Scenes are in `scenes.js`; drawing helpers in `lib.js`.
