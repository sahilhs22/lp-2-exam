# Static Website on a Cloud VM (Nginx)

## Goal
Deploy a static website on a cloud virtual machine/instance, configure server + networking so it is publicly accessible, and support remote updates.

---

## Folder structure
- `my-static-site/` — website files (`index.html`, `styles.css`, `script.js`)

---

## Part A — Create and design the site (local)
1. Open the folder `my-static-site/`.
2. Edit:
   - `index.html`
   - `styles.css`
   - `script.js`
3. Preview locally (optional): open `index.html` in a browser.

---

## Part B — Create a Cloud VM / Instance
Use **AWS EC2 / Azure VM / Google Compute Engine** (any is fine).

1. Create an **Ubuntu 22.04/24.04 LTS** VM.
2. Authentication: **SSH key pair** (recommended).
3. Note the VM **Public IPv4**.

### Networking / Firewall (required)
Configure inbound rules:
- **SSH (22)**: allow **only your IP** (recommended)
- **HTTP (80)**: allow **0.0.0.0/0** (Anywhere)
- **HTTPS (443)**: allow **0.0.0.0/0** (Anywhere) (optional, if you add TLS)

---

## Part C — Connect to the VM (Windows)
In PowerShell:

```powershell
ssh -i path\to\your-key.pem ubuntu@YOUR_PUBLIC_IP
```

(If your cloud uses a different username, use it. Examples: `ubuntu`, `ec2-user`, `azureuser`.)

---

## Part D — Install and enable Nginx (on the VM)
```bash
sudo apt update
sudo apt -y upgrade
sudo apt -y install nginx
sudo systemctl enable --now nginx
```

Test Nginx:
```bash
systemctl status nginx --no-pager
```

Check in browser:
- `http://YOUR_PUBLIC_IP`

---

## Part E — Upload website files to the VM
On the VM:
```bash
sudo mkdir -p /var/www/my-site
sudo chown -R $USER:$USER /var/www/my-site
```

From your PC (PowerShell), run this inside `my-static-site/`:
```powershell
scp -i path\to\your-key.pem .\index.html .\styles.css .\script.js ubuntu@YOUR_PUBLIC_IP:/var/www/my-site/
```

Set permissions (on the VM):
```bash
sudo find /var/www/my-site -type d -exec chmod 755 {} \;
sudo find /var/www/my-site -type f -exec chmod 644 {} \;
```

---

## Part F — Configure Nginx site
On the VM:

1. Create config:
```bash
sudo nano /etc/nginx/sites-available/my-site
```

2. Paste this:
```nginx
server {
    listen 80;
    server_name _;

    root /var/www/my-site;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

3. Enable + reload:
```bash
sudo ln -s /etc/nginx/sites-available/my-site /etc/nginx/sites-enabled/my-site
sudo nginx -t
sudo systemctl reload nginx
```

Open:
- `http://YOUR_PUBLIC_IP`

---

## Part G — Remote updates (Git push deploy)
### 1) Install Git on the VM
```bash
sudo apt -y install git
```

### 2) Create a bare repo on the VM
```bash
sudo mkdir -p /var/repo/my-site.git
sudo git init --bare /var/repo/my-site.git
sudo chown -R $USER:$USER /var/repo/my-site.git
```

### 3) Add a deploy hook
```bash
nano /var/repo/my-site.git/hooks/post-receive
```

Paste:
```bash
#!/usr/bin/env bash
set -euo pipefail

TARGET="/var/www/my-site"
GIT_DIR="/var/repo/my-site.git"

mkdir -p "$TARGET"
git --work-tree="$TARGET" --git-dir="$GIT_DIR" checkout -f
```

Make executable:
```bash
chmod +x /var/repo/my-site.git/hooks/post-receive
```

### 4) Push from your PC to deploy
On your PC (inside `my-static-site/`):
```bash
git init
git add .
git commit -m "Initial site"
git branch -M main
git remote add prod ubuntu@YOUR_PUBLIC_IP:/var/repo/my-site.git
git push prod main
```

For updates:
```bash
# edit files
git add .
git commit -m "Update"
git push prod main
```

---

## Submission checklist
- Working URL: `http://YOUR_PUBLIC_IP`
- Screenshot of firewall/security group inbound rules (ports 22, 80, optional 443)
- Screenshot of website in browser
- Nginx config file screenshot or text (`/etc/nginx/sites-available/my-site`)
- Proof of remote update (a second commit deployed)
