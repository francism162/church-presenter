# Praisenter: User Guide

A Windows app for Sunday services. It shows song lyrics, Bible verses and PowerPoint slides on the projector, while your laptop shows the controls.

## 1. Install (Windows 10 or 11)

1. Download Praisenter 1.17: https://raw.githubusercontent.com/francism162/church-presenter/downloads/Praisenter-1.17.exe
2. Double-click it. Nothing to install: it opens directly. On the first start, stay connected to the internet: Praisenter gets its pictures (97 MB) once. After that it works without internet.
   For a laptop without internet, put https://raw.githubusercontent.com/francism162/church-presenter/downloads/Praisenter-Pictures-1.zip next to the .exe.
3. If Windows shows **"Windows protected your PC"**, click **More info**, then **Run anyway**. This appears because the app is new and not signed with a paid certificate.
4. Optional: right-click the file, choose **Send to > Desktop (create shortcut)**.

Your songs, settings and imported Bibles are saved in `%APPDATA%\Praisenter`, so you keep them when you update the app.

## 2. Connect the projector

1. Plug in the projector.
2. Press **Windows key + P** and choose **Extend** (not "Duplicate").
3. Start Praisenter. It finds the projector by itself and fills it with a clean screen. Your laptop shows the control panel.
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
| 1 to 5 | Jump to worship song 1 to 5 |
| Esc | Clear the screen |

Presentation clickers (wireless remotes) work as well.

Click any slide in the middle area to show it right away. The right side shows what is **LIVE** on the projector and what comes **Next**.

**Black**, **Clear** and **Logo** fade in and out smoothly. Only the LIVE picture and the projector itself have moving backgrounds; the small slides and the Next picture stay still so the laptop runs smoothly.

## 4. Worship set (praise and worship)

