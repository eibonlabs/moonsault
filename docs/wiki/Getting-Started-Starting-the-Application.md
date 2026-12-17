Next, you'll need to start the development server. In the terminal, run the following command:
`npm run start`

This builds your apps into `public/` (see [Deployment](Deployment.md)), keeps `public/` up to date when files in `src/` change, and runs the server. You should see that the build completed, and that the server is listening at `http://localhost:8080`.

## Without a Build

To develop without building, run:
`npm run start:nobuild`

The server then serves `src/` directly. Everything works the same: moonsault create, backend services, and the wiki. Changes show up as soon as you reload the page.

## Useful Addresses

| Address | What's there |
| --- | --- |
| `http://localhost:8080` | Your default app (a welcome screen until you have one) |
| `http://localhost:8080/apps/APP_NAME/` | Any app |
| `http://localhost:8080/apps/` | A list of your apps |
| `http://localhost:8080/create` | moonsault create |
| `http://localhost:8080/wiki/` | This wiki, with the [API reference](api/Home.md) |
| `http://localhost:8080/api/docs/` | The API explorer: your apps' backend services, to read about and try |

moonsault create, the list of apps, the wiki, the API reference, and the API explorer share a bar across the top, with links to each other, a **View site** button that opens the site as a visitor sees it (your default app, or the welcome screen), and the Light / Dark / System switch. It stays on screen as you scroll, so you can move between them from anywhere.

The server only accepts connections from your own computer, and uses port 8080. See [Development Server and Security](Development-Server-and-Security.md) to change either.
