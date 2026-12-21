Builds were failing because the project's base directory setting pointed at a `chaselight` subfolder that doesn't exist in the repository. The app's `package.json` and source live at the repository root, so `npm run build` couldn't find `package.json` and stopped right away.

The base directory has been cleared in the project's build settings, so builds now run from the repository root. Nothing in the repository needed to change: `netlify.toml` never set a base directory. Its build command (`npm run build`) and publish directory (`dist`) already match the root layout.

What was checked: the repository has `package.json`, `index.html`, `src/` and `netlify.toml` at its root and no tracked `chaselight/` folder, and `netlify.toml` has no `base` entry that would override the new setting. The fix only shows once a build runs with the new setting. That build is the deploy for this change, so it hasn't been seen succeeding yet.