The **🎤 Worship** tab has 5 song slots (most Sundays you'll use 3).

1. Click **Pick song** on a slot and search by title, author or a line of the lyrics.
2. Click **🎨 Style** to choose that song's own background (including moving ones) and font. Anything you don't change uses the default song look from Settings.
3. During worship, click a slot, the **1 to 5** buttons above the live preview, or press **1 to 5** on the keyboard. The song appears with its own style, and → moves through the lyrics.

The slots are saved, so you can prepare them before Sunday.

### Backup in PowerPoint

Click **📽 Save songs as PowerPoint** under the slots. Praisenter makes a separate `.pptx` file with only the lyrics of the songs in the slots, in slot order (song 1 first). The slides are split the same way Praisenter shows them, starting with each song's title slide, and each song keeps its own background, font and colour. The lyrics stay editable text; the background becomes a picture (moving backgrounds become still).

Keep the file on the laptop or a USB stick. If Praisenter does not work on Sunday, open the file in Microsoft PowerPoint and press **F5**. The notes under each slide say which part of the song it is (Verse 1, Chorus and so on). The file is saved in `Documents\Praisenter\Sermons` unless you choose another folder.

## 5. Bible

- Open the **Bible** tab and type a reference in the big box, then press **Enter**. Book names work in English, Tagalog or Hiligaynon, and short forms work too:
  `John 3:16`, `Juan 3:16-18`, `jn 3 16`, `Mga Awit 23`, `Ps 23`, `1 Cor 13:4-7`, `Rom 8:28-9:2`, `Binuhatan 2:38`.
- **Enter** shows the verse on the projector straight away. **Shift+Enter** only opens it on your screen.
- Press → to move to the next verse while the pastor reads.
- Hold **Shift** (or Ctrl) and click several verses to put them **together on one slide**. The text gets smaller so it all fits.
- **Also show** puts a second translation under the first one, for example KJV with Tagalog.
- Use the word search box to find a verse when you don't know where it is (for example "shepherd" or "pag-ibig").

### Bibles included

| Short name | Translation | Language | Licence |
|---|---|---|---|
| KJV | King James Version (1769) | English | Public domain |
| WEB | World English Bible | English | Public domain |
| ADB | Ang Dating Biblia (1905) | Tagalog | Public domain |
| HIL1912 | Ang Biblia 1912 (Lund & Manikan) | Hiligaynon | Public domain. So far it has only 12 books: Genesis to Joshua, Matthew to Romans |

### Adding the full modern Hiligaynon Bible (two minutes, one time only)

The free Hiligaynon Bible is **Ang Pulong Sang Dios (Biblica® Libre)**. Biblica allows free use under the CC BY-SA 4.0 licence. This app could not download it for you, so please add it once:

1. In the app, click **⚙ Settings**, then **Get the Hiligaynon Bible…**. Your web browser opens the ebible.org page and the form fills in by itself.
2. On that page, download the **USFM** zip file (`hil_usfm.zip`).
3. Back in Settings, click **Choose Bible file and add it…** and pick the zip you downloaded.
4. "HIL" now appears in the Bible version lists.

### Adding any other Bible version later

**Easiest:** drop the Bible file into `Documents\Praisenter\Bibles` (Settings, then Bible versions, then **📂 Open Bibles folder**). Name it `SHORTNAME - Full name - Language`, for example `HIL - Ang Pulong Sang Dios - Hiligaynon.zip`. Praisenter adds it within a few seconds. Delete the file to remove that version.

**Or** go to **⚙ Settings**, then **Bible versions**. Type a short name, a full name and the language, then click **Choose Bible file and add it…**. Praisenter reads USFM zip files (ebible.org), Zefania or OSIS XML files, VPL text files and JSON files.

Popular modern versions such as NIV, NKJV, ESV, MBBTAG (Magandang Balita) and ASND are copyrighted. They are not included and need permission from their publishers. If your church gets a licensed file, add it as described above.

## 6. Songs

- The **Songs** tab has a search box that searches both titles and lyrics.
- Every song starts with an automatic **title slide**: the song title, with the author underneath in smaller letters. It uses the song's own background and font.
- **+ New song** or **✎ Edit song** opens the editor. Click the bubbles (**Instrumental, Intro, Verse, Pre-Chorus, Chorus, Bridge, Tag, Ending**) to add a box for each part, then type or paste its words. Verses are numbered automatically. A second Chorus (or Bridge…) makes them "Chorus 1" and "Chorus 2". Use ✕ to delete a part, and the others renumber.
- **Move the boxes with the mouse:** grab a box by its title bar (⠿) and drop it where you like. This only tidies the editor. The names stay the same (Verse 2 stays Verse 2) and the song still plays in its Arrangement order. If the song had no Arrangement yet, the current play order is copied into it the first time you move a box, so nothing changes on the projector.
- An **empty line inside a box** starts a new slide at that spot. A slide never shows more than **4 projector lines**, so longer parts split by themselves (Settings → Other: "even split" 3+2 or "fill first" 4+1).
- **Arrangement:** under the boxes, click the parts in the order the song is sung (for example V1, C, V2, C, B, C). Repeats are fine and you can drag to reorder. If it's empty, the parts play in the order you added them.
- **📋 Paste whole song** splits pasted lyrics into parts using lines like "Verse 1" or "Chorus". Without labels, everything goes into Verse 1.
- **Song Order / Free Flow** (top of the slides, applies to all songs): *Song Order* follows the arrangement, so you just press Next. *Free Flow* shows every part once (Instrumental first, then Intro, Verses, Pre-Chorus, Chorus, Bridge, Tag, Ending), for when the team goes off-script and you need to jump around.
- Slides show as real mini projector pictures with the song's own background and font, grouped by part. The **Instrumental** slide shows only the background.
- Search by **title or lyrics** in the first box. To pick the right "Praise" when several songs share a title, type the **author** in the second box.
- **+ Many titles** adds a whole list of songs at once, one per line, for example `Way Maker - Sinach`. They are created without lyrics. Open each one, click **🔍 Find lyrics online**, copy the lyrics and use **📋 Paste whole song** (chord lines are removed automatically).
- **Songs folder (📂 Songs folder button):** every song is also a file in `Documents\Praisenter\Songs`. Put a `.md` (markdown) or `.txt` file there and the song appears in Praisenter by itself. Edit or delete the file and the app follows. The file looks like this (see `_TEMPLATE - copy me.md` in that folder):

  ```
  # Way Maker
  Author: Sinach

  ## Verse 1
  ...lyrics...

  ## Chorus
  ...lyrics...

  ## Bridge
  ...lyrics...
  ```

  Your church's 59 usual songs are already there as files with the title and author. Only the lyrics need to be pasted in.
- **Import** loads `.txt` files. Use one song per file (the file name becomes the title), or put many songs in one file separated by a line with `---`. Each song can start with `Title: ...` and `Author: ...` lines.
- **Backup** saves all songs into one file. Use **Import** on another computer to load that file.

**About copyright:** most modern worship songs (Hillsong, Elevation, Planetshakers, Tagalog worship songs and others) are copyrighted. Churches normally display them under a **CCLI Church Copyright License**. If your church has one, enter the CCLI song number in the song editor and it will appear on the first slide. Hymns from before about 1927 are usually public domain.

## 7. PowerPoint, PDF and pictures

- In the **PPT** tab, click **📂 Open…**, or drag files onto the window.
- **Folders:** click **+ Folder** to make a folder. Select a folder and click **+ Folder** again to make a folder inside it, as deep as you like. Drag PPTs (or whole folders) onto a folder to move them in. Files you open go into the selected folder. **Rename** and **Remove** work on the selected item (Remove only takes it off the list; the file stays on your computer). Click ▸ / ▾ to fold a folder.
- Click a PPT to open it. It also becomes the **selected PPT** (highlighted in gold) for the **PR** button.
- **With Microsoft PowerPoint installed**, slides look exactly like they do in PowerPoint, including pictures and fonts. Animations and videos inside slides are not played. Each slide shows in its final state.
- **Without PowerPoint**, install the free **LibreOffice** (libreoffice.org). It works almost as well.
- With neither installed, the app shows only the text of `.pptx` slides.
- The first time you open a file it takes a few seconds to prepare. After that, it opens instantly.
- PDFs and pictures (JPG or PNG) work without any extra software.

## 7b. Make your own slides (Slide Maker)

In the **PPT** tab, click **✚ Make new slides** to build slides right inside Praisenter, or **📝 Sermon → slides** to start from your sermon text.

**Paste your sermon → slides**
1. Paste the whole sermon into the big box.
2. Optional: in **Your wishes for the AI**, write how you want the slides (for example "put the 3 points side by side", "add reflection questions at the end", "no more than 20 words per slide"). Praisenter remembers it for next time.
3. Pick how much text goes on each slide (**Less text, bigger letters** is best for big rooms) and a design.
4. Click **⚡ Make slides (no AI)** (works without internet and without AI: all your words on the slides, in big letters, in a few seconds), or **✨ Make slides with AI** (uses the free AI key from Settings → Chatbot, and your wishes).
5. Check the slides and change anything you like.

**When you are in a hurry**, use **⚡ Make slides (no AI)**. It never depends on the internet or on a busy AI. Every line of the sermon gets a place on a slide, long text is cut into more slides instead of smaller letters, and nothing runs off the slide.

**When the free AI is busy**, Praisenter asks Google's other free models by itself, then your other free service if you added a second key (OpenRouter is a good one), then waits a little and tries again for a few minutes. The box shows what it is doing. You can press **Cancel**, or **⚡ Make slides (no AI)**, at any time. If nobody answers, your sermon stays in the box and one button makes the slides without the AI. Your wishes are only used by the AI button.

The slides come out organised like a designer made them: a dark title band with a small label on every slide, and the words sitting in boxes on a light background, in dark (not bold) letters. Layouts:
- **Title**, and a **big heading** slide for each main point (with its supporting verses).
- **Big idea + idea boxes**: the main truth in a large box, the main points in boxes side by side.
- **Idea boxes**: 2 to 4 ideas side by side (or 2 x 2).
- **Numbered list**, **Heading + text in a box** (with a "Supporting Verses" strip and a coloured lead phrase), **Bible verse**, **Question**, **Two sides (compare)**, **Quote**, **Big statement**, **Steps in a row** (numbered circles) and **One big word**.

**Pictures:** Praisenter has 549 free pictures inside it, sorted into 66 categories (cross, Bible, person praying, storm and more). They are public domain (CC0); the list of sources is in `data/pictures/SOURCES.csv`. They are fetched once on the first start; after that no internet is needed.
- **🖼 Add pictures…** in the sermon box puts fitting pictures on some of the slides. Untick it for slides without pictures.
- **+ New slide** has ready slides **With a picture**: on the right, in a frame, or wide and short.
- Click a picture on a slide to change it, remove it, or move it to another place. **📁 From my computer…** uses your own picture.

**Design: ✨ Match my wishes** (the first choice in the sermon box) lets the AI make its own colours, fonts and look from your wishes, for example "white background with soft pink, soft and clean". Without the AI, Praisenter picks the ready design closest to your wishes. The AI's design is kept in the slides file and listed with a ✨ in the Design menu.

There are four looks: **title band** across the top, **airy** (no bands, titles on the page, soft round shapes), **centred**, and **side panel** (a coloured panel on the left). Choosing another design in the top bar also changes the look of every slide you have not changed by hand.

The light designs (Navy & Gold, Crimson & Gold, Forest & Sand, Slate & Teal, Plum & Gold, Clean Blue, Soft Pink & Rose, Soft Pink airy, Clean White airy, Sage Side Panel, Warm Sunrise centred) look like printed slides. The dark designs (Midnight Gold, Aurora Blue, Royal Purple) use white letters, like the song slides. The AI button picks the layout that fits each part of the sermon; ⚡ Make slides (no AI) uses them too, but the AI is more creative.

It never cuts a sentence in half just because a slide is full. Tips for the best result:
- First line: the sermon title. The next short lines (preacher, date, Bible text) go under the title.
- Start main points with **Point 1:**, **I.**, **1. Before the Birth: God Planned the Rescue** (a numbered line on its own) or a short heading line. Each point gets its own big heading slide.
- **Big Idea:** (or Main Idea, Theme) goes in the large box of the overview slide, with the main points in boxes under it.
- A line with only Bible references (`Genesis 3:15, Isaiah 7:14`) under a point becomes that point's **Supporting Verses**.
- A heading like **Manger vs. Cross** becomes a two-sides slide. **Application**, **Conclusion**, **Reflection questions** and similar headings start a new part.
- Lines starting with **-**, **•** or **1.** become bullet slides (at most 4 points each).
- A Bible reference on its own line (for example `John 3:16` or `Text: Romans 8:28-30`) becomes verse slides, with the words filled in from your Bible version (Book tab). If you wrote the verse words yourself, they are used as written.
- A quote like `"Faith is ..." — Spurgeon` becomes a quote slide.

**Editing**
- **+ New slide** adds a slide with a ready-made layout (any of the layouts above, or blank).
- **Add:** Text, Box, Circle, Line, Picture or Bible verse.
- Click something to select it, drag to move (it snaps to the centre and to other items; hold **Alt** to stop snapping), drag the corners to resize. **Double-click text to type.** Select words while typing to make only those bold or coloured.
- The right side changes the selected item: font, size, colours, bullets, alignment, a box behind the text, round corners, see-through, front/back.
- With nothing selected, the right side changes the **slide background** (all the moving backgrounds work too, or your own picture).
- **Design** changes the look of every slide at once. **Undo / Redo** (Ctrl+Z / Ctrl+Y), **Ctrl+D** duplicates, **Delete** removes.
- Drag slides in the left list to change their order.

**Smallest text size**
Type a number in **Smallest text** (for example 48). No text on these slides gets smaller than that. Text that no longer fits moves onto a new slide by itself, and boxes that are too small are marked in red. **✂ Split slide in two** cuts the current slide at a sentence.

**Saving and showing**
- **📄 Word document** puts every word on the slides into an organised Word file: title, main points, verses, lists and questions, without the pictures.
- **💾 Save** keeps the slides in `Documents\Praisenter\Sermons` and adds them to the PPT list. After the first save, every change is saved by itself.
- **⬇ Save as PowerPoint** makes a `.pptx` you can open in PowerPoint. Text, boxes and pictures stay editable; the background becomes a picture (moving backgrounds become still).
- **▶ Present** shows the slides on the projector, starting with the slide you are on. Use them in the service like any PPT (PR button, **+ Add to service**). **✎ Edit slides** opens them again.
- Notes under the slide are for the preacher only and go into the PowerPoint file too.

## 8. Plan the service ahead

Click **+ Add to service** on any song, Bible passage or presentation, or double-click a song. The **Service** tab keeps the order. Use ▲ ▼ to reorder, then **Save…** to save it for Sunday and **Open…** to load it again.

**Service buttons** (bottom of the PPT tab). Click them top to bottom and the whole service is built in order:

| Button | Adds |
|---|---|
| WS | Welcoming slide: "Welcome!" and a verse |
| OP | Opening Prayer |
| BR | Bible Reading |
| PW | Your prepared worship songs (filled slots of the Worship tab, each with its own style) |
| PR | The PPT selected in the PPT tab (the preaching) |
| TO | Tithes & Offering |
| AN | Announcements (one slide) |
| CP | Closing Prayer |
| BS | Benediction Song (one slide with the lyrics) |
| CL | "See you next Sunday!" |

Change the words and look of these slides in **⚙ Settings → Service slides**.

## 9. Settings (⚙)

- **Song look** and **Book look** are separate. Book look has its own switch for **Bible look** (verses) and **Dictionary look** (dictionary words), so each can have its own style. Each has its own background (13 moving designs, still designs, a plain colour, or your own picture or video), font, text colours, maximum text size, bold, ALL CAPS and text shadow.
- **Service slides**: the slides behind the WS, OP, BR, TO, AN, CP, BS and CL buttons. Click one in the list to change its words (the Welcome verse, the announcements, the benediction song lyrics…) and its own background, font, size and colours.
- **Logo**: the church logo picture, its size, and a background just for the logo screen.
- **Bible versions**: see the list of installed Bibles and add new ones.
- **Other**: how many lines fit on one lyric slide, and how long parts are split.

## 9b. Undo, Reset and background speed

Every look editor (Song look, Bible look, Service slides, Logo and each worship song's 🎨 Style) has **↶ Undo** (step back one change at a time) and **⟲ Reset to original** (go back to how Praisenter came). The **Moving background speed** slider makes moving backgrounds slower or faster (1× is normal, up to 5×). There are now over 50 backgrounds, including Christmas Snow, Heavenly Clouds, Northern Lights, Holy Fire, Golden Cross and Cross of Light.

## 9d. Christmas backgrounds

Every background picker (Song look, Book look, Service slides, Logo, each worship song's 🎨 Style and the Slide Maker) now starts with two Christmas groups:

- **🎄 Christmas: moving videos** (8 looping videos): Snowy Night, Star of Bethlehem, Christmas Tree, Candlelight, Snowy Village, Christmas Lights, Gold Glitter and Snowflakes. They play smoothly on the projector, and the **Moving background speed** slider works on them too.
- **🎄 Christmas: still pictures** (12 pictures): Nativity at Sunset, O Holy Night, Wise Men, Shepherds' Field, Christmas Village, Silent Night Forest, Advent Wreath, Red Ornaments, Pine Garland, Royal Christmas, and two light ones for dark text: Holly & Cream and Snowy White.

If the words are hard to read on a busy picture, raise **Darken background** a little. When you save songs or slides as PowerPoint, the Christmas videos become a still picture of their first moment.

## 9c. Book tab: Bible and Dictionary

The **📖 Book** tab has a switch at the top: **📖 Bible** (as before) and **🔤 Dictionary**. Pick a dictionary, type a word and press Enter:

- **English**: meanings from the free online dictionary.
- **Tagalog / Filipino** and **Hiligaynon**: words from Wiktionary (meanings in English). Hiligaynon has few words there, so use **✨ Explain with AI** to get the meaning written in Tagalog or Hiligaynon (uses the free Chatbot key).
- **Bible words**: Easton's Bible Dictionary (1897), about 4,000 Bible words, people and places. Works without internet, and verse references are clickable.

**Show in the middle** turns the meaning into slides, **▶ On projector** shows it right away, and **+ Add to service** keeps it in the service plan.

## 10. Chat (Bible and church helper)

The **💬 Chat** tab is a small AI helper for questions about the Bible, faith and church (for example "verses about hope", "ideas for a Christmas service", "Ano ang kahulugan ng Juan 3:16?"). It answers in English, Tagalog or Hiligaynon. It politely refuses anything else, such as homework.

- Bible references in the answer become buttons: **📖** opens the verse in the middle, **▶** puts it on the projector right away.
- **🎤** click, speak your question, click again: it is written down and sent.
- **📞 Talk mode:** a hands-free conversation. It listens, answers out loud, then listens again. Click **End talk** (or say "bye") to stop.
- **🔊 Read aloud** reads every answer with the voices built into Windows.
- Answers come from AI and can be wrong, so check them with your Bible.

**Set it up once (free, about 2 minutes):** ⚙ Settings → **💬 Chatbot**. Google Gemini is recommended:
1. Click **Get a free key…** (Google AI Studio opens in your browser).
2. Sign in with any Gmail account.
3. Click **Create API key**, then **Copy**.
4. Paste it in the Key box in Praisenter and click **Test**.

No credit card is needed. You can also add free keys for **Groq** and **OpenRouter**; if one service reaches its free daily limit, Praisenter switches to the next one by itself. Voice (🎤 and 📞) needs a Gemini or Groq key. Free services may use the questions to improve their AI, so don't type private information.

## Troubleshooting

- **Projector shows my desktop and not the slides:** press Windows+P, choose **Extend**, then click **Turn off** and **Turn on** at the top of the app.
- **Text looks small:** raise "Largest text size" in Settings (Song look or Bible look), or lower "Most lines on one lyric slide".
- **PowerPoint file won't open:** install LibreOffice, or save the file as PDF in PowerPoint and open the PDF.
