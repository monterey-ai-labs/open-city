# Working on Open City

This is the standalone source for an isometric town. Use Node 22 or newer and npm ci. Start the disposable local map with npm start and visit http://127.0.0.1:4178/city. Restart the server after editing.

Keep shared addresses and old designs compatible. Preserve the small declarative building format. Do not add scripts, links or personal text to buildings. Keep previews local until a person chooses to publish. An edit key must never appear in a shared URL or a public result.

Run npm test. With the server running, test phone and desktop views with npm run test:browser using Chrome or CHROMIUM_PATH. Use only a local map for tests. Include a picture of the running result for a visual change.

Keep pull requests focused. Describe how to try the change and what tests passed. Review happens on GitHub before release.
