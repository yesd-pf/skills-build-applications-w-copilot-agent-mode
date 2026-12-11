# Build and test a multi-tier application with GitHub Copilot

<img src="https://octodex.github.com/images/Professortocat_v2.png" align="right" height="200px" />

Hey yesd-pf!

Mona here. I'm done preparing your exercise. Hope you enjoy! 💚

Remember, it's self-paced so feel free to take a break! ☕️

[![](https://img.shields.io/badge/Go%20to%20Exercise-%E2%86%92-1f883d?style=for-the-badge&logo=github&labelColor=197935)](https://github.com/yesd-pf/skills-build-applications-w-copilot-agent-mode/issues/1)

## Running instructions

Run these commands from the repository root in the development container or Codespace.

### 1. Check MongoDB

MongoDB normally starts automatically with the container. Check that it is responding on port 27017:

```bash
ps aux | grep mongod
mongosh --quiet --host 127.0.0.1 --port 27017 --eval 'db.adminCommand({ ping: 1 })'
```

Look for the `mongod` process (not just the `grep` command) and `ok: 1` from the ping. If MongoDB is not running, start it using the container's existing data directory, then repeat the check:

```bash
mongod --dbpath /data/db --fork --logpath /tmp/mongod.log
```

The backend defaults to `mongodb://localhost:27017/octofit_db`.

### 2. Start the backend

In a terminal, install dependencies and start the API on port 8000:

```bash
cd octofit-tracker/backend
npm ci
npm run dev
```

Alternatively, after installing dependencies, start it from the repository root:

```bash
npm run dev --prefix octofit-tracker/backend
```

Leave this terminal running. In another terminal, check the API with `curl http://localhost:8000/health`.

### 3. Start the frontend

In a separate terminal, install dependencies and start Vite on port 5173:

```bash
cd octofit-tracker/frontend
npm ci
npm run dev
```

Alternatively, after installing dependencies, start it from the repository root:

```bash
npm run dev --prefix octofit-tracker/frontend
```

Open `http://localhost:5173`, or open the forwarded port 5173 URL from the Codespace **Ports** tab. Port 8000 is the API, not the web interface; Vite forwards `/api` requests to it. Keep the forwarded ports private.

Keep both development servers running in their terminals. Use Ctrl+C to stop a server; Ctrl+Z suspends it and can leave its port occupied. If a server is suspended, use `jobs -l` and `fg %<job-number>` in its original terminal to resume it.
