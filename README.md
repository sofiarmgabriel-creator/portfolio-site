# Sofia Gabriel – Portfolio

My portfolio website, published for free with **GitHub Pages** at **https://www.sofiamgabriel.com**.

The site is plain HTML, CSS and JavaScript. There is nothing to install or build: the files in this folder *are* the website.

---

## What gets published (and what doesn't)

- Everything in this folder is uploaded and published, **except** the files listed in `.gitignore`:
  old backup versions (`*backup*`), Mac `.DS_Store` files, the draft pages `_font-options.html` and `index.broken-cursor.html`, the unused screenshots in `img/New/`, and the design-system preview pages.
  Those stay on this Mac only.
- On the free plan the GitHub repository is **public**: anyone who finds it can see and download the files in it. Only keep in this folder what you are happy to show.
- The password screen on Projects is a front-door lock: it hides the work from visitors, but the files themselves can still be reached. Don't reuse a password you use anywhere else.

---

## One-time setup

You'll need: about 45 minutes, your GitHub account (`sofiarmgabriel-creator`), and your Namecheap login.

### Step 1 – GitHub account ✓

Already done: <https://github.com/sofiarmgabriel-creator>. Make sure you can log in to it.

### Step 2 – Install GitHub Desktop

GitHub Desktop is a free app that uploads this folder for you, with buttons instead of code.

1. Download it from <https://desktop.github.com> and open it.
2. Sign in with your GitHub account.

### Step 3 – Upload the website

1. In GitHub Desktop: **File → Add Local Repository…**
2. Click **Choose…** and select this folder: `Documents/Work/Sofia's portfolio/portfolio-site`. Click **Add repository**.
3. On the left you'll see the list of files to upload. Bottom left, in **Summary**, type `First version of the site` and click **Commit to main**.
4. Click **Publish repository** (top bar).
   - Name: `portfolio-site`
   - ⚠️ **Untick "Keep this code private"**. The free plan only publishes websites from public repositories.
   - Click **Publish repository**.

### Step 4 – Turn on GitHub Pages

1. Open your repository in the browser: **Repository → View on GitHub** in GitHub Desktop.
2. Click **Settings** (top of the page) → **Pages** (left menu).
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Click the **Actions** tab at the top. You'll see **Publish website**.
   - If it shows a red ✗ (it ran before Pages was switched on), click it → **Re-run all jobs**.
   - Wait for the green ✓ (about a minute).
5. Back in **Settings → Pages**, you'll see "Your site is live at `https://sofiarmgabriel-creator.github.io/portfolio-site/`". Open it to check the site works.

### Step 5 – Protect your domain (recommended)

This stops anyone else from ever connecting `sofiamgabriel.com` to their own GitHub site.

