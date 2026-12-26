# Open City

[Build a place on the waterfront](https://opentoken2.vercel.app/city). Give a friend the address and they can move in next door. You can use the editor, write seven fields of JSON, or design with your own coding app. No sign-in required.

[![The editor previewing a three-story shop by the railway in Open City](map.png)](https://opentoken2.vercel.app/city)

Open **City map** to find a district with space, visit recent buildings or return home. The map only shows published designs. You can browse without losing a draft. [See the map with three buildings from a local test](local-map.png).

Use **Share preview** to let someone [try a design](https://opentoken2.vercel.app/city#design=tower.4.dome.clock.fce4bb.226e78.e35a28) before you publish. The link contains the design settings. Whoever opens it can change their copy. Only **Publish my building** puts it on the map. [See a phone preview from a local test](design-preview.png).

## Explore a GitHub city

[Visit the skyline](https://opentoken2.vercel.app/skyline), enter a GitHub username or organization and choose **Map it**. Pick a building or search the list to open a repository, find an issue or see how to contribute. Try sunset or night, then use **Share** to save a PNG, copy a link or get a line of Markdown for your profile README.

[![A skyline drawn from 15 public projects at Monterey AI Labs](public/skyline.png)](https://opentoken2.vercel.app/skyline)

Each building stands for one public repository. GitHub’s reported size in KB sets the number of floors. Roof shades follow the primary language. The repository name determines the architecture and paint, including the roof for projects with no primary language. Streets and landmarks are scenery.

### What gets shared

* The [example](src/skyline/sample.json) loads locally. Mapping an account or opening a shared profile makes one request directly from the browser to GitHub’s public API, without credentials or a referrer. The standalone app has no analytics.
* The [mapper](src/skyline/data.js) keeps up to 64 original repositories from the first 100 results ordered by latest push. It uses forks only if there are no originals on that page. It reads repository metadata and never needs access to your code.
* A shared URL includes the public account name, an optional selected repository and [the building designs and light](src/skyline/snapshot.js). The postcard preserves that illustration. The interactive map checks GitHub for updates and can change. Neither the illustration nor the link proves ownership. Exploring a skyline leaves your shared city and editing key alone.

## Run a private city

Use Node.js 22 or newer. From this directory run

```sh
npm ci
npm start
```

Open [the local city](http://127.0.0.1:4178/city). Publish one building, then open its address in a private window to try being the neighbor. Restart the server after edits. Restarting clears the local map. Use a fresh browser context to reset your local editing key.

Open [the local skyline](http://127.0.0.1:4178/skyline) to try the example offline. Its copied links and Markdown point to your local server. Use the [hosted skyline](https://opentoken2.vercel.app/skyline) for links other people can open. **Find an issue** and **Contribute** open OpenToken.

This checkout includes the canvas renderer, editor, blueprint format, validation, address allocation, link previews, postcards, tests and an in-memory development server. No account, API key or database is required. The hosted version adds persistent storage, rate limits and aggregate usage counts.

## Make a building

Pick **Code** in the editor and paste a design. Here is the shop in the picture.

```json
{
  "type": "shop",
  "floors": 3,
  "style": "hip",
  "feature": "sign",
  "wall": "#d6e8a2",
  "roof": "#286b53",
  "accent": "#f2915d"
}
```

Change the roof to a dome or swap the sign for a clock. [Preview this shop](https://opentoken2.vercel.app/city#design=shop.3.hip.sign.d6e8a2.286b53.f2915d). A preview stays local until you publish. The map accepts a small set of settings and no arbitrary scripts or free text.

A district has 64 lots. After 44 addresses have been claimed, new arrivals start in a fresh district. This leaves space for friends following invitations. Your private editing key stays in the browser that published your building and is sent only when you save a change or remove the building. Anyone can visit or remix your public design. A retired address stays empty so an old invitation can never lead to a different building.

## Contribute

A good first change has a visible result someone can try. A few places to start are

* Add a rooftop greenhouse and show it at noon and at night. Start in [buildings.js](src/city/art/buildings.js).
* Make the lighthouse sweep the water at night and honor reduced motion. Start in [landmarks.js](src/city/art/landmarks.js).
* Add a keyboard shortcut for centering a building and test it while editing JSON. Start in [town.jsx](src/city/town.jsx).

[The blueprint format](src/city/blueprint.js) is shared by the editor and server. [Camera and input](src/city/art/index.js) handle panning, zoom and picking. [Scene drawing](src/city/art/scene.js) also makes postcards. [The local server](server/city.js) handles editing and ownership.

Run `npm test` to check city rules, GitHub response filtering, building placement and postcard links. With the server still running and Chrome installed, run `npm run test:browser` from a second terminal. Set `CHROMIUM_PATH` to use a different local Chromium executable. The tests publish and retire lots only on the local map. They use the bundled example in place of GitHub to test phone and desktop navigation, link sharing, PNG downloads and the fallback when GitHub limits requests.

Try changes at phone and desktop sizes. Open a pull request with what you changed, how to try it and any tradeoffs. Changes to the shared map are reviewed before they go live.

[OpenToken](https://opentoken2.vercel.app/) · [Other projects](https://opentoken2.vercel.app/projects) · [MIT license](LICENSE)
