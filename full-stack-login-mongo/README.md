# Full-Stack Login App (Frontend + Backend + MongoDB)

This folder contains a simple full-stack app:
- **Frontend**: static HTML/CSS/JS login + register page
- **Backend**: Node.js + Express API
- **Database**: MongoDB (recommended: MongoDB Atlas)

The backend stores **username** and a **hashed password** in MongoDB.

---

## Folder structure
- `frontend/` — static site
- `backend/` — Express API

---

## Part 1 — Run locally (quick test)

### 1) Start MongoDB
Option A (recommended for assignment + cloud): **MongoDB Atlas**
- Create a free cluster
- Create a **DB user** (username/password)
- Add your IP to Network Access (or allow temporarily)
- Copy the connection string

Option B: local MongoDB
- Install MongoDB Community locally
- Use: `mongodb://127.0.0.1:27017/loginapp`

### 2) Backend setup
1. Open a terminal in `full-stack-login-mongo/backend/`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` (copy from `.env.example`) and fill values:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/loginapp
   CORS_ORIGIN=http://127.0.0.1:5500
   BCRYPT_ROUNDS=12
   ```
4. Start backend:
   ```bash
   npm start
   ```
5. Test health endpoint:
   - `http://localhost:3000/health`

### 3) Frontend setup
Open `full-stack-login-mongo/frontend/index.html` in a browser.

If your frontend runs on a different origin than the API:
- Copy `frontend/config.js.example` to `frontend/config.js`
- Set `window.API_BASE` to your API URL (example `http://localhost:3000`)

---

## Part 2 — Deploy on a Cloud VM (Ubuntu) with Nginx
These steps work on AWS EC2 / Azure VM / GCP Compute Engine.

### A) Create the VM + networking
1. Create an **Ubuntu 22.04/24.04** VM.
2. Use **SSH key authentication**.
3. Firewall / Security Group inbound rules:
   - **22 (SSH)**: only *your IP*
   - **80 (HTTP)**: anywhere
   - **443 (HTTPS)**: anywhere (optional, if you set up TLS)

### B) Connect to the VM
From Windows PowerShell:
```powershell
ssh -i path\to\key.pem ubuntu@YOUR_PUBLIC_IP
```

### C) Install required software (VM)
```bash
sudo apt update
sudo apt -y upgrade
sudo apt -y install nginx git
sudo systemctl enable --now nginx
```

#### Install Node.js (LTS)
Use Node 18+ (or 20+). One simple way on Ubuntu:
```bash
sudo apt -y install nodejs npm
node -v
npm -v
```

(If the Ubuntu repo Node version is too old, install Node LTS using the official NodeSource method.)

---

## Part 3 — Database setup (Cloud)

### Option 1 (recommended): MongoDB Atlas
1. Create a cluster (free tier is fine).
2. Create a Database User.
3. In **Network Access**, allow:
   - your VM public IP (recommended), or
   - `0.0.0.0/0` temporarily (not recommended long-term).
4. Copy the connection string and set it as `MONGODB_URI` on the VM.

Example (format):
```
mongodb+srv://DB_USER:DB_PASSWORD@cluster0.xxxxx.mongodb.net/loginapp?retryWrites=true&w=majority
```

### Option 2: Install MongoDB on the VM
If you install MongoDB on the same VM:
- Keep MongoDB **bound to localhost** (don’t expose 27017 publicly)
- Use `mongodb://127.0.0.1:27017/loginapp`

---

## Part 4 — Deploy backend (API) on the VM

### A) Copy the backend to the VM
From your PC, copy the project (choose one):
- Upload via `scp`, or
- `git clone` your repo on the VM.

Example (scp backend only):
```powershell
scp -i path\to\key.pem -r .\full-stack-login-mongo\backend ubuntu@YOUR_PUBLIC_IP:~/login-backend
```

### B) Install + configure backend on the VM
On the VM:
```bash
cd ~/login-backend
npm install
cp .env.example .env
nano .env
```

Set:
- `MONGODB_URI` (Atlas recommended)
- `PORT=3000`
- Leave `CORS_ORIGIN` empty for same-origin deploy behind Nginx

Start once to test:
```bash
npm start
```

Confirm API works (from VM):
```bash
curl http://127.0.0.1:3000/health
```

### C) Run backend as a service (systemd)
Create a service file:
```bash
sudo nano /etc/systemd/system/login-backend.service
```

Paste (edit `User=` if needed):
```ini
[Unit]
Description=Login Backend API
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/login-backend
EnvironmentFile=/home/ubuntu/login-backend/.env
ExecStart=/usr/bin/node /home/ubuntu/login-backend/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Enable + start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now login-backend
sudo systemctl status login-backend --no-pager
```

---

## Part 5 — Deploy frontend (static) on the VM

### A) Copy frontend to Nginx web root
On the VM:
```bash
sudo mkdir -p /var/www/login-frontend
sudo chown -R $USER:$USER /var/www/login-frontend
```

From your PC:
```powershell
scp -i path\to\key.pem -r .\full-stack-login-mongo\frontend\* ubuntu@YOUR_PUBLIC_IP:/var/www/login-frontend/
```

Important:
- Keep `frontend/config.js` as:
  ```js
  window.API_BASE = "";
  ```
  so it calls the API using the same domain.

### B) Configure Nginx (serve frontend + proxy API)
Create a site config:
```bash
sudo nano /etc/nginx/sites-available/login-app
```

Paste:
```nginx
server {
    listen 80;
    server_name _;

    root /var/www/login-frontend;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable + reload:
```bash
sudo ln -s /etc/nginx/sites-available/login-app /etc/nginx/sites-enabled/login-app
sudo nginx -t
sudo systemctl reload nginx
```

Now open:
- `http://YOUR_PUBLIC_IP/`

---

## Part 6 — Verify it works (deployment test)
1. Open the site in your browser.
2. Register a new user.
3. Login with the same user.
4. In MongoDB (Atlas UI or mongo shell), confirm the user document exists.

---

## Notes (security)
- Passwords are stored as **bcrypt hashes** (not plain text).
- Do **not** expose MongoDB port `27017` publicly.
- Keep SSH (22) restricted to your IP.
- For a real deployment, add HTTPS using Let’s Encrypt (optional for assignment unless required).