1. Click your profile picture (top right) → **Settings** → **Pages** (left menu, under "Code, planning, and automation").
2. Click **Add a domain**, type `sofiamgabriel.com`, click **Add domain**.
3. GitHub shows a **TXT record** (a name like `_github-pages-challenge-sofiarmgabriel-creator` and a value of letters and numbers). Keep this page open.
4. In a new tab, add that TXT record in Namecheap:
   - Log in at <https://www.namecheap.com> → **Domain List** (left menu) → **Manage** next to `sofiamgabriel.com` → **Advanced DNS** tab.
   - Under **Host Records**, click **Add New Record** → choose **TXT Record**.
   - **Host:** `_github-pages-challenge-sofiarmgabriel-creator` (only that: Namecheap adds `.sofiamgabriel.com` by itself, so don't type it).
   - **Value:** the letters and numbers GitHub showed you. **TTL:** Automatic.
   - Click the green **✓** to save.
5. Go back to the GitHub tab and click **Verify**. It can take from a few minutes to an hour; if it fails, try again later.

### Step 6 – Connect your domain in GitHub

1. In your repository: **Settings → Pages → Custom domain**.
2. Type `www.sofiamgabriel.com` and click **Save**.

### Step 7 – Point your domain to GitHub (in Namecheap)

1. Log in at <https://www.namecheap.com> → **Domain List** (left menu) → **Manage** next to `sofiamgabriel.com`.
2. On the **Domain** tab, find **Nameservers**: it must say **Namecheap BasicDNS**. If it says something else, change it to **Namecheap BasicDNS** and click the green **✓**.
3. Open the **Advanced DNS** tab. Under **Host Records**:

**First, delete** the records Namecheap adds to new domains (click the bin icon 🗑 next to each):
- **CNAME Record** · Host `www` · Value `parkingpage.namecheap.com`
- **URL Redirect Record** · Host `@`
- any other **A Record** or **CNAME Record** for `@` or `www`

Keep the **TXT Record** you added in Step 5, and leave the **Mail Settings** section below as it is.

**Then add these records** with **Add New Record**, clicking the green **✓** after each one:

| Type  | Host / Name | Value / Points to          |
|-------|-------------|----------------------------|
| CNAME | `www`       | `sofiarmgabriel-creator.github.io`  |
| A     | `@`         | `185.199.108.153`          |
| A     | `@`         | `185.199.109.153`          |
| A     | `@`         | `185.199.110.153`          |
| A     | `@`         | `185.199.111.153`          |

Optional, for visitors on newer networks (IPv6):

| Type  | Host / Name | Value                  |
|-------|-------------|------------------------|
| AAAA  | `@`         | `2606:50c0:8000::153`  |
| AAAA  | `@`         | `2606:50c0:8001::153`  |
| AAAA  | `@`         | `2606:50c0:8002::153`  |
| AAAA  | `@`         | `2606:50c0:8003::153`  |

Notes:
- In Namecheap, `@` means the bare domain `sofiamgabriel.com`. Type `@` and `www` exactly like that, without `.sofiamgabriel.com`.
- **TTL:** leave it on **Automatic**.
- AAAA records are under **Add New Record → AAAA Record**.

When you're done, the list under Host Records should show only: the CNAME for `www`, the four A records for `@`, the TXT record from Step 5, and the AAAA records if you added them.

With these records, both `sofiamgabriel.com` and `www.sofiamgabriel.com` open your site; GitHub sends the bare domain to `www` automatically.

### Step 8 – Switch on HTTPS (the padlock)

1. Changes to DNS take from a few minutes to 24 hours to reach everyone.
2. Go back to **Settings → Pages** in your repository. When it says **"DNS check successful"**, tick **Enforce HTTPS**.
   - If the box is greyed out, GitHub is still creating your free certificate. Check again in an hour.

### Step 9 – Check it works

- Open <https://www.sofiamgabriel.com> and <https://sofiamgabriel.com> (both should show the site with a padlock).
- Click **Home**, **About** and **Projects**, unlock Projects with the password, open a case study and a demo.
- Try it on your phone too (on mobile data, not Wi-Fi, to see what others see).

---

## Updating the site later

1. Change the files in this folder as usual (check them in the preview first, below).
2. Open GitHub Desktop. It lists what changed.
3. Type a short summary (e.g. `Updated the Tax center case study`), click **Commit to main**, then **Push origin**.
4. The live site updates on its own in 1–2 minutes. You can follow it in the repository's **Actions** tab.

If a change doesn't appear, refresh the page with **Cmd + Shift + R** (your browser may be showing an old copy).

## Previewing on this Mac

From the `Design system` folder: `npm run serve:portfolio`, then open <http://127.0.0.1:8130/>.

## If something goes wrong

- **Red ✗ in the Actions tab:** click it to see which step failed, then **Re-run all jobs**. If it keeps failing, check **Settings → Pages → Source** is still **GitHub Actions**.
- **"DNS check unsuccessful":** usually the records haven't spread yet; wait a few hours. Otherwise, compare your records with the table in Step 7 (typos and leftover old records are the usual cause).
- **The site shows a 404 on your domain:** check **Settings → Pages → Custom domain** still says `www.sofiamgabriel.com`.
