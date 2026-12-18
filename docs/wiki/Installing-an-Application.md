Finished apps can be installed into your site: moonsault's examples, and apps your team shares in a folder or a repository. Installing copies the app into `src/apps/`, where it's yours to use and change.

## Installing Through the GUI

1. Start the server (`npm run start`) and go to `http://localhost:8080/create`.
2. Click **Install an App**, at the end of the list of apps. The list shows moonsault's examples, and the apps in [your own folders](#installing-from-your-own-folders). Ones you already have are greyed out.
3. Choose an app. Below the list you see what you're getting: the name it's installed under, its size, whether it has a backend service, the Content Security Policy it needs (if it needs a looser one than usual), and whether it follows the [moonsault rules](Checking-an-Application.md).
![The Install an app dialog, with Equipment Checkout chosen](assets/install-app-dialog.png)
4. Click **Install**. For an app that isn't one of moonsault's examples, first read the warning and tick **I trust the people who made this app** (see [Only Install Apps from People You Trust](#only-install-apps-from-people-you-trust)).
5. moonsault create confirms that the app was installed, and says whether its backend service is running.
6. The app is now chosen in the list. Its tabs show its preview, components, and pages, whether its backend service is running (if it has one), and whether it passed the check. The buttons above the preview go back, go forward, and reload the app, and **View App** opens it in a new window at its own address.
![Equipment Checkout installed, with its backend service running](assets/install-app-service.png)

If it's the only app, it becomes the default app. Otherwise choose **Set as Default** in the app's **…** menu if you want it at `http://localhost:8080`.

## Installing Through the Command Line

```
node create install                       # list the apps you can install
node create install Todo                  # install one
node create install Todo --default        # and make it the default app
```

The menu (`node create`) has it too: choose `2. Install an app`.

An app keeps its own name. If there's already an app with that name in `src/apps`, nothing is changed: rename or move yours first.

## What Happens to Its Backend Service

An app with an `api/services.js` has a [backend service](Backend-Services.md), which runs on the server. You don't need to restart the server for it:

| | |
| --- | --- |
| **Installed in moonsault create** | The service starts as soon as the app is copied. If it can't start, the app is still installed, the message says what went wrong, and the server's terminal has the details. |
| **Installed in a terminal, or copied by hand** | The service starts on the first request to it, usually when you first open the app. |
| **Its data** | It starts with none, or with the app's own sample data. What it saves goes in `src/apps/APP_NAME/data/`. |
| **The other apps' services** | They keep running as they were. |
| **Stopping it** | Choose the app in moonsault create, and click **Stop Service** in its **Services** tab. It stays stopped until you start it, or the server restarts. |
| **After you change its code** | Click **Restart Service** in the same tab to use the new code. |
| **Deleting the app** | The service is stopped first. It finishes the requests it's answering, and what it's saving. |

[Starting and Stopping Services](Backend-Services.md#starting-and-stopping-services) has the rest, including the `stop` function for services that use timers or connections.

If you [deploy](Deployment.md) the site as static files to another web server, an installed app needs the same endpoints from your real backend, like any other app. To run moonsault's Node.js backend services in production alongside `public/`, use `npm run start:prod`.

## Installing from Your Own Folders

List the folders in `APP_SOURCES`, in `.env.local` (or `.env`, to share the setting with your team), separated by commas, and restart the server:

```
APP_SOURCES=../team-apps,/mnt/shared/moonsault-apps
```

Each one can be:

- **a folder of apps**, with a folder for each app (like `examples/`);
- **a single app**, such as a repository with one app in it. Its name comes from `data-app` in its `index.html`.

Relative paths start in the moonsault folder, and `~/` is your home folder. The folders' apps then appear next to the examples. If two folders have an app with the same name, say which one you want with the folder's name: `node create install Orders team-apps`.

### From a Git Repository

Clone the repository once, next to moonsault, and list it. `git pull` gets the newest versions:

```
git clone https://git.example.com/team-apps.git ../team-apps
```

moonsault doesn't download anything itself, so this works with the access and the tools your team already uses, and on networks without internet access.

### Only Install Apps from People You Trust

An app is code. Its pages run in the browser as part of your site, and its backend service runs on your computer with your permissions: it can read and change your files. So for an app from one of your own folders, moonsault create shows a warning before its code can run, and asks you to confirm that you trust the people who made it (`--trust` on the command line).

![The warning for an app from another folder](assets/install-app-trust.png)

The check tells you whether an app follows moonsault's rules. It doesn't look for harmful code. To review an app first, read its code in its folder: looking at it in moonsault create doesn't run any of it.

## What's Copied

Everything in the app's folder, except:

- `data/`, what its services have saved, so your copy starts fresh;
- hidden files and folders (such as `.git` and `.env`), and `node_modules`.

An app with links (symbolic links) in it can't be installed, since a link could lead to any file on your computer.

Updating an app you installed earlier isn't automatic, because you may have changed it. To get a new version, move your copy out of `src/apps`, install the app again, and bring your changes (and its `data/` folder) over.

## Deleting an App

In moonsault create, choose the app, and **Delete App** in its **…** menu. Its backend service is stopped, and the app moves from `src/apps` to `backups/`, with the data its service saved. To get it back, move its folder to `src/apps` again, without the date in its name. Once you're sure you don't need it, delete the copy in `backups/` too: it's only on your computer, and git ignores it.

![Asking before an app is deleted](assets/delete-app-dialog.png)

If it was the default app, the site shows the welcome page until you choose another.

This works for every app in `src/apps`, including ones you created.

## Sharing an App

Put the app's folder in a repository or a shared folder. Give it a title, a description, and an icon in its [index.html](Application-index.html.md), since that's what people see when they choose an app, and run `node create check` first. If it needs a looser Content Security Policy than `default-src 'self'`, say so in its `index.html`, and it's shown to people who install it:

```
<meta name="moonsault-csp" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'">
```
