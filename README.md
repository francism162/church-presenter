# Church Presenter: User Guide

A Windows app for Sunday services. It shows song lyrics, Bible verses and PowerPoint slides on the projector, while your laptop shows the controls.

## 1. Install (Windows 10 or 11)

1. Copy **ChurchPresenter-Portable-1.0.0.exe** to the laptop (Desktop or Documents).
2. Double-click it. Nothing to install: it opens directly. The first start takes about 10 seconds.
3. If Windows shows **"Windows protected your PC"**, click **More info**, then **Run anyway**. This appears because the app is new and not signed with a paid certificate.
4. Optional: right-click the file, choose **Send to > Desktop (create shortcut)**.

Your songs, settings and imported Bibles are saved in `%APPDATA%\Church Presenter`, so you keep them when you update the app.

## 2. Connect the projector

1. Plug in the projector.
2. Press **Windows key + P** and choose **Extend** (not "Duplicate").
3. Start Church Presenter. It finds the projector by itself and fills it with a clean screen. Your laptop shows the control panel.
4. If you have more than one extra screen, use the screen picker at the top to choose the projector.
5. Without a projector, the app opens a small "projector window" so you can practise.

## 3. During the service

| Key | What it does |
|---|---|
| → or Space or Page Down | Next slide or verse |
| ← or Page Up | Previous slide |
| B | Black screen (press again to come back) |
| C | Hide text and keep the background |
| L | Show the church logo |
| Esc | Clear the screen |

Presentation clickers (wireless remotes) work as well.

Click any slide in the middle area to show it right away. The right side shows what is **LIVE** on the projector and what comes **Next**.

## 4. Bible

- Open the **Bible** tab and type a reference in the big box, then press **Enter**. Book names work in English, Tagalog or Hiligaynon, and short forms work too:
  `John 3:16`, `Juan 3:16-18`, `jn 3 16`, `Mga Awit 23`, `Ps 23`, `1 Cor 13:4-7`, `Rom 8:28-9:2`, `Binuhatan 2:38`.
- **Enter** shows the verse on the projector straight away. **Shift+Enter** only opens it on your screen.
- Press → to move to the next verse while the pastor reads.
- **Also show** puts a second translation under the first one, for example KJV with Tagalog.
- Use the word search box to find a verse when you don't know where it is (for example "shepherd" or "pag-ibig").

### Bibles included

| Short name | Translation | Language | Licence |
|---|---|---|---|
| KJV | King James Version (1769) | English | Public domain |
| WEB | World English Bible | English | Public domain |
| ADB | Ang Dating Biblia (1905) | Tagalog | Public domain |

### Adding Hiligaynon (two minutes, one time only)

The free Hiligaynon Bible is **Ang Pulong Sang Dios (Biblica® Libre)**. Biblica allows free use under the CC BY-SA 4.0 licence. This app could not download it for you, so please add it once:

1. In the app, click **⚙ Settings**, then **Get the Hiligaynon Bible…**. Your web browser opens the ebible.org page and the form fills in by itself.
2. On that page, download the **USFM** zip file (`hil_usfm.zip`).
3. Back in Settings, click **Choose Bible file and import…** and pick the zip you downloaded.
4. "HIL" now appears in the Bible version lists.

Other translations from ebible.org (for example Cebuano) can be added the same way. Popular modern versions such as NIV, NKJV, ESV, MBBTAG (Magandang Balita) and ASND are copyrighted. They are not included and need permission from their publishers.

## 5. Songs

- The **Songs** tab has a search box that searches both titles and lyrics.
- **+ New song** opens the editor. Paste the lyrics and leave an **empty line between slides**. You can label parts:

  ```
  [Verse 1]
  first line
  second line

  [Chorus]
  chorus line one
  chorus line two

  [Verse 2]
  ...
  ```

  If you write the chorus once, the app shows it again after every verse. You can turn that off in the editor.
- **Import** loads `.txt` files. Use one song per file (the file name becomes the title), or put many songs in one file separated by a line with `---`. Each song can start with `Title: ...` and `Author: ...` lines.
- **Backup** saves all songs into one file. Use **Import** on another computer to load that file.

**About copyright:** most modern worship songs (Hillsong, Elevation, Planetshakers, Tagalog worship songs and others) are copyrighted. Churches normally display them under a **CCLI Church Copyright License**. If your church has one, enter the CCLI song number in the song editor and it will appear on the first slide. Hymns from before about 1927 are usually public domain.

## 6. PowerPoint, PDF and pictures

- In the **PowerPoint** tab, click **Open PowerPoint, PDF or picture…**, or drag files onto the window.
- **With Microsoft PowerPoint installed**, slides look exactly like they do in PowerPoint, including pictures and fonts. Animations and videos inside slides are not played. Each slide shows in its final state.
- **Without PowerPoint**, install the free **LibreOffice** (libreoffice.org). It works almost as well.
- With neither installed, the app shows only the text of `.pptx` slides.
- The first time you open a file it takes a few seconds to prepare. After that, it opens instantly.
- PDFs and pictures (JPG or PNG) work without any extra software.

## 7. Plan the service ahead

Click **+ Add to service** on any song, Bible passage or presentation, or double-click a song. The **Service** tab keeps the order. Use ▲ ▼ to reorder, then **Save…** to save it for Sunday and **Open…** to load it again.

## 8. Settings (⚙)

- Background colour or background picture, darkening for pictures, font, text colours, maximum text size, bold, ALL CAPS, text shadow, and how many lines fit on one lyric slide.
- **Church logo**: shown when you press **L** or click ★ Logo.

## Troubleshooting

- **Projector shows my desktop and not the slides:** press Windows+P, choose **Extend**, then click **Turn off** and **Turn on** at the top of the app.
- **Text looks small:** raise "Largest text size" in Settings, or lower "Most lines on one lyric slide".
- **PowerPoint file won't open:** install LibreOffice, or save the file as PDF in PowerPoint and open the PDF.
