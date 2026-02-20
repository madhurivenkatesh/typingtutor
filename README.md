# StoryType 🌟 — Kids Typing Tutor

A fun, story-based typing tutor for children with animated hand guides, finger placement lessons, and paragraph-by-paragraph progress.

---

## 📁 File Structure

```
storytype/
├── index.html      ← The app shell. You rarely need to touch this.
├── style.css       ← All visual styling. Edit to change colours/fonts.
├── app.js          ← All logic. Edit only if adding new features.
└── lessons.json    ← ⭐ THE ONLY FILE YOU NEED TO EDIT to add lessons.
```

---

## ✏️ How to Add a Lesson

Open **`lessons.json`** in any text editor (Notepad, TextEdit, VS Code).

Copy one of the existing story blocks and paste it inside the `"stories": [ ... ]` array. Then edit the fields:

| Field | What it does |
|-------|-------------|
| `title` | Story name shown in the tab and banner |
| `subtitle` | Shown below the title |
| `icon` | Any emoji — shown when no image is set |
| `image` | Optional: paste a direct image URL (e.g. from Unsplash) |
| `color` | Banner border colour (any hex like `#FF6B6B`) |
| `homeRow` | `true` = show the finger-placement intro screen |
| `paragraphs` | Array of paragraphs the child types one at a time |

Each paragraph looks like this:
```json
{
  "text": "The sentence the child types here.",
  "stretch": {
    "t": { "fromId": "L2", "label": "F → T  (left index reaches up!)" }
  }
}
```

- `text` — what the child types
- `stretch` — optional. For each key that's a stretch away from home row, add an entry. The key name must be **lowercase**.

**Finger IDs for stretch:**
```
L2 = Left Index    R2 = Right Index
L3 = Left Middle   R3 = Right Middle
L4 = Left Ring     R4 = Right Ring
L5 = Left Pinky    R5 = Right Pinky
```

---

## 🚀 How to Run Locally

**You cannot open index.html directly** (the browser blocks loading `lessons.json` from the filesystem for security reasons).

Use one of these instead:

### Option A — VS Code Live Server (easiest)
1. Install the **Live Server** extension in VS Code
2. Right-click `index.html` → **Open with Live Server**

### Option B — Python (built-in, no install needed)
```bash
cd storytype
python3 -m http.server 8000
# then open http://localhost:8000
```

### Option C — Node.js
```bash
npx serve .
```

---

## 🌐 Hosting Options

### ✅ GitHub Pages (Free, Recommended)
1. Push the folder to a GitHub repository
2. Go to **Settings → Pages**
3. Set source to **main branch / root folder**
4. Your site will be live at `https://yourusername.github.io/storytype`

To update lessons: edit `lessons.json` in GitHub's web editor and commit. The live site updates in ~60 seconds. **No coding needed.**

### ✅ Netlify (Free, Even Easier)
1. Go to [netlify.com](https://netlify.com) and sign up
2. Drag and drop the `storytype/` folder onto the Netlify dashboard
3. Done — you get a live URL instantly
4. To update: drag and drop again, or connect to GitHub for auto-deploy

### ✅ Vercel (Free)
1. Go to [vercel.com](https://vercel.com)
2. Import your GitHub repo
3. Deploy — automatic updates on every git push

### Comparison

| Platform | Setup | Custom domain | Auto-deploy from Git |
|----------|-------|--------------|---------------------|
| GitHub Pages | Easy | ✅ Free | ✅ |
| Netlify | Easiest | ✅ Free | ✅ |
| Vercel | Easy | ✅ Free | ✅ |

**Recommendation:** Use **Netlify** if you want the absolute simplest setup. Use **GitHub Pages** if you want everything in one place (code + hosting).

---

## 🖼️ Adding Story Images

1. Find a free image on [Unsplash](https://unsplash.com) or [Pixabay](https://pixabay.com)
2. Right-click the image → **Copy image address**
3. In `lessons.json`, paste the URL as the `image` value:
   ```json
   "image": "https://images.unsplash.com/photo-xxxxx"
   ```
4. Save and refresh.
